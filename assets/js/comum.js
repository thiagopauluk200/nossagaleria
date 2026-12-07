/* =====================================================================
   comum.js — usado por todas as páginas
   nav, transições, cursor, revelações, favoritas, segredos, utilitários
   ===================================================================== */
import { aplicarFoto, carregarFoto, desenharCoracao } from "./placeholder.js?v=2";

/* ---------------------------------------------------------------
   CONTEÚDO (com prévia do editor via sessionStorage)
   --------------------------------------------------------------- */
function lerConteudo() {
  let c = window.CONTEUDO || {};
  try {
    if (/[?&]previa\b/.test(location.search)) {
      const s = sessionStorage.getItem("nu-previa");
      if (s) c = JSON.parse(s);
    }
  } catch { /* sem prévia */ }
  c.casal = c.casal || {};
  c.memorias = (c.memorias || []).filter((m) => m && m.id);
  c.musicas = (c.musicas || []).filter((m) => m && m.id);
  c.segredos = c.segredos || {};
  c.galeria = c.galeria || {};
  return c;
}
export const C = lerConteudo();

/* ---------------------------------------------------------------
   UTILITÁRIOS
   --------------------------------------------------------------- */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const semAcento = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const reduzMov = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const QUERY_PEQUENA = "(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)";
export const pequeno = () => matchMedia(QUERY_PEQUENA).matches;
export const toque = () => matchMedia("(hover: none), (pointer: coarse)").matches;

export function lerLS(chave, padrao) {
  try { const v = localStorage.getItem(chave); return v == null ? padrao : JSON.parse(v); } catch { return padrao; }
}
export function gravarLS(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* armazenamento indisponível */ }
}

