/* =====================================================================
   editor.js — modo editor (sem mexer em código)
   Lê o conteudo.js atual, edita na tela e gera um novo conteudo.js.
   ===================================================================== */
import { carregarFoto, caminho, hash } from "./placeholder.js?v=2";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clonar = (o) => JSON.parse(JSON.stringify(o));
const slug = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

/* rascunho guardado nesta aba (não se perde ao recarregar) */
let dados;
try { dados = JSON.parse(sessionStorage.getItem("nu-rascunho") || "null"); } catch { dados = null; }
if (!dados) dados = clonar(window.CONTEUDO || {});
// rascunhos antigos não têm "entrada": usa a do conteudo.js atual (para não sumir com a tela da chave)
dados.entrada = dados.entrada || clonar((window.CONTEUDO || {}).entrada || { titulo: "", mensagem: "" });
delete dados.entrada.senha; // a chave não fica escrita: só a impressão digital (entrada.chave)
dados.casal = dados.casal || {};
dados.galeria = dados.galeria || {};
dados.memorias = dados.memorias || [];
dados.musicas = dados.musicas || [];
dados.segredos = dados.segredos || {};
dados.segredos.cartaTrancada = dados.segredos.cartaTrancada || {};
dados.segredos.coracoesEscondidos = dados.segredos.coracoesEscondidos || [];

const arquivos = new Map(); // caminho → File arrastado (para copiar com permissão de pasta)
let sujo = false;
function mudou() {
  sujo = true;
  try { sessionStorage.setItem("nu-rascunho", JSON.stringify(dados)); } catch { /* ok */ }
  $("[data-status]").textContent = "Alterações não salvas — clique em Salvar para gerar o conteudo.js.";
}
addEventListener("beforeunload", (e) => { if (sujo) { e.preventDefault(); e.returnValue = ""; } });

/* ---------------------------------------------------------------
   ABAS
   --------------------------------------------------------------- */
$$("[role=tab]").forEach((t) => t.addEventListener("click", () => {
  $$("[role=tab]").forEach((x) => x.setAttribute("aria-selected", String(x === t)));
  $$(".painel").forEach((p) => { p.hidden = p.id !== t.getAttribute("aria-controls"); });
}));

/* campo genérico ligado a um objeto */
function campo(obj, chave, rotulo, { tipo = "text", ajuda = "", cheio = false, area = false, ao } = {}) {
  const id = "c-" + Math.random().toString(36).slice(2, 8);
  const wrap = document.createElement("div");
  if (cheio) wrap.className = "cheio";
  const valor = obj[chave] ?? "";
  wrap.innerHTML = `<label class="rot" for="${id}">${rotulo}</label>` +
    (area ? `<textarea class="campo-ed" id="${id}">${esc(valor)}</textarea>` : `<input class="campo-ed" id="${id}" type="${tipo}" value="${esc(valor)}">`) +
    (ajuda ? `<p class="ajuda">${ajuda}</p>` : "");
  const inp = $("input,textarea", wrap);
  inp.addEventListener("input", () => {
    obj[chave] = tipo === "number" ? (inp.value === "" ? undefined : +inp.value) : inp.value;
    mudou();
    ao?.();
  });
  return wrap;
}
function caixa(obj, chave, rotulo, ao) {
  const l = document.createElement("label");
  l.className = "check";
  l.innerHTML = `<input type="checkbox" ${obj[chave] ? "checked" : ""}> ${rotulo}`;
  $("input", l).addEventListener("change", (e) => { obj[chave] = e.target.checked; mudou(); ao?.(); });
  return l;
}

/* ---------------------------------------------------------------
   CASAL
   --------------------------------------------------------------- */
