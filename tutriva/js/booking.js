const u=requireLogin("student"),t=u&&getTutor(new URLSearchParams(location.search).get("id"));
if(u&&!t)location.href="search.html";
if(t){
 let mode=t.modes[0],venue="",time="";
 $("bTitle").textContent="Book "+t.name;
 t.subjects.forEach(s=>$("b-subject").add(new Option(s,s)));
 $("modeBox").innerHTML=t.modes.map((m,i)=>`<div class="col-sm-6"><input type="radio" class="btn-check" name="mode" id="m-${m}" value="${m}" ${i?"":"checked"}><label class="option-card" for="m-${m}"><b>${m=="online"?"💻 Online":"🏠 Offline (in person)"}</b><div class="small text-muted">${m=="online"?"Join from anywhere":"Tutor teaches at a location near you"}</div></label></div>`).join("");
 t.areas.forEach(a=>$("b-area").add(new Option(a,a)));
 $("venueBox").innerHTML=(t.hostsAtHome?`<div class="col-sm-6"><input type="radio" class="btn-check" name="venue" id="v-tutor" value="tutor"><label class="option-card" for="v-tutor"><b>👩‍🏫 Tutor's place</b><div class="small text-muted">You go to the tutor</div></label></div>`:"")
  +`<div class="col-sm-6"><input type="radio" class="btn-check" name="venue" id="v-student" value="student"><label class="option-card" for="v-student"><b>🏡 My place</b><div class="small text-muted">Tutor comes to you</div></label></div>`;
 const d=$("b-date");d.min=new Date().toISOString().slice(0,10);
 const dayOf=v=>["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(v+"T00:00").getDay()];
 function slotsUI(){
  if(!d.value){time="";return $("slotBox").textContent="Pick a date to see available slots.",sum()}
  const day=dayOf(d.value),all=t.slots[day]||[];
  const taken=getBookings().filter(b=>b.tutorId==t.id&&b.date===d.value&&b.status!=="rejected").map(b=>b.time);
  if(!all.includes(time)||taken.includes(time))time="";
  $("slotBox").innerHTML=all.length?all.map(s=>`<button type="button" data-t="${s}" class="btn btn-sm slot-btn ${taken.includes(s)?"btn-outline-secondary disabled":s===time?"btn-brand":"btn-outline-primary"}">${s}</button>`).join(""):`<span class="text-danger">${t.name} isn't available on ${day}. Try another date.</span>`;
  document.querySelectorAll(".slot-btn:not(.disabled)").forEach(b=>b.onclick=()=>{time=b.dataset.t;slotsUI()});sum()}
 function sum(){
  mode=document.querySelector("[name=mode]:checked").value;venue=(document.querySelector("[name=venue]:checked")||{}).value||"";
  $("offlineBox").classList.toggle("d-none",mode!=="offline");$("addrBox").classList.toggle("d-none",!(mode==="offline"&&venue==="student"));
  const h=+$("b-hours").value;
  $("summary").innerHTML=`${$("b-subject").value} with <b>${t.name}</b> · ${mode}${mode=="offline"?` · ${$("b-area").value} · ${venue=="tutor"?"at tutor's place":venue=="student"?"at my place":"(choose venue)"}`:""}<br>${d.value||"(date)"} at ${time||"(time)"} · ${h}h · <b>Total ₹${t.fee*h}</b>`}
 $("bForm").addEventListener("input",e=>{e.target.id==="b-date"?slotsUI():sum()});
 $("bForm").onsubmit=e=>{e.preventDefault();
  if(!time)return toast("Please choose a time slot");
  if(mode==="offline"&&!venue)return toast("Choose tutor's place or your place");
  if(mode==="offline"&&venue==="student"&&!$("b-addr").value.trim())return toast("Enter your address");
  const h=+$("b-hours").value,b=getBookings();
  b.push({id:"b"+Date.now(),tutorId:t.id,tutorName:t.name,studentId:u.id,studentName:u.name,subject:$("b-subject").value,mode,
   area:mode==="offline"?$("b-area").value:"",venue:mode==="offline"?venue:"",address:venue==="student"?$("b-addr").value.trim():"",date:d.value,time,hours:h,total:t.fee*h,status:"pending"});
  saveBookings(b);location.href="dashboard.html?new=1"};
 sum();
}