export function parseData(s) {
  if (!s) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return isNaN(d) ? null : d;
}
const fmtLongo = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const fmtSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
export const fmtData = (s) => { const d = parseData(s); return d ? fmtLongo.format(d) : ""; };
export const diaSemana = (s) => { const d = parseData(s); return d ? fmtSemana.format(d) : ""; };
export function fmtCurta(s) {
  const d = parseData(s);
  if (!d) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())} · ${p(d.getMonth() + 1)} · ${d.getFullYear()}`;
}
export const ano = (s) => { const d = parseData(s); return d ? d.getFullYear() : ""; };

/** Diferença em anos, meses e dias entre duas datas */
export function diferenca(de, ate = new Date()) {
  let a = ate.getFullYear() - de.getFullYear();
  let m = ate.getMonth() - de.getMonth();
  let d = ate.getDate() - de.getDate();
  if (d < 0) { m--; d += new Date(ate.getFullYear(), ate.getMonth(), 0).getDate(); }
  if (m < 0) { a--; m += 12; }
  return { a, m, d };
}
export function textoHa(s) {
  const de = parseData(s);
  if (!de) return "";
  if (de > new Date()) return "AINDA VAI ACONTECER";
  const { a, m, d } = diferenca(de);
  const partes = [];
  if (a) partes.push(`${a} ${a === 1 ? "ANO" : "ANOS"}`);
  if (m) partes.push(`${m} ${m === 1 ? "MÊS" : "MESES"}`);
  if (d || !partes.length) partes.push(`${d} ${d === 1 ? "DIA" : "DIAS"}`);
  if (!a && !m && !d) return "HOJE";
  const ult = partes.pop();
  return "HÁ " + (partes.length ? partes.join(", ") + " E " + ult : ult);
}
export function diasJuntos() {
  const d = parseData(C.casal.dataInicio);
  return d ? Math.max(0, Math.floor((Date.now() - d.getTime()) / 864e5)) : 0;
}
export const limpo = (s) => String(s ?? "").replace(/[[\]]/g, "");
export function paragrafos(s) {
  return String(s ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
export function memoriasCronologicas() {
  return [...C.memorias].sort((a, b) => (parseData(a.data) || 0) - (parseData(b.data) || 0));
}
export const nomeEla = () => C.casal.ela || "Ela";
export const nomeEle = () => C.casal.ele || "Ele";

/* ---------------------------------------------------------------
   ÍCONES (SVG desenhados à mão)
   --------------------------------------------------------------- */
export const ICO = {
  coracao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.6-7.6 10.2-7.6 10.2z"/></svg>',
  partido: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.4l-1.6 3.4 2.6 1.6-1.6 3.6M12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.6-7.6 10.2-7.6 10.2"/></svg>',
  chave: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/></svg>',
  fechar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>',
  esq: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  dir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  cadeado: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path class="haste" d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  envelope: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="1"/><path d="M3 7l9 6 9-6"/></svg>',
  olho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>'
};
const coracaoMini = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-7.6-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.6 2.7c0 5.6-7.6 10.2-7.6 10.2z"/></svg>';

/* ---------------------------------------------------------------
   NAV
   --------------------------------------------------------------- */
function montarNav(pagina) {
  const ela = esc(limpo(nomeEla())), ele = esc(limpo(nomeEle()));
  const links = [
    ["index.html", "Início", "inicio"],
    ["galeria.html", "Galeria", "galeria"],
    ["musicas.html", "Músicas", "musicas"],
    ["index.html#historia", "Nossa história", "historia"]
  ];
  const lis = links.map(([h, t, k]) => `<a href="${h}"${k === pagina ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  const header = document.createElement("header");
  header.className = "nav";
  header.id = "nav";
  header.innerHTML = `
    <a class="logo" href="index.html" aria-label="Início">${ela}<em>&amp;</em>${ele}</a>
    <nav class="nav-links" aria-label="Principal">${lis}<button type="button" data-abre="segredos">Segredos</button></nav>
    <div class="nav-dir">
      <button type="button" class="chave-cont" data-abre="segredos" aria-label="Segredos encontrados">${ICO.chave}<span data-seg-cont>0/0</span></button>
      <button type="button" class="icone-btn" data-abre="favoritas" aria-label="Caixinha de favoritas">${ICO.coracao}<span class="badge" data-fav-badge>0</span></button>
      <button type="button" class="icone-btn menu-btn" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu-cheio">${ICO.menu}</button>
    </div>`;
  document.body.prepend(header);

  const pular = document.createElement("a");
  pular.className = "pular";
  pular.href = "#conteudo";
  pular.textContent = "Pular para o conteúdo";
  document.body.prepend(pular);

  // menu mobile em tela cheia
  const menu = document.createElement("div");
  menu.className = "menu-cheio";
  menu.id = "menu-cheio";
  menu.setAttribute("aria-hidden", "true");
  menu.innerHTML = links.map(([h, t], i) => `<span class="mask"><a class="rise" style="--d:${80 + i * 60}ms" href="${h}">${t}</a></span>`).join("") +
    `<span class="mask"><button type="button" class="rise" style="--d:${80 + links.length * 60}ms" data-abre="segredos">Segredos</button></span>
     <div class="rodape-menu"><button type="button" class="chave-cont" data-abre="segredos">${ICO.chave}<span data-seg-cont>0/0</span></button></div>`;
  header.after(menu);
  const btn = $(".menu-btn", header);
  const alternar = (abrir) => {
    menu.classList.toggle("aberto", abrir);
    menu.setAttribute("aria-hidden", String(!abrir));
    btn.setAttribute("aria-expanded", String(abrir));
    btn.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
    btn.innerHTML = abrir ? ICO.fechar : ICO.menu;
    document.documentElement.style.overflow = abrir ? "hidden" : "";
  };
  btn.addEventListener("click", () => alternar(!menu.classList.contains("aberto")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a,button")) alternar(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("aberto")) alternar(false); });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-abre]");
    if (!b) return;
    if (b.dataset.abre === "segredos") abrirPainelSegredos();
    if (b.dataset.abre === "favoritas") abrirGaveta();
  });
  return header;
}

/* ---------------------------------------------------------------
   TRANSIÇÃO ENTRE PÁGINAS (véu --wall)
   --------------------------------------------------------------- */
// O véu próprio cobre a troca de página (as View Transitions entre documentos
// geravam avisos no console ao recarregar).
const temVTcruzada = false;
function montarVeu() {
  const veu = document.createElement("div");
  veu.className = "veu";
  veu.setAttribute("aria-hidden", "true");
  document.body.append(veu);
  if (temVTcruzada || reduzMov()) veu.classList.add("fora");
  else requestAnimationFrame(() => requestAnimationFrame(() => veu.classList.add("fora")));
  addEventListener("pageshow", (e) => { if (e.persisted) veu.classList.add("fora"); });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return; // âncora na mesma página
    if (temVTcruzada || reduzMov()) return;
    e.preventDefault();
    veu.classList.remove("fora");
    setTimeout(() => { location.href = url.href; }, 350);
  });
}

