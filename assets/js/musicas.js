/* =====================================================================
   musicas.js — cards no estilo de player de streaming, com áudio local
   (nenhuma ligação com serviço externo: os arquivos ficam em musicas/)
   ===================================================================== */
import { C, $, $$, esc, limpo, iniciar, reduzMov, entrarMascaras, toast, lerLS, gravarLS, favMusicas } from "./comum.js?v=2";
import { carregarFoto, caminho, avisar, hash } from "./placeholder.js?v=2";

iniciar("musicas");
entrarMascaras($$(".mus-topo .mask"), 200, 60);

const lista = C.musicas;
const reduz = reduzMov();
$("[data-resumo]").textContent = `${lista.length} ${lista.length === 1 ? "música" : "músicas"} · a nossa playlist`;

/* ---------------------------------------------------------------
   ÍCONES (desenhados no estilo dos players)
   --------------------------------------------------------------- */
const IC = {
  shuffle: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.15 0l2.6 2.6-2.6 2.6-.7-.7 1.4-1.4h-1.1c-1.3 0-2.1.6-3 1.8l-.6.8-.6-.8.4-.6c1-1.4 2.1-2.2 3.8-2.2h1.1L12.45.7l.7-.7zM.25 2.8h1.9c1.7 0 2.9.8 3.8 2.2l2.4 3.6c.8 1.2 1.6 1.8 3 1.8h1.1l-1.4-1.4.7-.7 2.6 2.6-2.6 2.6-.7-.7 1.4-1.4h-1.1c-1.7 0-2.9-.8-3.8-2.2L5.15 5.6c-.8-1.2-1.6-1.8-3-1.8H.25v-1zm0 9.4h1.9c1.3 0 2.1-.6 3-1.8l.6-.8.6.8-.4.6c-1 1.4-2.1 2.2-3.8 2.2H.25v-1z"/></svg>',
  ant: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.3 1a.7.7 0 0 1 .7.7v5.15l9.95-5.75a.7.7 0 0 1 1.05.6v12.6a.7.7 0 0 1-1.05.6L4 9.15v5.15a.7.7 0 0 1-1.4 0V1.7a.7.7 0 0 1 .7-.7z"/></svg>',
  prox: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12.7 1a.7.7 0 0 0-.7.7v5.15L2.05 1.1A.7.7 0 0 0 1 1.7v12.6a.7.7 0 0 0 1.05.6L12 9.15v5.15a.7.7 0 0 0 1.4 0V1.7a.7.7 0 0 0-.7-.7z"/></svg>',
  repetir: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M0 4.75A3.75 3.75 0 0 1 3.75 1h8.5A3.75 3.75 0 0 1 16 4.75v5a3.75 3.75 0 0 1-3.75 3.75H9.81l1 1.01a.75.75 0 0 1-1.06 1.06L7.33 13.15a.75.75 0 0 1 0-1.06l2.42-2.42a.75.75 0 1 1 1.06 1.06l-1 1h2.44a2.25 2.25 0 0 0 2.25-2.25v-5a2.25 2.25 0 0 0-2.25-2.25h-8.5A2.25 2.25 0 0 0 1.5 4.75v5A2.25 2.25 0 0 0 3.75 12H5v1.5H3.75A3.75 3.75 0 0 1 0 9.75v-5z"/></svg>',
  coracao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.6-7.6 10.2-7.6 10.2z"/></svg>',
  vol: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.74 2.1a.75.75 0 0 1 .38.65v10.5a.75.75 0 0 1-1.13.65L4.3 11.2H1.75A1.75 1.75 0 0 1 0 9.45v-2.9C0 5.58.78 4.8 1.75 4.8H4.3l4.7-2.7a.75.75 0 0 1 .74 0zM11.5 5.1a3.5 3.5 0 0 1 0 5.8v-1.8a2 2 0 0 0 0-2.2V5.1zm0-3.2a6.5 6.5 0 0 1 0 12.2v-1.6a5 5 0 0 0 0-9V1.9z"/></svg>'
};
// play/pause com o mesmo número de pontos, para o ícone "derreter" de um no outro
const PLAY = ["M8 5 L13.5 8.5 L13.5 15.5 L8 19 Z", "M13.5 8.5 L19 12 L19 12 L13.5 15.5 Z"];
const PAUSA = ["M7 5 L10.5 5 L10.5 19 L7 19 Z", "M13.5 5 L17 5 L17 19 L13.5 19 Z"];
const svgPlay = () => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PLAY[0]}"/><path d="${PLAY[1]}"/></svg>`;
function pintarPlay(btn, tocando) {
  const ps = $$("path", btn), d = tocando ? PAUSA : PLAY;
  ps.forEach((p, i) => { p.setAttribute("d", d[i]); p.style.d = `path("${d[i]}")`; });
  btn.setAttribute("aria-label", tocando ? "Pausar" : "Tocar");
}

