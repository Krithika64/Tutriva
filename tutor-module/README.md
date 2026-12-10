# Tutor module (Member 2) - frontend

Open with any static server, e.g. `python3 -m http.server` inside this folder, then visit `tutor-register.html`.

Pages: tutor-register, tutor-login, tutor-dashboard, tutor-profile (subjects, qualifications, fee, online/offline),
tutor-availability (dates + time slots, weekly repeat), tutor-bookings (accept / reject).

Integration
- All data access is in `js/store.js` (`TutorAPI`). It uses localStorage now; replace each method body with fetch() calls to the backend.
- The student module creates requests with `TutorAPI.createBookingRequest({tutorId, studentName, studentEmail, subject, date, start, end, mode, message})`.
- Passwords are hashed client-side for demo only; the real backend must hash and issue sessions/JWTs.
