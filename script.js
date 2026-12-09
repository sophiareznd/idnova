// links do menu usam href="#" só para serem clicáveis; não deixam o "#" aparecer no endereço
document.addEventListener('click', e => {
  if (e.target.closest('a[href="#"]')) e.preventDefault();
});
if (location.href.includes('#')) history.replaceState(null, '', location.pathname + location.search);

window.addEventListener('scroll', () => {
  const nav = document.querySelector('nav');
  if (window.scrollY > 50) {
    nav.classList.add('escondida');
  } else {
    nav.classList.remove('escondida');
  }
});

// HOME: imagens da pasta Capas_Home empilhadas na tela inteira. Quem abre o site vê a primeira;
// mexer o mouse para a direita e para baixo vai avançando pelas imagens, em ordem,
// até a última no canto de baixo à direita. No celular, arrastar o dedo faz o mesmo.
// nova identidade: as capas da pasta "capa" (Prancheta 2 a 9)
const HOME_IMAGENS = [2, 3, 4, 5, 6, 7, 8, 9].map(n => `imagens/home-idnova/capa-${n}.jpg`);
// cor do S e do menu em cada imagem: 1 amarela, 2 revista, 3 metrô, 4 KitKat, 5 REBOT,
// 6 AMA, 7 Emilie, 8 Me Contaram, 9 Cosmo
const HOME_CORES = ['#111111', '#E6D934', '#FF3600', '#E53030', '#E0261B', '#FF9843', '#E51381', '#C3A6FF', '#B0105F'];
// ── NOVA IDENTIDADE (idnova) ──
// duplas de cores do logo: [principal (o "Sophia"), secundária (o contorno)].
// A cada visita o site sorteia uma dupla, sempre diferente da anterior, e pinta com ela
// o S do menu, o "Sophia" do Sobre mim, o logo da home e o fundo do Contato.
const PARES = [
  ['#FF568D', '#FFFB7B'],
  ['#721436', '#A1F8FF'],
  ['#FF4040', '#FFC0D2'],
  ['#5543FF', '#A3FF4A'],
  ['#DC7DFF', '#A3EFDB']
];
const PAR_DA_VISITA = (() => {
  let anterior = -1;
  try { anterior = Number(localStorage.getItem('idnova-par') ?? -1); } catch (e) {}
  let i = Math.floor(Math.random() * (PARES.length - 1));
  if (i >= anterior && anterior >= 0) i++;  // pula a dupla da última visita
  try { localStorage.setItem('idnova-par', i); } catch (e) {}
  return PARES[i];
})();
document.documentElement.style.setProperty('--cor-pri', PAR_DA_VISITA[0]);
document.documentElement.style.setProperty('--cor-sec', PAR_DA_VISITA[1]);
// cada projeto tem a sua dupla no grifo do título e das tags (uma diferente da outra, em sequência)
function parDoProjeto(p) { return PARES[projetos.indexOf(p) % PARES.length]; }
function pintarComPar(el, par) {
  el.style.setProperty('--g-pri', par[0]);
  el.style.setProperty('--g-sec', par[1]);
}
const NAV_COR_PADRAO = PAR_DA_VISITA[0];

function corDoMenu(cor) {
  document.querySelector('nav').style.setProperty('--nav-cor', cor);
}
let homeEls = [];
let homeAtual = 0;
let homeMouseInicio = null;     // onde o mouse estava quando a home apareceu
let homeMouseLiberado = false;  // vira true quando a pessoa mexe o mouse

function iniciarHome() {
  const cena = document.getElementById('home-imagens');
  if (!homeEls.length) {
    // a primeira capa baixa na hora (com prioridade); as outras só depois dela, uma de cada vez,
    // para não disputarem a conexão com a primeira
    HOME_IMAGENS.forEach((src, i) => {
      const img = document.createElement('img');
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      if (i === 0) { img.src = src; img.fetchPriority = 'high'; img.classList.add('visivel'); }
      else img.dataset.src = src;
      cena.appendChild(img);
      homeEls.push(img);
    });
    const carregarProxima = () => {
      const prox = homeEls.find(el => el.dataset.src);
      if (!prox) return;
      prox.addEventListener('load', carregarProxima, { once: true });
      prox.addEventListener('error', carregarProxima, { once: true });
      prox.src = prox.dataset.src;
      prox.removeAttribute('data-src');
    };
    if (homeEls[0].complete) carregarProxima();
    else homeEls[0].addEventListener('load', carregarProxima, { once: true });
    const mover = (x, y) => {
      if (!document.getElementById('home').classList.contains('ativa')) return;
      // a home sempre abre na primeira imagem (a amarela), não importa onde o mouse esteja;
      // só troca depois que a pessoa mexer o mouse de verdade (o navegador às vezes manda
      // um "movimento" sozinho quando a página carrega, com o mouse parado)
      if (!homeMouseLiberado) {
        if (!homeMouseInicio) { homeMouseInicio = { x, y }; return; }
        if (Math.hypot(x - homeMouseInicio.x, y - homeMouseInicio.y) < 12) return;
        homeMouseLiberado = true;
      }
      // posição na diagonal da tela: 0 = canto de cima à esquerda, 1 = canto de baixo à direita
      const d = Math.min(1, Math.max(0, (x / window.innerWidth + y / window.innerHeight) / 2));
      // Faixas iguais na diagonal dariam muito espaço às capas do meio e só os cantinhos
      // para a primeira e a última (a tela é "mais larga" no meio da diagonal). Esta conta
      // corrige isso: cada capa fica com a mesma área da tela.
      const area = d <= 0.5 ? 2 * d * d : 1 - 2 * (1 - d) * (1 - d);
      mostrarImagemHome(Math.floor(area * HOME_IMAGENS.length));
    };
    window.addEventListener('mousemove', e => mover(e.clientX, e.clientY));
    cena.addEventListener('touchmove', e => { const t = e.touches[0]; mover(t.clientX, t.clientY); }, { passive: true });
  }
  mostrarImagemHome(0); // toda vez que a home aparece, começa pela primeira
  homeMouseInicio = null;
  homeMouseLiberado = false;
  corDoMenu(NAV_COR_PADRAO);
}

function mostrarImagemHome(i) {
  i = Math.max(0, Math.min(HOME_IMAGENS.length - 1, i));
  // se a pessoa chegou numa capa que ainda não baixou, ela passa na frente da fila
  if (homeEls[i] && homeEls[i].dataset.src) { homeEls[i].src = homeEls[i].dataset.src; homeEls[i].removeAttribute('data-src'); }
  if (i === homeAtual) return;
  homeEls[homeAtual].classList.remove('visivel');
  homeEls[i].classList.add('visivel');
  homeAtual = i;
}

function mostrarPagina(id) {
  document.querySelectorAll('.pagina').forEach(p => p.classList.remove('ativa'));
  document.getElementById(id).classList.add('ativa');
  document.querySelectorAll('nav ul li a').forEach(a => a.classList.toggle('ativa', a.dataset.pagina === id));
  if (id !== 'projeto-expandido') atualizarEndereco(ROTA_DA_PAGINA[id], TITULO_SITE);
  if (id === 'home') {
    document.body.classList.add('home-ativa');
    iniciarHome();  // capas no fundo, trocando com o mouse (como na primeira versão)
  } else {
    document.body.classList.remove('home-ativa');
    corDoMenu(NAV_COR_PADRAO);  // o menu é grifado, então aparece em qualquer fundo (inclusive no Contato)
  }
  // currículo só aparece quando pedem (palavra "Currículo"); trocar de aba guarda
  cvIr('escondido');
  ligarRolagemSuave(id === 'projetos' || id === 'projeto-expandido');
  if (id === 'contato') requestAnimationFrame(ajustarLacunas);
  // vídeos das capas só começam a baixar quando a aba Projetos é aberta
  if (id === 'projetos') document.querySelectorAll('#projetos video[data-src]').forEach(v => observadorCapas.observe(v));
}

