/* =====================================================================
   portao.js — manda para a tela de entrada (entrada.html) quem ainda
   não digitou a chave do convite neste aparelho.
   Carregado no <head> de cada página, logo depois do conteudo.js,
   para a página nem aparecer antes do desvio.
   ===================================================================== */
(function () {
  if (window.top !== window.self) {
    document.documentElement.style.visibility = "hidden";
    try { window.top.location = window.self.location; } catch (e) { /* bloqueado */ }
    return;
  }
  var ch = ((window.CONTEUDO || {}).entrada || {}).chave;
  if (!ch || !ch.hash) return; // sem chave no conteudo.js = sem tela de entrada

  // marca guardada no aparelho; muda sozinha quando a chave muda
  var esperado = "v2:" + ch.hash;
  var ok = false;
  try { ok = localStorage.getItem("nu-chave") === esperado; } catch (e) { /* sem localStorage */ }
  if (!ok) { try { ok = sessionStorage.getItem("nu-chave") === esperado; } catch (e) { /* ok */ } }
  if (ok) return;

  var aqui = location.pathname.split("/").pop() || "index.html";
  document.documentElement.style.visibility = "hidden";
  location.replace("entrada.html?volta=" + encodeURIComponent(aqui + location.search + location.hash));
})();
