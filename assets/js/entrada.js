/* =====================================================================
   entrada.js — tela da chave do convite
   A senha fica em conteudo.js → entrada.senha.
   ===================================================================== */
(function () {
  var C = window.CONTEUDO || {};
  var E = C.entrada || {};
  var casal = C.casal || {};
  var senha = String(E.senha || "");
  var reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return document.querySelector(s); };
  var limpo = function (s) { return String(s || "").replace(/[\[\]]/g, "").trim(); };

  // para onde ir depois de entrar (só páginas do próprio site)
  var volta = new URLSearchParams(location.search).get("volta") || "";
  if (!/^(index|galeria|musicas|editor)\.html([?#].*)?$/.test(volta)) volta = "index.html";

  // mesma marca do portao.js
  function marca(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return "v1:" + (h >>> 0).toString(36);
  }
  function jaEntrou() {
    var m = marca(senha), ok = false;
    try { ok = localStorage.getItem("nu-chave") === m; } catch (e) { /* ok */ }
    if (!ok) { try { ok = sessionStorage.getItem("nu-chave") === m; } catch (e) { /* ok */ } }
    return ok;
  }
  if (!senha || jaEntrou()) { location.replace(volta); return; }

  /* textos */
  if (E.titulo) $("[data-ent-kicker]").textContent = limpo(E.titulo).toUpperCase();
  $("[data-ent-msg]").textContent = limpo(E.mensagem) || "Digite a chave que está no seu convite.";
  var ela = limpo(casal.ela) || "Ela", ele = limpo(casal.ele) || "Ele";
  var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(casal.dataInicio || "");
  $("[data-ent-rodape]").innerHTML = "";
  $("[data-ent-rodape]").append(ela + " ");
  var amp = document.createElement("span"); amp.className = "amp"; amp.textContent = "&";
  $("[data-ent-rodape]").append(amp, " " + ele + (d ? " · desde " + d[3] + "." + d[2] + "." + d[1] : ""));

  /* entrada do texto */
  requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.add("mostrar"); }); });

  var form = $("[data-ent-form]"), campo = $("[data-ent-campo]"), input = $("#chave"), erro = $("[data-ent-erro]"), ver = $("[data-ent-ver]");
  if (/^\d+$/.test(senha)) { input.inputMode = "numeric"; input.setAttribute("pattern", "[0-9]*"); }
  input.placeholder = senha.replace(/./g, "•");
  setTimeout(function () { if (!matchMedia("(pointer: coarse)").matches) input.focus({ preventScroll: true }); }, reduz ? 0 : 700);

  ver.addEventListener("click", function () {
    var mostrando = input.type === "text";
    input.type = mostrando ? "password" : "text";
    ver.setAttribute("aria-pressed", String(!mostrando));
    ver.setAttribute("aria-label", mostrando ? "Mostrar a chave" : "Esconder a chave");
    input.focus({ preventScroll: true });
  });
  input.addEventListener("input", function () { erro.textContent = ""; });

  var normalizar = function (s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "").toLowerCase(); };
  var tentativas = 0;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!input.value.trim()) { erro.textContent = "Digite a chave do convite."; input.focus(); return; }
    if (normalizar(input.value) === normalizar(senha)) { abrir(); return; }
    tentativas++;
    erro.textContent = tentativas < 3 ? "Hmm, essa não é a chave. Confira o convite ♡" : "Ainda não… a chave está escrita no seu convite ♡";
    campo.classList.remove("balanca"); void campo.offsetWidth; campo.classList.add("balanca");
    input.select();
    if (navigator.vibrate) navigator.vibrate(60);
  });

  function abrir() {
    var m = marca(senha);
    try { localStorage.setItem("nu-chave", m); } catch (e) { /* ok */ }
    try { sessionStorage.setItem("nu-chave", m); } catch (e) { /* ok */ }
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
    // guiada pelo relógio (não trava se a aba ficar em segundo plano)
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