function painelCasal() {
  const p = $("#p-casal");
  const g = document.createElement("div");
  g.className = "campos";
  const c = dados.casal;
  g.append(
    campo(c, "ela", "Nome dela", { ajuda: "Primeiro nome: aparece no logo." }),
    campo(c, "ele", "Seu nome", { ajuda: "Primeiro nome: aparece no logo e na assinatura." }),
    campo(c, "elaCompleto", "Nome completo dela (opcional)", { ajuda: "Aparece no rodapé." }),
    campo(c, "eleCompleto", "Seu nome completo (opcional)", { ajuda: "Aparece no rodapé." }),
    campo(c, "apelidoDela", "Apelido dela", { ajuda: "Aparece na abertura: “um universo feito para você, …”." }),
    campo(dados.galeria, "titulo", "Título da galeria", { ajuda: "O título gigante da galeria 3D." }),
    campo(c, "dataInicio", "Dia do pedido de namoro", { tipo: "date", ajuda: "Alimenta o contador “juntos há”." }),
    campo(c, "fraseAbertura", "Frase de abertura", { cheio: true }),
    campo(c, "cartaPrincipal", "A carta (fim da página inicial)", { cheio: true, area: true, ajuda: "Deixe uma linha em branco entre os parágrafos." })
  );
  $("textarea", g).style.minHeight = "280px";
  p.append(g);

  // tela de entrada (a chave do convite)
  const t = document.createElement("h2");
  t.textContent = "TELA DE ENTRADA";
  t.style.cssText = "font:600 26px var(--cond);letter-spacing:.04em;margin:40px 0 6px";
  const sub = document.createElement("p");
  sub.className = "ajuda";
  sub.style.marginBottom = "18px";
  sub.textContent = "Antes de abrir o site, ela digita a chave do convite. A chave nunca fica escrita no site: ele guarda só uma impressão digital dela. 5 tentativas erradas bloqueiam por 15 minutos.";
  const e = document.createElement("div");
  e.className = "campos";
  const en = dados.entrada;
  // nova chave: vira impressão digital aqui mesmo, no navegador
  const nc = document.createElement("div");
  nc.innerHTML = `<label class="rot" for="nova-chave">Nova chave do convite</label><input class="campo-ed" id="nova-chave" type="password" autocomplete="new-password" placeholder="${en.chave && en.chave.hash ? "deixe vazio para manter a atual" : "sem chave: o site abre direto"}"><p class="ajuda" data-nc-msg>Ao salvar, o site passa a pedir a chave nova em todos os aparelhos. Não perca a chave: ela não fica escrita em lugar nenhum.</p>`;
  const ncIn = $("input", nc), ncMsg = $("[data-nc-msg]", nc);
  let ncT = null;
  ncIn.addEventListener("input", () => {
    clearTimeout(ncT);
    const v = ncIn.value.normalize("NFKC").replace(/\s+/g, "");
    if (!v) return;
    if (v.length < 4) { ncMsg.textContent = "Use pelo menos 4 caracteres."; return; }
    ncMsg.textContent = "Gerando…";
    ncT = setTimeout(async () => {
      const sal = crypto.getRandomValues(new Uint8Array(16)), iter = 300000;
      const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(v), "PBKDF2", false, ["deriveBits"]);
      const h = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iter }, k, 256));
      const b = (u) => btoa(String.fromCharCode(...u));
      en.chave = { sal: b(sal), iter, hash: b(h) };
      mudou();
      ncMsg.textContent = "Chave nova pronta. Clique em Salvar para valer.";
    }, 500);
  });
  e.append(
    nc,
    campo(en, "titulo", "Frase de cima", { ajuda: "Ex.: “Um convite para você”." }),
    campo(en, "mensagem", "Mensagem", { cheio: true, area: true })
  );
  $("textarea", e).style.minHeight = "100px";
  p.append(t, sub, e);
}

/* ---------------------------------------------------------------
   LISTAS REORDENÁVEIS (memórias e músicas)
   --------------------------------------------------------------- */
