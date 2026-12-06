// Perfil e estatísticas.
import { icone } from '../icones.js?v=2';
import { PAIS_POR_ISO } from '../catalogo.js?v=2';
import { avatarPessoa, bandeira, dot, estrelasLeitura } from '../componentes.js?v=2';
import { estatisticas, linhaDoTempo, mediaDe } from '../model.js?v=2';
import { getEstado } from '../store.js?v=2';
import { esc, fmtNota, fmtPreco, plural, MES_CURTO, anoAtual } from '../util.js?v=2';
import { abrirFolha, confirmar } from '../ui.js?v=2';
import { navegar, ctxGlobal } from '../app.js?v=2';
import { VERSAO } from '../versao.js?v=2';

let ctx = null;
let recorte = '';        // ranking: '' = geral
let modoTempo = 'mes';

export function montar(c, estado) {
  ctx = c;
  document.title = 'Perfil · Adeca';
  atualizar(estado);
}

export function atualizar(estado) {
  if (!ctx) return;
  const u = ctx.usuario || {};
  const e = estatisticas(estado);
  ctx.raiz.innerHTML = `<div class="conteudo g18">
    <div style="display:flex;gap:14px;align-items:center">
      ${avatarPessoa(u, 60)}
      <div style="min-width:0"><h1 class="h1" style="font-size:1.5rem">${esc(u.nome || '')}</h1><div class="cap">${esc(u.email || '')}</div></div>
    </div>
    ${e.nVinhos ? cards(e) : `<div class="card"><p class="apoio" style="font-weight:600">As estatísticas aparecem depois do primeiro vinho provado.</p></div>`}
    <nav class="menu-lista" aria-label="Mais opções">
      <a href="#/vinicolas">Vinícolas${icone('seta-direita', 20)}</a>
      <a href="#/adega/listas">Listas e tags${icone('seta-direita', 20)}</a>
      ${u.admin ? `<a href="#/admin/catalogo">Catálogo de vinícolas${icone('seta-direita', 20)}</a>` : ''}
      <a href="#/ajustes/exportar">Exportar dados (CSV e JSON)${icone('seta-direita', 20)}</a>
      <a href="privacidade.html" target="_blank" rel="noopener">Privacidade${icone('seta-direita', 20)}</a>
      ${ctxGlobal.demo ? `<button type="button" data-reiniciar>Restaurar dados de exemplo${icone('sincronizar', 20)}</button>` : ''}
      <button type="button" class="sair" data-sair>Sair</button>
    </nav>
    <p class="cap" style="text-align:center">Adeca · versão ${VERSAO}${ctxGlobal.demo ? ' · modo demonstração' : ''}</p>
  </div>`;
  ligar(e);
}

