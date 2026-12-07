/* =====================================================================
   galeria.js — corredor 3D curvo (Apêndice A) + página da memória,
   lista, favoritas, corações escondidos e som ambiente
   ===================================================================== */
import {
  C, $, $$, esc, limpo, iniciar, reduzMov, pequeno, toque, QUERY_PEQUENA, fmtData, fmtCurta, diaSemana, ano,
  textoHa, paragrafos, memoriasCronologicas, nomeEla, nomeEle, entrarMascaras, aplicarFoto, carregarFoto,
  favs, encontrarSegredo, toast, lerLS, gravarLS, ICO, parseData
} from "./comum.js?v=2";
import { canvasProvisorio, aspectoProvisorio, caminho, avisar, hash } from "./placeholder.js?v=2";

iniciar("galeria");
const body = document.body;

/* ---------------------------------------------------------------
   Aberto por file:// → aviso elegante em vez de tela quebrada
   --------------------------------------------------------------- */
if (location.protocol === "file:") {
  $(".aviso-arquivo").hidden = false;
  $("#veil").remove();
  throw new Error("galeria: abra pelo servidor local (abrir-site.bat)");
}

/* three.js: cópia local, com o CDN como reserva */
let THREE;
try { THREE = await import("three"); }
catch { THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"); }

/* =====================================================================
   CONSTANTES (mesmos nomes do Apêndice A)
   ===================================================================== */
const R = 18;            // raio da parede externa
const RIN = 12.2;        // raio da coluna interna
const H = 6.2;           // altura das paredes
const PY = 1.95;         // altura do centro dos quadros
const PH = 1.83;         // altura fixa de cada foto
const PW_MIN = 1.15, PW_MAX = 2.6;
const N_EXT = 36, N_INT = 24;
const STEP = (2 * Math.PI) / N_EXT;
const STEP_INT = (2 * Math.PI) / N_INT;
const SLOT_PLACA = 1;    // slot da parede externa onde fica a placa de entrada
const GLIDE = 0.95;      // s
const TAU = 0.36;        // s (suavização exponencial do caminhar)
const INTRO = 1.4;       // s
const FLYER_MS = 300, DETALHES_MS = 1000;

const retratoPequeno = () => pequeno() && innerHeight > innerWidth;
// D: deslocamento da caminhada (+1 passo para a placa ficar logo à frente)
const calcD = () => (retratoPequeno() ? 0.14 + 0.9 * STEP : 0.14) + STEP;
let D = calcD();

const POSE_ANDAR = () => (retratoPequeno()
  ? { r: 15.4, yaw: -0.42, y: 1.90, pitch: -0.10 }
  : { r: 15.6, yaw: -0.30, y: 1.92, pitch: -0.12 });

const mems = C.memorias;
const N = mems.length;
const reduz = reduzMov();

/* =====================================================================
   TEXTOS DA INTERFACE
   ===================================================================== */
$("[data-titulo-galeria]").textContent = limpo(C.galeria.titulo || "NOSSAS MEMÓRIAS").toUpperCase();

// "Ver todas as memórias" fica logo depois do título; se não couber ao lado, desce para baixo dele
function posicionarLink() {
  const lm = $(".link-mask");
  lm.classList.remove("abaixo");
  lm.style.left = "";
  if (getComputedStyle(lm).display === "none" || getComputedStyle(lm).position !== "absolute") return;
  const titulo = $(".legenda .mask:has(h1)").getBoundingClientRect();
  const linha = $(".legenda-linha").getBoundingClientRect();
  const folga = Math.max(20, titulo.height * 0.18);
  const esq = titulo.right - linha.left + folga;
  if (linha.left + esq + lm.offsetWidth > innerWidth - 24) lm.classList.add("abaixo");
  else lm.style.left = `${esq}px`;
}
posicionarLink();
document.fonts?.ready.then(posicionarLink);
addEventListener("resize", posicionarLink);
$$(".setas .circulo").forEach((b) => { b.innerHTML = b.dataset.seta === "1" ? ICO.dir : ICO.esq; });
const DICAS = {
  andar: ["Role ou arraste para caminhar", "Clique numa foto para chegar perto"],
  foco: ["Clique na foto para abrir", "Esc ou clique fora para voltar"]
};
if (toque()) { DICAS.andar = ["Arraste para caminhar", "Toque numa foto para chegar perto"]; DICAS.foco = ["Toque na foto para abrir", "Toque fora para voltar"]; }
function dica(modo) { $("[data-dica1]").textContent = DICAS[modo][0]; $("[data-dica2]").textContent = DICAS[modo][1]; }
dica("andar");

/* sem memórias: nada para mostrar */
if (!N) {
  $("#veil .carregando").textContent = "Nenhuma memória no conteudo.js ainda.";
  throw new Error("galeria: sem memórias");
}

/* =====================================================================
   RENDERER, CENA, CÂMERA
   ===================================================================== */
const sala = $("#gallery");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, toque() ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.setSize(innerWidth, innerHeight);
sala.prepend(renderer.domElement);
renderer.domElement.setAttribute("aria-hidden", "true");
const ANISO = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xFFF9EC);
scene.fog = new THREE.Fog(0xFFF9EC, 10, 46);
const camera = new THREE.PerspectiveCamera(innerWidth >= innerHeight ? 56 : 70, innerWidth / innerHeight, 0.05, 100);
scene.add(new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55));
scene.add(new THREE.AmbientLight(0xfff6e6, 0.55));