const A = 'imagens/projetos/anjosefadas/';  // pasta do Anjos e Fadas (encurta a lista)
const projetos = [
  {
    id: 'maismais',
    titulo: 'Revista ++',
    ano: '2025',
    subtitulo: 'Revista impressa sobre consumo digital',
    subtitulo_en: 'A printed magazine about digital consumption',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2025' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Créditos', en: 'Credits', valor: 'Dara Mielnik<br>Fernanda Casagrande<br>Gabriela Nacif<br>Juliana Nakashima<br>Sophia Rezende' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Marise De Chirico' },
      { pt: 'Modelos', en: 'Models', coluna: 1, valor: 'Duda Mendes<br>Giovana Frota<br>Lucas Marcarini' }
    ],
    // reconhecimento: último item do "Sobre o projeto", com a foto quadrada ao lado
    reconhecimentos: [
      { imagem: 'imagens/projetos/maismais/mostra.jpg', valor: 'Mostra Estudantil ESPM', valor_en: 'ESPM Student Exhibition',
        texto: 'Premiação do curso de Design ESPM que seleciona os melhores trabalhos acadêmicos do ano',
        texto_en: 'An award from the ESPM Design program that selects the best academic projects of the year' }
    ],
    areas: 'Editorial, branding, marketing, design de identidade',
    areas_en: 'Editorial, branding, marketing, identity design',
    descricao: 'A ++ (maismais) é uma revista impressa independente desenvolvida a partir de uma reflexão sobre o consumo de informação e tecnologia na contemporaneidade, especialmente entre jovens da Geração Z. Em um contexto marcado pela hiperconectividade, pela circulação incessante de conteúdos e pela rapidez com que informações são produzidas, compartilhadas e descartadas, o projeto propõe uma experiência editorial que convida à pausa, à atenção e à leitura consciente. Mais do que abordar o universo digital, a publicação questiona a maneira como nos relacionamos com ele, investigando seus impactos sobre os hábitos de consumo, a percepção de mundo e a construção de experiências individuais e coletivas.<br><br>O desenvolvimento da revista teve como ponto de partida uma investigação aprofundada sobre o contexto social, cultural e mercadológico em que ela se insere. A pesquisa buscou compreender as particularidades de um público jovem, entre 18 e 25 anos, que cresceu em contato constante com dispositivos digitais e plataformas de comunicação. Para construir um diagnóstico consistente, foram utilizadas diferentes ferramentas de pesquisa, como mapa de empatia, questionários aplicados em locais frequentados pelo público-alvo, análise PESTEL, estudo de concorrentes e levantamento comparativo de conteúdos editoriais. Essas etapas permitiram identificar comportamentos, necessidades, expectativas e contradições presentes na relação dos jovens com a tecnologia e com o consumo de informação.<br><br>A partir dos resultados, tornou-se evidente uma tensão entre a facilidade de acesso ao conteúdo digital e a dificuldade de estabelecer uma relação mais profunda com aquilo que é consumido. Embora a internet ofereça possibilidades de informação, conexão e entretenimento, a dinâmica acelerada das plataformas frequentemente favorece uma leitura fragmentada, marcada pela distração e pela constante busca por novos estímulos. Ao mesmo tempo, percebe-se entre os jovens um interesse crescente por experiências mais autênticas, significativas e capazes de proporcionar contato com o mundo para além das telas. É nesse espaço de contradição que a maismais se posiciona: uma publicação que não rejeita a tecnologia, mas questiona o excesso, a automatização dos hábitos e a superficialidade associada ao consumo digital sem intenção.<br><br>O projeto foi concebido como uma resposta editorial a esse cenário, propondo o impresso como um meio de estabelecer uma relação diferente com a informação. A escolha pelo formato físico não representa uma tentativa de substituir o digital, mas de oferecer uma alternativa ao seu ritmo de funcionamento. Enquanto o feed se caracteriza pela continuidade, pela velocidade e pela substituição constante de conteúdos, a revista estabelece limites, organiza uma narrativa e convida o leitor a permanecer. Seu caráter independente reforça essa proposta, permitindo a construção de uma identidade própria e de uma abordagem crítica sobre mídia, tecnologia e cultura contemporânea.<br><br>A ideia central da marca está sintetizada em seu nome. maismais parte da repetição da palavra “mais” como uma provocação ao cenário de abundância informacional. A duplicação cria uma expressão que, à primeira vista, parece reforçar a lógica do excesso, mas que, ao ser compreendida em seu contexto, revela uma intenção oposta. O objetivo não é oferecer simplesmente mais conteúdo, mas acrescentar valor àquilo que já existe: mais profundidade, mais qualidade, mais consciência e mais propósito. O nome transforma uma característica da sociedade contemporânea em um questionamento e estabelece a essência conceitual da publicação.<br><br>O símbolo “++” funciona como elemento central da identidade visual e como uma representação gráfica dessa ideia. Inspirado na abreviação de “mais” utilizada na comunicação digital, ele aproxima a marca do repertório visual e linguístico de seu público, ao mesmo tempo em que cria uma assinatura concisa, reconhecível e facilmente memorável. Sua construção tipográfica parte do próprio desenho do sinal de adição, explorando a repetição e a intensidade visual. O uso de uma tipografia de peso black reforça a presença da marca e traduz graficamente o excesso que serve de ponto de partida para o projeto. Dessa forma, o sistema visual não apenas identifica a revista, mas também comunica seu posicionamento.<br><br>A construção da marca envolveu um processo abrangente de design, que contemplou naming, definição de posicionamento, elaboração de manifesto, desenvolvimento da identidade visual, seleção tipográfica, criação da paleta cromática e planejamento das aplicações. Também foram consideradas decisões relacionadas ao formato, aos materiais e à produção gráfica, compreendendo a revista como um objeto que deve ser pensado em sua totalidade. O projeto, portanto, ultrapassa a composição de páginas e articula estratégia, linguagem, experiência e materialidade em um sistema integrado de comunicação.<br><br>No campo editorial, a maismais organiza seu conteúdo a partir de dois eixos complementares, inspirados nas estruturas de navegação das plataformas digitais. As seções “Explore” e “For You” estabelecem diferentes perspectivas para a discussão do consumo tecnológico. A primeira, identificada pela cor azul, apresenta uma abordagem mais voltada ao contexto externo, explorando questões relacionadas à sociedade, à cultura, à mídia e aos acontecimentos que atravessam o cotidiano. A segunda, representada pelo rosa, direciona o olhar para a dimensão individual, investigando comportamentos, percepções e experiências pessoais diante do universo digital. A distinção cromática contribui para a organização da leitura e cria uma relação visual entre os temas e suas respectivas abordagens.<br><br>A estrutura da publicação combina matérias de caráter editorial com formatos especiais que ampliam as possibilidades de interação. Quizzes, listas de recomendações, manifestos e conteúdos participativos aparecem como alternativas à leitura linear, criando pausas e mudanças de ritmo ao longo da revista. Essas páginas funcionam como pontos de aproximação entre o conteúdo e o leitor, oferecendo diferentes formas de envolvimento e tornando a experiência mais dinâmica. A diversidade de formatos também dialoga com os hábitos de navegação de um público acostumado a alternar entre diferentes linguagens e estímulos, mas os reorganiza dentro de uma experiência física, delimitada e intencional.<br><br>A linguagem visual da maismais estabelece uma conexão direta com o ambiente digital, incorporando referências reconhecíveis sem reproduzir integralmente sua lógica. Elementos gráficos, escolhas tipográficas e recursos de navegação foram desenvolvidos para criar familiaridade e, simultaneamente, transformar esses códigos em ferramentas editoriais. As seções recebem nomes como “dm”, “fav”, “trends” e “p.o.v.”, expressões presentes no vocabulário cotidiano das redes sociais que ajudam a construir uma identidade próxima do público. Ícones e sinais visuais acompanham esses títulos, facilitando a identificação dos conteúdos e contribuindo para a unidade do sistema gráfico.<br><br>A própria navegação pelas páginas retoma elementos característicos das interfaces digitais. Os indicadores de continuidade das matérias, por exemplo, fazem referência aos pontos utilizados em carrosséis de redes sociais, permitindo que o leitor reconheça visualmente a progressão do conteúdo. Da mesma forma, a substituição da palavra “mais” pelo sinal “+” em determinadas aplicações cria um jogo gráfico com a abreviação utilizada na internet. Essas referências não são apenas decorativas: elas fazem parte de uma estratégia de comunicação que aproxima a publicação de seu universo temático e transforma a familiaridade digital em um recurso de leitura.<br><br>A escolha das tipografias foi orientada tanto por critérios de legibilidade quanto pela construção de uma personalidade visual coerente com o público e com o posicionamento da marca. A paleta de cores, por sua vez, atua como ferramenta de organização editorial e de diferenciação entre os eixos temáticos. Em conjunto, esses elementos estabelecem uma linguagem gráfica capaz de equilibrar informação, expressão e funcionalidade, mantendo a revista visualmente consistente sem limitar a variedade de seus conteúdos.<br><br>A materialidade ocupa um papel fundamental na proposta da maismais. O formato ampliado e a escolha de acabamentos específicos, como a capa perfumada, foram pensados para estimular uma relação sensorial com a publicação. O leitor é convidado não apenas a observar as páginas, mas também a tocar, sentir e experimentar o objeto. Essa dimensão tátil e olfativa reforça a ideia de que o consumo de informação pode envolver outras formas de atenção, para além da visualização rápida e da interação por meio de uma tela. A revista se apresenta, assim, como um objeto que merece ser explorado em seu próprio ritmo, valorizando a presença física e a permanência.<br><br>Ao reunir pesquisa, estratégia de marca, design editorial e produção gráfica, a maismais constrói uma experiência que questiona os hábitos de consumo contemporâneos sem assumir uma postura de oposição absoluta à tecnologia. Seu propósito está em estimular uma relação mais equilibrada com o digital, reconhecendo suas possibilidades, mas também os efeitos de uma utilização excessiva e pouco reflexiva. A publicação propõe que a quantidade de informação disponível não precisa determinar a qualidade da experiência e que, em meio à abundância, selecionar, aprofundar e dedicar tempo também são formas de consumo.<br><br>O projeto foi reconhecido na Mostra Estudantil da ESPM, iniciativa que destaca trabalhos de excelência desenvolvidos pelos alunos ao longo do ano. Essa premiação representa o reconhecimento do conjunto de decisões que estruturam a revista, desde sua fundamentação conceitual e pesquisa de público até a construção da identidade e a realização do objeto editorial.<br><br>A maismais materializa, portanto, uma reflexão sobre o significado do “mais” em uma sociedade que constantemente exige novos conteúdos, novas experiências e novos estímulos. Ao transformar o excesso em ponto de partida para uma proposta de desaceleração, a revista busca resgatar o valor da atenção e da escolha consciente. Seu diferencial não está em competir com a velocidade do digital, mas em oferecer outra maneira de se relacionar com a informação: uma experiência em que o conteúdo não é apenas consumido, mas compreendido, questionado e vivido com maior intenção.',
    descricao_en: '++ (maismais) is an independent printed magazine born from a reflection on how information and technology are consumed today, especially among Generation Z. In a context shaped by hyperconnectivity, by the endless circulation of content and by the speed at which information is produced, shared and discarded, the project proposes an editorial experience that invites pause, attention and mindful reading. More than covering the digital world, the publication questions the way we relate to it, investigating its impact on consumption habits, on how we perceive the world and on how individual and collective experiences are built.<br><br>The magazine\'s development began with an in-depth investigation of the social, cultural and market context it belongs to. The research sought to understand the particularities of a young audience, aged 18 to 25, that grew up in constant contact with digital devices and communication platforms. To build a solid diagnosis, different research tools were used, such as an empathy map, questionnaires applied in places frequented by the target audience, a PESTEL analysis, a competitor study and a comparative survey of editorial content. These steps made it possible to identify the behaviors, needs, expectations and contradictions in young people\'s relationship with technology and with the consumption of information.<br><br>The results made clear a tension between how easy it is to access digital content and how hard it is to build a deeper relationship with what is consumed. Although the internet offers information, connection and entertainment, the accelerated dynamics of the platforms often favor fragmented reading, marked by distraction and a constant search for new stimuli. At the same time, there is a growing interest among young people in experiences that are more authentic, meaningful and able to connect them with the world beyond screens. It is in this space of contradiction that maismais positions itself: a publication that does not reject technology, but questions excess, automatic habits and the shallowness associated with aimless digital consumption.<br><br>The project was conceived as an editorial response to this scenario, proposing print as a way to establish a different relationship with information. Choosing a physical format is not an attempt to replace digital, but to offer an alternative to its pace. While the feed is defined by continuity, speed and the constant replacement of content, the magazine sets limits, organizes a narrative and invites the reader to stay. Its independent nature reinforces this proposal, allowing it to build its own identity and a critical approach to media, technology and contemporary culture.<br><br>The core idea of the brand is summed up in its name. maismais ("moremore") repeats the word "mais" ("more") as a provocation to today\'s abundance of information. At first glance the repetition seems to reinforce the logic of excess, but in context it reveals the opposite intention. The goal is not simply to offer more content, but to add value to what already exists: more depth, more quality, more awareness and more purpose. The name turns a trait of contemporary society into a question and establishes the conceptual essence of the publication.<br><br>The "++" symbol is the central element of the visual identity and a graphic expression of this idea. Inspired by the shorthand for "mais" used in digital communication, it brings the brand closer to its audience\'s visual and linguistic repertoire while creating a concise, recognizable and memorable signature. Its typographic construction starts from the shape of the plus sign itself, exploring repetition and visual intensity. A black-weight typeface reinforces the brand\'s presence and graphically translates the excess that is the project\'s starting point. In this way, the visual system not only identifies the magazine but also communicates its positioning.<br><br>Building the brand involved a comprehensive design process: naming, positioning, a manifesto, the visual identity, type selection, the color palette and the planning of applications. Decisions about format, materials and print production were also part of it, treating the magazine as an object to be designed as a whole. The project therefore goes beyond laying out pages and brings together strategy, language, experience and materiality in an integrated communication system.<br><br>Editorially, maismais organizes its content along two complementary axes inspired by the navigation of digital platforms. The "Explore" and "For You" sections offer different perspectives on technology consumption. The first, identified by blue, looks outward, exploring society, culture, media and the events that run through everyday life. The second, represented by pink, turns to the individual, investigating behaviors, perceptions and personal experiences in the digital world. The color distinction helps organize the reading and creates a visual link between each theme and its approach.<br><br>The publication combines editorial features with special formats that widen the possibilities of interaction. Quizzes, recommendation lists, manifestos and participatory content appear as alternatives to linear reading, creating pauses and changes of pace throughout the magazine. These pages bring content and reader closer together, offering different ways to engage and making the experience more dynamic. The variety of formats also speaks to the browsing habits of an audience used to switching between languages and stimuli, but reorganizes them into a physical, bounded and intentional experience.<br><br>The visual language of maismais connects directly with the digital environment, incorporating recognizable references without reproducing its logic entirely. Graphic elements, type choices and navigation devices were developed to feel familiar while turning these codes into editorial tools. Sections are named "dm", "fav", "trends" and "p.o.v.", expressions from the everyday vocabulary of social media that help build an identity close to the audience. Icons and visual signs accompany these titles, making content easy to identify and contributing to the unity of the graphic system.<br><br>Navigating the pages also echoes elements typical of digital interfaces. The indicators that show an article continues, for example, reference the dots used in social media carousels, letting readers visually recognize how the content progresses. Likewise, replacing the word "mais" with the "+" sign in certain applications plays with the shorthand used online. These references are not merely decorative: they are part of a communication strategy that brings the publication closer to its subject and turns digital familiarity into a reading device.<br><br>The typefaces were chosen both for legibility and for a visual personality consistent with the audience and the brand\'s positioning. The color palette, in turn, works as a tool for editorial organization and for distinguishing the two thematic axes. Together, these elements establish a graphic language that balances information, expression and function, keeping the magazine visually consistent without limiting the variety of its content.<br><br>Materiality plays a key role in maismais. The enlarged format and specific finishes, such as the scented cover, were designed to encourage a sensory relationship with the publication. Readers are invited not only to look at the pages, but also to touch, smell and experience the object. This tactile and olfactory dimension reinforces the idea that consuming information can involve other kinds of attention, beyond quick viewing and interacting through a screen. The magazine thus presents itself as an object worth exploring at its own pace, valuing physical presence and permanence.<br><br>By bringing together research, brand strategy, editorial design and print production, maismais builds an experience that questions contemporary consumption habits without taking a stance of absolute opposition to technology. Its purpose is to encourage a more balanced relationship with digital media, recognizing its possibilities as well as the effects of excessive, unreflective use. The publication suggests that the amount of information available need not determine the quality of the experience and that, amid abundance, selecting, going deeper and taking time are also ways of consuming.<br><br>The project was recognized at the ESPM Student Exhibition, which highlights outstanding work produced by students throughout the year. This award recognizes the set of decisions behind the magazine, from its conceptual foundation and audience research to the construction of its identity and the making of the editorial object.<br><br>maismais is, therefore, a reflection on the meaning of "more" in a society that constantly demands new content, new experiences and new stimuli. By turning excess into the starting point for slowing down, the magazine seeks to restore the value of attention and conscious choice. What sets it apart is not competing with the speed of digital, but offering another way to relate to information: an experience in which content is not just consumed, but understood, questioned and lived with greater intention.',
    imagens: [
      'imagens/projetos/maismais/fotos-01.webp',
      'imagens/projetos/maismais/video-02-digitacao.mp4',
      { src: 'imagens/projetos/maismais/fotos-revista-aberta.jpg', menor: true },
      { src: 'imagens/projetos/maismais/fotos-02.jpg', largura: 90 },
      'imagens/projetos/maismais/fotos-paginas.webp',
      { olho: 'Mais do que produzir “mais do mesmo”, a maismais busca oferecer conteúdo que acrescente algo: profundidade, qualidade e espaço para pensar.', olho_en: 'Rather than producing “more of the same”, maismais aims to offer content that adds something: depth, quality and room to think.' },
      ['imagens/projetos/maismais/fotos-03.jpg', 'imagens/projetos/maismais/fotos-04.jpg'],
      'imagens/projetos/maismais/video-grid.mp4',
      { src: 'imagens/projetos/maismais/fotos-leitura.jpg', largura: 70 },
      { par: ['imagens/projetos/maismais/fotos-adesivos.jpg?v=2', 'imagens/projetos/maismais/fotos-notebook.jpg'], largura: 100 },
      { src: 'imagens/projetos/maismais/fotos-outdoor.jpg', largura: 87 },
      { src: 'imagens/projetos/maismais/fotos-caminhando.jpg', menor: true },
      'imagens/projetos/maismais/video-01.mp4',
      { revista: 'imagens/projetos/maismais/revista', paginas: 108, tamanho: [500, 625] }
    ]
  },
  {
    id: 'cosmo',
    titulo: 'Cosmo Font',
    ano: '2025',
    subtitulo: 'Tipografia inspirada em taças de coquetel',
    subtitulo_en: 'A typeface inspired by cocktail glasses',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2025' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Leopoldo Leal' },
      { pt: 'Créditos', en: 'Credits', valor: 'Sophia Rezende' }
    ],
    areas: 'Tipografia, editorial, branding',
    areas_en: 'Typography, editorial, branding',
    descricao: 'Cosmo é uma tipografia serifada condensada desenvolvida ao longo de um semestre inteiro, do estudo de princípios até a construção no Glyphs. O processo começou à mão, com muitos testes e explorações até a definição da direção formal, com orientação do designer tipográfico Leopoldo Leal.<br><br>A inspiração parte das taças de coquetel, traduzida em serifas alongadas, detalhes afiados e contraste médio. O resultado é uma fonte que une precisão geométrica e sofisticação.',
    descricao_en: 'Cosmo is a condensed serif typeface developed over an entire semester, from studying principles to building it in Glyphs. The process started by hand, with many tests and explorations until the formal direction was defined, under the guidance of typographic designer Leopoldo Leal.<br><br>The inspiration comes from cocktail glasses, translated into elongated serifs, sharp details, and medium contrast. The result is a typeface that combines geometric precision and sophistication, applied to a fictional brand universe built especially for it.',
    imagens: [
      { testador: true },
      'imagens/projetos/cosmo/fotos-capa.jpg',
      { comparar: ['imagens/projetos/cosmo/comparar-antes.jpg', 'imagens/projetos/cosmo/comparar-depois.jpg'] },
      { src: 'imagens/projetos/cosmo/video-grade-frases.mp4', largura: 70 },
      { par: ['imagens/projetos/cosmo/fotos-03.jpg', 'imagens/projetos/cosmo/fotos-04.jpg', 'imagens/projetos/cosmo/fotos-negroni.jpg'], largura: 100 },  // as 3 receitas
      { src: 'imagens/projetos/cosmo/fotos-07.jpg', largura: 80 },
      { src: 'imagens/projetos/cosmo/video-drinks-loop.mp4', largura: 50 },
      { src: 'imagens/projetos/cosmo/fotos-cheers.jpg', largura: 70 },
      { src: 'imagens/projetos/cosmo/fotos-02.jpg', largura: 80 },
      { src: 'imagens/projetos/cosmo/video-construindo.mp4', largura: 50 }
    ]
  },
  {
    id: 'mecontaram',
    titulo: 'Me Contaram',
    ano: '2026',
    subtitulo: 'Serviço de avaliações de acessibilidade feito para pessoas com deficiência visual',
    subtitulo_en: 'An accessibility review service designed for visually impaired people',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2026' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Vilma Vilarinho' },
      { pt: 'Créditos', en: 'Credits', valor: 'Fernanda Casagrande<br>Gabriela Nacif<br>Sophia Rezende' }
    ],
    areas: 'Design de serviços, inovação social, design de identidade, UX/UI',
    areas_en: 'Service design, social innovation, identity design, UX/UI',
    descricao: 'Para uma pessoa com deficiência visual, sair para comer ou fazer compras começa com uma dúvida: o lugar vai ser acessível? Hoje essa informação quase não existe. Ela só aparece quando a pessoa já está lá dentro, diante de um cardápio impresso em letra pequena, de uma maquininha sem som ou de um banheiro sem placa em braille. Quase sempre alguém ajuda na hora, o problema parece resolvido e o estabelecimento nunca fica sabendo. A próxima pessoa encontra a mesma barreira.<br><br>Mapeamos o ecossistema do problema, da pessoa com deficiência visual até os garçons, os donos dos lugares, os apps de avaliação, as leis e a fiscalização. Para cada ator, comparamos o que ele diz querer com o que faz na prática. Também desenhamos a jornada de hoje do Lucas, nossa persona, um jovem de 22 anos com baixa visão. Conferir a conta, pagar e achar o banheiro apareceram como os momentos em que ele mais perde autonomia.<br><br>O Me Contaram é um serviço com dois lados.<br><br>Para quem tem deficiência visual, é um app que funciona por voz. A pessoa fala o nome do lugar, ouve as avaliações de acessibilidade de quem já esteve lá e, depois da visita, conta como foi em 7 passos.<br><br>Para os estabelecimentos, é um painel na web. O dono ouve o que contaram sobre o lugar, responde, assume prazos para melhorar, monta um cardápio acessível e pode contratar uma consultoria. Quem mantém tudo em dia recebe o selo Me Contaram Verificado, com adesivo em relevo para a vitrine.<br><br>Assim, a experiência de uma pessoa deixa de ficar só com ela e passa a melhorar o lugar para quem vem depois.<br><br>O nome vem de como a informação circula entre as pessoas com deficiência visual: alguém me contou. O logo existe em duas versões independentes, uma em braille real e outra escrita. O roxo foi escolhido por ser a cor do Purple Light Up Day, data que dá visibilidade às pessoas com deficiência. Toda a tipografia usa a Atkinson Hyperlegible, criada pelo Braille Institute para baixa visão, com letras parecidas bem diferenciadas, como I, l e 1.<br><br>O app foi desenhado para quem não enxerga a tela inteira de uma vez. Qualquer ação se resolve com até 4 comandos de voz, nenhuma tela fica a mais de 2 níveis do início, o microfone está sempre no mesmo lugar e toda tela tem um botão que lê o conteúdo em voz alta.<br><br>Fizemos protótipos navegáveis do app e do painel web, com vídeos que mostram o serviço do ponto de vista do Lucas e da Keiko, dona de um restaurante. Para medir se o serviço funciona, definimos 3 métricas: quantas pessoas conseguem ser atendidas sem pedir ajuda, quantos estabelecimentos conquistam o selo e quantos respondem às avaliações dentro do prazo.',
    descricao_en: 'For a visually impaired person, going out to eat or shop starts with a question: will the place be accessible? Today that information barely exists. It only shows up once the person is already inside, facing a menu printed in small type, a card machine with no sound or a restroom with no braille sign. Someone almost always helps on the spot, the problem seems solved and the business never finds out. The next person runs into the same barrier.<br><br>We mapped the problem\'s ecosystem, from the visually impaired person to waiters, business owners, review apps, laws and inspection. For each actor, we compared what they say they want with what they actually do. We also drew the current journey of Lucas, our persona, a 22-year-old with low vision. Checking the bill, paying and finding the restroom stood out as the moments when he loses the most autonomy.<br><br>Me Contaram ("someone told me") is a two-sided service.<br><br>For people with visual impairments, it is a voice-driven app. The person says the name of the place, listens to accessibility reviews from people who have been there and, after the visit, tells how it went in 7 steps.<br><br>For businesses, it is a web dashboard. The owner listens to what people said about the place, replies, commits to deadlines for improvements, builds an accessible menu and can hire a consultancy. Those who keep everything up to date receive the Me Contaram Verified seal, with a raised sticker for the shop window.<br><br>This way, one person\'s experience no longer stays with them alone and starts improving the place for whoever comes next.<br><br>The name comes from how information spreads among visually impaired people: someone told me. The logo exists in two independent versions, one in real braille and one written. Purple was chosen because it is the color of Purple Light Up Day, a date that gives visibility to people with disabilities. All typography uses Atkinson Hyperlegible, created by the Braille Institute for low vision, with similar letters clearly distinguished, such as I, l and 1.<br><br>The app was designed for people who can\'t see the whole screen at once. Any action takes at most 4 voice commands, no screen is more than 2 levels from the start, the microphone is always in the same place and every screen has a button that reads its content aloud.<br><br>We built navigable prototypes of the app and the web dashboard, with videos that show the service from the point of view of Lucas and Keiko, a restaurant owner. To measure whether the service works, we defined 3 metrics: how many people can be served without asking for help, how many businesses earn the seal and how many reply to reviews on time.',
    imagens: [
      'imagens/projetos/mecontaram/mc-01.mp4',
      'imagens/projetos/mecontaram/mc-02.jpg',
      { src: 'imagens/projetos/mecontaram/mc-03.mp4', largura: 40 },
      { par: ['imagens/projetos/mecontaram/mc-04.jpg', 'imagens/projetos/mecontaram/mc-04-2.jpg'], largura: 100 },
      { olho: 'Quando uma pessoa conta como foi, a próxima já chega sabendo.', olho_en: 'When one person tells how it went, the next one arrives already knowing.' },
      { src: 'imagens/projetos/mecontaram/mc-05.mp4', largura: 70 },
      { src: 'imagens/projetos/mecontaram/mc-06.jpg', largura: 60 },
      { src: 'imagens/projetos/mecontaram/mc-07.jpg', largura: 50 },
      'imagens/projetos/mecontaram/mc-08.jpg',
      'imagens/projetos/mecontaram/mc-09.jpg',
      { src: 'imagens/projetos/mecontaram/mc-10.jpg', largura: 50 },
      { par: ['imagens/projetos/mecontaram/mc-11.jpg', 'imagens/projetos/mecontaram/mc-11-2.jpg'], largura: 60, legenda: 'Selo de loja verificada pelo\nMe Contaram', legenda_en: 'Seal for stores verified by\nMe Contaram' },
      { sequencia: ['imagens/projetos/mecontaram/mc-12.mp4', 'imagens/projetos/mecontaram/mc-13.mp4'] }  // lado a lado; o segundo só toca depois do primeiro
    ]
  },
  {
    id: 'kitkat',
    titulo: 'KitKat Sugar Rush',
    ano: '2025',
    subtitulo: 'Linha de produtos ValueUp para a Nestlé',
    subtitulo_en: 'ValueUp product line for Nestlé',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2025' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Cláudia Weber' },
      { pt: 'Créditos', en: 'Credits', valor: 'Ana Beatriz Gomes<br>Beatriz Sin<br>Fernanda Casagrande<br>Sophia Rezende' }
    ],
    areas: 'Embalagem, branding',
    areas_en: 'Packaging, branding',
    descricao: 'KitKat Sugar Rush é uma linha de produto desenvolvida a partir de um briefing real da Nestlé, apresentado na ESPM. O desafio era criar uma linha ValueUp para o varejo com identidade visual voltada para a geração Z, respeitando as diretrizes e os valores da marca.<br><br>O conceito parte da adrenalina do açúcar como experiência sensorial: halftone, círculos vibrantes e fotografias reais das sobremesas criam um apelo visual imediato que equilibra energia e refinamento. O sistema se expande da embalagem individual ao tablete, ao PDV e à comunicação OOH.',
    descricao_en: 'KitKat Sugar Rush is a product line developed from a real Nestlé brief presented at ESPM. The challenge was to create a ValueUp line for retail with a visual identity aimed at Generation Z, while respecting the brand\'s guidelines and values.<br><br>The concept stems from the adrenaline of sugar as a sensory experience: halftone patterns, vibrant circles, and real photographs of the desserts create immediate visual appeal that balances energy and refinement. The system expands from individual packaging to the tablet, POS, and OOH communication.',
    imagens: [
      'imagens/projetos/kitkat/fotos-01.jpg',
      'imagens/projetos/kitkat/fotos-02.jpg',
      { src: 'imagens/projetos/kitkat/video-sugar-rush-quadrado.mp4', largura: 66.67 },
      'imagens/projetos/kitkat/fotos-06.jpg',
      'imagens/projetos/kitkat/fotos-07.jpg',
      'imagens/projetos/kitkat/fotos-08.jpg',
      'imagens/projetos/kitkat/fotos-03.jpg'
    ]
  },
  {
    id: 'sinapse',
    titulo: 'Sinapse',
    ano: '2026',
    subtitulo: 'Site experimental sobre São Paulo através dos cinco sentidos',
    subtitulo_en: 'An experimental website about São Paulo through the five senses',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2026' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Danilo Cid' },
      { pt: 'Créditos', en: 'Credits', valor: 'Ana Beatriz Gomes<br>Beatriz Sin<br>Dara Mielnik<br>Fernanda Casagrande<br>Gabriela Nacif<br>Juliana Nakashima<br>Sophia Rezende' }
    ],
    // reconhecimento: último item do "Sobre o projeto", com a foto quadrada ao lado
    reconhecimentos: [
      { imagem: 'imagens/projetos/sinapse/mostra.jpg', valor: 'Mostra Estudantil ESPM', valor_en: 'ESPM Student Exhibition',
        texto: 'Premiação do curso de Design ESPM que seleciona os melhores trabalhos acadêmicos do ano',
        texto_en: 'An award from the ESPM Design program that selects the best academic projects of the year' }
    ],
    areas: 'Web design, design de experiência, design de informação',
    areas_en: 'Web design, experience design, information design',
    descricao: 'Sinapse é um site sobre São Paulo através dos cinco sentidos. O projeto parte do excesso de estímulos que a cidade produz e propõe uma navegação que convida à reflexão sobre tudo o que sentimos ao existir nela.<br><br>Mais do que um site sobre SP, é uma experiência que usa a estrutura do próprio meio digital para questionar como percebemos o espaço urbano ao redor.<br><br>Confira o site!<br><a href="https://sinapse-gdwu.vercel.app/" target="_blank" style="color:#0e1ae8;text-decoration:none;">https://sinapse-gdwu.vercel.app/</a>',
    descricao_en: 'Sinapse is a website about São Paulo through the five senses. The project stems from the excess of stimuli the city produces and proposes a navigation that invites reflection on everything we feel while existing within it.<br><br>More than a website about SP, it is an experience that uses the structure of the digital medium itself to question how we perceive the urban space around us.<br><br>Check it out!<br><a href="https://sinapse-gdwu.vercel.app/" target="_blank" style="color:#0e1ae8;text-decoration:none;">https://sinapse-gdwu.vercel.app/</a>',
    imagens: [
      'imagens/projetos/sinapse/foto-01.jpg',
      { src: 'imagens/projetos/sinapse/foto-banca.jpg', largura: 50 },
      { src: 'imagens/projetos/sinapse/video-mistura.mp4', largura: 66.67 },
      { src: 'imagens/projetos/sinapse/foto-cartazes-sombra.jpg', largura: 50 },
      'imagens/projetos/sinapse/foto-metro.jpg',
      { src: 'imagens/projetos/sinapse/video-parede.mp4', largura: 35 },
      'imagens/projetos/sinapse/video-site-curto.mp4'
    ]
  },
  {
    id: 'emilie',
    titulo: 'Premiação Emilie Chamie\ne Mostra Estudantil',
    ano: '2025',
    subtitulo: 'Identidade visual para dois eventos do curso de Design da ESPM',
    subtitulo_en: 'Visual identity for two events of the ESPM Design program',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2025' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Leopoldo Leal' },
      { pt: 'Créditos', en: 'Credits', valor: 'Sophia Rezende' }
    ],
    areas: 'Identidade visual, design gráfico',
    areas_en: 'Visual identity, graphic design',
    descricao: 'Proposta de identidade visual desenvolvida em 2025 durante minha participação no DesignLab, laboratório experimental do curso de Design da ESPM responsável pela organização anual de dois eventos: a Mostra Estudantil, que premia os melhores trabalhos desenvolvidos ao longo do ano, e o Prêmio Emilie Chamie, dedicado aos melhores PGDs e em homenagem à pioneira do design paulista.<br><br>Como parte do laboratório, todos os integrantes do DesignLab do meu semestre foram convidados a criar estudos para uma nova identidade visual das premiações. Minha proposta buscava construir uma linguagem única para os dois eventos, capaz de evidenciar suas diferenças e, ao mesmo tempo, conectá-los.<br><br>O conceito parte de degradês multicoloridos, que representam a coexistência de diferentes alunos, ideias e formas de criatividade dentro do curso. A transformação desses degradês acompanha a trajetória acadêmica: no Prêmio Emilie Chamie, aparecem de maneira mais organizada, simbolizando estudantes que estão concluindo seu percurso; na Mostra Estudantil, surgem fragmentados e experimentais, refletindo alunos ainda em processo de descoberta e desenvolvimento.<br><br>A escolha das cores de fundo também reforça essa narrativa. O pôster do Emilie Chamie utiliza o preto, em referência à premiação que acontece à noite, enquanto o da Mostra Estudantil utiliza um fundo claro, acompanhando o evento realizado durante o dia.<br><br>Embora a identidade final implementada tenha seguido outro caminho, ela partiu diretamente desses estudos e evoluiu a partir de suas principais ideias, mantendo os degradês como elemento central e a relação entre cores claras e escuras para distinguir os eventos.',
    descricao_en: 'Visual identity proposal developed in 2025 during my time at DesignLab, the experimental lab of the ESPM Design program responsible for organizing two events every year: the Student Exhibition, which awards the best projects developed throughout the year, and the Emilie Chamie Award, dedicated to the best final projects (PGDs) and named in honor of the pioneer of design in São Paulo.<br><br>As part of the lab, every DesignLab member in my semester was invited to create studies for a new visual identity for the awards. My proposal sought to build a single language for both events, able to highlight their differences while also connecting them.<br><br>The concept starts from multicolored gradients, which represent the coexistence of different students, ideas and forms of creativity within the program. The transformation of these gradients follows the academic journey: in the Emilie Chamie Award, they appear in a more organized way, symbolizing students who are finishing their path; in the Student Exhibition, they appear fragmented and experimental, reflecting students still in a process of discovery and development.<br><br>The choice of background colors also reinforces this narrative. The Emilie Chamie poster uses black, referencing the award ceremony held at night, while the Student Exhibition poster uses a light background, matching the event held during the day.<br><br>Although the identity that was finally implemented took another direction, it grew directly out of these studies and evolved from their main ideas, keeping the gradients as the central element and the relationship between light and dark colors to tell the events apart.',
    imagens: [
      'imagens/projetos/emilie/video-faixa-fina.mp4',
      'imagens/projetos/emilie/fotos-01.jpg',
      { src: 'imagens/projetos/emilie/video-mockup-ponto-recorte.mp4', largura: 60, velocidade: 1.2 },
      'imagens/projetos/emilie/artes-02.jpg',
      'imagens/projetos/emilie/artes-05.jpg',
      'imagens/projetos/emilie/certificados.jpg'  // certificados Portfólio Ouro
    ]
  },
  {
    id: 'jagerbomb',
    titulo: 'REBOT',
    ano: '2025',
    subtitulo: 'Identidade visual para um robô de combate beetleweight undercutter',
    subtitulo_en: 'Visual identity for a beetleweight undercutter combat robot',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2025' },
      { pt: 'Créditos', en: 'Credits', valor: 'Sophia Rezende' }
    ],
    areas: 'Identidade visual, branding',
    areas_en: 'Visual identity, branding',
    descricao: 'Rebot é um robô de combate da categoria beetleweight, projetado pelo meu irmão. Sua arma é uma lâmina giratória posicionada sob o robô, pensada para enfrentar os vertical spinners, que dominam a categoria. O nome é um trocadilho criado por ele: "rebote" + "robot", em referência ao bote da cobra, que é como o robô ataca.<br><br>A partir dessa ideia, criei a identidade visual do projeto em torno de energia acumulada e liberada de uma vez. O símbolo é uma víbora enrolada em círculo, de mandíbula aberta, pronta para o bote. O círculo faz referência ao movimento rotativo da arma, e o desenho em facetas dá ao animal um aspecto mecânico. Escolhi uma tipografia larga e angular, que lembra peças usinadas.<br><br>A paleta é enxuta, com preto, branco e um vermelho de sinalização. O preto e branco dá o tom de etiqueta de risco, e o vermelho funciona como placa de alerta.<br><br>Quer saber mais sobre o robô? Acesse o blog dele: <a href="https://rebot.spinup.fail" target="_blank" style="color:#0e1ae8;text-decoration:none;">rebot.spinup.fail</a>',
    descricao_en: 'Rebot is a beetleweight combat robot designed by my brother. Its weapon is a spinning blade mounted underneath the robot, built to take on the vertical spinners that dominate the category. The name is a pun he came up with: "rebote" (Portuguese for a snake\'s strike) + "robot", a nod to the way the robot attacks, like a striking snake.<br><br>From that idea, I built the project\'s visual identity around energy that is stored up and released all at once. The symbol is a viper coiled into a circle, jaws open, ready to strike. The circle refers to the weapon\'s rotating motion, and the faceted drawing gives the animal a mechanical look. I chose a wide, angular typeface reminiscent of machined parts.<br><br>The palette is minimal: black, white and a signal red. The black and white set the tone of a hazard label, and the red works like a warning sign.<br><br>Want to know more about the robot? Visit its blog: <a href="https://rebot.spinup.fail" target="_blank" style="color:#0e1ae8;text-decoration:none;">rebot.spinup.fail</a>',
    imagens: [
      'imagens/projetos/rebot/video-faixa-logo.mp4',                 // faixa 1920x330 com o logo animado
      'imagens/projetos/rebot/rebot-posters-parede.jpg',             // pôsteres
      // o robô em 3D, num painel horizontal, com a barra que monta e explode (rebot3d.js)
      { robo3d: 'imagens/projetos/rebot/rebot.glb', largura: 60, legenda: 'Arraste para girar,\nrole para dar zoom\ne use a barra para explodir o robô', legenda_en: 'Drag to rotate,\nscroll to zoom,\nand use the slider to explode\u00A0the\u00A0robot',
        legenda_toque: 'Arraste para girar,\nuse dois dedos para dar zoom\ne a barra para explodir o robô', legenda_toque_en: 'Drag to rotate,\npinch to zoom,\nand use the slider to explode\u00A0the\u00A0robot' },
      { src: 'imagens/projetos/rebot/rebot-02.jpg', largura: 50 },     // símbolo
      'imagens/projetos/rebot/video-paleta.mp4',                     // cores
      { par: ['imagens/projetos/rebot/rebot-04.jpg', 'imagens/projetos/rebot/rebot-05.jpg', 'imagens/projetos/rebot/rebot-03.jpg'], largura: 100 },  // caneca, chaveiro, notebook
      'imagens/projetos/rebot/rebot-01.jpg',                         // logo
      { src: 'imagens/projetos/rebot/rebot-06.jpg', largura: 40 }      // adesivos
    ]
  },
  {
    id: 'anjos',
    titulo: 'Anjos e Fadas',
    ano: '2026–atualmente',
    subtitulo: 'Social media voluntária para uma organização de proteção animal',
    subtitulo_en: 'Volunteer social media for an animal protection organization',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2026–atualmente', valor_en: '2026–present' },
      { pt: 'Créditos', en: 'Credits', valor: 'Sophia Rezende' },
      { pt: 'Instituição', en: 'Organization', valor: 'Abrigo Anjos e Fadas', valor_en: 'Anjos e Fadas Shelter' }
    ],
    areas: 'Social media, design digital, comunicação',
    areas_en: 'Social media, digital design, communication',
    descricao: 'Anjos & Fadas é uma organização independente de proteção animal localizada no Brooklin, em São Paulo. Como social media voluntária, desenvolvo peças digitais voltadas à divulgação da instituição, campanhas de adoção, arrecadação e fortalecimento de sua presença online.<br><br>Meu trabalho parte da identidade visual já existente e explora diferentes formas de comunicação para aproximar o abrigo do público. A partir de conteúdos criativos e interativos, busco transformar informações sobre os animais em narrativas que despertem identificação, curiosidade e interesse pela adoção. Entre os projetos desenvolvidos, estão quizzes que convidam o público a descobrir com qual gatinho mais se identifica, publicações temáticas inspiradas no álbum de figurinhas da Copa do Mundo e carrosséis informativos sobre adoção responsável.<br><br>Também desenvolvi uma série de currículos fictícios para os gatos disponíveis para adoção, apresentando suas personalidades e características de forma descontraída, como se estivessem em busca de uma oportunidade de emprego. A proposta é utilizar o humor e a linguagem das redes sociais para tornar cada animal mais próximo e memorável, incentivando o público a conhecer suas histórias.<br><br>As peças combinam criatividade, consistência visual e propósito, contribuindo para uma comunicação mais afetiva e acessível. O projeto reforça meu interesse por design como ferramenta de conexão, capaz de traduzir causas importantes em conteúdos que informam, engajam e mobilizam pessoas.',
    descricao_en: 'Anjos & Fadas is an independent animal protection organization located in Brooklin, São Paulo. As a volunteer social media designer, I create digital pieces to promote the organization, its adoption and fundraising campaigns, and to strengthen its online presence.<br><br>My work builds on the existing visual identity and explores different ways of communicating to bring the shelter closer to its audience. Through creative and interactive content, I try to turn information about the animals into stories that spark identification, curiosity and interest in adoption. The projects include quizzes that invite people to find out which cat they relate to most, themed posts inspired by the World Cup sticker album, and informative carousels about responsible adoption.<br><br>I also created a series of fictional résumés for the cats available for adoption, presenting their personalities and traits in a lighthearted way, as if they were looking for a job opportunity. The idea is to use humor and the language of social media to make each animal more relatable and memorable, encouraging people to get to know their stories.<br><br>The pieces combine creativity, visual consistency and purpose, contributing to more affectionate and accessible communication. The project reinforces my interest in design as a tool for connection, able to translate important causes into content that informs, engages and mobilizes people.',
    // { carrossel: [...] } = posts lado a lado que se arrastam para o lado (como no Instagram)
    imagens: [
      { src: A + 'capa.jpg', arredondada: true },
      { carrossel: [A + 'copa-01.jpg', A + 'copa-02.jpg', A + 'copa-03.jpg', A + 'copa-04.jpg', A + 'copa-05.jpg', A + 'copa-06.jpg', A + 'copa-07.jpg', A + 'copa-08.jpg'] },
      { carrossel: [A + 'solo-01-festa-junina.jpg', A + 'solo-02-carinho.jpg', A + 'solo-03-aprontei.jpg'], visiveis: 3 },
      { carrossel: [A + 'emprego-01.jpg', A + 'emprego-02.jpg', A + 'emprego-03.jpg', A + 'emprego-04.jpg', A + 'emprego-05.jpg', A + 'emprego-06.jpg', A + 'emprego-07.jpg'] },
      { carrossel: [A + 'memoria-01.jpg', A + 'memoria-02.jpg', A + 'memoria-03.jpg', A + 'memoria-04.jpg', A + 'memoria-05.jpg'] },
      { carrossel: [A + 'teste-01.jpg', A + 'teste-02.jpg', A + 'teste-03.jpg', A + 'teste-04.jpg', A + 'teste-05.jpg', A + 'teste-06.jpg', A + 'teste-07.jpg', A + 'teste-08.jpg'] }
    ]
  },
  {
    id: 'seposicione',
    titulo: 'SePosicione',
    ano: '2025',
    subtitulo: 'Intervenção urbana interativa sobre o futuro do Minhocão',
    subtitulo_en: 'An interactive urban intervention about the future of the Minhocão',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2025' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Daniel Trench' },
      { pt: 'Créditos', en: 'Credits', valor: 'Dara Mielnik<br>Fernanda Casagrande<br>Gabriela Nacif<br>Juliana Nakashima<br>Sophia Rezende' }
    ],
    areas: 'Design ambiental, design de experiência',
    areas_en: 'Environmental design, experience design',
    descricao: 'O Minhocão carrega questões complexas sobre seu futuro: demolição, gentrificação, insalubridade. Construído durante a ditadura militar sem diálogo com a população afetada, o espaço evidencia a importância do debate público sobre a cidade.<br><br>A intervenção propõe placas de LED nas empenas de prédios visíveis do Elevado, conectadas a um tapete interativo no chão. À medida que os passantes caminham, seus passos se traduzem em pegadas coloridas sobre as palavras exibidas nas telas, tangibilizando a presença de cada indivíduo e reforçando que todos que ocupam a cidade também participam de sua transformação.',
    descricao_en: 'The Minhocão carries complex questions about its future: demolition, gentrification, unhealthy conditions. Built during the military dictatorship without dialogue with the affected population, the space highlights the importance of public debate about the city.<br><br>The intervention proposes LED panels on the façades of buildings visible from the Elevated, connected to an interactive floor mat. As passersby walk, their steps translate into colorful footprints over the words displayed on the screens, making each individual\'s presence tangible and reinforcing that everyone who occupies the city also participates in its transformation.',
    imagens: [
      'imagens/projetos/seposicione/fotos-01.jpg',
      'imagens/projetos/seposicione/fotos-02.jpg',
      'imagens/projetos/seposicione/fotos-03.jpg',
      'imagens/projetos/seposicione/fotos-04.jpg'
    ]
  },
  {
    id: 'ama',
    titulo: 'AMA',
    ano: '2024',
    subtitulo: 'Nova identidade visual para uma associação de apoio a pessoas autistas',
    subtitulo_en: 'A new visual identity for an association supporting autistic people',
    meta: [
      { pt: 'Ano', en: 'Year', valor: '2024' },
      { pt: 'Instituição', en: 'School', valor: 'ESPM São Paulo' },
      { pt: 'Orientação', en: 'Advisor', valor: 'Leopoldo Leal' },
      { pt: 'Créditos', en: 'Credits', valor: 'Ana Beatriz Gomes<br>Bárbara Luiza Troncoso<br>Beatriz Sin<br>Fernanda Casagrande<br>Sophia Rezende<br>Sue Elizabeth' }
    ],
    areas: 'Branding, identidade visual, design social',
    areas_en: 'Branding, visual identity, social design',
    descricao: 'A AMA (Associação de Amigos do Autista) é uma entidade sem fins lucrativos criada por um grupo de pais para oferecer apoio e acolhimento a famílias de pessoas autistas. O projeto foi uma reformulação da identidade visual existente, com foco em sensibilidade e humanidade.<br><br>A partir do conceito de peças que se conectam, o sistema gráfico representa a diversidade dentro do espectro e a construção coletiva do cuidado: diferentes formas, diferentes ritmos, diferentes necessidades.',
    descricao_en: 'AMA (Friends of the Autistic Association) is a non-profit organization founded by a group of parents to provide support and care to families of autistic individuals. The project was a redesign of the existing visual identity, focused on sensitivity and humanity.<br><br>From the concept of pieces that connect, the graphic system represents diversity within the spectrum and the collective construction of care: different shapes, different rhythms, different needs.',
    imagens: [
      'imagens/projetos/ama/fotos-01.jpg',
      'imagens/projetos/ama/fotos-02.jpg',
      'imagens/projetos/ama/fotos-03.jpg',
      'imagens/projetos/ama/fotos-04.jpg'
    ]
  }
];