function cards(e) {
  const maxP = e.paises[0]?.[1] || 1;
  const maxU = e.uvas[0]?.[1] || 1;
  const tiposExist = e.tipos.map((t) => t.tipo);
  if (recorte && !tiposExist.includes(recorte)) recorte = '';
  const rk = e.ranking(recorte || null);
  const tempo = linhaDoTempo(e.degs, modoTempo === 'ano' ? 'ano' : 'mes');
  const maxT = Math.max(1, ...tempo.map((b) => b.n));
  const rotT = modoTempo === 'ano'
    ? [tempo[0]?.rot, tempo[Math.floor((tempo.length - 1) / 2)]?.rot, tempo[tempo.length - 1]?.rot]
    : ['jan', 'jun', 'dez'];

  return `
    <section class="card est-card" aria-labelledby="ep">
      <div class="secao-cab"><h2 class="h2" id="ep">Países e regiões</h2><span class="cap">${plural(e.paises.length, 'país', 'países')} · ${plural(e.nRegioes, 'região', 'regiões')}</span></div>
      ${e.paises.length ? e.paises.slice(0, 5).map(([iso, n]) => `<button type="button" class="barra-linha" data-pais="${iso}" aria-label="${esc(PAIS_POR_ISO[iso]?.nome || iso)}: ${plural(n, 'vinho', 'vinhos')}">${bandeira(iso)}<span class="nm">${esc(PAIS_POR_ISO[iso]?.nome || iso.toUpperCase())}</span><span class="barra"><i style="width:${(n / maxP) * 100}%"></i></span><span class="num">${n}</span></button>`).join('') : '<p class="cap">Sem país registrado.</p>'}
      ${e.paises.length ? `<button type="button" class="link" data-todos-paises style="align-self:flex-start">Ver todos</button>` : ''}
    </section>
    ${e.uvas.length ? `<section class="card est-card" aria-labelledby="eu">
      <h2 class="h2" id="eu">Uvas mais provadas</h2>
      ${e.uvas.slice(0, 4).map(([u, n]) => `<button type="button" class="barra-linha sem-fl" data-uva="${esc(u)}" aria-label="${esc(u)}: ${plural(n, 'vinho', 'vinhos')}"><span class="nm">${esc(u)}</span><span class="barra rose"><i style="width:${(n / maxU) * 100}%"></i></span><span class="num">${n}</span></button>`).join('')}
    </section>` : ''}
    <section class="card est-card" aria-labelledby="et">
      <h2 class="h2" id="et">Por tipo</h2>
      <div class="tipos-grade">${e.tipos.map((t) => `<button type="button" class="tipo-cel" data-tipo="${t.tipo}"><span class="cap" style="display:flex;align-items:center;gap:6px;color:var(--texto-2)">${dot(t.tipo)}${esc(t.nome)}</span><span class="q num">${t.n}</span><span class="cap num">${t.media != null ? `média ${fmtNota(t.media)}` : '—'}</span></button>`).join('')}</div>
    </section>
    <section class="card est-card" aria-labelledby="er">
      <h2 class="h2" id="er">Ranking</h2>
      <div class="hs" data-recortes>${[['', 'Geral'], ...e.tipos.map((t) => [t.tipo, t.nome])].map(([k, n]) => `<button type="button" class="chip compacto${recorte === k ? ' on' : ''}" aria-pressed="${recorte === k}" data-rk="${k}">${esc(n)}</button>`).join('')}</div>
      <div class="rank" data-rank>${rk.length ? rk.map((v, i) => `<a href="#/vinho/${esc(v.id)}"><span class="pos num">${i + 1}</span><span class="nm">${esc(v.nome)}</span>${estrelasLeitura(mediaDe(getEstado(), v.id), 14)}</a>`).join('') : '<p class="cap">Nada para mostrar.</p>'}</div>
    </section>
    <section class="card est-card" aria-labelledby="eq">
      <h2 class="h2" id="eq">Quanto você paga</h2>
      ${e.precoMedio != null ? `
        <div><span class="valor-g num">${esc(fmtPreco(e.precoMedio))}</span><p class="cap">em média por garrafa, considerando o preço pago em cada degustação</p></div>
        ${e.custo ? `<span class="divisor"></span>
        <div><p class="cap">Melhor custo-benefício</p><a href="#/vinho/${esc(e.custo.vinho.id)}" style="color:var(--grafite);font-weight:800;font-size:.9375rem;display:inline-flex;min-height:32px;align-items:center">${esc(e.custo.vinho.nome)} · nota ${fmtNota(e.custo.media)} por ${esc(fmtPreco(e.custo.preco))}</a><p class="cap">o vinho com nota mais alta em relação ao preço</p></div>` : ''}`
        : `<p class="apoio">Registre o preço pago nas degustações para ver quanto você gasta.</p>`}
    </section>
    <section class="card est-card" aria-labelledby="el">
      <div class="secao-cab"><h2 class="h2" id="el">Linha do tempo</h2><button type="button" class="link" data-tempo>${modoTempo === 'ano' ? 'por ano' : `${anoAtual()} · por mês`}${icone('seta-baixo', 16)}</button></div>
      <div class="tempo" data-barras role="list">${tempo.map((b, i) => `<button type="button" role="listitem" class="${b.atual ? 'atual' : ''}" data-b="${i}" aria-label="${modoTempo === 'ano' ? b.rot : MES_CURTO[b.chave]}: ${plural(b.n, 'degustação', 'degustações')}"><i style="height:${(b.n / maxT) * 100}%"></i></button>`).join('')}</div>
      <div class="tempo-rot cap"><span>${rotT[0] || ''}</span><span>${rotT[1] || ''}</span><span>${rotT[2] || ''}</span></div>
    </section>`;
}