function listaEditavel({ painel, itens, titulo, novo, miniatura, linha2, formulario }) {
  let sel = 0;
  painel.innerHTML = `<div class="duas"><div><div class="lista-topo"><p class="kicker">${titulo}</p><button type="button" class="btn pequeno" data-novo>+ Adicionar</button></div><div class="itens" role="list"></div></div><div data-form></div></div>`;
  const cont = $(".itens", painel), formEl = $("[data-form]", painel);
  const render = () => {
    cont.innerHTML = "";
    itens().forEach((it, i) => {
      const li = document.createElement("div");
      li.className = "item" + (i === sel ? " sel" : "");
      li.setAttribute("role", "listitem");
      li.draggable = true;
      li.innerHTML = `<span class="pega" aria-hidden="true" title="Arraste para reordenar">⋮⋮</span><img class="mini" alt=""><div style="min-width:0"><h3>${esc(it.titulo || "(sem título)")}</h3><p>${esc(linha2(it))}</p></div>
        <div class="ord"><button type="button" data-sobe aria-label="Subir">▲</button><button type="button" data-desce aria-label="Descer">▼</button></div>`;
      miniatura(it).then((u) => { $(".mini", li).src = u; });
      li.addEventListener("click", (e) => {
        if (e.target.closest("[data-sobe]")) return mover(i, i - 1);
        if (e.target.closest("[data-desce]")) return mover(i, i + 1);
        sel = i; render();
      });
      li.addEventListener("dragstart", (e) => { li.classList.add("arrastando"); e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.effectAllowed = "move"; });
      li.addEventListener("dragend", () => li.classList.remove("arrastando"));
      li.addEventListener("dragover", (e) => { e.preventDefault(); li.classList.add("alvo"); });
      li.addEventListener("dragleave", () => li.classList.remove("alvo"));
      li.addEventListener("drop", (e) => { e.preventDefault(); li.classList.remove("alvo"); mover(+e.dataTransfer.getData("text/plain"), i); });
      cont.append(li);
    });
    formEl.innerHTML = "";
    const it = itens()[sel];
    if (it) formEl.append(formulario(it, { render, duplicar: () => duplicar(sel), excluir: () => excluir(sel) }));
    else formEl.innerHTML = `<p class="ajuda">Nada aqui ainda. Clique em “+ Adicionar”.</p>`;
  };
  const mover = (de, para) => {
    const l = itens();
    if (para < 0 || para >= l.length || de === para) return;
    const [x] = l.splice(de, 1);
    l.splice(para, 0, x);
    sel = para; mudou(); render();
  };
  const duplicar = (i) => {
    const l = itens(), c = clonar(l[i]);
    c.id = idUnico(c.id + "-copia", l);
    c.titulo = (c.titulo || "") + " (cópia)";
    l.splice(i + 1, 0, c); sel = i + 1; mudou(); render();
  };
  const excluir = (i) => {
    const l = itens();
    if (!confirm(`Excluir “${l[i].titulo || "este item"}”?`)) return;
    l.splice(i, 1); sel = Math.max(0, i - 1); mudou(); render();
  };
  $("[data-novo]", painel).addEventListener("click", () => { const l = itens(); l.push(novo(l)); sel = l.length - 1; mudou(); render(); });
  render();
  return { render };
}
function idUnico(base, lista) {
  let id = slug(base), n = 2;
  const usados = new Set(lista.map((x) => x.id));
  while (usados.has(id)) id = slug(base) + "-" + n++;
  return id;
}

