"""Public pages and the tutor search / discovery API."""
from datetime import datetime

from flask import Blueprint, render_template, request

from db import get_db, query
from services.booking_service import slot_state
from utils import fail, ok, to_float, to_int

bp = Blueprint("pages", __name__)

FEATURED_SQL = ("EXISTS (SELECT 1 FROM featured_listings fl WHERE fl.tutor_id=t.user_id AND fl.status='active' "
                "AND fl.start_at<=NOW() AND fl.end_at>NOW())")
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


# ---------------- pages ----------------
@bp.get("/")
def index():
    return render_template("index.html")


@bp.get("/get-started")
def get_started():
    return render_template("get_started.html")


@bp.get("/student/login")
def student_login_page():
    return render_template("student_login.html")


@bp.get("/student/register")
def student_register_page():
    return render_template("student_register.html")


@bp.get("/tutor/login")
def tutor_login_page():
    return render_template("tutor_login.html")


@bp.get("/tutor/register")
def tutor_register_page():
    return render_template("tutor_register.html")


@bp.get("/admin/login")
def admin_login_page():
    return render_template("admin_login.html")


@bp.get("/find-tutors")
def find_tutors_page():
    return render_template("find_tutors.html")


@bp.get("/tutors/<int:tutor_id>")
def tutor_profile_page(tutor_id):
    return render_template("tutor_profile.html", tutor_id=tutor_id)


# ---------------- helpers ----------------
def _attach_details(rows):
    """Add subjects, locations, availability summary and rating to tutor rows (batched queries)."""
    if not rows:
        return rows
    ids = [r["id"] for r in rows]
    ph = ",".join(["%s"] * len(ids))
    subs = query(f"SELECT tutor_id, subject_name, level, experience_years, description FROM tutor_subjects WHERE tutor_id IN ({ph})", ids)
    locs = query(f"SELECT tutor_id, city, area, label, latitude, longitude, travel_radius_km FROM tutor_locations WHERE tutor_id IN ({ph})", ids)
    av = query(f"SELECT tutor_id, day_of_week, start_time, end_time FROM tutor_availability WHERE tutor_id IN ({ph}) ORDER BY day_of_week, start_time", ids)
    rt = query(f"SELECT tutor_id, ROUND(AVG(rating),1) avg_rating, COUNT(*) n FROM reviews WHERE tutor_id IN ({ph}) GROUP BY tutor_id", ids)
    rt = {r["tutor_id"]: r for r in rt}
    for r in rows:
        r["subjects"] = [s for s in subs if s["tutor_id"] == r["id"]]
        r["locations"] = [l for l in locs if l["tutor_id"] == r["id"]]
        r["availability"] = [a for a in av if a["tutor_id"] == r["id"]]
        r["available_days"] = sorted({a["day_of_week"] for a in r["availability"]})
        r["rating"] = float(rt[r["id"]]["avg_rating"]) if r["id"] in rt else None
        r["review_count"] = rt[r["id"]]["n"] if r["id"] in rt else 0
    return rows


BASE_SELECT = f"""SELECT t.user_id AS id, u.full_name, t.photo, t.city, t.locality, t.highest_qualification,
        t.college, t.specialization, t.certifications, t.total_experience_years, t.intro, t.teaching_approach,
        t.previous_experience, t.teaching_mode, t.individual_fee, t.group_enabled, t.group_fee,
        t.max_group_capacity, t.session_duration_minutes, t.is_verified,
        {FEATURED_SQL} AS is_featured
    FROM tutors t JOIN users u ON u.id=t.user_id
    WHERE u.is_active=1 AND t.is_suspended=0"""


# ---------------- API ----------------
@bp.get("/api/tutors")
def search_tutors():
    a = request.args
    where, args = [], []

    if a.get("subject"):
        where.append("EXISTS (SELECT 1 FROM tutor_subjects s WHERE s.tutor_id=t.user_id AND s.subject_name LIKE %s)")
        args.append(f"%{a['subject'].strip()}%")
    if a.get("level"):
        where.append("EXISTS (SELECT 1 FROM tutor_subjects s WHERE s.tutor_id=t.user_id AND s.level LIKE %s)")
        args.append(f"%{a['level'].strip()}%")
    if a.get("qualification"):
        where.append("(t.highest_qualification LIKE %s OR t.specialization LIKE %s)")
        args += [f"%{a['qualification'].strip()}%"] * 2
    if to_float(a.get("min_experience")) is not None:
        where.append("t.total_experience_years >= %s")
        args.append(to_float(a["min_experience"]))

    stype = a.get("session_type")
    fee_col = "t.group_fee" if stype == "group" else "t.individual_fee"
    if stype == "group":
        where.append("t.group_enabled=1")
    if to_float(a.get("min_fee")) is not None:
        where.append(f"{fee_col} >= %s")
        args.append(to_float(a["min_fee"]))
    if to_float(a.get("max_fee")) is not None:
        where.append(f"{fee_col} <= %s")
        args.append(to_float(a["max_fee"]))

    if a.get("mode") in ("online", "offline"):
        where.append("t.teaching_mode IN (%s,'both')")
        args.append(a["mode"])

    day, time_from = to_int(a.get("day")), a.get("time_from")
    if day is not None or time_from:
        cond, sub = ["av.tutor_id=t.user_id"], []
        if day is not None:
            cond.append("av.day_of_week=%s")
            sub.append(day)
        if time_from:
            cond.append("av.start_time >= %s")
            sub.append(time_from[:5])
        where.append(f"EXISTS (SELECT 1 FROM tutor_availability av WHERE {' AND '.join(cond)})")
        args += sub

    if a.get("area"):
        like = f"%{a['area'].strip()}%"
        where.append("(t.city LIKE %s OR t.locality LIKE %s OR EXISTS (SELECT 1 FROM tutor_locations l "
                     "WHERE l.tutor_id=t.user_id AND (l.area LIKE %s OR l.city LIKE %s OR l.label LIKE %s)))")
        args += [like] * 5

    lat, lng, radius = to_float(a.get("lat")), to_float(a.get("lng")), to_float(a.get("radius_km"), 10)
    if lat is not None and lng is not None:
        # Haversine distance (km) between the student's point and any public teaching area
        where.append("""EXISTS (SELECT 1 FROM tutor_locations l WHERE l.tutor_id=t.user_id AND
            6371 * ACOS(LEAST(1, COS(RADIANS(%s)) * COS(RADIANS(l.latitude)) * COS(RADIANS(l.longitude) - RADIANS(%s))
            + SIN(RADIANS(%s)) * SIN(RADIANS(l.latitude)))) <= %s)""")
        args += [lat, lng, lat, radius]
        if not a.get("mode"):
            where.append("t.teaching_mode IN ('offline','both')")

    sql = BASE_SELECT + "".join(f" AND {w}" for w in where)
    order = {"fee_low": f"{fee_col} ASC", "fee_high": f"{fee_col} DESC",
             "experience": "t.total_experience_years DESC"}.get(a.get("sort"),
             "is_featured DESC, t.is_verified DESC, t.total_experience_years DESC")
    sql += f" ORDER BY {order} LIMIT 60"
    rows = _attach_details(query(sql, args))
    return ok(tutors=rows, count=len(rows))