let projetoAtualIndex = 0;

function abrirProjeto(id) {
  const index = projetos.findIndex(p => p.id === id);
  if (index === -1) return;
  projetoAtualIndex = index;
  exibirProjetoAtual();
}

function exibirProjetoAtual() {
  renderizarExpandido();
  mostrarPagina('projeto-expandido');
  const p = projetos[projetoAtualIndex];
  atualizarEndereco('/' + slugDoProjeto(p), p.titulo.replace('\n', ' ') + ' — ' + TITULO_SITE);
  rolarPara(0, false);
}

/* ── ROLAGEM SUAVE ──
   Na aba Projetos e dentro dos projetos a página desliza com um pouco de inércia ("pesada"),
   como no site da CLOU. Usa a biblioteca Lenis; nas outras abas a rolagem é a normal.
   No celular (toque) o Lenis deixa a rolagem nativa, que já é suave. */
let lenis = null;

function ligarRolagemSuave(ligar) {
  const semAnimacao = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ligar && !lenis && window.Lenis && !semAnimacao) {
    lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9 });
  } else if (!ligar && lenis) {
    lenis.destroy();
    lenis = null;
  }
}

(function quadro(t) {
  if (lenis) lenis.raf(t);
  requestAnimationFrame(quadro);
})(performance.now());