/* ---------------------------------------------------------------
   CURSOR (círculo de 8px com atraso suave)
   --------------------------------------------------------------- */
export const cursor = { el: null, anel: null };
function montarCursor() {
  if (toque() || reduzMov()) return;
  const el = document.createElement("div");
  el.className = "cursor";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<svg class="anel" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" pathLength="100"/></svg>';
  document.body.append(el);
  cursor.el = el;
  cursor.anel = $("circle", el);
  let x = -50, y = -50, tx = -50, ty = -50;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    tx = e.clientX; ty = e.clientY;
    el.classList.add("on");
    const alvo = e.target.closest?.("a,button,[role=button],input,select,textarea,label,[data-cursor]");
    el.classList.toggle("grande", !!alvo && !e.target.closest("[data-cursor-off]"));
  }, { passive: true });
  document.addEventListener("pointerleave", () => el.classList.remove("on"));
  const loop = () => {
    x += (tx - x) * 0.22; y += (ty - y) * 0.22;
    el.style.transform = `translate3d(${x}px,${y}px,0)`;
    requestAnimationFrame(loop);
  };
  loop();
}

/* ---------------------------------------------------------------
   REVELAR AO ROLAR (uma vez só)
   --------------------------------------------------------------- */
let io;
export function observarRevelacoes(raiz = document) {
  const els = $$(".revela:not(.on), [data-mascara]:not(.on)", raiz);
  if (reduzMov() || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("on")); return; }
  io = io || new IntersectionObserver((ents) => {
    ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("on"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

/** Coloca cada elemento numa máscara com atraso em cascata e ativa */
export function entrarMascaras(els, inicio = 250, passo = 60) {
  els.forEach((m, i) => {
    const r = m.querySelector(".rise") || m;
    r.style.setProperty("--d", `${inicio + i * passo}ms`);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => els.forEach((m) => m.classList.add("on"))));
}

/* ---------------------------------------------------------------
   TOAST simples
   --------------------------------------------------------------- */
let toastEl, toastT;
export function toast(html, acao, ms = 5000) {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.append(toastEl);
  }
  toastEl.innerHTML = `<span>${html}</span>`;
  if (acao) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = acao.rotulo;
    b.onclick = () => { acao.fn(); toastEl.classList.remove("on"); };
    toastEl.append(b);
  }
  toastEl.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove("on"), ms);
  return toastEl;
}

/* ---------------------------------------------------------------
   FAVORITAS
   --------------------------------------------------------------- */
const LS_FAV = "nu-favoritas";
export const favs = {
  lista() {
    let l = lerLS(LS_FAV, null);
    if (!Array.isArray(l)) { l = C.memorias.filter((m) => m.favorita).map((m) => m.id); gravarLS(LS_FAV, l); }
    const ids = new Set(C.memorias.map((m) => m.id));
    return l.filter((id) => ids.has(id));
  },
  tem(id) { return this.lista().includes(id); },
  alternar(id) {
    const l = this.lista();
    const i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.push(id);
    gravarLS(LS_FAV, l);
    dispatchEvent(new CustomEvent("favoritas", { detail: { id, adicionou: i < 0 } }));
    return i < 0;
  }
};

// músicas curtidas (o ♡ dos cards de música) — aparecem na mesma gaveta
const LS_FAV_MUS = "nu-musicas-fav";
export const favMusicas = {
  lista() {
    const l = lerLS(LS_FAV_MUS, []);
    const ids = new Set(C.musicas.map((m) => m.id));
    return (Array.isArray(l) ? l : []).filter((id) => ids.has(id));
  },
  tem(id) { return this.lista().includes(id); },
  alternar(id) {
    const l = this.lista();
    const i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.push(id);
    gravarLS(LS_FAV_MUS, l);
    dispatchEvent(new CustomEvent("favoritas", { detail: { id: "mus:" + id, musica: id, adicionou: i < 0 } }));
    return i < 0;
  }
};