/* --- texturas utilitárias --- */
function texCanvas(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function gradVertical(paradas) {
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
  // o canvas começa no topo; a parede usa v=0 embaixo, então invertemos
  paradas.forEach(([p, cor]) => gr.addColorStop(1 - p, cor));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  return texCanvas(c);
}
function gradRadial(tam, paradas, r0 = 0, r1 = tam / 2) {
  const c = document.createElement("canvas");
  c.width = c.height = tam;
  const g = c.getContext("2d"), gr = g.createRadialGradient(tam / 2, tam / 2, r0, tam / 2, tam / 2, r1);
  paradas.forEach(([p, cor]) => gr.addColorStop(p, cor));
  g.fillStyle = gr; g.fillRect(0, 0, tam, tam);
  return texCanvas(c);
}

/* =====================================================================
   A SALA: paredes, piso, teto
   ===================================================================== */
{
  const ext = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, H, 160, 1, true),
    new THREE.MeshBasicMaterial({ map: gradVertical([[0, "#F5EBD8"], [.2, "#FBF3E3"], [.6, "#FBF3E3"], [.86, "#F8EDD9"], [1, "#EFDFC4"]]), side: THREE.BackSide })
  );
  ext.position.y = H / 2;
  scene.add(ext);
  const int = new THREE.Mesh(
    new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true),
    new THREE.MeshBasicMaterial({ map: gradVertical([[0, "#F7EEDD"], [.3, "#FFFAF0"], [.8, "#FDF5E6"], [1, "#F1E1C6"]]), side: THREE.FrontSide })
  );
  int.position.y = H / 2;
  scene.add(int);
  const piso = new THREE.Mesh(
    new THREE.CircleGeometry(R, 160),
    new THREE.MeshBasicMaterial({ map: gradRadial(1024, [[0, "#EDD6B0"], [.55, "#F3E1C3"], [1, "#EFDAB8"]], 512 * RIN / R, 512) })
  );
  piso.rotation.x = -Math.PI / 2;
  scene.add(piso);
  const teto = new THREE.Mesh(new THREE.CircleGeometry(R, 160), new THREE.MeshBasicMaterial({ color: 0xFAF1E0, side: THREE.BackSide }));
  teto.rotation.x = -Math.PI / 2;
  teto.position.y = H;
  scene.add(teto);
}

/* materiais compartilhados dos quadros */
const texHalo = gradRadial(256, [[0, "rgba(255,255,255,.95)"], [.35, "rgba(255,255,255,.95)"], [1, "rgba(255,255,255,0)"]]);
const texSombra = gradRadial(256, [[0, "rgba(120,90,50,.28)"], [.25, "rgba(120,90,50,.28)"], [1, "rgba(120,90,50,0)"]]);
const matHalo = new THREE.MeshBasicMaterial({ map: texHalo, transparent: true, depthWrite: false });
const matSombra = new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false });
const matMoldura = new THREE.MeshBasicMaterial({ color: 0xD3AA72 });

/* =====================================================================
   MEMÓRIAS: textura, largura, etiqueta
   ===================================================================== */
const pwDe = (asp) => Math.min(PW_MAX, Math.max(PW_MIN, PH * asp));
function ajustarCover(tex, aspImg, pw) {
  const alvo = pw / PH;
  tex.repeat.set(1, 1); tex.offset.set(0, 0);
  if (aspImg > alvo) { tex.repeat.x = alvo / aspImg; tex.offset.x = (1 - tex.repeat.x) / 2; }
  else if (aspImg < alvo) { tex.repeat.y = aspImg / alvo; tex.offset.y = (1 - tex.repeat.y) / 2; }
  tex.needsUpdate = true;
}
function cortar(txt, ctx, max) {
  if (ctx.measureText(txt).width <= max) return txt;
  while (txt.length > 1 && ctx.measureText(txt + "…").width > max) txt = txt.slice(0, -1);
  return txt + "…";
}
function texEtiqueta(m) {
  const c = document.createElement("canvas");
  c.width = 640; c.height = 260;
  const g = c.getContext("2d");
  g.fillStyle = "#3A3550";
  g.font = '500 58px "Newsreader", Georgia, serif';
  g.fillText(cortar(limpo(m.titulo), g, 590), 30, 82);
  g.font = 'italic 400 54px "Newsreader", Georgia, serif';
  g.fillText(cortar(limpo(m.local || ""), g, 590), 30, 150);
  g.globalAlpha = 0.7;
  g.font = '400 30px "DM Mono", ui-monospace, monospace';
  g.fillText(fmtCurta(m.data), 30, 215);
  return texCanvas(c);
}
const info = mems.map((m, i) => ({ m, i, tex: null, asp: aspectoProvisorio(m.id), pw: pwDe(aspectoProvisorio(m.id)), etiqueta: null, real: false }));