function rolarPara(y, suave) {
  if (lenis) lenis.scrollTo(y, { immediate: !suave, duration: 1.4 });
  else window.scrollTo({ top: y, behavior: suave ? 'smooth' : 'instant' });
}

/* ── OLHOS ANIMADOS ──
   Cada olho (citação grande) aparece linha por linha, numa "cortina" que corre da esquerda
   para a direita quando ele entra na tela, como os títulos do site da CLOU. */
const observadorOlhos = new IntersectionObserver(entradas => {
  entradas.forEach(({ target: o, isIntersecting }) => {
    // enquanto as fotos de cima não carregam, a página fica "curta" e o olho parece estar na tela
    if (!isIntersecting || fotoAcimaPendente(o)) return;
    observadorOlhos.unobserve(o);
    o.classList.add('visivel');
    // terminada a animação, volta a ser texto corrido (assim ele se ajusta se a janela mudar)
    const linhas = o.querySelectorAll('.olho-linha').length;
    setTimeout(() => { grifarOlho(o, o.dataset.texto); o.classList.add('pronto'); }, 1200 + linhas * 120 + 100);
  });
}, { threshold: 0.35 });

// texto corrido do olho, grifado com a dupla do projeto
function grifarOlho(o, texto) {
  const grifo = document.createElement('span');
  grifo.className = 'grifo';
  grifo.textContent = texto;
  o.replaceChildren(grifo);
}

