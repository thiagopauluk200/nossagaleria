/* =====================================================================
   proteger.mjs — tranca o site antes de publicar
   ---------------------------------------------------------------------
   Lê os arquivos ORIGINAIS (conteudo.js, fotos/, musicas/, capas/), que
   ficam só no seu computador, e grava a versão criptografada na pasta
   cofre/. Só a pasta cofre/ vai para o GitHub.

   Uso: dê dois cliques em proteger-site.bat (ou rode: node proteger.mjs)
   A chave é digitada na hora e NUNCA é gravada em arquivo nenhum.

   Criptografia: AES-256-GCM (um IV aleatório por arquivo, nome do
   arquivo autenticado). A chave vem de PBKDF2-SHA256 com sal aleatório
   de 16 bytes e 2.000.000 de repetições.
   ===================================================================== */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const COFRE = path.join(RAIZ, "cofre");
const ITER = 2_000_000;
const PASTAS = ["fotos", "musicas", "capas"];
const TIPOS = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif",
  ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".ogg": "audio/ogg", ".oga": "audio/ogg", ".wav": "audio/wav", ".opus": "audio/ogg"
};
const { subtle } = globalThis.crypto;
const enc = new TextEncoder();
const b64 = (u) => Buffer.from(u).toString("base64");
const deB64 = (s) => new Uint8Array(Buffer.from(s, "base64"));
const hex = (n) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString("hex");
const sair = (msg) => { console.error("\n  ✗ " + msg + "\n"); process.exit(1); };

/* ---------- pedir a chave sem mostrar na tela ---------- */
function perguntarOculto(texto) {
  return new Promise((ok) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(texto)) rl.output.write(s); else if (s !== "\r\n" && s !== "\n") rl.output.write("•".repeat(s.length)); };
    rl.question(texto, (r) => { rl.close(); process.stdout.write("\n"); ok(r); });
  });
}
const normalizar = (s) => String(s).normalize("NFKC").replace(/\s+/g, "");

async function derivar(senha, sal, iter) {
  const base = await subtle.importKey("raw", enc.encode(normalizar(senha)), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function cifrar(chave, dados, aad) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(aad) }, chave, dados));
  const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12);
  return out;
}
async function decifrar(chave, dados, aad) {
  const u = new Uint8Array(dados);
  return new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12), additionalData: enc.encode(aad) }, chave, u.subarray(12)));
}
async function sha256(dados) { return Buffer.from(await subtle.digest("SHA-256", dados)).toString("hex"); }

/* ---------- 1. ler o conteúdo original ---------- */
const arqConteudo = path.join(RAIZ, "conteudo.js");
if (!fs.existsSync(arqConteudo)) sair("Não achei o conteudo.js nesta pasta. Ele precisa estar aqui (só no seu computador).");
const fonte = fs.readFileSync(arqConteudo, "utf8");
const caixa = { window: {} };
try { vm.runInNewContext(fonte, caixa, { timeout: 2000 }); } catch (e) { sair("O conteudo.js tem um erro de digitação (aspas ou vírgula?):\n    " + e.message); }
const C = caixa.window.CONTEUDO;
if (!C || typeof C !== "object") sair("O conteudo.js não define window.CONTEUDO.");
if (C.entrada && "senha" in C.entrada && String(C.entrada.senha || "")) {
  console.warn("\n  ! O conteudo.js ainda tem um campo 'senha'. Ele não é mais usado: apague essa linha.");
}

/* ---------- 2. a chave ---------- */
const meta0 = fs.existsSync(path.join(COFRE, "cofre.json")) ? JSON.parse(fs.readFileSync(path.join(COFRE, "cofre.json"), "utf8")) : null;
let senha = process.env.NG_SENHA;
const interativo = !senha;
if (interativo) {
  console.log("\n  PROTEGER O SITE — a chave não aparece enquanto você digita.\n");
  senha = await perguntarOculto("  Chave do convite: ");
}
if (!normalizar(senha)) sair("A chave não pode ficar vazia.");
if (normalizar(senha).length < 6) sair("Use uma chave de pelo menos 6 caracteres.");