async function lerFoto(m) {
  if (!m.foto) return null;
  try {
    const r = await fetch(caminho(m.foto));
    if (!r.ok) throw new Error(r.status);
    const blob = await r.blob();
    let bmp;
    try { bmp = await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch { bmp = await createImageBitmap(blob); }
    const k = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    bmp.close?.();
    return cv;
  } catch {
    avisar(`Não achei ${m.foto} — confira o nome no conteudo.js (por enquanto aparece uma imagem provisória).`);
    return null;
  }
}

/* =====================================================================
   QUADROS NAS PAREDES
   ===================================================================== */
// Ordem de caminhada: andar para frente = ângulo diminuindo.
// Externa: slot s mostra a memória (36 - s) mod 36 (pulando a placa).
// Interna: 24 quadros, começando 4 memórias adiante (como no Apêndice A).
const quadros = [];
const alvosClique = [];
for (let s = 0; s < N_EXT; s++) {
  if (s === SLOT_PLACA) continue;
  const ordem = (N_EXT - s) % N_EXT;
  quadros.push({ parede: "ext", ang: s * STEP, idx: ordem % N });
}
for (let k = 0; k < N_INT; k++) {
  const ordem = (N_INT - k) % N_INT;
  const idx = N > 35 ? (35 + ordem) % N : N < 5 ? ordem % N : (ordem + 4) % N;
  quadros.push({ parede: "int", ang: (k + 0.5) * STEP_INT, idx });
}

function montarQuadro(q, fade) {
  const inf = info[q.idx];
  const pw = inf.pw;
  if (q.grupo) { scene.remove(q.grupo); q.grupo.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  const g = new THREE.Group();
  const rr = q.parede === "ext" ? 17.98 : 12.22;
  g.position.set(rr * Math.cos(q.ang), 0, rr * Math.sin(q.ang));
  if (q.parede === "ext") g.lookAt(0, 0, 0);
  else g.lookAt(g.position.x * 2, 0, g.position.z * 2);

  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.1 * pw, 1.75 * PH), matHalo);
  halo.position.set(0, PY + 0.05, 0.005);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1.25 * pw, 1.18 * PH), matSombra);
  sombra.position.set(0.05, PY - 0.06, 0.01);
  const moldura = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.07, PH + 0.07, 0.06), matMoldura);
  moldura.position.set(0, PY, 0.045);
  const matFoto = new THREE.MeshBasicMaterial({ map: inf.tex, transparent: !!fade, opacity: fade ? 0 : 1 });
  const foto = new THREE.Mesh(new THREE.PlaneGeometry(pw, PH), matFoto);
  foto.position.set(0, PY, 0.077);
  foto.userData.q = q;
  const etW = 0.92, etH = 0.92 * 260 / 640;
  const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(etW, etH), new THREE.MeshBasicMaterial({ map: inf.etiqueta, transparent: true, depthWrite: false }));
  etiqueta.position.set(-pw / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
  g.add(halo, sombra, moldura, foto, etiqueta);
  scene.add(g);
  const antigo = q.foto;
  q.grupo = g; q.foto = foto; q.pw = pw;
  const i = alvosClique.indexOf(antigo);
  if (i >= 0) alvosClique[i] = foto; else alvosClique.push(foto);
  if (fade) fades.push({ mat: matFoto, t0: performance.now() });
}
const fades = [];

/* placa de entrada estilo museu */
function montarPlaca() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 640;
  const g = c.getContext("2d");
  g.fillStyle = "#FFFDF7"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "rgba(58,53,80,.18)"; g.lineWidth = 3; g.strokeRect(24, 24, 976, 592);
  g.fillStyle = "#3A3550";
  g.font = '400 30px "DM Mono", monospace';
  g.fillText("NOSSA GALERIA", 80, 130);
  g.save(); g.translate(80, 330); g.scale(.855, 1);
  g.font = '600 150px "Oswald", "Arial Narrow", sans-serif';
  g.fillText(cortar(`${limpo(nomeEla())} & ${limpo(nomeEle())}`.toUpperCase(), g, 990), 0, 0);
  g.restore();
  g.font = 'italic 400 54px "Newsreader", Georgia, serif';
  const ini = parseData(C.casal.dataInicio);
  g.fillText(ini ? `desde ${ini.getFullYear()}` : "desde sempre", 80, 430);
  g.globalAlpha = .7;
  g.font = '400 26px "DM Mono", monospace';
  g.fillText(`${N} ${N === 1 ? "MEMÓRIA" : "MEMÓRIAS"} · ENTRADA`, 80, 540);
  const ang = SLOT_PLACA * STEP;
  const grupo = new THREE.Group();
  grupo.position.set(17.98 * Math.cos(ang), 0, 17.98 * Math.sin(ang));
  grupo.lookAt(0, 0, 0);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), matSombra);
  sombra.position.set(0.04, 1.62, 0.01);
  const placa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.875, 0.03), [
    new THREE.MeshBasicMaterial({ color: 0xEDE3D0 }), new THREE.MeshBasicMaterial({ color: 0xEDE3D0 }),
    new THREE.MeshBasicMaterial({ color: 0xEDE3D0 }), new THREE.MeshBasicMaterial({ color: 0xEDE3D0 }),
    new THREE.MeshBasicMaterial({ map: texCanvas(c) }), new THREE.MeshBasicMaterial({ color: 0xEDE3D0 })
  ]);
  placa.position.set(0, 1.65, 0.03);
  grupo.add(sombra, placa);
  scene.add(grupo);
}

/* corações escondidos (3 na sala) */
const coracoes = [];
function montarCoracoes() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(-0.05, -0.28, -0.5, -0.02, -0.5, 0.22);
  s.bezierCurveTo(-0.5, 0.45, -0.22, 0.55, 0, 0.3);
  s.bezierCurveTo(0.22, 0.55, 0.5, 0.45, 0.5, 0.22);
  s.bezierCurveTo(0.5, -0.02, 0.05, -0.28, 0, -0.35);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16 });
  geo.center();
  const mat = new THREE.MeshBasicMaterial({ color: 0xF2B9B8 });
  const lugares = [
    { ang: -2.05, r: RIN + 0.28, y: 0.32, esc: 0.32, seg: "cor:2" },   // junto à base da coluna, bem adiante
    { ang: -3.55, r: R - 0.25, y: 0.22, esc: 0.28, seg: "cor:3" },     // rodapé da parede externa
    { ang: -4.9, r: 15.1, y: H - 0.35, esc: 0.42, seg: "cor:4" }       // no teto
  ];
  lugares.forEach((l, i) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(l.r * Math.cos(l.ang), l.y, l.r * Math.sin(l.ang));
    m.scale.setScalar(l.esc);
    m.userData = { segredo: l.seg, base: l.esc, fase: i * 1.7 };
    scene.add(m);
    coracoes.push(m);
    alvosClique.push(m);
  });
}

