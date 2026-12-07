/* =====================================================================
   inicio.js — landing page
   ===================================================================== */
import {
  C, $, $$, esc, limpo, iniciar, reduzMov, toque, pequeno, parseData, diferenca, diasJuntos,
  fmtData, fmtCurta, paragrafos, memoriasCronologicas, nomeEla, nomeEle, entrarMascaras,
  observarRevelacoes, aplicarFoto, encontrarSegredo, segredoAchado, coracaoEscondido,
  abrirModal, fecharModal, semAcento, ICO, cursor
} from "./comum.js?v=2";
import { carregarFoto, hash } from "./placeholder.js?v=2";

iniciar("inicio");

/* ---------------------------------------------------------------
   Textos vindos do conteudo.js
   --------------------------------------------------------------- */
const apelido = limpo(C.casal.apelidoDela || "");
$("[data-kicker-hero]").textContent = `UM UNIVERSO FEITO PARA VOCÊ${apelido ? ", " + apelido.toUpperCase() : ""}`;
$("[data-frase]").textContent = limpo(C.casal.fraseAbertura);
$("[data-feito]").textContent = `Feito à mão, com amor, por ${limpo(C.casal.eleCompleto || nomeEle())} — para ${limpo(C.casal.elaCompleto || nomeEla())}.`;
$("[data-hoje]").textContent = fmtData(new Date().toISOString().slice(0, 10)).toUpperCase();
$("[data-cor-rodape]").append(coracaoEscondido(1, "Um coraçãozinho no rodapé"));

/* ---------------------------------------------------------------
   5.1 ABERTURA + entrada do hero
   --------------------------------------------------------------- */
