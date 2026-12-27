/* Pala Regina — Visita 3D (v2, tre livelli)
 * VERSIONE DIMOSTRATIVA. Geometria da piante as-built AB-A-00-0001…0006 (1:50): seminterrato −3,40 m, piano terra
 * (foyer +0,68 m, piattaforme 0,00 m, campo ≈ −2,15 m), piano primo +5,20 m («nuvola», scala elicoidale, ascensore).
 * Forme curve approssimate. Tribune: NON modellate (dato non confermato). Quote di copertura indicative.
 * Per sostituire il modello: data-glb="percorso/modello.glb" sul contenitore #tour (o ?glb=percorso, stessa origine).
 */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
window.__prTour = 'loaded';

const root = document.getElementById('tour');
if (!root) throw new Error('tour root missing');
const $ = (s) => root.querySelector(s);
const params = new URLSearchParams(location.search);

/* ---------- quote (m), datum = 0,00 delle piante; origine X/Z al centro del campo ---------- */
const Y = { base: -3.4, baseCeil: -0.55, court: -2.2, plat: 0, foyer: 0.68, first: 5.2, wallTop: 5.5, crown: 9.2, foyerRoof: 8.97 };
const HALL = { x0: -17.4, x1: 16.0, z0: -17.4, z1: 16.2 };
const PIT = { z: 9.5 };
const FOYER = { cx: -30, cz: 0, a: 12.6, b: 17.2 };
const ENTRANCE = [[-23.9, -19.5], [-18.6, -17.3], [-18.4, -15.8], [-26.3, -13.1], [-28.1, -16.4]];
const NUVOLA = [[-32.4, -8.0], [-28.8, -8.1], [-26.6, -7.6], [-25.9, -6.7], [-26.6, -4.4], [-27.2, -2.1], [-28.8, -1.0], [-28.6, -0.2], [-26.6, 1.5], [-26.1, 3.8], [-25.7, 5.8], [-26.1, 6.7], [-28.8, 6.9], [-32.4, 6.8], [-35.2, 6.0], [-37.4, 4.7], [-38.4, 2.9], [-38.4, 1.0], [-38.3, -0.3], [-38.3, -2.1], [-37.9, -4.4], [-36.5, -6.2], [-34.3, -7.6]];
const SPIRAL = { cx: -20, cz: -6.9, r0: 1.4, r1: 2.7, a0: 125, a1: -86, n: 27, y0: Y.foyer, y1: Y.first };
const LANDING = [[-26.5, -10.7], [-19.2, -10.7], [-19.2, -8.5], [-26.5, -8.5]];
const COLUMNS = [[-35, -6.1], [-40.2, -6.1], [-35, 4.9], [-40.2, 4.9], [-35, 11.2], [-22.3, 4.9], [-35, -12.4], [-28.6, -16.4], [-20.6, -15.3]];
const HALL_COLS_X = [-17.1, -11.1, -4.9, 1.4, 7.6, 13.8];
const STRIP = { x0: -20.4, z0: -4.0, z1: 9.5, y: -1.8 };   // connettivo area gioco (≈ −1,80 m), tra foyer e campo
const COURT = { l: 28, w: 15 };
const EYE = 1.7, STEP = 0.8;
const START = { x: -23.5, z: -16.2, yaw: Math.PI, pitch: 0, y: Y.foyer };
const LEVELS = { '-1': { x: -36, z: 0, yaw: -Math.PI / 2, y: Y.base }, '0': { x: -24, z: 6, yaw: 0.54, y: Y.foyer }, '1': { x: -22.5, z: -9.5, yaw: Math.PI / 2 + 0.2, y: Y.first } };

/* ---------- fallback ---------- */
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
const weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
const startBtn = $('.t-start');
const fallback = $('.t-fallback');
if (!hasWebGL()) {
  fallback.hidden = false; startBtn.hidden = true;
  $('.t-status').textContent = 'Il tuo dispositivo non supporta la grafica 3D: consulta le tavole qui sotto.';
  throw new Error('no webgl');
}
let light = params.get('leggero') === '1' || weak;
const lightBtn = $('[data-act="light"]');
lightBtn.setAttribute('aria-pressed', String(light));
if (weak) $('.t-status').textContent = 'Modalità leggera attivata automaticamente per questo dispositivo.';

startBtn.addEventListener('click', () => {
  startBtn.disabled = true; startBtn.textContent = 'Caricamento…';
  init().then(() => { startBtn.hidden = true; }).catch((e) => {
    console.error(e);
    startBtn.hidden = true; fallback.hidden = false;
    $('.t-status').textContent = 'Non è stato possibile avviare il tour 3D: consulta le tavole qui sotto.';
  });
});