/* zona de arrastar arquivo */
function zonaArquivo(obj, chave, pasta, rotulo, aceita, ao) {
  const z = document.createElement("div");
  z.className = "cheio";
  z.innerHTML = `<label class="rot">${rotulo}</label>
    <div class="soltar"><img alt="" data-prev><div>
      <p class="ajuda" style="margin:0 0 8px">Arraste o arquivo para cá, ou <label style="text-decoration:underline;cursor:pointer">escolha<input type="file" accept="${aceita}" hidden></label>. Ou digite o caminho:</p>
      <input class="campo-ed" value="${esc(obj[chave] || "")}" placeholder="${pasta}/nome-do-arquivo">
      <div class="copiar" hidden></div></div></div>`;
  const inp = $("input.campo-ed", z), prev = $("[data-prev]", z), aviso = $(".copiar", z), zona = $(".soltar", z);
  if (pasta !== "fotos" && pasta !== "capas") { prev.remove(); zona.classList.add("sem-img"); }
  const usar = (file) => {
    if (!file) return;
    const p = `${pasta}/${file.name}`;
    obj[chave] = p; inp.value = p;
    arquivos.set(p, file);
    if (prev.isConnected) prev.src = URL.createObjectURL(file);
    aviso.hidden = false;
    aviso.innerHTML = `Lembre de <b>copiar “${esc(file.name)}” para a pasta ${pasta}/</b> do site (ou use “Salvar direto na pasta”, que copia sozinho).`;
    mudou(); ao?.();
  };
  inp.addEventListener("input", () => { obj[chave] = inp.value.trim(); mudou(); ao?.(); });
  $("input[type=file]", z).addEventListener("change", (e) => usar(e.target.files[0]));
  zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("sobre"); });
  zona.addEventListener("dragleave", () => zona.classList.remove("sobre"));
  zona.addEventListener("drop", (e) => { e.preventDefault(); zona.classList.remove("sobre"); usar(e.dataTransfer.files[0]); });
  return { el: z, prev };
}
const urlDe = async (p, titulo, chave) => (arquivos.has(p) ? URL.createObjectURL(arquivos.get(p)) : (await carregarFoto(p, titulo, chave)).url);

/* ---------------------------------------------------------------
   MEMÓRIAS
   --------------------------------------------------------------- */
function painelMemorias() {
  listaEditavel({
    painel: $("#p-memorias"),
    titulo: "MEMÓRIAS — A ORDEM AQUI É A ORDEM NA GALERIA",
    itens: () => dados.memorias,
    novo: (l) => ({ id: idUnico("nova-memoria", l), foto: "", titulo: "Nova memória", data: new Date().toISOString().slice(0, 10), local: "", mensagem: "", segredo: "", favorita: false }),
    miniatura: (m) => urlDe(m.foto, m.titulo, m.id),
    linha2: (m) => [m.data, m.local].filter(Boolean).join(" · "),
    formulario: (m, { render, duplicar, excluir }) => {
      const f = document.createElement("div");
      f.className = "form-ed";
      const g = document.createElement("div");
      g.className = "campos";
      const z = zonaArquivo(m, "foto", "fotos", "Foto", "image/*", () => render());
      urlDe(m.foto, m.titulo, m.id).then((u) => { if (z.prev.isConnected) z.prev.src = u; });
      const sel = document.createElement("div");
      sel.innerHTML = `<label class="rot" for="sel-mus">Música ligada (opcional)</label><select class="campo-ed" id="sel-mus"><option value="">— nenhuma —</option>${dados.musicas.map((x) => `<option value="${esc(x.id)}" ${x.id === m.musica ? "selected" : ""}>${esc(x.titulo)}</option>`).join("")}</select>`;
      $("select", sel).addEventListener("change", (e) => { m.musica = e.target.value || undefined; mudou(); });
      g.append(
        z.el,
        campo(m, "titulo", "Título", { ao: () => { $$(".item.sel h3")[0] && ($$(".item.sel h3")[0].textContent = m.titulo); } }),
        campo(m, "data", "Data", { tipo: "date" }),
        campo(m, "local", "Local"),
        campo(m, "id", "Identificador (sem espaços)", { ajuda: "Usado no link da memória. Precisa ser único." }),
        campo(m, "mensagem", "Mensagem — o que esse momento significa", { cheio: true, area: true }),
        campo(m, "segredo", "Segredo (opcional) — vira um envelope fechado", { cheio: true, area: true }),
        caixa(m, "favorita", "Começa na caixinha de favoritas"),
        sel
      );
      $$("textarea", g)[1].style.minHeight = "90px";
      f.append(g);
      const a = document.createElement("div");
      a.className = "acoes-form";
      a.innerHTML = `<button type="button" class="btn pequeno" data-dup>Duplicar</button><button type="button" class="btn pequeno leve" data-exc>Excluir</button><a class="btn pequeno leve" target="_blank" data-ver>Ver esta memória</a>`;
      $("[data-dup]", a).onclick = duplicar;
      $("[data-exc]", a).onclick = excluir;
      $("[data-ver]", a).onclick = (e) => { e.preventDefault(); previa("galeria.html?previa=1#m=" + encodeURIComponent(m.id)); };
      f.append(a);
      return f;
    }
  });
}