const abertura = $(".abertura");
const mascarasHero = $$(".hero-texto .mask");
function entrarHero() {
  entrarMascaras(mascarasHero, 120, 60);
  $$(".nav > *").forEach((n, i) => {
    n.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: reduzMov() ? 0 : 1000, delay: reduzMov() ? 0 : 250 + (mascarasHero.length + i) * 60, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  });
  $$(".hf").forEach((f, i) => {
    f.animate?.([{ opacity: 0, transform: "translateY(30px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: reduzMov() ? 0 : 1200, delay: reduzMov() ? 0 : 100 + i * 90, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
  });
}
function rodarAbertura() {
  // quem decide é o script no <head> do index.html (classe "sem-abertura")
  const jaViu = document.documentElement.classList.contains("sem-abertura");
  if (jaViu || reduzMov()) { abertura.remove(); entrarHero(); return; }
  const num = $(".abertura-num"), alvo = diasJuntos();
  const casas = Math.max(4, String(alvo).length);
  const t0 = performance.now(), DUR = 1600;
  const passo = (t) => {
    const p = Math.min(1, (t - t0) / DUR), e = 1 - Math.pow(1 - p, 3);
    num.textContent = String(Math.round(alvo * e)).padStart(casas, "0");
    if (p < 1) requestAnimationFrame(passo);
    else setTimeout(() => {
      abertura.classList.add("sobe");
      setTimeout(() => { abertura.classList.add("fim"); entrarHero(); setTimeout(() => abertura.remove(), 900); }, 650);
    }, 350);
  };
  requestAnimationFrame(passo);
}

/* ---------------------------------------------------------------
   5.2 HERO — 5 fotos em moldura, parallax, flutuação, clique longo
   --------------------------------------------------------------- */
const POS = [
  // x, y, largura (vw), rotação, profundidade
  { x: "5%", y: "17%", l: 12.5, r: -5, p: .7 },
  { x: "80%", y: "13%", l: 12, r: 4, p: 1 },
  { x: "3.5%", y: "58%", l: 11.5, r: 3, p: .85 },
  { x: "82%", y: "57%", l: 13, r: -4, p: .55 },
  { x: "27%", y: "8%", l: 8.5, r: 6, p: .35 }
];
const fotosHero = $(".hero-fotos");
function montarFotosHero() {
  fotosHero.innerHTML = "";
  // no celular o topo fica só com o texto; o verso passa para o título (ver tituloSegredo)
  if (pequeno()) return;
  const mems = C.memorias.length ? C.memorias : [];
  const lista = Array.from({ length: Math.min(5, Math.max(mems.length, 0)) }, (_, i) => mems[i % mems.length]);
  lista.forEach((m, i) => {
    const p = POS[i];
    const el = document.createElement("div");
    el.className = "hf";
    el.dataset.p = p.p;
    el.style.cssText = `--x:${p.x};--y:${p.y};--l:${p.l}vw;--r:${p.r}deg;--t:${6 + (hash(m.id) % 30) / 10}s;--fase:${-(i * 1.3)}s`;
    el.innerHTML = `
      <div class="flutua"><div class="vira" role="button" tabindex="0" aria-label="${esc(limpo(m.titulo))} — segure para ver o verso">
        <div class="frente quadro"><div class="foto-in"><img alt="" draggable="false"></div></div>
        <div class="verso" aria-live="polite"><span></span></div>
        <svg class="anel-hold" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="98" height="98" pathLength="100" fill="none" stroke="#3A3550" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-dasharray="100" stroke-dashoffset="100"/></svg>
      </div></div>`;
    const img = $("img", el);
    aplicarFoto(img, m.foto, m.titulo, m.id).then((r) => {
      $(".foto-in", el).style.setProperty("--asp", `${r.w} / ${r.h}`);
    });
    $(".verso span", el).textContent = limpo(C.segredos.versoDaFoto || "♡");
    configurarCliqueLongo(el);
    fotosHero.append(el);
  });
}

function configurarCliqueLongo(el) {
  const vira = $(".vira", el);
  const rect = $(".anel-hold rect", el);
  let t = null;
  const iniciarHold = (e) => {
    if (e.button > 0) return;
    if (el.classList.contains("virada")) { el.classList.remove("virada"); return; }
    el.classList.add("segurando");
    rect.style.transition = "stroke-dashoffset 1.5s linear";
    rect.style.strokeDashoffset = "0";
    if (cursor.anel) { cursor.anel.style.transition = "stroke-dashoffset 1.5s linear"; cursor.anel.style.strokeDashoffset = "0"; }
    t = setTimeout(() => {
      el.classList.add("virada");
      soltar();
      encontrarSegredo("verso", { semBilhete: true });
    }, 1500);
  };
  const soltar = () => {
    clearTimeout(t);
    el.classList.remove("segurando");
    rect.style.transition = "none";
    rect.style.strokeDashoffset = "100";
    if (cursor.anel) { cursor.anel.style.transition = "none"; cursor.anel.style.strokeDashoffset = "100"; }
  };
  vira.addEventListener("pointerdown", iniciarHold);
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => vira.addEventListener(ev, soltar));
  vira.addEventListener("contextmenu", (e) => e.preventDefault());
  // teclado: segurar Enter/Espaço
  vira.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); iniciarHold(e); } });
  vira.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") soltar(); });
}

// celular: sem fotos no topo, segurar 1,5 s no "NÓS DOIS" revela o verso
(function tituloSegredo() {
  const h1 = $(".hero-titulo");
  let t = null;
  const soltar = () => { clearTimeout(t); h1.classList.remove("segurando"); };
  h1.addEventListener("pointerdown", (e) => {
    if (!pequeno() || e.button > 0) return;
    h1.classList.add("segurando");
    t = setTimeout(() => { soltar(); navigator.vibrate?.(30); encontrarSegredo("verso"); }, 1500);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => h1.addEventListener(ev, soltar));
  h1.addEventListener("contextmenu", (e) => { if (pequeno()) e.preventDefault(); });
})();

// parallax de mouse + afastamento ao rolar
let mx = 0, my = 0, cx = 0, cy = 0;
function loopHero() {
  cx += (mx - cx) * 0.08; cy += (my - cy) * 0.08;
  const h = innerHeight, s = Math.min(1, scrollY / h);
  $$(".hf").forEach((f) => {
    const p = +f.dataset.p;
    const lado = f.getBoundingClientRect().left + f.offsetWidth / 2 < innerWidth / 2 ? -1 : 1;
    f.style.transform = `translate3d(${(cx * 18 * p + lado * s * 160 * (0.5 + p)).toFixed(2)}px, ${(cy * 18 * p - s * 60 * p).toFixed(2)}px, 0)`;
  });
  if (scrollY < innerHeight * 1.2) requestAnimationFrame(loopHero);
  else rodandoHero = false;
}
let rodandoHero = false;
function acordarHero() { if (!rodandoHero && !reduzMov()) { rodandoHero = true; requestAnimationFrame(loopHero); } }
if (!toque()) addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; acordarHero(); }, { passive: true });
addEventListener("scroll", acordarHero, { passive: true });