/* ---------------------------------------------------------------
   CORES: dominante da capa, escurecida para texto branco (≥ 4.5:1)
   --------------------------------------------------------------- */
const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const deHex = (h) => { const n = parseInt(h.replace("#", "").padEnd(6, "0").slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
function luminancia([r, g, b]) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contrasteBranco = (rgb) => 1.05 / (luminancia(rgb) + 0.05);
function escurecer(rgb) {
  let c = [...rgb];
  for (let i = 0; i < 40 && contrasteBranco(c) < 4.5; i++) c = c.map((v) => v * 0.92);
  return c;
}
function rgbParaHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hslParaRgb([h, s, l]) {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
async function corDaImagem(url) {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 24;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data;
    let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    const hsl = rgbParaHsl([r / n, gg / n, b / n]);
    hsl[1] = Math.min(1, hsl[1] * 1.6 + 0.12); // satura um pouco
    hsl[2] = Math.min(hsl[2], 0.45);
    return hslParaRgb(hsl);
  } catch { return null; }
}

/* ---------------------------------------------------------------
   ESTADO
   --------------------------------------------------------------- */
const cards = [];
let atual = -1;
let ordem = lista.map((_, i) => i);
let aleatorio = false, repetir = 0; // 0 desligado, 1 lista, 2 uma
const fmtT = (s) => { if (!isFinite(s) || s < 0) s = 0; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; };

/* ---------------------------------------------------------------
   MONTAR CARDS
   --------------------------------------------------------------- */
const grade = $("[data-cards]");
lista.forEach((mus, i) => {
  const memLigada = C.memorias.find((m) => m.musica === mus.id);
  const el = document.createElement("article");
  el.className = "card sp" + (mus.arquivo ? "" : " sem-arquivo");
  el.id = "musica-" + mus.id;
  el.setAttribute("aria-label", `${limpo(mus.titulo)} — ${limpo(mus.artista)}`);
  el.innerHTML = `
    <div class="card-in">
      <div class="frente">
        <div class="c-topo">
          <button type="button" class="c-menu" aria-label="Por que essa é nossa (virar o card)">···</button>
          <div class="c-capa" title="Duplo clique para virar"><img alt="Capa de ${esc(limpo(mus.titulo))}"></div>
        </div>
        <div class="c-texto">
          <div style="min-width:0">
            <div class="c-t-wrap"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><h2 class="c-titulo"><span>${esc(limpo(mus.titulo))}</span></h2></div>
            <p class="c-artista">${esc(limpo(mus.artista))}${mus.album ? " · " + esc(limpo(mus.album)) : ""}</p>
          </div>
          <button type="button" class="sp-ic fav-sp" aria-label="Favoritar ${esc(limpo(mus.titulo))}" aria-pressed="${favMusicas.tem(mus.id)}">${IC.coracao}</button>
        </div>
        <div class="c-prog">
          <div class="barra" role="slider" tabindex="0" aria-label="Posição de ${esc(limpo(mus.titulo))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><b></b></div>
          <div class="tempos"><span data-atual>0:00</span><span data-total>-:--</span></div>
        </div>
        <div class="c-ctrl">
          <button type="button" class="sp-ic" data-acao="shuffle" aria-label="Ordem aleatória" aria-pressed="false">${IC.shuffle}</button>
          <button type="button" class="sp-ic" data-acao="ant" aria-label="Anterior">${IC.ant}</button>
          <button type="button" class="c-play" data-acao="play" aria-label="Tocar">${svgPlay()}</button>
          <button type="button" class="sp-ic" data-acao="prox" aria-label="Próxima">${IC.prox}</button>
          <button type="button" class="sp-ic" data-acao="repetir" aria-label="Repetir: desligado">${IC.repetir}</button>
        </div>
      </div>
      <div class="verso" aria-hidden="true">
        <p class="kicker">POR QUE ESSA É NOSSA</p>
        <p class="momento">${esc(limpo(mus.momento || "♡"))}</p>
        ${memLigada ? `<div class="ligada"><div class="mini"><img alt=""></div><div><p>${esc(limpo(memLigada.titulo))}</p><a href="galeria.html#m=${encodeURIComponent(memLigada.id)}">ver essa memória na galeria</a></div></div>` : ""}
        <button type="button" class="virar">Virar de volta</button>
      </div>
    </div>
    <audio preload="${mus.arquivo ? "metadata" : "none"}"></audio>`;
  grade.append(el);

  const audio = $("audio", el);
  const c = { mus, el, audio, temArquivo: !!mus.arquivo, capaUrl: "" };
  cards.push(c);

  if (mus.arquivo) {
    audio.src = caminho(mus.arquivo);
    audio.addEventListener("loadedmetadata", () => { $("[data-total]", el).textContent = fmtT(audio.duration); if (i === atual) pintarPlayer(); });
    audio.addEventListener("error", () => marcarSemArquivo(c));
  }
  audio.addEventListener("timeupdate", () => progresso(c));
  audio.addEventListener("ended", () => terminou(c));
  audio.addEventListener("play", () => estadoTocando(c, true));
  audio.addEventListener("pause", () => estadoTocando(c, false));

  // capa e cor
  carregarFoto(mus.capa, mus.titulo, "capa-" + mus.id).then(async (r) => {
    c.capaUrl = r.url;
    $(".c-capa img", el).src = r.url;
    let rgb = mus.cor ? deHex(mus.cor) : await corDaImagem(r.url);
    if (!rgb) rgb = hslParaRgb([(hash(mus.id) % 360) / 360, 0.35, 0.35]);
    // a cor da música vira só um tom suave no topo do card (o resto segue o creme do site)
    el.style.setProperty("--cor", hex(...escurecer(rgb)));
    if (i === atual) pintarPlayer();
  });
  if (memLigada) carregarFoto(memLigada.foto, memLigada.titulo, memLigada.id).then((r) => { const im = $(".ligada img", el); if (im) im.src = r.url; });

  // interações do card
  $("[data-acao='play']", el).addEventListener("click", () => alternar(i));
  $("[data-acao='ant']", el).addEventListener("click", () => { if (atual !== i) tocar(i); else anterior(); });
  $("[data-acao='prox']", el).addEventListener("click", () => { if (atual !== i) tocar(i); else proxima(true); });
  $("[data-acao='shuffle']", el).addEventListener("click", alternarAleatorio);
  $("[data-acao='repetir']", el).addEventListener("click", alternarRepetir);
  $(".fav-sp", el).addEventListener("click", (e) => favoritar(mus.id, e.currentTarget));
  $(".c-menu", el).addEventListener("click", () => virar(c, true));
  $(".c-capa", el).addEventListener("dblclick", () => virar(c, true));
  $(".virar", el).addEventListener("click", () => virar(c, false));
  ligarBarra($(".barra", el), () => c, (p) => buscar(c, p));
});

function marcarSemArquivo(c) {
  c.temArquivo = false;
  c.el.classList.add("sem-arquivo");
  avisar(`Não achei ${c.mus.arquivo || "o arquivo de " + c.mus.id} — confira o nome no conteudo.js.`);
}
function avisoSemArquivo(c) {
  toast(`Essa música ainda não foi adicionada — coloque o arquivo em <b>musicas/${esc(c.mus.id)}.mp3</b> e escreva o caminho no conteudo.js.`);
}

function virar(c, sim) {
  c.el.classList.toggle("virado", sim);
  $(".verso", c.el).setAttribute("aria-hidden", String(!sim));
  $(".frente", c.el).setAttribute("aria-hidden", String(sim));
  (sim ? $(".virar", c.el) : $(".c-menu", c.el)).focus({ preventScroll: true });
}

function favoritar(id, botao) {
  favMusicas.alternar(id); // grava e avisa a gaveta de favoritas (evento "favoritas")
  for (const b of [botao, $(".fav-sp", $("#musica-" + CSS.escape(id)))]) {
    if (!b) continue;
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  }
}
// mantém os corações em dia (inclusive quando ela tira uma música pela gaveta)
function pintarFavoritos() {
  cards.forEach((c) => $(".fav-sp", c.el).setAttribute("aria-pressed", String(favMusicas.tem(c.mus.id))));
  if (atual >= 0) plFav.setAttribute("aria-pressed", String(favMusicas.tem(cards[atual].mus.id)));
}
addEventListener("favoritas", pintarFavoritos);

// "Ouvir" na gaveta, ou o link musicas.html#ouvir=<id>: leva até o card (e toca, se veio da gaveta)
function irParaMusica(id, tocarJa) {
  const i = cards.findIndex((c) => c.mus.id === id);
  if (i < 0) return;
  cards[i].el.scrollIntoView({ behavior: reduz ? "auto" : "smooth", block: "center" });
  cards[i].el.classList.remove("destaque"); void cards[i].el.offsetWidth; cards[i].el.classList.add("destaque");
  if (tocarJa) tocar(i);
}
addEventListener("ouvir-musica", (e) => irParaMusica(e.detail, true));
const hashOuvir = decodeURIComponent((location.hash.match(/ouvir=([^&]+)/) || [])[1] || "");
if (hashOuvir) setTimeout(() => irParaMusica(hashOuvir, false), 400);

/* ---------------------------------------------------------------
   TOCAR
   --------------------------------------------------------------- */
function fade(audio, para, ms) {
  return new Promise((res) => {
    if (reduz || ms === 0) { audio.volume = para; res(); return; }
    const de = audio.volume, t0 = performance.now();
    const passo = () => {
      const p = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = de + (para - de) * p;
      if (p < 1) setTimeout(passo, 16); else res();
    };
    passo();
  });
}
let volume = lerLS("nu-volume", 1);
async function tocar(i, desde = null) {
  const c = cards[i];
  if (!c) return;
  if (!c.temArquivo) { avisoSemArquivo(c); return; }
  if (atual >= 0 && atual !== i) {
    const velho = cards[atual];
    if (!velho.audio.paused) await fade(velho.audio, 0, 300);
    velho.audio.pause();
    velho.el.classList.remove("tocando", "pausado");
    tirarMarquee(velho);
  }
  atual = i;
  if (desde != null) c.audio.currentTime = desde;
  else if (c.audio.currentTime === 0 && c.mus.inicio) c.audio.currentTime = c.mus.inicio;
  c.audio.preload = "auto";
  c.audio.volume = 0;
  try { await c.audio.play(); }
  catch (e) { if (e.name !== "NotAllowedError") { marcarSemArquivo(c); avisoSemArquivo(c); } return; }
  fade(c.audio, volume, 300);
  mostrarPlayer();
  pintarPlayer();
  colocarMarquee(c);
  mediaSession(c);
  $("[data-anuncio]").textContent = `Tocando ${limpo(c.mus.titulo)}, de ${limpo(c.mus.artista)}`;
}
async function alternar(i = atual) {
  if (i < 0) i = ordem[0];
  const c = cards[i];
  if (atual === i && !c.audio.paused) { await fade(c.audio, 0, 200); c.audio.pause(); return; }
  if (atual === i) { c.audio.volume = 0; try { await c.audio.play(); } catch { return; } fade(c.audio, volume, 300); return; }
  tocar(i);
}
function posNaOrdem() { return Math.max(0, ordem.indexOf(atual)); }
function proxima(manual) {
  if (!cards.length) return;
  let p = posNaOrdem() + 1;
  if (p >= ordem.length) { if (repetir === 1 || manual) p = 0; else { cards[atual]?.audio.pause(); return; } }
  // pula músicas sem arquivo
  for (let k = 0; k < ordem.length; k++) {
    const i = ordem[(p + k) % ordem.length];
    if (cards[i].temArquivo) { tocar(i, 0); return; }
  }
}
function anterior() {
  const c = cards[atual];
  if (c && c.audio.currentTime > 3) { c.audio.currentTime = 0; return; }
  let p = posNaOrdem() - 1;
  if (p < 0) p = ordem.length - 1;
  for (let k = 0; k < ordem.length; k++) {
    const i = ordem[(p - k + ordem.length * 2) % ordem.length];
    if (cards[i].temArquivo) { tocar(i, 0); return; }
  }
}
function terminou(c) {
  if (repetir === 2) { c.audio.currentTime = 0; c.audio.play(); return; }
  proxima(false);
}
function buscar(c, p) {
  if (!isFinite(c.audio.duration)) return;
  c.audio.currentTime = p * c.audio.duration;
  progresso(c);
}
function alternarAleatorio() {
  aleatorio = !aleatorio;
  if (aleatorio) {
    const resto = lista.map((_, i) => i).filter((i) => i !== atual);
    for (let k = resto.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [resto[k], resto[j]] = [resto[j], resto[k]]; }
    ordem = atual >= 0 ? [atual, ...resto] : resto;
  } else ordem = lista.map((_, i) => i);
  pintarModos();
}
function alternarRepetir() { repetir = (repetir + 1) % 3; pintarModos(); }
function pintarModos() {
  const rot = ["Repetir: desligado", "Repetir: a lista", "Repetir: esta música"][repetir];
  $$("[data-acao='shuffle']").forEach((b) => { b.classList.toggle("ativo", aleatorio); b.setAttribute("aria-pressed", String(aleatorio)); });
  $$("[data-acao='repetir']").forEach((b) => {
    b.classList.toggle("ativo", repetir > 0);
    b.setAttribute("aria-label", rot);
    b.querySelector(".um")?.remove();
    if (repetir === 2) b.insertAdjacentHTML("beforeend", '<span class="um">1</span>');
  });
}

function estadoTocando(c, tocando) {
  c.el.classList.toggle("tocando", tocando || cards.indexOf(c) === atual);
  c.el.classList.toggle("pausado", !tocando);
  pintarPlay($("[data-acao='play']", c.el), tocando);
  if (cards.indexOf(c) === atual) pintarPlay(plPlay, tocando);
  if ("mediaSession" in navigator && cards.indexOf(c) === atual) navigator.mediaSession.playbackState = tocando ? "playing" : "paused";
}
function progresso(c) {
  const d = c.audio.duration, t = c.audio.currentTime;
  const p = isFinite(d) && d > 0 ? t / d : 0;
  const barra = $(".barra", c.el);
  if (!barra.classList.contains("arrastando")) barra.style.setProperty("--p", p);
  barra.setAttribute("aria-valuenow", Math.round(p * 100));
  barra.setAttribute("aria-valuetext", `${fmtT(t)} de ${fmtT(d)}`);
  $("[data-atual]", c.el).textContent = fmtT(t);
  if (cards.indexOf(c) === atual) {
    if (!plBarra.classList.contains("arrastando")) plBarra.style.setProperty("--p", p);
    plBarra.setAttribute("aria-valuenow", Math.round(p * 100));
    $("[data-pl-atual]").textContent = fmtT(t);
    $("[data-pl-total]").textContent = fmtT(d);
    $("[data-pl-prog-mob]").style.setProperty("--p", p);
    guardarPosicao(c);
  }
}

/* barra com clique e arrasto (funciona no toque) */
function ligarBarra(barra, quem, aoSoltar) {
  const pos = (e) => { const r = barra.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  barra.addEventListener("pointerdown", (e) => {
    const c = quem();
    if (!c) return;
    barra.classList.add("arrastando");
    barra.setPointerCapture(e.pointerId);
    barra.style.setProperty("--p", pos(e));
    const mover = (ev) => barra.style.setProperty("--p", pos(ev));
    const soltar = (ev) => {
      barra.classList.remove("arrastando");
      barra.removeEventListener("pointermove", mover);
      aoSoltar(pos(ev));
    };
    barra.addEventListener("pointermove", mover);
    barra.addEventListener("pointerup", soltar, { once: true });
    barra.addEventListener("pointercancel", () => barra.classList.remove("arrastando"), { once: true });
  });
  barra.addEventListener("keydown", (e) => {
    const c = quem();
    if (!c || !isFinite(c.audio.duration)) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault(); e.stopPropagation();
      c.audio.currentTime += e.key === "ArrowRight" ? 5 : -5;
    }
  });
}

/* marquee do título longo enquanto toca */
function colocarMarquee(c) {
  const t = $(".c-titulo", c.el);
  if (reduz || t.classList.contains("marquee") || t.scrollWidth <= t.clientWidth + 2) return;
  const txt = t.textContent;
  t.classList.add("marquee");
  t.innerHTML = `<span>${esc(txt)}</span><span aria-hidden="true">${esc(txt)}</span>`;
  t.style.setProperty("--dur", Math.max(8, txt.length / 3.5) + "s");
  // as duas cópias andam juntas
  t.style.whiteSpace = "nowrap";
  t.firstChild.style.animationName = "none";
  t.innerHTML = `<span style="display:inline-block;animation:marquee var(--dur) linear infinite">${esc(txt)}&nbsp;&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;&nbsp;${esc(txt)}&nbsp;&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;&nbsp;</span>`;
}
function tirarMarquee(c) {
  const t = $(".c-titulo", c.el);
  if (!t.classList.contains("marquee")) return;
  t.classList.remove("marquee");
  t.innerHTML = `<span>${esc(limpo(c.mus.titulo))}</span>`;
}

/* ---------------------------------------------------------------
   PLAYER FIXO INFERIOR
   --------------------------------------------------------------- */
const player = $("[data-player]");
const plPlay = $("[data-acao='play']", player), plBarra = $("[data-pl-barra]"), plFav = $("[data-pl-fav]");
plPlay.innerHTML = svgPlay();
$("[data-acao='shuffle']", player).innerHTML = IC.shuffle;
$("[data-acao='ant']", player).innerHTML = IC.ant;
$("[data-acao='prox']", player).innerHTML = IC.prox;
$("[data-acao='repetir']", player).innerHTML = IC.repetir;
$(".vol-ic", player).innerHTML = IC.vol;
plFav.innerHTML = IC.coracao;
plFav.classList.add("fav-sp");
plPlay.addEventListener("click", () => alternar());
$("[data-acao='ant']", player).addEventListener("click", anterior);
$("[data-acao='prox']", player).addEventListener("click", () => proxima(true));
$("[data-acao='shuffle']", player).addEventListener("click", alternarAleatorio);
$("[data-acao='repetir']", player).addEventListener("click", alternarRepetir);
plFav.addEventListener("click", () => atual >= 0 && favoritar(cards[atual].mus.id, plFav));
ligarBarra(plBarra, () => cards[atual], (p) => buscar(cards[atual], p));
const vol = $("[data-vol]");
vol.value = volume;
vol.addEventListener("input", () => { volume = +vol.value; if (atual >= 0) cards[atual].audio.volume = volume; gravarLS("nu-volume", volume); });

function mostrarPlayer() {
  if (!player.hidden) return;
  player.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => player.classList.add("on")));
}
function pintarPlayer() {
  const c = cards[atual];
  if (!c) return;
  $("[data-pl-t]").textContent = limpo(c.mus.titulo);
  $("[data-pl-a]").textContent = limpo(c.mus.artista);
  if (c.capaUrl) $("[data-pl-capa]").src = c.capaUrl;
  plFav.setAttribute("aria-pressed", String(favMusicas.tem(c.mus.id)));
  $("[data-pl-total]").textContent = fmtT(c.audio.duration);
}

