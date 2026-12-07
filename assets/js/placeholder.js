/* =====================================================================
   placeholder.js — imagens provisórias desenhadas em canvas
   Usadas quando uma foto ou capa ainda não existe (ou o caminho está
   errado). Nunca deixam o site quebrado.
   ===================================================================== */

// Paletas de gradiente nas cores do site (creme, manteiga, blush, ameixa)
const PALETAS = [
  ["#F7D2D1", "#FBE9C9", "#FFF9EC"],
  ["#FCEB93", "#F9E3DF", "#F7D2D1"],
  ["#EFD9C0", "#F7D2D1", "#FBF3E4"],
  ["#F9E3DF", "#FCEB93", "#FFF9EF"],
  ["#E9CFA6", "#F9E3DF", "#FFF9EC"],
  ["#F3D9D6", "#E9DCC6", "#FBF3E4"]
];
// Proporções variadas, para o exemplo mostrar que a galeria aceita qualquer formato
const ASPECTOS = [4 / 5, 3 / 2, 1, 16 / 10, 3 / 4, 5 / 4];

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function aspectoProvisorio(chave) {
  return ASPECTOS[hash(chave) % ASPECTOS.length];
}

// Coração de traço fino
export function desenharCoracao(ctx, x, y, s, cor, largura) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 0.35);
  ctx.bezierCurveTo(-0.05, 0.28, -0.5, 0.02, -0.5, -0.22);
  ctx.bezierCurveTo(-0.5, -0.45, -0.22, -0.55, 0, -0.3);
  ctx.bezierCurveTo(0.22, -0.55, 0.5, -0.45, 0.5, -0.22);
  ctx.bezierCurveTo(0.5, 0.02, 0.05, 0.28, 0, 0.35);
  ctx.closePath();
  ctx.restore();
  ctx.strokeStyle = cor;
  ctx.lineWidth = largura;
  ctx.stroke();
}

function quebrarLinhas(ctx, texto, max) {
  const palavras = texto.split(/\s+/);
  const linhas = [];
  let atual = "";
  for (const p of palavras) {
    const teste = atual ? atual + " " + p : p;
    if (ctx.measureText(teste).width > max && atual) {
      linhas.push(atual);
      atual = p;
    } else atual = teste;
  }
  if (atual) linhas.push(atual);
  return linhas.slice(0, 4);
}

/**
 * Desenha um placeholder num canvas.
 * @param {string} titulo  texto em Newsreader itálico
 * @param {object} opt     { w, h, chave, escuro }
 */
export function canvasProvisorio(titulo, opt = {}) {
  const chave = opt.chave || titulo || "x";
  const aspecto = opt.aspecto || aspectoProvisorio(chave);
  const w = opt.w || 1000;
  const h = opt.h || Math.round(w / aspecto);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  const pal = PALETAS[hash(chave) % PALETAS.length];
  const ang = (hash(chave + "a") % 360) * Math.PI / 180;
  const g = ctx.createLinearGradient(
    w / 2 - Math.cos(ang) * w, h / 2 - Math.sin(ang) * h,
    w / 2 + Math.cos(ang) * w, h / 2 + Math.sin(ang) * h
  );
  g.addColorStop(0, pal[0]);
  g.addColorStop(0.55, pal[1]);
  g.addColorStop(1, pal[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // brilho suave
  const r = ctx.createRadialGradient(w * 0.3, h * 0.25, 0, w * 0.3, h * 0.25, Math.max(w, h) * 0.7);
  r.addColorStop(0, "rgba(255,255,255,.55)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, w, h);

  const m = Math.min(w, h);
  desenharCoracao(ctx, w / 2, h / 2 - m * 0.12, m * 0.16, "rgba(58,53,80,.55)", Math.max(1.5, m * 0.006));

  if (titulo) {
    const tam = Math.round(m * 0.075);
    ctx.font = `italic 400 ${tam}px "Newsreader", Georgia, serif`;
    ctx.fillStyle = "#3A3550";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const linhas = quebrarLinhas(ctx, titulo.replace(/[[\]]/g, ""), w * 0.78);
    linhas.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + m * 0.14 + i * tam * 1.2));
  }
  return c;
}

export function urlProvisoria(titulo, opt) {
  return canvasProvisorio(titulo, opt).toDataURL("image/jpeg", 0.86);
}

/* ---------------------------------------------------------------
   Carregamento de fotos com cache: cada arquivo é pedido uma vez só.
   Resolve { url, ok, w, h }. Se faltar, devolve um placeholder.
   --------------------------------------------------------------- */
const cache = new Map();
const avisados = new Set();

export function caminho(src) {
  if (!src) return "";
  // aceita nomes com espaços e acentos sem codificar duas vezes
  try { return encodeURI(decodeURI(src)); } catch { return encodeURI(src); }
}

export function avisar(msg) {
  if (avisados.has(msg)) return;
  avisados.add(msg);
  console.info("%c♡ " + msg, "color:#7A3E48");
}

export function carregarFoto(src, titulo, chave) {
  const k = (src || "") + "|" + (chave || titulo);
  if (cache.has(k)) return cache.get(k);
  const p = new Promise((resolve) => {
    const falhar = () => {
      if (src) avisar(`Não achei ${src} — confira o nome no conteudo.js (por enquanto aparece uma imagem provisória).`);
      // capas de música são sempre quadradas
      const asp = String(chave).startsWith("capa-") ? 1 : aspectoProvisorio(chave || titulo || "x");
      resolve({ url: urlProvisoria(titulo, { chave: chave || titulo, aspecto: asp, w: 900 }), ok: false, w: 900, h: Math.round(900 / asp) });
    };
    if (!src) return falhar();
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve({ url: img.src, ok: true, w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = falhar;
    img.src = caminho(src);
  });
  cache.set(k, p);
  return p;
}

/** Aplica a foto (ou o placeholder) num <img>. */
export async function aplicarFoto(img, src, titulo, chave) {
  img.alt = titulo ? titulo.replace(/[[\]]/g, "") : "";
  const r = await carregarFoto(src, titulo, chave);
  img.src = r.url;
  img.dataset.w = r.w;
  img.dataset.h = r.h;
  return r;
}