let gaveta, gavetaFundo;
function montarGaveta() {
  gavetaFundo = document.createElement("div");
  gavetaFundo.className = "gaveta-fundo";
  gaveta = document.createElement("aside");
  gaveta.className = "gaveta";
  gaveta.setAttribute("aria-label", "Nossas favoritas");
  gaveta.setAttribute("aria-hidden", "true");
  gaveta.innerHTML = `
    <div class="gaveta-topo"><h2>NOSSAS FAVORITAS</h2>
      <button type="button" class="icone-btn" data-fecha aria-label="Fechar favoritas">${ICO.fechar}</button></div>
    <div class="gaveta-lista" aria-live="polite"></div>
    <div class="gaveta-rodape">
      <div class="linha"><span data-fav-total></span><span>♡</span></div>
      <button type="button" class="btn-escuro" data-sequencia>VER EM SEQUÊNCIA →</button>
    </div>`;
  document.body.append(gavetaFundo, gaveta);
  gavetaFundo.addEventListener("click", fecharGaveta);
  $("[data-fecha]", gaveta).addEventListener("click", fecharGaveta);
  $("[data-sequencia]", gaveta).addEventListener("click", () => { fecharGaveta(); abrirApresentacao(); });
  gaveta.addEventListener("click", (e) => {
    const remMus = e.target.closest("[data-remover-mus]");
    if (remMus) { favMusicas.alternar(remMus.dataset.removerMus); return; }
    const rem = e.target.closest("[data-remover]");
    if (rem) { favs.alternar(rem.dataset.remover); return; }
    const ouvir = e.target.closest("[data-ouvir]");
    if (ouvir && document.body.classList.contains("pagina-musicas")) {
      e.preventDefault(); fecharGaveta();
      dispatchEvent(new CustomEvent("ouvir-musica", { detail: ouvir.dataset.ouvir }));
      return;
    }
    const ab = e.target.closest("[data-abrir-mem]");
    if (ab) { e.preventDefault(); fecharGaveta(); abrirMemoria(ab.dataset.abrirMem); }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && gaveta.classList.contains("on")) fecharGaveta(); });
  addEventListener("favoritas", (e) => renderGaveta(e.detail?.adicionou ? e.detail.id : null));
  renderGaveta();
}
function renderGaveta(novoId) {
  const lista = favs.lista();
  const musicas = favMusicas.lista();
  const total = lista.length + musicas.length;
  const cont = $(".gaveta-lista", gaveta);
  $$("[data-fav-badge]").forEach((b) => { b.textContent = total; b.classList.toggle("on", total > 0); });
  const partes = [];
  if (lista.length || !musicas.length) partes.push(`${lista.length} ${lista.length === 1 ? "memória" : "memórias"}`);
  if (musicas.length) partes.push(`${musicas.length} ${musicas.length === 1 ? "música" : "músicas"}`);
  $("[data-fav-total]", gaveta).textContent = partes.join(" · ");
  $("[data-sequencia]", gaveta).disabled = !lista.length;
  $("[data-sequencia]", gaveta).style.opacity = lista.length ? "" : ".4";
  if (!total) { cont.innerHTML = '<p class="gaveta-vazia">NENHUMA FAVORITA AINDA —<br>TOQUE NO ♡ DE UMA MEMÓRIA OU DE UMA MÚSICA</p>'; return; }
  cont.innerHTML = "";
  const titulo = (txt) => { const h = document.createElement("p"); h.className = "gaveta-grupo"; h.textContent = txt; cont.append(h); };
  if (lista.length) titulo("MEMÓRIAS");
  lista.forEach((id) => {
    const m = C.memorias.find((x) => x.id === id);
    const li = document.createElement("div");
    li.className = "fav-item" + (id === novoId ? " novo" : "");
    if (id === novoId) li.style.setProperty("--atraso", reduzMov() ? "0ms" : "750ms");
    li.innerHTML = `
      <div class="mini"><img alt="" loading="lazy"></div>
      <div><h3>${esc(limpo(m.titulo))}</h3><p>${esc(fmtCurta(m.data))}</p>
        <a class="abrir" href="galeria.html#m=${encodeURIComponent(id)}" data-abrir-mem="${esc(id)}">Abrir</a></div>
      <div class="acoes"><button type="button" class="icone-btn" data-remover="${esc(id)}" aria-label="Tirar ${esc(limpo(m.titulo))} das favoritas">${ICO.partido}</button></div>`;
    aplicarFoto($("img", li), m.foto, m.titulo, m.id);
    cont.append(li);
  });
  if (musicas.length) titulo("MÚSICAS");
  musicas.forEach((id) => {
    const m = C.musicas.find((x) => x.id === id);
    const li = document.createElement("div");
    li.className = "fav-item fav-musica" + ("mus:" + id === novoId ? " novo" : "");
    if ("mus:" + id === novoId) li.style.setProperty("--atraso", reduzMov() ? "0ms" : "750ms");
    li.innerHTML = `
      <div class="mini"><img alt="" loading="lazy"></div>
      <div><h3>${esc(limpo(m.titulo))}</h3><p>${esc(limpo(m.artista || ""))}</p>
        <a class="abrir" href="musicas.html#ouvir=${encodeURIComponent(id)}" data-ouvir="${esc(id)}">Ouvir</a></div>
      <div class="acoes"><button type="button" class="icone-btn" data-remover-mus="${esc(id)}" aria-label="Tirar ${esc(limpo(m.titulo))} das favoritas">${ICO.partido}</button></div>`;
    aplicarFoto($("img", li), m.capa, m.titulo, "capa-" + m.id);
    cont.append(li);
  });
}
export function abrirGaveta() {
  gaveta.classList.add("on");
  gavetaFundo.classList.add("on");
  gaveta.setAttribute("aria-hidden", "false");
  setTimeout(() => $("[data-fecha]", gaveta).focus({ preventScroll: true }), 50);
}
export function fecharGaveta() {
  gaveta.classList.remove("on");
  gavetaFundo.classList.remove("on");
  gaveta.setAttribute("aria-hidden", "true");
}