/* ---------------------------------------------------------------
   MÚSICAS (com prévia do card)
   --------------------------------------------------------------- */
async function previaCard(alvo, mus) {
  const cor = /^#[0-9a-f]{6}$/i.test(mus.cor || "") ? mus.cor : "#C9A0A0";
  alvo.innerHTML = `<p class="rot" style="font:400 11px var(--mono);letter-spacing:.12em;margin-bottom:8px">PRÉVIA DO CARD</p>
    <div class="card sp" style="--cor:${cor}"><div class="card-in"><div class="frente">
      <div class="c-topo"><div class="c-capa"><img alt=""></div></div>
      <div class="c-texto"><div style="min-width:0"><h2 class="c-titulo">${esc(mus.titulo)}</h2><p class="c-artista">${esc(mus.artista)}</p></div></div>
      <div class="c-prog"><div class="barra" style="--p:.35"><i></i><b></b></div><div class="tempos"><span>1:12</span><span>3:28</span></div></div>
      <div class="c-ctrl"><span class="c-play"><svg viewBox="0 0 24 24"><path d="M8 5 L19 12 L8 19 Z"/></svg></span></div></div></div></div>`;
  $("img", alvo).src = await urlDe(mus.capa, mus.titulo, "capa-" + mus.id);
}
function painelMusicas() {
  listaEditavel({
    painel: $("#p-musicas"),
    titulo: "MÚSICAS",
    itens: () => dados.musicas,
    novo: (l) => ({ id: idUnico("nova-musica", l), titulo: "Nova música", artista: "", arquivo: "", momento: "" }),
    miniatura: (m) => urlDe(m.capa, m.titulo, "capa-" + m.id),
    linha2: (m) => m.artista || "",
    formulario: (m, { render, duplicar, excluir }) => {
      const f = document.createElement("div");
      f.className = "duas";
      f.style.gridTemplateColumns = "1fr minmax(240px, 300px)";
      const form = document.createElement("div");
      form.className = "form-ed";
      const prev = document.createElement("div");
      prev.className = "previa-mus";
      const atualizar = () => previaCard(prev, m);
      const g = document.createElement("div");
      g.className = "campos";
      g.append(
        campo(m, "titulo", "Título", { ao: atualizar }),
        campo(m, "artista", "Artista", { ao: atualizar }),
        campo(m, "album", "Álbum (opcional)"),
        campo(m, "id", "Identificador (sem espaços)", { ao: atualizar }),
        zonaArquivo(m, "arquivo", "musicas", "Arquivo de áudio (.mp3)", "audio/*").el,
        zonaArquivo(m, "capa", "capas", "Capa (opcional, quadrada)", "image/*", () => { atualizar(); render(); }).el,
        campo(m, "cor", "Cor do card (opcional, ex.: #7A3E48)", { ao: atualizar, ajuda: "Vazio = o site tira a cor da capa." }),
        campo(m, "inicio", "Começar no segundo (opcional)", { tipo: "number" }),
        campo(m, "momento", "Por que essa música marcou vocês (verso do card)", { cheio: true, area: true }),
        caixa(m, "ambiente", "Tocar baixinho na galeria quando ela ligar o “♪ som”", () => {
          if (m.ambiente) dados.musicas.forEach((x) => { if (x !== m) x.ambiente = false; });
        })
      );
      $$(".soltar", g).forEach((s, i) => { if (i === 1) urlDe(m.capa, m.titulo, "capa-" + m.id).then((u) => { const im = $("img", s); if (im) im.src = u; }); });
      form.append(g);
      const a = document.createElement("div");
      a.className = "acoes-form";
      a.innerHTML = `<button type="button" class="btn pequeno" data-dup>Duplicar</button><button type="button" class="btn pequeno leve" data-exc>Excluir</button>`;
      $("[data-dup]", a).onclick = duplicar;
      $("[data-exc]", a).onclick = excluir;
      form.append(a);
      f.append(form, prev);
      atualizar();
      return f;
    }
  });
}

