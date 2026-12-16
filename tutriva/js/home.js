SUBJECTS.forEach(s=>$("h-subject").add(new Option(s,s)));
LOCALITIES.forEach(l=>$("h-area").add(new Option(l.name,l.name)));
$("homeForm").onsubmit=e=>{e.preventDefault();
 location.href=`search.html?subject=${encodeURIComponent($("h-subject").value)}&area=${encodeURIComponent($("h-area").value)}&mode=${$("h-mode").value}`};