/** Abre uma memória: na galeria chama o gancho; fora dela navega */
export function abrirMemoria(id) {
  if (typeof window.__abrirMemoria === "function") window.__abrirMemoria(id);
  else location.href = "galeria.html#m=" + encodeURIComponent(id);
}

/* ---------------------------------------------------------------
   MODO APRESENTAÇÃO (favoritas em sequência, 7s cada)
   --------------------------------------------------------------- */
let apres;
export function abrirApresentacao() {
  const lista = favs.lista().map((id) => C.memorias.find((m) => m.id === id)).filter(Boolean);
  if (!lista.length) return;
  if (!apres) {
    apres = document.createElement("div");
    apres.className = "apresentacao";
    apres.setAttribute("role", "dialog");
    apres.setAttribute("aria-modal", "true");
    apres.setAttribute("aria-label", "Favoritas em sequência");
    document.body.append(apres);
  }
  let i = 0, t0 = performance.now(), pausado = false, acumulado = 0, raf;
  const DUR = 7000;
  apres.innerHTML = `
    <div class="barra"><i></i></div>
    <button type="button" class="icone-btn fechar" aria-label="Sair da apresentação">${ICO.fechar}</button>
    <div class="palco" style="display:contents"></div>
    <div class="controles">
      <span class="kicker" data-pos></span>
      <button type="button" class="circulo" data-ant aria-label="Anterior">${ICO.esq}</button>
      <button type="button" class="circulo" data-pp aria-label="Pausar">${ICO.pausa}</button>
      <button type="button" class="circulo" data-prox aria-label="Próxima">${ICO.dir}</button>
    </div>`;
  const palco = $(".palco", apres), barra = $(".barra i", apres), pp = $("[data-pp]", apres);
  const mostrar = (n) => {
    i = (n + lista.length) % lista.length;
    const m = lista[i];
    palco.innerHTML = `
      <div class="foto slide"><img alt=""></div>
      <div class="texto slide" style="animation-delay:.12s">
        <p class="kicker">${esc(textoHa(m.data))}</p>
        <h2>${esc(limpo(m.titulo))}</h2>
        <p class="quando">${esc(fmtData(m.data))}${m.local ? " · " + esc(limpo(m.local)) : ""}</p>
        <p class="msg">${esc(limpo(m.mensagem))}</p>
      </div>`;
    aplicarFoto($("img", palco), m.foto, m.titulo, m.id);
    $("[data-pos]", apres).textContent = `${String(i + 1).padStart(2, "0")} / ${String(lista.length).padStart(2, "0")}`;
    t0 = performance.now(); acumulado = 0;
  };
  const passo = (agora) => {
    if (!apres.classList.contains("on")) return;
    const p = pausado ? acumulado : acumulado + (agora - t0);
    barra.style.transform = `scaleX(${Math.min(1, p / DUR)})`;
    if (p >= DUR) mostrar(i + 1);
    raf = requestAnimationFrame(passo);
  };
  const pausar = (v) => {
    if (v === pausado) return;
    if (v) acumulado += performance.now() - t0; else t0 = performance.now();
    pausado = v;
    pp.innerHTML = v ? ICO.play : ICO.pausa;
    pp.setAttribute("aria-label", v ? "Continuar" : "Pausar");
  };
  const sair = () => { apres.classList.remove("on"); cancelAnimationFrame(raf); removeEventListener("keydown", tecla); document.documentElement.style.overflow = ""; };
  const tecla = (e) => {
    if (e.key === "Escape") sair();
    if (e.key === "ArrowRight") mostrar(i + 1);
    if (e.key === "ArrowLeft") mostrar(i - 1);
  };
  $(".fechar", apres).onclick = sair;
  $("[data-ant]", apres).onclick = () => mostrar(i - 1);
  $("[data-prox]", apres).onclick = () => mostrar(i + 1);
  pp.onclick = () => pausar(!pausado);
  palco.onmouseenter = null;
  apres.onmouseover = (e) => { if (e.target.closest(".foto,.texto")) pausar(true); };
  apres.onmouseout = (e) => { if (e.target.closest(".foto,.texto") && !e.relatedTarget?.closest?.(".foto,.texto")) pausar(false); };
  addEventListener("keydown", tecla);
  mostrar(0);
  apres.classList.add("on");
  document.documentElement.style.overflow = "hidden";
  raf = requestAnimationFrame(passo);
  $(".fechar", apres).focus({ preventScroll: true });
}