/* ---------------------------------------------------------------
   SEGREDOS
   --------------------------------------------------------------- */
function painelSegredos() {
  const p = $("#p-segredos");
  const s = dados.segredos, t = s.cartaTrancada;
  const g = document.createElement("div");
  g.className = "campos";
  while (s.coracoesEscondidos.length < 5) s.coracoesEscondidos.push("");
  const nomes = ["Coração da carta (início)", "Coração do rodapé (início)", "Coração junto à coluna (galeria)", "Coração no rodapé da parede (galeria)", "Coração no teto (galeria)"];
  g.append(
    campo(s, "palavraMagica", "Palavra mágica", { ajuda: "Ela digita em qualquer página, sem campo nenhum." }),
    campo(s, "mensagemPalavraMagica", "Mensagem da palavra mágica"),
    campo(t, "pergunta", "Carta trancada — pergunta", { cheio: true }),
    campo(t, "resposta", "Resposta certa", { ajuda: "Acentos e maiúsculas não importam." }),
    campo(t, "mensagem", "A carta que abre", { cheio: true, area: true }),
    campo(s, "versoDaFoto", "Verso das fotos do início (segurar 1,5 s)", { cheio: true }),
    ...nomes.map((n, i) => campo(s.coracoesEscondidos, i, n)),
    campo(s, "mensagemFinal", "Mensagem final (quando ela achar tudo)", { cheio: true, area: true, ajuda: "Cada linha aparece de uma vez." })
  );
  p.append(g);
}

/* ---------------------------------------------------------------
   VALIDAÇÃO
   --------------------------------------------------------------- */
const dataOk = (s) => !s || (/^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s)));
async function existe(p) {
  if (!p) return true;
  if (arquivos.has(p)) return true;
  if (location.protocol === "file:") return null;
  try { const r = await fetch(caminho(p), { method: "HEAD", cache: "no-store" }); return r.ok; } catch { return null; }
}
async function validar(mostrarOk = true) {
  const av = [];
  const ids = (l, nome) => {
    const vistos = new Set();
    l.forEach((x) => {
      if (!x.id || /\s/.test(x.id)) av.push(`${nome} “${x.titulo}”: o identificador não pode ficar vazio nem ter espaços.`);
      if (vistos.has(x.id)) av.push(`${nome}: o identificador “${x.id}” aparece duas vezes.`);
      vistos.add(x.id);
    });
  };
  ids(dados.memorias, "Memória");
  ids(dados.musicas, "Música");
  if (!dataOk(dados.casal.dataInicio)) av.push("A data em que vocês começaram está inválida.");
  dados.memorias.forEach((m) => { if (!dataOk(m.data)) av.push(`Memória “${m.titulo}”: data inválida.`); });
  if (!dados.memorias.length) av.push("Não há nenhuma memória — a galeria precisa de pelo menos uma.");
  const checar = [...dados.memorias.map((m) => [m.foto, `foto de “${m.titulo}”`]), ...dados.musicas.flatMap((m) => [[m.arquivo, `áudio de “${m.titulo}”`], [m.capa, `capa de “${m.titulo}”`]])];
  const res = await Promise.all(checar.map(([p]) => existe(p)));
  res.forEach((ok, i) => { if (ok === false) av.push(`Não achei ${checar[i][0]} (${checar[i][1]}) — confira se o arquivo está na pasta certa.`); });
  const ul = $("[data-avisos]");
  ul.innerHTML = av.length ? av.map((a) => `<li>${esc(a)}</li>`).join("") : (mostrarOk ? '<li class="ok">Tudo certo! Nenhum problema encontrado.</li>' : "");
  return av;
}
$("[data-validar]").addEventListener("click", () => validar(true));

