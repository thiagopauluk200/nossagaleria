/* =====================================================================
   portao.js — manda para a tela de entrada (entrada.html) quem ainda
   não abriu o cofre neste aparelho.
   Carregado no <head> de cada página, logo depois do conteudo.js.
   No site publicado, o conteudo.js só existe depois da chave certa
   (o sw.js decifra o cofre). Sem ele, nada do conteúdo chega à página.
   ===================================================================== */
(function () {
  if (window.top !== window.self) {
    document.documentElement.style.visibility = "hidden";
    try { window.top.location = window.self.location; } catch (e) { /* bloqueado */ }
    return;
  }
  if ("serviceWorker" in navigator) { try { navigator.serviceWorker.register("sw.js"); } catch (e) { /* ok */ } }
  if (window.CONTEUDO && typeof window.CONTEUDO === "object") return;

  var aqui = location.pathname.split("/").pop() || "index.html";
  document.documentElement.style.visibility = "hidden";
  location.replace("entrada.html?volta=" + encodeURIComponent(aqui + location.search + location.hash));
})();