function prepararOlhos() {
  const semAnimacao = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('#exp-imagens .exp-olho:not(.preparado)').forEach(o => {
    o.classList.add('preparado');
    if (semAnimacao) return grifarOlho(o, o.textContent);
    const texto = o.textContent;
    o.dataset.texto = texto;
    // descobre onde o navegador quebra as linhas
    o.textContent = '';
    const palavras = texto.split(' ').map((p, i, todas) => {
      const s = document.createElement('span');
      s.textContent = p + (i < todas.length - 1 ? ' ' : '');
      o.appendChild(s);
      return s;
    });
    const linhas = [];
    palavras.forEach(s => {
      const ultima = linhas[linhas.length - 1];
      if (!ultima || s.offsetTop > ultima.top + 2) linhas.push({ top: s.offsetTop, texto: s.textContent });
      else ultima.texto += s.textContent;
    });
    o.textContent = '';
    linhas.forEach((l, i) => {
      const linha = document.createElement('span');
      linha.className = 'olho-linha';
      linha.style.setProperty('--i', i);
      linha.innerHTML = '<span class="olho-cortina"><span class="olho-texto"></span></span>';
      linha.querySelector('.olho-texto').textContent = l.texto;
      o.appendChild(linha);
    });
    observadorOlhos.observe(o);
  });
}

/* ── ENDEREÇOS (rotas) ──
   Cada aba e cada projeto tem o próprio endereço: /projetos, /sobre, /cosmo, /revista...
   Assim dá para abrir em nova guia (botão direito) e mandar o link de um projeto direto.
   O GitHub Pages não conhece esses caminhos e entrega o 404.html, que volta para cá
   com o caminho em ?p=...; aqui ele é lido e a página certa é aberta. */
const TITULO_SITE = 'Sophia Rezende';
// o site de teste mora em sophiareznd.github.io/idnova: todos os endereços ganham esse começo
const BASE = '/idnova';
const ROTA_DA_PAGINA = { home: '/', projetos: '/projetos', sobre: '/sobre', contato: '/contato' };
const SLUG_DO_PROJETO = { jagerbomb: 'rebot' };  // nomes diferentes do id no endereço
// outros endereços que também abrem um projeto (/++ e /revista abrem a Revista ++)
const APELIDOS = { '++': 'maismais', 'revista': 'maismais', 'jagerbomb': 'jagerbomb' };
let restaurandoHistorico = false;

function slugDoProjeto(p) { return SLUG_DO_PROJETO[p.id] || p.id; }

function atualizarEndereco(caminho, titulo) {
  if (titulo) document.title = titulo;
  if (!caminho) return;
  caminho = BASE + caminho;
  if (restaurandoHistorico || location.pathname === caminho) return;
  history.pushState(null, '', caminho);
}

function abrirRota(caminho) {
  if (caminho.startsWith(BASE)) caminho = caminho.slice(BASE.length);
  const nome = decodeURIComponent(caminho).replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!nome) return mostrarPagina('home');
  if (nome === 'projetos' || nome === 'sobre' || nome === 'contato') return mostrarPagina(nome);
  const p = projetos.find(p => slugDoProjeto(p) === nome || p.id === (APELIDOS[nome] || nome));
  if (p) return abrirProjeto(p.id);
  mostrarPagina('home');  // endereço desconhecido: vai para o início
  history.replaceState(null, '', BASE + '/');
}

// clique normal num link interno troca de página sem recarregar;
// com botão do meio, Ctrl/Cmd ou "abrir em nova guia", o navegador abre o endereço normalmente
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
  e.preventDefault();
  abrirRota(a.getAttribute('href'));
});

// voltar/avançar do navegador
addEventListener('popstate', () => {
  restaurandoHistorico = true;
  abrirRota(location.pathname);
  restaurandoHistorico = false;
});

// vídeos das galerias: baixam quando chegam perto da tela e pausam quando saem dela.
// Enquanto as fotos acima ainda carregam, a página fica "curta" e tudo parece perto do topo,
// então o vídeo só baixa depois que as fotos antes dele já têm tamanho.
function fotoAcimaPendente(v) {
  return [...document.querySelectorAll('#exp-imagens img')].some(img =>
    !img.complete && (img.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING));
}

function reavaliarVideos() {
  document.querySelectorAll('#exp-imagens .exp-olho.preparado:not(.visivel)').forEach(o => {
    observadorOlhos.unobserve(o);
    observadorOlhos.observe(o);
  });
  document.querySelectorAll('#exp-imagens video[data-src]').forEach(v => {
    observadorVideos.unobserve(v);
    observadorVideos.observe(v);
  });
}

const observadorVideos = new IntersectionObserver(entradas => {
  entradas.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) {
      if (v.dataset.src) {
        if (fotoAcimaPendente(v)) return;
        v.src = v.dataset.src; v.removeAttribute('data-src');
      }
      if (v.dataset.esperando) return;  // vídeo de uma sequência esperando a vez dele
      v.play().catch(() => {});
    } else if (!v.paused) {
      v.pause();
    }
  });
}, { rootMargin: '400px 0px' });

/* ── TESTADOR DA FONTE COSMO ──
   A fonte só tem A–Z, vírgula, ponto, espaço e "•". Tudo vira caixa alta, acentos perdem
   o acento (á → A, ç → C) e qualquer outro caractere é descartado. */
const COSMO_TEXTO = 'A COSMOPOLITAN PLEASE';
let cosmoTexto = COSMO_TEXTO;
let cosmoTamanho = 40;
// cores da Cosmo escolhidas pela Sophia ('' = cor normal do texto)
const COSMO_CORES = [
  { cor: '', pt: 'Cor do texto', en: 'Text color' },
  { cor: '#FF6CA4', pt: 'Rosa', en: 'Pink' },
  { cor: '#FEB938', pt: 'Laranja', en: 'Orange' },
  { cor: '#7FEFC7', pt: 'Verde-água', en: 'Aqua' },
  { cor: '#86ADF2', pt: 'Azul', en: 'Blue' }
];
let cosmoCor = '';

function filtrarCosmo(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z ,.•]/g, '');
}

function criarTestador(en) {
  const box = document.createElement('div');
  box.className = 'testador';
  box.innerHTML = `
    <div class="testador-controles">
      <label class="testador-campo">
        <span>${en ? 'Type here' : 'Escreva aqui'}</span>
        <input type="text" spellcheck="false" autocomplete="off" maxlength="120">
      </label>
      <div class="testador-cores" role="radiogroup" aria-label="${en ? 'Color' : 'Cor'}">
        <span>${en ? 'Color' : 'Cor'}</span>
        <div>${COSMO_CORES.map(c => `<button type="button" role="radio" class="testador-bolinha${c.cor ? '' : ' padrao'}" data-cor="${c.cor}" style="${c.cor ? '--bolinha:' + c.cor : ''}" aria-label="${en ? c.en : c.pt}" title="${en ? c.en : c.pt}"></button>`).join('')}</div>
      </div>
      <label class="testador-tamanho">
        <span>${en ? 'Size' : 'Tamanho'} <b></b></span>
        <input type="range" min="16" max="${innerWidth < 600 ? 120 : 220}" step="1">
      </label>
    </div>
    <p class="testador-amostra"></p>`;
  const campo = box.querySelector('input[type=text]');
  const faixa = box.querySelector('input[type=range]');
  const amostra = box.querySelector('.testador-amostra');
  const numero = box.querySelector('b');

  const bolinhas = [...box.querySelectorAll('.testador-bolinha')];
  const atualizar = () => {
    amostra.style.color = cosmoCor;
    bolinhas.forEach(b => b.setAttribute('aria-checked', b.dataset.cor === cosmoCor));
    amostra.textContent = cosmoTexto || ' ';
    amostra.style.fontSize = cosmoTamanho + 'px';
    numero.textContent = cosmoTamanho;
  };
  campo.value = cosmoTexto;
  faixa.value = cosmoTamanho;
  campo.addEventListener('input', () => {
    const pos = campo.selectionStart;
    const antes = campo.value;
    const limpo = filtrarCosmo(antes);
    if (limpo !== antes) {
      campo.value = limpo;
      // mantém o cursor no lugar, descontando o que foi removido antes dele
      const novaPos = filtrarCosmo(antes.slice(0, pos)).length;
      campo.setSelectionRange(novaPos, novaPos);
    }
    cosmoTexto = campo.value;
    atualizar();
  });
  faixa.addEventListener('input', () => { cosmoTamanho = +faixa.value; atualizar(); });
  bolinhas.forEach(b => b.addEventListener('click', () => { cosmoCor = b.dataset.cor; atualizar(); }));
  atualizar();
  return box;
}

/* ── COMPARADOR ANTES/DEPOIS (como o Juxtapose do Behance) ──
   As duas imagens ficam uma sobre a outra; a de cima ("antes") é recortada até a linha.
   Um <input range> invisível por cima faz o arraste com mouse, toque e teclado. */
function criarComparador([antes, depois], en) {
  const box = document.createElement('div');
  box.className = 'comparar';
  box.innerHTML = `
    <img src="${depois}" alt="" loading="lazy" draggable="false">
    <img class="comparar-antes" src="${antes}" alt="" loading="lazy" draggable="false">
    <span class="comparar-linha"><span class="comparar-alca"></span></span>
    <input type="range" min="0" max="100" step="0.1" value="50" aria-label="${en ? 'Compare sketch and final typeface' : 'Comparar esboço e fonte final'}">`;
  const faixa = box.querySelector('input');
  const mover = () => box.style.setProperty('--pos', faixa.value + '%');
  faixa.addEventListener('input', mover);
  mover();
  return box;
}

