const q=new URLSearchParams(location.search),next=q.get("next");
function tab(reg){$("loginForm").classList.toggle("d-none",reg);$("regForm").classList.toggle("d-none",!reg);
 $("tabL").classList.toggle("active",!reg);$("tabR").classList.toggle("active",reg);$("msg").textContent=""}
$("tabL").onclick=()=>tab(false);$("tabR").onclick=()=>tab(true);if(q.get("tab")==="register")tab(true);
const go=u=>location.href=next||(u.role==="tutor"?"tutor-dashboard.html":"dashboard.html");
$("loginForm").onsubmit=e=>{e.preventDefault();
 const u=getUsers().find(x=>x.email===$("l-email").value.trim().toLowerCase()&&x.password===$("l-pass").value);
 if(!u)return $("msg").textContent="Wrong email or password.";store.set("tv_session",u.id);go(u)};
$("regForm").onsubmit=e=>{e.preventDefault();
 const email=$("r-email").value.trim().toLowerCase(),users=getUsers();
 if(users.some(x=>x.email===email))return $("msg").textContent="Email already registered.";
 const role=document.querySelector("[name=role]:checked").value,u={id:"u"+Date.now(),name:$("r-name").value.trim(),email,password:$("r-pass").value,role};
 if(role==="tutor"){const id=Date.now();u.tutorId=id;
  saveTutor({id,name:u.name,qual:"",exp:0,fee:300,rating:0,subjects:[],modes:["online"],hostsAtHome:true,areas:[],slots:{},bio:""})}
 users.push(u);store.set("tv_users",users);store.set("tv_session",u.id);go(u)};
