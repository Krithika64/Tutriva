const q=new URLSearchParams(location.search);let userPos=null,map,layer=L.layerGroup();
SUBJECTS.forEach(s=>$("f-subject").add(new Option(s,s)));LOCALITIES.forEach(l=>$("f-area").add(new Option(l.name,l.name)));
$("f-subject").value=q.get("subject")||"";$("f-area").value=q.get("area")||"";$("f-mode").value=q.get("mode")||"any";
map=L.map("map").setView([12.9716,77.5946],11);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:"© OpenStreetMap contributors"}).addTo(map);layer.addTo(map);
["f-subject","f-mode","f-area","f-radius","f-fee","f-sort"].forEach(id=>$(id).addEventListener("input",()=>{if(id==="f-area")userPos=null;render()}));
$("btnGeo").onclick=()=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>{userPos={lat:p.coords.latitude,lng:p.coords.longitude};$("f-area").value="";toast("Using your location");render()},()=>toast("Location blocked. Pick an area instead.")):toast("Geolocation not supported");
function render(){
 $("radiusVal").textContent=$("f-radius").value;$("feeVal").textContent=$("f-fee").value;
 const subj=$("f-subject").value,mode=$("f-mode").value,rad=+$("f-radius").value,fee=+$("f-fee").value,areaName=$("f-area").value;
 const origin=areaName?loc(areaName):userPos;
 let list=getTutors().filter(t=>t.subjects.length&&t.fee<=fee&&(!subj||t.subjects.includes(subj))).map(t=>({t,d:nearestKm(t,origin)}))
  .filter(({t,d})=>{const on=t.modes.includes("online"),off=t.modes.includes("offline")&&t.areas.length&&(!origin||d<=rad);
   return mode==="online"?on:mode==="offline"?off:(on||off)});
 const s=$("f-sort").value;
 list.sort((a,b)=>s==="fee"?a.t.fee-b.t.fee:s==="rating"?b.t.rating-a.t.rating:(s==="dist"||origin)&&a.d!=null&&b.d!=null?a.d-b.d:b.t.rating-a.t.rating);
 $("count").textContent=`(${list.length} found)`;
 $("results").innerHTML=list.map(({t,d})=>`<div class="tutor-card"><div class="d-flex gap-3"><div class="avatar">${t.name[0]}</div><div class="flex-grow-1">
  <div class="d-flex justify-content-between"><h5 class="mb-0">${t.name}</h5><b class="text-brand">₹${t.fee}/hr</b></div>
  <div class="small text-muted">${t.qual} · ${t.exp} yrs · ⭐ ${t.rating||"New"}</div>
  <div class="mt-1">${t.subjects.map(x=>`<span class="pill">${x}</span>`).join("")}${modePills(t)}</div>
  ${t.areas.length?`<div class="small mt-1">📍 ${t.areas.join(", ")}${d!=null?` · <b>${d.toFixed(1)} km away</b>`:""}</div>`:""}
  <a href="tutor.html?id=${t.id}" class="btn btn-brand btn-sm mt-2">View profile</a></div></div></div>`).join("")||`<div class="panel text-center text-muted">No tutors match. Try widening the radius or fee.</div>`;
 layer.clearLayers();const pts=[];
 if(origin){L.marker([origin.lat,origin.lng]).addTo(layer).bindPopup("You are here");pts.push([origin.lat,origin.lng])}
 list.forEach(({t})=>t.areas.forEach(n=>{const l=loc(n);if(!l)return;pts.push([l.lat,l.lng]);
  L.circleMarker([l.lat,l.lng],{radius:9,color:"#4f46e5",fillOpacity:.6}).addTo(layer).bindPopup(`<b>${t.name}</b><br>teaches in ${n}<br><a href="tutor.html?id=${t.id}">View profile</a>`)}));
 if(pts.length)map.fitBounds(pts,{padding:[30,30],maxZoom:13})}
render();
