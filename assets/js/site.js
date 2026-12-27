/* Pala Regina — comportamenti del sito (nessuna dipendenza esterna) */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.remove('no-js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header + menu */
  var hdr = d.querySelector('.hdr'), btn = d.querySelector('.menu-btn'), nav = d.getElementById('nav');
  function onScroll() { if (hdr) hdr.classList.toggle('solid', window.scrollY > 40); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); btn.textContent = o ? 'Chiudi' : 'Menu';
      d.body.style.overflow = o ? 'hidden' : '';
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) btn.click(); });
  }

  /* comparsa allo scorrimento */
  var els = [].slice.call(d.querySelectorAll('.rv'));
  if (!('IntersectionObserver' in window) || reduce) { els.forEach(function (e) { e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* leggero parallasse sull'hero */
  var art = d.querySelector('.hero-art');
  if (art && !reduce) {
    var tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () { var y = Math.min(window.scrollY, 900); art.style.transform = 'translate3d(0,' + (y * 0.18) + 'px,0) scale(' + (1 + y * 0.00012) + ')'; tick = false; });
    }, { passive: true });
  }

  /* ---- eventi: da assets/data/events.json (nessun evento fittizio) ---- */
  var evRoot = d.getElementById('events');
  if (evRoot) {
    var CATS = ['Sport', 'Musica e intrattenimento', 'Fiere e manifestazioni', 'Business e aziende'];
    var STATUS = { programmato: 'Programmato', annullato: 'Annullato', rinviato: 'Rinviato', esaurito: 'Esaurito' };
    var state = { cat: '', from: '', to: '' }, all = [];
    var list = d.getElementById('ev-list'), empty = d.getElementById('ev-empty');
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var safeUrl = function (u) { if (!u) return ''; try { var x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
    var render = function () {
      var rows = all.filter(function (e) {
        var day = (e.start || '').slice(0, 10);
        return (!state.cat || e.category === state.cat) && (!state.from || day >= state.from) && (!state.to || day <= state.to);
      }).sort(function (a, b) { return (a.start || '').localeCompare(b.start || ''); });
      if (!rows.length) {
        list.innerHTML = ''; empty.hidden = false;
        empty.querySelector('p').textContent = all.length ? 'Nessun evento corrisponde ai filtri scelti.' : 'Il calendario è in aggiornamento: al momento non ci sono eventi pubblicati. Gli eventi confermati compariranno qui.';
        return;
      }
      empty.hidden = true;
      list.innerHTML = rows.map(function (e) {
        var dt = e.start ? new Date(e.start) : null, st = STATUS[e.status] || 'Programmato', t = safeUrl(e.ticket_url);
        var img = safeUrl(e.image);
        return '<article class="ev' + (img ? ' has-img' : '') + '"><div class="d">' + (dt ? dt.getDate() + '<small>' + dt.toLocaleDateString('it-IT', { month: 'short', year: 'numeric' }).toUpperCase() + '</small>' : '') + '</div>' + (img ? '<img class="ev-img" src="' + esc(img) + '" alt="' + esc(e.image_alt || e.title) + '" loading="lazy">' : '') +
          '<div><span class="badge ' + (e.status && e.status !== 'programmato' ? 'warn' : 'ok') + '">' + esc(st) + '</span> <span class="badge">' + esc(e.category) + '</span>' +
          '<h3 style="margin:.5rem 0 .3rem">' + esc(e.title) + '</h3><p style="margin:0;opacity:.85">' + (dt ? dt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + ' · ' : '') + [e.organizer, e.location].filter(Boolean).map(esc).join(' · ') + '</p>' +
          (e.description ? '<p style="margin:.4rem 0 0;opacity:.8">' + esc(e.description) + '</p>' : '') + (e.info ? '<p class="fnote" style="margin:.4rem 0 0">' + esc(e.info) + '</p>' : '') + '</div>' +
          '<div>' + (t ? '<a class="btn sm" href="' + esc(t) + '" rel="noopener" target="_blank">Biglietti</a>' : '') + '</div></article>';
      }).join('');
    };
    var chips = d.getElementById('ev-chips');
    chips.innerHTML = ['Tutti'].concat(CATS).map(function (c, i) { return '<button type="button" class="chip" data-c="' + (i ? esc(c) : '') + '" aria-pressed="' + (i ? 'false' : 'true') + '">' + esc(c) + '</button>'; }).join('');
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return; state.cat = b.getAttribute('data-c');
      [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); render();
    });
    d.getElementById('ev-from').addEventListener('change', function (e) { state.from = e.target.value; render(); });
    d.getElementById('ev-to').addEventListener('change', function (e) { state.to = e.target.value; render(); });
    fetch(evRoot.getAttribute('data-src')).then(function (r) { return r.json(); }).then(function (j) { var today=new Date().toISOString().slice(0,10); all=(j.eventi||j.events||[]).map(function(e){return {title:e.titolo||e.title,start:(e.data||e.start||'')+(e.ora?'T'+e.ora:''),category:e.categoria||e.category,description:e.descrizione||e.description,image:e.foto||e.image,ticket_url:e.mostra_pulsante?e.link_biglietti:e.ticket_url,status:'programmato',location:'Pala Regina, Cattolica'};}).filter(function(e){return e.start.slice(0,10)>=today;}); render(); }).catch(function () { all = []; render(); });
  }

  /* ---- modulo richiesta: costruisce il messaggio e lo invia via WhatsApp (nessun invio automatico, nessuna prenotazione) ---- */
  var form = d.getElementById('req-form');
  if (form) {
    var WA = '393758089885';
    var q = new URLSearchParams(location.search).get('tipo'); if (q && form.tipologia) { [].forEach.call(form.tipologia.options, function (o) { if (o.value === q) form.tipologia.value = q; }); }
    var out = d.getElementById('req-out');
    var build = function () {
      var v = function (n) { return (form[n] && form[n].value || '').trim(); };
      var lines = ['Richiesta di disponibilità — Pala Regina', 'Nome: ' + v('nome'), v('azienda') ? 'Azienda/associazione: ' + v('azienda') : '', 'Email: ' + v('email'), v('telefono') ? 'Telefono: ' + v('telefono') : '',
        'Tipologia: ' + v('tipologia'), v('data') ? 'Data desiderata: ' + v('data') : '', v('partecipanti') ? 'Partecipanti (indicativo): ' + v('partecipanti') : '', v('descrizione') ? 'Descrizione: ' + v('descrizione') : '', v('esigenze') ? 'Esigenze tecniche: ' + v('esigenze') : ''];
      return lines.filter(Boolean).join('\n');
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var ep = form.getAttribute('data-endpoint');
      if (ep) {
        var data = {}; [].forEach.call(form.elements, function (el) { if (el.name) data[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
        var btn = form.querySelector('button[type=submit]'); btn.disabled = true; out.hidden=false; out.className='notice'; out.textContent='Invio in corso...';
        fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(Object.assign({_subject:'Nuova richiesta evento Pala Regina',_template:'table'}, data)) })
          .then(function (r) { return { ok: r.ok, j: {} }; })
          .then(function (x) {
            out.hidden = false; out.className = 'notice ' + (x.ok ? 'ok' : 'err');
            out.textContent = x.ok ? 'Richiesta inviata. Ti risponderemo dopo aver verificato la disponibilità: non è una prenotazione né una conferma.' : ((x.j && x.j.message) || 'Invio non riuscito. Riprova o scrivici su WhatsApp.');
            if (x.ok) form.reset();
          })
          .catch(function () { out.hidden = false; out.className = 'notice err'; out.textContent = 'Invio non riuscito. Riprova o scrivici su WhatsApp al 375 808 9885.'; })
          .then(function () { btn.disabled = false; });
        return;
      }
      var msg = build();
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      out.hidden = false; out.className = 'notice ok';
      out.textContent = 'Si è aperta una conversazione WhatsApp con il messaggio già compilato: premi Invia per trasmettere la richiesta. Non è una prenotazione: la disponibilità va verificata.';
    });
    var cp = d.getElementById('req-copy');
    if (cp) cp.addEventListener('click', function () {
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var m = build(); (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject()).then(function () { out.hidden = false; out.className = 'notice ok'; out.textContent = 'Testo copiato negli appunti.'; }, function () { out.hidden = false; out.className = 'notice err'; out.textContent = 'Copia non riuscita: usa il pulsante WhatsApp.'; });
    });
  }

  /* ---- galleria: visualizzazione ingrandita ---- */
  var lb = d.getElementById('lb');
  if (lb && lb.showModal) {
    d.querySelectorAll('.tile[data-full]').forEach(function (t) {
      t.addEventListener('click', function () {
        lb.querySelector('img').src = t.getAttribute('data-full'); lb.querySelector('img').alt = t.getAttribute('data-alt') || '';
        lb.querySelector('p').textContent = t.getAttribute('data-alt') || ''; lb.showModal();
      });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.matches('button')) lb.close(); });
  }
})();