/* ---------------------------------------------------------------
   5.3 CONTADOR "JUNTOS HÁ"
   --------------------------------------------------------------- */
const UNIDADES = [["a", "ANOS", "ANO"], ["m", "MESES", "MÊS"], ["d", "DIAS", "DIA"], ["h", "HORAS", "HORA"], ["min", "MINUTOS", "MINUTO"], ["s", "SEGUNDOS", "SEGUNDO"]];
const grade = $("[data-contador]");
grade.innerHTML = UNIDADES.map(([k]) => `<div class="cont-un revela"><div class="cont-num" data-u="${k}"></div><p class="cont-rot kicker" data-r="${k}"></p></div>`).join("");
$$(".cont-un", grade).forEach((u, i) => u.style.setProperty("--d", `${i * 70}ms`));
function partes() {
  const ini = parseData(C.casal.dataInicio) || new Date();
  const agora = new Date();
  const { a, m, d } = diferenca(ini, agora);
  return { a, m, d, h: agora.getHours(), min: agora.getMinutes(), s: agora.getSeconds() };
}
function pintarNumero(el, valor) {
  const txt = String(valor).padStart(2, "0");
  const atuais = $$(".dig", el);
  if (atuais.length !== txt.length) {
    el.innerHTML = [...txt].map((c) => `<span class="dig"><span class="velho">${c}</span></span>`).join("");
    el.setAttribute("aria-label", txt);
    return;
  }
  [...txt].forEach((c, i) => {
    const dg = atuais[i], velho = dg.querySelector(".novo") || dg.querySelector(".velho");
    if (velho.textContent === c) return;
    if (reduzMov()) { dg.innerHTML = `<span class="velho">${c}</span>`; return; }
    dg.innerHTML = `<span class="velho">${velho.textContent}</span><span class="novo">${c}</span>`;
    dg.classList.remove("rola"); void dg.offsetWidth; dg.classList.add("rola");
  });
  el.setAttribute("aria-label", txt);
}
function tique() {
  const p = partes();
  UNIDADES.forEach(([k, pl, si]) => {
    pintarNumero($(`[data-u="${k}"]`, grade), p[k]);
    $(`[data-r="${k}"]`, grade).textContent = p[k] === 1 ? si : pl;
  });
}
tique();
setInterval(tique, 1000);

