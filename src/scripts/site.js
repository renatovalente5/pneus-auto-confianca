/* Pneus Auto-Confiança — o comportamento do site. Sem bibliotecas; tudo funciona (pior) sem JavaScript. */
(function () {
  'use strict';
  var d = document, h = d.documentElement;

  // ---------- cabeçalho: sombra ao descer; botão do WhatsApp depois do primeiro ecrã ----------
  // O botão do WhatsApp e a barra das propostas (só na pré-visualização) estão fixos em baixo e saem quando chega o
  // rodapé, para não taparem a última linha dele: assim o rodapé não precisa de espaço vazio por baixo.
  var topo = d.querySelector('[data-topo]');
  var flutuante = d.querySelector('[data-flutuante]');
  var rodape = d.querySelector('.rodape');
  var legal = d.querySelector('.rodape__legal');
  var barra = d.querySelector('.propostas');
  function aoRolar() {
    var y = window.scrollY || 0, alto = window.innerHeight;
    if (topo) topo.classList.toggle('topo--descido', y > 8);
    if (flutuante) {
      // o rodapé (que já tem o WhatsApp) chegou à altura do botão
      var chegou = rodape && rodape.getBoundingClientRect().top < alto - (parseFloat(getComputedStyle(flutuante).bottom) || 0);
      flutuante.classList.toggle('flutuante--visivel', y > 360 && !h.classList.contains('menu-aberto') && !chegou);
    }
    if (barra && legal) {
      var r = legal.getBoundingClientRect();
      barra.classList.toggle('propostas--escondida', r.top < alto);
    }
  }
  addEventListener('scroll', aoRolar, { passive: true });
  addEventListener('resize', aoRolar);
  // a página pode mudar de altura sem se rolar (os filtros dos trabalhos, por exemplo)
  if ('ResizeObserver' in window) new ResizeObserver(function () { aoRolar(); }).observe(d.body);
  aoRolar();

  // ---------- menu do telemóvel ----------
  var menu = d.querySelector('[data-menu]');
  var botaoMenu = d.querySelector('[data-menu-botao]');
  function fecharMenu(focar) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    h.classList.remove('menu-aberto');
    botaoMenu.setAttribute('aria-expanded', 'false');
    d.querySelector('[data-menu-rotulo]').textContent = 'Abrir o menu';
    if (focar) botaoMenu.focus();
    aoRolar();
  }
  if (menu && botaoMenu) {
    botaoMenu.addEventListener('click', function () {
      if (!menu.hidden) return fecharMenu(false);
      menu.hidden = false;
      h.classList.add('menu-aberto');
      botaoMenu.setAttribute('aria-expanded', 'true');
      d.querySelector('[data-menu-rotulo]').textContent = 'Fechar o menu';
      var primeiro = menu.querySelector('a');
      if (primeiro) primeiro.focus();
      aoRolar();
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) fecharMenu(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharMenu(true); });
    matchMedia('(min-width: 1000px)').addEventListener('change', function (m) { if (m.matches) fecharMenu(false); });
  }

  // ---------- aberto agora? (hora de Lisboa) ----------
  var CODIGOS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  var NOMES = { Mo: 'segunda', Tu: 'terça', We: 'quarta', Th: 'quinta', Fr: 'sexta', Sa: 'sábado', Su: 'domingo' };
  function agoraEmLisboa() {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
    return { dia: dia, min: parseInt(p.hour, 10) * 60 + parseInt(p.minute, 10) };
  }
  var mins = function (t) { var a = t.split(':'); return +a[0] * 60 + +a[1]; };
  var horaBonita = function (t) { return t.replace(/^0/, ''); };
  function turnosDe(horario, codigo) {
    for (var i = 0; i < horario.length; i++) if (horario[i].c.indexOf(codigo) >= 0) return horario[i].t;
    return [];
  }
  function estadoAgora(horario) {
    var a = agoraEmLisboa(), hoje = CODIGOS[a.dia], t = turnosDe(horario, hoje);
    for (var i = 0; i < t.length; i++) {
      if (a.min >= mins(t[i][0]) && a.min < mins(t[i][1])) return { aberto: true, texto: 'Aberto agora · até às ' + horaBonita(t[i][1]) };
      if (a.min < mins(t[i][0])) return { aberto: false, texto: 'Fechado · abre às ' + horaBonita(t[i][0]) };
    }
    for (var k = 1; k <= 7; k++) {
      var c = CODIGOS[(a.dia + k) % 7], tt = turnosDe(horario, c);
      if (tt.length) return { aberto: false, texto: 'Fechado · abre ' + (k === 1 ? 'amanhã' : NOMES[c]) + ' às ' + horaBonita(tt[0][0]) };
    }
    return null;
  }
  d.querySelectorAll('[data-estado]').forEach(function (el) {
    try {
      var e = estadoAgora(JSON.parse(el.getAttribute('data-horario')));
      if (!e) return;
      el.textContent = e.texto;
      el.classList.add(e.aberto ? 'estado--aberto' : 'estado--fechado');
      el.hidden = false;
    } catch (err) { /* sem estado: fica só o horário escrito */ }
  });
  var hojeCodigo = CODIGOS[agoraEmLisboa().dia];
  d.querySelectorAll('tr[data-dias]').forEach(function (tr) {
    if (tr.getAttribute('data-dias').split(' ').indexOf(hojeCodigo) >= 0) { tr.classList.add('hoje'); tr.setAttribute('aria-current', 'date'); }
  });

  // ---------- pedidos para o WhatsApp (a mensagem segue já escrita) ----------
  function abrirWhatsapp(numero, texto) {
    var url = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(texto);
    var w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
  }
  var valor = function (f, n) { var el = f.querySelector('[name="' + n + '"]:checked') || f.querySelector('[name="' + n + '"]'); return el ? String(el.value).trim() : ''; };
  d.querySelectorAll('form[data-medida]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = +valor(f, 'quantos'), tipo = valor(f, 'tipo');
      var medida = valor(f, 'largura') + '/' + valor(f, 'perfil') + ' R' + valor(f, 'jante');
      var qual = tipo === 'novos' ? (q === 1 ? 'novo' : 'novos') : tipo === 'semi-novos' ? (q === 1 ? 'semi-novo' : 'semi-novos') : 'novos ou semi-novos (gostava de ver as duas opções)';
      var texto = 'Olá! Procuro ' + q + (q === 1 ? ' pneu ' : ' pneus ') + medida + ', ' + qual + '. Qual é o preço com a montagem?';
      abrirWhatsapp(f.getAttribute('data-whatsapp'), texto);
    });
  });
  var SERVICOS = { comprar: 'comprar jantes', reparar: 'reparar as jantes', cor: 'mudar a cor das jantes', pincas: 'pintar as pinças dos travões' };
  d.querySelectorAll('form[data-jantes]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = SERVICOS[valor(f, 'servico')] || 'um orçamento de jantes', aro = valor(f, 'aro'), carro = valor(f, 'carro');
      var texto = 'Olá! Queria ' + s + (aro ? ' de ' + aro + '″' : '') + (carro ? ', para um ' + carro : '') + '. Envio fotografias.';
      abrirWhatsapp(f.getAttribute('data-whatsapp'), texto);
    });
  });

  // ---------- a folha de cada trabalho ----------
  var folha = d.querySelector('[data-folha]');
  var ultimoFoco = null;
  function fecharFolha() {
    if (!folha || !folha.open) return;
    folha.close();
    h.classList.remove('folha-aberta');
    if (ultimoFoco) ultimoFoco.focus();
  }
  if (folha && folha.showModal) {
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-trabalho]');
      if (!b) return;
      var modelo = d.querySelector('template[data-trabalho-modelo="' + b.getAttribute('data-trabalho') + '"]');
      if (!modelo) return;
      ultimoFoco = b;
      var alvo = folha.querySelector('[data-folha-conteudo]');
      alvo.innerHTML = '';
      alvo.appendChild(modelo.content.cloneNode(true));
      h.classList.add('folha-aberta');
      folha.showModal();
      folha.querySelector('[data-folha-fechar]').focus();
    });
    folha.addEventListener('click', function (e) { if (e.target === folha || e.target.closest('[data-folha-fechar]')) fecharFolha(); });
    folha.addEventListener('cancel', function (e) { e.preventDefault(); fecharFolha(); });
  }

  // ---------- filtros dos trabalhos ----------
  var filtros = d.querySelector('[data-filtros]');
  if (filtros) {
    filtros.hidden = false;
    filtros.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filtro]');
      if (!b) return;
      var k = b.getAttribute('data-filtro');
      filtros.querySelectorAll('[data-filtro]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      d.querySelectorAll('[data-trabalhos] > li').forEach(function (li) {
        li.hidden = k !== 'todos' && li.getAttribute('data-tipos').split(' ').indexOf(k) < 0;
      });
    });
  }

  // ---------- filas que deslizam: setas no computador ----------
  d.querySelectorAll('[data-fila]').forEach(function (fila) {
    var lista = fila.querySelector('ul'), ant = fila.querySelector('[data-fila-anterior]'), seg = fila.querySelector('[data-fila-seguinte]');
    if (!lista || !ant || !seg) return;
    function passo() { var li = lista.querySelector('li'); return li ? li.getBoundingClientRect().width + 16 : 300; }
    function setas() {
      var max = lista.scrollWidth - lista.clientWidth - 2;
      ant.disabled = lista.scrollLeft <= 2;
      seg.disabled = lista.scrollLeft >= max;
      fila.classList.toggle('fila--cabe', max <= 2);
    }
    ant.addEventListener('click', function () { lista.scrollBy({ left: -passo() * 2, behavior: 'smooth' }); });
    seg.addEventListener('click', function () { lista.scrollBy({ left: passo() * 2, behavior: 'smooth' }); });
    lista.addEventListener('scroll', setas, { passive: true });
    addEventListener('resize', setas);
    setas();
  });

  // ---------- o código do pneu: cada parte explica-se ----------
  d.querySelectorAll('[data-flanco]').forEach(function (fl) {
    fl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-parte]');
      if (!b) return;
      var k = b.getAttribute('data-parte');
      fl.querySelectorAll('[data-parte]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      fl.querySelectorAll('[data-explica]').forEach(function (p) { p.hidden = p.getAttribute('data-explica') !== k; });
    });
  });
})();