/* ---------------------------------------------------------------
   GERAR conteudo.js (formatado e comentado)
   --------------------------------------------------------------- */
const J = (v) => JSON.stringify(v ?? "");
function linhaOpc(chave, v, recuo, com = "") {
  if (v === undefined || v === null || v === "") return "";
  return `${recuo}${chave}: ${typeof v === "string" ? J(v) : JSON.stringify(v)},${com ? " // " + com : ""}\n`;
}
function gerarJS(d) {
  const c = d.casal, s = d.segredos, t = s.cartaTrancada || {};
  const mem = d.memorias.map((m) => `    {
      id: ${J(m.id)},
      foto: ${J(m.foto)},
      titulo: ${J(m.titulo)},
      data: ${J(m.data)},
      local: ${J(m.local)},
      mensagem: ${J(m.mensagem)},
${linhaOpc("segredo", m.segredo, "      ")}${linhaOpc("musica", m.musica, "      ")}      favorita: ${!!m.favorita}
    }`).join(",\n");
  const mus = d.musicas.map((m) => `    {
      id: ${J(m.id)},
      titulo: ${J(m.titulo)},
      artista: ${J(m.artista)},
${linhaOpc("album", m.album, "      ")}      arquivo: ${J(m.arquivo)},
${linhaOpc("capa", m.capa, "      ")}${linhaOpc("cor", m.cor, "      ")}${linhaOpc("inicio", m.inicio, "      ")}${m.ambiente ? "      ambiente: true,\n" : ""}      momento: ${J(m.momento)}
    }`).join(",\n");
  return `/* =====================================================================
   CONTEÚDO DO SITE — "Nosso Universo"
   Gerado pelo editor em ${new Date().toLocaleString("pt-BR")}.
   Você pode continuar editando por aqui ou abrir editor.html de novo.
   Datas no formato ANO-MÊS-DIA. Depois de trocar o arquivo, recarregue a página.
   ===================================================================== */

window.CONTEUDO = {

  /* ENTRADA — a chave do convite. "chave" é só a impressão digital dela;
     para trocar, use o editor.html. Sem "chave", o site abre direto. */
  entrada: {
${(d.entrada || {}).chave && d.entrada.chave.hash ? `    chave: ${JSON.stringify(d.entrada.chave).replace(/"(sal|iter|hash)":/g, "$1: ").replace(/,/g, ", ").replace(/^\{/, "{ ").replace(/\}$/, " }")},   // impressão digital da chave (a chave não fica escrita)
` : ""}    titulo: ${J((d.entrada || {}).titulo)},
    mensagem: ${J((d.entrada || {}).mensagem)}
  },

  /* O CASAL */
  casal: {
    ele: ${J(c.ele)},
    ela: ${J(c.ela)},
${linhaOpc("eleCompleto", c.eleCompleto, "    ")}${linhaOpc("elaCompleto", c.elaCompleto, "    ")}    apelidoDela: ${J(c.apelidoDela)},
    dataInicio: ${J(c.dataInicio)},             // dia do pedido de namoro — alimenta o contador "juntos há"
    fraseAbertura: ${J(c.fraseAbertura)},
    cartaPrincipal: ${J(c.cartaPrincipal)}
  },

  /* GALERIA */
  galeria: {
    titulo: ${J(d.galeria.titulo || "NOSSAS MEMÓRIAS")}
  },

  /* MEMÓRIAS — a ordem aqui é a ordem na galeria.
     foto: arquivo dentro da pasta "fotos". segredo e musica são opcionais. */
  memorias: [
${mem}
  ],

  /* MÚSICAS — arquivo dentro da pasta "musicas", capa na pasta "capas". */
  musicas: [
${mus}
  ],

  /* SEGREDOS */
  segredos: {
    palavraMagica: ${J(s.palavraMagica)},
    mensagemPalavraMagica: ${J(s.mensagemPalavraMagica)},
    cartaTrancada: {
      pergunta: ${J(t.pergunta)},
      resposta: ${J(t.resposta)},
      mensagem: ${J(t.mensagem)}
    },
    // os 2 primeiros ficam na página inicial; os outros 3 na galeria 3D
    coracoesEscondidos: [
${(s.coracoesEscondidos || []).map((x) => "      " + J(x)).join(",\n")}
    ],
    versoDaFoto: ${J(s.versoDaFoto)},
    mensagemFinal: ${J(s.mensagemFinal)}
  }
};
`;
}

