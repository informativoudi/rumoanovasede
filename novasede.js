/* RUMO À #NOVASEDE — página oficial do projeto da Nova Sede · Unimed Uberlândia
   Renderizador único: a página publicada (index.html) e a prévia do montador
   desenham a página com este mesmo código, a partir de dados.json. */
(function () {
  'use strict';

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS_NOVO = 5;      // etiqueta "Novo" na atualização mais recente
  var VISIVEIS = 4;       // atualizações mostradas antes do "Ver anteriores"

  var MENU = [
    { id: 'atualizacoes', rotulo: 'Atualizações' },
    { id: 'ficha', rotulo: 'Ficha técnica' },
    { id: 'duvidas', rotulo: 'Dúvidas' },
    { id: 'expectativas', rotulo: 'Pesquisa de Expectativas' }
  ];

  var IC = {
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    externo: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    rota: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    predio: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
    regua: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
    terreno: '<path d="M3 20h18M5 20l5-9 3 5 2-3 4 7"/><circle cx="17" cy="6" r="2"/>',
    empresa: '<path d="M2 20h20M6 20V8l6-4 6 4v12M10 20v-5h4v5"/>',
    duvida: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    relatorio: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'
  };
  function icone(n, t) {
    return '<svg aria-hidden="true" width="' + (t || 18) + '" height="' + (t || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (IC[n] || '') + '</svg>';
  }
  var PINHEIRO = '<svg aria-hidden="true" viewBox="835 106 188 127" fill="currentColor"><path d="M854.1,230h38c2.2,0,3.4-.7,4.6-2.2l24.7-33.5c.5-.7,1-1.5,1-2.4s-1.2-1.9-3.3-1.9h-14.2c-2.2,0-3.4-1-3.4-2.4s.5-1.7,1-2.4l22.6-30.4c.5-.7,1-1.5,1-2.4,0-1.4-1.2-2.4-3.4-2.4h-16.8c-2.2,0-3.4-.9-3.4-2.2s.5-1.9,1-2.6l22-29.2c1.2-1.5,2.9-2.1,4.5-2.1s3.3.5,4.5,2.1l22,29.2c.5.7,1,1.7,1,2.6,0,1.4-1.2,2.2-3.4,2.2h-16.8c-2.2,0-3.4,1-3.4,2.4s.5,1.7,1,2.4l22.6,30.4c.5.7,1,1.5,1,2.4,0,1.4-1.2,2.4-3.4,2.4h-14.2c-2.1,0-3.3.7-3.3,1.9s.5,1.7,1,2.4l24.7,33.5c1.2,1.5,2.6,2.2,4.6,2.2h38c2.7,0,4.3-1,4.3-2.7s-.5-2.1-1-2.7l-22.3-30.2c-.5-.7-1-1.5-1-2.4s1.2-1.9,3.3-1.9h26.7c2.7,0,4.1-1,4.1-2.7s-.5-2.1-1-2.7l-54.7-72.4c-1-1.4-2.1-2.1-4.5-2.1h-61.4c-1.5,0-3.3.3-4.5,2.1l-53,72.4c-.7,1-1,1.9-1,2.7,0,1.7,1.4,2.7,4.1,2.7h26.7c2.1,0,3.3.7,3.3,1.9s-.5,1.7-1,2.4l-22.3,30.2c-.5.7-1,1.7-1,2.7,0,1.7,1.5,2.7,4.3,2.7h0Z"/></svg>';

  // ---------- Utilidades ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function urlSegura(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:|mailto:|tel:|#|\.{0,2}\/|data:image\/|imagens\/|assets\/)/i.test(u)) return u;
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u;
    return '';
  }

  // Texto rico: só as marcas que o montador produz.
  var PERMITIDAS = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, A: 1, UL: 1, OL: 1, LI: 1, SPAN: 1 };
  function sanitizar(html) {
    html = String(html || '');
    if (!/[<>]/.test(html)) {
      return html.split(/\n{2,}/).map(function (p) { return esc(p).replace(/\n/g, '<br>'); }).filter(Boolean).map(function (p) { return '<p>' + p + '</p>'; }).join('');
    }
    var doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
    var raiz = doc.body.firstChild;
    var desembrulha = function (f) { while (f.firstChild) f.parentNode.insertBefore(f.firstChild, f); f.remove(); };
    (function limpa(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 3) return;
        if (f.nodeType !== 1) { f.remove(); return; }
        var tag = f.tagName.toUpperCase();
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|TITLE|META|LINK|HEAD|XML|SVG|TEMPLATE|NOSCRIPT)$/.test(tag)) { f.remove(); return; }
        limpa(f);
        if (tag === 'DIV' || /^H[1-6]$/.test(tag)) {
          if (f.querySelector('p,ul,ol')) { desembrulha(f); return; }
          var p = doc.createElement('p');
          if (/^H/.test(tag)) { var b = doc.createElement('strong'); while (f.firstChild) b.appendChild(f.firstChild); p.appendChild(b); }
          else while (f.firstChild) p.appendChild(f.firstChild);
          f.replaceWith(p); return;
        }
        if (!PERMITIDAS[tag] || tag === 'SPAN') { desembrulha(f); return; }
        var href = tag === 'A' ? urlSegura(f.getAttribute('href')) : '';
        Array.prototype.slice.call(f.attributes).forEach(function (a) { f.removeAttribute(a.name); });
        if (tag === 'A') {
          if (!href) { desembrulha(f); return; }
          f.setAttribute('href', href); f.setAttribute('target', '_blank'); f.setAttribute('rel', 'noopener');
        }
        if (tag === 'P' && !f.textContent.trim() && !f.querySelector('br')) f.remove();
      });
    })(raiz);
    return raiz.innerHTML;
  }

  // ---------- Datas ----------
  function lerData(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function dataExtenso(s) {
    var d = lerData(s);
    return d ? d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear() : '';
  }
  function hoje() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function diasDesde(s) { var d = lerData(s); return d ? Math.round((hoje() - d) / 864e5) : 9999; }

  // Atualizações visíveis, da mais recente para a mais antiga (a ordem é sempre pela data).
  function atualizacoesPublicas(dados) {
    return ((dados && dados.atualizacoes) || []).filter(function (a) { return !a.oculta && (a.titulo || a.resumo); })
      .slice().sort(function (a, b) { return String(b.data || '').localeCompare(String(a.data || '')) || String(b.criado || '').localeCompare(String(a.criado || '')); });
  }

  // ---------- Mapa ----------
  // Descobre o mapa a partir do que a equipe colar: código de incorporação do Google Maps,
  // link de incorporação, link completo do Google Maps, coordenadas ou endereço em texto.
  // Links curtos (maps.app.goo.gl) não dizem onde fica: nesses casos vale o endereço.
  function lerMapa(v) {
    v = String(v || '').trim();
    if (!v) return null;
    var src = /<iframe[^>]+src=["']([^"']+)["']/i.exec(v);
    if (src) v = src[1].replace(/&amp;/g, '&');
    if (/^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed\?/i.test(v)) return { tipo: 'embed', url: v };
    var c = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(v) || /@(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(v) || /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/.exec(v);
    if (c) return { tipo: 'coord', q: c[1] + ',' + c[2] };
    if (/^https?:\/\//i.test(v)) {
      if (/goo\.gl|g\.co\//i.test(v)) return null;
      var q = /[?&](?:q|query|daddr)=([^&]+)/.exec(v);
      if (q) return { tipo: 'busca', q: decodeURIComponent(q[1].replace(/\+/g, ' ')) };
      var pl = /\/maps\/place\/([^/@?]+)/.exec(v);
      if (pl) return { tipo: 'busca', q: decodeURIComponent(pl[1].replace(/\+/g, ' ')) };
      return null;
    }
    return { tipo: 'busca', q: v };
  }
  function limparEndereco(t) { return String(t || '').replace(/\bn[º°o]\.?\s*/gi, '').replace(/\s+/g, ' ').trim(); }
  function mapaFonte(f) {
    return lerMapa(f.mapaBusca) || lerMapa(f.mapaLink) ||
      (f.endereco ? { tipo: 'endereco', q: limparEndereco([f.endereco, f.cidade].filter(Boolean).join(', ')) } : null);
  }
  function mapaEmbed(f) {
    var m = mapaFonte(f);
    if (!m) return '';
    return m.tipo === 'embed' ? m.url : 'https://maps.google.com/maps?q=' + encodeURIComponent(m.q) + '&z=17&output=embed';
  }
  function mapaLink(f) {
    var u = urlSegura(f.mapaLink);
    if (u) return u;
    var m = mapaFonte(f);
    if (!m || m.tipo === 'embed') return '';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(m.q);
  }

  // ---------- Peças ----------
  function botao(texto, url, classe, evento, extra) {
    var u = urlSegura(url);
    var ext = /^https?:/i.test(u);
    if (!u) return '';
    return '<a class="ns-bt ' + (classe || '') + '" href="' + esc(u) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + (evento ? ' data-ev="' + esc(evento) + '"' : '') + (extra || '') + '>' +
      '<span>' + esc(texto) + '</span>' + icone(ext ? 'externo' : 'seta', 16) + (ext ? '<span class="ns-sr"> (abre em nova aba)</span>' : '') + '</a>';
  }
  function falta(opts, txt) { return opts.preview ? '<p class="ns-falta">' + esc(txt) + '</p>' : ''; }

  function cabecalho(d) {
    var a = d.abertura || {};
    return '<header class="ns-topo"><div class="ns-wrap ns-topo-in">' +
      '<a class="ns-marca" href="#inicio" data-rolar="inicio" aria-label="' + esc(a.titulo || 'Início') + ', voltar ao topo">' +
      '<img src="assets/img/grupo-unimed.svg" alt="Grupo Unimed Uberlândia" width="200" height="32"><span class="ns-marca-sep" aria-hidden="true"></span><b>' + esc(a.titulo || 'RUMO À #NOVASEDE') + '</b></a>' +
      '<nav class="ns-menu" aria-label="Seções da página"><ul>' + MENU.map(function (m) {
        return '<li><a href="#' + m.id + '" data-rolar="' + m.id + '">' + esc(m.rotulo) + '</a></li>';
      }).join('') + '</ul></nav></div></header>';
  }

  function abertura(d) {
    var a = d.abertura || {};
    return '<section class="ns-hero" id="inicio" aria-labelledby="ns-titulo">' +
      '<div class="ns-hero-marca" aria-hidden="true">' + PINHEIRO + '</div>' +
      '<div class="ns-wrap ns-hero-in">' +
      (a.selo ? '<p class="ns-selo">' + esc(a.selo) + '</p>' : '') +
      '<h1 id="ns-titulo">' + titulo(a.titulo || 'RUMO À #NOVASEDE') + '</h1>' +
      (a.subtitulo ? '<p class="ns-hero-sub">' + esc(a.subtitulo) + '</p>' : '') +
      (a.texto ? '<p class="ns-hero-txt">' + esc(a.texto) + '</p>' : '') +
      '<div class="ns-hero-bts">' +
      '<a class="ns-bt ns-bt-claro" href="#atualizacoes" data-rolar="atualizacoes"><span>' + esc(a.botao1 || 'Ver últimas atualizações') + '</span>' + icone('seta', 16) + '</a>' +
      '<a class="ns-bt ns-bt-contorno" href="#duvidas" data-rolar="duvidas"><span>' + esc(a.botao2 || 'Tirar uma dúvida') + '</span></a>' +
      '</div></div></section>';
  }
  // A hashtag ganha a cor de destaque.
  function titulo(t) { return esc(t).replace(/(#[\wÀ-ú]+)/g, '<span class="ns-hash">$1</span>'); }

  function cabSecao(id, t, sub) {
    return '<div class="ns-sec-cab"><h2 id="' + id + '-t">' + esc(t) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }

  function cardAtualizacao(a, i, novo, opts) {
    var abre = '';
    if (a.modo === 'texto') {
      abre = a.texto ? '<button type="button" class="ns-link" aria-expanded="false" aria-controls="at-txt-' + esc(a.id) + '" data-abrir-at="' + esc(a.id) + '" data-ev="atualizacao-ler">Ler comunicado completo' + icone('seta', 15) + '</button>' +
        '<div class="ns-at-txt ns-rico" id="at-txt-' + esc(a.id) + '" hidden>' + sanitizar(a.texto) + '</div>' : falta(opts, 'Falta o texto completo.');
    } else {
      var u = urlSegura(a.link);
      abre = u ? '<a class="ns-link" href="' + esc(u) + '" target="_blank" rel="noopener" data-ev="atualizacao-ler">Ler comunicado completo' + icone('externo', 15) + '<span class="ns-sr"> (abre em nova aba)</span></a>' : falta(opts, 'Falta o link do comunicado.');
    }
    return '<article class="ns-at' + (novo ? ' ns-at-novo' : '') + '" id="at-' + esc(a.id) + '">' +
      '<div class="ns-at-meta">' + (novo ? '<span class="ns-tag">Novo</span>' : '') + '<time datetime="' + esc(a.data) + '">' + esc(dataExtenso(a.data)) + '</time></div>' +
      '<h3>' + esc(a.titulo) + '</h3>' +
      (a.resumo ? '<p class="ns-at-res">' + esc(a.resumo) + '</p>' : '') + abre + '</article>';
  }

  function secAtualizacoes(d, opts) {
    var s = d.secoes && d.secoes.atualizacoes || {};
    var lista = atualizacoesPublicas(d);
    var h = '<section class="ns-sec" id="atualizacoes" aria-labelledby="atualizacoes-t"><div class="ns-wrap">' + cabSecao('atualizacoes', s.titulo || 'Últimas atualizações', s.subtitulo || 'Da mais recente para a mais antiga.');
    if (!lista.length) return h + '<div class="ns-vazio">As atualizações do projeto aparecem aqui assim que forem publicadas.</div></div></section>';
    h += '<div class="ns-at-lista">';
    lista.forEach(function (a, i) {
      var novo = i === 0 && diasDesde(a.data) <= DIAS_NOVO;
      if (i === VISIVEIS) h += '</div><div class="ns-at-lista ns-at-antigas" id="ns-antigas" hidden>';
      h += cardAtualizacao(a, i, novo, opts);
    });
    h += '</div>';
    if (lista.length > VISIVEIS) h += '<div class="ns-centro"><button type="button" class="ns-bt ns-bt-sec" aria-expanded="false" aria-controls="ns-antigas" data-antigas data-ev="ver-anteriores"><span>Ver anteriores (' + (lista.length - VISIVEIS) + ')</span></button></div>';
    return h + '</div></section>';
  }

  function secFicha(d, opts) {
    var f = d.ficha || {};
    var s = d.secoes && d.secoes.ficha || {};
    var linhas = [
      ['pin', 'Endereço da sede', f.endereco, true],
      ['predio', 'Tipo', f.tipo],
      ['regua', 'Área construída', f.areaConstruida],
      ['terreno', 'Área do terreno', f.areaTerreno],
      ['empresa', 'Empresa responsável', f.empresa]
    ].concat((f.extras || []).filter(function (x) { return x.rotulo && x.valor; }).map(function (x) { return ['predio', x.rotulo, x.valor]; }));
    var dl = linhas.filter(function (l) { return l[2] && String(l[2]).replace(/<[^>]+>/g, '').trim(); }).map(function (l) {
      return '<div class="ns-dl-item"><span class="ns-dl-ic">' + icone(l[0], 18) + '</span><div><dt>' + esc(l[1]) + '</dt><dd>' + (l[3] ? esc(f.endereco) + (f.cidade ? '<span class="ns-dd-sub">' + esc(f.cidade) + '</span>' : '') : esc(l[2])) + '</dd></div></div>';
    }).join('');
    var emb = mapaEmbed(f), lk = mapaLink(f);
    var mapa = '<div class="ns-mapa">' + (emb ? '<iframe src="' + esc(emb) + '" title="Mapa com a localização da Nova Sede" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>' : '<div class="ns-mapa-vazio">' + icone('pin', 28) + '<span>Mapa da sede</span></div>') +
      (lk ? '<a class="ns-mapa-bt" href="' + esc(lk) + '" target="_blank" rel="noopener" data-ev="mapa">' + icone('rota', 16) + '<span>Abrir trajeto no mapa</span><span class="ns-sr"> (abre em nova aba)</span></a>' : '') + '</div>';
    var imgs = (f.imagens || []).filter(function (m) { return m.url; });
    var gal = imgs.length ? '<div class="ns-gal' + (imgs.length === 1 ? ' ns-gal-1' : imgs.length === 2 ? ' ns-gal-2' : '') + '">' + imgs.map(function (m) {
      return '<figure><a href="' + esc(urlSegura(m.url)) + '" target="_blank" rel="noopener" data-ev="imagem"><img src="' + esc(urlSegura(m.url)) + '" alt="' + esc(m.alt || m.legenda || '') + '" loading="lazy"></a>' + (m.legenda ? '<figcaption>' + esc(m.legenda) + '</figcaption>' : '') + '</figure>';
    }).join('') + '</div>' : falta(opts, 'Nenhuma imagem do projeto ainda. Elas aparecem aqui, abaixo do mapa.');
    return '<section class="ns-sec ns-sec-areia" id="ficha" aria-labelledby="ficha-t"><div class="ns-wrap">' + cabSecao('ficha', s.titulo || 'Ficha técnica do projeto', s.subtitulo) +
      '<div class="ns-ficha">' + mapa + '<div class="ns-card ns-box"><dl class="ns-dl">' + dl + '</dl>' + (f.fase ? '<p class="ns-fase"><span>Fase atual</span><b>' + esc(f.fase) + '</b></p>' : '') + '</div></div>' + gal +
      '</div></section>';
  }

  function secDuvidas(d, opts) {
    var q = d.duvidas || {};
    var itens = (q.itens || []).filter(function (x) { return x.pergunta; });
    var h = '<section class="ns-sec" id="duvidas" aria-labelledby="duvidas-t"><div class="ns-wrap ns-estreito">' + cabSecao('duvidas', q.titulo || 'Principais dúvidas', q.subtitulo);
    h += itens.length ? '<div class="ns-faq">' + itens.map(function (x) {
      return '<details class="ns-faq-item"><summary data-ev="duvida-abrir"><span>' + esc(x.pergunta) + '</span><i aria-hidden="true">' + icone('mais', 18) + '</i></summary><div class="ns-faq-r ns-rico">' + sanitizar(x.resposta) + '</div></details>';
    }).join('') + '</div>' : '<div class="ns-vazio">As perguntas frequentes aparecem aqui.</div>';
    var fl = urlSegura(q.formLink);
    h += '<div class="ns-form ns-box"><span class="ns-form-ic">' + icone('duvida', 22) + '</span><p>' + esc(q.formTexto || 'Não encontrou sua dúvida? Envie pelo formulário.') + '</p>' +
      (fl ? botao(q.formBotao || 'Enviar uma dúvida', fl, 'ns-bt-verde', 'formulario-duvidas') : falta(opts, 'Falta o link do formulário.')) + '</div>';
    return h + '</div></section>';
  }

  function secExpectativas(d, opts) {
    var p = d.pesquisa || {};
    if (p.oculta && !opts.preview) return '';
    return '<section class="ns-sec ns-sec-pb" id="expectativas" aria-labelledby="expectativas-t"><div class="ns-wrap">' +
      '<div class="ns-pesq ns-box' + (p.oculta ? ' ns-oculto' : '') + '"><div class="ns-pesq-marca" aria-hidden="true">' + PINHEIRO + '</div>' +
      '<div class="ns-pesq-txt">' + (p.selo ? '<p class="ns-selo">' + esc(p.selo) + '</p>' : '') + '<h2 id="expectativas-t">' + esc(p.titulo || 'Quais são as suas expectativas?') + '</h2><div class="ns-rico">' + sanitizar(p.texto) + '</div></div>' +
      '<div class="ns-pesq-bt">' + (urlSegura(p.link) ? botao(p.botao || 'Responder à pesquisa', p.link, 'ns-bt-citrico', 'pesquisa') : falta(opts, 'Falta o link da pesquisa.')) + '</div>' +
      '</div></div></section>';
  }

  function secReport(d, opts) {
    var r = d.report || {};
    var u = urlSegura(r.link);
    return '<section class="ns-report" aria-label="Report oficial da obra"><div class="ns-wrap ns-report-in">' +
      '<div class="ns-report-txt"><span class="ns-report-ic">' + icone('relatorio', 22) + '</span><p>' + esc(r.texto || 'Fique por dentro de cada etapa da construção da nossa Nova Sede') + '</p></div>' +
      (u ? '<div>' + botao(r.botao || 'Acessar o report oficial', u, 'ns-bt-claro', 'report') + (r.nota ? '<small>' + esc(r.nota) + '</small>' : '') + '</div>' : falta(opts, 'Falta o link do report oficial: o botão aparece quando o link for preenchido.')) +
      '</div></section>';
  }

  function rodape(d) {
    var r = d.rodape || {};
    return '<footer class="ns-rodape"><div class="ns-wrap ns-rodape-in"><img src="assets/img/grupo-unimed-branco.svg" alt="Grupo Unimed Uberlândia" width="225" height="36" loading="lazy">' +
      '<p>' + esc(r.texto || 'Comunicação e Marketing · Unimed Uberlândia') + '</p></div></footer>';
  }

  function render(raiz, dados, opts) {
    opts = opts || {};
    var d = dados || {};
    raiz.innerHTML = '<a class="ns-pular" href="#atualizacoes" data-rolar="atualizacoes">Pular para o conteúdo</a>' +
      cabecalho(d) + '<main id="conteudo">' + abertura(d) + secAtualizacoes(d, opts) + secFicha(d, opts) + secDuvidas(d, opts) + secExpectativas(d, opts) + '</main>' + secReport(d, opts) + rodape(d);
    if (!raiz.__ligado) { ligar(raiz, opts); raiz.__ligado = true; }
    raiz.__opts = opts;
    avisarAltura();
  }

  // ---------- Interação ----------
  function noIframe() { try { return window.parent !== window; } catch (e) { return true; } }
  // Modo "altura automática" (embed com script, ?embed=altura): o site de fora cresce junto com a página
  // e é ele quem rola. Sem esse parâmetro, a página se comporta como um site normal, mesmo dentro de
  // um iframe (Embed › URL do Framer): rola por dentro e o menu fica preso no topo.
  var MODO_ALTURA = noIframe() && /[?&]embed=altura\b/.test(location.search);
  function alturaTopo() {
    var t = document.querySelector('.ns-topo');
    return t && getComputedStyle(t).position === 'sticky' ? t.offsetHeight + 8 : 0;
  }
  // scrollIntoView rola a página e também quem estiver por fora dela (o Framer, quando o
  // bloco Embed é mais alto que a tela e não sobra rolagem dentro do iframe).
  function irAte(el, margem, suave) {
    el.style.scrollMarginTop = margem + 'px';
    try { el.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' }); }
    catch (e) { el.scrollIntoView(true); }
  }
  function rolar(id) {
    var alvo = document.getElementById(id);
    if (!alvo) return;
    var y = alvo.getBoundingClientRect().top + window.scrollY - (id === 'inicio' ? 0 : 12);
    if (MODO_ALTURA) window.parent.postMessage({ tipo: 'novasede:rolar', y: Math.max(0, y) }, '*');
    else irAte(alvo, id === 'inicio' ? 0 : alturaTopo() + 12, true);
    if (id !== 'inicio') { var h = alvo.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  }
  // Indicadores: a página não coleta dados de quem acessa. Ela só avisa o clique
  // a uma ferramenta de medição que a Comunicação venha a instalar (ou ao site que a incorpora).
  function registrar(nome) {
    try {
      if (noIframe()) window.parent.postMessage({ tipo: 'novasede:evento', nome: nome }, '*');
      if (typeof window.gtag === 'function') window.gtag('event', 'clique_' + nome);
      if (window.dataLayer && window.dataLayer.push) window.dataLayer.push({ event: 'novasede_clique', alvo: nome });
      if (typeof window.plausible === 'function') window.plausible('Clique', { props: { alvo: nome } });
    } catch (e) { /* sem medição */ }
  }
  function abrirAtualizacao(id, rolarAte) {
    var bt = document.querySelector('[data-abrir-at="' + id + '"]');
    var art = document.getElementById('at-' + id);
    if (art && art.closest('#ns-antigas')) mostrarAntigas(true);
    if (bt) { bt.setAttribute('aria-expanded', 'true'); var t = document.getElementById('at-txt-' + id); if (t) t.hidden = false; bt.innerHTML = 'Recolher comunicado' + icone('seta', 15); }
    if (rolarAte && art) setTimeout(function () { var y = art.getBoundingClientRect().top + window.scrollY - 16; if (MODO_ALTURA) window.parent.postMessage({ tipo: 'novasede:rolar', y: y }, '*'); else irAte(art, alturaTopo() + 16, false); }, 60);
    avisarAltura();
  }
  function mostrarAntigas(sim) {
    var box = document.getElementById('ns-antigas'), bt = document.querySelector('[data-antigas]');
    if (!box || !bt) return;
    box.hidden = !sim; bt.setAttribute('aria-expanded', String(sim));
    bt.querySelector('span').textContent = sim ? 'Mostrar menos' : 'Ver anteriores (' + box.children.length + ')';
    avisarAltura();
  }
  function ligar(raiz) {
    raiz.addEventListener('click', function (e) {
      var ev = e.target.closest('[data-ev]'); if (ev) registrar(ev.getAttribute('data-ev'));
      var r = e.target.closest('[data-rolar]');
      if (r) { e.preventDefault(); rolar(r.getAttribute('data-rolar')); return; }
      var at = e.target.closest('[data-abrir-at]');
      if (at) {
        var id = at.getAttribute('data-abrir-at');
        if (at.getAttribute('aria-expanded') === 'true') { at.setAttribute('aria-expanded', 'false'); document.getElementById('at-txt-' + id).hidden = true; at.innerHTML = 'Ler comunicado completo' + icone('seta', 15); avisarAltura(); }
        else abrirAtualizacao(id);
        return;
      }
      if (e.target.closest('[data-antigas]')) { var box = document.getElementById('ns-antigas'); mostrarAntigas(box && box.hidden); }
    });
    raiz.addEventListener('toggle', function () { avisarAltura(); }, true);
  }

  // ---------- Altura para incorporar (iframe) ----------
  var ultimaAltura = 0, historico = [], travadoAte = 0, tAltura = null;
  function avisarAltura() {
    if (!MODO_ALTURA) return;
    clearTimeout(tAltura);
    tAltura = setTimeout(function () {
      // mede o conteúdo (não a janela): dentro do iframe a janela tem a altura que o site de fora deu
      var h = Math.ceil(document.body.getBoundingClientRect().height);
      var agora = Date.now();
      if (Math.abs(h - ultimaAltura) < 4) return;
      // Trava contra o vai-e-volta (barra de rolagem que aparece e some no site de fora):
      // se a altura voltar a um valor recente, fica com a maior e não muda por 1,5 s.
      historico = historico.filter(function (x) { return agora - x.t < 2000; });
      var voltou = historico.some(function (x) { return Math.abs(x.h - h) < 4; });
      historico.push({ h: h, t: agora });
      if (agora < travadoAte && h < ultimaAltura) return;
      if (voltou) { travadoAte = agora + 1500; h = Math.max(h, ultimaAltura); if (h === ultimaAltura) return; }
      ultimaAltura = h;
      window.parent.postMessage({ tipo: 'novasede:altura', altura: h }, '*');
    }, 120);
  }

  window.NovaSede = {
    render: render, sanitizar: sanitizar, urlSegura: urlSegura, dataExtenso: dataExtenso,
    atualizacoesPublicas: atualizacoesPublicas, mapaFonte: mapaFonte, diasDesde: diasDesde, DIAS_NOVO: DIAS_NOVO, VISIVEIS: VISIVEIS, MENU: MENU
  };

  // ---------- Inicialização da página ----------
  // Vai até uma seção (#duvidas) ou atualização (#at-…), também dentro do embed do Framer.
  function irPara(hash) {
    var id = decodeURIComponent(String(hash || '').replace(/^#/, ''));
    if (!id || id === 'inicio') return;
    if (/^at-/.test(id) && document.getElementById(id)) { abrirAtualizacao(id.slice(3), true); return; }
    if (document.getElementById(id)) rolar(id);
  }

  function iniciarPagina() {
    var raiz = document.getElementById('novasede');
    if (!raiz) return;
    if (MODO_ALTURA) document.documentElement.classList.add('ns-embed');
    window.addEventListener('message', function (e) {
      var d = e.data; if (!d || typeof d !== 'object') return;
      if (d.tipo === 'novasede:ir' && d.hash) irPara(d.hash);
    });
    var params = new URLSearchParams(location.search);
    if ('ResizeObserver' in window) new ResizeObserver(avisarAltura).observe(document.body);
    window.addEventListener('load', avisarAltura);

    if (params.get('preview') === '1') {
      document.documentElement.classList.add('ns-previa');
      window.addEventListener('message', function (e) {
        var m = e.data;
        if (!m || m.tipo !== 'novasede:preview') return;
        var y = window.scrollY;
        render(raiz, m.dados, { preview: true });
        if (m.rolarPara) { var alvo = document.getElementById(m.rolarPara); if (alvo) alvo.scrollIntoView({ block: 'start' }); }
        else window.scrollTo(0, y);
        if (m.abrirAt) abrirAtualizacao(m.abrirAt, true);
      });
      window.parent.postMessage({ tipo: 'novasede:pronto' }, '*');
      return;
    }

    fetch('dados.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (dados) {
        render(raiz, dados, {});
        var at = params.get('atualizacao');
        if (at) { abrirAtualizacao(at, true); setTimeout(function () { abrirAtualizacao(at, true); }, 700); }
        else if (location.hash) { irPara(location.hash); setTimeout(function () { irPara(location.hash); }, 700); }
        if (MODO_ALTURA) window.parent.postMessage({ tipo: 'novasede:pronto-site' }, '*');
        avisarAltura();
      })
      .catch(function () {
        raiz.innerHTML = '<div class="ns-aviso">Não foi possível carregar a página agora. Tente atualizar.</div>';
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarPagina);
  else iniciarPagina();
})();
