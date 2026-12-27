
fetch('data/eventi.json').then(r=>r.json()).then(d=>{
 const box=document.querySelector('[data-eventi]'); if(!box)return;
 const oggi=new Date().toISOString().slice(0,10);
 const ev=(d.eventi||[]).filter(e=>e.data>=oggi).sort((a,b)=>a.data.localeCompare(b.data));
 const limite=box.dataset.eventi==='home'?3:99;
 box.innerHTML=ev.slice(0,limite).map(e=>`<article class="card">${e.foto?`<img src="${e.foto}" alt="">`:''}<h3>${e.titolo}</h3><p><strong>${e.data}</strong> ${e.ora||''} · ${e.categoria||''}</p><p>${e.descrizione||''}</p>${e.mostra_pulsante&&e.link_biglietti?`<a class="btn" href="${e.link_biglietti}">${e.testo_pulsante||'Biglietti'}</a>`:''}</article>`).join('')||'<p>Nessun evento in programma.</p>';
}).catch(()=>{});