/* Vídeos em sequência: ficam lado a lado, mas só um toca por vez. Quando um termina,
   o próximo começa; depois do último, volta para o primeiro. */
function encadearVideos(videos) {
  videos.forEach((v, i) => {
    v.loop = false;
    if (i > 0) v.dataset.esperando = '1';
    v.addEventListener('ended', () => {
      v.dataset.esperando = '1';
      const prox = videos[(i + 1) % videos.length];
      if (prox.dataset.src) { prox.src = prox.dataset.src; prox.removeAttribute('data-src'); }
      delete prox.dataset.esperando;
      prox.currentTime = 0;
      prox.play().catch(() => {});
    });
  });
}

function renderizarExpandido() {
  const p = projetos[projetoAtualIndex];
  const en = idioma === 'en';

  const tituloEl = document.getElementById('exp-titulo');
  tituloEl.innerHTML = '';
  const grifoTitulo = document.createElement('span');
  grifoTitulo.className = 'grifo';
  grifoTitulo.textContent = p.titulo;
  tituloEl.appendChild(grifoTitulo);
  // a dupla do projeto vale para a página inteira: título, tags, "Sobre o projeto" e olhos
  pintarComPar(document.getElementById('projeto-expandido'), parDoProjeto(p));
  document.getElementById('exp-subtitulo').textContent = en ? p.subtitulo_en : p.subtitulo;
  document.getElementById('exp-tags').innerHTML = (en ? p.areas_en : p.areas)
    .split(',')
    .map(t => `<li>${t.trim().charAt(0).toUpperCase() + t.trim().slice(1)}</li>`)
    .join('');
  document.getElementById('exp-desc').innerHTML = en ? p.descricao_en : p.descricao;
  // itens alternam entre coluna da esquerda e da direita (ou vão para a 'coluna' pedida: 0 esquerda, 1 direita)
  const grupo = m => `<div><dt>${en ? m.en : m.pt}</dt><dd>${en && m.valor_en ? m.valor_en : m.valor}</dd></div>`;
  const meta = p.meta || [];
  document.getElementById('exp-meta').innerHTML = [0, 1]
    .map(col => `<dl>${meta.filter((m, i) => (m.coluna ?? i % 2) === col).map(grupo).join('')}</dl>`)
    .join('');
  // reconhecimento: foto quadrada ao lado do mesmo "Reconhecimento / Mostra Estudantil ESPM" de antes
  const recs = p.reconhecimentos || [];
  const caixaRec = document.getElementById('exp-reconhecimentos');
  caixaRec.hidden = !recs.length;
  caixaRec.innerHTML = recs.map(r => `
    <div class="exp-rec">
      <img class="exp-rec-foto" src="${r.imagem}" alt="${en ? r.valor_en : r.valor}" loading="lazy">
      <dl><div><dt>${en ? 'Recognition' : 'Reconhecimento'}</dt><dd>${en && r.valor_en ? r.valor_en : r.valor}</dd>${r.texto ? `<dd class="exp-rec-desc">${en ? r.texto_en : r.texto}</dd>` : ''}</div></dl>
    </div>`).join('');

  // imagens: string = largura total, array = par lado a lado,
  // { src, menor: true } = menor e alinhada à esquerda; .mp4 vira vídeo em loop;
  // { src, largura: 30 } = 30% da largura, também alinhada à esquerda;
  // { par: [a, b], largura } = lado a lado com a mesma altura, mesmo com formatos diferentes;
  // { olho: 'texto' } = olho de texto (citação grande, estilo Pentagram);
  // { revista: pasta, paginas } = leitor folheável
  destruirRevista();
  const container = document.getElementById('exp-imagens');
  container.innerHTML = '';
  p.imagens.forEach(item => {
    if (item.revista) {
      container.appendChild(criarRevista(item));
      return;
    }
    if (item.comparar) {  // { comparar: [antes, depois] } = slider antes/depois (arrasta a linha)
      container.appendChild(criarComparador(item.comparar, en));
      return;
    }
    // { sequencia: [a, b] } = vídeos lado a lado que tocam um depois do outro
    const sequencia = item.sequencia;
    const legenda = en && item.legenda_en ? item.legenda_en : item.legenda;  // texto ao lado das imagens
    if (sequencia) item = { par: sequencia, largura: 100 };
    if (item.carrossel) {  // { carrossel: [...], visiveis } = fileira de posts que se arrasta para o lado
      container.appendChild(criarCarrossel(item, p.titulo));
      return;
    }
    if (item.robo3d) {  // { robo3d: modelo.glb, largura } = robô em 3D (com video/imagem, fica ao lado deles)
      const linhaRobo = criarLinhaRobo(item, p.titulo, en);
      if (legenda) {  // mesma legenda cinza à direita do selo do Me Contaram
        const bloco = document.createElement('div');
        bloco.className = 'exp-com-legenda';
        const texto = document.createElement('p');
        texto.className = 'exp-legenda exp-legenda-robo';
        const toque = matchMedia('(pointer: coarse)').matches && item.legenda_toque;  // no celular o zoom é com dois dedos
        texto.textContent = toque ? (en && item.legenda_toque_en ? item.legenda_toque_en : item.legenda_toque) : legenda;
        bloco.append(linhaRobo, texto);
        container.appendChild(bloco);
      } else container.appendChild(linhaRobo);
      return;
    }
    if (item.testador) {  // { testador: true } = campo para escrever com a fonte Cosmo
      container.appendChild(criarTestador(en));
      return;
    }
    if (item.olho) {  // { olho: 'texto', olho_en } = citação grande no meio da galeria
      const olho = document.createElement('blockquote');
      olho.className = 'exp-olho';
      olho.textContent = en && item.olho_en ? item.olho_en : item.olho;
      container.appendChild(olho);
      return;
    }
    const linha = document.createElement('div');
    linha.className = Array.isArray(item) ? 'exp-linha exp-par' : 'exp-linha';
    if (item.arredondada) linha.classList.add('exp-arredondada');
    if (item.par) linha.classList.add('exp-par-alinhado');
    if (item.menor || item.largura) {
      linha.classList.add('exp-menor');
      if (item.largura) {
        linha.classList.add('exp-largura');
        linha.style.setProperty('--largura', item.largura + '%');
      }
    }
    const velocidade = item.velocidade;  // { src, velocidade: 1.2 } = vídeo tocando mais rápido
    if (item.par || item.src) item = item.par || item.src;
    [].concat(item).forEach(src => {
      if (src.endsWith('.mp4')) {
        const video = document.createElement('video');
        video.dataset.src = src;  // só baixa quando chega perto da tela (observadorVideos)
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'metadata';
        observadorVideos.observe(video);
        if (velocidade) {
          video.dataset.velocidade = velocidade;
          const acelerar = () => { video.defaultPlaybackRate = video.playbackRate = velocidade; };
          acelerar();
          video.addEventListener('loadedmetadata', acelerar);
          video.addEventListener('play', acelerar);
        }
        // controles (pausar, barra de tempo) só aparecem com o mouse em cima; no celular, ao tocar
        video.addEventListener('mouseenter', () => { video.controls = true; });
        video.addEventListener('mouseleave', () => { video.controls = false; });
        video.addEventListener('touchstart', () => { video.controls = true; }, { passive: true });
        // clique amplia (como as fotos); cliques na barra de controles embaixo continuam funcionando
        video.dataset.arquivo = new URL(src, location.href).href;
        video.addEventListener('click', e => {
          const r = video.getBoundingClientRect();
          if (video.controls && e.clientY > r.bottom - 48) return;
          e.preventDefault();
          abrirLightbox(video);
        });
        // na dupla alinhada, cada item cresce na proporção do seu formato → alturas iguais
        video.addEventListener('loadedmetadata', () => {
          video.style.flexGrow = video.videoWidth / video.videoHeight;
        });
        linha.appendChild(video);
        return;
      }
      const img = document.createElement('img');
      img.src = src;
      img.alt = p.titulo;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('click', () => abrirLightbox(img));
      img.addEventListener('load', () => {
        img.style.flexGrow = img.naturalWidth / img.naturalHeight;
        reavaliarVideos();
      });
      linha.appendChild(img);
    });
    if (sequencia) encadearVideos([...linha.querySelectorAll('video')]);
    if (legenda) {
      // { ..., legenda } = as imagens com um texto curto à direita, alinhado embaixo
      const bloco = document.createElement('div');
      bloco.className = 'exp-com-legenda';
      const texto = document.createElement('p');
      texto.className = 'exp-legenda';
      texto.textContent = legenda;
      bloco.append(linha, texto);
      container.appendChild(bloco);
      return;
    }
    container.appendChild(linha);
  });

  const total = projetos.length;
  const anterior = projetos[(projetoAtualIndex - 1 + total) % total];
  const proximo = projetos[(projetoAtualIndex + 1) % total];
  document.getElementById('exp-anterior').textContent = anterior.titulo;
  document.getElementById('exp-proximo').textContent = proximo.titulo;
  document.getElementById('exp-link-anterior').href = BASE + '/' + slugDoProjeto(anterior);
  document.getElementById('exp-link-proximo').href = BASE + '/' + slugDoProjeto(proximo);

  // a seção só fica visível depois do mostrarPagina, então o leitor mede o espaço no próximo frame
  requestAnimationFrame(iniciarRevista);
  requestAnimationFrame(prepararOlhos);
}

/* ── CARROSSEL ── posts lado a lado, com a borda arredondada. Arrasta com o mouse (ou o dedo,
   ou o trackpad) e, ao soltar, encaixa no post mais próximo. Um clique sem arrastar amplia o post.
   Os carrosséis começam como uma pilha bagunçada de posts; ao passar o mouse na pilha (ou tocar,
   no celular) ela se espalha na fileira. Os posts solos ({ visiveis: 3 }) já ficam lado a lado. */
// "bagunça" de cada post da pilha: giro (graus) e deslocamento (px); o primeiro fica por cima
const BAGUNCA = [[-3, 0, 0], [7, 28, -10], [-9, -14, 12], [5, 40, 8], [-6, 12, -14], [10, -18, 6], [-8, 32, 14], [4, -8, -8]];
function criarCarrossel(item, titulo) {
  const trilho = document.createElement('div');
  trilho.className = 'exp-carrossel';
  trilho.style.setProperty('--visiveis', item.visiveis || 3.3);  // 3,3 = o próximo post aparece cortado
  const empilhavel = !item.visiveis;
  if (empilhavel) trilho.classList.add('arrastavel', 'empilhado');
  else trilho.classList.add('baguncado');  // posts solos: lado a lado, mas meio tortos como as pilhas
  let abertoEm = 0;
  let segurandoAgora = () => false;
  const abrir = () => {
    // no celular o toque também dispara o "mouse em cima": o clique logo depois não amplia o post
    if (Date.now() - abertoEm < 600) return true;
    if (!trilho.classList.contains('empilhado')) return false;
    abertoEm = Date.now();
    // o encaixe (scroll-snap) fica desligado enquanto os posts se espalham, senão ele
    // pularia para o meio do carrossel; depois da animação volta a valer a partir do primeiro post
    trilho.classList.add('abrindo');
    trilho.classList.remove('empilhado');
    trilho.scrollLeft = 0;
    clearTimeout(timerAbrir);
    timerAbrir = setTimeout(() => { trilho.scrollLeft = 0; trilho.classList.remove('abrindo'); }, 1100);
    return true;
  };
  let timerAbrir = 0;
  // o mouse saindo do carrossel junta os posts de novo na pilha (no celular ele fica aberto)
  const fechar = () => {
    if (trilho.classList.contains('empilhado') || trilho.classList.contains('segurando')) return;
    clearTimeout(timerAbrir);
    trilho.classList.add('abrindo');  // sem encaixe enquanto volta para o começo
    trilho.scrollLeft = 0;
    trilho.classList.add('empilhado');
  };
  item.carrossel.forEach((src, i) => {
    const img = document.createElement('img');
    const [giro, dx, dy] = BAGUNCA[i % BAGUNCA.length];
    img.style.setProperty('--i', i);
    img.style.setProperty('--giro', giro + 'deg');
    img.style.setProperty('--dx', dx + 'px');
    img.style.setProperty('--dy', dy + 'px');
    img.style.zIndex = item.carrossel.length - i;
    img.src = src;
    img.alt = titulo;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('click', e => {
      if (trilho.dataset.arrastou === '1') { e.preventDefault(); return; }
      if (abrir()) return;  // na pilha, o primeiro toque só espalha os posts
      abrirLightbox(img);
    });
    trilho.appendChild(img);
  });
  // o mouse passando pelo post de cima da pilha espalha o carrossel
  if (empilhavel && matchMedia('(hover: hover)').matches) {
    trilho.firstChild.addEventListener('mouseenter', abrir);
    trilho.addEventListener('mouseleave', () => { if (!segurandoAgora()) fechar(); });
  }
  if (!item.visiveis) {
    // trackpad: um gesto mais para o lado do que para baixo fica com o carrossel
    // (sem isso a rolagem suave da página pegaria o gesto e o carrossel não andaria)
    trilho.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation();
    }, { passive: true });
    let inicioX = 0, inicioScroll = 0, segurando = false;
    trilho.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || trilho.classList.contains('empilhado')) return;
      segurando = true;
      trilho.dataset.arrastou = '0';
      inicioX = e.clientX;
      inicioScroll = trilho.scrollLeft;
    });
    addEventListener('pointermove', e => {
      if (!segurando) return;
      const dx = e.clientX - inicioX;
      // só vira "arrastar" depois de andar um pouco: um clique parado continua ampliando o post
      if (Math.abs(dx) > 5 && trilho.dataset.arrastou !== '1') {
        trilho.dataset.arrastou = '1';
        trilho.classList.add('segurando');
      }
      if (trilho.dataset.arrastou === '1') trilho.scrollLeft = inicioScroll - dx;
    });
    addEventListener('pointerup', e => {
      if (!segurando) return;
      segurando = false;
      trilho.classList.remove('segurando');  // o scroll-snap volta e encaixa no post mais próximo
      // soltou o arraste já fora do carrossel: aí sim ele volta para a pilha
      const alvo = document.elementFromPoint(e.clientX, e.clientY);
      if (!alvo || !trilho.contains(alvo)) fechar();
    });
    segurandoAgora = () => segurando;
  }
  return trilho;
}

