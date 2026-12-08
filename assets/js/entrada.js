/* =====================================================================
   entrada.js — tela da chave do convite
   A chave não fica escrita no código: conteudo.js → entrada.chave guarda
   só uma impressão digital (PBKDF2-SHA256 com sal). O que é digitado
   passa pela mesma conta e as duas impressões são comparadas.

   Limite de tentativas: 5 erros seguidos bloqueiam por 15 min; cada erro
   depois disso dobra o bloqueio (30 min, 1 h, 2 h… até 24 h).
   ===================================================================== */
(function () {
  "use strict";
  var C = window.CONTEUDO || {};
  var E = C.entrada || {};
  var CH = E.chave || {};
  var casal = C.casal || {};
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return document.querySelector(s); };
  var limpo = function (s) { return String(s || "").replace(/[\[\]]/g, "").trim(); };

  if (window.top !== window.self) { try { window.top.location = window.self.location; } catch (e) { /* bloqueado */ } return; }

  // para onde ir depois de entrar (só páginas do próprio site)
  var volta = new URLSearchParams(location.search).get("volta") || "";
  if (!/^(index|galeria|musicas|editor)\.html([?#][^\/\\]*)?$/.test(volta)) volta = "index.html";

  var MARCA = "v2:" + (CH.hash || "");
  function jaEntrou() {
    var ok = false;
    try { ok = localStorage.getItem("nu-chave") === MARCA; } catch (e) { /* ok */ }
    if (!ok) { try { ok = sessionStorage.getItem("nu-chave") === MARCA; } catch (e) { /* ok */ } }
    return ok;
  }
  if (!CH.hash || jaEntrou()) { location.replace(volta); return; }

  /* textos */
  if (E.titulo) $("[data-ent-kicker]").textContent = limpo(E.titulo).toUpperCase();
  $("[data-ent-msg]").textContent = limpo(E.mensagem) || "Digite a chave que está no seu convite.";
  var ela = limpo(casal.ela) || "Ela", ele = limpo(casal.ele) || "Ele";
  var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(casal.dataInicio || "");
  $("[data-ent-rodape]").innerHTML = "";
  $("[data-ent-rodape]").append(ela + " ");
  var amp = document.createElement("span"); amp.className = "amp"; amp.textContent = "&";
  $("[data-ent-rodape]").append(amp, " " + ele + (d ? " · desde " + d[3] + "." + d[2] + "." + d[1] : ""));

  requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.add("mostrar"); }); });

  var form = $("[data-ent-form]"), campo = $("[data-ent-campo]"), input = $("#chave"), erro = $("[data-ent-erro]"), ver = $("[data-ent-ver]"), botao = $(".ent-entrar");
  input.inputMode = "numeric";
  setTimeout(function () { if (!matchMedia("(pointer: coarse)").matches && !input.disabled) input.focus({ preventScroll: true }); }, reduz ? 0 : 700);

  ver.addEventListener("click", function () {
    var mostrando = input.type === "text";
    input.type = mostrando ? "password" : "text";
    ver.setAttribute("aria-pressed", String(!mostrando));
    ver.setAttribute("aria-label", mostrando ? "Mostrar a chave" : "Esconder a chave");
    input.focus({ preventScroll: true });
  });
  input.addEventListener("input", function () { erro.textContent = ""; });

  /* ---------- conferir a chave (sem ela estar no código) ---------- */
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var normalizar = function (s) { return String(s).normalize("NFKC").replace(/\s+/g, ""); };
  function conferir(valor) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("sem crypto"));
    return crypto.subtle.importKey("raw", new TextEncoder().encode(normalizar(valor)), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: b64(CH.sal), iterations: CH.iter }, k, 256);
    }).then(function (bits) {
      var a = new Uint8Array(bits), b = b64(CH.hash), dif = a.length ^ b.length;
      for (var i = 0; i < a.length && i < b.length; i++) dif |= a[i] ^ b[i];
      return dif === 0;
    });
  }

  /* ---------- limite de tentativas ---------- */
  var MAX = 5, BLOQ_MIN = 15 * 60 * 1000, BLOQ_MAX = 24 * 60 * 60 * 1000, CHAVE_B = "nu-tentativas";
  function lerB() { try { return JSON.parse(localStorage.getItem(CHAVE_B)) || { falhas: 0, ate: 0 }; } catch (e) { return { falhas: 0, ate: 0 }; } }
  function salvarB(s) { try { localStorage.setItem(CHAVE_B, JSON.stringify(s)); } catch (e) { /* ok */ } }
  function tempo(ms) {
    var min = Math.ceil(ms / 60000);
    if (min < 60) return min + (min === 1 ? " minuto" : " minutos");
    var h = Math.floor(min / 60), r = min % 60;
    return h + (h === 1 ? " hora" : " horas") + (r ? " e " + r + " min" : "");
  }
  var relogio = null;
  function mostrarBloqueio(s) {
    clearInterval(relogio);
    if (s.ate <= Date.now()) { botao.disabled = false; input.disabled = false; return false; }
    botao.disabled = true; input.disabled = true;
    var atualizar = function () {
      var f = s.ate - Date.now();
      if (f <= 0) { clearInterval(relogio); botao.disabled = false; input.disabled = false; erro.textContent = "Pode tentar de novo."; return; }
      erro.textContent = "Muitas tentativas erradas. Tente de novo em " + tempo(f) + ".";
    };
    atualizar();
    relogio = setInterval(atualizar, 15000);
    return true;
  }
  mostrarBloqueio(lerB());

  var ocupado = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (ocupado) return;
    if (!input.value.trim()) { erro.textContent = "Digite a chave do convite."; input.focus(); return; }
    var s = lerB();
    if (mostrarBloqueio(s)) return;
    ocupado = true; botao.disabled = true;
    erro.textContent = "Conferindo…";
    conferir(input.value).then(function (certa) {
      ocupado = false;
      if (certa) { salvarB({ falhas: 0, ate: 0 }); abrir(); return; }
      var falhas = (s.falhas || 0) + 1, ate = 0;
      if (falhas >= MAX) ate = Date.now() + Math.min(BLOQ_MAX, BLOQ_MIN * Math.pow(2, falhas - MAX));
      salvarB({ falhas: falhas, ate: ate });
      campo.classList.remove("balanca"); void campo.offsetWidth; campo.classList.add("balanca");
      if (navigator.vibrate) navigator.vibrate(60);
      if (ate) { mostrarBloqueio({ falhas: falhas, ate: ate }); return; }
      botao.disabled = false;
      var resta = MAX - falhas;
      erro.textContent = "Essa não é a chave. " + (resta === 1 ? "Resta 1 tentativa." : "Restam " + resta + " tentativas.");
      input.select();
    }, function () {
      ocupado = false; botao.disabled = false;
      erro.textContent = "Este navegador não conseguiu conferir a chave. Tente o Chrome, Edge ou Safari atualizado.";
    });
  });

  function abrir() {
    try { localStorage.setItem("nu-chave", MARCA); } catch (e) { /* ok */ }
    try { sessionStorage.setItem("nu-chave", MARCA); } catch (e) { /* ok */ }
    input.value = "";
    input.blur();
    erro.textContent = "";
    $(".convite").classList.add("certo");
    if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
    // a página de destino não repete a contagem logo em seguida
    try { sessionStorage.setItem("nu-abertura-pular", "1"); } catch (e) { /* ok */ }
    if (reduz) { location.replace(volta); return; }
    setTimeout(contarDias, 650);
  }

  // contagem de 0 até os dias juntos; depois sobe e abre o site
  function contarDias() {
    var ab = $(".abertura"), num = $(".abertura-num");
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(casal.dataInicio || "");
    var alvo = m ? Math.max(0, Math.floor((Date.now() - new Date(+m[1], +m[2] - 1, +m[3]).getTime()) / 864e5)) : 0;
    if (!alvo) { location.replace(volta); return; }
    var casas = Math.max(4, String(alvo).length);
    num.textContent = "0".repeat(casas);
    ab.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { ab.classList.add("on"); }); });
    var DUR = 1600, t0 = null;
    function passo() {
      var t = performance.now();
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / DUR), e = 1 - Math.pow(1 - p, 3);
      num.textContent = String(Math.round(alvo * e)).padStart(casas, "0");
      if (p < 1) { setTimeout(passo, 16); return; }
      setTimeout(function () {
        ab.classList.add("sobe");
        setTimeout(function () { location.replace(volta); }, 700);
      }, 450);
    }
    setTimeout(passo, 400);
  }
})();