let sal, chave, indiceAntigo = null;
if (meta0) {
  sal = deB64(meta0.kdf.sal);
  chave = await derivar(senha, sal, meta0.kdf.iter);
  try {
    const bin = fs.readFileSync(path.join(COFRE, "indice.bin"));
    indiceAntigo = JSON.parse(new TextDecoder().decode(await decifrar(chave, bin, "indice")));
  } catch {
    indiceAntigo = null;
  }
  if (!indiceAntigo) {
    // chave diferente da atual: é uma troca de chave
    if (process.env.NG_TROCAR !== "1") {
      if (!interativo) sair("A chave é diferente da que trancou o site. Para TROCAR a chave, rode com NG_TROCAR=1.");
      const r = await perguntarOculto("  Essa chave é DIFERENTE da atual. Para trocar, digite a nova chave de novo: ");
      if (normalizar(r) !== normalizar(senha)) sair("As duas chaves não são iguais. Nada foi alterado.");
    }
    console.log("  → Trocando a chave: todos os aparelhos vão pedir a chave nova.");
    sal = null;
  }
} else if (interativo) {
  const r = await perguntarOculto("  Digite a chave de novo para confirmar: ");
  if (normalizar(r) !== normalizar(senha)) sair("As duas chaves não são iguais. Nada foi alterado.");
}
const iter = meta0 && sal ? meta0.kdf.iter : ITER;
if (!sal) {
  sal = crypto.getRandomValues(new Uint8Array(16));
  chave = await derivar(senha, sal, iter);
}
senha = null;

/* ---------- 3. cifrar fotos, músicas e capas ---------- */
fs.mkdirSync(COFRE, { recursive: true });
const antigos = new Map(); // sha → id (reaproveita o que não mudou)
if (indiceAntigo) for (const it of Object.values(indiceAntigo.arquivos || {})) if (it.sha) antigos.set(it.sha, it.id);

const arquivos = {};
let novos = 0, mantidos = 0;
for (const pasta of PASTAS) {
  const dir = path.join(RAIZ, pasta);
  if (!fs.existsSync(dir)) continue;
  for (const nome of fs.readdirSync(dir)) {
    const ext = path.extname(nome).toLowerCase();
    if (!TIPOS[ext]) continue;
    const dados = fs.readFileSync(path.join(dir, nome));
    if (dados.length > 90 * 1024 * 1024) sair(`${pasta}/${nome} tem mais de 90 MB. O GitHub não aceita: diminua o arquivo.`);
    const sha = await sha256(dados);
    let id = antigos.get(sha);
    if (id && fs.existsSync(path.join(COFRE, id + ".bin"))) mantidos++;
    else {
      id = hex(16);
      fs.writeFileSync(path.join(COFRE, id + ".bin"), await cifrar(chave, dados, id));
      novos++;
    }
    arquivos[`${pasta}/${nome}`] = { id, tipo: TIPOS[ext], sha };
  }
}

/* avisos: arquivos citados no conteudo.js que não estão nas pastas */
const citados = [...(C.memorias || []).map((m) => m.foto), ...(C.musicas || []).flatMap((m) => [m.arquivo, m.capa])].filter(Boolean);
const faltando = citados.filter((p) => !arquivos[p]);

/* ---------- 4. índice + metadados públicos ---------- */
const indice = { conteudo: fonte, arquivos, criado: new Date().toISOString() };
fs.writeFileSync(path.join(COFRE, "indice.bin"), await cifrar(chave, enc.encode(JSON.stringify(indice)), "indice"));
fs.writeFileSync(path.join(COFRE, "cofre.json"), JSON.stringify({
  v: 1,
  kdf: { alg: "PBKDF2-SHA256", iter, sal: b64(sal) },
  cifra: "AES-256-GCM",
  versao: hex(8)
}, null, 2) + "\n");

/* apaga do cofre o que não é mais usado */
const usados = new Set(Object.values(arquivos).map((a) => a.id + ".bin"));
let apagados = 0;
for (const f of fs.readdirSync(COFRE)) {
  if (/^[0-9a-f]{32}\.bin$/.test(f) && !usados.has(f)) { fs.unlinkSync(path.join(COFRE, f)); apagados++; }
}

/* textos do convite (públicos: aparecem antes da chave) */
const E = C.entrada || {};
fs.writeFileSync(path.join(RAIZ, "convite.js"),
  "/* Gerado pelo proteger-site.bat. Textos da tela de entrada (públicos: aparecem antes da chave). */\n" +
  "window.CONVITE = " + JSON.stringify({ titulo: String(E.titulo || ""), mensagem: String(E.mensagem || "") }) + ";\n");

console.log(`\n  ✓ Site trancado na pasta cofre/`);
console.log(`    ${Object.keys(arquivos).length} arquivos (${novos} novos, ${mantidos} sem mudança, ${apagados} removidos)`);
if (faltando.length) {
  console.log(`\n  ! O conteudo.js cita arquivos que não estão nas pastas (vão aparecer como imagem provisória):`);
  faltando.forEach((p) => console.log("    - " + p));
}
console.log(`\n  Agora é só publicar:  git add .   git commit -m "Atualizei o site"   git push\n`);