function limparVazios(d) {
  d.memorias.forEach((m) => { if (!m.musica) delete m.musica; });
  return d;
}

$("[data-baixar]").addEventListener("click", async () => {
  const av = await validar(false);
  if (av.some((a) => /identificador|inválida|nenhuma memória/.test(a)) && !confirm("Há avisos importantes (veja abaixo). Salvar mesmo assim?")) return;
  const txt = gerarJS(limparVazios(dados));
  // garante que o arquivo gerado é JavaScript válido
  try { new Function(txt); } catch (e) { alert("Algo deu errado ao gerar o arquivo: " + e.message); return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([txt], { type: "text/javascript;charset=utf-8" }));
  a.download = "conteudo.js";
  a.click();
  sujo = false;
  $("[data-status]").textContent = "conteudo.js baixado! Substitua o arquivo da pasta do site por ele" + (arquivos.size ? " e copie as fotos/músicas arrastadas para as pastas." : ".");
});

/* File System Access API (Chrome/Edge): salva direto e copia os arquivos */
if ("showDirectoryPicker" in window) {
  const b = $("[data-pasta]");
  b.hidden = false;
  b.addEventListener("click", async () => {
    try {
      const pasta = await window.showDirectoryPicker({ id: "site-amor", mode: "readwrite" });
      try { await pasta.getFileHandle("conteudo.js"); } catch {
        if (!confirm("Essa pasta não tem um conteudo.js. Tem certeza de que é a pasta do site?")) return;
      }
      const txt = gerarJS(limparVazios(dados));
      new Function(txt);
      const fh = await pasta.getFileHandle("conteudo.js", { create: true });
      const w = await fh.createWritable(); await w.write(txt); await w.close();
      let copiados = 0;
      for (const [p, file] of arquivos) {
        const [sub, nome] = p.split("/");
        const dir = await pasta.getDirectoryHandle(sub, { create: true });
        const h = await dir.getFileHandle(nome, { create: true });
        const ww = await h.createWritable(); await ww.write(file); await ww.close();
        copiados++;
      }
      sujo = false;
      $("[data-status]").textContent = `Salvo na pasta! ${copiados ? copiados + " arquivo(s) copiado(s). " : ""}Recarregue o site para ver.`;
    } catch (e) {
      if (e.name !== "AbortError") alert("Não consegui salvar na pasta: " + e.message);
    }
  });
}

/* prévia: abre o site com o conteúdo em edição, sem salvar */
function previa(url) {
  try { sessionStorage.setItem("nu-previa", JSON.stringify(dados)); } catch { /* ok */ }
  const w = window.open(url, "_blank");
  // sessionStorage é copiado para a nova aba aberta daqui
  if (!w) location.href = url;
}
$("[data-previa]").addEventListener("click", () => previa("galeria.html?previa=1"));

// usado para conferir o arquivo gerado sem baixar
window.__gerarConteudo = () => gerarJS(limparVazios(clonar(dados)));

painelCasal();
painelMemorias();
painelMusicas();
painelSegredos();
if (sessionStorage.getItem("nu-rascunho")) $("[data-status]").textContent = "Rascunho recuperado desta aba (ainda não salvo).";
