const page=document.querySelector("[data-page]").dataset.page,u=requireLogin(page);
const venueTxt=b=>b.mode==="online"?"💻 Online":`🏠 ${b.area} · ${b.venue==="tutor"?"Tutor's place":"Student's place"+(b.address?" ("+b.address+")":"")}`;
if(u&&page==="student"){
 if(new URLSearchParams(location.search).get("new"))toast("Request sent! The tutor will confirm soon.");
 const mine=getBookings().filter(b=>b.studentId===u.id).reverse();
 $("list").innerHTML=mine.map(b=>`<div class="panel d-flex justify-content-between flex-wrap gap-2"><div><h6 class="mb-1">${b.subject} with ${b.tutorName}</h6>
  <div class="small text-muted">${b.date} · ${b.time} · ${b.hours}h · ₹${b.total}<br>${venueTxt(b)}</div></div>
  <div class="text-end">${badge(b.status)}<br><a class="btn btn-sm btn-outline-primary mt-2" href="booking.html?id=${b.tutorId}">Book again</a></div></div>`).join("")
  ||'<div class="panel text-center text-muted">No bookings yet. <a href="search.html">Find a tutor</a></div>';
}
if(u&&page==="tutor"){
 const t=getTutor(u.tutorId);
 const reqs=()=>{const r=getBookings().filter(b=>b.tutorId==t.id).reverse();
  $("requests").innerHTML=r.map(b=>`<div class="border rounded p-3"><div class="d-flex justify-content-between"><b>${b.studentName}</b>${badge(b.status)}</div>
   <div class="small text-muted">${b.subject} · ${b.date} · ${b.time} · ${b.hours}h · ₹${b.total}<br>${venueTxt(b)}</div>
   ${b.status==="pending"?`<div class="mt-2"><button class="btn btn-sm btn-success" data-id="${b.id}" data-s="accepted">Accept</button> <button class="btn btn-sm btn-outline-danger" data-id="${b.id}" data-s="rejected">Reject</button></div>`:""}</div>`).join("")||'<div class="text-muted">No requests yet.</div>';
  document.querySelectorAll("[data-s]").forEach(x=>x.onclick=()=>{const all=getBookings();all.find(b=>b.id===x.dataset.id).status=x.dataset.s;saveBookings(all);reqs()})};
 reqs();
 $("p-qual").value=t.qual;$("p-exp").value=t.exp;$("p-fee").value=t.fee;$("p-bio").value=t.bio;
 $("m-online").checked=t.modes.includes("online");$("m-offline").checked=t.modes.includes("offline");$("p-host").checked=t.hostsAtHome;
 $("p-subjects").innerHTML=SUBJECTS.map(s=>`<label class="me-3"><input type="checkbox" class="sub" value="${s}" ${t.subjects.includes(s)?"checked":""}> ${s}</label>`).join("");
 $("p-areas").innerHTML=LOCALITIES.map(l=>`<label class="me-3"><input type="checkbox" class="area" value="${l.name}" ${t.areas.includes(l.name)?"checked":""}> ${l.name}</label>`).join("");
 $("p-slots").innerHTML=`<tr><th></th>${DAYS.map(d=>`<th>${d}</th>`).join("")}</tr>`+TIMES.map(tm=>`<tr><th>${tm}</th>${DAYS.map(d=>`<td><input type="checkbox" class="slot" data-d="${d}" value="${tm}" ${(t.slots[d]||[]).includes(tm)?"checked":""}></td>`).join("")}</tr>`).join("");
 const toggle=()=>$("offlineSettings").classList.toggle("d-none",!$("m-offline").checked);$("m-offline").onchange=toggle;toggle();
 document.querySelectorAll(".area").forEach(c=>c.onchange=()=>{if(document.querySelectorAll(".area:checked").length>5){c.checked=false;toast("Max 5 areas")}});
 $("pForm").onsubmit=e=>{e.preventDefault();
  t.qual=$("p-qual").value;t.exp=+$("p-exp").value;t.fee=+$("p-fee").value;t.bio=$("p-bio").value;t.hostsAtHome=$("p-host").checked;
  t.subjects=[...document.querySelectorAll(".sub:checked")].map(x=>x.value);
  t.modes=[$("m-online").checked&&"online",$("m-offline").checked&&"offline"].filter(Boolean);
  t.areas=t.modes.includes("offline")?[...document.querySelectorAll(".area:checked")].map(x=>x.value):[];
  t.slots={};document.querySelectorAll(".slot:checked").forEach(x=>(t.slots[x.dataset.d]??=[]).push(x.value));
  if(!t.modes.length||!t.subjects.length)return toast("Select at least one subject and one mode");
  saveTutor(t);toast("Profile saved")};
}
