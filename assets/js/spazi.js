fetch('data/spazi.json').then(r=>r.json()).then(j=>{
 const root=document.querySelector('[data-spazi]'); if(!root)return;
 root.innerHTML=(j.schede||[]).filter(c=>c.mostra!==false).map(c=>`<article class="card"><h3>${c.titolo||''}</h3><p>${c.testo||''}</p>${c.punti?'<ul>'+c.punti.split('\n').filter(Boolean).map(p=>`<li>${p}</li>`).join('')+'</ul>':''}</article>`).join('');
}).catch(()=>{});
