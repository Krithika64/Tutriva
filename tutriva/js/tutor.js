const t=getTutor(new URLSearchParams(location.search).get("id"));
if(!t)$("profile").innerHTML='<div class="panel">Tutor not found. <a href="search.html">Back to search</a></div>';
else{
 const u=me(),mine=getBookings().filter(b=>u&&b.studentId===u.id&&b.tutorId==t.id);
 $("profile").innerHTML=`<div class="row g-4"><div class="col-lg-8"><div class="panel"><div class="d-flex gap-3 align-items-center"><div class="avatar lg">${t.name[0]}</div><div>
  <h3 class="mb-1">${t.name}</h3><div class="text-muted">${t.qual} · ${t.exp} yrs experience · ⭐ ${t.rating||"New"}</div><div class="mt-2">${modePills(t)}</div></div></div>
  <hr><h6>About</h6><p>${t.bio||"No description yet."}</p><h6>Subjects</h6><div>${t.subjects.map(s=>`<span class="pill">${s}</span>`).join("")}</div>
  <h6 class="mt-3">Weekly availability</h6><div class="table-responsive"><table class="table table-bordered avail-table"><tr><th></th>${DAYS.map(d=>`<th>${d}</th>`).join("")}</tr>
  ${TIMES.map(tm=>`<tr><th>${tm}</th>${DAYS.map(d=>`<td class="${(t.slots[d]||[]).includes(tm)?"avail-on":""}">${(t.slots[d]||[]).includes(tm)?"✓":""}</td>`).join("")}</tr>`).join("")}</table></div></div></div>
  <div class="col-lg-4"><div class="panel mb-3"><h3 class="text-brand">₹${t.fee}<small class="fs-6 text-muted">/hour</small></h3>
  <a class="btn btn-brand w-100" href="booking.html?id=${t.id}">Book a session</a>${mine.length?`<div class="small text-muted mt-2">You've booked ${t.name.split(" ")[0]} ${mine.length}× before. <a href="booking.html?id=${t.id}">Book again</a></div>`:""}</div>
  ${t.areas.length?`<div class="panel"><h6>Offline teaching areas</h6><div id="miniMap" class="mini-map mb-2"></div>${t.areas.map(a=>`<span class="pill green">📍 ${a}</span>`).join("")}
  <div class="small text-muted mt-2">${t.hostsAtHome?"Can host at their place or travel to you.":"Travels to the student's place."}</div></div>`:""}</div></div>`;
 if(t.areas.length){const m=L.map("miniMap").setView([12.9716,77.5946],10);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap"}).addTo(m);
  const pts=t.areas.map(a=>{const l=loc(a);L.circleMarker([l.lat,l.lng],{radius:9,color:"#0d9488",fillOpacity:.6}).addTo(m).bindPopup(a);return[l.lat,l.lng]});m.fitBounds(pts,{padding:[20,20],maxZoom:12})}}