/* imagem ou vídeo + robô 3D lado a lado, com a mesma altura. O visualizador (rebot3d.js, com three.js)
   só é baixado quando esta linha aparece, então as outras páginas não ficam mais pesadas. */
function criarLinhaRobo(item, titulo, en) {
  const linha = document.createElement('div');
  linha.className = 'exp-linha-robo';
  if (item.proporcao) linha.style.setProperty('--prop', item.proporcao);
  if (item.largura) {  // sozinho, num painel horizontal com a largura pedida
    linha.classList.add('exp-robo-solo', 'exp-menor', 'exp-largura');
    linha.style.setProperty('--largura', item.largura + '%');
  }
  let midia = null;
  if (item.video) {
    midia = document.createElement('video');
    midia.dataset.src = item.video;
    midia.muted = true; midia.loop = true; midia.playsInline = true; midia.preload = 'metadata';
    midia.dataset.arquivo = new URL(item.video, location.href).href;
    observadorVideos.observe(midia);
  } else if (item.imagem) {
    midia = document.createElement('img');
    midia.src = item.imagem; midia.loading = 'lazy'; midia.alt = titulo;
  }
  const caixa = document.createElement('div');
  caixa.className = 'robo3d';
  if (midia) {
    midia.addEventListener('click', () => abrirLightbox(midia));
    linha.append(midia);
  }
  linha.append(caixa);
  new IntersectionObserver((entradas, obs) => {
    if (!entradas[0].isIntersecting) return;
    obs.disconnect();
    import('./rebot3d.js?v=5').then(m => m.criarRobo3D(caixa, {
      glb: item.robo3d,
      rotulos: en
        ? { montar: 'Assemble', explodir: 'Explode', aria: 'Assemble and explode the robot' }
        : { montar: 'Montar', explodir: 'Explodir', aria: 'Montar e explodir o robô' }
    })).catch(e => { console.error(e); caixa.classList.add('erro'); });
  }, { rootMargin: '300px' }).observe(caixa);
  return linha;
}

function alternarAbout() {
  const secao = document.getElementById('projeto-expandido');
  const aberto = secao.classList.toggle('about-aberto');
  secao.querySelector('.exp-about-icone').textContent = aberto ? '×' : '+';
  sincronizarAbout();
}

/* O texto do "Sobre o projeto" fica parado ao lado das imagens numa caixa da altura da tela.
   Quando ele é maior que a caixa, rola junto com a página: no fim das imagens o texto também
   chegou ao fim, e o Ano, Orientação, Créditos etc. aparecem. Se a página quase não tem o que
   rolar, a rodinha do mouse em cima do texto rola a própria caixa. */
function sincronizarAbout() {
  const caixa = document.querySelector('.exp-about-inner');
  const corpo = document.getElementById('exp-corpo');
  if (!caixa || !corpo || getComputedStyle(caixa).position !== 'sticky') return;
  const sobra = caixa.scrollHeight - caixa.clientHeight;  // quanto do texto não cabe
  const r = corpo.getBoundingClientRect();
  const percurso = r.height - caixa.clientHeight;          // quanto a caixa anda grudada na tela
  if (percurso < 200) {
    caixa.setAttribute('data-lenis-prevent', '');
    return;
  }
  caixa.removeAttribute('data-lenis-prevent');
  if (sobra <= 0) return;
  const progresso = Math.min(1, Math.max(0, (72 - r.top) / percurso));
  caixa.scrollTop = progresso * sobra;
}
window.addEventListener('scroll', sincronizarAbout, { passive: true });
window.addEventListener('resize', sincronizarAbout);

// avisa o leitor da revista quando a coluna de imagens muda de largura
document.getElementById('exp-corpo').addEventListener('transitionend', e => {
  if (e.target.id === 'exp-corpo' && revistaFlip) window.dispatchEvent(new Event('resize'));
});

/* ── LEITOR DA REVISTA (StPageFlip) ── */
let revistaFlip = null;
let revistaConfig = null;
let revistaImgs = [];

const ICONE_TELA_CHEIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6"/></svg>';
const ICONE_FECHAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

function irParaPaginaRevista(valor) {
  if (!revistaFlip) return;
  revistaFlip.turnToPage(Number(valor));
  atualizarRevista();
}

function criarRevista(item) {
  revistaConfig = item;
  const en = idioma === 'en';
  const el = document.createElement('div');
  el.className = 'exp-revista';
  el.id = 'exp-revista';
  el.innerHTML = `
    <div class="revista-palco">
      <div class="revista-livro" id="revista-livro">
        ${Array.from({ length: item.paginas }, (_, i) =>
          `<div class="revista-pagina"><img data-src="${item.revista}/pagina-${String(i + 1).padStart(3, '0')}.jpg" alt="${en ? 'Page' : 'Página'} ${i + 1}" draggable="false"></div>`
        ).join('')}
      </div>
    </div>
    <div class="revista-controles">
      <button class="revista-btn" onclick="revistaFlip && revistaFlip.flipPrev()" aria-label="${en ? 'Previous page' : 'Página anterior'}">←</button>
      <span class="revista-contador" id="revista-contador"></span>
      <input type="range" class="revista-progresso" id="revista-progresso" min="0" max="${item.paginas - 1}" value="0"
        oninput="irParaPaginaRevista(this.value)" aria-label="${en ? 'Go to page' : 'Ir para a página'}">
      <button class="revista-btn" onclick="revistaFlip && revistaFlip.flipNext()" aria-label="${en ? 'Next page' : 'Próxima página'}">→</button>
      <button class="revista-btn revista-tela-cheia" onclick="alternarTelaCheiaRevista()" aria-label="${en ? 'Fullscreen' : 'Tela cheia'}">${ICONE_TELA_CHEIA}</button>
    </div>
    <p class="revista-dica">${en ? 'Click or drag the corners to flip through' : 'Clique ou arraste os cantos para folhear'}</p>`;
  return el;
}

function iniciarRevista() {
  const livro = document.getElementById('revista-livro');
  if (!livro || revistaFlip || typeof St === 'undefined') return;
  const [w, h] = revistaConfig.tamanho;
  // guarda a ordem original: o leitor reorganiza as páginas no DOM
  revistaImgs = [...livro.querySelectorAll('img')];

  revistaFlip = new St.PageFlip(livro, {
    width: w,
    height: h,
    size: 'stretch',
    // sempre página dupla, inclusive no celular (usePortrait: false)
    minWidth: 100,
    maxWidth: w * 2,
    minHeight: 100 * h / w,
    maxHeight: h * 2,
    showCover: true,
    usePortrait: false,
    mobileScrollSupport: true,
    maxShadowOpacity: 0.4,
    flippingTime: 800
  });
  revistaFlip.loadFromHTML(livro.querySelectorAll('.revista-pagina'));
  revistaFlip.on('flip', atualizarRevista);
  revistaFlip.on('changeOrientation', atualizarRevista);
  atualizarRevista();
}

function destruirRevista() {
  document.body.style.overflow = '';
  if (revistaFlip) {
    revistaFlip.destroy();
    revistaFlip = null;
  }
}

// carrega só as páginas perto da atual e atualiza o contador
function atualizarRevista() {
  if (!revistaFlip) return;
  const i = revistaFlip.getCurrentPageIndex();
  const total = revistaFlip.getPageCount();
  const en = idioma === 'en';

  revistaImgs.forEach((img, n) => {
    if (img.dataset.src && n >= i - 4 && n <= i + 8) {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    }
  });

  let texto;
  if (i === 0) texto = en ? 'Cover' : 'Capa';
  else if (i === total - 1) texto = en ? 'Back cover' : 'Contracapa';
  else if (revistaFlip.getOrientation() === 'landscape') texto = `${i + 1}–${i + 2}`;
  else texto = `${i + 1}`;
  document.getElementById('revista-contador').textContent = `${texto} / ${total}`;
  document.getElementById('revista-progresso').value = i;
}

// "tela cheia" feita com CSS (cobre a janela toda), funciona em qualquer navegador
function alternarTelaCheiaRevista(forcarFechar) {
  const el = document.getElementById('exp-revista');
  if (!el) return;
  const cheia = forcarFechar ? false : !el.classList.contains('revista-cheia');
  el.classList.toggle('revista-cheia', cheia);
  document.body.style.overflow = cheia ? 'hidden' : '';
  const en = idioma === 'en';
  const btn = el.querySelector('.revista-tela-cheia');
  btn.innerHTML = cheia ? ICONE_FECHAR : ICONE_TELA_CHEIA;
  btn.setAttribute('aria-label', cheia ? (en ? 'Close' : 'Fechar') : (en ? 'Fullscreen' : 'Tela cheia'));
  window.dispatchEvent(new Event('resize'));
}

document.addEventListener('keydown', e => {
  if (!revistaFlip || document.getElementById('lightbox').classList.contains('ativo')) return;
  if (!document.getElementById('projeto-expandido').classList.contains('ativa')) return;
  if (e.key === 'Escape') alternarTelaCheiaRevista(true);
  if (e.key === 'ArrowRight') revistaFlip.flipNext();
  if (e.key === 'ArrowLeft') revistaFlip.flipPrev();
});

/* ── LIGHTBOX ──
   Ao ampliar uma foto ou vídeo do projeto, as setas (ou ← → no teclado, ou arrastar no celular)
   passam pelas outras fotos e vídeos do mesmo projeto, na ordem da página.
   O slider de antes/depois e a revista folheável ficam de fora. */
let lightboxItens = [];
let lightboxIndice = 0;

function arquivoDe(el) {
  return el.tagName === 'VIDEO' ? el.dataset.arquivo : el.src;
}

function abrirLightbox(el) {
  lightboxItens = [...document.querySelectorAll('#exp-imagens .exp-linha > img, #exp-imagens .exp-linha > video, #exp-imagens .exp-carrossel > img, #exp-imagens .exp-linha-robo > video, #exp-imagens .exp-linha-robo > img')].map(arquivoDe);
  lightboxIndice = Math.max(0, lightboxItens.indexOf(arquivoDe(el)));
  const lb = document.getElementById('lightbox');
  lb.classList.toggle('unica', lightboxItens.length < 2);
  mostrarLightbox();
  lb.classList.add('ativo');
  if (lenis) lenis.stop();
}

function mostrarLightbox() {
  const arquivo = lightboxItens[lightboxIndice];
  const img = document.getElementById('lightbox-img');
  const video = document.getElementById('lightbox-video');
  const eVideo = /\.mp4(\?|$)/.test(arquivo);
  img.hidden = eVideo;
  video.hidden = !eVideo;
  if (eVideo) {
    img.removeAttribute('src');
    if (video.src !== arquivo) video.src = arquivo;
    // mesma velocidade do vídeo na página (ex.: ponto de ônibus do Emilie em 1.2x)
    const original = [...document.querySelectorAll('#exp-imagens video[data-velocidade]')].find(v => v.dataset.arquivo === arquivo);
    video.defaultPlaybackRate = video.playbackRate = original ? Number(original.dataset.velocidade) : 1;
    video.play().catch(() => {});
  } else {
    video.pause();
    video.removeAttribute('src'); video.load();
    img.src = arquivo;
  }
  document.getElementById('lightbox-contador').textContent = `${lightboxIndice + 1} / ${lightboxItens.length}`;
  // já baixa a próxima foto para a troca ser instantânea
  const prox = lightboxItens[(lightboxIndice + 1) % lightboxItens.length];
  if (prox && !/\.mp4(\?|$)/.test(prox)) new Image().src = prox;
}

function passarLightbox(direcao) {
  if (lightboxItens.length < 2) return;
  lightboxIndice = (lightboxIndice + direcao + lightboxItens.length) % lightboxItens.length;
  mostrarLightbox();
}

// no celular: arrastar para o lado passa a foto
(function () {
  const lb = document.getElementById('lightbox');
  let x0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) { passarLightbox(dx < 0 ? 1 : -1); lb.dataset.arrastou = '1'; }
  });
  // um arraste não deve fechar o lightbox (o toque também gera um clique)
  lb.addEventListener('click', e => {
    if (lb.dataset.arrastou) { delete lb.dataset.arrastou; e.stopImmediatePropagation(); }
  }, true);
})();

function fecharLightbox() {
  document.getElementById('lightbox').classList.remove('ativo');
  if (lenis) lenis.start();
  const video = document.getElementById('lightbox-video');
  video.pause();
  video.removeAttribute('src'); video.load();
}

/* ── CURRÍCULO ──
   estados: 'escondido' (fora da tela), 'ponta' (só a pontinha embaixo), 'aberto' (no centro).
   A palavra "Currículo" mostra/esconde a ponta. Na ponta: passar o mouse levanta um pouco;
   arrastar para cima (ou clicar) traz para o centro, onde os links ficam clicáveis. */
const PONTA = 56, PONTA_HOVER = 150;
let cvEstado = 'escondido';

function cvPosicao(estado, hover) {
  const cv = document.getElementById('curriculo');
  if (estado === 'aberto') return (innerHeight - cv.offsetHeight) / 2;
  if (estado === 'ponta') return innerHeight - (hover ? PONTA_HOVER : PONTA);
  return innerHeight + 40;
}

// capas em vídeo da aba Projetos: cada uma só baixa quando está chegando perto da tela
const observadorCapas = new IntersectionObserver(entradas => {
  entradas.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return;
    observadorCapas.unobserve(v);
    if (v.dataset.src) { v.src = v.dataset.src; v.removeAttribute('data-src'); }
  });
}, { rootMargin: '600px 0px' });

