/*
 * TutorAPI - data layer for the Tutor module.
 *
 * Right now it persists to localStorage so the frontend works stand-alone.
 * Every method is async and returns plain objects, so replacing the body of
 * each method with a fetch() call to the real backend needs no page changes.
 *
 * The student module can create booking requests with:
 *   TutorAPI.createBookingRequest({ tutorId, studentName, studentEmail,
 *                                   subject, date, start, end, mode, message })
 */
(function () {
  const K = { tutors: 'tm_tutors', session: 'tm_session', bookings: 'tm_bookings' };

  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const overlap = (a1, a2, b1, b2) => toMin(a1) < toMin(b2) && toMin(b1) < toMin(a2);

  // Demo-grade hashing only. A real backend must hash passwords server-side (bcrypt/argon2).
  async function hash(s) {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
    return 'f' + h;
  }

  const tutors = () => read(K.tutors, []);
  const saveTutors = (t) => write(K.tutors, t);
  const bookings = () => read(K.bookings, []);
  const saveBookings = (b) => write(K.bookings, b);
  const clean = (t) => { const { passwordHash, ...rest } = t; return rest; };

  const TutorAPI = {
    async register({ name, email, phone, city, password }) {
      email = email.trim().toLowerCase();
      const list = tutors();
      if (list.some((t) => t.email === email)) throw new Error('An account with this email already exists.');
      const tutor = {
        id: uid('t'), name: name.trim(), email, phone: phone.trim(), city: city.trim(),
        passwordHash: await hash(password), bio: '', subjects: [], qualifications: [],
        hourlyFee: null, mode: 'online', location: '', availability: [], createdAt: new Date().toISOString(),
      };
      list.push(tutor); saveTutors(list);
      localStorage.setItem(K.session, tutor.id);
      return clean(tutor);
    },

    async login(email, password) {
      email = email.trim().toLowerCase();
      const t = tutors().find((x) => x.email === email);
      if (!t || t.passwordHash !== (await hash(password))) throw new Error('Incorrect email or password.');
      localStorage.setItem(K.session, t.id);
      return clean(t);
    },

    async logout() { localStorage.removeItem(K.session); },

    async currentTutor() {
      const id = localStorage.getItem(K.session);
      const t = tutors().find((x) => x.id === id);
      return t ? clean(t) : null;
    },

    async getTutor(id) { const t = tutors().find((x) => x.id === id); return t ? clean(t) : null; },

    /** Update any of: name, phone, city, bio, subjects, qualifications, hourlyFee, mode, location */
    async updateProfile(id, patch) {
      const list = tutors(); const i = list.findIndex((t) => t.id === id);
      if (i < 0) throw new Error('Tutor not found.');
      const allowed = ['name', 'phone', 'city', 'bio', 'subjects', 'qualifications', 'hourlyFee', 'mode', 'location'];
      for (const k of allowed) if (k in patch) list[i][k] = patch[k];
      saveTutors(list); return clean(list[i]);
    },

    /** slots: [{date:'YYYY-MM-DD', start:'HH:MM', end:'HH:MM'}] ; throws on overlap */
    async addSlots(id, slots) {
      const list = tutors(); const i = list.findIndex((t) => t.id === id);
      if (i < 0) throw new Error('Tutor not found.');
      const existing = list[i].availability;
      for (const s of slots) {
        if (toMin(s.end) <= toMin(s.start)) throw new Error('End time must be after start time.');
        const clash = existing.find((e) => e.date === s.date && overlap(e.start, e.end, s.start, s.end));
        if (clash) throw new Error(`Overlaps an existing slot on ${s.date} (${clash.start}-${clash.end}).`);
        existing.push({ id: uid('s'), ...s });
      }
      existing.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
      saveTutors(list); return clean(list[i]);
    },

    async removeSlot(id, slotId) {
      const list = tutors(); const i = list.findIndex((t) => t.id === id);
      list[i].availability = list[i].availability.filter((s) => s.id !== slotId);
      saveTutors(list); return clean(list[i]);
    },

    async listBookings(tutorId, status) {
      return bookings()
        .filter((b) => b.tutorId === tutorId && (!status || b.status === status))
        .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    },

    /** accept | reject. Accepting fails if it clashes with an already accepted session. */
    async respondBooking(bookingId, decision) {
      const all = bookings(); const b = all.find((x) => x.id === bookingId);
      if (!b) throw new Error('Booking not found.');
      if (b.status !== 'pending') throw new Error('This request was already answered.');
      if (decision === 'accepted') {
        const clash = all.find((x) => x.id !== b.id && x.tutorId === b.tutorId && x.status === 'accepted'
          && x.date === b.date && overlap(x.start, x.end, b.start, b.end));
        if (clash) throw new Error(`Clashes with an accepted session for ${clash.studentName} (${clash.start}-${clash.end}).`);
      }
      b.status = decision; b.respondedAt = new Date().toISOString();
      saveBookings(all); return b;
    },

    /** Used by the student module (and the demo button) to create a pending request. */
    async createBookingRequest(req) {
      const all = bookings();
      const b = { id: uid('b'), status: 'pending', createdAt: new Date().toISOString(), message: '', ...req };
      all.push(b); saveBookings(all); return b;
    },

    async seedDemoRequests(tutor) {
      const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
      const subj = tutor.subjects.length ? tutor.subjects.map((s) => s.name) : ['Mathematics'];
      const demo = [
        ['Aarav Mehta', 'aarav@example.com', 2, '16:00', '17:00', 'online', 'Need help with board exam prep.'],
        ['Diya Nair', 'diya@example.com', 3, '18:00', '19:30', 'offline', 'Weekly sessions, starting this week?'],
        ['Kabir Rao', 'kabir@example.com', 5, '10:00', '11:00', 'online', ''],
      ];
      for (let i = 0; i < demo.length; i++) {
        const [n, e, off, s, en, m, msg] = demo[i];
        await this.createBookingRequest({ tutorId: tutor.id, studentName: n, studentEmail: e, subject: subj[i % subj.length], date: d(off), start: s, end: en, mode: m, message: msg });
      }
    },
  };

  window.TutorAPI = TutorAPI;
})();