/* =====================================================================
   POSE DA CÂMERA (th, r, yaw, y, pitch)
   ===================================================================== */
const _v = new THREE.Vector3();
function aplicarPose(p) {
  const tx = Math.sin(p.th), tz = -Math.cos(p.th);
  const nx = Math.cos(p.th), nz = Math.sin(p.th);
  camera.position.set(p.r * Math.cos(p.th), p.y, p.r * Math.sin(p.th));
  const dx = Math.cos(p.yaw) * tx + Math.sin(p.yaw) * nx;
  const dz = Math.cos(p.yaw) * tz + Math.sin(p.yaw) * nz;
  _v.set(camera.position.x + dx, p.y + p.pitch, camera.position.z + dz);
  camera.lookAt(_v);
}
const poseAndar = (th) => ({ th, ...POSE_ANDAR() });
function distFoco(pw) {
  const base = retratoPequeno() ? 5.2 : 4.26;
  return Math.min(5.55, base * Math.max(1, (pw + 0.5) / (1.36 + 0.5)));
}
function poseFoco(q, th) {
  const d = distFoco(q.pw);
  const y = retratoPequeno() ? PY - 1.05 : PY - 0.52;
  return q.parede === "ext"
    ? { th, r: R - d, yaw: Math.PI / 2, y, pitch: 0 }
    : { th, r: RIN + d, yaw: -Math.PI / 2, y, pitch: 0 };
}
const angPerto = (a, ref) => a + 2 * Math.PI * Math.round((ref - a) / (2 * Math.PI));

const easeQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeQuad = (t) => 1 - Math.pow(1 - t, 2);
const easeCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

let estado = "carregando"; // carregando | andar | deslizando | foco | coberto
let th = D, alvo = D;
let pose = poseAndar(D);
let deslize = null;
let focado = null;
let ultimoIdx = 0;

function deslizar(para, { dur = GLIDE, ease = null, depois } = {}) {
  const de = { ...pose };
  if (reduz || dur === 0) { pose = { ...para }; depois?.(); deslize = null; return; }
  deslize = { de, para, t0: performance.now(), dur: dur * 1000, ease, depois };
}

function focar(q) {
  const angulo = angPerto(q.ang, pose.th);
  focado = q;
  ultimoIdx = q.idx;
  estado = "deslizando";
  dica("foco");
  deslizar(poseFoco(q, angulo), { depois: () => { estado = "foco"; atualizarPilulaToque(); } });
}
function voltar() {
  if (!focado && estado !== "foco") return;
  focado = null;
  esconderPilula();
  dica("andar");
  th = alvo = pose.th + D;
  estado = "deslizando";
  deslizar(poseAndar(th), { depois: () => { estado = "andar"; } });
}
function passo(d) {
  if (estado === "foco") { voltar(); return; }
  if (estado !== "andar" && estado !== "deslizando") return;
  alvo = (Math.round((alvo - D) / STEP) - d) * STEP + D;
  if (estado === "deslizando" && !focado) { estado = "andar"; deslize = null; }
}

/* =====================================================================
   ENTRADA: carregamento, véu, câmera, máscaras
   ===================================================================== */
const veil = $("#veil");
$("[data-total]").textContent = N;
let carregadas = 0;
const contar = () => { $("[data-carregadas]").textContent = ++carregadas; };

async function prepararMemorias() {
  await document.fonts.ready;
  info.forEach((inf) => {
    inf.tex = texCanvas(canvasProvisorio(inf.m.titulo, { chave: inf.m.id, aspecto: inf.asp, w: 1024 }));
    ajustarCover(inf.tex, inf.asp, inf.pw);
    inf.etiqueta = texEtiqueta(inf.m);
  });
  quadros.forEach((q) => montarQuadro(q, false));
  montarPlaca();
  montarCoracoes();
  // fotos reais: mais próximas primeiro (ordem de caminhada)
  const promessas = info.map(async (inf) => {
    const cv = await lerFoto(inf.m);
    if (cv) {
      const velha = inf.tex;
      inf.asp = cv.width / cv.height;
      inf.pw = pwDe(inf.asp);
      inf.tex = texCanvas(cv);
      ajustarCover(inf.tex, inf.asp, inf.pw);
      inf.real = true;
      quadros.filter((q) => q.idx === inf.i).forEach((q) => montarQuadro(q, estado !== "carregando"));
      velha.dispose();
    }
    contar();
  });
  await Promise.race([Promise.all(promessas), new Promise((r) => setTimeout(r, 4000))]);
}

function entrar() {
  veil.classList.add("fora");
  setTimeout(() => veil.remove(), 950);
  const final = poseAndar(D);
  pose = { ...final, th: D + 0.16, r: final.r - 0.35 };
  estado = "deslizando";
  deslizar(final, { dur: INTRO, ease: easeExpo, depois: () => { estado = "andar"; } });
  const mascaras = [...$$(".dica .mask"), ...$$(".legenda .mask")];
  entrarMascaras(mascaras, 250, 60);
  $$(".nav > *").forEach((n, i) => n.animate?.([{ opacity: 0 }, { opacity: 1 }], {
    duration: reduz ? 0 : 1000, delay: reduz ? 0 : 250 + (mascaras.length + i) * 60, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards"
  }));
}

/* =====================================================================
   LOOP
   ===================================================================== */