async function init() {
  const [walls, spotsData] = await Promise.all([
    fetch(root.dataset.walls).then((r) => r.json()).then((d) => d.walls),
    fetch(root.dataset.spots).then((r) => r.json()).then((d) => d.spots)
  ]);

  const canvas = $('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !light, powerPreference: light ? 'low-power' : 'high-performance' });
  const setPR = () => renderer.setPixelRatio(light ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  setPR();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xaec6d6);
  const cam = new THREE.PerspectiveCamera(70, 1, 0.1, 300);

  const std = (c, r = 0.85, m = 0, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, extra));
  const M = {
    wall: std(0xeceae5, 0.95, 0, { side: THREE.DoubleSide }),
    white: std(0xf3f2ee, 0.9),
    concrete: std(0xb4b2ab, 1),
    foyer: std(0xd9d5cc, 0.55, 0, { side: THREE.DoubleSide }),
    base: std(0xb9b9b6, 0.9),
    glass: new THREE.MeshStandardMaterial({ color: 0x9fc4d8, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    steel: std(0x8c9096, 0.4, 0.8),
    silver: std(0xc9cdd1, 0.38, 0.65, { side: THREE.DoubleSide }),
    wood: std(0xb98550, 0.6, 0, { side: THREE.DoubleSide }),
    glulam: std(0xa9764a, 0.6),
    ground: std(0x78836f, 1)
  };

  /* ---- luci ---- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a6f74, 1.25));
  const sun = new THREE.DirectionalLight(0xfff3e0, 0.9); sun.position.set(-20, 40, 15); scene.add(sun);
  const pointLights = new THREE.Group();
  for (const x of [-9, 0, 9]) for (const z of [-7, 7]) { const l = new THREE.PointLight(0xfff0d8, 70, 34, 2); l.position.set(x, 7.5, z); pointLights.add(l); }
  for (const [x, z] of [[-36, -6], [-36, 8], [-26, 0], [-32, -12]]) { const l = new THREE.PointLight(0xfff0d8, 45, 22, 2); l.position.set(x, 3.4, z); pointLights.add(l); }
  for (const [x, z] of [[-44, 0], [-36, -8], [-36, 8], [-28, 0], [-30, -16], [-30, 14]]) { const l = new THREE.PointLight(0xfff0d8, 14, 14, 2); l.position.set(x, Y.base + 2.4, z); pointLights.add(l); }
  pointLights.visible = !light;
  scene.add(pointLights);

  /* ---- gruppi (visibilità per livello / vista dall'alto) ---- */
  const model = new THREE.Group(); scene.add(model);
  const roofParts = new THREE.Group(); model.add(roofParts);   // coperture: nascoste nella vista dall'alto
  const upperParts = new THREE.Group(); model.add(upperParts); // piano primo e nuvola
  const baseParts = new THREE.Group(); model.add(baseParts);   // seminterrato

  /* ---------- geometria di supporto ---------- */
  const zones = [];            // aree calpestabili: {poly, hole, y(x,z), lvl}
  const colliders = [];        // cerchi [x,z,r]
  const segs = [];             // segmenti muro del seminterrato [ax,az,bx,bz]
  const toV2 = (p) => new THREE.Vector2(p[0], p[1]);
  const inPoly = (poly, x, z) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const addZone = (poly, y, opt = {}) => {
    const z = { poly, hole: opt.hole || null, y: typeof y === 'function' ? y : () => y };
    zones.push(z); return z;
  };
  /* mesh planare da poligono (con foro) a quota variabile */
  function polyMesh(poly, yfn, mat, hole) {
    const c = poly.map(toV2), h = hole ? [hole.map(toV2)] : [];
    const tri = THREE.ShapeUtils.triangulateShape(c, h);
    const all = c.concat(...h), pos = [];
    for (const p of all) pos.push(p.x, yfn(p.x, p.y), p.y);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(tri.flat()); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  const ellipse = (cx, cz, a, b, n, clipX) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; let x = cx + a * Math.cos(t); if (clipX !== undefined) x = Math.min(x, clipX); pts.push([x, cz + b * Math.sin(t)]); }
    return pts;
  };
  /* nastro verticale lungo una polilinea (muro sottile, solo faccia) */
  function ribbon(pts, y0, y1, mat, closed = true, skip) {
    const pos = [], idx = [];
    const n = pts.length, m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n]; if (skip && skip(a, b)) continue;
      const k = pos.length / 3; pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  const box = (x0, z0, x1, z1, y0, y1, mat, parent = model) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); parent.add(m); return m;
  };
  function offsetPoly(poly, d) {
    const n = poly.length; let ar = 0;
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; }
    const s = ar > 0 ? 1 : -1;
    return poly.map((p, i) => {
      const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
      const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]];
      const n1 = [e1[1] * s, -e1[0] * s], n2 = [e2[1] * s, -e2[0] * s];
      const l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1;
      let nx = n1[0] / l1 + n2[0] / l2, nz = n1[1] / l1 + n2[1] / l2; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      const c = Math.max(0.55, (n1[0] / l1) * nx + (n1[1] / l1) * nz);
      return [p[0] + (nx * d) / c, p[1] + (nz * d) / c];
    });
  }
  const hull = (pts) => {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    const up = []; for (const q of p.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  /* istanza di liste di aste (ringhiere) */
  function bars(list, mat, th = 0.03) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, Math.max(1, list.length));
    const d = new THREE.Object3D();
    list.forEach(([a, b, y], i) => {
      const dx = b[0] - a[0], dz = b[1] - a[1];
      d.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); d.rotation.set(0, -Math.atan2(dz, dx), 0); d.scale.set(Math.hypot(dx, dz), th, th); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    });
    im.count = list.length; im.instanceMatrix.needsUpdate = true; return im;
  }
  function railing(pts, y, closed, mat, skip) {
    const list = [], posts = [], n = pts.length, m = closed ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const a = pts[i], b = pts[(i + 1) % n]; if (skip && skip(a, b)) continue;
      for (const h of [0.2, 0.45, 0.7, 1.05]) list.push([a, b, y + h]);
      posts.push(a);
    }
    const g = new THREE.Group(); g.add(bars(list, mat, 0.025));
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 1.05, 0.04), mat, Math.max(1, posts.length)), d = new THREE.Object3D();
    posts.forEach((p, i) => { d.position.set(p[0], y + 0.525, p[1]); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); }); pm.count = posts.length; g.add(pm);
    return g;
  }

  /* ================= PIANO TERRA ================= */
  /* campo (buca a −2,20) con tracciature da pallacanestro */
  const PPM = light ? 18 : 32, PW = HALL.x1 - HALL.x0, PD = PIT.z * 2;
  const cv = document.createElement('canvas'); cv.width = Math.round(PW * PPM); cv.height = Math.round(PD * PPM);
  const g = cv.getContext('2d');
  const X = (x) => (x - HALL.x0) * PPM, Zc = (z) => (z + PIT.z) * PPM;
  g.fillStyle = '#c28f58'; g.fillRect(0, 0, cv.width, cv.height);
  for (let y = 0; y < cv.height; y += 6) { g.fillStyle = (y / 6) % 2 ? 'rgba(90,50,15,.07)' : 'rgba(255,235,190,.07)'; g.fillRect(0, y, cv.width, 6); }
  g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, PPM / 8);
  const hl = COURT.l / 2, hw = COURT.w / 2;
  g.strokeRect(X(-hl), Zc(-hw), COURT.l * PPM, COURT.w * PPM);
  g.beginPath(); g.moveTo(X(0), Zc(-hw)); g.lineTo(X(0), Zc(hw)); g.stroke();
  g.beginPath(); g.arc(X(0), Zc(0), 1.8 * PPM, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const bx = s * hl;
    g.strokeRect(X(s < 0 ? bx : bx - 5.8), Zc(-2.45), 5.8 * PPM, 4.9 * PPM);
    g.beginPath(); g.arc(X(s < 0 ? bx + 5.8 : bx - 5.8), Zc(0), 1.8 * PPM, -Math.PI / 2, Math.PI / 2, s > 0); g.stroke();
    g.beginPath(); g.arc(X(s < 0 ? bx + 1.575 : bx - 1.575), Zc(0), 6.75 * PPM, s < 0 ? -1.2 : Math.PI - 1.2 + 0.0, s < 0 ? 1.2 : Math.PI + 1.2); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = light ? 1 : 8;
  const pitPoly = [[HALL.x0, -PIT.z], [HALL.x1, -PIT.z], [HALL.x1, PIT.z], [HALL.x0, PIT.z]];
  const pit = polyMesh(pitPoly, () => Y.court, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.05 }));
  // UV: x lungo la larghezza, z lungo la profondità
  { const p = pit.geometry.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push((p.getX(i) - HALL.x0) / PW, 1 - (p.getZ(i) + PIT.z) / PD); pit.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }
  model.add(pit); addZone(pitPoly, Y.court);

  /* terreno esterno */
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.ground); m.rotation.x = -Math.PI / 2; m.position.set(-10, -0.12, 0); model.add(m); }

  /* foyer: pavimento +0,68 (ellisse tagliata sul bordo della sala) + vestibolo */
  const foyerPoly = (() => { // contorno curvo a ovest, lato est rettilineo contro la sala
    const pts = []; for (let i = 0; i <= 40; i++) { const t = Math.PI / 2 + (i / 40) * Math.PI; pts.push([FOYER.cx + FOYER.a * Math.cos(t), FOYER.cz + FOYER.b * Math.sin(t)]); }
    pts.push([HALL.x0, -FOYER.b], [HALL.x0, STRIP.z0], [STRIP.x0, STRIP.z0], [STRIP.x0, STRIP.z1], [HALL.x0, STRIP.z1], [HALL.x0, FOYER.b]); return pts;
  })();
  model.add(polyMesh(foyerPoly, () => Y.foyer, M.foyer)); addZone(foyerPoly, Y.foyer);
  model.add(polyMesh(ENTRANCE, () => Y.foyer, M.foyer)); addZone(ENTRANCE, Y.foyer);

  /* piattaforme laterali a 0,00 con rampa 8% verso il foyer */
  const RAMP = { x0: HALL.x0, x1: HALL.x0 + 8.51 };
  const rampY = (x) => Y.foyer * Math.max(0, Math.min(1, (RAMP.x1 - x) / (RAMP.x1 - RAMP.x0)));
  for (const s of [-1, 1]) {
    const za = s < 0 ? HALL.z0 + 0.3 : PIT.z, zb = s < 0 ? -PIT.z : HALL.z1 - 0.1;
    const ramp = [[RAMP.x0, za], [RAMP.x1, za], [RAMP.x1, zb], [RAMP.x0, zb]];
    const flat = [[RAMP.x1, za], [HALL.x1, za], [HALL.x1, zb], [RAMP.x1, zb]];
    model.add(polyMesh(ramp, rampY, M.concrete)); addZone(ramp, (x) => rampY(x));
    model.add(polyMesh(flat, () => 0, M.concrete)); addZone(flat, 0);
  }
  /* parapetto bianco sul bordo della buca, con interruzione per le scale */
  const STAIR_X = [-9.5, -7.5];
  for (const s of [-1, 1]) {
    const z = s * PIT.z;
    box(HALL.x0, z - 0.125, STAIR_X[0], z + 0.125, 0, 1.05, M.white); box(STAIR_X[1], z - 0.125, HALL.x1, z + 0.125, 0, 1.05, M.white);
    // gradini: 12 alzate da 0,00 a −2,20
    for (let i = 0; i < 12; i++) {
      const y = -(i + 1) * (2.2 / 12), za = s * (PIT.z - 0.3 * (i + 1)), zb = s * (PIT.z - 0.3 * i);
      box(STAIR_X[0], Math.min(za, zb), STAIR_X[1], Math.max(za, zb), Y.court, y, M.concrete);
      addZone([[STAIR_X[0], Math.min(za, zb)], [STAIR_X[1], Math.min(za, zb)], [STAIR_X[1], Math.max(za, zb)], [STAIR_X[0], Math.max(za, zb)]], y);
    }
    box(STAIR_X[0] - 0.1, s * (PIT.z - 3.6), STAIR_X[0], s * PIT.z, Y.court, 1.0, M.white); box(STAIR_X[1], s * (PIT.z - 3.6), STAIR_X[1] + 0.1, s * PIT.z, Y.court, 1.0, M.white);
  }
  /* muri laterali della buca (lato campo) e testata est */
  box(HALL.x1, -PIT.z - 0.2, HALL.x1 + 0.25, PIT.z + 0.2, Y.court, Y.wallTop, M.wall);


  /* connettivo area gioco (−1,80 m): fascia tra foyer e campo, aperta sulla sala */
  const stripPoly = [[STRIP.x0, STRIP.z0], [HALL.x0, STRIP.z0], [HALL.x0, STRIP.z1], [STRIP.x0, STRIP.z1]];
  model.add(polyMesh(stripPoly, () => STRIP.y, M.base)); addZone(stripPoly, STRIP.y);
  { // scala del foyer: 14 gradini da +0,68 a −1,80 (tavola piano terra)
    const sx0 = STRIP.x0, sx1 = -18.4, n = 14, tread = (STRIP.z1 - 5.5) / n;
    for (let i = 0; i < n; i++) {
      const y = Y.foyer - ((i + 1) * (Y.foyer - STRIP.y)) / n, zb = STRIP.z1 - tread * i, za = zb - tread;
      box(sx0, za, sx1, zb, STRIP.y, y, M.concrete); addZone([[sx0, za], [sx1, za], [sx1, zb], [sx0, zb]], y);
    }
    box(sx0 - 0.12, 5.5, sx0 + 0.12, STRIP.z1, STRIP.y, Y.foyer + 1.0, M.white);             // fianco ovest
    box(sx1, STRIP.z1 - 0.12, HALL.x0, STRIP.z1 + 0.12, STRIP.y, Y.foyer + 1.0, M.white);     // parapetto sud
  }
  // salto di quota verso il foyer a nord e muro di sostegno a ovest (con le due aperture delle scale dei servizi)
  box(STRIP.x0, STRIP.z0 - 0.12, HALL.x0, STRIP.z0 + 0.12, STRIP.y, Y.foyer + 1.0, M.white);
  for (const [za, zb] of [[STRIP.z0, -3.8], [-2.0, 2.2], [4.2, 5.5]]) box(STRIP.x0 - 0.12, za, STRIP.x0 + 0.12, zb, STRIP.y, Y.foyer + 1.0, M.white);
  /* due rampe di scale dal seminterrato (−3,40) al connettivo (−1,80): 8 alzate ciascuna */
  for (const [za, zb] of [[-3.8, -2.0], [2.2, 4.2]]) {
    const n = 8, x0 = -23.0, tread = (STRIP.x0 - x0) / n;
    for (let i = 0; i < n; i++) {
      const y = Y.base + ((i + 1) * (STRIP.y - Y.base)) / n, xa = x0 + tread * i, xb = xa + tread;
      box(xa, za, xb, zb, Y.base, y, M.concrete); addZone([[xa, za], [xb, za], [xb, zb], [xa, zb]], y);
    }
  }

  /* involucro della sala: murature, vetrate tra i pilastri, pilastri */
  const gl0 = 1.0, gl1 = 4.9;
  for (const [z, s] of [[HALL.z0, 1], [HALL.z1, -1]]) {
    box(HALL.x0, z - 0.15, HALL.x1, z + 0.15, 0, gl0, M.white);
    box(HALL.x0, z - 0.15, HALL.x1, z + 0.15, gl1, Y.wallTop, M.white);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(HALL.x1 - HALL.x0, gl1 - gl0), M.glass); gp.position.set((HALL.x0 + HALL.x1) / 2, (gl0 + gl1) / 2, z); model.add(gp);
    for (let k = 1; k < 5; k++) { const x = HALL.x0 + ((HALL.x1 - HALL.x0) * k) / 5; box(x - 0.03, z - 0.05, x + 0.03, z + 0.05, gl0, gl1, M.steel); }
    const zc = z + s * 0.75;
    for (const x of HALL_COLS_X) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, Y.wallTop, 20), M.white); c.position.set(x, Y.wallTop / 2, zc); model.add(c);
      colliders.push([x, zc, 0.5]);
    }
  }
  // lati corti: ovest vetrato davanti al foyer (a nord), est pieno; a sud il connettivo è aperto sulla sala
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(STRIP.z0 + PIT.z, Y.wallTop - Y.court), M.glass); w.rotation.y = Math.PI / 2; w.position.set(HALL.x0, (Y.wallTop + Y.court) / 2, (-PIT.z + STRIP.z0) / 2); model.add(w); }
  const archZ0 = (HALL.z0 + HALL.z1) / 2, span = HALL.z1 - HALL.z0, arise = Y.crown - Y.wallTop;
  const R = (span * span / 4 + arise * arise) / (2 * arise), half = Math.asin(span / 2 / R);
  const archY = (a) => Y.wallTop + R * Math.cos(a) - R * Math.cos(half);
  const NA = light ? 16 : 40, NX = light ? 8 : 24;
  { // timpano ovest vetrato e timpano est pieno, sopra la quota dei muri
    const mk = (x, mat, rot) => {
      const sh = new THREE.Shape(); sh.moveTo(HALL.z0, Y.wallTop);
      for (let j = 0; j <= NA; j++) { const a = -half + (2 * half * j) / NA; sh.lineTo(archZ0 + R * Math.sin(a), archY(a)); }
      sh.lineTo(HALL.z1, Y.wallTop); sh.closePath();
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); m.rotation.y = Math.PI / 2; m.position.x = x; roofParts.add(m);
    };
    mk(HALL.x0, M.glass); mk(HALL.x1, M.wall);
  }
  /* volta + travi lamellari */
  const vp = [], vi = [];
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NA; j++) { const a = -half + (2 * half * j) / NA; vp.push(HALL.x0 + ((HALL.x1 - HALL.x0) * i) / NX, archY(a), archZ0 + R * Math.sin(a)); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; vi.push(a, b, a + 1, b, b + 1, a + 1); }
  const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); vg.setIndex(vi); vg.computeVertexNormals();
  roofParts.add(new THREE.Mesh(vg, std(0x6d5a49, 0.9, 0, { side: THREE.DoubleSide })));
  if (!light) for (let i = 0; i <= 5; i++) {
    const x = HALL.x0 + 1.0 + ((HALL.x1 - HALL.x0 - 2.0) * i) / 5, pts = [];
    for (let j = 0; j <= NA; j++) { const a = -half + (2 * half * j) / NA; pts.push(new THREE.Vector3(x, archY(a) - 0.2, archZ0 + R * Math.sin(a))); }
    roofParts.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.3, 6), M.glulam));
  }

  /* foyer: facciata vetrata sul perimetro ovest, soffitto, colonne, ascensore */
  const foyerWall = foyerPoly.filter((p, i, a) => !(p[0] >= HALL.x0 - 1e-3 && a[(i + 1) % a.length][0] >= HALL.x0 - 1e-3));
  model.add(ribbon(foyerPoly, Y.foyer, Y.foyer + 1.0, M.white, true, (a, b) => (a[0] >= STRIP.x0 - 1e-3 && b[0] >= STRIP.x0 - 1e-3) || (a[1] < -17 && b[1] < -17)));
  model.add(ribbon(foyerPoly, Y.foyer + 1.0, Y.foyerRoof, M.glass, true, (a, b) => (a[0] >= STRIP.x0 - 1e-3 && b[0] >= STRIP.x0 - 1e-3) || (a[1] < -17 && b[1] < -17)));
  model.add(ribbon(ENTRANCE, Y.foyer, Y.foyerRoof - 1.5, M.glass, true, (a, b) => (a[1] > -16.5 && b[1] > -16.5) || (a[0] > -26.5 && a[1] > -14 && b[1] > -14)));
  roofParts.add(polyMesh(foyerPoly, () => Y.foyerRoof, M.wood));
  roofParts.add(polyMesh([[STRIP.x0, STRIP.z0], [HALL.x0, STRIP.z0], [HALL.x0, STRIP.z1], [STRIP.x0, STRIP.z1]], () => Y.foyerRoof, M.wood));
  roofParts.add(polyMesh(ENTRANCE, () => Y.foyerRoof - 1.5, M.wood));
  foyerPoly.forEach((p, i) => { if (i % 2 === 0 && p[0] < HALL.x0 - 0.5) box(p[0] - 0.04, p[1] - 0.04, p[0] + 0.04, p[1] + 0.04, Y.foyer, Y.foyerRoof, M.steel); });
  for (const [x, z] of COLUMNS) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, Y.foyerRoof - Y.foyer, 20), M.white); c.position.set(x, (Y.foyerRoof + Y.foyer) / 2, z); model.add(c);
    colliders.push([x, z, 0.3 + 0.35]);
  }
  box(SPIRAL.cx - 1.0, SPIRAL.cz - 1.0, SPIRAL.cx + 1.0, SPIRAL.cz + 1.0, Y.foyer, 8.3, std(0x8a8e93, 0.6), model);
  colliders.push([SPIRAL.cx, SPIRAL.cz, 1.5]);

  /* ================= PIANO PRIMO ================= */
  const deckOuter = offsetPoly(hull(NUVOLA), 2.2);
  const deckHalf = (a, b) => false;
  const silverTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#c7cbcf'; x.fillRect(0, 0, 256, 256); x.strokeStyle = 'rgba(70,75,80,.55)'; x.lineWidth = 2;
    for (let i = -256; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); x.beginPath(); x.moveTo(i, 256); x.lineTo(i + 256, 0); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.35, 0.35); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const under = polyMesh(deckOuter, () => Y.first - 0.5, new THREE.MeshStandardMaterial({ map: silverTex, color: 0xffffff, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }));
  { const p = under.geometry.attributes.position, uv = []; for (let i = 0; i < p.count; i++) uv.push(p.getX(i), p.getZ(i)); under.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }
  upperParts.add(under);
  upperParts.add(ribbon(deckOuter, Y.first - 0.5, Y.first, M.silver));
  upperParts.add(polyMesh(deckOuter, () => Y.first, M.foyer, NUVOLA));
  addZone(deckOuter, Y.first, { hole: NUVOLA });
  upperParts.add(polyMesh(LANDING, () => Y.first, M.foyer)); addZone(LANDING, Y.first);
  upperParts.add(polyMesh(LANDING, () => Y.first - 0.2, M.silver));
  // volume della «nuvola»: guscio argentato
  upperParts.add(ribbon(NUVOLA, Y.first, Y.first + 3.0, M.silver));
  upperParts.add(polyMesh(NUVOLA, () => Y.first + 3.0, M.silver));
  // balaustra a correnti orizzontali
  const inLanding = (a, b) => { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; return mx > -27.5 && mx < -18.5 && mz < -8.2 && mz > -11.2; };
  upperParts.add(railing(deckOuter, Y.first, true, M.steel, (a, b) => inLanding(a, b) && (a[1] > -10.9 || b[1] > -10.9) && false));
  // lato est del disimpegno aperto verso il vano scala: ringhiera sulle sole facce esterne
  /* scala elicoidale: 27 alzate attorno al vano ascensore */
  const spiralGroup = new THREE.Group(); model.add(spiralGroup);
  const rise = (SPIRAL.y1 - SPIRAL.y0) / SPIRAL.n;
  for (let i = 0; i < SPIRAL.n; i++) {
    const a0 = ((SPIRAL.a0 + ((SPIRAL.a1 - SPIRAL.a0) * i) / SPIRAL.n) * Math.PI) / 180, a1 = ((SPIRAL.a0 + ((SPIRAL.a1 - SPIRAL.a0) * (i + 1)) / SPIRAL.n) * Math.PI) / 180;
    const P = (a, r) => [SPIRAL.cx + r * Math.cos(a), SPIRAL.cz + r * Math.sin(a)];
    const poly = [P(a0, SPIRAL.r0), P(a0, SPIRAL.r1), P(a1, SPIRAL.r1), P(a1, SPIRAL.r0)];
    const y = SPIRAL.y0 + (i + 1) * rise;
    const sh = new THREE.Shape(poly.map((p) => new THREE.Vector2(p[0], -p[1])));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, M.steel); m.position.y = y - 0.14; spiralGroup.add(m);
    addZone(poly, y);
  }
  { // corrimano elicoidale + montanti
    const pts = [], posts = [];
    for (let k = 0; k <= 60; k++) { const t = k / 60, a = ((SPIRAL.a0 + (SPIRAL.a1 - SPIRAL.a0) * t) * Math.PI) / 180, y = SPIRAL.y0 + t * (SPIRAL.y1 - SPIRAL.y0) + 1.0; pts.push(new THREE.Vector3(SPIRAL.cx + (SPIRAL.r1 - 0.05) * Math.cos(a), y, SPIRAL.cz + (SPIRAL.r1 - 0.05) * Math.sin(a))); }
    spiralGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.03, 6), M.steel));
    for (let i = 0; i < SPIRAL.n; i += 2) { const p = pts[Math.round((i / SPIRAL.n) * 60)]; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 5), M.steel); m.position.set(p.x, p.y - 0.5, p.z); spiralGroup.add(m); }
  }

  /* ================= SEMINTERRATO ================= */
  const bw = walls.filter((w) => w.every((p) => p[0] < STRIP.x0 + 0.1));
  const bpos = [], bidx = [];
  const addWall = (a, b, y0, y1, t) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) return;
    const nx = (-dz / L) * (t / 2), nz = (dx / L) * (t / 2), base = bpos.length / 3;
    for (const y of [y0, y1]) bpos.push(a[0] + nx, y, a[1] + nz, a[0] - nx, y, a[1] - nz, b[0] + nx, y, b[1] + nz, b[0] - nx, y, b[1] - nz);
    const q = (i) => base + i;
    bidx.push(q(0), q(2), q(6), q(0), q(6), q(4), q(1), q(5), q(7), q(1), q(7), q(3), q(4), q(6), q(7), q(4), q(7), q(5), q(0), q(4), q(5), q(0), q(5), q(1), q(2), q(3), q(7), q(2), q(7), q(6));
    segs.push([a[0], a[1], b[0], b[1]]);
  };
  for (const w of bw) for (let i = 0; i < w.length - 1; i++) addWall(w[i], w[i + 1], Y.base, w.some((p) => p[0] > -23.3) ? Y.foyer : Y.baseCeil, 0.25);
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3)); bg.setIndex(bidx); bg.computeVertexNormals();
  baseParts.add(new THREE.Mesh(bg, M.wall));
  const bh = hull(bw.flat().map((p) => [Math.min(p[0], STRIP.x0), p[1]]));            // pavimento fino al connettivo
  const bc = hull(bw.flat().map((p) => [Math.min(p[0], -23.3), p[1]]));               // soffitto basso solo a ovest delle scale
  baseParts.add(polyMesh(bh, () => Y.base, M.base));
  baseParts.add(polyMesh(bc, () => Y.baseCeil, std(0xf2f2f0, 1, 0, { side: THREE.DoubleSide })));
  addZone(bh, Y.base);

  /* canestri: stanti con tabellone */
  for (const s of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.05, 10), M.steel); post.position.set(s * (COURT.l / 2 + 0.9), Y.court + 1.5, 0); model.add(post);
    const bb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 1.8), new THREE.MeshStandardMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.35 }));
    bb.position.set(s * (COURT.l / 2 - 1.2), Y.court + 3.2, 0); model.add(bb);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.015, 8, 24), std(0xff5a1f, 0.4));
    ring.rotation.x = Math.PI / 2; ring.position.set(s * (COURT.l / 2 - 1.575), Y.court + 3.05, 0); model.add(ring);
  }

  /* modello GLB sostitutivo (stessa origine: centro del campo, metri) */
  let glbActive = false;
  const glbUrl = params.get('glb') || root.dataset.glb || '';
  if (glbUrl) {
    try {
      const u = new URL(glbUrl, location.href);
      if (u.origin !== location.origin) throw new Error('GLB di altra origine non consentito');
      const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm');
      const gl = await new GLTFLoader().loadAsync(u.href);
      model.visible = false; scene.add(gl.scene); glbActive = true;
      $('.t-badge').textContent = 'MODELLO CARICATO — verifica la corrispondenza con le tavole';
    } catch (e) { console.warn('GLB non caricato, uso il modello dimostrativo', e); }
  }

  /* ---------- movimento: quote per zona + collisioni ---------- */
  const R_P = 0.35;
  const player = new THREE.Vector3(START.x, START.y, START.z);   // y = quota del pavimento
  let eyeY = START.y + EYE;
  function pickY(x, z, cur) {
    let best = null;
    for (const zn of zones) {
      if (!inPoly(zn.poly, x, z) || (zn.hole && inPoly(zn.hole, x, z))) continue;
      const y = zn.y(x, z);
      if (Math.abs(y - cur) <= STEP && (best === null || y > best)) best = y;
    }
    return best;
  }
  function collide(p) {
    for (const [cx, cz, r] of colliders) {
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d < r && d > 1e-4) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
    }
    if (p.y > -1) return;
    for (const [ax, az, bx, bz] of segs) {
      if (p.x < Math.min(ax, bx) - 1 || p.x > Math.max(ax, bx) + 1 || p.z < Math.min(az, bz) - 1 || p.z > Math.max(az, bz) + 1) continue;
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)));
      const qx = ax + t * dx, qz = az + t * dz, ex = p.x - qx, ez = p.z - qz, d = Math.hypot(ex, ez), m = R_P + 0.125;
      if (d < m && d > 1e-4) { p.x = qx + (ex / d) * m; p.z = qz + (ez / d) * m; }
    }
  }
  function moveTo(nx, nz) {
    if (glbActive) { player.x = nx; player.z = nz; return; }
    let y = pickY(nx, nz, player.y);
    if (y === null) { const yx = pickY(nx, player.z, player.y); if (yx !== null) { nz = player.z; y = yx; } else { const yz = pickY(player.x, nz, player.y); if (yz !== null) { nx = player.x; y = yz; } else return; } }
    const prev = { x: player.x, z: player.z };
    player.x = nx; player.z = nz; player.y = y;
    collide(player);
    const y2 = pickY(player.x, player.z, y);
    if (y2 === null) { player.x = prev.x; player.z = prev.z; } else player.y = y2;
  }

  /* ---------- stato di vista ---------- */
  let yaw = START.yaw, pitch = START.pitch, mode = 'walk', tween = null, guidedTimer = null;
  const top = { x: -10, z: 0, h: 80 };
  const keys = {};
  let joy = { x: 0, y: 0 };
  const level = () => (player.y < -2.5 ? -1 : player.y > 4 ? 1 : 0);

  if (params.get('debug')) window.__palaTour = { zones, pickY, moveTo, player, colliders, level };
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); stopGuided(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (mode === 'walk') { yaw -= dx * 0.004; pitch = Math.max(-1.2, Math.min(1.2, pitch - dy * 0.004)); }
    else { top.x -= dx * top.h * 0.0016; top.z -= dy * top.h * 0.0016; }
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (mode === 'walk') { cam.fov = Math.max(35, Math.min(85, cam.fov + e.deltaY * 0.03)); cam.updateProjectionMatrix(); }
    else top.h = Math.max(25, Math.min(130, top.h + e.deltaY * 0.05));
  }, { passive: false });

  const jb = $('.t-joy'), jk = $('.t-joy i');
  const moveJoy = (e) => {
    const r = jb.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const m = Math.min(1, Math.hypot(x, y)) / (Math.hypot(x, y) || 1); joy = { x: x * m, y: y * m }; jk.style.transform = `translate(${joy.x * 30}px,${joy.y * 30}px)`;
  };
  const endJoy = () => { joy = { x: 0, y: 0 }; jk.style.transform = ''; };
  jb.addEventListener('pointerdown', (e) => { jb.setPointerCapture(e.pointerId); moveJoy(e); stopGuided(); });
  jb.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') moveJoy(e); });
  jb.addEventListener('pointerup', endJoy); jb.addEventListener('pointercancel', endJoy);

  /* ---------- punti informativi ---------- */
  const card = $('.t-card'), stage = $('.t-stage'), list = $('.t-spots'), labels = [];
  const showCard = (s) => {
    card.hidden = false; card.querySelector('h3').textContent = s.name; card.querySelector('p').textContent = s.text;
    const src = card.querySelector('.t-src'); src.textContent = s.source === 'tavola' ? 'Fonte: tavole tecniche as-built (modello indicativo)' : 'Dato da confermare';
  };
  card.querySelector('button').addEventListener('click', () => { card.hidden = true; });
  spotsData.forEach((s) => {
    const pin = document.createElement('button'); pin.type = 'button'; pin.className = 't-pin' + (s.source !== 'tavola' ? ' unconf' : ''); pin.textContent = s.name;
    stage.appendChild(pin); labels.push([pin, new THREE.Vector3(s.pos[0], s.h, s.pos[1]), s]);
    pin.addEventListener('click', () => showCard(s));
    const li = document.createElement('button'); li.type = 'button'; li.textContent = s.name;
    li.addEventListener('click', () => { stopGuided(); setMode('walk'); gotoSpot(s); showCard(s); }); list.appendChild(li);
  });

  function gotoSpot(s) {
    const aimYaw = Math.atan2(-(s.pos[0] - s.eye[0]), -(s.pos[1] - s.eye[1]));
    let d = aimYaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    const dist = Math.hypot(s.pos[0] - s.eye[0], s.pos[1] - s.eye[1]);
    const tp = Math.max(-0.9, Math.min(0.9, Math.atan2(s.h - (s.y + EYE), dist)));
    tween = { fx: player.x, fz: player.z, fyy: player.y, tx: s.eye[0], tz: s.eye[1], tyy: s.y, fy: yaw, dy: d, fp: pitch, tp, t: 0 };
  }
  function stopGuided() { clearInterval(guidedTimer); guidedTimer = null; $('[data-act="guided"]').setAttribute('aria-pressed', 'false'); }
  function startGuided() {
    stopGuided(); setMode('walk'); let i = 0; const seq = spotsData.filter((s) => !s.marker_only);
    const step = () => { if (i >= seq.length) { stopGuided(); return; } gotoSpot(seq[i]); showCard(seq[i]); i++; };
    step(); guidedTimer = setInterval(step, 8500); $('[data-act="guided"]').setAttribute('aria-pressed', 'true');
  }

  function applyVisibility() {
    const lv = level();
    roofParts.visible = mode === 'walk';
    upperParts.visible = mode === 'walk' || lv >= 1;
    baseParts.visible = true;
  }
  function setMode(m) {
    mode = m;
    $('[data-act="top"]').setAttribute('aria-pressed', String(m === 'top'));
    cam.fov = m === 'top' ? 40 : 70; cam.updateProjectionMatrix(); applyVisibility();
  }
  function setLevel(l) {
    const t = LEVELS[String(l)]; stopGuided(); tween = null; setMode('walk');
    player.set(t.x, t.y, t.z); yaw = t.yaw; pitch = 0; eyeY = t.y + EYE; card.hidden = true; markLevel();
  }
  function markLevel() { root.querySelectorAll('[data-act="lvl"]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.lvl) === level()))); }
  function reset() {
    stopGuided(); tween = null; setMode('walk'); player.set(START.x, START.y, START.z); yaw = START.yaw; pitch = START.pitch; eyeY = START.y + EYE; card.hidden = true; markLevel();
  }

  /* ---------- barra comandi ---------- */
  root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.act;
    if (a === 'guided') { guidedTimer ? stopGuided() : startGuided(); }
    else if (a === 'top') { stopGuided(); setMode(mode === 'top' ? 'walk' : 'top'); }
    else if (a === 'lvl') setLevel(Number(b.dataset.lvl));
    else if (a === 'reset') reset();
    else if (a === 'full') {
      if (document.fullscreenElement) document.exitFullscreen(); else (stage.requestFullscreen || stage.webkitRequestFullscreen || (() => {})).call(stage);
    } else if (a === 'light') {
      light = !light; b.setAttribute('aria-pressed', String(light)); pointLights.visible = !light; setPR(); resize(true);
      $('.t-status').textContent = light ? 'Modalità leggera attiva: risoluzione ridotta e luci semplificate.' : 'Modalità completa.';
    }
  }));
  if (!(stage.requestFullscreen || stage.webkitRequestFullscreen)) root.querySelector('[data-act="full"]').hidden = true;
  markLevel();

  /* ---------- ciclo ---------- */
  const clock = new THREE.Clock(), tmp = new THREE.Vector3();
  function resize(force) {
    const w = canvas.clientWidth, h = canvas.clientHeight, pr = renderer.getPixelRatio();
    if (force || canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  }
  $('.t-status').textContent = $('.t-status').textContent || 'WASD o frecce per muoverti, trascina per guardarti intorno, Maiusc per correre.';

  let lastLv = 99;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05); resize();
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / 2.8); const k = tween.t * tween.t * (3 - 2 * tween.t);
      player.x = tween.fx + (tween.tx - tween.fx) * k; player.z = tween.fz + (tween.tz - tween.fz) * k; player.y = tween.fyy + (tween.tyy - tween.fyy) * k;
      yaw = tween.fy + tween.dy * k; pitch = tween.fp + (tween.tp - tween.fp) * k; if (tween.t >= 1) { player.y = tween.tyy; tween = null; }
    } else if (mode === 'walk') {
      const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y;
      const s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
      if (keys.ArrowLeft) yaw += 1.6 * dt; if (keys.ArrowRight) yaw -= 1.6 * dt;
      const sp = (keys.ShiftLeft || keys.ShiftRight ? 5 : 2.8) * dt;
      if (f || s) moveTo(player.x + (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, player.z + (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp);
    } else {
      const sp = top.h * 0.5 * dt;
      top.x += ((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0)) * sp;
      top.z += ((keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0)) * sp;
    }
    const lv = level(); if (lv !== lastLv) { lastLv = lv; applyVisibility(); markLevel(); }
    if (mode === 'walk') {
      const target = glbActive ? EYE : player.y + EYE;
      eyeY += (target - eyeY) * Math.min(1, dt * 10);
      cam.position.set(player.x, eyeY, player.z); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    } else {
      cam.position.set(top.x, top.h, top.z); cam.rotation.set(-Math.PI / 2, 0, 0, 'YXZ');
    }
    renderer.render(scene, cam);
    for (const [el, v] of labels) {
      tmp.copy(v).project(cam);
      const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
      el.style.display = vis ? '' : 'none';
      if (vis) el.style.transform = `translate(-50%,-50%) translate(${(tmp.x * 0.5 + 0.5) * canvas.clientWidth}px,${(-tmp.y * 0.5 + 0.5) * canvas.clientHeight}px)`;
    }
  });
  canvas.tabIndex = 0; canvas.focus({ preventScroll: true });
  canvas.addEventListener('keydown', (e) => { keys[e.code] = true; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); });
  canvas.addEventListener('keyup', (e) => { keys[e.code] = false; });
}
