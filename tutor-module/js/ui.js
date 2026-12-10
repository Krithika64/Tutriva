/* Shared UI helpers: layout shell, auth guard, toasts, formatters. */
const UI = {
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },

  today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  fmtDate(iso) {
    return new Date(iso + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  },

  fmtTime(t) {
    const [h, m] = t.split(':').map(Number);
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  },

  modeLabel(m) { return { online: 'Online', offline: 'Offline', both: 'Online & Offline' }[m] || m; },

  toast(msg, type = 'ok') {
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'toast ' + type; el.textContent = msg; el.setAttribute('role', 'status');
    box.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  },

  /** Redirects to login if there is no session; otherwise draws the sidebar and returns the tutor. */
  async guard(active) {
    const tutor = await TutorAPI.currentTutor();
    if (!tutor) { location.href = 'tutor-login.html'; return null; }
    const pending = (await TutorAPI.listBookings(tutor.id, 'pending')).length;
    const links = [
      ['dashboard', 'tutor-dashboard.html', 'Dashboard'],
      ['profile', 'tutor-profile.html', 'Profile & fees'],
      ['availability', 'tutor-availability.html', 'Availability'],
      ['bookings', 'tutor-bookings.html', 'Booking requests'],
    ];
    document.getElementById('sidebar').innerHTML = `
      <div class="brand">Tutor<span>Hub</span></div>
      <nav>${links.map(([k, href, label]) =>
        `<a href="${href}" class="${k === active ? 'active' : ''}">${label}${k === 'bookings' && pending ? `<b class="badge">${pending}</b>` : ''}</a>`).join('')}</nav>
      <div class="who"><div class="avatar">${UI.esc(tutor.name.charAt(0).toUpperCase())}</div>
        <div><strong>${UI.esc(tutor.name)}</strong><small>${UI.esc(tutor.email)}</small></div></div>
      <button class="btn ghost" id="logoutBtn" type="button">Log out</button>`;
    document.getElementById('logoutBtn').onclick = async () => { await TutorAPI.logout(); location.href = 'tutor-login.html'; };
    return tutor;
  },

  setFieldError(input, msg) {
    const wrap = input.closest('.field');
    let err = wrap.querySelector('.err');
    if (!err) { err = document.createElement('small'); err.className = 'err'; wrap.appendChild(err); }
    err.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  },
};