let antes = performance.now();
function quadroAnimacao(agora) {
  requestAnimationFrame(quadroAnimacao);
  const dt = Math.min(0.1, (agora - antes) / 1000);
  antes = agora;
  if (document.hidden) return;

  if (deslize) {
    const t = Math.min(1, (agora - deslize.t0) / deslize.dur);
    const { de, para, ease } = deslize;
    const e = ease
      ? { th: ease(t), r: ease(t), yaw: ease(t), y: ease(t), pitch: ease(t) }
      : { th: easeQuart(t), yaw: easeQuad(t), r: easeCubic(t), y: easeCubic(t), pitch: easeCubic(t) };
    for (const k in e) pose[k] = de[k] + (para[k] - de[k]) * e[k];
    if (t >= 1) { const fim = deslize.depois; deslize = null; fim?.(); }
  } else if (estado === "andar") {
    th += (alvo - th) * (reduz ? 1 : 1 - Math.exp(-dt / TAU));
    pose = poseAndar(th);
  }

  coracoes.forEach((c) => {
    c.rotation.y += 0.4 * dt;
    const s = c.userData.base * (1 + 0.08 * Math.sin(agora / 420 + c.userData.fase));
    c.scale.setScalar(s);
  });
  for (let i = fades.length - 1; i >= 0; i--) {
    const f = fades[i], p = Math.min(1, (agora - f.t0) / 600);
    f.mat.opacity = p;
    if (p >= 1) { f.mat.transparent = false; f.mat.needsUpdate = true; fades.splice(i, 1); }
  }

  if (estado === "coberto") return; // a página cobre a sala: não renderiza
  aplicarPose(pose);
  renderer.render(scene, camera);
}

/* =====================================================================
   ENTRADAS: rolagem, arrasto, clique, teclado
   ===================================================================== */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function acertar(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(alvosClique, false)[0];
  return hit?.object || null;
}

sala.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (estado === "carregando" || estado === "coberto") return;
  if (estado === "foco" || (estado === "deslizando" && focado)) { voltar(); return; }
  const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  alvo -= dy * 0.0016;
  if (estado === "deslizando") { estado = "andar"; deslize = null; th = pose.th; }
}, { passive: false });

let arr = null;
sala.addEventListener("pointerdown", (e) => {
  if (estado === "carregando" || estado === "coberto") return;
  arr = { x: e.clientX, y: e.clientY, alvo0: alvo, movido: false, id: e.pointerId, voltou: false };
});
addEventListener("pointermove", (e) => {
  if (arr && e.pointerId === arr.id) {
    const dx = e.clientX - arr.x, dy = e.clientY - arr.y;
    if (!arr.movido && Math.hypot(dx, dy) > 6) {
      arr.movido = true;
      sala.classList.add("arrastando");
      try { sala.setPointerCapture(arr.id); } catch { /* ok */ }
      if (estado === "foco" || focado) { voltar(); arr.voltou = true; }
    }
    if (arr.movido && !arr.voltou && estado === "andar") {
      const k = pequeno() ? 0.0042 : 0.0022;
      alvo = arr.alvo0 + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * k;
    }
    return;
  }
  if (e.pointerType === "mouse" && (estado === "andar" || estado === "foco") && e.target === renderer.domElement) {
    const obj = acertar(e.clientX, e.clientY);
    sala.classList.toggle("sobre-foto", !!obj);
    if (estado === "foco" && obj && obj === focado?.foto) mostrarPilula(e.clientX, e.clientY);
    else esconderPilula();
  }
});
addEventListener("pointerup", (e) => {
  if (!arr || e.pointerId !== arr.id) return;
  const foi = arr;
  arr = null;
  sala.classList.remove("arrastando");
  if (foi.movido) { if (estado === "andar") th = pose.th; return; }
  clicar(e.clientX, e.clientY);
});
addEventListener("pointercancel", () => { arr = null; sala.classList.remove("arrastando"); });

function clicar(x, y) {
  const obj = acertar(x, y);
  if (obj?.userData.segredo) {
    encontrarSegredo(obj.userData.segredo);
    obj.userData.base *= 1.2;
    return;
  }
  const q = obj?.userData.q;
  if (estado === "foco") {
    if (q && q === focado) abrirPagina(q.idx, { origem: retanguloFoto(q) });
    else if (q) focar(q);
    else voltar();
    return;
  }
  if (estado === "andar" || estado === "deslizando") {
    if (q) focar(q);
  }
}

addEventListener("keydown", (e) => {
  if (e.target.closest?.("input,textarea,select")) return;
  if (estado === "coberto") {
    if (e.key === "Escape" && !document.querySelector(".modal.on,.gaveta.on,.apresentacao.on,.magia.on")) fecharCobertura();
    return;
  }
  if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); passo(1); }
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); passo(-1); }
  if (e.key === "Escape") voltar();
  if (e.key === "Enter" && estado === "foco" && focado && document.activeElement === body) abrirPagina(focado.idx, { origem: retanguloFoto(focado) });
});
$$(".setas .circulo").forEach((b) => b.addEventListener("click", () => passo(+b.dataset.seta)));

/* pílula "ABRIR MEMÓRIA" */
const pilula = $(".pilula-abrir");
function mostrarPilula(x, y) { pilula.style.left = x + "px"; pilula.style.top = y + "px"; pilula.classList.add("on"); }
function esconderPilula() { pilula.classList.remove("on"); }
function atualizarPilulaToque() {
  if (!pequeno() && !toque()) return;
  if (estado !== "foco" || !focado) return;
  const r = retanguloFoto(focado);
  mostrarPilula(r.left + r.width / 2, r.top + r.height * 0.55);
}

/* retângulo da foto projetada na tela */
const _c = new THREE.Vector3();
function retanguloFoto(q) {
  aplicarPose(pose);
  camera.updateMatrixWorld();
  q.foto.updateMatrixWorld();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    _c.set(sx * q.pw / 2, sy * PH / 2, 0);
    q.foto.localToWorld(_c);
    _c.project(camera);
    const x = (_c.x + 1) / 2 * innerWidth, y = (1 - _c.y) / 2 * innerHeight;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
}

