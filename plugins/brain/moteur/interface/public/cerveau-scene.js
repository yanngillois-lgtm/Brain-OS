/* Brain OS — la scène 3D du cerveau : un cerveau en particules qui s'assemble, des lobes colorés, les zones et leurs
   neurones, des synapses courbes parcourues d'influx, des ondes de choc et un halo lumineux.
   Reprise de la scène du « second cerveau » de l'incubateur. Chargée seulement à l'ouverture du cerveau (cerveau.js),
   avec Three.js embarqué dans vendor/ : rien ne vient d'internet. */
import * as T from '/vendor/three.min.js';

/** Appareil modeste (tactile ou peu de cœurs) : moins de particules, pas de halo plein écran. */
const modeste = () => matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
/** Le réglage « moins d'animations » du système : rien ne bouge tout seul. */
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const cleDe = (sel) => (sel ? `${sel.type === 'zone' ? 'z' : 'n'}:${sel.id}` : null);
const lisse = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/** Aléatoire déterministe : un neurone garde sa place d'une visite à l'autre. */
function graine(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i += 1) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- La place de chaque zone dans le volume du cerveau ----------
const norme = ([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Direction du centre d'un lobe (répartition régulière sur la sphère). */
function directionLobe(i, n) {
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  const phi = i * Math.PI * (3 - Math.sqrt(5)) + 0.6;
  return [Math.cos(phi) * r, y, Math.sin(phi) * r];
}
/** Chaque zone est regroupée avec les zones de son lobe, légèrement en retrait de l'écorce. */
function placesDesZones(lobes, zones) {
  const places = {};
  lobes.forEach((lobe, li) => {
    const centre = directionLobe(li, lobes.length);
    const t1 = norme(croix(centre, Math.abs(centre[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const t2 = croix(centre, t1);
    const siennes = zones.filter((z) => z.lobe === lobe.id);
    siennes.forEach((zone, k) => {
      const angle = (k / siennes.length) * Math.PI * 2 + li;
      const ecart = siennes.length > 7 ? 0.74 : siennes.length > 4 ? 0.62 : 0.5;
      const d = norme(centre.map((v, a) => v + (t1[a] * Math.cos(angle) + t2[a] * Math.sin(angle)) * ecart));
      places[zone.id] = [d[0] * 1.28, d[1] * 0.84, d[2] * 1.05];
    });
  });
  return places;
}

// ---------- Les pièces de la scène ----------
function textureHalo() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

/** Étiquette flottante (zone, ou neurone suggéré avec `petit`). */
function etiquette(texte, { petit = false } = {}) {
  const c = document.createElement('canvas');
  c.width = petit ? 384 : 512; c.height = petit ? 64 : 96;
  const g = c.getContext('2d');
  g.font = `600 ${petit ? 28 : 38}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 12;
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.fillText(texte, c.width / 2, c.height / 2, c.width - 16);
  const tex = new T.CanvasTexture(c);
  tex.userData.propre = true;
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  s.scale.set(petit ? 0.78 : 0.82, petit ? 0.13 : 0.155, 1);
  s.renderOrder = 5;
  return s;
}

const ECORCE_SOMMETS = `
  attribute vec3 aEparpille;
  attribute vec3 aCouleur;
  attribute float aGraine;
  uniform float uTemps, uAssemble, uTaille, uForceFoyer;
  uniform vec3 uFoyer;
  varying vec3 vCouleur;
  varying float vAlpha;
  void main() {
    // Assemblage : chaque particule rejoint sa place dans le cerveau, avec un léger décalage.
    float d = clamp(uAssemble * 1.6 - aGraine * 0.6, 0.0, 1.0);
    d = d * d * (3.0 - 2.0 * d);
    vec3 p = mix(aEparpille, position, d) * (1.0 + sin(uTemps * 0.8) * 0.012);
    // Vagues d'activité qui parcourent l'écorce.
    float vague = sin(position.x * 3.2 + position.y * 2.1 - uTemps * 1.4) * sin(position.z * 2.4 + uTemps * 0.6);
    float act = smoothstep(0.55, 1.0, vague);
    float scintille = 0.75 + 0.25 * sin(uTemps * 2.0 + aGraine * 40.0);
    // La zone explorée s'illumine.
    float foyer = uForceFoyer * smoothstep(1.0, 0.0, distance(position, uFoyer));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uTaille * (1.0 + act * 0.9 + foyer * 1.3) / -mv.z;
    gl_Position = projectionMatrix * mv;
    // Écorce discrète (on voit les neurones à l'intérieur) ; la zone explorée reste mise en valeur.
    vCouleur = aCouleur * (0.42 + act * 0.75 + foyer * 1.1) * scintille;
    vAlpha = d;
  }`;
const ECORCE_FRAGMENTS = `
  uniform float uOpacite;
  varying vec3 vCouleur;
  varying float vAlpha;
  void main() {
    float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(vCouleur, a * a * uOpacite * vAlpha);
  }`;

/** Cerveau en particules : deux hémisphères plissés, cervelet et tronc. Chaque particule prend la teinte du lobe le plus proche. */
function ecorce(nombre, lobes, densite) {
  const pos = new Float32Array(nombre * 3); const eparpille = new Float32Array(nombre * 3); const coul = new Float32Array(nombre * 3); const grains = new Float32Array(nombre);
  const fond = new T.Color('#6366f1'); const teinte = new T.Color(); const c = new T.Color();
  const couleurs = lobes.map((l) => new T.Color(l.couleur));
  for (let i = 0; i < nombre; i += 1) {
    const part = Math.random();
    let x; let y; let z;
    if (part < 0.86) {
      // Hémisphères : surtout l'écorce, un peu de matière à l'intérieur.
      const u = Math.random() * 2 - 1; const th = Math.random() * Math.PI * 2; const r = Math.sqrt(1 - u * u);
      x = r * Math.cos(th); y = u; z = r * Math.sin(th);
      const pli = 1 + 0.05 * Math.sin(x * 9 + Math.sin(z * 7) * 1.5) * Math.cos(y * 8 + z * 5);
      const k = (Math.random() < 0.93 ? 0.94 + Math.random() * 0.08 : Math.cbrt(Math.random()) * 0.9) * pli;
      x *= k; y *= k; z *= k;
      x = Math.sign(x || 1) * (Math.abs(x) * 0.93 + 0.07); // sillon entre les deux hémisphères
      if (y < 0) y *= 0.76;
      x *= 1 - 0.1 * Math.max(0, z); // avant un peu plus étroit
    } else if (part < 0.97) {
      // Cervelet, à l'arrière en bas.
      const u = Math.random() * 2 - 1; const th = Math.random() * Math.PI * 2; const r = Math.sqrt(1 - u * u); const k = 0.85 + Math.random() * 0.15;
      x = r * Math.cos(th) * 0.5 * k; y = -0.66 + u * 0.24 * k; z = -0.62 + r * Math.sin(th) * 0.3 * k;
    } else {
      // Tronc cérébral.
      const th = Math.random() * Math.PI * 2; const h = Math.random();
      x = Math.cos(th) * 0.09; y = -0.72 - h * 0.5; z = -0.28 + Math.sin(th) * 0.09 - h * 0.08;
    }
    pos.set([x * 1.7, y * 1.15, z * 1.4], i * 3);
    const sr = 6 + Math.random() * 5; const su = Math.random() * 2 - 1; const st = Math.random() * Math.PI * 2; const sq = Math.sqrt(1 - su * su);
    eparpille.set([sq * Math.cos(st) * sr, su * sr, sq * Math.sin(st) * sr], i * 3);
    let meilleur = 0; let proche = -2;
    const l = Math.hypot(x, y, z) || 1;
    lobes.forEach((lobe, k) => { const p = (x * lobe.dir[0] + y * lobe.dir[1] + z * lobe.dir[2]) / l; if (p > proche) { proche = p; meilleur = k; } });
    teinte.copy(couleurs[meilleur] || fond);
    c.copy(fond).lerp(teinte, 0.25 + 0.5 * Math.max(0, proche));
    coul.set([c.r, c.g, c.b], i * 3);
    grains[i] = Math.random();
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('aEparpille', new T.BufferAttribute(eparpille, 3));
  geo.setAttribute('aCouleur', new T.BufferAttribute(coul, 3));
  geo.setAttribute('aGraine', new T.BufferAttribute(grains, 1));
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 12);
  const matiere = new T.ShaderMaterial({
    uniforms: { uTemps: { value: 0 }, uAssemble: { value: 0 }, uTaille: { value: 34 * densite }, uOpacite: { value: 0.5 }, uFoyer: { value: new T.Vector3() }, uForceFoyer: { value: 0 } },
    vertexShader: ECORCE_SOMMETS, fragmentShader: ECORCE_FRAGMENTS, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  });
  return new T.Points(geo, matiere);
}

/** Ciel étoilé lointain autour du cerveau. */
function etoiles(nombre, map) {
  const pos = new Float32Array(nombre * 3); const coul = new Float32Array(nombre * 3);
  const c = new T.Color();
  for (let i = 0; i < nombre; i += 1) {
    const u = Math.random() * 2 - 1; const th = Math.random() * Math.PI * 2; const r = Math.sqrt(1 - u * u); const d = 22 + Math.random() * 30;
    pos.set([r * Math.cos(th) * d, u * d, r * Math.sin(th) * d], i * 3);
    c.setHSL(0.6 + Math.random() * 0.2, 0.6, 0.55 + Math.random() * 0.35);
    coul.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(coul, 3));
  return new T.Points(geo, new T.PointsMaterial({ size: 0.28, map, vertexColors: true, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }));
}

/** Nébuleuses colorées en arrière-plan. */
function nebuleuses(map) {
  const groupe = new T.Group();
  [['#4f46e5', [-9, 4, -16], 26], ['#c026d3', [11, -5, -18], 24], ['#0891b2', [2, 9, -22], 22], ['#7c3aed', [-4, -9, 14], 20]].forEach(([color, p, taille]) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, opacity: 0.08, blending: T.AdditiveBlending, depthWrite: false }));
    s.position.set(...p);
    s.scale.setScalar(taille);
    groupe.add(s);
  });
  return groupe;
}

/** Anneau lumineux qui orbite autour d'une zone. */
function anneau(rayon, color) {
  const a = new T.Mesh(new T.TorusGeometry(rayon, rayon * 0.035, 6, 48), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
  a.rotation.x = Math.PI / 2.4;
  return a;
}

function liberer(objet) {
  objet.traverse((o) => {
    if (o.geometry && !o.geometry.userData.partagee) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => { if (m.map && m.map.userData && m.map.userData.propre) m.map.dispose(); m.dispose(); });
  });
}

/** Rendu avec halo lumineux (bloom) ; sans halo sur les appareils modestes. */
function chaineDeRendu(rendu, scene, camera, avecHalo) {
  if (!avecHalo) return { rendre: () => rendu.render(scene, camera), taille: () => {}, liberer: () => {} };
  const compose = new T.EffectComposer(rendu);
  compose.addPass(new T.RenderPass(scene, camera));
  const halo = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.42, 0.55, 0.55);
  compose.addPass(halo);
  compose.addPass(new T.OutputPass());
  return { rendre: () => compose.render(), taille: (l, h) => compose.setSize(l, h), liberer: () => { halo.dispose(); compose.dispose(); } };
}

/** Ondes de choc : anneaux qui s'élargissent face à la caméra (sélection, naissance d'un neurone). */
function ondesDeChoc(scene, camera) {
  const reserve = Array.from({ length: 5 }, () => {
    const maille = new T.Mesh(new T.RingGeometry(0.9, 1, 64), new T.MeshBasicMaterial({ transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    maille.visible = false;
    scene.add(maille);
    return { maille, vie: 0, taille: 1 };
  });
  return {
    lancer(position, couleur, taille = 0.9) {
      const o = reserve.find((p) => p.vie <= 0) || reserve[0];
      o.maille.position.copy(position);
      o.maille.material.color.copy(couleur);
      o.vie = 1; o.taille = taille; o.maille.visible = true;
    },
    avancer(dt) {
      reserve.forEach((o) => {
        if (o.vie <= 0) return;
        o.vie -= dt * 1.1;
        const k = 1 - Math.max(o.vie, 0);
        o.maille.scale.setScalar(0.05 + k * o.taille);
        o.maille.material.opacity = Math.max(o.vie, 0) * 0.9;
        o.maille.quaternion.copy(camera.quaternion);
        if (o.vie <= 0) o.maille.visible = false;
      });
    },
  };
}

const milieu = new T.Vector3();
/** Point de contrôle d'une synapse courbe : le milieu, poussé vers l'extérieur du cerveau. */
function controleSynapse(a, b, courbure, vers) {
  milieu.addVectors(a, b).multiplyScalar(0.5);
  const l = milieu.length() || 1;
  return vers.copy(milieu).multiplyScalar(1 + (courbure * a.distanceTo(b)) / l);
}
/** Point d'une courbe de Bézier quadratique (a → contrôle → b) à la fraction t. */
function bezier(a, c, b, t, vers) {
  const u = 1 - t;
  return vers.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z);
}

/**
 * Crée la scène dans `conteneur`. `surChoix({ type: 'zone' | 'neurone' | 'fantome', id })` au clic, `surSurvol` au passage de la souris.
 * Rend { poser(donnees, suggestions), choisir(selection), viser(zones), liberer() }.
 */
export function creerScene(conteneur, lobes, surChoix, surSurvol = () => {}) {
  const bas = modeste();
  const fige = calme();
  const PAS = bas ? 6 : 10; // segments par synapse courbe
  const densite = Math.min(window.devicePixelRatio || 1, bas ? 1.5 : 2);
  const rendu = new T.WebGLRenderer({ antialias: true });
  rendu.setPixelRatio(densite);
  const toile = rendu.domElement;
  toile.className = 'cerveau-toile';
  conteneur.appendChild(toile);

  const scene = new T.Scene();
  scene.background = new T.Color('#03030a');
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 120);
  camera.position.set(3.4, 1.1, 3.4);
  const commandes = new T.OrbitControls(camera, toile);
  Object.assign(commandes, { enableDamping: true, dampingFactor: 0.08, autoRotate: !fige, autoRotateSpeed: 0.5, enablePan: false, minDistance: 2.2, maxDistance: 13 });
  const chaine = chaineDeRendu(rendu, scene, camera, !bas);

  const halo = textureHalo();
  const ciel = etoiles(bas ? 700 : 1800, halo);
  const nuages = nebuleuses(halo);
  const coque = ecorce(bas ? 5000 : 14000, lobes.map((l, i) => ({ dir: directionLobe(i, lobes.length), couleur: l.couleur })), densite);
  const graphe = new T.Group();
  const fantomes = new T.Group();
  scene.add(ciel, nuages, coque, graphe, fantomes);
  const ondes = ondesDeChoc(scene, camera);
  const reglages = coque.material.uniforms;
  // Une seule forme pour tous les neurones : un Brain peut en compter plus d'un millier.
  const formeCoeur = new T.SphereGeometry(1, 14, 14); formeCoeur.userData.partagee = true;
  const formeTouche = new T.SphereGeometry(1, 8, 8); formeTouche.userData.partagee = true;

  const rayon = new T.Raycaster();
  const pointeur = new T.Vector2();
  const cible = new T.Vector3();
  const blanc = new T.Color('#ffffff');
  let noeuds = []; let segments = []; let parCle = {}; let lignes = null; let influx = null; let choisie = null; let voisins = new Set();
  let noeudsFantomes = []; let suggestions = {}; let connus = null;
  let distanceBase = 4.2; let distanceVol = 4.2; let vol = 0; let intro = fige ? 1 : 0; let mesure = false;
  const decalage = new T.Vector3(); const controle = new T.Vector3(); const p0 = new T.Vector3(); const p1 = new T.Vector3(); const vue = new T.Vector3(); const dir = new T.Vector3();

  function ajouterNoeud(cle, type, id, pos, couleur, taille, { phase = 0, flotte = 0, opacite = 1, parent = graphe } = {}) {
    const groupe = new T.Group();
    groupe.position.copy(pos);
    // Cœur clair et petit, entouré d'un halo de la couleur de la zone.
    // Toujours dessinés par-dessus l'écorce : les neurones restent visibles à l'intérieur du cerveau.
    const coeur = new T.Mesh(formeCoeur, new T.MeshBasicMaterial({ color: couleur.clone().lerp(blanc, 0.3), transparent: true, opacity: opacite, depthTest: false }));
    coeur.scale.setScalar(taille);
    coeur.renderOrder = 4;
    const lueur = new T.Sprite(new T.SpriteMaterial({ map: halo, color: couleur, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }));
    lueur.renderOrder = 3;
    lueur.scale.setScalar(taille * 9);
    const touche = new T.Mesh(formeTouche, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    touche.scale.setScalar(taille * 2.4);
    touche.userData = { type, id };
    groupe.add(coeur, lueur, touche);
    parent.add(groupe);
    return { cle, type, groupe, coeur, lueur, touche, couleur, base: pos.clone(), phase, flotte: fige ? 0 : flotte, opacite };
  }

  function tampons(nombre) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(nombre * 3), 3));
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(nombre * 3), 3));
    geo.boundingSphere = new T.Sphere(new T.Vector3(), 6);
    return geo;
  }

  /** Pose les zones, les neurones et leurs liens. `donnees` = { zones, liens_zones, neurones, liens }. */
  function poser(donnees, prochaines = {}) {
    suggestions = prochaines;
    liberer(graphe);
    graphe.clear();
    noeuds = []; segments = []; parCle = {};
    const suivre = (n) => { noeuds.push(n); parCle[n.cle] = n; return n; };
    const places = placesDesZones(lobes, donnees.zones);
    const regions = {};
    donnees.zones.forEach((zone, i) => {
      const couleur = new T.Color(zone.couleur);
      const n = suivre(ajouterNoeud(`z:${zone.id}`, 'zone', zone.id, new T.Vector3(...(places[zone.id] || [0, 0, 0])), couleur, 0.05, { phase: i, flotte: 0.015 }));
      n.anneau = anneau(0.13, couleur);
      n.etiquette = etiquette(zone.nom);
      n.etiquette.position.set(0, 0.22, 0);
      n.groupe.add(n.anneau, n.etiquette);
      regions[zone.id] = n;
    });
    donnees.liens_zones.forEach(([a, b]) => { if (regions[a] && regions[b]) segments.push({ a: regions[a], b: regions[b], couleur: regions[a].couleur, cles: [`z:${a}`, `z:${b}`], poids: 0.42, courbure: 0.22 }); });
    const parZone = {};
    donnees.neurones.forEach((n) => { parZone[n.zone] = (parZone[n.zone] || 0) + 1; });
    donnees.neurones.forEach((item) => {
      const region = regions[item.zone] || regions.autre;
      if (!region) return;
      const alea = graine(item.id);
      // Une zone très peuplée s'étale un peu plus, pour que ses neurones restent distincts.
      const ampleur = Math.min(1.9, 1 + (parZone[item.zone] || 0) / 70);
      const dehors = new T.Vector3(alea() * 2 - 1, alea() * 2 - 1, alea() * 2 - 1).normalize().multiplyScalar((0.26 + alea() * 0.22) * ampleur);
      const n = suivre(ajouterNoeud(`n:${item.id}`, 'neurone', item.id, region.base.clone().add(dehors), region.couleur, item.genre === 'note' ? 0.026 : 0.034, { phase: alea() * 6.28, flotte: 0.05, opacite: item.lecture_seule ? 0.55 : 1 }));
      // Naissance d'un neurone : il grandit depuis zéro, avec une onde de choc.
      if (connus && !connus.has(item.id)) { n.groupe.scale.setScalar(0.01); if (!fige) ondes.lancer(n.base, region.couleur, 1.3); }
      segments.push({ a: region, b: n, couleur: region.couleur, cles: [region.cle, n.cle], poids: 0.4, courbure: 0.05 });
    });
    connus = new Set(donnees.neurones.map((i) => i.id));
    donnees.liens.forEach(([a, b]) => {
      if (parCle[`n:${a}`] && parCle[`n:${b}`]) segments.push({ a: parCle[`n:${a}`], b: parCle[`n:${b}`], couleur: blanc, cles: [`n:${a}`, `n:${b}`], poids: 0.5, courbure: 0.15 });
    });
    segments.forEach((s) => { s.depart = graine(s.cles.join())(); s.vitesse = fige ? 0 : 0.1 + s.depart * 0.22; s.elan = 0; });
    lignes = new T.LineSegments(tampons(segments.length * PAS * 2), new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    influx = new T.Points(tampons(segments.length * 2), new T.PointsMaterial({ size: 0.09, map: halo, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
    graphe.add(lignes, influx);
    choisir(choisie, true);
  }

  /** Neurones suggérés (pas encore créés) autour de la zone explorée. */
  function montrerFantomes(zoneId) {
    liberer(fantomes);
    fantomes.clear();
    noeudsFantomes = [];
    const region = parCle[`z:${zoneId}`];
    const titres = (zoneId && suggestions[zoneId]) || [];
    if (!region || !titres.length) return;
    const versDehors = region.base.clone().normalize();
    const points = [];
    titres.forEach((titre, i) => {
      const alea = graine(`${zoneId}|${titre}`);
      const d = new T.Vector3(alea() * 2 - 1, alea() * 2 - 1, alea() * 2 - 1).normalize().add(versDehors.clone().multiplyScalar(0.9)).normalize().multiplyScalar(0.62);
      const n = ajouterNoeud(`f:${zoneId}|${titre}`, 'fantome', `${zoneId}|${titre}`, region.base.clone().add(d), blanc, 0.028, { phase: i * 2.1, opacite: 0.55, parent: fantomes });
      const e = etiquette(`+ ${titre}`, { petit: true });
      e.position.set(0, 0.15, 0);
      n.groupe.add(e);
      n.groupe.scale.setScalar(fige ? 1 : 0.01);
      noeudsFantomes.push(n);
      points.push(region.base, n.base);
    });
    const tirets = new T.LineSegments(new T.BufferGeometry().setFromPoints(points), new T.LineDashedMaterial({ color: region.couleur, dashSize: 0.035, gapSize: 0.03, transparent: true, opacity: 0.6 }));
    tirets.computeLineDistances();
    fantomes.add(tirets);
  }

  function choisir(sel, silence = false) {
    const avant = choisie;
    choisie = typeof sel === 'string' || sel === null ? sel : cleDe(sel);
    if (choisie && !parCle[choisie]) choisie = null;
    voisins = new Set();
    segments.forEach((s) => { if (s.cles.includes(choisie)) { s.cles.forEach((k) => voisins.add(k)); if (choisie !== avant) s.elan = 1; } });
    cible.copy(choisie ? parCle[choisie].base : new T.Vector3()).multiplyScalar(choisie ? 0.9 : 0);
    montrerFantomes(choisie && choisie.startsWith('z:') ? choisie.slice(2) : null);
    if (choisie && choisie !== avant && !silence && !fige) ondes.lancer(parCle[choisie].base, parCle[choisie].couleur, choisie.startsWith('z:') ? 1.5 : 0.9);
    // Vol de caméra vers la zone ou le neurone choisi.
    distanceVol = !choisie ? distanceBase : Math.min(distanceBase, choisie.startsWith('z:') ? 3.4 : 2.6);
    vol = Math.max(vol, 80);
  }

  const horloge = new T.Clock();
  const coul = new T.Color();
  let image; let dernier = 0; let arrete = false;
  function dessiner() {
    if (arrete) return;
    image = requestAnimationFrame(dessiner);
    const t = horloge.getElapsedTime();
    const dt = Math.min(t - dernier, 0.05);
    dernier = t;
    // Intro : les particules s'assemblent, puis les zones et les synapses s'allument.
    if (intro < 1) intro = Math.min(1, intro + dt / 3.2);
    const eveil = lisse(0.5, 1, intro);
    reglages.uTemps.value = fige ? 0 : t;
    reglages.uAssemble.value = intro;
    reglages.uForceFoyer.value += ((choisie ? 1 : 0) - reglages.uForceFoyer.value) * 0.06;
    if (choisie) reglages.uFoyer.value.lerp(parCle[choisie].base, 0.08);
    if (!fige) { ciel.rotation.x = t * 0.004; nuages.rotation.y = t * 0.01; }

    vue.copy(camera.position).sub(commandes.target).normalize();
    noeuds.forEach((n) => {
      if (n.flotte) n.groupe.position.set(n.base.x + Math.sin(t * 0.9 + n.phase) * n.flotte, n.base.y + Math.cos(t * 0.7 + n.phase * 1.3) * n.flotte, n.base.z + Math.sin(t * 0.6 + n.phase * 0.7) * n.flotte);
      const actif = !choisie || voisins.has(n.cle) || n.cle === choisie;
      const but = (n.cle === choisie ? 1.9 : choisie && voisins.has(n.cle) ? 1.3 : 1) * (0.4 + 0.6 * eveil);
      n.groupe.scale.setScalar(n.groupe.scale.x + (but - n.groupe.scale.x) * 0.12);
      const op = (actif ? 1 : 0.07) * n.opacite * eveil;
      n.coeur.material.opacity += (op - n.coeur.material.opacity) * 0.12;
      n.lueur.material.opacity = n.coeur.material.opacity * 0.4 * (fige ? 1 : 1 + 0.3 * Math.sin(t * 2 + n.phase));
      if (n.anneau) {
        if (!fige) { n.anneau.rotation.z = t * 0.6 + n.phase; n.anneau.rotation.y = Math.sin(t * 0.3 + n.phase) * 0.5; }
        n.anneau.material.opacity = n.coeur.material.opacity * 0.5;
        // Étiquettes : nettes face à la caméra, estompées à l'arrière ou hors de la sélection.
        const face = lisse(-0.15, 0.55, dir.copy(n.base).normalize().dot(vue));
        const voulu = choisie ? (actif ? 1 : 0.05) : 0.1 + face * 0.85;
        n.etiquette.material.opacity += (voulu * eveil - n.etiquette.material.opacity) * 0.1;
      }
    });
    noeudsFantomes.forEach((n) => {
      n.groupe.scale.setScalar(n.groupe.scale.x + (1 - n.groupe.scale.x) * 0.1);
      n.coeur.material.opacity = fige ? 0.75 : 0.6 + 0.3 * Math.sin(t * 2.4 + n.phase);
      n.lueur.material.opacity = n.coeur.material.opacity * 0.6;
    });

    if (lignes) {
      const lp = lignes.geometry.attributes.position; const lc = lignes.geometry.attributes.color;
      const pp = influx.geometry.attributes.position; const pc = influx.geometry.attributes.color;
      segments.forEach((s, i) => {
        const a = s.a.groupe.position; const b = s.b.groupe.position;
        controleSynapse(a, b, s.courbure, controle);
        s.elan *= 0.97;
        const k = (!choisie ? s.poids : s.cles.includes(choisie) ? 1 : 0.04) * eveil;
        const f = (t * s.vitesse * (1 + s.elan * 4) + s.depart) % 1;
        p0.copy(a);
        for (let j = 1; j <= PAS; j += 1) {
          const u = j / PAS;
          bezier(a, controle, b, u, p1);
          // L'influx éclaire la synapse sur son passage (deux influx par synapse).
          const d1 = Math.abs(u - f); const d2 = Math.abs(u - ((f + 0.5) % 1));
          const energie = 1 + 3.2 * (Math.exp(-d1 * d1 * 160) + Math.exp(-d2 * d2 * 160));
          coul.copy(s.couleur).multiplyScalar(k * energie * 0.55);
          const v = (i * PAS + j - 1) * 2;
          lp.setXYZ(v, p0.x, p0.y, p0.z); lp.setXYZ(v + 1, p1.x, p1.y, p1.z);
          lc.setXYZ(v, coul.r, coul.g, coul.b); lc.setXYZ(v + 1, coul.r, coul.g, coul.b);
          p0.copy(p1);
        }
        coul.copy(s.couleur).multiplyScalar(k * 1.8);
        bezier(a, controle, b, f, p1);
        pp.setXYZ(i * 2, p1.x, p1.y, p1.z); pc.setXYZ(i * 2, coul.r, coul.g, coul.b);
        bezier(a, controle, b, (f + 0.5) % 1, p1);
        pp.setXYZ(i * 2 + 1, p1.x, p1.y, p1.z); pc.setXYZ(i * 2 + 1, coul.r, coul.g, coul.b);
      });
      lp.needsUpdate = true; lc.needsUpdate = true; pp.needsUpdate = true; pc.needsUpdate = true;
    }
    ondes.avancer(dt);
    commandes.autoRotate = !choisie && !fige;
    commandes.target.lerp(cible, 0.05);
    if (vol > 0) {
      vol -= 1;
      decalage.copy(camera.position).sub(commandes.target);
      decalage.setLength(decalage.length() + (distanceVol - decalage.length()) * 0.045);
      camera.position.copy(commandes.target).add(decalage);
    }
    commandes.update();
    chaine.rendre();
  }
  dessiner();

  const viser = (e) => {
    const r = toile.getBoundingClientRect();
    pointeur.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(pointeur, camera);
    const touche = rayon.intersectObjects([...noeudsFantomes, ...noeuds].map((n) => n.touche), false)[0];
    return touche ? touche.object.userData : null;
  };
  let appui = null;
  const surAppui = (e) => { appui = { x: e.clientX, y: e.clientY }; surSurvol(null); };
  const surRelache = (e) => {
    if (appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) < 6) {
      const touche = viser(e);
      surChoix(touche ? { type: touche.type, id: touche.id } : null);
    }
    appui = null;
  };
  let dernierSurvol = 0;
  const surMouvement = (e) => {
    if (e.pointerType !== 'mouse' || appui) return;
    // Un Brain bien rempli compte beaucoup de neurones : on ne cherche sous la souris que 20 fois par seconde.
    const maintenant = performance.now();
    if (maintenant - dernierSurvol < 50) return;
    dernierSurvol = maintenant;
    const touche = viser(e);
    toile.classList.toggle('vise', Boolean(touche));
    const r = toile.getBoundingClientRect();
    surSurvol(touche ? { type: touche.type, id: touche.id, x: e.clientX - r.left, y: e.clientY - r.top } : null);
  };
  const surSortie = () => surSurvol(null);
  toile.addEventListener('pointerdown', surAppui);
  toile.addEventListener('pointerup', surRelache);
  toile.addEventListener('pointermove', surMouvement);
  toile.addEventListener('pointerleave', surSortie);

  const mesurer = () => {
    const l = conteneur.clientWidth; const h = conteneur.clientHeight;
    if (!l || !h) return;
    rendu.setSize(l, h);
    chaine.taille(l, h);
    camera.aspect = l / h;
    // Le cerveau entier doit tenir dans la largeur (écran étroit = caméra plus loin).
    distanceBase = Math.max(4.4, 1.95 / (0.445 * camera.aspect));
    if (!mesure) {
      // Première image : la caméra part de loin et plonge vers le cerveau qui s'assemble.
      mesure = true;
      camera.position.setLength(fige ? distanceBase : distanceBase * 2.3);
      vol = 200;
    }
    if (!choisie) { distanceVol = distanceBase; vol = Math.max(vol, 40); }
    camera.updateProjectionMatrix();
  };
  const observe = new ResizeObserver(mesurer);
  observe.observe(conteneur);
  mesurer();

  /** Vole vers le milieu de plusieurs zones (un lobe entier), sans rien choisir. */
  function viserZones(zones) {
    choisir(null, true);
    const bases = (zones || []).map((id) => parCle[`z:${id}`]).filter(Boolean).map((n) => n.base);
    if (!bases.length) return;
    cible.set(0, 0, 0); bases.forEach((b) => cible.add(b)); cible.multiplyScalar(0.9 / bases.length);
    distanceVol = Math.min(distanceBase, 4.4);
    vol = Math.max(vol, 80);
  }

  return {
    poser,
    choisir,
    viser: viserZones,
    liberer() {
      arrete = true;
      cancelAnimationFrame(image);
      observe.disconnect();
      toile.removeEventListener('pointerdown', surAppui);
      toile.removeEventListener('pointerup', surRelache);
      toile.removeEventListener('pointermove', surMouvement);
      toile.removeEventListener('pointerleave', surSortie);
      commandes.dispose();
      liberer(scene);
      formeCoeur.dispose(); formeTouche.dispose();
      halo.dispose();
      chaine.liberer();
      rendu.dispose();
      rendu.forceContextLoss();
      toile.remove();
    },
  };
}