/* ---------------------------------------------------------------
   TECLADO
   --------------------------------------------------------------- */
addEventListener("keydown", (e) => {
  if (e.target.closest?.("input,textarea,select,[role=slider]") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector(".modal.on,.gaveta.on,.apresentacao.on")) return;
  if (e.key === " " || e.code === "Space") {
    if (e.target.closest?.("button,a")) return;
    e.preventDefault();
    alternar();
  } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    const c = cards[atual];
    if (!c) return;
    e.preventDefault();
    if (e.shiftKey) { e.key === "ArrowRight" ? proxima(true) : anterior(); }
    else c.audio.currentTime = Math.max(0, c.audio.currentTime + (e.key === "ArrowRight" ? 5 : -5));
  }
});

/* ---------------------------------------------------------------
   MEDIA SESSION (tela de bloqueio do celular)
   --------------------------------------------------------------- */
function mediaSession(c) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: limpo(c.mus.titulo), artist: limpo(c.mus.artista), album: limpo(c.mus.album || "Nossa trilha sonora"),
      artwork: c.capaUrl ? [{ src: c.capaUrl, sizes: "512x512" }] : []
    });
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", () => alternar());
    ms.setActionHandler("pause", () => alternar());
    ms.setActionHandler("previoustrack", anterior);
    ms.setActionHandler("nexttrack", () => proxima(true));
    ms.setActionHandler("seekto", (d) => { const a = cards[atual]?.audio; if (a) a.currentTime = d.seekTime; });
    ms.setActionHandler("seekbackward", () => { const a = cards[atual]?.audio; if (a) a.currentTime -= 10; });
    ms.setActionHandler("seekforward", () => { const a = cards[atual]?.audio; if (a) a.currentTime += 10; });
  } catch { /* navegador sem suporte completo */ }
}

/* ---------------------------------------------------------------
   "CONTINUAR DE ONDE PAROU"
   --------------------------------------------------------------- */
let ultimaGravacao = 0;
function guardarPosicao(c) {
  const agora = Date.now();
  if (agora - ultimaGravacao < 2000) return;
  ultimaGravacao = agora;
  gravarLS("nu-ultima-musica", { id: c.mus.id, t: c.audio.currentTime });
}
const ultima = lerLS("nu-ultima-musica", null);
if (ultima) {
  const i = cards.findIndex((c) => c.mus.id === ultima.id);
  if (i >= 0 && cards[i].temArquivo && ultima.t > 3) {
    setTimeout(() => toast(`Continuar de onde parou? <b>${esc(limpo(cards[i].mus.titulo))}</b> · ${fmtT(ultima.t)}`, { rotulo: "Continuar", fn: () => tocar(i, ultima.t) }, 9000), 900);
  }
}