/* ---------------------------------------------------------------
   SEGREDOS
   --------------------------------------------------------------- */
const LS_SEG = "nu-segredos";
const NUM_CORACOES = 5; // 2 na página inicial + 3 na galeria 3D
export function catalogoSegredos() {
  const S = C.segredos;
  const cor = S.coracoesEscondidos || [];
  const lista = [];
  C.memorias.forEach((m) => {
    if (m.segredo) lista.push({ id: "env:" + m.id, tipo: "Envelope", msg: m.segredo, dica: "uma das memórias guarda um envelope fechado…" });
  });
  const dicasCor = ["role até o fim da carta…", "olhe bem lá embaixo, onde a página termina…", "procure no fundo do corredor, atrás de uma coluna…", "repare no rodapé das paredes da galeria…", "às vezes vale olhar para cima…"];
  for (let i = 0; i < NUM_CORACOES; i++) lista.push({ id: "cor:" + i, tipo: "Coração escondido", msg: cor[i] || cor[i % (cor.length || 1)] || "♡", dica: dicasCor[i] });
  if (S.palavraMagica) lista.push({ id: "palavra", tipo: "Palavra mágica", msg: S.mensagemPalavraMagica, dica: "existe uma palavra só nossa… é só digitar." });
  if (S.cartaTrancada?.pergunta) lista.push({ id: "trancada", tipo: "Carta trancada", msg: S.cartaTrancada.mensagem, dica: "um cadeado pequeno espera uma resposta…" });
  lista.push({ id: "verso", tipo: "Verso da foto", msg: S.versoDaFoto || "♡", dica: "algo no topo da página inicial guarda um verso… segure firme." });
  return lista;
}
export const segredosAchados = () => {
  const ids = new Set(catalogoSegredos().map((s) => s.id));
  return lerLS(LS_SEG, []).filter((id) => ids.has(id));
};
export const segredoAchado = (id) => segredosAchados().includes(id);

function atualizarContador(pulso) {
  const t = catalogoSegredos().length, a = segredosAchados().length;
  $$("[data-seg-cont]").forEach((e) => { e.textContent = `${a}/${t}`; });
  $$("[data-seg-texto]").forEach((e) => { e.textContent = `segredos encontrados: ${a}/${t}`; });
  if (pulso) $$(".chave-cont").forEach((b) => { b.classList.remove("pulso"); void b.offsetWidth; b.classList.add("pulso"); });
}

/** Marca um segredo como encontrado. Mostra o bilhete. */
export function encontrarSegredo(id, { semBilhete = false } = {}) {
  const s = catalogoSegredos().find((x) => x.id === id);
  if (!s) return;
  const lista = lerLS(LS_SEG, []);
  const novo = !lista.includes(id);
  if (novo) { lista.push(id); gravarLS(LS_SEG, lista); }
  atualizarContador(novo);
  if (!semBilhete) bilhete(s.msg, novo ? "SEGREDO ENCONTRADO" : s.tipo.toUpperCase());
  if (novo && segredosAchados().length === catalogoSegredos().length) setTimeout(abrirFinal, semBilhete ? 600 : 3200);
}