/* carta trancada */
const trancada = C.segredos.cartaTrancada;
const cadeado = $("[data-cadeado]");
const modalT = $("#modal-trancada");
$(".fechar", modalT).innerHTML = ICO.fechar;
cadeado.innerHTML = ICO.cadeado;
if (!trancada?.pergunta) cadeado.remove();
else {
  if (segredoAchado("trancada")) cadeado.classList.add("aberto");
  $("[data-pergunta]").textContent = limpo(trancada.pergunta);
  const form = $("[data-form-trancada]"), campo = $("#resp-trancada"), erro = $("[data-erro]"), aberta = $("[data-carta-aberta]");
  const mostrarCarta = () => { form.hidden = true; aberta.hidden = false; aberta.textContent = limpo(trancada.mensagem); $("#tranc-titulo").textContent = "A carta"; };
  cadeado.addEventListener("click", () => {
    if (segredoAchado("trancada")) mostrarCarta();
    abrirModal(modalT);
  });
  modalT.addEventListener("click", (e) => { if (e.target === modalT || e.target.closest("[data-fecha]")) fecharModal(modalT); });
  const norm = (s) => semAcento(limpo(s)).replace(/\s+/g, " ").replace(/^0+(\d)/, "$1").replace(/\/0+(\d)/g, "/$1");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (norm(campo.value) && norm(campo.value) === norm(trancada.resposta)) {
      cadeado.classList.add("aberto");
      erro.textContent = "";
      setTimeout(mostrarCarta, 350);
      encontrarSegredo("trancada", { semBilhete: true });
    } else {
      erro.textContent = "quase… tenta de novo ♡";
      campo.classList.remove("balanca"); void campo.offsetWidth; campo.classList.add("balanca");
    }
  });
}

/* ---------------------------------------------------------------
   5.4 NOSSA HISTÓRIA — linha que se desenha com a rolagem
   --------------------------------------------------------------- */
const MAX_MARCOS = 6;
const crono = memoriasCronologicas();
const ol = $("[data-marcos]");
crono.slice(0, MAX_MARCOS).forEach((m, i) => {
  const li = document.createElement("li");
  li.className = "marco";
  const frase = (limpo(m.mensagem).split(/(?<=[.!?…])\s+/)[0] || "").trim();
  li.innerHTML = `
    <a class="marco-link" href="galeria.html#m=${encodeURIComponent(m.id)}">
      <div class="marco-foto revela"><div class="quadro"><div class="foto-in"><img alt="" loading="lazy"></div></div></div>
      <div class="marco-txt revela" style="--d:120ms">
        <p class="kicker">${esc(fmtCurta(m.data))}</p>
        <h3>${esc(limpo(m.titulo))}</h3>
        <p>${esc(frase)}</p>
        <span class="link-sub">ABRIR ESTA MEMÓRIA <span class="seta">→</span></span>
      </div>
    </a>`;
  aplicarFoto($("img", li), m.foto, m.titulo, m.id).then((r) => $(".foto-in", li).style.setProperty("--asp", `${r.w} / ${r.h}`));
  ol.append(li);
});
if (crono.length <= MAX_MARCOS) $(".hist-mais a").textContent = "VER NA GALERIA";

const linhaSvg = $(".linha-svg"), caminho = $(".linha-svg path"), linhaTempo = $(".linha-tempo");
function medirLinha() {
  const h = linhaTempo.offsetHeight;
  linhaSvg.setAttribute("viewBox", `0 0 2 ${h}`);
  caminho.setAttribute("d", `M1 0 V${h}`);
  caminho.style.strokeDasharray = h;
  desenharLinha();
}
function desenharLinha() {
  const r = linhaTempo.getBoundingClientRect();
  const h = linhaTempo.offsetHeight;
  const p = reduzMov() ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / h));
  caminho.style.strokeDashoffset = h * (1 - p);
  $$(".marco", ol).forEach((mk) => {
    const top = mk.getBoundingClientRect().top + mk.offsetHeight / 2;
    mk.classList.toggle("on", top < innerHeight * 0.6);
  });
}
addEventListener("scroll", () => requestAnimationFrame(desenharLinha), { passive: true });

/* ---------------------------------------------------------------
   5.5 PORTAS
   --------------------------------------------------------------- */
