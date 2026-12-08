# Como editar o "Nosso universo"

Guia rápido, sem precisar saber programar.

---

## 1. Abrir o site no computador

1. Dê dois cliques em **`abrir-site.bat`**.
2. Uma janela preta abre e o navegador vai para **http://localhost:5500**.
3. Deixe a janela preta aberta enquanto usa o site. Para desligar, é só fechá-la.

> Por que não abrir o `index.html` direto? Abrindo o arquivo direto, o navegador bloqueia as fotos da galeria 3D. Com o `abrir-site.bat` tudo funciona.
>
> Se aparecer "Não encontrei Python nem Node": instale o Python em <https://www.python.org/downloads/> e **marque "Add Python to PATH"** na instalação. Outra opção é abrir a pasta no VS Code e usar a extensão **Live Server**.

---

## 2. Onde fica cada coisa

| O quê | Onde |
|---|---|
| Todos os textos, datas, memórias, músicas e segredos | `conteudo.js` (o único arquivo que você edita) |
| Fotos | pasta `fotos/` |
| Músicas (.mp3) | pasta `musicas/` |
| Capas das músicas (opcional) | pasta `capas/` |
| Editor visual | `editor.html` (não tem link no site: digite `http://localhost:5500/editor.html`) |

Tudo que está entre **[colchetes]** no `conteudo.js` é texto de exemplo: troque pelo seu.

---

## 3. Adicionar uma foto (memória)

1. Copie a foto para a pasta **`fotos/`** (até 2000 px no lado maior, menos de 500 KB — veja `fotos/LEIA-ME.txt`).
2. Abra o `conteudo.js` (Bloco de Notas ou VS Code) e, dentro de `memorias: [ ... ]`, copie um bloco inteiro e troque os textos:

```js
{
  id: "praia-2021",                 // único, sem espaços
  foto: "fotos/praia-2021.jpg",     // nome EXATO do arquivo
  titulo: "Aquela praia",
  data: "2021-01-09",               // ANO-MÊS-DIA
  local: "Ubatuba, SP",
  mensagem: "O que esse dia significa para mim.",
  segredo: "Uma mensagem escondida (opcional).",
  favorita: false,
  musica: "nossa-musica"            // opcional: o id de uma música
},
```

3. Salve e recarregue a página. A ordem dos blocos é a ordem na galeria.

Qualquer proporção de foto funciona (em pé, deitada, quadrada). Se o nome estiver errado, o site mostra uma imagem provisória e avisa no console qual arquivo não achou.

---

## 4. Adicionar uma música

1. Copie o `.mp3` para a pasta **`musicas/`** (e, se quiser, a capa quadrada para `capas/`).
2. No `conteudo.js`, dentro de `musicas: [ ... ]`, adicione:

```js
{
  id: "nossa-musica",
  titulo: "Nome da música",
  artista: "Artista",
  arquivo: "musicas/nossa-musica.mp3",
  capa: "capas/nossa-musica.jpg",   // opcional
  cor: "#7A3E48",                   // opcional: sem cor, sai da capa
  momento: "Por que essa música marcou a gente.",
  inicio: 0,                        // opcional: segundo em que começa
  ambiente: true                    // opcional: toca baixinho na galeria (só uma)
},
```

---

## 5. Segredos

No fim do `conteudo.js`, em `segredos`:

- **palavraMagica** — ela digita essa palavra em qualquer página (sem campo nenhum) e aparece uma chuva de corações com a mensagem.
- **cartaTrancada** — um cadeadinho ao lado do contador "juntos há". Pergunta + resposta (acentos e maiúsculas não importam) + a carta.
- **coracoesEscondidos** — 5 mensagens: 2 coraçõezinhos na página inicial (um no fim da carta, outro no rodapé) e 3 escondidos na galeria 3D.
- **versoDaFoto** — segurando 1,5 s numa das fotos do topo da página inicial (no celular, no título "NÓS DOIS"), aparece esta mensagem.
- **mensagemFinal** — aparece quando ela encontra todos. Cada linha surge de uma vez.
- Cada memória com **segredo** ganha um envelope fechado na página dela — também conta como segredo.