function ligar(e) {
  const r = ctx.raiz;
  r.querySelectorAll('[data-pais]').forEach((b) => { b.onclick = () => navegar(`adega?pais=${b.dataset.pais}`); });
  r.querySelectorAll('[data-uva]').forEach((b) => { b.onclick = () => navegar(`adega?uva=${encodeURIComponent(b.dataset.uva)}`); });
  r.querySelectorAll('[data-tipo]').forEach((b) => { b.onclick = () => navegar(`adega?tipo=${b.dataset.tipo}`); });
  r.querySelector('[data-recortes]')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-rk]');
    if (!b) return;
    recorte = b.dataset.rk;
    atualizar(getEstado());
    const novo = ctx.raiz.querySelector(`[data-rk="${recorte}"]`);
    novo?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    ctx.raiz.querySelector('[data-rank]')?.classList.add('entra-fade');
  });
  r.querySelector('[data-tempo]')?.addEventListener('click', () => { modoTempo = modoTempo === 'ano' ? 'mes' : 'ano'; atualizar(getEstado()); });
  const barras = r.querySelector('[data-barras]');
  barras?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-b]');
    if (!b) return;
    barras.querySelector('.balao')?.remove();
    const rot = b.getAttribute('aria-label').split(':');
    b.insertAdjacentHTML('beforeend', `<span class="balao">${esc(rot[0])} · ${esc(rot[1].trim())}</span>`);
  });
  r.querySelector('[data-todos-paises]')?.addEventListener('click', () => folhaPaises(e));
  r.querySelector('[data-sair]').onclick = async () => {
    const ok = await confirmar({ titulo: 'Sair da sua conta?', acoes: [{ rotulo: 'Sair', valor: true, estilo: 'primario' }, { rotulo: 'Cancelar', valor: null, estilo: 'texto' }] });
    if (ok) ctx.backend.sair();
  };
  r.querySelector('[data-reiniciar]')?.addEventListener('click', async () => {
    const ok = await confirmar({ titulo: 'Restaurar dados de exemplo?', texto: 'O que você registrou no modo demonstração será apagado deste navegador.', acoes: [{ rotulo: 'Restaurar', valor: true, estilo: 'primario' }, { rotulo: 'Cancelar', valor: null, estilo: 'texto' }] });
    if (ok) ctx.backend.reiniciar();
  });
}

function folhaPaises(e) {
  const folha = abrirFolha({
    titulo: 'Países e regiões',
    render: listaPaises,
  });
  function listaPaises(corpo) {
    corpo.innerHTML = `<div class="op-lista">${e.paises.map(([iso, n]) => `<button type="button" class="op" data-iso="${iso}">${bandeira(iso)}<span class="txt"><span class="t1">${esc(PAIS_POR_ISO[iso]?.nome || iso)}</span></span><span class="cap num">${plural(n, 'vinho', 'vinhos')}</span>${icone('seta-direita', 18)}</button>`).join('')}</div>`;
    corpo.onclick = (ev) => {
      const b = ev.target.closest('[data-iso]');
      if (!b) return;
      const iso = b.dataset.iso;
      const regs = Object.entries(e.regioes[iso] || {}).sort((a, c) => c[1] - a[1]);
      folha.trocar({
        titulo: PAIS_POR_ISO[iso]?.nome || iso,
        voltar: () => folha.trocar({ titulo: 'Países e regiões', render: listaPaises }),
        render(c2) {
          c2.innerHTML = `<div class="op-lista">${regs.length ? regs.map(([rg, n]) => `<div class="op"><span class="txt"><span class="t1">${esc(rg)}</span></span><span class="cap num">${plural(n, 'vinho', 'vinhos')}</span></div>`).join('') : '<p class="apoio">Sem região registrada.</p>'}</div>
            <button type="button" class="btn btn-secundario largo" data-filtrar>Ver vinhos na adega</button>`;
          c2.querySelector('[data-filtrar]').onclick = async () => { await folha.fechar(); navegar(`adega?pais=${iso}`); };
        },
      });
    };
  }
}

export function desmontar() { ctx = null; }
