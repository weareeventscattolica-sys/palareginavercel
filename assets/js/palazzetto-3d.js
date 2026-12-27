/* Pala Regina - modello 3D in sola Orbita (v3.0.0)
   Rifatto da capo dalle planimetrie as-built e dal disegno a penna di Nicolo.
   Ci si muove intorno al modello, non si entra. Quote in metri (schematico):
   seminterrato -3.40, campo -2.22, distribuzione -1.80, ingresso 0.00,
   foyer +0.70, piano primo +5.20, copertura ovale ~+9.20.
   Corpo ovale a ovest, volume campo a est, palazzetto sotto il livello 0. */
(function () {
  'use strict';
  var root = document.querySelector('.p3d-root');
  if (!root || typeof THREE === 'undefined') return;
  var holder = root.querySelector('.p3d-scene');

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe4f2);
  scene.fog = new THREE.Fog(0xcfe4f2, 200, 460);
  var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 700);
  var renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  holder.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a97a3, 0.95));
  var sun = new THREE.DirectionalLight(0xfff2dd, 1.15);
  sun.position.set(60, 90, 40); sun.castShadow = true;
  sun.shadow.camera.left = -85; sun.shadow.camera.right = 85;
  sun.shadow.camera.top = 85; sun.shadow.camera.bottom = -85;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);

  function mat(c, o) {
    var m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.02 });
    if (o) for (var k in o) m[k] = o[k];
    return m;
  }
  var M = {
    wall: mat(0xf3efe6), wallOut: mat(0xe9e2d4), stone: mat(0xb9bcc0),
    floor: mat(0xc9cdd1), dark: mat(0x33383e), grey: mat(0x8f979e),
    metal: mat(0xb7bec5, { metalness: 0.65, roughness: 0.35 }),
    wood: mat(0xd9a86c), woodDark: mat(0xb9824e), white: mat(0xffffff),
    black: mat(0x1d1f22), blue: mat(0x2456a6), red: mat(0xc62f2f),
    green: mat(0x5d8a4c), grass: mat(0xb9bcb8), plaza: mat(0xd6d2c8),
    glass: mat(0x9fc4d8, { transparent: true, opacity: 0.38, roughness: 0.15 }),
    roof: mat(0x6b4a3a, { transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  };

  var gBase = new THREE.Group(), gGround = new THREE.Group(),
      gFirst = new THREE.Group(), gCourt = new THREE.Group(),
      gRoof = new THREE.Group(), gShell = new THREE.Group(),
      gLabels = new THREE.Group(), gOutside = new THREE.Group();
  scene.add(gOutside, gBase, gGround, gCourt, gFirst, gShell, gRoof, gLabels);

  function box(parent, x, y, z, w, h, d, material, ry) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z); if (ry) m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  function cyl(parent, x, y, z, r, h, material, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 24), material);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  function rail(parent, x1, y1, z1, x2, y2, z2) {
    var a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, a.distanceTo(b), 8), M.metal);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    parent.add(m); return m;
  }
  /* Solaio ellittico con aperture per le scale: sopra le scale niente pavimento. */
  function ellipseSlab(parent, cx, y, cz, rx, rz, thick, material, holes) {
    var shape = new THREE.Shape();
    shape.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
    (holes || []).forEach(function (h) {
      var p = new THREE.Path();
      p.absarc(h.x - cx, -(h.z - cz), h.r, 0, Math.PI * 2, true);
      shape.holes.push(p);
    });
    var m = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }), material);
    m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz);
    m.receiveShadow = true; m.castShadow = true;
    parent.add(m); return m;
  }
  /* Parete curva ellittica tra due angoli (0 = est, positivo verso sud). */
  function ellipseWall(parent, cx, yBase, cz, rx, rz, height, material, a0, a1) {
    var seg = Math.max(8, Math.round(Math.abs(a1 - a0) / 0.12));
    for (var i = 0; i < seg; i++) {
      var a = a0 + (a1 - a0) * (i + 0.5) / seg;
      box(parent, cx + Math.cos(a) * rx, yBase + height / 2, cz + Math.sin(a) * rz,
          Math.abs(a1 - a0) / seg * Math.max(rx, rz) + 0.15, height, 0.32,
          material, -a + Math.PI / 2);
    }
  }
  /* Scala dritta completa: gradini visibili, parapetto a linee orizzontali. */
  function stair(parent, x1, y1, z1, x2, y2, z2, width) {
    var steps = Math.max(4, Math.round(Math.abs(y2 - y1) / 0.17));
    var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
    for (var i = 0; i < steps; i++) {
      var t = (i + 0.5) / steps;
      box(parent, x1 + dx * t, y1 + (y2 - y1) * t, z1 + dz * t,
          len / steps + 0.06, 0.14, width, M.stone, -ang);
    }
    [-1, 1].forEach(function (s) {
      var px = -Math.sin(ang) * s * width / 2, pz = Math.cos(ang) * s * width / 2;
      [0.95, 0.7, 0.45].forEach(function (h) {
        rail(parent, x1 + px, y1 + h, z1 + pz, x2 + px, y2 + h, z2 + pz);
      });
      for (var j = 0; j <= 4; j++) {
        var t2 = j / 4;
        rail(parent, x1 + dx * t2 + px, y1 + (y2 - y1) * t2, z1 + dz * t2 + pz,
             x1 + dx * t2 + px, y1 + (y2 - y1) * t2 + 0.95, z1 + dz * t2 + pz);
      }
    });
  }
  function textTexture(text, big) {
    var c = document.createElement('canvas');
    c.width = 1024; c.height = big ? 192 : 128;
    var g = c.getContext('2d');
    g.fillStyle = 'rgba(24,26,30,0.88)';
    g.beginPath();
    if (g.roundRect) g.roundRect(6, 6, c.width - 12, c.height - 12, 28);
    else g.rect(6, 6, c.width - 12, c.height - 12);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = 'bold ' + (big ? 72 : 54) + 'px Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 2, c.width - 60);
    return new THREE.CanvasTexture(c);
  }
  function bigLabel(text, x, y, z) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textTexture(text, true), transparent: true, depthTest: false }));
    sp.position.set(x, y, z); sp.scale.set(17, 3.2, 1); sp.renderOrder = 10;
    gLabels.add(sp);
  }
  function doorSign(parent, text, x, y, z, ry) {
    var p = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.44),
      new THREE.MeshBasicMaterial({ map: textTexture(text, false), transparent: true }));
    p.position.set(x, y, z); p.rotation.y = ry || 0;
    parent.add(p); return p;
  }
  /* Porta chiusa con scritta sopra: spogliatoi chiusi, interni non visibili. */
  function closedDoor(parent, x, yFloor, z, ry, text) {
    var g = new THREE.Group();
    g.position.set(x, yFloor, z); g.rotation.y = ry || 0;
    box(g, 0, 1.1, 0, 1.15, 2.2, 0.1, M.white);
    box(g, 0, 2.24, 0, 1.3, 0.1, 0.14, M.grey);
    var h = cyl(g, 0.42, 1.05, 0.1, 0.035, 0.5, M.metal, 10);
    h.rotation.z = Math.PI / 2;
    doorSign(g, text, 0, 2.62, 0.1, 0);
    parent.add(g);
  }
  /* Ascensore vero: vano, ante metalliche, fessura, display, scritta.
     Ingresso dal lato sedie (guarda verso ovest). */
  function elevator(parent, x, yFloor, z) {
    var g = new THREE.Group();
    g.position.set(x, yFloor, z); g.rotation.y = -Math.PI / 2;
    box(g, 0, 1.45, -0.25, 2.3, 2.9, 0.5, M.wall);
    box(g, -0.41, 1.1, 0.02, 0.8, 2.2, 0.08, M.metal);
    box(g, 0.41, 1.1, 0.02, 0.8, 2.2, 0.08, M.metal);
    box(g, 0, 1.1, 0.07, 0.035, 2.2, 0.02, M.dark);
    box(g, 0, 2.38, 0.05, 0.62, 0.2, 0.05, M.dark);
    box(g, 0, 2.38, 0.09, 0.4, 0.1, 0.02,
        mat(0xffc46b, { emissive: 0xcc7a00, emissiveIntensity: 0.9 }));
    box(g, 0.78, 1.15, 0.05, 0.16, 0.42, 0.04, M.grey);
    doorSign(g, 'ASCENSORE', 0, 2.78, 0.06, 0);
    parent.add(g);
  }
  function chair(parent, x, y, z, ry) {
    var g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry || 0;
    box(g, 0, 0.46, 0, 0.48, 0.07, 0.46, M.black);
    box(g, 0, 0.82, 0.24, 0.48, 0.62, 0.07, M.black);
    [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(function (p) {
      box(g, p[0], 0.22, p[1], 0.05, 0.44, 0.05, M.metal);
    });
    parent.add(g);
  }
  function tree(parent, x, z) {
    cyl(parent, x, 1.1, z, 0.16, 2.2, M.woodDark, 8);
    var s = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 12), M.green);
    s.position.set(x, 3.4, z); s.castShadow = true;
    parent.add(s);
  }

  var OVAL = { cx: -32, cz: 0, rx: 16.5, rz: 18.5 };
  var Y = { base: -3.40, court: -2.22, dist: -1.80, entry: 0.00,
            foyer: 0.70, first: 5.20, roof: 9.20 };

  /* Esterno: terreno a livello 0, niente strutture/scale/porte fuori. */
  (function outside() {
    var shape = new THREE.Shape();
    shape.moveTo(-140, -85); shape.lineTo(140, -85);
    shape.lineTo(140, 85); shape.lineTo(-140, 85); shape.closePath();
    var h1 = new THREE.Path();
    h1.absellipse(OVAL.cx, 0, OVAL.rx + 0.4, OVAL.rz + 0.4, 0, Math.PI * 2, true, 0);
    var h2 = new THREE.Path();
    h2.moveTo(-16, -16.4); h2.lineTo(16, -16.4);
    h2.lineTo(16, 16.4); h2.lineTo(-16, 16.4); h2.closePath();
    shape.holes.push(h1, h2);
    var ground = new THREE.Mesh(new THREE.ShapeGeometry(shape), M.grass);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    gOutside.add(ground);
    box(gOutside, -6, -0.06, 27, 130, 0.1, 11, M.plaza);
    box(gOutside, -6, -0.06, -27, 130, 0.1, 11, M.plaza);
    [[-60, 25], [-47, 32], [28, 25], [40, 32], [-60, -25], [32, -28], [48, -21]]
      .forEach(function (p) { tree(gOutside, p[0], p[1]); });
  })();

  /* Seminterrato: due blocchi lunghi spogliatoio, corridoio largo, uscita in fondo. */
  (function basement() {
    ellipseSlab(gBase, OVAL.cx, Y.base - 0.25, 0, OVAL.rx, OVAL.rz, 0.25, M.floor);
    ellipseWall(gBase, OVAL.cx, Y.base, 0, OVAL.rx - 0.2, OVAL.rz - 0.2,
                Y.foyer - Y.base, M.wall, 0, Math.PI * 2);
    [-1, 1].forEach(function (s) {
      box(gBase, -33, Y.base + 1.55, s * 11.8, 16, 3.1, 6.4, M.wall); // dentro l'ovale, niente quadrati fuori
    });
    [['SPOGLIATOI A', -39], ['SPOGLIATOI ARBITRI', -33], ['PRIMO SOCCORSO', -27]]
      .forEach(function (d) { closedDoor(gBase, d[1], Y.base, -8.52, 0, d[0]); });
    [['SPOGLIATOI B', -39], ['MAGAZZINO', -33], ['LOCALE TECNICO', -27]]
      .forEach(function (d) { closedDoor(gBase, d[1], Y.base, 8.52, Math.PI, d[0]); });
    closedDoor(gBase, -47.6, Y.base, 0, Math.PI / 2, 'USCITA ATLETI');
    box(gBase, -47.3, Y.base + 3.0, 0, 0.1, 0.36, 1.3, M.green);
  })();

  /* Campo ribassato e tribune nord/sud. */
  (function court() {
    box(gCourt, 0, Y.court - 0.15, 0, 31, 0.3, 32, M.floor);
    box(gCourt, 0, Y.court + 0.02, 0, 28, 0.06, 15, M.wood);
    function line(x, z, w, d) { box(gCourt, x, Y.court + 0.07, z, w, 0.02, d, M.white); }
    line(0, -7.4, 28, 0.14); line(0, 7.4, 28, 0.14);
    line(-13.9, 0, 0.14, 15); line(13.9, 0, 0.14, 15); line(0, 0, 0.14, 15);
    [-11, 11].forEach(function (x) {
      line(x, 0, 0.14, 5.8);
      line(x > 0 ? 12.4 : -12.4, -2.9, 2.9, 0.14);
      line(x > 0 ? 12.4 : -12.4, 2.9, 2.9, 0.14);
    });
    var circ = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.85, 40), M.white);
    circ.rotation.x = -Math.PI / 2; circ.position.set(0, Y.court + 0.07, 0);
    gCourt.add(circ);
    [-1, 1].forEach(function (s) {
      cyl(gCourt, s * 14.6, Y.court + 1.95, 0, 0.14, 3.9, M.grey, 12);
      box(gCourt, s * 13.9, Y.court + 3.55, 0, 0.08, 1.1, 1.8, M.white);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 20), M.red);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(s * 13.45, Y.court + 3.05, 0);
      gCourt.add(ring);
      cyl(gCourt, 0, Y.court + 1.25, s * 8.6, 0.07, 2.5, M.blue, 10);
    });
    var net = box(gCourt, 0, Y.court + 1.95, 0, 0.04, 1.0, 17.2,
                  mat(0xffffff, { transparent: true, opacity: 0.45 }));
    net.castShadow = false;
    /* Tribune arretrate verso est: le scale dietro non arrivano sulla tribuna. */
    [-1, 1].forEach(function (s) {
      for (var r = 0; r < 7; r++) {
        box(gCourt, 2.5, Y.dist + 0.25 + r * 0.48, s * (10.6 + r * 0.85),
            23, 0.5, 0.9, M.stone);
        for (var i = 0; i < 26; i++) {
          box(gCourt, -8 + i * 0.85, Y.dist + 0.72 + r * 0.48,
              s * (10.6 + r * 0.85), 0.55, 0.42, 0.5, M.white);
        }
      }
      box(gCourt, 0, 0.4, s * 16.1, 31, 4.4, 0.3, M.wallOut);
      var gl = box(gCourt, 0, 4.6, s * 16.1, 31, 4.0, 0.12, M.glass);
      gl.castShadow = false;
      for (var c = -14; c <= 14; c += 4) {
        cyl(gCourt, c, 2.2, s * 15.7, 0.28, 8.8, M.white, 14);
      }
    });
    box(gCourt, 15.6, 2.2, 0, 0.35, 8.8, 32, M.wallOut); /* testata est: tutto muro */
    /* Distribuzione a fondo campo + scale sinistra/destra che portano di sotto. */
    box(gCourt, -15.2, Y.dist - 0.12, 0, 2.6, 0.24, 31, M.floor);
    /* Volta: travi lignee, niente pavimento sopra campo/canestro. */
    for (var x = -14; x <= 14; x += 3.5) {
      var pts = [];
      for (var t = -1; t <= 1.001; t += 0.125) {
        pts.push(new THREE.Vector3(x, 6.6 + 2.6 * (1 - t * t), t * 16.1));
      }
      var tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.14, 8), M.woodDark);
      tube.castShadow = true;
      gRoof.add(tube);
    }
    [-5, 5].forEach(function (z) {
      var duct = cyl(gRoof, 0, 8.7, z, 0.55, 30, M.grey, 18);
      duct.rotation.z = Math.PI / 2;
    });
  })();

  /* Piano terra: foyer, zona bar e riunioni con sedie centrali. */
  (function foyer() {
    ellipseSlab(gGround, OVAL.cx, Y.foyer - 0.28, 0, OVAL.rx, OVAL.rz, 0.28, M.floor, []);
    /* Involucro pieno; vetro solo all'ingresso (lato Scala A);
       verso il campo aperto con mini-muro basso anti-caduta. */
    /* Parte curva fuori vetrata da entrambi i lati (fascia bassa), muro sopra. */
    ellipseWall(gShell, OVAL.cx, Y.entry, 0, OVAL.rx, OVAL.rz, 3.4, M.glass,
                1.25, Math.PI * 2 - 0.85);
    ellipseWall(gShell, OVAL.cx, Y.entry + 3.4, 0, OVAL.rx, OVAL.rz, 5.2, M.wallOut,
                1.25, Math.PI * 2 - 1.25);
    /* porta interna rimossa su richiesta Nicolo */
    /* Entrando, sinistra e destra due scale diverse: una sale un po', una scende. */
    /* Scala B lato nord, con porta. */
    /* Muri di collegamento ovale-campo con porta: le scale dietro non si vedono. */
    [11,-11].forEach(function(z){ box(gGround, -19.5, Y.dist - 0.12, z, 9, 0.24, 10, M.floor); });
    closedDoor(gGround, -15, Y.entry, 16.5, 0, 'PORTA');
    closedDoor(gGround, -15, Y.entry, -16.5, Math.PI, 'PORTA');
    [16.2,-16.2].forEach(function(z){
      box(gShell, -18, 2.6, z, 16, 9.5, 0.45, M.wallOut);
    });
    for (var r = 0; r < 4; r++) for (var i = 0; i < 8; i++) {
      chair(gGround, -38 + i * 1.35, Y.foyer, -3.2 + r * 1.7, -Math.PI / 2);
    }
    [[-40, -10], [-40, 10], [-27, 8], [-27, -10]].forEach(function (p) {
      cyl(gGround, p[0], Y.foyer + 2.2, p[1], 0.42, 4.4, M.white, 18);
      var cone = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.45, 1.6, 18), M.white);
      cone.position.set(p[0], Y.foyer + 5.2, p[1]); cone.castShadow = true;
      gGround.add(cone);
    });
    ellipseSlab(gGround, OVAL.cx, Y.foyer + 6.1, 0, OVAL.rx - 3.5, OVAL.rz - 3.5,
                0.18, M.dark, [{ x: -24, z: -4, r: 3.8 }]);
    for (var fx = -42; fx <= -24; fx += 4.5) for (var fz = -9; fz <= 9; fz += 4.5) {
      cyl(gGround, fx, Y.foyer + 5.75, fz, 0.09, 0.55, M.black, 10);
    }
    elevator(gGround, -25.2, Y.foyer, -4);
  })();

  /* Scala a chiocciola piccola e interna, visibile. */
  (function spiral() {
    var cx = -24, cz = -4, R = 2.0, steps = 30;
    var a0 = -Math.PI / 2, a1 = Math.PI * 1.15;
    cyl(gGround, cx, (Y.foyer + Y.first) / 2, cz, 0.55, Y.first - Y.foyer, M.grey, 16);
    for (var i = 0; i < steps; i++) {
      var t = i / (steps - 1), a = a0 + (a1 - a0) * t;
      box(gGround, cx + Math.cos(a) * R, Y.foyer + (Y.first - Y.foyer) * t,
          cz + Math.sin(a) * R, 1.5, 0.14, 0.85, M.stone, -a + Math.PI / 2);
    }
    for (var j = 0; j < steps - 2; j += 2) {
      var t1 = j / (steps - 1), t2 = (j + 2) / (steps - 1);
      var b1 = a0 + (a1 - a0) * t1, b2 = a0 + (a1 - a0) * t2, rr = R + 0.72;
      [0.95, 0.65, 0.35].forEach(function (h) {
        rail(gGround, cx + Math.cos(b1) * rr, Y.foyer + (Y.first - Y.foyer) * t1 + h,
             cz + Math.sin(b1) * rr,
             cx + Math.cos(b2) * rr, Y.foyer + (Y.first - Y.foyer) * t2 + h,
             cz + Math.sin(b2) * rr);
      });
    }
  })();

  /* Piano primo: spogliatoi, uscita sicurezza, chiocciola + ascensore a fianco. */
  (function first() {
    ellipseSlab(gFirst, -38, Y.first - 0.28, 0, 9.5, 11, 0.28, M.floor, [
      { x: -24, z: -4, r: 3.8 }
    ]);
    ellipseWall(gFirst, -38, Y.first, 0, 9.5, 11, 2.75, M.wall,
                0.8, Math.PI * 2 - 0.8);
    ellipseWall(gFirst, -38, Y.first, 0, 9.5, 11, 1.05, M.wall, -0.8, 0.8);
    box(gFirst, -42, Y.first + 1.4, 0, 8, 2.8, 18, M.wall);
    closedDoor(gFirst, -37.9, Y.first, -6, Math.PI / 2, 'SPOGLIATOI C');
    closedDoor(gFirst, -37.9, Y.first, 6, Math.PI / 2, 'SPOGLIATOI D');
    elevator(gFirst, -25.2, Y.first, -4);
    box(gFirst, -27.5, Y.first + 0.03, -4, 4.5, 0.06, 5.5, M.plaza);
    closedDoor(gFirst, -30, Y.first, 14.6, Math.PI, 'USCITA DI SICUREZZA');
    box(gFirst, -30, Y.first + 3.0, 14.4, 1.3, 0.36, 0.1, M.green);
    ellipseSlab(gRoof, OVAL.cx, Y.roof, 0, OVAL.rx + 0.3, OVAL.rz + 0.3, 0.3, M.roof);
    ellipseWall(gRoof, OVAL.cx, Y.roof - 0.6, 0, OVAL.rx + 0.3, OVAL.rz + 0.3, 0.6,
                M.wallOut, 0, Math.PI * 2);
  })();

  /* Solo grandi scritte. */
  bigLabel('PIANO TERRA · ZONA BAR E RIUNIONI', -34, 4.4, 0);
  bigLabel('PIANO PRIMO · SPOGLIATOI', -36, 10.2, 0);
  bigLabel('PIANO INTERRATO · SPOGLIATOI', -34, -0.9, 0);
  bigLabel('CAMPO E TRIBUNE', 2, 8.4, 0);

  /* Orbita: trascina per girare, rotella/pizzica per zoom, tasto destro per spostare. */
  var target = new THREE.Vector3(-14, 1, 0);
  var sph = { theta: 0.65, phi: 1.02, radius: 108 };
  function applyCamera() {
    sph.phi = Math.max(0.15, Math.min(1.48, sph.phi));
    sph.radius = Math.max(28, Math.min(230, sph.radius));
    camera.position.set(
      target.x + sph.radius * Math.sin(sph.phi) * Math.sin(sph.theta),
      target.y + sph.radius * Math.cos(sph.phi),
      target.z + sph.radius * Math.sin(sph.phi) * Math.cos(sph.theta));
    camera.lookAt(target);
  }
  var drag = null, pinch = 0, el = renderer.domElement;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', function (e) {
    drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) {
      var s = sph.radius / 900, fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      var right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize();
      target.addScaledVector(right, -dx * s);
      target.y = Math.max(-4, Math.min(12, target.y + dy * s));
    } else {
      sph.theta -= dx * 0.005; sph.phi -= dy * 0.005;
    }
    applyCamera();
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) {
    el.addEventListener(ev, function () { drag = null; });
  });
  el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.addEventListener('wheel', function (e) {
    e.preventDefault();
    sph.radius *= e.deltaY > 0 ? 1.09 : 0.92;
    applyCamera();
  }, { passive: false });
  el.addEventListener('touchmove', function (e) {
    if (e.touches.length === 2) {
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                         e.touches[0].clientY - e.touches[1].clientY);
      if (pinch) { sph.radius *= pinch / d; applyCamera(); }
      pinch = d;
    }
  }, { passive: true });
  el.addEventListener('touchend', function () { pinch = 0; });

  var VIEWS = {
    aerea: { t: [-14, 1, 0], theta: 0.65, phi: 1.02, r: 108, level: 'tutti' },
    ingresso: { t: [-24, 1.5, 8], theta: 0.95, phi: 1.25, r: 54, level: 'terra' },
    foyer: { t: [-34, 2.5, 0], theta: 1.35, phi: 1.05, r: 60, level: 'terra' },
    scala: { t: [-24, 3, -4], theta: 1.1, phi: 1.1, r: 44, level: 'terra' },
    primo: { t: [-34, 6, 0], theta: 0.9, phi: 0.95, r: 64, level: 'primo' },
    campo: { t: [0, 0, 0], theta: 0.5, phi: 1.05, r: 74, level: 'terra' },
    tribuna: { t: [2, 0, 6], theta: -0.4, phi: 1.1, r: 68, level: 'terra' },
    seminterrato: { t: [-34, -2, 0], theta: 0.9, phi: 0.95, r: 64, level: 'seminterrato' }
  };
  var roofVeiled = true, currentLevel = 'tutti';
  function setLevel(level) {
    currentLevel = level;
    gBase.visible = level === 'tutti' || level === 'seminterrato';
    gGround.visible = level === 'tutti' || level === 'terra';
    gCourt.visible = level === 'tutti' || level === 'terra';
    gFirst.visible = level === 'tutti' || level === 'primo';
    gShell.visible = level === 'tutti';
    gRoof.visible = level === 'tutti' && roofVeiled;
    root.querySelectorAll('[data-level]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-level') === level);
    });
  }
  function goView(name) {
    var v = VIEWS[name]; if (!v) return;
    target.set(v.t[0], v.t[1], v.t[2]);
    sph.theta = v.theta; sph.phi = v.phi; sph.radius = v.r * (camera.aspect < 0.8 ? 0.68 : 1);
    setLevel(v.level); applyCamera();
    root.querySelectorAll('[data-view]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-view') === name);
    });
  }
  root.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () { goView(b.getAttribute('data-view')); });
  });
  root.querySelectorAll('[data-level]').forEach(function (b) {
    b.addEventListener('click', function () { setLevel(b.getAttribute('data-level')); });
  });
  var roofBtn = root.querySelector('.p3d-btn-roof');
  if (roofBtn) roofBtn.addEventListener('click', function () {
    roofVeiled = !roofVeiled;
    roofBtn.textContent = roofVeiled ? 'Copertura: velata' : 'Copertura: nascosta';
    gRoof.visible = roofVeiled && currentLevel === 'tutti';
  });
  var labelsBtn = root.querySelector('.p3d-btn-labels');
  if (labelsBtn) labelsBtn.addEventListener('click', function () {
    gLabels.visible = !gLabels.visible;
    labelsBtn.classList.toggle('on', gLabels.visible);
  });
  var infoBtn = root.querySelector('.p3d-btn-info'), info = root.querySelector('.p3d-info');
  if (infoBtn && info) infoBtn.addEventListener('click', function () {
    info.classList.toggle('open');
  });

  function resize() {
    var w = holder.clientWidth || 900, h = holder.clientHeight || 560;
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    camera.aspect = w / h; camera.fov = camera.aspect < 0.8 ? 62 : 46; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize(); goView('aerea');
  (function loop() { requestAnimationFrame(loop); renderer.render(scene, camera); })();
})();