O contador de segredos (chave no topo) soma tudo sozinho. Para testar de novo do zero: menu **Segredos → "Recomeçar a caça aos segredos"**.

### A chave do convite (tela de entrada) — site trancado

Antes de abrir qualquer página, o site pede a chave. **A chave não fica em nenhum arquivo.** No site publicado, todo o conteúdo (textos, fotos, músicas e capas) está criptografado na pasta `cofre/`. Sem a chave certa, ninguém consegue ler nada, nem olhando o código no GitHub.

- Os arquivos originais (`conteudo.js`, `fotos/`, `musicas/`, `capas/`) ficam **só no seu computador** e não vão para o GitHub.
- **Sempre antes de publicar**, dê dois cliques em **`proteger-site.bat`** e digite a chave. Ele atualiza a pasta `cofre/`.
- **Trocar a chave:** rode o `proteger-site.bat` e digite a chave nova. Ele pede para confirmar, e todos os aparelhos passam a pedir a chave nova.
- **Limite de tentativas:** 5 erros seguidos bloqueiam por 15 minutos; cada erro depois disso dobra o tempo (até 24 h).
- Os textos `titulo` e `mensagem` de `entrada`, no `conteudo.js`, aparecem **antes** da chave: não escreva nada secreto neles.
- Depois que ela acerta, o aparelho lembra e não pede mais.
- **Não perca a chave:** sem ela não dá para abrir o cofre. Guarde também uma cópia dos arquivos originais.

---

## 6. Usar o editor (sem mexer em código)

1. Com o site aberto pelo `abrir-site.bat`, vá em **http://localhost:5500/editor.html**.
2. Use as abas **Casal, Memórias, Músicas, Segredos**. Nas memórias dá para arrastar para reordenar, duplicar e excluir.
3. Arraste uma foto para o quadro tracejado: o caminho é preenchido sozinho (`fotos/nome.jpg`). **Lembre de copiar a foto para a pasta `fotos/`** — ou use o botão abaixo.
4. **Ver na galeria** abre o site com o que você editou, sem salvar.
5. **Salvar**:
   - **Salvar (baixar conteudo.js)**: baixa um novo arquivo. Substitua o `conteudo.js` da pasta do site por ele.
   - **Salvar direto na pasta** (Chrome/Edge): escolha a pasta do site, dê permissão, e ele grava o `conteudo.js` e copia as fotos e músicas que você arrastou para as pastas certas.
6. **Verificar** aponta ids repetidos, datas inválidas e arquivos que não estão na pasta.

---

## 7. Publicar

O site é só um monte de arquivos (HTML, CSS, JS, fotos). Funciona em qualquer hospedagem estática.

### Hostinger
1. hPanel → **Gerenciador de Arquivos** → abra a pasta **`public_html`**.
2. Envie **todo o conteúdo** da pasta `site_amor` (o `index.html` precisa ficar direto dentro de `public_html`, não numa subpasta). Dá para compactar em .zip, enviar e usar "Extrair".
3. Não precisa enviar `abrir-site.bat`, `PROMPT-site-amor.md`, a pasta `.claude` nem este guia.

### Vercel
1. Entre em <https://vercel.com/new>, escolha **"Deploy" sem repositório** (ou instale o app e arraste a pasta).
2. Arraste a pasta `site_amor`. Em "Framework Preset", deixe **Other**. Pronto.

Depois de publicar, sempre que trocar o `conteudo.js` ou adicionar fotos: rode o **`proteger-site.bat`** e envie de novo (no GitHub: `git add .`, `git commit -m "..."`, `git push`). Na Hostinger/Vercel, envie tudo **menos** `conteudo.js`, `fotos/`, `musicas/` e `capas/` (os originais): o site lê a pasta `cofre/`.

O site tem `noindex`: não aparece no Google. Mas quem tiver o link consegue abrir.