/* =====================================================================
   PÁGINA DA MEMÓRIA (§6.3)
   ===================================================================== */
const page = $("#page"), lista = $("#list");
const pgFoto = $(".pg-foto"), pgImg = $(".pg-foto img");
let idxPagina = 0;
let timerDetalhes;

function cobrir(sim) {
  body.classList.toggle("coberta", sim);
  if (sim) {
    esconderPilula();
    setTimeout(() => { if (body.classList.contains("coberta")) estado = "coberto"; }, 320);
  }
}
function marcarAlterna(modo) {
  $$(".alterna button").forEach((b) => {
    const on = b.dataset.modo === modo;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

async function abrirPagina(idx, { origem = null, rolar = true, semAnim = false } = {}) {
  idx = ((idx % N) + N) % N;
  idxPagina = ultimoIdx = idx;
  const m = mems[idx];
  history.replaceState(null, "", "#m=" + encodeURIComponent(m.id));
  clearTimeout(timerDetalhes);
  if (rolar) page.scrollTo({ top: 0, behavior: page.classList.contains("on") && !reduz ? "smooth" : "auto" });

  preencherPagina(m, idx);
  const animar = !reduz && !semAnim;
  page.classList.toggle("detalhes-off", animar);
  page.setAttribute("aria-hidden", "false");
  page.classList.add("on");
  lista.classList.remove("on");
  lista.setAttribute("aria-hidden", "true");
  cobrir(true);
  marcarAlterna("galeria");

  const r = await aplicarFoto(pgImg, m.foto, m.titulo, m.id);
  if (origem && animar) {
    pgFoto.classList.add("escondida");
    await new Promise((res) => requestAnimationFrame(res));
    const alvoR = pgImg.getBoundingClientRect();
    const fl = document.createElement("div");
    fl.className = "flyer";
    fl.innerHTML = `<img alt="" src="${r.url}">`;
    Object.assign(fl.style, { left: alvoR.left + "px", top: alvoR.top + "px", width: alvoR.width + "px", height: alvoR.height + "px" });
    body.append(fl);
    const sx = origem.width / alvoR.width, sy = origem.height / alvoR.height;
    await fl.animate([
      { transform: `translate(${origem.left - alvoR.left}px, ${origem.top - alvoR.top}px) scale(${sx}, ${sy})` },
      { transform: "none" }
    ], { duration: FLYER_MS, easing: "cubic-bezier(.25,.75,.25,1)", fill: "both" }).finished.catch(() => {});
    pgFoto.classList.remove("escondida");
    fl.remove();
  }
  timerDetalhes = setTimeout(() => page.classList.remove("detalhes-off"), animar ? DETALHES_MS : 0);
  if (!animar) page.classList.remove("detalhes-off");
  $(".pg-titulo", page).setAttribute("tabindex", "-1");
  $(".pg-titulo", page).focus({ preventScroll: true });
}

function preencherPagina(m, idx) {
  const animar = !reduz;
  $("[data-pos]").textContent = `${String(idx + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`;
  pgImg.alt = limpo(m.titulo);
  $("[data-p-titulo]").textContent = limpo(m.titulo);
  $("[data-p-quando]").textContent = [fmtData(m.data), limpo(m.local)].filter(Boolean).join(" · ");
  $("[data-p-ha]").textContent = textoHa(m.data);
  $("[data-p-msg]").innerHTML = paragrafos(limpo(m.mensagem)).map((p, i) =>
    `<p class="${animar ? "ent" : ""}" style="--d:${DETALHES_MS + i * 120}ms">${esc(p)}</p>`).join("");
  pintarFavorito(m.id);
  montarEnvelope(m);
  montarAcordeao(m);
  montarMais(idx);
}

/* favoritar */
const favBtn = $("[data-favoritar]");
function pintarFavorito(id) {
  const on = favs.tem(id);
  favBtn.setAttribute("aria-pressed", String(on));
  $(".ic", favBtn).innerHTML = ICO.coracao;
  $("[data-fav-rot]").textContent = on ? "Favorita" : "Favoritar";
}
favBtn.addEventListener("click", () => {
  const id = mems[idxPagina].id;
  favs.alternar(id);
  pintarFavorito(id);
  favBtn.classList.remove("pop"); void favBtn.offsetWidth; favBtn.classList.add("pop");
});
addEventListener("favoritas", () => { if (page.classList.contains("on")) pintarFavorito(mems[idxPagina].id); });

$("[data-ver-parede]").addEventListener("click", () => fecharCobertura(idxPagina));
$$("[data-ir]").forEach((b) => b.addEventListener("click", () => {
  abrirPagina(idxPagina + +b.dataset.ir, { origem: pgImg.getBoundingClientRect() });
}));

/* envelope do segredo */
function montarEnvelope(m) {
  const area = $("[data-envelope-area]");
  if (!m.segredo) { area.innerHTML = ""; return; }
  area.innerHTML = `
    <span class="envelope-rot">UMA MENSAGEM ESCONDIDA — TOQUE PARA ABRIR</span>
    <button type="button" class="envelope" aria-label="Abrir o envelope">
      <span class="corpo"></span>
      <span class="carta-in"><span class="digitado" aria-live="polite"></span></span>
      <span class="frente-env"></span>
      <span class="aba"><span class="selo">${ICO.coracao}</span></span>
    </button>`;
  const env = $(".envelope", area), alvoTxt = $(".digitado", area);
  const texto = limpo(m.segredo);
  let timer = null, i = 0;
  const completar = () => { clearInterval(timer); alvoTxt.textContent = texto; };
  env.addEventListener("click", () => {
    if (env.classList.contains("aberto")) { completar(); return; }
    env.classList.add("aberto");
    env.setAttribute("aria-label", "Envelope aberto");
    $(".envelope-rot", area).textContent = "UMA MENSAGEM ESCONDIDA";
    encontrarSegredo("env:" + m.id, { semBilhete: true });
    if (reduz) { completar(); return; }
    setTimeout(() => {
      timer = setInterval(() => {
        alvoTxt.textContent = texto.slice(0, ++i);
        if (i >= texto.length) clearInterval(timer);
      }, 35);
    }, 1100);
  });
}

/* acordeão */
function montarAcordeao(m) {
  const mus = m.musica && C.musicas.find((x) => x.id === m.musica);
  const itens = [
    ["Onde foi", `<p>${esc(limpo(m.local) || "—")}</p>`],
    mus && ["O que estava tocando", `<div class="mini-musica"><div class="capa"><img alt=""></div><div style="min-width:0"><p class="t">${esc(limpo(mus.titulo))}</p><p class="a">${esc(limpo(mus.artista))}</p></div><button type="button" class="play" aria-label="Tocar ${esc(limpo(mus.titulo))}">${ICO.play}</button></div>`],
    ["Detalhes", `<p>${esc(fmtData(m.data))}${m.data ? ", " + esc(diaSemana(m.data)) : ""}.</p><p>${esc(textoHa(m.data).toLowerCase())}.</p>`]
  ].filter(Boolean);
  const ac = $("[data-acordeao]");
  ac.innerHTML = itens.map(([t, c], i) => `
    <div class="ac-item"><button type="button" class="ac-cab" aria-expanded="false" aria-controls="ac-${i}">${t}<span class="mais-ic" aria-hidden="true">+</span></button>
    <div class="ac-corpo" id="ac-${i}" role="region"><div>${c}</div></div></div>`).join("");
  $$(".ac-cab", ac).forEach((cab) => cab.addEventListener("click", () => {
    const item = cab.parentElement, corpo = $(".ac-corpo", item), abrir = !item.classList.contains("aberto");
    item.classList.toggle("aberto", abrir);
    cab.setAttribute("aria-expanded", String(abrir));
    corpo.style.height = (abrir ? corpo.scrollHeight : 0) + "px";
  }));
  if (mus) {
    carregarFoto(mus.capa, mus.titulo, "capa-" + mus.id).then((r) => { const im = $(".mini-musica img", ac); if (im) im.src = r.url; });
    $(".mini-musica .play", ac).addEventListener("click", (e) => tocarMusica(mus, e.currentTarget));
  }
}

/* mais memórias */
function cardMemoria(m, i, extra = "") {
  return `<button type="button" class="card-mem" data-card="${i}" ${extra}>
    <div class="img"><img alt="" loading="lazy"></div>
    <h3>${esc(limpo(m.titulo))}</h3><p class="loc">${esc(limpo(m.local))}</p><p class="dt">${esc(fmtCurta(m.data))}</p></button>`;
}
function montarMais(idx) {
  const ids = [];
  for (let k = 1; ids.length < Math.min(4, N - 1) && k < N; k++) ids.push((idx + k) % N);
  const el = $("[data-mais]");
  el.innerHTML = ids.map((i) => cardMemoria(mems[i], i)).join("");
  $(".mais").hidden = !ids.length;
  $$(".card-mem", el).forEach((c) => aplicarFoto($("img", c), mems[+c.dataset.card].foto, mems[+c.dataset.card].titulo, mems[+c.dataset.card].id));
}
document.addEventListener("click", (e) => {
  const c = e.target.closest(".card-mem");
  if (!c) return;
  abrirPagina(+c.dataset.card, { origem: $(".img", c).getBoundingClientRect() });
});

/* =====================================================================
   LISTA (§6.5)
   ===================================================================== */
let filtroAno = "todas";
function montarLista() {
  const crono = memoriasCronologicas();
  const anos = [...new Set(crono.map((m) => ano(m.data)).filter(Boolean))];
  $("[data-chips]").innerHTML = ["todas", ...anos].map((a) =>
    `<button type="button" data-ano="${a}" aria-pressed="${a == filtroAno}">${a === "todas" ? "Todas" : a}</button>`).join("");
  const vis = crono.filter((m) => filtroAno === "todas" || ano(m.data) == filtroAno);
  const el = $("[data-lista]");
  el.innerHTML = vis.map((m, k) => cardMemoria(m, mems.indexOf(m), `style="--d:${Math.min(k, 12) * 40}ms"`)).join("");
  $$(".card-mem", el).forEach((c) => { const m = mems[+c.dataset.card]; aplicarFoto($("img", c), m.foto, m.titulo, m.id); });
}
$("[data-chips]").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ano]");
  if (!b) return;
  filtroAno = b.dataset.ano;
  montarLista();
});
function abrirLista() {
  montarLista();
  history.replaceState(null, "", "#lista");
  page.classList.remove("on");
  page.setAttribute("aria-hidden", "true");
  lista.classList.add("on");
  lista.setAttribute("aria-hidden", "false");
  lista.scrollTop = 0;
  cobrir(true);
  marcarAlterna("lista");
  $("#lista-titulo").setAttribute("tabindex", "-1");
  $("#lista-titulo").focus({ preventScroll: true });
}