function montarPortas() {
  const cor = $("[data-corredor]");
  const ms = C.memorias;
  if (ms.length) {
    cor.innerHTML = `
      <div class="parede esq"><div style="left:22%;width:30%"><div class="quadro"><div class="foto-in"><img alt=""></div></div></div><div style="left:64%;width:24%"><div class="quadro"><div class="foto-in"><img alt=""></div></div></div></div>
      <div class="parede dir"><div style="right:22%;width:30%"><div class="quadro"><div class="foto-in"><img alt=""></div></div></div><div style="right:64%;width:24%"><div class="quadro"><div class="foto-in"><img alt=""></div></div></div></div>
      <div class="fundo"><div class="quadro" style="height:100%;padding:6%"><div class="foto-in" style="height:100%;aspect-ratio:auto"><img alt=""></div></div></div>`;
    $$("img", cor).forEach((img, i) => { const m = ms[(i + 1) % ms.length]; aplicarFoto(img, m.foto, m.titulo, m.id); });
  }
  const mus = C.musicas[0];
  const mp = $("[data-mini-player]");
  if (mus) {
    if (mus.cor) mp.style.background = `radial-gradient(120% 90% at 30% 0%, ${mus.cor} 0%, #2a1a1e 60%, #121212 100%)`;
    const barras = Array.from({ length: 23 }, (_, i) => {
      const base = i === 0 || i === 22 ? 0.2 : i === 11 ? 1 : 0.2 + ((hash(mus.id + i) % 8) / 8) * 0.8;
      return `<i style="--h:${(base * 100).toFixed(0)}%;--dl:${-(i * 0.13).toFixed(2)}s"></i>`;
    }).join("");
    mp.innerHTML = `<div class="mp-card"><div class="mp-topo"><div class="mp-capa"><img alt=""></div><div style="min-width:0"><p class="mp-t">${esc(limpo(mus.titulo))}</p><p class="mp-a">${esc(limpo(mus.artista))}</p></div></div><div class="mp-barras">${barras}</div><div class="mp-prog"><i></i></div></div>`;
    carregarFoto(mus.capa, mus.titulo, "capa-" + mus.id).then((r) => { $(".mp-capa img", mp).src = r.url; });
  }
}

/* ---------------------------------------------------------------
   5.6 CARTA — revelada linha a linha
   --------------------------------------------------------------- */
const cartaEl = $("[data-carta]");
function montarCarta() {
  const pars = paragrafos(limpo(C.casal.cartaPrincipal));
  cartaEl.innerHTML = pars.map((p) => `<p>${p.split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(" ")}</p>`).join("");
  // agrupa as palavras por linha visual
  $$("p", cartaEl).forEach((p, pi) => {
    const ws = $$(".w", p);
    const linhas = [];
    let topo = null;
    ws.forEach((w) => {
      const t = w.offsetTop;
      if (topo === null || Math.abs(t - topo) > 4) { linhas.push([]); topo = t; }
      linhas.at(-1).push(w.textContent);
    });
    p.innerHTML = linhas.map((l) => `<span class="lin" data-mascara><span>${l.map(esc).join(" ")}</span></span>`).join("");
    if (pi === pars.length - 1) {
      const ultima = $$(".lin > span", p).at(-1);
      ultima.append(" ", coracaoEscondido(0, "Um coraçãozinho na carta"));
    }
  });
  observarRevelacoes(cartaEl);
}
$("[data-assina]").textContent = limpo(nomeEle());
let larguraCarta = 0;
function remontarCarta() {
  const w = cartaEl.offsetWidth;
  if (w === larguraCarta) return;
  larguraCarta = w;
  montarCarta();
}

/* ---------------------------------------------------------------
   START
   --------------------------------------------------------------- */
montarFotosHero();
montarPortas();
observarRevelacoes();
document.fonts.ready.then(() => { remontarCarta(); medirLinha(); });
let rt;
addEventListener("resize", () => {
  clearTimeout(rt);
  rt = setTimeout(() => { remontarCarta(); medirLinha(); }, 200);
});
let eraPequeno = pequeno();
matchMedia("(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)").addEventListener("change", () => {
  if (pequeno() !== eraPequeno) { eraPequeno = pequeno(); montarFotosHero(); }
});
rodarAbertura();
// as imagens mudam a altura da linha do tempo enquanto carregam
new ResizeObserver(() => medirLinha()).observe(linhaTempo);