@bp.get("/api/tutors/featured")
def featured_tutors():
    rows = query(BASE_SELECT + f" AND {FEATURED_SQL} ORDER BY RAND() LIMIT 6")
    if len(rows) < 3:      # homepage shows top-rated tutors when few are featured
        have = [r["id"] for r in rows] or [0]
        ph = ",".join(["%s"] * len(have))
        more = query(BASE_SELECT + f" AND t.user_id NOT IN ({ph}) ORDER BY t.is_verified DESC, "
                     "t.total_experience_years DESC LIMIT %s", have + [6 - len(rows)])
        rows += more
    return ok(tutors=_attach_details(rows))


@bp.get("/api/tutors/<int:tutor_id>")
def tutor_detail(tutor_id):
    rows = query(BASE_SELECT + " AND t.user_id=%s", (tutor_id,))
    if not rows:
        return fail("Tutor not found.", 404)
    t = _attach_details(rows)[0]
    t["reviews"] = query("""SELECT r.rating, r.comment, r.created_at, u.full_name AS student_name
                            FROM reviews r JOIN users u ON u.id=r.student_id
                            WHERE r.tutor_id=%s ORDER BY r.created_at DESC LIMIT 10""", (tutor_id,))
    t["classes_completed"] = query("SELECT COUNT(*) c FROM bookings WHERE tutor_id=%s AND status='completed'",
                                   (tutor_id,), one=True)["c"]
    return ok(tutor=t)


@bp.get("/api/tutors/<int:tutor_id>/slots")
def tutor_slots(tutor_id):
    """Slots a student can book on a given date, with live availability for individual and group."""
    try:
        d = datetime.strptime(request.args.get("date", ""), "%Y-%m-%d").date()
    except ValueError:
        return fail("Pick a valid date.")
    tutor = query("""SELECT t.* FROM tutors t JOIN users u ON u.id=t.user_id
                     WHERE t.user_id=%s AND u.is_active=1 AND t.is_suspended=0""", (tutor_id,), one=True)
    if not tutor:
        return fail("Tutor not found.", 404)
    subject, mode = request.args.get("subject"), request.args.get("mode")
    from flask import session
    student_id = session.get("user_id") if session.get("role") == "student" else None
    now = datetime.now()
    slots = []
    with get_db().cursor() as cur:
        cur.execute("""SELECT start_time, end_time FROM tutor_availability
                       WHERE tutor_id=%s AND day_of_week=%s ORDER BY start_time""", (tutor_id, d.weekday()))
        for s in cur.fetchall():
            from utils import fmt_time
            st, en = fmt_time(s["start_time"]), fmt_time(s["end_time"])
            past = d < now.date() or (d == now.date() and st <= now.strftime("%H:%M"))
            state = slot_state(cur, tutor, d, st, en, subject, mode, student_id)
            slots.append({"start_time": st, "end_time": en, "past": past, "individual_available": state["individual"],
                          "group": state["group"], "already_booked_by_you": state["mine"]})
    return ok(slots=slots, group_enabled=bool(tutor["group_enabled"]))


@bp.get("/api/meta")
def meta():
    subjects = query("SELECT DISTINCT subject_name FROM tutor_subjects ORDER BY subject_name")
    cities = query("SELECT DISTINCT city FROM tutors ORDER BY city")
    stats = query("""SELECT (SELECT COUNT(*) FROM users WHERE role='student') students,
                            (SELECT COUNT(*) FROM tutors) tutors,
                            (SELECT COUNT(*) FROM bookings WHERE status='completed') classes""", one=True)
    return ok(subjects=[s["subject_name"] for s in subjects], cities=[c["city"] for c in cities], stats=stats)


@bp.get("/api/featured-packages")
def public_packages():
    return ok(packages=query("SELECT id, days, price FROM featured_packages WHERE is_active=1 ORDER BY days"))