/* volta para a sala, de frente para a última memória */
function fecharCobertura(idx = ultimoIdx) {
  const estavaCoberto = body.classList.contains("coberta");
  page.classList.remove("on"); lista.classList.remove("on");
  page.setAttribute("aria-hidden", "true"); lista.setAttribute("aria-hidden", "true");
  body.classList.remove("coberta");
  marcarAlterna("galeria");
  history.replaceState(null, "", location.pathname + location.search);
  if (!estavaCoberto) return;
  const copias = quadros.filter((q) => q.parede === "ext" && q.idx === idx);
  const lista2 = copias.length ? copias : quadros.filter((q) => q.idx === idx);
  const q = lista2.reduce((a, b) => (Math.abs(angPerto(b.ang, pose.th) - pose.th) < Math.abs(angPerto(a.ang, pose.th) - pose.th) ? b : a));
  const angulo = angPerto(q.ang, pose.th);
  th = alvo = angulo + D;
  pose = poseAndar(th);
  estado = "andar";
  focar(q);
}

$$("[data-modo]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.modo === "lista") abrirLista();
  else if (body.classList.contains("coberta")) fecharCobertura();
}));
// gancho usado pela caixinha de favoritas (comum.js)
window.__abrirMemoria = (id) => {
  const i = mems.findIndex((m) => m.id === id);
  if (i >= 0) abrirPagina(i);
};

