/* =====================================================================
   sw.js — o "cofre" do site (service worker)
   ---------------------------------------------------------------------
   No site publicado, o conteudo.js e as fotos/músicas/capas NÃO existem
   em texto aberto: estão criptografados (AES-256-GCM) na pasta cofre/.
   Depois que a chave certa é digitada na entrada, a chave de decifrar
   (não exportável) fica guardada neste aparelho, e este arquivo decifra
   cada pedido de conteudo.js, fotos/…, musicas/… e capas/… na hora.
   A senha em si nunca é guardada em lugar nenhum.

   No computador (pasta com os arquivos originais), o arquivo original
   é sempre usado primeiro, então editar e recarregar continua igual.
   ===================================================================== */
"use strict";

const BASE = new URL("./", self.location).pathname;      // ex.: /nossagaleria/
const PASTAS = /^(fotos|musicas|capas)\//;
const DB = "nossagaleria-cofre", LOJA = "k";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/* ---------- chave guardada no aparelho (IndexedDB) ---------- */
function abrirDB() {
  return new Promise((ok, erro) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
}
async function lerChave() {
  const db = await abrirDB();
  return new Promise((ok) => {
    const t = db.transaction(LOJA, "readonly").objectStore(LOJA).get("chave");
    t.onsuccess = () => ok(t.result || null);
    t.onerror = () => ok(null);
  });
}

/* ---------- decifrar ---------- */
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const txt = new TextEncoder();
async function decifrar(chave, dados, aad) {
  const u = new Uint8Array(dados);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12), additionalData: txt.encode(aad) }, chave, u.subarray(12));
}

let estado = null;            // { versao, sal, chave, indice }
let carregando = null;
async function carregarEstado(forcar) {
  if (carregando) return carregando;
  carregando = (async () => {
    try {
      const reg = await lerChave();
      if (!reg || !reg.chave) return (estado = null);
      const meta = await (await fetch(BASE + "cofre/cofre.json", { cache: "no-cache" })).json();
      if (meta.kdf.sal !== reg.sal) return (estado = null);         // a senha mudou: pede de novo
      if (!forcar && estado && estado.versao === meta.versao && estado.chave === reg.chave) return estado;
      const bin = await (await fetch(BASE + "cofre/indice.bin", { cache: "no-cache" })).arrayBuffer();
      const indice = JSON.parse(new TextDecoder().decode(await decifrar(reg.chave, bin, "indice")));
      return (estado = { versao: meta.versao, sal: reg.sal, chave: reg.chave, indice });
    } catch (e) {
      return (estado = null);
    } finally {
      carregando = null;
    }
  })();
  return carregando;
}

/* ---------- respostas ---------- */
function respostaComFaixa(req, corpo, tipo) {
  const total = corpo.byteLength;
  const cab = { "Content-Type": tipo, "Accept-Ranges": "bytes", "Cache-Control": "no-store" };
  const faixa = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
  if (!faixa) return new Response(corpo, { status: 200, headers: { ...cab, "Content-Length": String(total) } });
  let ini, fim;
  if (faixa[1] === "") { ini = Math.max(0, total - Number(faixa[2])); fim = total - 1; }
  else { ini = Number(faixa[1]); fim = faixa[2] === "" ? total - 1 : Math.min(Number(faixa[2]), total - 1); }
  if (ini > fim || ini >= total) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  return new Response(corpo.slice(ini, fim + 1), {
    status: 206,
    headers: { ...cab, "Content-Range": `bytes ${ini}-${fim}/${total}`, "Content-Length": String(fim - ini + 1) }
  });
}

async function servir(req, rel) {
  // 1) arquivo original (só existe no computador de quem edita)
  try {
    const r = await fetch(req);
    if (r.ok) return r;
  } catch (e) { /* sem rede: tenta o cofre */ }

  // 2) versão trancada
  const st = await carregarEstado(rel === "conteudo.js");
  if (!st) return new Response("", { status: 404, headers: { "Content-Type": "text/plain" } });

  if (rel === "conteudo.js") {
    return new Response(st.indice.conteudo, {
      headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
  const item = Object.prototype.hasOwnProperty.call(st.indice.arquivos, rel) ? st.indice.arquivos[rel] : null;
  if (!item) return new Response("", { status: 404 });
  try {
    const bin = await (await fetch(BASE + "cofre/" + item.id + ".bin")).arrayBuffer();
    const corpo = await decifrar(st.chave, bin, item.id);
    return respostaComFaixa(req, corpo, item.tipo);
  } catch (e) {
    return new Response("", { status: 404 });
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" && req.method !== "HEAD") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  let rel;
  try { rel = decodeURIComponent(url.pathname.slice(BASE.length)); } catch (err) { return; }
  if (rel !== "conteudo.js" && !PASTAS.test(rel)) return;
  if (rel.includes("..") || rel.includes("\\")) return;
  e.respondWith(servir(req, rel));
});

/* a página avisa quando a chave muda (entrou / trancou) */
self.addEventListener("message", (e) => {
  if (e.data === "recarregar-chave") e.waitUntil(carregarEstado(true));
});
