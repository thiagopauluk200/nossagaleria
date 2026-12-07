/* =====================================================================
   portao.js — manda para a tela de entrada (entrada.html) quem ainda
   não digitou a chave do convite neste aparelho.
   Carregado no <head> de cada página, logo depois do conteudo.js,
   para a página nem aparecer antes do desvio.
   ===================================================================== */
(function () {
  var entrada = (window.CONTEUDO || {}).entrada || {};
  var senha = String(entrada.senha || "");
  if (!senha) return; // sem senha no conteudo.js = sem tela de entrada

  // marca guardada no aparelho; muda sozinha quando a senha muda
  var h = 5381;
  for (var i = 0; i < senha.length; i++) h = ((h << 5) + h + senha.charCodeAt(i)) | 0;
  var esperado = "v1:" + (h >>> 0).toString(36);
  window.__chaveEntrada = esperado;

  var ok = false;
  try { ok = localStorage.getItem("nu-chave") === esperado; } catch (e) { /* sem localStorage */ }
  if (!ok) { try { ok = sessionStorage.getItem("nu-chave") === esperado; } catch (e) { /* ok */ } }
  if (ok) return;

  var aqui = location.pathname.split("/").pop() || "index.html";
  document.documentElement.style.visibility = "hidden";
  location.replace("entrada.html?volta=" + encodeURIComponent(aqui + location.search + location.hash));
})();