/* =====================================================================
   SOM: ambiente da galeria e música da memória
   ===================================================================== */
const audio = $("[data-audio-galeria]");
const ambiente = C.musicas.find((m) => m.ambiente);
const somBtn = $("[data-som]");
let fadeT;
function fadeVolume(alvoV, ms, fim) {
  clearInterval(fadeT);
  const v0 = audio.volume, t0 = performance.now();
  fadeT = setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / ms);
    audio.volume = v0 + (alvoV - v0) * p;
    if (p >= 1) { clearInterval(fadeT); fim?.(); }
  }, 30);
}
function semArquivo(mus) {
  toast(`Essa música ainda não foi adicionada — coloque o arquivo em <b>musicas/${esc(mus.id)}.mp3</b> e escreva o caminho no conteudo.js.`);
}
async function tocar(mus, vol, fadeMs) {
  if (!mus.arquivo) { semArquivo(mus); return false; }
  const src = caminho(mus.arquivo);
  if (!audio.src.endsWith(src)) { audio.src = src; audio.currentTime = mus.inicio || 0; }
  audio.volume = 0;
  try { await audio.play(); } catch (e) {
    if (e.name === "NotAllowedError") return "bloqueado";
    semArquivo(mus); return false;
  }
  fadeVolume(vol, fadeMs);
  return true;
}
audio.addEventListener("error", () => { if (audio.src) avisar("Não consegui tocar " + decodeURI(audio.src.split("/").slice(-2).join("/")) + " — confira o nome no conteudo.js."); });

if (!ambiente) somBtn.hidden = true;
else {
  const ligar = async () => {
    const r = await tocar(ambiente, 0.25, 1500);
    if (r === true) { somBtn.setAttribute("aria-pressed", "true"); gravarLS("nu-som", true); }
    return r;
  };
  somBtn.addEventListener("click", async () => {
    if (somBtn.getAttribute("aria-pressed") === "true") {
      somBtn.setAttribute("aria-pressed", "false");
      gravarLS("nu-som", false);
      fadeVolume(0, 400, () => audio.pause());
    } else ligar();
  });
  if (lerLS("nu-som", false)) {
    ligar().then((r) => {
      if (r === "bloqueado") addEventListener("pointerdown", () => ligar(), { once: true });
    });
  }
}
async function tocarMusica(mus, botao) {
  const tocando = !audio.paused && audio.src.endsWith(caminho(mus.arquivo || "#"));
  if (tocando) { fadeVolume(0, 300, () => audio.pause()); botao.innerHTML = ICO.play; return; }
  const ok = await tocar(mus, 1, 300);
  if (ok === true) {
    botao.innerHTML = ICO.pausa.replace("<svg", '<svg style="stroke:#000;stroke-width:3;fill:none"');
    somBtn.setAttribute("aria-pressed", String(mus === ambiente));
    audio.onended = () => { botao.innerHTML = ICO.play; };
  }
}

/* =====================================================================
   REDIMENSIONAR
   ===================================================================== */
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth >= innerHeight ? 56 : 70;
  camera.updateProjectionMatrix();
  const novoD = calcD();
  if (novoD !== D) {
    const dif = novoD - D;
    D = novoD;
    if (estado === "andar") { th += dif; alvo += dif; }
  }
  if (estado === "andar") pose = poseAndar(th);
  else if (estado === "foco" && focado) pose = poseFoco(focado, pose.th);
});

/* =====================================================================
   COMEÇAR
   ===================================================================== */
requestAnimationFrame(quadroAnimacao);
await prepararMemorias();

function lerHash() {
  const m = /#m=([^&]+)/.exec(location.hash);
  if (m) return { mem: decodeURIComponent(m[1]) };
  if (location.hash === "#lista") return { lista: true };
  return {};
}
const h = lerHash();
const idxLink = h.mem ? mems.findIndex((m) => m.id === h.mem) : -1;
if (idxLink >= 0) {
  // deep link: pula a abertura, câmera já no quadro (por trás da página)
  veil.remove();
  $$(".gui .mask").forEach((m) => m.classList.add("on"));
  const q = quadros.find((x) => x.parede === "ext" && x.idx === idxLink) || quadros.find((x) => x.idx === idxLink);
  th = alvo = q.ang + D;
  focado = q;
  pose = poseFoco(q, q.ang);
  estado = "foco";
  dica("foco");
  abrirPagina(idxLink, { semAnim: true });
} else {
  entrar();
  if (h.lista) setTimeout(abrirLista, reduz ? 0 : 500);
}
