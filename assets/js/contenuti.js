fetch('data/contenuti.json').then(r=>r.json()).then(j=>{
 const page=(location.pathname.split('/').pop()||'index.html');
 const p=(j.pagine||[]).find(x=>x.pagina===page||(page===''&&x.pagina==='index.html'));
 if(!p)return;
 (p.elementi||[]).forEach(e=>{
  const el=document.querySelector(`[data-edit="${e.id}"],[data-edit-img="${e.id}"]`);
  if(!el)return;
  if(e.mostra===false){el.style.display='none';return;}
  if(el.tagName==='IMG'){if(e.immagine)el.src=e.immagine;}
  else if(e.testo)el.textContent=e.testo;
 });
}).catch(()=>{});