let bilhetes;
export function bilhete(msg, titulo = "SEGREDO ENCONTRADO") {
  if (!bilhetes) {
    bilhetes = document.createElement("div");
    bilhetes.className = "bilhetes";
    bilhetes.setAttribute("aria-live", "polite");
    document.body.append(bilhetes);
  }
  const b = document.createElement("div");
  b.className = "bilhete";
  b.style.setProperty("--rot", (Math.random() * 4 - 2).toFixed(1) + "deg");
  b.innerHTML = `<span class="kicker">${ICO.chave.replace("<svg", '<svg class="ico" width="14" height="14" style="fill:none;stroke:currentColor;stroke-width:1.6"')} ${esc(titulo)}</span><p>${esc(limpo(msg))}</p>`;
  const sair = () => { b.classList.add("sai"); setTimeout(() => b.remove(), 400); };
  b.addEventListener("click", sair);
  bilhetes.append(b);
  setTimeout(sair, 8000);
}

/* painel de segredos */
let painel;
export function abrirPainelSegredos() {
  if (!painel) {
    painel = document.createElement("div");
    painel.className = "modal";
    painel.setAttribute("role", "dialog");
    painel.setAttribute("aria-modal", "true");
    painel.setAttribute("aria-label", "Segredos");
    document.body.append(painel);
    painel.addEventListener("click", (e) => { if (e.target === painel || e.target.closest("[data-fecha]")) fecharModal(painel); });
  }
  const cat = catalogoSegredos(), ach = new Set(segredosAchados());
  painel.innerHTML = `
    <div class="modal-caixa larga">
      <button type="button" class="icone-btn fechar" data-fecha aria-label="Fechar">${ICO.fechar}</button>
      <p class="kicker">${ach.size} DE ${cat.length} ENCONTRADOS</p>
      <h2>Segredos</h2>
      <div class="segredos-grade">${cat.map((s) => `
        <div class="carta-seg ${ach.has(s.id) ? "achado" : ""}">
          <span class="kicker">${ach.has(s.id) ? ICO.chave.replace("<svg", '<svg class="ico"') : ""} ${esc(s.tipo)}</span>
          <p>${ach.has(s.id) ? esc(limpo(s.msg)) : esc(s.dica)}</p>
        </div>`).join("")}</div>
      ${ach.size === cat.length ? '<p style="margin-top:22px"><button type="button" class="pilula" data-final>Ler a mensagem final</button></p>' : ""}
      <button type="button" class="recomecar" data-recomecar>Recomeçar a caça aos segredos</button>
    </div>`;
  $("[data-recomecar]", painel).onclick = () => {
    if (confirm("Recomeçar a caça? Todos os segredos voltam a ficar escondidos.")) {
      gravarLS(LS_SEG, []);
      atualizarContador();
      $$(".coracao-escondido").forEach((c) => c.classList.remove("achado"));
      abrirPainelSegredos();
    }
  };
  const f = $("[data-final]", painel);
  if (f) f.onclick = () => { fecharModal(painel); abrirFinal(); };
  abrirModal(painel);
}

/* modais genéricos com foco preso */
let ultimoFoco;
export function abrirModal(m) {
  ultimoFoco = document.activeElement;
  m.classList.add("on");
  const esc = (e) => { if (e.key === "Escape") { fecharModal(m); removeEventListener("keydown", esc); } };
  addEventListener("keydown", esc);
  setTimeout(() => (m.querySelector("input,[data-fecha],button") || m).focus({ preventScroll: true }), 60);
}
export function fecharModal(m) {
  m.classList.remove("on");
  ultimoFoco?.focus?.({ preventScroll: true });
}

/* ---------------------------------------------------------------
   PALAVRA MÁGICA — digitada em qualquer página
   --------------------------------------------------------------- */