// troca data-src por src (arquivos que só devem baixar quando forem usados)
function carregarAdiados(raiz) {
  raiz.querySelectorAll('[data-src]').forEach(el => {
    el.src = el.dataset.src;
    el.removeAttribute('data-src');
  });
}

function cvIr(estado) {
  const cv = document.getElementById('curriculo');
  if (estado !== 'escondido') carregarAdiados(cv);
  cvEstado = estado;
  cv.classList.toggle('aberto', estado === 'aberto');
  cv.style.setProperty('--y', cvPosicao(estado) + 'px');
}

// palavra "Currículo": escondido → ponta → escondido; se estiver aberto, volta para a ponta
function abrirCurriculo() { cvIr(cvEstado === 'escondido' ? 'ponta' : cvEstado === 'ponta' ? 'escondido' : 'ponta'); }

function fecharCurriculo() {
  if (cvEstado === 'aberto') cvIr('ponta');
}

(function () {
  const cv = document.getElementById('curriculo');
  let inicioY = 0, inicioPos = 0, arrastou = false, segurando = false;

  cv.addEventListener('mouseenter', () => { if (cvEstado === 'ponta' && !segurando) cv.style.setProperty('--y', cvPosicao('ponta', true) + 'px'); });
  cv.addEventListener('mouseleave', () => { if (cvEstado === 'ponta' && !segurando) cv.style.setProperty('--y', cvPosicao('ponta') + 'px'); });

  cv.addEventListener('pointerdown', e => {
    if (cvEstado === 'escondido') return;
    if (cvEstado === 'aberto' && e.target.closest('.cv-link, .cv-baixar')) return;  // deixa o link funcionar
    segurando = true; arrastou = false;
    inicioY = e.clientY;
    inicioPos = parseFloat(getComputedStyle(cv).getPropertyValue('--y')) || cvPosicao(cvEstado);
    cv.setPointerCapture(e.pointerId);
    cv.classList.add('arrastando');
  });

  cv.addEventListener('pointermove', e => {
    if (!segurando) return;
    const dy = e.clientY - inicioY;
    if (Math.abs(dy) > 4) arrastou = true;
    const topo = cvPosicao('aberto'), base = cvPosicao('ponta');
    cv.style.setProperty('--y', Math.min(base, Math.max(topo, inicioPos + dy)) + 'px');
  });

  cv.addEventListener('pointerup', e => {
    if (!segurando) return;
    segurando = false;
    cv.classList.remove('arrastando');
    const dy = e.clientY - inicioY;
    if (cvEstado === 'ponta') cvIr(!arrastou || dy < -60 ? 'aberto' : 'ponta');   // clique ou puxou para cima
    else cvIr(arrastou && dy > 80 ? 'ponta' : 'aberto');                          // puxou para baixo = guarda
  });

  // clique fora da folha aberta guarda de volta
  document.addEventListener('pointerdown', e => {
    if (cvEstado === 'aberto' && !cv.contains(e.target) && !e.target.closest('.cv-btn')) fecharCurriculo();
  });

  addEventListener('resize', () => cv.style.setProperty('--y', cvPosicao(cvEstado) + 'px'));
  cv.querySelector('img').addEventListener('load', () => cv.style.setProperty('--y', cvPosicao(cvEstado) + 'px'));
})();

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { fecharLightbox(); fecharCurriculo(); }
  if (document.getElementById('lightbox').classList.contains('ativo')) {
    if (e.key === 'ArrowRight') passarLightbox(1);
    if (e.key === 'ArrowLeft') passarLightbox(-1);
  }
});

function navegarProjeto(direcao) {
  projetoAtualIndex = (projetoAtualIndex + direcao + projetos.length) % projetos.length;
  exibirProjetoAtual();
}

/* ── MODO NOTURNO ──
   O botão ao lado do ENG liga/desliga a classe .escuro no body (cores no fim do style.css).
   A escolha fica salva neste navegador (localStorage) para as próximas visitas. */
function alternarModo() {
  const escuro = document.body.classList.toggle('escuro');
  try { localStorage.setItem('modo', escuro ? 'escuro' : 'claro'); } catch (e) {}
  atualizarBotaoModo();
}

function atualizarBotaoModo() {
  const escuro = document.body.classList.contains('escuro');
  const rotulo = escuro ? (idioma === 'en' ? 'Light mode' : 'Modo claro') : (idioma === 'en' ? 'Dark mode' : 'Modo noturno');
  const btn = document.getElementById('modo-btn');
  if (!btn) return;  // botão escondido por enquanto
  btn.setAttribute('aria-label', rotulo);
  btn.title = rotulo;
}

let idioma = 'pt';

function alternarIdioma() {
  idioma = idioma === 'pt' ? 'en' : 'pt';
  const btn = event.target;
  btn.textContent = idioma === 'pt' ? 'ENG' : 'PT-BR';

  document.querySelectorAll('[data-pt][data-en]').forEach(el => {
    const texto = idioma === 'pt' ? el.dataset.pt : el.dataset.en;
    el.innerHTML = texto;
  });
  // textos de exemplo dentro dos campos (placeholder) também mudam de língua
  document.querySelectorAll('[data-pt-ph]').forEach(el => {
    el.placeholder = idioma === 'pt' ? el.dataset.ptPh : el.dataset.enPh;
  });
  ajustarLacunas();

  if (document.getElementById('projeto-expandido').classList.contains('ativa')) {
    renderizarExpandido();
  }
  atualizarBotaoModo();
}

/* ── CONTATO ──
   A mensagem é uma frase com lacunas. Cada lacuna cresce com o que a pessoa digita.
   "Enviar" abre o programa de e-mail da pessoa com tudo já escrito para sophiarp13@gmail.com
   (o site não tem servidor, então o envio de verdade sai do e-mail de quem escreve). */
const EMAIL_CONTATO = 'sophiarp13@gmail.com';
const medidor = document.createElement('span');
medidor.className = 'lacuna-medidor';
document.getElementById('contato-form').appendChild(medidor);

function ajustarLacuna(el) {
  const texto = el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : (el.value || el.placeholder);
  medidor.textContent = texto;
  el.style.width = (medidor.offsetWidth + (el.tagName === 'SELECT' ? 44 : 16)) + 'px';
}

function ajustarLacunas() {
  document.querySelectorAll('#contato .lacuna').forEach(ajustarLacuna);
}
// o tamanho da letra muda com a largura da janela, então a largura das lacunas também
addEventListener('resize', () => { if (document.getElementById('contato').classList.contains('ativa')) ajustarLacunas(); });

(function () {
  const form = document.getElementById('contato-form');
  const aviso = document.getElementById('contato-aviso');
  form.querySelectorAll('.lacuna').forEach(el => {
    el.addEventListener('input', () => { ajustarLacuna(el); el.classList.remove('faltando'); });
    el.addEventListener('change', () => ajustarLacuna(el));
  });
  document.getElementById('contato-mais').addEventListener('click', () => {
    const det = form.querySelector('.contato-detalhes');
    det.hidden = false;
    document.getElementById('contato-mais').hidden = true;
    det.focus();
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), email = form.email.value.trim();
    const faltam = [];
    if (!nome) faltam.push(form.nome);
    if (!email || !form.email.checkValidity()) faltam.push(form.email);
    faltam.forEach(el => el.classList.add('faltando'));
    if (faltam.length) {
      aviso.textContent = idioma === 'en' ? 'Fill in your name and a valid e-mail.' : 'Preencha seu nome e um e-mail válido.';
      faltam[0].focus();
      return;
    }
    const lugar = form.lugar.value.trim();
    const assunto = form.assunto.value ? form.assunto.options[form.assunto.selectedIndex].text : '';
    // monta o texto da frase com o que foi preenchido (lê os campos originais: a cópia não guarda a opção escolhida)
    const original = form.querySelector('.contato-frase');
    const valores = [...original.querySelectorAll('input, select')].map(el =>
      el.tagName === 'SELECT' ? (el.value ? el.options[el.selectedIndex].text : '—') : (el.value.trim() || '—'));
    const frase = original.cloneNode(true);
    frase.querySelectorAll('input, select').forEach((el, i) => el.replaceWith(document.createTextNode(valores[i])));
    let corpo = frase.textContent.replace(/\s+/g, ' ').replace(/\s([,.])/g, '$1').trim();
    if (form.detalhes.value.trim()) corpo += '\n\n' + form.detalhes.value.trim();
    const titulo = (idioma === 'en' ? 'Portfolio contact' : 'Contato pelo portfólio') + ' — ' + nome + (lugar ? ' (' + lugar + ')' : '') + (assunto ? ': ' + assunto : '');
    location.href = 'mailto:' + EMAIL_CONTATO + '?subject=' + encodeURIComponent(titulo) + '&body=' + encodeURIComponent(corpo);
    aviso.textContent = idioma === 'en'
      ? 'Your e-mail app should open with the message ready. Just hit send!'
      : 'Seu e-mail deve abrir com a mensagem pronta. É só enviar!';
  });
})();

/* ── CURSOR ── um círculo rosa substitui a seta do mouse e a persegue (com atraso suave) */
// projetos em que o cursor vira um desenho (os desenhos estão no index.html)
// nova identidade: o cursor é sempre a bolinha com contorno, nas cores da dupla sorteada
// (os desenhos de cada projeto e o coração do Sobre mim ficaram só no site principal)
const CURSOR_DO_PROJETO = {};
(function () {
  const bolinha = document.getElementById('cursor-bolinha');
  if (!bolinha || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.documentElement.classList.add('cursor-proprio');  // esconde a seta: a bolinha é o cursor
  let alvoX = -100, alvoY = -100, x = -100, y = -100;
  addEventListener('mousemove', e => {
    alvoX = e.clientX; alvoY = e.clientY;
    if (!bolinha.classList.contains('ativa')) { x = alvoX; y = alvoY; bolinha.classList.add('ativa'); }
    const alvo = e.target instanceof Element ? e.target : document.body;
    // no robô 3D a bolinha some e volta a seta normal, para arrastar a barra e girar com precisão
    bolinha.classList.toggle('escondida', !!alvo.closest('.robo3d'));
    bolinha.classList.toggle('sobre-link', !!alvo.closest('a, button, .projeto-card, .exp-linha img, .exp-linha video, .exp-carrossel img, select, input[type=range]'));
    // na Revista ++ o cursor vira o "+" e no SePosicione vira as formas:
    // em cima do card deles na aba Projetos e em toda a página do projeto
    const card = alvo.closest('a.projeto-card');
    const dentro = document.getElementById('projeto-expandido').classList.contains('ativa') && projetos[projetoAtualIndex].id;
    const projeto = card ? card.getAttribute('href').split('/').pop() : (dentro || '');
    // em cima da foto do Sobre mim a bolinha vira um coração
    const modoAtual = CURSOR_DO_PROJETO[projeto];
    // a bolinha veste a dupla do projeto embaixo do mouse (card ou página do projeto);
    // fora deles, volta para a dupla sorteada da visita
    const pDoCursor = projeto && projetos.find(p => slugDoProjeto(p) === projeto || p.id === projeto);
    const parCursor = pDoCursor ? parDoProjeto(pDoCursor) : PAR_DA_VISITA;
    bolinha.style.setProperty('--cursor-pri', parCursor[0]);
    bolinha.style.setProperty('--cursor-sec', parCursor[1]);
    new Set([...Object.values(CURSOR_DO_PROJETO), 'modo-coracao']).forEach(modo => bolinha.classList.toggle(modo, modo === modoAtual));
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => bolinha.classList.remove('ativa'));
  (function seguir() {
    // como agora ela é o próprio cursor, o atraso é bem pequeno
    x += (alvoX - x) * 0.45;
    y += (alvoY - y) * 0.45;
    bolinha.style.transform = `translate(${x}px, ${y}px)`;
    requestAnimationFrame(seguir);
  })();
})();

atualizarBotaoModo();

// abre a página do endereço atual (ou do ?p= que o 404.html mandou)
(function () {
  const pedido = new URLSearchParams(location.search).get('p');
  if (pedido) history.replaceState(null, '', pedido);
  restaurandoHistorico = true;
  abrirRota(location.pathname);
  restaurandoHistorico = false;
})();

// títulos dos cards da aba Projetos grifados com a dupla de cada projeto
document.querySelectorAll('a.projeto-card').forEach(card => {
  const nome = card.getAttribute('href').split('/').pop();
  const p = projetos.find(p => slugDoProjeto(p) === nome || p.id === nome);
  const titulo = card.querySelector('.card-titulo');
  if (!p || !titulo) return;
  titulo.innerHTML = `<span class="grifo">${titulo.innerHTML}</span>`;
  pintarComPar(card, parDoProjeto(p));
});

// home: passar o mouse no "Sophia" troca a dupla de cores dele (só dele; o S do menu fica como está)
(function () {
  const logo = document.querySelector('.home-logo');
  const home = document.getElementById('home');
  if (!logo) return;
  let atual = PARES.indexOf(PAR_DA_VISITA);
  logo.addEventListener('mouseenter', () => {
    let i = Math.floor(Math.random() * (PARES.length - 1));
    if (i >= atual) i++;  // sempre uma dupla diferente da que está na tela
    atual = i;
    // as cores ficam na home inteira: o fundo clarinho acompanha o logo
    home.style.setProperty('--cor-pri', PARES[i][0]);
    home.style.setProperty('--cor-sec', PARES[i][1]);
  });
})();

// favicon: o S com contorno, nas cores da dupla sorteada desta visita
(function () {
  const s = document.querySelector('nav .logo-s');
  const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!s || !link) return;
  const [, , w, h] = s.getAttribute('viewBox').split(/[ ,]+/).map(Number);
  const lado = Math.max(w, h);
  const desenho = s.innerHTML
    .replaceAll('class="cor-pri"', `fill="${PAR_DA_VISITA[0]}"`)
    .replaceAll('class="cor-sec"', `fill="${PAR_DA_VISITA[1]}"`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-(lado - w) / 2} ${-(lado - h) / 2} ${lado} ${lado}">${desenho}</svg>`;
  link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
})();
