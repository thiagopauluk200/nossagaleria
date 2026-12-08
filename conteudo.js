/* =====================================================================
   CONTEÚDO DO SITE — "Nosso Universo"
   ---------------------------------------------------------------------
   Este é o ÚNICO arquivo que você precisa editar no dia a dia.
   Tudo que aparece no site (nomes, datas, fotos, músicas, segredos)
   vem daqui.

   Regras rápidas:
   • Textos ficam entre aspas: "assim".
   • Cada item termina com vírgula, menos o último de uma lista (o site
     aceita a vírgula sobrando também, então não se preocupe muito).
   • Datas no formato ANO-MÊS-DIA: "2023-08-06".
   • Tudo que está entre [colchetes] é exemplo: troque pelo seu texto.
   • Depois de salvar, é só recarregar a página no navegador.

   Prefere não mexer em código? Abra editor.html no navegador.
   ===================================================================== */

window.CONTEUDO = {

  /* ---------------------------------------------------------------
     ENTRADA — a tela que pede a chave antes de abrir o site
     • A chave NÃO fica escrita aqui: "chave" guarda só uma impressão
       digital dela (não dá para descobrir a chave a partir disso).
     • Para trocar a chave, use o editor.html (aba Casal > Tela de
       entrada). Ele gera a impressão digital nova sozinho.
     • 5 tentativas erradas bloqueiam por 15 min (dobrando a cada erro).
     --------------------------------------------------------------- */
  entrada: {
    chave: { sal: "TzWAkMKApcRJEoW+zCQr8A==", iter: 300000, hash: "Lk4NB3NqYfxLkvpMTGy7P8dSuxzuG4k6xkgM5KzsRdE=" },
    titulo: "Um convite para você",
    mensagem: "Para aproveitar todas as surpresas que eu preparei para você, digite a chave que está no seu convite."
  },

  /* ---------------------------------------------------------------
     O CASAL
     --------------------------------------------------------------- */
  casal: {
    ele: "Thiago",                     // seu primeiro nome (aparece na assinatura e no logo)
    ela: "Sophia",                     // o primeiro nome dela (aparece no logo)
    eleCompleto: "Thiago Pauluk",      // nome completo (aparece no rodapé)
    elaCompleto: "Sophia Gonzalez",    // nome completo dela (aparece no rodapé)
    apelidoDela: "meu amor",           // usado em saudações e segredos
    dataInicio: "2023-08-06",          // dia do pedido de namoro — alimenta o contador "juntos há"
    fraseAbertura: "Uma galeria com as nossas lembranças e histórias.",
    cartaPrincipal:
      "[Esta é a carta que aparece no fim da página inicial.]\n\n" +
      "[Escreva com calma. Cada parágrafo fica separado por uma linha em branco, " +
      "e o site revela a carta devagar, linha por linha, conforme ela rola a página.]\n\n" +
      "[Conte o que mudou desde que vocês se conheceram, o que você admira nela, " +
      "o que você ainda quer viver ao lado dela.]\n\n" +
      "[Termine do jeito que só vocês dois terminam uma conversa.]"
  },

  /* ---------------------------------------------------------------
     GALERIA (opcional)
     --------------------------------------------------------------- */
  galeria: {
    titulo: "NOSSAS MEMÓRIAS"          // título gigante da galeria 3D
  },

  /* ---------------------------------------------------------------
     MEMÓRIAS
     Cada memória vira um quadro na galeria 3D e uma página própria.
     A ORDEM aqui é a ordem na galeria.
     • foto: coloque o arquivo na pasta "fotos" e escreva o caminho
       (nos exemplos está vazio "" — troque por "fotos/nome-da-foto.jpg").
       Aceita .jpg, .jpeg, .png, .webp e .avif. Foto faltando não quebra
       nada: o site mostra uma imagem provisória no lugar.
     • segredo: opcional — vira um envelope fechado na página da memória.
     • favorita: true = já começa na caixinha de favoritas.
     • musica: opcional — o "id" de uma música lá embaixo.
     --------------------------------------------------------------- */
  memorias: [
    // As datas abaixo (menos a do pedido) são exemplos: troque pelas datas reais.
    {
      id: "primeiro-encontro",
      foto: "",                       // ex.: "fotos/primeiro-encontro.jpg"
      titulo: "O primeiro encontro",
      data: "2023-06-17",
      local: "[Cidade, UF]",
      mensagem: "[Como foi a primeira vez que a gente saiu junto. Pode ter vários parágrafos.]\n\n[Este é um segundo parágrafo de exemplo.]",
      segredo: "[Uma mensagem escondida, que só aparece quando ela abrir o envelope.]",
      favorita: false
    },
    {
      id: "pedido-de-namoro",
      foto: "",                       // ex.: "fotos/pedido-de-namoro.jpg"
      titulo: "O pedido de namoro",
      data: "2023-08-06",
      local: "[Cidade, UF]",
      mensagem: "[O dia em que eu te pedi em namoro e você disse sim. O que eu senti naquele dia.]",
      segredo: "[Algo que você nunca contou sobre o pedido.]",
      favorita: true,
      musica: "musica-do-pedido"
    },
    {
      id: "primeiro-natal",
      foto: "",                       // ex.: "fotos/primeiro-natal.jpg"
      titulo: "Nosso primeiro Natal",
      data: "2023-12-24",
      local: "[Cidade, UF]",
      mensagem: "[Uma lembrança do primeiro Natal como namorados.]",
      favorita: false
    },
    {
      id: "primeira-viagem",
      foto: "",                       // ex.: "fotos/primeira-viagem.jpg"
      titulo: "A primeira viagem",
      data: "2024-04-20",
      local: "[Cidade, UF]",
      mensagem: "[Conte como foi a primeira viagem de vocês.]",
      favorita: false,
      musica: "estrada"
    },
    {
      id: "um-ano-de-namoro",
      foto: "",                       // ex.: "fotos/um-ano-de-namoro.jpg"
      titulo: "Um ano de namoro",
      data: "2024-08-06",
      local: "[Cidade, UF]",
      mensagem: "[Como vocês comemoraram o primeiro ano juntos.]",
      favorita: true,
      musica: "nossa-musica"
    },
    {
      id: "nosso-lugar",
      foto: "",                       // ex.: "fotos/nosso-lugar.jpg"
      titulo: "O nosso lugar",
      data: "2025-02-15",
      local: "[Cidade, UF]",
      mensagem: "[Aquele lugar que virou só de vocês dois.]",
      segredo: "[Um segredo sobre esse lugar.]",
      favorita: false
    },
    {
      id: "dois-anos-de-namoro",
      foto: "",                       // ex.: "fotos/dois-anos-de-namoro.jpg"
      titulo: "Dois anos de namoro",
      data: "2025-08-06",
      local: "[Cidade, UF]",
      mensagem: "[O que mudou em dois anos e o que continua igual.]",
      favorita: false,
      musica: "nossa-danca"
    },
    {
      id: "um-domingo-qualquer",
      foto: "",                       // ex.: "fotos/um-domingo-qualquer.jpg"
      titulo: "Um domingo qualquer",
      data: "2026-03-08",
      local: "[Cidade, UF]",
      mensagem: "[Às vezes as melhores memórias são as mais simples.]",
      favorita: false,
      musica: "domingo"
    },
    {
      id: "tres-anos-de-namoro",
      foto: "",                       // ex.: "fotos/tres-anos-de-namoro.jpg"
      titulo: "Três anos de namoro",
      data: "2026-08-06",
      local: "[Cidade, UF]",
      mensagem: "[Três anos ao seu lado, e eu ainda quero viver muito mais com você.]",
      segredo: "[Um último segredo de exemplo.]",
      favorita: true
    }
  ],

  /* ---------------------------------------------------------------
     MÚSICAS
     • arquivo: coloque o .mp3 na pasta "musicas".
     • capa: opcional, imagem quadrada na pasta "capas". Sem capa, o site
       desenha uma.
     • cor: opcional, cor do card (ex.: "#7A3E48"). Sem cor, o site tira
       a cor da capa.
     • momento: aparece no verso do card.
     • inicio: opcional, segundo em que a música começa.
     • ambiente: true = toca baixinho na galeria quando ela liga o "♪ som".
     --------------------------------------------------------------- */
  musicas: [
    {
      id: "nossa-musica",
      titulo: "[Nossa música]",
      artista: "[Artista]",
      album: "[Álbum]",
      arquivo: "",                    // ex.: "musicas/nossa-musica.mp3"
      capa: "",                       // ex.: "capas/nossa-musica.jpg"
      cor: "#7A3E48",
      momento: "[Por que essa música marcou a gente.]",
      inicio: 0,
      ambiente: true
    },
    {
      id: "musica-do-pedido",
      titulo: "[Música do pedido]",
      artista: "[Artista]",
      arquivo: "",                    // ex.: "musicas/musica-do-pedido.mp3"
      cor: "#2F5D62",
      momento: "[A música que tocava no pedido.]"
    },
    {
      id: "nossa-danca",
      titulo: "[Música da nossa dança]",
      artista: "[Artista]",
      album: "[Álbum]",
      arquivo: "",                    // ex.: "musicas/nossa-danca.mp3"
      cor: "#8A5A2B",
      momento: "[A música que a gente dançou junto pela primeira vez.]"
    },
    {
      id: "estrada",
      titulo: "[Música da estrada]",
      artista: "[Artista]",
      arquivo: "",                    // ex.: "musicas/estrada.mp3"
      cor: "#3D4E7A",
      momento: "[A que a gente cantava alto no carro.]"
    },
    {
      id: "domingo",
      titulo: "[Música de domingo]",
      artista: "[Artista]",
      arquivo: "",                    // ex.: "musicas/domingo.mp3"
      momento: "[A trilha das manhãs preguiçosas.]"
    },
    {
      id: "a-mais-bonita",
      titulo: "[A mais bonita de todas, com um título bem comprido]",
      artista: "[Artista]",
      arquivo: "",                    // ex.: "musicas/a-mais-bonita.mp3"
      cor: "#5C6B3A",
      momento: "[Por que essa é a mais bonita.]"
    }
  ],

  /* ---------------------------------------------------------------
     SEGREDOS espalhados pelo site
     --------------------------------------------------------------- */
  segredos: {
    // Ela digita esta palavra em qualquer página (sem campo nenhum, só digitando)
    palavraMagica: "amor",
    mensagemPalavraMagica: "[A mensagem que aparece quando ela digita a palavra mágica.]",

    // Um cadeado ao lado do contador "juntos há"
    cartaTrancada: {
      pergunta: "Em que dia foi o nosso pedido de namoro? (dd/mm)",
      resposta: "06/08",
      mensagem: "[A carta que só abre com a resposta certa.]"
    },

    // Coraçõezinhos escondidos: os 2 primeiros ficam na página inicial
    // (na carta e no rodapé), os outros 3 dentro da galeria 3D.
    coracoesEscondidos: [
      "[mensagem do coração da carta]",
      "[mensagem do coração do rodapé]",
      "[mensagem do coração atrás da coluna]",
      "[mensagem do coração no rodapé da parede]",
      "[mensagem do coração no teto]"
    ],

    // Segurar 1,5 s numa foto do início: a foto vira e mostra isto
    versoDaFoto: "[Uma mensagem no verso da foto.]",

    // Aparece quando ela encontrar TODOS os segredos
    mensagemFinal: "[Você encontrou tudo.]\n[Escreva aqui a última mensagem,]\n[a que fecha a caça aos segredos.]"
  }
};
