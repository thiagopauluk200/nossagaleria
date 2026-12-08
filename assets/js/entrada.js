/* =====================================================================
   entrada.js — tela da chave do convite
   ---------------------------------------------------------------------
   A senha NÃO está no código. O conteúdo do site está criptografado na
   pasta cofre/ (AES-256-GCM). A chave de decifrar é derivada do que for
   digitado (PBKDF2-SHA256, com sal e milhões de repetições): se o
   resultado decifra o cofre, a chave está certa. A chave derivada fica
   guardada neste aparelho (não exportável) e a senha é descartada.

   Limite de tentativas: 5 erros seguidos bloqueiam por 15 min; cada erro
   depois disso dobra o bloqueio (30 min, 1 h, 2 h… até 24 h).
   ===================================================================== */
(function () {
  "use strict";
  var CV = window.CONVITE || {};
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return document.querySelector(s); };
  var limpo = function (s) { return String(s || "").replace(/[\[\]]/g, "").trim(); };

  if (window.top !== window.self) { try { window.top.location = window.self.location; } catch (e) { document.body.innerHTML = ""; return; } }

  // para onde ir depois de entrar (só páginas do próprio site)
  var volta = new URLSearchParams(location.search).get("volta") || "";
  if (!/^(index|galeria|musicas|editor)\.html([?#][^\/\\]*)?$/.test(volta)) volta = "index.html";

  var MAX = 5, BLOQ_MIN = 15 * 60 * 1000, BLOQ_MAX = 24 * 60 * 60 * 1000;
  var DB = "nossagaleria-cofre", LOJA = "k";

  /* ---------- textos (os do convite são públicos; o resto só depois da chave) ---------- */
  if (CV.titulo) $("[data-ent-kicker]").textContent = limpo(CV.titulo).toUpperCase();
  $("[data-ent-msg]").textContent = limpo(CV.mensagem) || "Digite a chave que está no seu convite.";
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.add("mostrar"); }); });

  var form = $("[data-ent-form]"), campo = $("[data-ent-campo]"), input = $("#chave"), erro = $("[data-ent-erro]"), ver = $("[data-ent-ver]"), botao = $(".ent-entrar");

  function suportado() { return "serviceWorker" in navigator && window.crypto && crypto.subtle && window.indexedDB; }
  if (!suportado()) {
    erro.textContent = "Este navegador não consegue abrir o convite. Tente o Chrome, Edge ou Safari atualizado (fora da aba anônima).";
    botao.disabled = true;
    return;
  }

  /* ---------- IndexedDB ---------- */
  function abrirDB() {
    return new Promise(function (ok, falha) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(LOJA); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { falha(r.error); };
    });
  }
  function idb(modo, fn) {
    return abrirDB().then(function (db) {
      return new Promise(function (ok, falha) {
        var t = db.transaction(LOJA, modo), req = fn(t.objectStore(LOJA));
        t.oncomplete = function () { ok(req && req.result); };
        t.onerror = function () { falha(t.error); };
      });
    });
  }
  var ler = function (k) { return idb("readonly", function (s) { return s.get(k); }); };
  var gravar = function (k, v) { return idb("readwrite", function (s) { return s.put(v, k); }); };
  var apagar = function (k) { return idb("readwrite", function (s) { return s.delete(k); }); };

  /* ---------- cofre ---------- */
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); };
  var meta = null;
  function lerMeta() {
    if (meta) return Promise.resolve(meta);
    return fetch("cofre/cofre.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("sem cofre");
      return r.json();
    }).then(function (m) { return (meta = m); });
  }
  function normalizar(s) { return String(s).normalize("NFKC").replace(/\s+/g, ""); }
  function derivar(senha, m) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(normalizar(senha)), "PBKDF2", false, ["deriveKey"]).then(function (base) {
      return crypto.subtle.deriveKey(
        { name: "PBKDF2", hash: "SHA-256", salt: b64(m.kdf.sal), iterations: m.kdf.iter },
        base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
      );
    });
  }
  function testar(chave) {
    return fetch("cofre/indice.bin", { cache: "no-cache" }).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
      var u = new Uint8Array(buf);
      return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12), additionalData: new TextEncoder().encode("indice") }, chave, u.subarray(12));
    }).then(function (claro) { return JSON.parse(new TextDecoder().decode(claro)); });
  }

  /* ---------- service worker ---------- */
  var swPronto = navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; });
  function controlado() {
    return swPronto.then(function () {
      if (navigator.serviceWorker.controller) return;
      return new Promise(function (ok) {
        navigator.serviceWorker.addEventListener("controllerchange", function () { ok(); }, { once: true });
        setTimeout(ok, 3000);
      });
    });
  }

  /* ---------- limite de tentativas ---------- */
  var BLOQ = "nu-tentativas";
  function lerBloqueio() {
    var a = { falhas: 0, ate: 0 };
    try { a = JSON.parse(localStorage.getItem(BLOQ)) || a; } catch (e) { /* ok */ }
    return ler(BLOQ).catch(function () { return null; }).then(function (b) {
      b = b || { falhas: 0, ate: 0 };
      return { falhas: Math.max(a.falhas || 0, b.falhas || 0), ate: Math.max(a.ate || 0, b.ate || 0) };
    });
  }
  function salvarBloqueio(s) {
    try { localStorage.setItem(BLOQ, JSON.stringify(s)); } catch (e) { /* ok */ }
    return gravar(BLOQ, s).catch(function () { /* ok */ });
  }
  function tempo(ms) {
    var min = Math.ceil(ms / 60000);
    if (min < 60) return min + (min === 1 ? " minuto" : " minutos");
    var h = Math.floor(min / 60), r = min % 60;
    return h + (h === 1 ? " hora" : " horas") + (r ? " e " + r + " min" : "");
  }
  var relogio = null;
  function mostrarBloqueio(s) {
    clearInterval(relogio);
    var falta = s.ate - Date.now();
    if (falta <= 0) { botao.disabled = false; input.disabled = false; return false; }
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

  /* ---------- já entrou neste aparelho? ---------- */
  Promise.all([lerMeta(), ler("chave").catch(function () { return null; })]).then(function (r) {
    var m = r[0], reg = r[1];
    if (reg && reg.chave && reg.sal === m.kdf.sal) {
      return testar(reg.chave).then(function () { return controlado(); }).then(function () { location.replace(volta); }, function () { return apagar("chave"); });
    }
  }).catch(function () {
    erro.textContent = "O convite ainda não foi preparado (falta a pasta cofre).";
  });
  lerBloqueio().then(mostrarBloqueio);

  /* ---------- campo ---------- */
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

  var ocupado = false;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (ocupado) return;
    var valor = input.value;
    if (!valor.trim()) { erro.textContent = "Digite a chave do convite."; input.focus(); return; }
    ocupado = true;
    botao.disabled = true;
    erro.textContent = "Conferindo…";
    var estadoB;
    lerBloqueio().then(function (s) {
      estadoB = s;
      if (s.ate > Date.now()) { mostrarBloqueio(s); throw "bloqueado"; }
      return lerMeta();
    }).then(function (m) {
      return derivar(valor, m).then(function (chave) {
        return testar(chave).then(function (indice) { return { chave: chave, m: m, indice: indice }; });
      });
    }).then(function (ok) {
      valor = ""; input.value = "";
      return gravar("chave", { chave: ok.chave, sal: ok.m.kdf.sal }).then(function () {
        return salvarBloqueio({ falhas: 0, ate: 0 });
      }).then(function () {
        if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage("recarregar-chave");
        return controlado();
      }).then(function () { abrir(ok.indice); });
    }).catch(function (motivo) {
      ocupado = false;
      if (motivo === "bloqueado") return;
      if (!estadoB) { botao.disabled = false; erro.textContent = "Não consegui abrir o convite agora. Confira a internet e tente de novo."; return; }
      var falhas = (estadoB.falhas || 0) + 1, ate = 0;
      if (falhas >= MAX) ate = Date.now() + Math.min(BLOQ_MAX, BLOQ_MIN * Math.pow(2, falhas - MAX));
      salvarBloqueio({ falhas: falhas, ate: ate }).then(function () {
        if (ate) { mostrarBloqueio({ falhas: falhas, ate: ate }); return; }
        botao.disabled = false;
        var resta = MAX - falhas;
        erro.textContent = "Essa não é a chave. " + (resta === 1 ? "Resta 1 tentativa." : "Restam " + resta + " tentativas.");
        input.select();
      });
      campo.classList.remove("balanca"); void campo.offsetWidth; campo.classList.add("balanca");
      if (navigator.vibrate) navigator.vibrate(60);
    });
  });

  /* ---------- chave certa ---------- */
  function abrir(indice) {
    input.blur();
    erro.textContent = "";
    $(".convite").classList.add("certo");
    if (navigator.vibrate) navigator.vibrate([20, 40, 20]);
    try { sessionStorage.setItem("nu-abertura-pular", "1"); } catch (e) { /* ok */ }
    // lê a data de início direto do conteúdo decifrado (sem executar código)
    var m = /dataInicio\s*:\s*["'](\d{4})-(\d{1,2})-(\d{1,2})["']/.exec(indice.conteudo || "");
    if (reduz || !m) { location.replace(volta); return; }
    setTimeout(function () { contarDias(m); }, 650);
  }

  // contagem de 0 até os dias juntos; depois sobe e abre o site
  function contarDias(m) {
    var ab = $(".abertura"), num = $(".abertura-num");
    var alvo = Math.max(0, Math.floor((Date.now() - new Date(+m[1], +m[2] - 1, +m[3]).getTime()) / 864e5));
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