/* ——— assinatura-r-digital 1.3.1: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari via-se a cor da página, e a faixa parecia cortada. O Safari pinta essa zona com a cor do que estiver fixo no
   fundo do ecrã, mas não a lê enquanto a página ressalta no fim: por isso a cor entra mal o rodapé lá chega, numa tira de 12 px, e já está certa quando
   a faixa aparece. Por baixo da faixa vai mais um bocado da mesma cor, que só se vê no ressalto. Noutros programas do iPhone, sem essa zona, a tira só
   entra quando a faixa a tapa. O fundo da página não se muda, porque o Safari usa-o também na faixa da hora. Num rodapé em cartão não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-rodape enquanto o rodapé está no ecrã, e assinatura-rd-vista enquanto está a faixa: com a
   primeira sai a barra de compra, com a segunda desviam-se os botões. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var html = document.documentElement, faixa = document.querySelector('.assinatura-rd'), rodape, cedo, tira, cauda, fechada = false, posta = false, pressa = 0, toques, dedo, onde = 0, quando = 0, impulso = 0, largou = 0, calma;
  if (!faixa || !window.IntersectionObserver) return;
  rodape = faixa.closest('footer') || faixa;
  function diz(quem, classe) { new IntersectionObserver(function (es) { html.classList.toggle(classe, es[es.length - 1].isIntersecting); }).observe(quem); }
  diz(rodape, 'assinatura-rd-rodape'); diz(faixa, 'assinatura-rd-vista');
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return;
  cedo = /iPhone.+Version\/(2[6-9]|[3-9]\d)\./.test(navigator.userAgent); // o Safari com a barra por cima da página: desde o iOS 26
  // a cor da faixa tal como se vê: o véu dela por cima do que tiver atrás
  function cor() {
    var soma = [0, 0, 0], falta = 1, e, c, n, k, i;
    for (e = faixa; falta > .001; e = e && e.parentElement) {
      c = e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)';
      n = (c.match(/[\d.]+(?:e-?\d+)?/g) || []).map(Number); k = /^rgb/.test(c) ? 1 : /^color\(srgb /.test(c) ? 255 : 0;
      if (!k || n.length < 3) return '';
      if (n.length < 4) n[3] = 1;
      for (i = 0; i < 3; i++) soma[i] += n[i] * k * n[3] * falta;
      falta *= 1 - n[3];
    }
    return 'rgb(' + soma.map(Math.round).join(', ') + ')';
  }
  // entra na página e sai dela (display), e não só da vista: o Safari só torna a ler quando uma peça fixa entra ou sai
  function por(c) { tira.style.backgroundColor = c; tira.style.display = c ? 'block' : 'none'; }
  function ver() {
    // a faixa tem de fechar a página, de lado a lado. No Safari a tira entra já com 48 px de rodapé: com menos, via-se por baixo dos cantos redondos
    var f = faixa.getBoundingClientRect(), chao = rodape.getBoundingClientRect().top, c,
      fecha = f.bottom + scrollY >= html.scrollHeight - 1 && f.width >= html.clientWidth - 1,
      quer = fecha && (posta && pressa > 0 || (cedo ? chao - pressa * 120 : f.top) <= innerHeight - (cedo ? 48 : 12) + .5); // depois de entrar, fica enquanto a página descer: há notícias mal medidas, e a cor piscava
    if (fecha === fechada && quer === posta) return;
    c = fecha ? cor() : '';
    cauda.style.color = c; cauda.style.display = c ? 'block' : 'none'; // a cauda está sempre posta: a meio de um impulso, o Safari já não a mostrava a tempo
    if (quer !== posta) {
      html.classList.toggle('assinatura-rd-rodape', quer || chao < innerHeight); // já, e não quando o observador avisar: a barra de compra tem de largar o sítio antes de o Safari ler
      por(quer ? c : '');
    }
    fechada = fecha; posta = quer;
  }
  function peca(nome) { var e = document.createElement('i'); e.className = 'assinatura-rd__' + nome; e.setAttribute('aria-hidden', 'true'); return faixa.appendChild(e); }
  tira = peca('tira'); cauda = peca('cauda'); por(''); cauda.style.display = 'none';
  new IntersectionObserver(ver, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(rodape);
  addEventListener('resize', ver);
  // Enquanto encolhe a barra dele, o Safari só diz por onde vai a página de 100 em 100 ms. Num rodapé curto, com um impulso forte, a primeira notícia já
  // vinha do ressalto, tarde demais para ele ler. Por isso conta-se com a pressa do dedo, em px por ms: se o rodapé lá chega antes da notícia seguinte,
  // a cor entra já. Se afinal a página parar antes, sai. Logo depois de levantar o dedo vale a pressa dele: as primeiras notícias ainda vêm atrasadas
  function corre(v) { pressa = Math.max(0, Math.min(v, 12)); ver(); clearTimeout(calma); calma = setTimeout(function () { pressa = 0; if (!toques) dedo = false; ver(); }, 200); }
  addEventListener('scroll', function () {
    var t = performance.now(), v = (scrollY - onde) / Math.max(16, Math.min(t - quando, 100));
    onde = scrollY; quando = t;
    if (dedo && v) corre(t - largou < 200 ? Math.max(v, impulso) : v); else ver();
  }, { passive: true });
  if (cedo) ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (nome, i) {
    addEventListener(nome, function (e) {
      var a;
      if (i < 1) { toques = []; dedo = true; impulso = 0; }
      if (i < 2) { toques = (toques || []).concat([[e.timeStamp, e.touches[0].screenY]]).slice(-4); return; }
      a = toques; toques = null; largou = performance.now();
      if (i < 3 && a && a[1]) impulso = (a[0][1] - a[a.length - 1][1]) / Math.max(16, e.timeStamp - a[0][0]);
      dedo = impulso > .3; // um toque num link não é impulso: o salto que se segue é da própria página
      if (dedo) corre(impulso);
    }, { passive: true });
  });
  // acabou de sair o que estava fixo por cima (a barra de compra, o aviso dos cookies): a tira torna a entrar, para o Safari a ler
  addEventListener('transitionend', function (e) {
    if (posta && e.target.nodeType === 1 && getComputedStyle(e.target).position === 'fixed') { por(''); tira.getBoundingClientRect(); por(cor()); }
  });
})();
/* ——— fim da assinatura-r-digital ——— */