function montarPalavraMagica() {
  const alvo = semAcento(C.segredos.palavraMagica || "").replace(/[^a-z0-9]/g, "");
  if (!alvo) return;
  let buf = "";
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("input,textarea,select,[contenteditable]") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1) return;
    buf = (buf + semAcento(e.key)).replace(/[^a-z0-9]/g, "").slice(-alvo.length);
    if (buf === alvo) { buf = ""; chuvaDeCoracoes(); }
  });
}
let magia;
function chuvaDeCoracoes() {
  if (!magia) {
    magia = document.createElement("div");
    magia.className = "magia";
    magia.setAttribute("role", "dialog");
    magia.setAttribute("aria-label", "Palavra mágica");
    magia.innerHTML = '<canvas aria-hidden="true"></canvas><p></p><button type="button" class="link-sub fechar-magia">VOLTAR ♡</button>';
    document.body.append(magia);
    magia.addEventListener("click", () => magia.classList.remove("on"));
  }
  $("p", magia).textContent = limpo(C.segredos.mensagemPalavraMagica);
  magia.classList.add("on");
  encontrarSegredo("palavra", { semBilhete: true });
  if (reduzMov()) return;
  const cv = $("canvas", magia), ctx = cv.getContext("2d");
  const dpr = Math.min(devicePixelRatio, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const ps = Array.from({ length: 60 }, () => ({
    x: Math.random() * innerWidth, y: -40 - Math.random() * innerHeight * 0.8,
    s: 10 + Math.random() * 18, v: 40 + Math.random() * 60, f: Math.random() * 6, a: 0.4 + Math.random() * 0.5
  }));
  const t0 = performance.now();
  let ant = t0;
  const loop = (t) => {
    const dt = (t - ant) / 1000; ant = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const fim = t - t0 > 4000;
    ps.forEach((p) => {
      p.y += p.v * dt; p.f += dt;
      ctx.globalAlpha = p.a * (fim ? Math.max(0, 1 - (t - t0 - 4000) / 1200) : 1);
      desenharCoracao(ctx, p.x + Math.sin(p.f) * 14, p.y, p.s, "#F7D2D1", 1.4);
    });
    if (t - t0 < 5200 && magia.classList.contains("on")) requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(loop);
}

/* ---------------------------------------------------------------
   MENSAGEM FINAL
   --------------------------------------------------------------- */
let finalEl;
export async function abrirFinal() {
  if (!finalEl) {
    finalEl = document.createElement("div");
    finalEl.className = "final";
    finalEl.setAttribute("role", "dialog");
    finalEl.setAttribute("aria-label", "Mensagem final");
    document.body.append(finalEl);
  }
  const linhas = limpo(C.segredos.mensagemFinal || "♡").split("\n").filter((l) => l.trim());
  const mems = [...C.memorias];
  while (mems.length && mems.length < 24) mems.push(...C.memorias);
  finalEl.innerHTML = `
    <div class="mosaico" aria-hidden="true">${mems.slice(0, 36).map(() => "<img alt=''>").join("")}</div>
    <div class="conteudo">
      <p class="kicker" style="margin-bottom:22px">VOCÊ ENCONTROU TODOS OS SEGREDOS</p>
      ${linhas.map((l, i) => `<span class="mask"><p class="rise" style="--d:${400 + i * 160}ms">${esc(l)}</p></span>`).join("")}
      <button type="button" class="pilula">Voltar ao nosso universo</button>
    </div>`;
  $$(".mosaico img", finalEl).forEach((img, i) => { const m = mems[i % mems.length]; aplicarFoto(img, m.foto, m.titulo, m.id); });
  $(".pilula", finalEl).onclick = () => finalEl.classList.remove("on");
  finalEl.classList.add("on");
  setTimeout(() => $$(".mask", finalEl).forEach((m) => m.classList.add("on")), 60);
  $(".pilula", finalEl).focus({ preventScroll: true });
}

/* ---------------------------------------------------------------
   CORAÇÕES ESCONDIDOS NO DOM (landing)
   --------------------------------------------------------------- */
export function coracaoEscondido(indice, rotulo) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "coracao-escondido" + (segredoAchado("cor:" + indice) ? " achado" : "");
  b.setAttribute("aria-label", rotulo || "Um coraçãozinho");
  b.innerHTML = coracaoMini;
  b.addEventListener("click", () => { b.classList.add("achado"); encontrarSegredo("cor:" + indice); });
  return b;
}

/* ---------------------------------------------------------------
   INICIAR
   --------------------------------------------------------------- */
export function iniciar(pagina) {
  document.title = document.title.replace("[Ela]", limpo(nomeEla())).replace("[Ele]", limpo(nomeEle()));
  const nav = montarNav(pagina);
  // fundo da nav ao rolar (a galeria controla o próprio fundo)
  if (pagina !== "galeria") {
    const solida = () => nav.classList.toggle("solida", scrollY > 8);
    addEventListener("scroll", solida, { passive: true });
    solida();
  }
  montarVeu();
  montarCursor();
  montarGaveta();
  montarPalavraMagica();
  atualizarContador();
  observarRevelacoes();
  return nav;
}

export { aplicarFoto, carregarFoto };
