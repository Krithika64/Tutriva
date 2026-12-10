/* ===== Tutriva shared data + helpers (swap store.* with fetch() to Flask APIs later) ===== */
const BRAND="Tutriva";
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const TIMES=["07:00","08:00","09:00","16:00","17:00","18:00","19:00"];
const SUBJECTS=["Maths","Physics","Chemistry","Biology","English","Computer Science","Kannada","Hindi","Accountancy"];
const LOCALITIES=[
 {name:"Koramangala",lat:12.9352,lng:77.6245},{name:"Indiranagar",lat:12.9784,lng:77.6408},
 {name:"Jayanagar",lat:12.9308,lng:77.5838},{name:"JP Nagar",lat:12.9063,lng:77.5857},
 {name:"HSR Layout",lat:12.9116,lng:77.6474},{name:"BTM Layout",lat:12.9166,lng:77.6101},
 {name:"Malleshwaram",lat:13.0035,lng:77.5710},{name:"Rajajinagar",lat:12.9915,lng:77.5520},
 {name:"Whitefield",lat:12.9698,lng:77.7500},{name:"Marathahalli",lat:12.9569,lng:77.7011},
 {name:"Yelahanka",lat:13.1007,lng:77.5963},{name:"Electronic City",lat:12.8452,lng:77.6602}];
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
const loc=n=>LOCALITIES.find(l=>l.name===n);
const slots=(days,times)=>Object.fromEntries(days.map(d=>[d,times]));
function seed(){
 if(store.get("tv_seeded"))return;
 store.set("tv_tutors",[
  {id:1,name:"Ananya Rao",qual:"M.Sc Mathematics, IISc",exp:6,fee:500,rating:4.8,subjects:["Maths","Physics"],modes:["online","offline"],hostsAtHome:true,areas:["Koramangala","HSR Layout","BTM Layout"],slots:slots(["Mon","Wed","Fri"],["16:00","17:00","18:00"]),bio:"Makes calculus and mechanics feel simple. Exam-focused, patient teaching for PUC and CBSE."},
  {id:2,name:"Rahul Menon",qual:"B.E CSE, RVCE",exp:4,fee:400,rating:4.6,subjects:["Computer Science","Maths"],modes:["online","offline"],hostsAtHome:false,areas:["Indiranagar","Marathahalli","Whitefield"],slots:slots(["Tue","Thu","Sat"],["07:00","08:00","18:00","19:00"]),bio:"Software engineer teaching programming, DSA and school-level CS."},
  {id:3,name:"Meera Iyer",qual:"M.A English, Christ University",exp:9,fee:350,rating:4.9,subjects:["English","Kannada","Hindi"],modes:["offline"],hostsAtHome:true,areas:["Jayanagar","JP Nagar","Malleshwaram","Rajajinagar"],slots:slots(["Mon","Tue","Wed","Thu","Fri"],["16:00","17:00"]),bio:"Language coach for school students; spoken English and writing skills."},
  {id:4,name:"Dr. Suresh Patil",qual:"PhD Chemistry, NITK",exp:12,fee:700,rating:4.7,subjects:["Chemistry","Biology"],modes:["online"],hostsAtHome:false,areas:[],slots:slots(["Sat","Sun"],["07:00","08:00","09:00","16:00"]),bio:"Board and NEET/CET chemistry specialist. Online only."},
  {id:5,name:"Divya Nair",qual:"CA, B.Com",exp:5,fee:450,rating:4.5,subjects:["Accountancy","Maths"],modes:["online","offline"],hostsAtHome:true,areas:["Electronic City","HSR Layout"],slots:slots(["Mon","Thu","Sat"],["17:00","18:00","19:00"]),bio:"Accountancy and commerce tutoring for PUC and degree students."}]);
 store.set("tv_users",[{id:"u1",name:"Demo Student",email:"student@demo.com",password:"1234",role:"student"},{id:"u2",name:"Ananya Rao",email:"tutor@demo.com",password:"1234",role:"tutor",tutorId:1}]);
 store.set("tv_bookings",[]);store.set("tv_seeded",1);
}
seed();
const getTutors=()=>store.get("tv_tutors",[]);
const getTutor=id=>getTutors().find(t=>t.id==id);
const saveTutor=t=>{const a=getTutors();const i=a.findIndex(x=>x.id==t.id);i>=0?a[i]=t:a.push(t);store.set("tv_tutors",a)};
const getUsers=()=>store.get("tv_users",[]);
const me=()=>getUsers().find(u=>u.id===store.get("tv_session"));
const getBookings=()=>store.get("tv_bookings",[]);
const saveBookings=b=>store.set("tv_bookings",b);
function logout(){localStorage.removeItem("tv_session");location.href="index.html"}
function requireLogin(role){const u=me();if(!u){location.href="auth.html?next="+encodeURIComponent(location.pathname.split("/").pop()+location.search);return null}
 if(role&&u.role!==role){location.href="index.html";return null}return u}
function km(a,b){const R=6371,r=x=>x*Math.PI/180,dLa=r(b.lat-a.lat),dLo=r(b.lng-a.lng);
 const h=Math.sin(dLa/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const nearestKm=(t,o)=>t.areas.length&&o?Math.min(...t.areas.map(n=>km(o,loc(n)))):null;
const badge=s=>`<span class="badge status-${s}">${s.toUpperCase()}</span>`;
const modePills=t=>t.modes.map(m=>`<span class="pill ${m=="offline"?"green":""}">${m=="offline"?"🏠 Offline":"💻 Online"}</span>`).join("");
function toast(msg){const d=document.createElement("div");d.className="toast align-items-center text-bg-dark border-0 show position-fixed bottom-0 end-0 m-3";d.style.zIndex=2000;d.innerHTML=`<div class="toast-body">${msg}</div>`;document.body.append(d);setTimeout(()=>d.remove(),2600)}
function navbar(){const u=me();$("nav").innerHTML=`<nav class="navbar navbar-expand-lg bg-white border-bottom sticky-top"><div class="container">
 <a class="navbar-brand" href="index.html">📚 ${BRAND}</a><button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#nv"><span class="navbar-toggler-icon"></span></button>
 <div class="collapse navbar-collapse" id="nv"><ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2">
 <li class="nav-item"><a class="nav-link" href="index.html">Home</a></li><li class="nav-item"><a class="nav-link" href="search.html">Find Tutors</a></li>
 ${u?`<li class="nav-item"><a class="nav-link" href="${u.role=="tutor"?"tutor-dashboard.html":"dashboard.html"}">Dashboard</a></li><li class="nav-item"><span class="nav-link text-muted">Hi, ${u.name.split(" ")[0]}</span></li><li class="nav-item"><button class="btn btn-outline-secondary btn-sm" onclick="logout()">Logout</button></li>`
 :`<li class="nav-item"><a class="btn btn-outline-primary btn-sm" href="auth.html">Login</a></li><li class="nav-item"><a class="btn btn-brand btn-sm" href="auth.html?tab=register">Sign up</a></li>`}
 </ul></div></div></nav>`;
 const f=$("footer");if(f)f.innerHTML=`<footer><div class="container text-center">© 2026 ${BRAND} · Find tutors online or right in your neighbourhood</div></footer>`}
document.addEventListener("DOMContentLoaded",navbar);
