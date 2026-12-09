/* Montador da página RUMO À #NOVASEDE — o CMS da página oficial da Nova Sede.
   Guarda o rascunho neste navegador (IndexedDB), mostra a prévia com o mesmo
   renderizador da página publicada e publica o dados.json no GitHub.
   Mesmo esquema dos montadores do Informativo do Cooperado e do Boletim. */
(function () {
  'use strict';
  var N = window.NovaSede;
  var GH_KEY = 'novasede-montador-github';
  var REPO_PADRAO = { owner: 'informativoudi', repo: 'rumoanovasede', branch: 'main', pasta: '' };
  var SESS_KEY = 'novasede-montador-sessao';
  var EQUIPE_K_KEY = 'novasede-montador-equipe-k';
  var ENVIADAS_KEY = 'novasede-montador-imagens';
  var MAX_IMAGENS = 12, MAX_RESUMO = 260;
  // Fora do GitHub Pages (no computador) o montador abre sem login, em modo de teste.
  var MODO_TESTE = !/github\.io$/i.test(location.hostname || '');

  // Criptografia no navegador (Web Crypto). A chave da equipe (K) fica guardada uma vez
  // por usuário, travada com a senha dele. K abre o cofre com o token do GitHub.
  var CR = {
    b64: function (buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); },
    unb64: function (s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; },
    deriva: function (senha, salt) {
      return crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
    },
    cifra: function (key, obj) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj))).then(function (ct) { return { iv: CR.b64(iv), ct: CR.b64(ct) }; });
    },
    decifra: function (key, o) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: CR.unb64(o.iv) }, key, CR.unb64(o.ct)).then(function (buf) { return JSON.parse(new TextDecoder().decode(new Uint8Array(buf))); });
    },
    comSenha: function (senha, obj) { var salt = crypto.getRandomValues(new Uint8Array(16)); return CR.deriva(senha, salt).then(function (k) { return CR.cifra(k, obj); }).then(function (r) { r.salt = CR.b64(salt); return r; }); },
    abreSenha: function (senha, o) { return CR.deriva(senha, CR.unb64(o.salt)).then(function (k) { return CR.decifra(k, o); }); },
    chaveK: function (k) { return crypto.subtle.importKey('raw', CR.unb64(k), 'AES-GCM', false, ['encrypt', 'decrypt']); },
    comK: function (k, obj) { return CR.chaveK(k).then(function (c) { return CR.cifra(c, obj); }); },
    abreK: function (k, o) { return CR.chaveK(k).then(function (c) { return CR.decifra(c, o); }); },
    novaK: function () { return CR.b64(crypto.getRandomValues(new Uint8Array(32))); }
  };

  // dados: o que está sendo editado · base: o que está publicado (para saber se há alterações)
  var S = { dados: null, base: '', secao: 'atualizacoes', abertos: {}, gh: {}, previa: true, prevModo: 'desktop', rolarPara: null, abrirAt: null, sessao: null };

  // ---------- Utilidades ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid(p) { return (p || 'x') + '-' + Math.random().toString(36).slice(2, 9); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(s, r) { return (r || document).querySelector(s); }
  function partes(p) { return String(p).split('.').filter(function (x) { return x !== ''; }); }
  function pegar(obj, p) { return partes(p).reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }
  function por(obj, p, v) {
    var ks = partes(p), o = obj;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v;
  }
  function hojeISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function txt(html) { var d = document.createElement('div'); d.innerHTML = html || ''; return (d.textContent || '').trim(); }
  var MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  var ic = {
    up: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
    down: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    del: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
    olho: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    mais: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    seta: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>'
  };
  function svg(p) { return '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }

  var SECOES = [
    { id: 'abertura', nome: 'Abertura', ic: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/>'), ancora: 'inicio' },
    { id: 'atualizacoes', nome: 'Últimas atualizações', ic: svg('<path d="M3 11v2a2 2 0 0 0 2 2h2l6 4V5L7 9H5a2 2 0 0 0-2 2z"/><path d="M17 8a5 5 0 0 1 0 8"/>'), ancora: 'atualizacoes' },
    { id: 'ficha', nome: 'Ficha técnica', ic: svg('<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M8 10h.01M16 10h.01"/>'), ancora: 'ficha' },
    { id: 'duvidas', nome: 'Principais dúvidas', ic: svg('<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>'), ancora: 'duvidas' },
    { id: 'pesquisa', nome: 'Pesquisa de Expectativas', ic: svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'), ancora: 'expectativas' },
    { id: 'report', nome: 'Report e rodapé', ic: svg('<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>'), ancora: 'rodape' }
  ];

  // ---------- Dados ----------
  function normalizar(d) {
    d = d || {};
    d.v = 1;
    ['abertura', 'secoes', 'ficha', 'duvidas', 'pesquisa', 'report', 'rodape'].forEach(function (k) { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; });
    if (!d.secoes.atualizacoes) d.secoes.atualizacoes = {};
    if (!d.secoes.ficha) d.secoes.ficha = {};
    if (!Array.isArray(d.atualizacoes)) d.atualizacoes = [];
    d.atualizacoes.forEach(function (a) { if (!a.id) a.id = uid('at'); if (!a.modo) a.modo = a.link ? 'link' : 'texto'; });
    if (!Array.isArray(d.ficha.imagens)) d.ficha.imagens = [];
    if (!Array.isArray(d.ficha.extras)) d.ficha.extras = [];
    if (!Array.isArray(d.duvidas.itens)) d.duvidas.itens = [];
    d.duvidas.itens.forEach(function (q) { if (!q.id) q.id = uid('q'); });
    return d;
  }
  function assinatura(d) { var c = clone(d || {}); delete c.atualizado; return JSON.stringify(c); }
  function temAlteracoes() { return !!S.dados && assinatura(S.dados) !== S.base; }
  function ordenadas() {
    return S.dados.atualizacoes.map(function (a, i) { return { a: a, i: i }; }).sort(function (x, y) {
      return String(y.a.data || '').localeCompare(String(x.a.data || '')) || String(y.a.criado || '').localeCompare(String(x.a.criado || ''));
    });
  }

  // ---------- Armazenamento (IndexedDB) ----------
  var db = null;
  function abrirDB() {
    return new Promise(function (ok) {
      if (!window.indexedDB) { ok(null); return; }
      var r = indexedDB.open('novasede-montador', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('estado'); };
      r.onsuccess = function () { db = r.result; ok(db); };
      r.onerror = function () { ok(null); };
    });
  }
  function lerLocal() {
    return new Promise(function (ok) {
      if (!db) { ok(null); return; }
      var r = db.transaction('estado').objectStore('estado').get('atual');
      r.onsuccess = function () { ok(r.result || null); };
      r.onerror = function () { ok(null); };
    });
  }
  var tSalvar = null;
  function salvar() {
    clearTimeout(tSalvar);
    tSalvar = setTimeout(function () {
      if (db) db.transaction('estado', 'readwrite').objectStore('estado').put({ dados: S.dados, base: S.base }, 'atual');
    }, 250);
    marcarPendente();
  }
  function marcarPendente() {
    var b = $('#btn-publicar'), t = temAlteracoes();
    b.classList.toggle('tem', t);
    b.title = t ? 'Há alterações que ainda não estão no site' : 'O site está igual ao montador';
  }

  // ---------- Toast e modais ----------
  var tToast = null;
  function toast(m, ms) {
    var t = $('.toast'); if (t) t.remove();
    t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m;
    document.body.appendChild(t);
    clearTimeout(tToast);
    tToast = setTimeout(function () { t.remove(); }, ms || 3200);
  }
  function modal(html, aoMontar) {
    var f = document.createElement('div'); f.className = 'modal-fundo';
    f.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(f);
    var fechar = function () { f.remove(); document.removeEventListener('keydown', k); };
    var k = function (e) { if (e.key === 'Escape') fechar(); };
    document.addEventListener('keydown', k);
    f.addEventListener('click', function (e) { if (e.target === f || e.target.closest('[data-fechar]')) fechar(); });
    var foco = f.querySelector('input,textarea,[data-ok],button'); if (foco) foco.focus();
    if (aoMontar) aoMontar(f.querySelector('.modal'), fechar);
  }
  function confirmar(titulo, texto, rotulo, cb) {
    modal('<h3>' + esc(titulo) + '</h3><p>' + texto + '</p><div class="modal-acoes"><button type="button" class="bt cinza" data-fechar>Cancelar</button><button type="button" class="bt verde" data-ok>' + esc(rotulo) + '</button></div>', function (m, fechar) {
      m.querySelector('[data-ok]').addEventListener('click', function () { fechar(); cb(); });
    });
  }

  // ---------- Campos (HTML) ----------
  function campo(rot, controle, dica, extraRot) { return '<div class="campo"><label>' + esc(rot) + (extraRot || '') + '</label>' + controle + (dica ? '<div class="dica">' + dica + '</div>' : '') + '</div>'; }
  function inp(p, v, ph, tipo, extra) { return '<input type="' + (tipo || 'text') + '" data-p="' + p + '" value="' + esc(v) + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>'; }
  function area(p, v, ph, extra) { return '<textarea data-p="' + p + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '>' + esc(v) + '</textarea>'; }
  function seg(p, v, opcoes) {
    return '<div class="seg" role="group">' + opcoes.map(function (o) { return '<button type="button" data-a="set" data-p="' + p + '" data-v="' + esc(o[0]) + '" aria-pressed="' + (o[0] === v) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function chk(p, v, rot) { return '<label class="check"><input type="checkbox" data-p="' + p + '"' + (v ? ' checked' : '') + ' data-rr> ' + esc(rot) + '</label>'; }
  function rico(p, v, ph, curto) {
    return '<div class="rt"><div class="rt-bar" role="toolbar" aria-label="Formatação">' +
      '<button type="button" data-cmd="bold" title="Negrito" aria-label="Negrito"><b>B</b></button>' +
      '<button type="button" data-cmd="italic" title="Itálico" aria-label="Itálico"><i>I</i></button>' +
      '<button type="button" data-cmd="link" title="Link" aria-label="Inserir link">🔗</button>' +
      '<button type="button" data-cmd="lista" title="Lista com marcadores" aria-label="Lista com marcadores">•≡</button>' +
      '<button type="button" data-cmd="numerada" title="Lista numerada" aria-label="Lista numerada">1≡</button>' +
      '<span class="rt-sep"></span><button type="button" data-cmd="limpar" title="Limpar formatação" aria-label="Limpar formatação" style="font-size:11px">limpar</button>' +
      '</div><div class="rt-ed' + (curto ? ' curto' : '') + '" contenteditable="true" role="textbox" aria-multiline="true" data-rich="' + p + '" data-ph="' + esc(ph || 'Escreva aqui…') + '">' + N.sanitizar(v || '') + '</div></div>';
  }
  function botoesItem(lista, i, n) {
    return '<div class="grupo">' +
      '<button type="button" class="ib" data-a="mover" data-p="' + lista + '" data-i="' + i + '" data-d="-1" aria-label="Subir"' + (i === 0 ? ' disabled' : '') + '>' + ic.up + '</button>' +
      '<button type="button" class="ib" data-a="mover" data-p="' + lista + '" data-i="' + i + '" data-d="1" aria-label="Descer"' + (i === n - 1 ? ' disabled' : '') + '>' + ic.down + '</button>' +
      '<button type="button" class="ib perigo" data-a="remover" data-p="' + lista + '" data-i="' + i + '" aria-label="Excluir">' + ic.del + '</button></div>';
  }
  function cabEditor(titulo, texto, acoes) {
    return '<div class="ed-cab"><div><h1>' + esc(titulo) + '</h1>' + (texto ? '<p>' + texto + '</p>' : '') + '</div>' + (acoes || '') + '</div>';
  }
  function avisoLink(u) {
    if (!u) return '';
    if (/DesignPage|subpage=design/i.test(u)) return '<div class="alerta"><b>Esse é o link de edição do formulário.</b> Quem não é dono do formulário não consegue responder por ele. No Forms, use <b>Coletar respostas › Copiar link</b> e cole aqui o link que começa com <i>forms.cloud.microsoft/r/…</i></div>';
    if (!N.urlSegura(u)) return '<div class="alerta">Esse endereço não parece um link válido.</div>';
    return '';
  }

  // ---------- Editores das seções ----------
  function edAbertura() {
    var a = S.dados.abertura;
    return cabEditor('Abertura', 'O banner do topo da página. A hashtag do título ganha a cor de destaque sozinha.') +
      '<div class="card"><div class="card-corpo" style="padding-top:4px">' +
      campo('Selo (acima do título)', inp('abertura.selo', a.selo, 'Página oficial')) +
      campo('Título', inp('abertura.titulo', a.titulo, 'RUMO À #NOVASEDE'), 'Também aparece no topo da página, ao lado da marca.') +
      campo('Subtítulo', inp('abertura.subtitulo', a.subtitulo, 'Tudo sobre a Nova Sede em um só lugar.')) +
      campo('Texto', area('abertura.texto', a.texto, 'Acompanhe as novidades…', ' rows="2" style="min-height:64px"')) +
      '<div class="linha">' + campo('Botão 1 (leva às atualizações)', inp('abertura.botao1', a.botao1, 'Ver últimas atualizações')) + campo('Botão 2 (leva às dúvidas)', inp('abertura.botao2', a.botao2, 'Tirar uma dúvida')) + '</div>' +
      '</div></div>';
  }

  function edAtualizacoes() {
    var s = S.dados.secoes.atualizacoes;
    var lista = ordenadas();
    var h = cabEditor('Últimas atualizações', 'Cada comunicado enviado por e-mail vira uma atualização. A ordem segue a data: a mais recente fica no topo. A página mostra as ' + N.VISIVEIS + ' últimas e o resto vai para “Ver anteriores”.',
      '<button type="button" class="bt verde" data-a="nova-at">' + ic.mais + 'Nova atualização</button>');
    if (!lista.length) h += '<div class="vazio">Nenhuma atualização ainda.<br>Clique em <b>Nova atualização</b> para publicar o primeiro comunicado.</div>';
    var visiveis = 0;
    lista.forEach(function (o, pos) {
      var a = o.a, i = o.i, p = 'atualizacoes.' + i;
      var aberto = !!S.abertos[a.id];
      var ord = a.oculta ? -1 : visiveis++;
      var chip = a.oculta ? '<span class="chip oculta">Oculta</span>' : (ord === 0 && N.diasDesde(a.data) <= N.DIAS_NOVO ? '<span class="chip novo">Novo</span>' : ord >= N.VISIVEIS ? '<span class="chip antiga">Em “Ver anteriores”</span>' : '');
      var dt = /^(\d{4})-(\d{2})-(\d{2})/.exec(a.data || '');
      h += '<div class="card' + (aberto ? ' aberto' : '') + '" id="card-' + a.id + '"><div class="card-cab abre" data-a="abrir" data-id="' + a.id + '" role="button" tabindex="0" aria-expanded="' + aberto + '">' +
        '<div class="data-box">' + (dt ? '<b>' + (+dt[3]) + '</b><span>' + MES_CURTO[+dt[2] - 1] + ' ' + dt[1].slice(2) + '</span>' : '<b>?</b><span>sem data</span>') + '</div>' +
        '<h2>' + esc(a.titulo || 'Atualização sem título') + '<small>' + esc(a.resumo || 'Sem resumo') + '</small></h2>' + chip +
        '<div class="grupo"><button type="button" class="ib" data-a="ver-at" data-id="' + a.id + '" aria-label="Ver na prévia" title="Ver na prévia">' + ic.olho + '</button>' +
        '<button type="button" class="ib perigo" data-a="remover-at" data-id="' + a.id + '" aria-label="Excluir atualização" title="Excluir">' + ic.del + '</button></div></div>';
      if (aberto) {
        h += '<div class="card-corpo">' +
          '<div class="linha" style="grid-template-columns:2fr 1fr">' + campo('Título', inp(p + '.titulo', a.titulo, 'Ex.: Obras de terraplanagem concluídas', 'text', ' data-sum="' + a.id + '"')) + campo('Data do comunicado', inp(p + '.data', a.data, '', 'date', ' data-rr-blur')) + '</div>' +
          campo('Resumo curto', area(p + '.resumo', a.resumo, 'Duas ou três linhas sobre o que o comunicado diz.', ' rows="3" data-cont="' + MAX_RESUMO + '" data-sum="' + a.id + '"'), '', '<span class="cont" data-cont-de="' + p + '.resumo">' + (a.resumo || '').length + '/' + MAX_RESUMO + '</span>') +
          campo('Comunicado completo', seg(p + '.modo', a.modo, [['link', 'Link para o comunicado'], ['texto', 'Texto completo na página']]));
        if (a.modo === 'link') h += campo('Link do comunicado', inp(p + '.link', a.link, 'https://…', 'url', ' data-rr-blur'), 'Abre em nova aba. Pode ser o e-mail salvo como página, um PDF ou uma notícia.') + avisoLink(a.link);
        else h += campo('Texto do comunicado', rico(p + '.texto', a.texto, 'Cole aqui o texto do e-mail enviado.'), 'Aparece na própria página, ao clicar em “Ler comunicado completo”. Pode colar direto do e-mail.');
        h += '<div class="campo flex" style="justify-content:space-between">' + chk(p + '.oculta', a.oculta, 'Ocultar da página (fica guardada aqui)') +
          '<span class="dica" style="margin:0">Link direto: <code>?atualizacao=' + esc(a.id) + '</code></span></div></div>';
      }
      h += '</div>';
    });
    h += '<div class="card" style="margin-top:20px"><div class="card-cab"><h2>Textos da seção</h2></div><div class="card-corpo"><div class="linha">' +
      campo('Título', inp('secoes.atualizacoes.titulo', s.titulo, 'Últimas atualizações')) + campo('Subtítulo', inp('secoes.atualizacoes.subtitulo', s.subtitulo, 'Da mais recente para a mais antiga.')) + '</div></div></div>';
    return h;
  }

  function edFicha() {
    var f = S.dados.ficha, imgs = f.imagens;
    var h = cabEditor('Ficha técnica', 'Informações fixas do projeto. Campos vazios não aparecem na página.');
    h += '<div class="card"><div class="card-cab"><h2>Informações</h2></div><div class="card-corpo">' +
      campo('Endereço da sede', inp('ficha.endereco', f.endereco, 'Avenida…, nº…, Bairro…', 'text', ' data-rr-blur')) +
      '<div class="linha">' + campo('Cidade', inp('ficha.cidade', f.cidade, 'Uberlândia - MG', 'text', ' data-rr-blur')) + campo('Tipo', inp('ficha.tipo', f.tipo, 'Construção Comercial - Sede Administrativa')) + '</div>' +
      '<div class="linha">' + campo('Área construída', inp('ficha.areaConstruida', f.areaConstruida, '2.198,28 m²')) + campo('Área do terreno', inp('ficha.areaTerreno', f.areaTerreno, '5.947,45 m²')) + '</div>' +
      campo('Empresa responsável', inp('ficha.empresa', f.empresa, 'Nome da construtora'), f.empresa ? '' : 'Ainda vazio: a linha não aparece na página até ser preenchida.') +
      campo('Fase atual (opcional)', inp('ficha.fase', f.fase, 'Ex.: Terraplanagem'), 'Aparece num destaque abaixo das informações. Deixe vazio para esconder.') +
      campo('Outras informações', '<div>' + f.extras.map(function (x, i) {
        return '<div class="flex" style="margin-top:8px">' + inp('ficha.extras.' + i + '.rotulo', x.rotulo, 'Rótulo (ex.: Previsão de entrega)') + inp('ficha.extras.' + i + '.valor', x.valor, 'Valor') + '<button type="button" class="ib perigo" data-a="remover" data-p="ficha.extras" data-i="' + i + '" aria-label="Remover">' + ic.del + '</button></div>';
      }).join('') + '<button type="button" class="add" data-a="add" data-p="ficha.extras" data-m="extra">' + ic.mais + 'Informação</button></div>') +
      '</div></div>';
    var mf = N.mapaFonte(f);
    var usando = !mf ? '<div class="alerta">O mapa não tem localização. Preencha o endereço acima ou cole o mapa abaixo.</div>' :
      mf.tipo === 'embed' ? '<div class="alerta info">✓ O mapa usa o código do Google Maps colado abaixo (posição exata).</div>' :
      mf.tipo === 'coord' ? '<div class="alerta info">✓ O mapa usa as coordenadas ' + esc(mf.q) + '.</div>' :
      '<div class="alerta info">O mapa está procurando: <b>' + esc(mf.q) + '</b>. Se o ponto aparecer no lugar errado, cole o código do Google Maps no campo abaixo.</div>';
    var curto = /goo\.gl|g\.co\//i.test(f.mapaLink || '') && !f.mapaBusca ? '<div class="dica">O link curto do celular (maps.app.goo.gl) serve só para o botão: ele não diz ao mapa onde fica.</div>' : '';
    h += '<div class="card"><div class="card-cab"><h2>Mapa</h2></div><div class="card-corpo">' + usando +
      campo('Posição do mapa (código do Google Maps, coordenadas ou endereço)', area('ficha.mapaBusca', f.mapaBusca, 'Cole aqui o código <iframe…> do Google Maps', ' rows="3" data-rr-blur style="min-height:72px;font-size:12.5px"'),
        'Para a posição exata: abra o local no <b>Google Maps</b> › <b>Compartilhar</b> › <b>Incorporar um mapa</b> › <b>Copiar HTML</b> e cole aqui. Também vale coordenadas (ex.: -18.9186, -48.2772) ou um endereço. Vazio = usa o endereço da sede.') +
      campo('Link do botão “Abrir trajeto no mapa”', inp('ficha.mapaLink', f.mapaLink, 'https://maps.app.goo.gl/…', 'url', ' data-rr-blur'), 'Abre o aplicativo de mapas no celular. Pode ser o link curto do Google Maps.') + curto +
      '</div></div>';
    h += '<div class="card"><div class="card-cab"><h2>Imagens do projeto<small>' + imgs.length + '/' + MAX_IMAGENS + ' · seguem a evolução: terreno e projeto, depois a construção</small></h2></div><div class="card-corpo">' +
      (imgs.length ? '' : '<div class="dica" style="margin:0">Nenhuma imagem ainda.</div>') +
      imgs.map(function (m, i) {
        var p = 'ficha.imagens.' + i;
        return '<div class="item"><div class="item-cab"><b>Imagem ' + (i + 1) + '</b>' + botoesItem('ficha.imagens', i, imgs.length) + '</div><div class="midia">' +
          '<button type="button" class="thumb" data-a="trocar-img" data-p="' + p + '.url" style="background-image:url(\'' + esc(N.urlSegura(m.url)) + '\')" aria-label="Trocar imagem">' + (m.url ? '' : 'Enviar') + '</button><div>' +
          inp(p + '.legenda', m.legenda, 'Legenda curta (ex.: Vista do terreno, nov/26)') +
          '<div style="margin-top:8px">' + inp(p + '.alt', m.alt, 'Descrição para acessibilidade (o que aparece na imagem)', 'text', ' data-rr-blur') + '</div>' +
          (m.alt ? '' : '<div class="dica" style="color:#b55816">Falta a descrição para leitores de tela.</div>') + '</div></div></div>';
      }).join('') +
      '<button type="button" class="add" data-a="add-imgs"' + (imgs.length >= MAX_IMAGENS ? ' disabled' : '') + '>' + ic.mais + 'Adicionar imagens</button>' +
      '<div class="dica">As fotos são reduzidas automaticamente (até 1600 px) antes de ir para o site.</div></div></div>';
    h += '<div class="card"><div class="card-cab"><h2>Textos da seção</h2></div><div class="card-corpo"><div class="linha">' +
      campo('Título', inp('secoes.ficha.titulo', S.dados.secoes.ficha.titulo, 'Ficha técnica do projeto')) + campo('Subtítulo (opcional)', inp('secoes.ficha.subtitulo', S.dados.secoes.ficha.subtitulo, '')) + '</div></div></div>';
    return h;
  }

  function edDuvidas() {
    var q = S.dados.duvidas, itens = q.itens;
    var h = cabEditor('Principais dúvidas', 'Perguntas que abrem e fecham ao clique. Use as setas para mudar a ordem.',
      '<button type="button" class="bt verde" data-a="add" data-p="duvidas.itens" data-m="duvida">' + ic.mais + 'Nova pergunta</button>');
    if (!itens.length) h += '<div class="vazio">Nenhuma pergunta ainda.</div>';
    itens.forEach(function (x, i) {
      var p = 'duvidas.itens.' + i, aberto = !!S.abertos[x.id];
      h += '<div class="card' + (aberto ? ' aberto' : '') + '" id="card-' + x.id + '"><div class="card-cab abre" data-a="abrir" data-id="' + x.id + '" role="button" tabindex="0" aria-expanded="' + aberto + '">' +
        '<span class="chip">' + (i + 1) + '</span><h2>' + esc(x.pergunta || 'Pergunta sem texto') + '<small>' + esc(txt(x.resposta) || 'Sem resposta') + '</small></h2>' + botoesItem('duvidas.itens', i, itens.length) + '</div>';
      if (aberto) h += '<div class="card-corpo">' + campo('Pergunta', inp(p + '.pergunta', x.pergunta, 'Ex.: Quando será a mudança?', 'text', ' data-sum="' + x.id + '"')) + campo('Resposta', rico(p + '.resposta', x.resposta, 'Escreva a resposta.', true)) + '</div>';
      h += '</div>';
    });
    h += '<div class="card" style="margin-top:20px"><div class="card-cab"><h2>Formulário de dúvidas</h2></div><div class="card-corpo">' +
      campo('Chamada', inp('duvidas.formTexto', q.formTexto, 'Não encontrou sua dúvida? Envie pelo formulário.')) +
      '<div class="linha">' + campo('Texto do botão', inp('duvidas.formBotao', q.formBotao, 'Enviar uma dúvida')) + campo('Link do formulário', inp('duvidas.formLink', q.formLink, 'https://forms.cloud.microsoft/r/…', 'url', ' data-rr-blur')) + '</div>' + avisoLink(q.formLink) +
      '<div class="linha">' + campo('Título da seção', inp('duvidas.titulo', q.titulo, 'Principais dúvidas')) + campo('Subtítulo (opcional)', inp('duvidas.subtitulo', q.subtitulo, '')) + '</div>' +
      '</div></div>';
    return h;
  }

  function edPesquisa() {
    var p = S.dados.pesquisa;
    return cabEditor('Pesquisa de Expectativas', 'Bloco de destaque para a pesquisa. Raramente muda: basta trocar o texto ou o link.') +
      '<div class="card"><div class="card-corpo" style="padding-top:4px">' +
      campo('Selo', inp('pesquisa.selo', p.selo, 'Pesquisa de Expectativas')) +
      campo('Título', inp('pesquisa.titulo', p.titulo, 'Quais são as suas expectativas?')) +
      campo('Texto', rico('pesquisa.texto', p.texto, 'Explique o objetivo da pesquisa.')) +
      '<div class="linha">' + campo('Texto do botão', inp('pesquisa.botao', p.botao, 'Responder à pesquisa')) + campo('Link da pesquisa', inp('pesquisa.link', p.link, 'https://forms.cloud.microsoft/r/…', 'url', ' data-rr-blur')) + '</div>' + avisoLink(p.link) +
      '<div class="campo">' + chk('pesquisa.oculta', p.oculta, 'Esconder este bloco da página (ex.: quando a pesquisa encerrar)') + '</div>' +
      '</div></div>';
  }

  function edReport() {
    var r = S.dados.report, f = S.dados.rodape;
    return cabEditor('Report e rodapé', 'A faixa verde no fim da página leva ao report oficial da obra. Sem link, o botão não aparece.') +
      '<div class="card"><div class="card-cab"><h2>Report oficial</h2></div><div class="card-corpo">' +
      campo('Chamada', inp('report.texto', r.texto, 'Fique por dentro de cada etapa da construção da nossa Nova Sede')) +
      '<div class="linha">' + campo('Texto do botão', inp('report.botao', r.botao, 'Acessar o report oficial')) + campo('Link do report', inp('report.link', r.link, 'https://…', 'url', ' data-rr-blur')) + '</div>' +
      (r.link ? avisoLink(r.link) : '<div class="alerta">Falta o link do report oficial.</div>') +
      campo('Observação abaixo do botão (opcional)', inp('report.nota', r.nota, 'Ex.: Acesso com seu login corporativo'), 'Use se o report exigir login ou permissão de acesso.') +
      '</div></div>' +
      '<div class="card"><div class="card-cab"><h2>Rodapé</h2></div><div class="card-corpo">' + campo('Texto', inp('rodape.texto', f.texto, 'Comunicação e Marketing · Unimed Uberlândia')) + '</div></div>';
  }

  var EDITORES = { abertura: edAbertura, atualizacoes: edAtualizacoes, ficha: edFicha, duvidas: edDuvidas, pesquisa: edPesquisa, report: edReport };

  // ---------- Telas ----------
  function resumoSecao(id) {
    var d = S.dados;
    if (id === 'atualizacoes') { var n = N.atualizacoesPublicas(d).length; return n + (n === 1 ? ' publicada' : ' publicadas'); }
    if (id === 'ficha') return d.ficha.imagens.length + ' imagem(ns)';
    if (id === 'duvidas') return d.duvidas.itens.length + ' pergunta(s)';
    if (id === 'pesquisa') return d.pesquisa.oculta ? 'Escondida' : (d.pesquisa.link ? 'Com link' : 'Falta o link');
    if (id === 'report') return d.report.link ? 'Com link' : 'Falta o link';
    return 'Banner do topo';
  }
  function renderNav() {
    $('#nav').innerHTML = '<div class="cap">Seções da página</div>' + SECOES.map(function (s) {
      return '<button type="button" class="sec" data-a="secao" data-v="' + s.id + '" aria-current="' + (S.secao === s.id) + '" title="' + esc(s.nome) + '"><span class="sec-ic">' + s.ic + '</span><div><b>' + esc(s.nome) + '</b><small>' + esc(resumoSecao(s.id)) + '</small></div></button>';
    }).join('') + '<div class="nav-rodape">' + (S.sessao ? 'Conectado como <b>' + esc(S.sessao.nome) + '</b>.<br>' : MODO_TESTE ? '<b>Modo de teste</b>: edite e veja a prévia; publicar exige o GitHub.<br>' : '') + 'O rascunho fica salvo neste navegador até você publicar.</div>';
  }
  var renderizando = false;
  function renderEditor() {
    if (renderizando) return;
    renderizando = true;
    var box = $('#editor'), y = box.scrollTop;
    // Tira o foco antes de redesenhar: o "change" do campo dispara aqui, e não no meio da troca.
    if (document.activeElement && box.contains(document.activeElement)) document.activeElement.blur();
    try { box.innerHTML = '<div class="editor-in">' + EDITORES[S.secao]() + '</div>'; } finally { renderizando = false; }
    box.scrollTop = y;
  }
  function renderTudo() { renderNav(); renderEditor(); previa(); atualizarGhBotao(); marcarPendente(); }
  function irPara(secao) {
    S.secao = secao; renderNav(); renderEditor(); $('#editor').scrollTop = 0;
    var s = SECOES.filter(function (x) { return x.id === secao; })[0];
    S.rolarPara = s && s.ancora === 'rodape' ? null : s && s.ancora; previa(true);
    if (s && s.ancora === 'rodape') setTimeout(function () { var f = $('#frame'); try { f.contentWindow.scrollTo(0, f.contentDocument.body.scrollHeight); } catch (e) { /* noop */ } }, 120);
  }

  // ---------- Prévia ----------
  // No modo Computador a página é desenhada a 1280 px e encolhida para caber no painel.
  function ajustarEscala() {
    var palco = $('.prev-palco'), f = $('#frame');
    if (!palco || S.prevModo === 'celular') { f.style.transform = ''; f.style.height = ''; return; }
    var w = palco.clientWidth - 28, h = palco.clientHeight - 28, k = Math.min(1, w / 1280);
    f.style.transform = 'scale(' + k + ')'; f.style.height = Math.round(h / k) + 'px';
  }
  window.addEventListener('resize', ajustarEscala);
  var tPrev = null, previaPronta = false;
  function previa(imediato) { clearTimeout(tPrev); tPrev = setTimeout(enviarPrevia, imediato ? 0 : 280); }
  function enviarPrevia() {
    var f = $('#frame');
    if (!previaPronta || !f.contentWindow || !S.previa) return;
    f.contentWindow.postMessage({ tipo: 'novasede:preview', dados: S.dados, rolarPara: S.rolarPara, abrirAt: S.abrirAt }, '*');
    S.rolarPara = null; S.abrirAt = null;
  }
  window.addEventListener('message', function (ev) { if (ev.data && ev.data.tipo === 'novasede:pronto') { previaPronta = true; enviarPrevia(); } });

  // ---------- Edição de campos ----------
  function mudar(p, v) { por(S.dados, p, v); salvar(); previa(); }
  function ligarEditor() {
    var ed = $('#editor');
    ed.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.dataset.rich) { mudar(t.dataset.rich, t.innerHTML); return; }
      if (!t.dataset.p) return;
      var v = t.type === 'checkbox' ? t.checked : t.value;
      mudar(t.dataset.p, v);
      if (t.dataset.cont) { var c = ed.querySelector('[data-cont-de="' + t.dataset.p + '"]'); if (c) { c.textContent = v.length + '/' + t.dataset.cont; c.classList.toggle('passou', v.length > +t.dataset.cont); } }
      if (t.dataset.sum) {
        var card = document.getElementById('card-' + t.dataset.sum), h2 = card && card.querySelector('.card-cab h2');
        if (h2 && t.dataset.p.match(/\.(titulo|pergunta)$/)) h2.firstChild.textContent = v || 'Sem título';
        if (h2 && /\.resumo$/.test(t.dataset.p)) h2.querySelector('small').textContent = v || 'Sem resumo';
      }
      if (t.type === 'checkbox' || t.hasAttribute('data-rr')) { renderEditor(); renderNav(); }
    });
    ed.addEventListener('change', function (ev) { if (ev.target.hasAttribute('data-rr-blur')) setTimeout(function () { renderEditor(); renderNav(); previa(true); }, 0); });
    ed.addEventListener('paste', function (ev) {
      var t = ev.target.closest('[data-rich]'); if (!t) return;
      ev.preventDefault();
      var cd = ev.clipboardData, html = cd.getData('text/html');
      document.execCommand('insertHTML', false, html ? N.sanitizar(html.replace(/<!--[\s\S]*?-->/g, '')) : N.sanitizar(cd.getData('text/plain')));
    });
    ed.addEventListener('mousedown', function (ev) { if (ev.target.closest('.rt-bar button')) ev.preventDefault(); });
    ed.addEventListener('keydown', function (ev) {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[data-a="abrir"]')) { ev.preventDefault(); ev.target.click(); }
    });
  }
  function comandoRico(btn) {
    var ed = btn.closest('.rt').querySelector('[data-rich]');
    ed.focus();
    var cmd = btn.dataset.cmd, s = window.getSelection();
    if (cmd === 'bold' || cmd === 'italic') document.execCommand(cmd);
    else if (cmd === 'lista') document.execCommand('insertUnorderedList');
    else if (cmd === 'numerada') document.execCommand('insertOrderedList');
    else if (cmd === 'limpar') { document.execCommand('removeFormat'); document.execCommand('unlink'); }
    else if (cmd === 'link') {
      if (!s.rangeCount || s.isCollapsed) { toast('Selecione o texto que vai virar link.'); return; }
      var r = s.getRangeAt(0).cloneRange();
      modal('<h3>Inserir link</h3><p>Para onde o texto selecionado deve levar?</p><div class="campo"><label for="lk">Endereço</label><input type="url" id="lk" placeholder="https://…"></div><div class="modal-acoes"><button type="button" class="bt cinza" data-a2="tirar">Tirar link</button><button type="button" class="bt cinza" data-fechar>Cancelar</button><button type="button" class="bt verde" data-a2="ok">Inserir</button></div>', function (m, fechar) {
        var aplica = function (tirar) {
          ed.focus(); s.removeAllRanges(); s.addRange(r);
          if (tirar) document.execCommand('unlink');
          else { var u = N.urlSegura(m.querySelector('#lk').value); if (!u) { toast('Endereço inválido.'); return; } document.execCommand('createLink', false, u); }
          mudar(ed.dataset.rich, ed.innerHTML); fechar();
        };
        m.querySelector('[data-a2="ok"]').addEventListener('click', function () { aplica(false); });
        m.querySelector('[data-a2="tirar"]').addEventListener('click', function () { aplica(true); });
        m.querySelector('#lk').addEventListener('keydown', function (e) { if (e.key === 'Enter') aplica(false); });
      });
      return;
    }
    mudar(ed.dataset.rich, ed.innerHTML);
  }

  // ---------- Imagens ----------
  function lerImagem(file) {
    return new Promise(function (ok, erro) {
      if (!/^image\//.test(file.type)) { erro(new Error('tipo')); return; }
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
          if (Math.max(w, h) > max) { var k = max / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
          ok(cv.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = function () { erro(new Error('img')); };
        img.src = fr.result;
      };
      fr.onerror = erro;
      fr.readAsDataURL(file);
    });
  }
  var alvoUpload = null;
  $('#arquivo').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f || !alvoUpload) return;
    var p = alvoUpload;
    lerImagem(f).then(function (url) { mudar(p, url); renderEditor(); }).catch(function () { toast('Não consegui ler esse arquivo de imagem.'); });
  });
  $('#arquivo-multi').addEventListener('change', function () {
    var fs = Array.prototype.slice.call(this.files); this.value = '';
    var l = S.dados.ficha.imagens, vagas = MAX_IMAGENS - l.length;
    if (fs.length > vagas) toast('Cabem mais ' + vagas + ' imagem(ns). As demais foram ignoradas.');
    Promise.all(fs.slice(0, vagas).map(function (f) { return lerImagem(f).catch(function () { return null; }); })).then(function (urls) {
      urls.filter(Boolean).forEach(function (u) { l.push({ url: u, legenda: '', alt: '' }); });
      salvar(); renderTudo();
      toast('Imagens adicionadas. Escreva a legenda e a descrição de cada uma.');
    });
  });

  // ---------- Ações ----------
  var MODELOS = { extra: function () { return { rotulo: '', valor: '' }; }, duvida: function () { return { id: uid('q'), pergunta: '', resposta: '' }; } };
  function acharAt(id) { return S.dados.atualizacoes.filter(function (a) { return a.id === id; })[0]; }
  function acao(btn) {
    var a = btn.dataset.a, p = btn.dataset.p, i = +btn.dataset.i;
    switch (a) {
      case 'secao': return irPara(btn.dataset.v);
      case 'menu': var dd = $('#menu-mais'); dd.classList.toggle('aberto'); btn.setAttribute('aria-expanded', dd.classList.contains('aberto')); return;
      case 'toggle-previa': S.previa = !S.previa; $('#previa').classList.toggle('fechado', !S.previa); btn.setAttribute('aria-pressed', S.previa); if (S.previa) { ajustarEscala(); previa(true); } return;
      case 'prev-modo': S.prevModo = btn.dataset.v; $('#previa').classList.toggle('celular', S.prevModo === 'celular');
        document.querySelectorAll('[data-a="prev-modo"]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === S.prevModo); }); ajustarEscala(); return;
      case 'github': return modalGithub();
      case 'equipe': return modalEquipe();
      case 'incorporar': return modalIncorporar();
      case 'publicar': return publicar();
      case 'buscar-site': return buscarSite(false);
      case 'exportar': return baixar('novasede-backup-' + hojeISO() + '.json', JSON.stringify(S.dados, null, 1));
      case 'importar': return $('#arquivo-json').click();
      case 'baixar-site': return prepararSite().then(function (d) { baixar('dados.json', JSON.stringify(d, null, 1)); toast('dados.json baixado. As imagens novas só sobem pelo botão Publicar.', 5000); });
      case 'set': mudar(p, btn.dataset.v); renderEditor(); return;
      case 'abrir': S.abertos[btn.dataset.id] = !S.abertos[btn.dataset.id]; renderEditor(); if (S.secao === 'atualizacoes' && S.abertos[btn.dataset.id]) { S.abrirAt = btn.dataset.id; previa(true); } return;
      case 'nova-at':
        var nova = { id: uid('at'), criado: new Date().toISOString(), data: hojeISO(), titulo: '', resumo: '', modo: 'link', link: '', texto: '', oculta: false };
        S.dados.atualizacoes.push(nova); S.abertos = {}; S.abertos[nova.id] = true; salvar(); renderTudo();
        setTimeout(function () { var el = $('#card-' + nova.id + ' input[type=text]'); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }, 30);
        return;
      case 'ver-at': S.abrirAt = btn.dataset.id; previa(true); return;
      case 'remover-at':
        var at = acharAt(btn.dataset.id);
        confirmar('Excluir atualização?', '“' + esc(at.titulo || 'Sem título') + '” sai da página na próxima publicação. Se quiser só tirar do ar e guardar, use <b>Ocultar</b>.', 'Excluir', function () {
          S.dados.atualizacoes = S.dados.atualizacoes.filter(function (x) { return x.id !== at.id; }); salvar(); renderTudo();
        });
        return;
      case 'add':
        var l = pegar(S.dados, p); var novo = MODELOS[btn.dataset.m]();
        l.push(novo); if (novo.id) { S.abertos = {}; S.abertos[novo.id] = true; }
        salvar(); renderTudo();
        if (novo.id) setTimeout(function () { var el = $('#card-' + novo.id + ' input'); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }, 30);
        return;
      case 'remover':
        var lr = pegar(S.dados, p);
        var tira = function () { lr.splice(i, 1); salvar(); renderTudo(); };
        if (p === 'duvidas.itens') confirmar('Excluir pergunta?', '“' + esc(lr[i].pergunta || 'Sem texto') + '” sai da página na próxima publicação.', 'Excluir', tira);
        else if (p === 'ficha.imagens') confirmar('Excluir imagem?', 'A imagem ' + (i + 1) + ' sai da página na próxima publicação.', 'Excluir', tira);
        else tira();
        return;
      case 'mover':
        var lm = pegar(S.dados, p), j = i + (+btn.dataset.d);
        if (j < 0 || j >= lm.length) return;
        var t = lm[i]; lm[i] = lm[j]; lm[j] = t; salvar(); renderEditor(); previa(true); return;
      case 'trocar-img': alvoUpload = p; return $('#arquivo').click();
      case 'add-imgs': return $('#arquivo-multi').click();
    }
  }
  document.addEventListener('click', function (ev) {
    var cmd = ev.target.closest('[data-cmd]'); if (cmd) { comandoRico(cmd); return; }
    var b = ev.target.closest('[data-a]');
    if (!ev.target.closest('.menu-wrap')) { $('#menu-mais').classList.remove('aberto'); $('#btn-mais').setAttribute('aria-expanded', 'false'); }
    if (!b || b.disabled) return;
    if (b.closest('#menu-mais')) $('#menu-mais').classList.remove('aberto');
    if (b.closest('.grupo') && b.closest('[data-a="abrir"]')) ev.stopPropagation();
    acao(b);
  }, true);

  // ---------- Publicação ----------
  function walk(o, fn) {
    if (Array.isArray(o)) o.forEach(function (v, i) { if (typeof v === 'string') o[i] = fn(v); else walk(v, fn); });
    else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (typeof o[k] === 'string') o[k] = fn(o[k]); else walk(o[k], fn); });
  }
  function prepararSite() {
    var d = clone(S.dados);
    d.atualizacoes.forEach(function (a) { if (a.texto) a.texto = N.sanitizar(a.texto); });
    d.duvidas.itens = d.duvidas.itens.filter(function (q) { return q.pergunta; });
    d.duvidas.itens.forEach(function (q) { q.resposta = N.sanitizar(q.resposta); });
    if (d.pesquisa.texto) d.pesquisa.texto = N.sanitizar(d.pesquisa.texto);
    d.ficha.imagens = d.ficha.imagens.filter(function (m) { return m.url; });
    d.atualizado = new Date().toISOString();
    return Promise.resolve(d);
  }
  function verificar() {
    var d = S.dados, prob = [];
    d.atualizacoes.forEach(function (a) {
      if (a.oculta) return;
      if (!a.titulo) prob.push('Uma atualização está sem título.');
      if (!a.data) prob.push('A atualização “' + (a.titulo || 'sem título') + '” está sem data.');
      if (a.modo === 'link' && !a.link) prob.push('A atualização “' + (a.titulo || 'sem título') + '” está sem o link do comunicado.');
      if (a.modo === 'texto' && !txt(a.texto)) prob.push('A atualização “' + (a.titulo || 'sem título') + '” está sem o texto completo.');
    });
    d.ficha.imagens.forEach(function (m, i) { if (m.url && !m.alt) prob.push('A imagem ' + (i + 1) + ' da Ficha técnica está sem descrição para acessibilidade.'); });
    d.duvidas.itens.forEach(function (q) { if (q.pergunta && !txt(q.resposta)) prob.push('A pergunta “' + q.pergunta + '” está sem resposta.'); });
    if (/DesignPage|subpage=design/i.test(d.pesquisa.link || '') && !d.pesquisa.oculta) prob.push('O link da Pesquisa de Expectativas é o de edição do formulário: quem não é dono não consegue responder.');
    return prob;
  }
  function publicar() {
    var prob = verificar();
    var lista = prob.length ? '<div class="alerta"><b>Antes de publicar, confira:</b><ul style="margin:6px 0 0 18px">' + prob.slice(0, 8).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '';
    modal('<h3>Publicar no site?</h3><p>' + (temAlteracoes() ? 'As alterações feitas aqui vão para a página oficial. O site atualiza em cerca de um minuto.' : 'Não há alterações em relação ao que já está no site. Publicar de novo mesmo assim?') + '</p>' + lista +
      '<div class="modal-acoes"><button type="button" class="bt cinza" data-fechar>Cancelar</button><button type="button" class="bt verde" data-ok>' + (prob.length ? 'Publicar assim mesmo' : 'Publicar') + '</button></div>', function (m, fechar) {
      m.querySelector('[data-ok]').addEventListener('click', function () { fechar(); sincronizar(); });
    });
  }

  function ghPronto() { var g = S.gh; return !!(g.owner && g.repo && g.token); }
  function caminho(arq) { var pre = (S.gh.pasta || '').replace(/^\/+|\/+$/g, ''); return (pre ? pre + '/' : '') + arq; }
  function gh(metodo, rota, corpo) {
    var g = S.gh;
    return fetch('https://api.github.com/repos/' + encodeURIComponent(g.owner) + '/' + encodeURIComponent(g.repo) + rota, {
      method: metodo,
      headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
      body: corpo ? JSON.stringify(corpo) : undefined
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok, corpo: j }; }); });
  }
  function b64utf8(s) { var b = new TextEncoder().encode(s), out = ''; for (var i = 0; i < b.length; i += 8192) out += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(out); }
  function putArquivo(arq, base64, msg) {
    var ramo = S.gh.branch || 'main';
    var rota = '/contents/' + caminho(arq).split('/').map(encodeURIComponent).join('/');
    return gh('GET', rota + '?ref=' + encodeURIComponent(ramo)).then(function (r) {
      var corpo = { message: msg, content: base64, branch: ramo };
      if (r.ok && r.corpo.sha) corpo.sha = r.corpo.sha;
      return gh('PUT', rota, corpo);
    });
  }
  function hash(s) {
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('').slice(0, 16); });
  }

  var publicando = false;
  function sincronizar() {
    if (publicando) return;
    if (!ghPronto()) {
      modal('<h3>Falta conectar o GitHub</h3><p>Para publicar, entre com seu usuário e senha da equipe (na página do montador no GitHub Pages) ou, se você é o administrador, conecte o token no botão <b>GitHub</b>. Outra opção: baixe o <b>dados.json</b> e suba no repositório.</p>' +
        '<div class="modal-acoes"><button type="button" class="bt cinza" data-fechar>Depois</button><button type="button" class="bt cinza" data-baixa>Baixar dados.json</button><button type="button" class="bt verde" data-gh>Conectar GitHub</button></div>', function (m, fechar) {
        m.querySelector('[data-baixa]').addEventListener('click', function () { fechar(); acao({ dataset: { a: 'baixar-site' } }); });
        m.querySelector('[data-gh]').addEventListener('click', function () { fechar(); modalGithub(); });
      });
      return;
    }
    publicando = true; toast('Enviando para o site…', 60000);
    var enviadas = {};
    try { enviadas = JSON.parse(localStorage.getItem(ENVIADAS_KEY)) || {}; } catch (e) { enviadas = {}; }
    var final = null;
    prepararSite().then(function (d) {
      var dataUrls = [];
      walk(d, function (v) { if (/^data:image\//.test(v) && dataUrls.indexOf(v) < 0) dataUrls.push(v); return v; });
      var mapa = {};
      return dataUrls.reduce(function (pr, u) {
        return pr.then(function () {
          return hash(u).then(function (h) {
            var nome = 'imagens/' + h + '.jpg';
            mapa[u] = nome;
            if (enviadas[S.gh.repo + ':' + nome]) return;
            return putArquivo(nome, u.split(',')[1], 'Imagem da Nova Sede').then(function (r) {
              if (!r.ok) throw new Error('img ' + r.status);
              enviadas[S.gh.repo + ':' + nome] = 1;
            });
          });
        });
      }, Promise.resolve()).then(function () {
        try { localStorage.setItem(ENVIADAS_KEY, JSON.stringify(enviadas)); } catch (e) { /* noop */ }
        walk(d, function (v) { return mapa[v] || v; });
        final = d;
        return putArquivo('dados.json', b64utf8(JSON.stringify(d, null, 1)), 'Nova Sede: atualização pelo montador' + (S.sessao ? ' · ' + S.sessao.nome : ''));
      });
    }).then(function (r) {
      publicando = false;
      if (r.ok) {
        // As imagens passam a apontar para o arquivo publicado: o rascunho fica leve e igual ao site.
        S.dados = normalizar(clone(final)); S.base = assinatura(S.dados); salvar(); renderTudo();
        toast('Publicado. A página atualiza em cerca de um minuto.', 5000);
      }
      else if (r.status === 401) toast('Token inválido ou expirado. Peça ao administrador para trocar o token.', 6000);
      else if (r.status === 404) toast('Repositório não encontrado. Confira o nome e as permissões do token.', 6000);
      else if (r.status === 403) toast('O token não tem permissão de escrita. No GitHub, edite o token e deixe Contents em Read and write.', 8000);
      else if (r.status === 409) toast('Outra pessoa publicou ao mesmo tempo. Tente de novo em instantes.', 6000);
      else toast('O GitHub recusou o envio (erro ' + r.status + (r.corpo && r.corpo.message ? ': ' + r.corpo.message : '') + ').', 7000);
    }).catch(function (err) {
      publicando = false;
      toast('Não consegui falar com o GitHub' + (/img/.test(err && err.message) ? ' ao enviar uma imagem' : '') + '. Tente de novo.', 6500);
    });
  }

  // Busca o que está no site. Se não houver alterações locais, carrega direto;
  // se houver, pergunta (assim duas pessoas editando não se atropelam).
  function buscarSite(silencioso) {
    var raw = S.gh.owner && S.gh.repo ? 'https://raw.githubusercontent.com/' + S.gh.owner + '/' + S.gh.repo + '/' + (S.gh.branch || 'main') + '/' + caminho('dados.json') + '?t=' + Date.now() : null;
    var local = function () { return fetch('dados.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    var busca = MODO_TESTE || !raw ? local() : fetch(raw, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(local);
    return busca.then(function (rem) {
      var aplica = function () { S.dados = normalizar(rem); S.base = assinatura(S.dados); salvar(); renderTudo(); if (!silencioso) toast('Versão publicada carregada.'); };
      var mesmaBase = S.dados && rem.atualizado && S.dados.atualizado === rem.atualizado;
      if (!S.dados) return aplica();
      if (silencioso) {
        if (!temAlteracoes()) { if (!mesmaBase) aplica(); return; }
        if (mesmaBase) return;
        confirmar('Há uma versão mais nova no site', 'Alguém publicou depois que você começou a editar. Você tem alterações não publicadas aqui. Carregar a versão do site <b>descarta as suas alterações</b>; manter as suas e publicar <b>substitui</b> o que a outra pessoa publicou.', 'Carregar a do site', aplica);
        return;
      }
      if (!temAlteracoes()) return aplica();
      confirmar('Buscar a versão publicada?', 'As alterações que ainda não foram publicadas serão descartadas.', 'Buscar', aplica);
    }).catch(function () { if (!silencioso) toast('Não encontrei o dados.json publicado.'); throw new Error('sem'); });
  }

  // ---------- GitHub, equipe e login ----------
  function atualizarGhBotao() { $('#gh-dot').classList.toggle('ok', ghPronto()); $('#btn-gh').title = ghPronto() ? 'Conectado a ' + S.gh.owner + '/' + S.gh.repo : 'GitHub não configurado'; }
  function modalGithub() {
    var g = S.gh;
    modal('<h3>Publicar direto no GitHub</h3><p>O montador envia o <b>dados.json</b> (e as imagens) para o repositório da página. O site atualiza sozinho.</p>' +
      '<div class="linha"><div class="campo"><label for="g1">Usuário ou organização</label><input type="text" id="g1" value="' + esc(g.owner || '') + '"></div><div class="campo"><label for="g2">Repositório</label><input type="text" id="g2" value="' + esc(g.repo || '') + '"></div></div>' +
      '<div class="linha"><div class="campo"><label for="g3">Branch</label><input type="text" id="g3" value="' + esc(g.branch || 'main') + '"></div><div class="campo"><label for="g4">Pasta no repositório</label><input type="text" id="g4" value="' + esc(g.pasta || '') + '" placeholder="vazio = raiz"></div></div>' +
      (S.sessao ? '<input type="hidden" id="g5" value="' + esc(g.token || '') + '"><div class="alerta info">Você entrou como <b>' + esc(S.sessao.nome) + '</b>: o token da equipe já está em uso.</div>' :
        '<div class="campo"><label for="g5">Token de acesso</label><input type="password" id="g5" value="' + esc(g.token || '') + '" placeholder="github_pat_…" autocomplete="off"><div class="dica">Fica guardado só neste navegador. Use um <b>fine-grained token</b> só deste repositório, com permissão <i>Contents: Read and write</i>.</div></div>') +
      '<div id="g-status" class="dica" role="status"></div>' +
      '<div class="alerta info"><b>Equipe:</b> depois de testar o token, cadastre quem vai usar o montador com usuário e senha. <button type="button" class="mini" style="height:30px;margin-left:6px" data-equipe>Gerenciar equipe</button></div>' +
      '<div class="modal-acoes"><button type="button" class="bt cinza" data-fechar>Fechar</button><button type="button" class="bt cinza" data-testar>Testar conexão</button><button type="button" class="bt verde" data-salvar>Salvar</button></div>', function (m, fechar) {
      var ler = function () { return { owner: m.querySelector('#g1').value.trim(), repo: m.querySelector('#g2').value.trim(), branch: m.querySelector('#g3').value.trim() || 'main', pasta: m.querySelector('#g4').value.trim(), token: m.querySelector('#g5').value.trim() }; };
      var guarda = function () { S.gh = ler(); if (!S.sessao) { try { localStorage.setItem(GH_KEY, JSON.stringify(S.gh)); } catch (e) { /* noop */ } } atualizarGhBotao(); };
      m.querySelector('[data-salvar]').addEventListener('click', function () { guarda(); fechar(); toast(ghPronto() ? 'GitHub configurado.' : 'Configuração salva (incompleta).'); });
      m.querySelector('[data-equipe]').addEventListener('click', function () { guarda(); fechar(); modalEquipe(); });
      m.querySelector('[data-testar]').addEventListener('click', function () {
        guarda(); var st = m.querySelector('#g-status');
        if (!ghPronto()) { st.textContent = 'Preencha usuário, repositório e token.'; return; }
        st.textContent = 'Testando…';
        gh('GET', '').then(function (r) {
          if (r.ok) st.textContent = r.corpo.permissions && r.corpo.permissions.push ? '✓ Conectado a ' + r.corpo.full_name + '.' : 'Conectado, mas sem permissão de escrita neste repositório.';
          else st.textContent = r.status === 401 ? 'Token inválido ou expirado.' : r.status === 404 ? 'Repositório não encontrado: confira o nome e as permissões do token.' : 'Erro ' + r.status + '.';
        }).catch(function () { st.textContent = 'Não consegui falar com o GitHub a partir desta página.'; });
      });
    });
  }

  function lerAcessoPublico() {
    var g = S.gh;
    var raw = 'https://raw.githubusercontent.com/' + g.owner + '/' + g.repo + '/' + (g.branch || 'main') + '/' + caminho('acesso.json') + '?t=' + Date.now();
    return fetch(raw, { cache: 'no-store' }).then(function (r) { if (r.ok) return r.json(); throw new Error('raw'); })
      .catch(function () { return fetch('acesso.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }); });
  }
  function kAtual() {
    if (S.sessao && S.sessao.k) return S.sessao.k;
    try { return localStorage.getItem(EQUIPE_K_KEY) || ''; } catch (e) { return ''; }
  }
  function guardarSessao(s, lembrar) { try { (lembrar === false ? sessionStorage : localStorage).setItem(SESS_KEY, JSON.stringify(s)); } catch (e) { /* cota */ } }
  function lerSessao() { try { return JSON.parse(sessionStorage.getItem(SESS_KEY) || localStorage.getItem(SESS_KEY) || 'null'); } catch (e) { return null; } }
  function sair() { try { sessionStorage.removeItem(SESS_KEY); localStorage.removeItem(SESS_KEY); } catch (e) { /* noop */ } location.reload(); }
  function atualizarSessaoTopo() {
    var b = $('#btn-sair');
    if (!S.sessao) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'btn-sair'; b.className = 'tb esconde'; b.addEventListener('click', sair); $('#btn-gh').parentNode.insertBefore(b, $('#btn-gh')); }
    b.textContent = S.sessao.nome + ' · Sair';
  }

  function telaLogin() {
    var f = document.createElement('div');
    f.className = 'login-fundo';
    f.innerHTML = '<form class="login" autocomplete="on"><div class="login-folha" aria-hidden="true">' + $('.marca-ic').innerHTML + '</div>' +
      '<h1>RUMO À <em>#NOVASEDE</em></h1><p>Montador da página oficial · Comunicação e Marketing</p>' +
      '<label for="lg-u">Usuário</label><input type="text" id="lg-u" autocomplete="username" required>' +
      '<label for="lg-s">Senha</label><input type="password" id="lg-s" autocomplete="current-password" required>' +
      '<label class="check" style="margin-top:12px"><input type="checkbox" id="lg-l" checked> Manter conectado neste computador</label>' +
      '<button type="submit" class="bt verde" style="width:100%;height:46px;justify-content:center;margin-top:16px">Entrar</button>' +
      '<div class="login-erro" role="alert"></div>' +
      '<button type="button" class="login-admin">Administrador: configurar com token</button></form>';
    document.body.appendChild(f);
    var erro = f.querySelector('.login-erro');
    f.querySelector('#lg-u').focus();
    f.querySelector('.login-admin').addEventListener('click', function () { f.remove(); modalGithub(); });
    f.querySelector('form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nome = f.querySelector('#lg-u').value.trim(), senha = f.querySelector('#lg-s').value;
      var btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Entrando…'; erro.textContent = '';
      var falha = function (m) { btn.disabled = false; btn.textContent = 'Entrar'; erro.textContent = m; };
      lerAcessoPublico().then(function (acesso) {
        if (!acesso || !acesso.cofre) { falha('A equipe ainda não foi configurada pelo administrador.'); return; }
        var u = (acesso.usuarios || []).filter(function (x) { return x.nome.toLowerCase() === nome.toLowerCase(); })[0];
        if (!u) { falha('Usuário ou senha incorretos.'); return; }
        return CR.abreSenha(senha, u.chave).then(function (o) {
          return CR.abreK(o.k, acesso.cofre).then(function (cofre) {
            var sess = { nome: u.nome, k: o.k, token: cofre.token };
            guardarSessao(sess, f.querySelector('#lg-l').checked);
            S.sessao = { nome: sess.nome, k: sess.k };
            S.gh = Object.assign({}, REPO_PADRAO, { token: sess.token });
            f.remove(); atualizarGhBotao(); atualizarSessaoTopo(); renderNav();
            toast('Olá, ' + sess.nome + '!');
            buscarSite(true).catch(function () { /* sem dados */ });
          });
        }).catch(function () { falha('Usuário ou senha incorretos.'); });
      }).catch(function () { falha('Não consegui falar com o GitHub a partir desta página.'); });
    });
  }

  function lerEquipe() {
    return gh('GET', '/contents/' + caminho('acesso.json') + '?ref=' + encodeURIComponent(S.gh.branch || 'main') + '&t=' + Date.now()).then(function (r) {
      if (r.status === 404) return { acesso: { v: 1, usuarios: [], cofre: null }, sha: undefined };
      if (!r.ok) throw new Error('erro ' + r.status);
      var bin = atob(r.corpo.content.replace(/\n/g, '')), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { acesso: JSON.parse(new TextDecoder().decode(bytes)), sha: r.corpo.sha };
    });
  }
  function modalEquipe() {
    if (!ghPronto()) { toast('Configure e teste o token do GitHub primeiro.'); modalGithub(); return; }
    var eq = null, sha, k = kAtual();
    modal('<h3>Equipe do montador</h3><p>Quem estiver aqui entra no montador só com usuário e senha, sem ver o token. O token fica guardado criptografado no repositório.</p>' +
      '<div id="eq-lista" style="margin-top:14px"><p>Carregando…</p></div>' +
      '<div class="campo"><label>Adicionar pessoa</label><div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px"><input type="text" id="eq-n" placeholder="Usuário (ex.: Laura)" autocomplete="off"><input type="password" id="eq-s" placeholder="Senha (mín. 10)" autocomplete="new-password"><button type="button" class="mini" style="height:40px" data-add>Adicionar</button></div>' +
      '<div class="dica">Previstos no descritivo: Joander, Laura Reis, Nycolas e Ana Veloso. Para trocar a senha de alguém, adicione de novo com o mesmo usuário.</div></div>' +
      '<div id="eq-st" class="dica" role="status"></div>' +
      '<div class="modal-acoes"><button type="button" class="bt cinza" data-fechar>Fechar</button><button type="button" class="bt verde" data-salvar>Salvar equipe</button></div>', function (m) {
      var st = m.querySelector('#eq-st');
      var desenha = function () {
        var us = (eq && eq.usuarios) || [];
        m.querySelector('#eq-lista').innerHTML = us.length ? us.map(function (u, i) {
          return '<div class="flex" style="justify-content:space-between;padding:9px 12px;background:#f5f5f3;border-radius:9px;margin-top:6px"><b style="font-size:13.5px">' + esc(u.nome) + '</b><button type="button" class="mini" style="height:30px;color:#b55816" data-rem="' + i + '">Remover</button></div>';
        }).join('') : '<p>Nenhuma pessoa ainda.</p>';
        if (eq && eq.cofre && us.length && !k) st.innerHTML = '<span style="color:#b55816">Este navegador não tem a chave da equipe. Entre com um usuário da equipe para mexer nela, ou <button type="button" class="mini" style="height:28px" data-reset>Recomeçar equipe</button> (as senhas atuais deixam de valer).</span>';
      };
      lerEquipe().then(function (r) { eq = r.acesso; sha = r.sha; desenha(); }).catch(function (e) { st.textContent = 'Não consegui ler a equipe (' + e.message + ').'; });
      m.addEventListener('click', function (ev) {
        var rem = ev.target.closest('[data-rem]');
        if (rem) { eq.usuarios.splice(+rem.dataset.rem, 1); desenha(); st.textContent = 'Removido. Clique em Salvar equipe.'; return; }
        if (ev.target.closest('[data-reset]')) {
          k = CR.novaK(); try { localStorage.setItem(EQUIPE_K_KEY, k); } catch (e) { /* noop */ }
          eq.usuarios = []; eq.cofre = null; desenha(); st.textContent = 'Equipe zerada. Adicione as pessoas e salve.'; return;
        }
        if (ev.target.closest('[data-add]')) {
          var nome = m.querySelector('#eq-n').value.trim(), senha = m.querySelector('#eq-s').value;
          if (!eq) return;
          if (!nome) { st.textContent = 'Informe o usuário.'; return; }
          if (senha.length < 10) { st.textContent = 'Use uma senha com pelo menos 10 caracteres.'; return; }
          if (!k) {
            if (eq.cofre && eq.usuarios.length) { st.textContent = 'Entre com um usuário da equipe ou recomece a equipe.'; return; }
            k = CR.novaK(); try { localStorage.setItem(EQUIPE_K_KEY, k); } catch (e) { /* noop */ }
          }
          CR.comSenha(senha, { k: k }).then(function (chave) {
            eq.usuarios = (eq.usuarios || []).filter(function (u) { return u.nome.toLowerCase() !== nome.toLowerCase(); }).concat([{ nome: nome, chave: chave }]);
            m.querySelector('#eq-n').value = ''; m.querySelector('#eq-s').value = '';
            desenha(); st.textContent = nome + ' adicionado(a). Clique em Salvar equipe.';
          });
        }
        if (ev.target.closest('[data-salvar]')) {
          if (!eq || !eq.usuarios.length) { st.textContent = 'Adicione pelo menos uma pessoa.'; return; }
          if (!k) { st.textContent = 'Falta a chave da equipe.'; return; }
          st.textContent = 'Salvando…';
          CR.comK(k, { token: S.gh.token }).then(function (cofre) {
            var corpo = { message: 'Montador Nova Sede: equipe atualizada' + (S.sessao ? ' · ' + S.sessao.nome : ''), content: b64utf8(JSON.stringify({ v: 1, usuarios: eq.usuarios, cofre: cofre }, null, 1)), branch: S.gh.branch || 'main' };
            if (sha) corpo.sha = sha;
            return gh('PUT', '/contents/' + caminho('acesso.json'), corpo);
          }).then(function (r) {
            if (!r.ok) { st.innerHTML = r.status === 403 ? '<span style="color:#b55816"><b>O token não tem permissão de escrita neste repositório.</b> No GitHub, edite o token e deixe <b>Contents</b> em <b>Read and write</b>.</span>' : 'Erro ' + r.status + ' ao salvar' + (r.corpo && r.corpo.message ? ': ' + esc(r.corpo.message) : '') + '.'; return; }
            sha = r.corpo.content && r.corpo.content.sha;
            st.textContent = '✓ Equipe salva. Em cerca de um minuto, quem estiver na lista já consegue entrar.';
          }).catch(function () { st.textContent = 'Não consegui falar com o GitHub.'; });
        }
      });
    });
  }

  function urlSite() {
    var g = S.gh;
    if (/github\.io$/.test(location.hostname)) return location.origin + location.pathname.replace(/montador\.html$/, '');
    if (g.owner && g.repo) return 'https://' + g.owner.toLowerCase() + '.github.io/' + g.repo + '/';
    return 'https://SEU-USUARIO.github.io/SEU-REPOSITORIO/';
  }
  // Código do bloco Embed (HTML) do Framer: cria o iframe, ajusta a altura sozinho,
  // faz o menu rolar a página do Framer e repassa links diretos (#duvidas, ?atualizacao=…).
  function snippetFramer(u) {
    return '<div style="width:100%">\n  <iframe id="novasede" title="RUMO À #NOVASEDE"\n    style="width:100%;height:3200px;border:0;display:block;overflow:hidden"\n    scrolling="no" allow="clipboard-write"></iframe>\n</div>\n<script>\n(function () {\n  var BASE = "' + u + '";\n  var TOPO = 0; // altura do menu fixo do Framer, se houver (ex.: 72)\n  var f = document.getElementById("novasede");\n  var origem = new URL(BASE).origin;\n  var q = new URLSearchParams("embed=altura");\n  var pg = new URLSearchParams(location.search);\n  if (pg.get("atualizacao")) q.set("atualizacao", pg.get("atualizacao"));\n  f.src = BASE + "?" + q.toString() + location.hash;\n  window.addEventListener("message", function (e) {\n    if (e.origin !== origem || !e.data) return;\n    if (e.data.tipo === "novasede:altura") {\n      var h = parseInt(e.data.altura, 10);\n      if (h > 200) f.style.height = h + "px";\n    }\n    if (e.data.tipo === "novasede:rolar") {\n      var y = f.getBoundingClientRect().top + window.scrollY + e.data.y - TOPO;\n      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });\n    }\n  });\n  window.addEventListener("hashchange", function () {\n    f.contentWindow.postMessage({ tipo: "novasede:ir", hash: location.hash }, origem);\n  });\n})();\n<\/script>';
  }
  function modalIncorporar() {
    var u = urlSite();
    modal('<h3>Colocar no Framer</h3>' +
      '<p><b>Jeito recomendado:</b> bloco <b>Embed</b> no modo <b>URL</b>, com o endereço abaixo. Largura <b>Fill</b> e altura <b>100vh</b> (a tela toda). A página rola por dentro do bloco, com o menu fixo no topo.</p>' +
      '<div class="campo"><label>Endereço (Embed › URL)</label><div class="flex"><input type="text" readonly value="' + esc(u) + '" id="u1"><button type="button" class="mini" data-copia="u1">Copiar</button></div></div>' +
      '<details style="margin-top:16px"><summary style="cursor:pointer;font-weight:700;color:#00433f">Alternativa: altura automática (Embed › HTML)</summary>' +
      '<p style="margin-top:8px">O bloco cresce junto com a página e quem rola é a página do Framer. Só funciona se o Framer não colocar o código dentro de uma caixa própria; se a página tremer ou o menu não rolar, use o jeito recomendado.</p>' +
      '<pre id="s1">' + esc(snippetFramer(u)) + '</pre><button type="button" class="mini" data-copia="s1" style="margin-top:6px">Copiar</button></details>' +
      (u.indexOf('SEU-') >= 0 ? '<div class="alerta">Configure o GitHub para o endereço sair preenchido.</div>' : '') +
      '<div class="modal-acoes"><button type="button" class="bt verde" data-fechar>Pronto</button></div>', function (m) {
      m.querySelectorAll('[data-copia]').forEach(function (b) {
        b.addEventListener('click', function () { var el = m.querySelector('#' + b.dataset.copia); navigator.clipboard.writeText(el.value || el.textContent).then(function () { b.textContent = 'Copiado ✓'; }); });
      });
    });
  }

  function baixar(nome, conteudo) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
    a.download = nome; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  $('#arquivo-json').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t);
      if (!d || !Array.isArray(d.atualizacoes)) throw new Error('formato');
      confirmar('Restaurar backup?', 'O conteúdo deste navegador será trocado pelo do arquivo (' + d.atualizacoes.length + ' atualizações).', 'Restaurar', function () {
        S.dados = normalizar(d); salvar(); renderTudo(); toast('Backup restaurado. Publique para levar ao site.');
      });
    }).catch(function () { toast('Esse arquivo não é um backup do montador.'); });
  });

  window.addEventListener('beforeunload', function (e) { if (publicando) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- Início ----------
  function iniciar() {
    var salvo = {};
    try { salvo = JSON.parse(localStorage.getItem(GH_KEY)) || {}; } catch (e) { salvo = {}; }
    S.gh = Object.assign({}, REPO_PADRAO, salvo);
    var sess = lerSessao();
    if (sess && sess.token) { S.sessao = { nome: sess.nome, k: sess.k }; S.gh = Object.assign({}, REPO_PADRAO, { token: sess.token }); }
    atualizarSessaoTopo();
    if (!MODO_TESTE && !S.gh.token) telaLogin();
    ligarEditor();
    ajustarEscala();
    abrirDB().then(lerLocal).then(function (salvo) {
      if (salvo && salvo.dados) { S.dados = normalizar(salvo.dados); S.base = salvo.base || ''; renderTudo(); }
      // Confere se há versão mais nova publicada (ou carrega pela primeira vez).
      return buscarSite(true).catch(function () {
        if (!S.dados) { S.dados = normalizar({}); S.base = ''; renderTudo(); }
      });
    });
    $('#frame').addEventListener('load', function () { setTimeout(function () { if (!previaPronta) { previaPronta = true; enviarPrevia(); } }, 400); });
  }
  iniciar();
})();
