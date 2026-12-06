// Busca, filtros e ordenação compartilhados entre Adega e Quero provar.
import { icone } from '../icones.js?v=1';
import { TIPOS, PAIS_POR_ISO } from '../catalogo.js?v=1';
import { chip, dot, bandeira, avatar } from '../componentes.js?v=1';
import { abrirFolha } from '../ui.js?v=1';
import { esc, norm, debounce } from '../util.js?v=1';
import { opcoesFiltro, filtrosAtivos } from '../model.js?v=1';
import { trocarQuery } from '../app.js?v=1';

export function lerFiltros(query) {
  const lista = (k) => (query.get(k) ? query.get(k).split(',').filter(Boolean) : []);
  return {
    q: query.get('q') || '',
    tipos: lista('tipo'), paises: lista('pais'), uvas: lista('uva'), vinicolas: lista('vinicola'),
    nota: query.get('nota') ? Number(query.get('nota')) : null,
    fav: query.get('fav') === '1',
    tag: query.get('tag') || '', lista: query.get('lista') || '',
    ordem: query.get('ordem') || '',
  };
}

export function gravarFiltros(f) {
  trocarQuery({ q: f.q, tipo: f.tipos, pais: f.paises, uva: f.uvas, vinicola: f.vinicolas, nota: f.nota, fav: f.fav, tag: f.tag, ordem: f.ordem });
}

export function campoBusca(placeholder, valor) {
  return `<label class="fld" data-busca>
    <span class="ico">${icone('buscar', 20)}</span>
    <input type="search" enterkeyhint="search" aria-label="Buscar" placeholder="${esc(placeholder)}" value="${esc(valor)}" autocomplete="off">
    <button type="button" class="limpar-busca" aria-label="Limpar busca" ${valor ? '' : 'hidden'}>${icone('fechar', 18)}</button>
  </label>`;
}

export function ligarBusca(raiz, f, aoMudar) {
  const caixa = raiz.querySelector('[data-busca]');
  const input = caixa.querySelector('input');
  const x = caixa.querySelector('.limpar-busca');
  const disparar = debounce(() => { f.q = input.value; aoMudar(); }, 150);
  input.addEventListener('input', () => { x.hidden = !input.value; disparar(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
  x.onclick = () => { input.value = ''; x.hidden = true; f.q = ''; aoMudar(); input.focus(); };
}

// O teclado fecha ao rolar a lista (um ouvinte só para o app inteiro).
window.addEventListener('scroll', () => {
  const a = document.activeElement;
  if (a?.matches?.('[data-busca] input') && !a.closest('.folha')) a.blur();
}, { passive: true });

// Linha de chips de filtro. comNota/comFav só na Adega.
export function linhaFiltros(estado, f, { comNota = true, comFav = true } = {}) {
  const ativos = filtrosAtivos(f);
  const nomeMulti = (lista, nomeDe) => (lista.length ? nomeDe(lista[0]) + (lista.length > 1 ? ` +${lista.length - 1}` : '') : null);
  const vinNome = (id) => estado.vinicolas.find((v) => v.id === id)?.nome || 'Vinícola';
  const seta = icone('seta-baixo', 16);
  let h = '';
  if (ativos) h += `<button type="button" class="chip limpar" data-limpar>Limpar</button>`;
  if (f.tag) h += chip(`#${f.tag}`, { on: true, attrs: 'data-tirar-tag aria-label="Remover filtro de tag"', depois: `<span class="x">${icone('fechar', 16)}</span>` });
  h += chip('Todos', { on: !f.tipos.length, attrs: 'data-todos' });
  for (const [k, nome] of TIPOS) h += chip(nome, { on: f.tipos.includes(k), attrs: `data-tipo="${k}"`, antes: dot(k) });
  const pais = nomeMulti(f.paises, (i) => PAIS_POR_ISO[i]?.nome || i.toUpperCase());
  h += chip(pais || 'País', { on: !!pais, attrs: 'data-menu="pais"', depois: seta });
  const uva = nomeMulti(f.uvas, (u) => u);
  h += chip(uva || 'Uva', { on: !!uva, attrs: 'data-menu="uva"', depois: seta });
  const vin = nomeMulti(f.vinicolas, vinNome);
  h += chip(vin || 'Vinícola', { on: !!vin, attrs: 'data-menu="vinicola"', depois: seta });
  if (comNota) h += chip(f.nota ? `${String(f.nota).replace('.', ',')}+` : 'Nota', { on: !!f.nota, attrs: 'data-menu="nota"', depois: seta });
  if (comFav) h += chip('Favoritos', { on: f.fav, attrs: 'data-fav', antes: icone(f.fav ? 'favorito-cheio' : 'favorito', 16) });
  return `<div class="hs" data-filtros>${h}</div>`;
}

export function ligarFiltros(raiz, estadoFn, conjuntoFn, f, aoMudar) {
  const box = raiz.querySelector('[data-filtros]');
  box.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-limpar')) { Object.assign(f, { tipos: [], paises: [], uvas: [], vinicolas: [], nota: null, fav: false, tag: '' }); aoMudar(); return; }
    if (b.hasAttribute('data-tirar-tag')) { f.tag = ''; aoMudar(); return; }
    if (b.hasAttribute('data-todos')) { f.tipos = []; aoMudar(); return; }
    if (b.dataset.tipo) {
      const t = b.dataset.tipo;
      f.tipos = f.tipos.includes(t) ? f.tipos.filter((x) => x !== t) : [...f.tipos, t];
      aoMudar(b.dataset.tipo); return;
    }
    if (b.hasAttribute('data-fav')) { f.fav = !f.fav; aoMudar(); return; }
    const m = b.dataset.menu;
    if (m === 'nota') return folhaNota(f, aoMudar);
    if (m) return folhaMulti(m, estadoFn(), conjuntoFn(), f, aoMudar);
  };
}

// Mantém o chip tocado visível depois de redesenhar a linha.
export function mostrarChip(raiz, seletor) {
  const el = raiz.querySelector(`[data-filtros] ${seletor}`);
  el?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}

function folhaNota(f, aoMudar) {
  const ops = [[null, 'Qualquer nota'], [3, '3 ou mais'], [3.5, '3,5 ou mais'], [4, '4 ou mais'], [4.5, '4,5 ou mais']];
  const folha = abrirFolha({
    titulo: 'Nota',
    render(corpo) {
      corpo.innerHTML = `<div class="op-lista" role="radiogroup" aria-label="Nota mínima">${ops.map(([v, r]) => `<button type="button" class="op" role="radio" aria-checked="${f.nota === v}" data-v="${v ?? ''}"><span class="txt"><span class="t1">${r}</span></span>${f.nota === v ? `<span class="marca">${icone('check', 22)}</span>` : ''}</button>`).join('')}</div>`;
      corpo.onclick = (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        f.nota = b.dataset.v ? Number(b.dataset.v) : null;
        folha.fechar().then(() => aoMudar());
      };
    },
  });
}

function folhaMulti(tipo, estado, conjunto, f, aoMudar) {
  const op = opcoesFiltro(estado, conjunto);
  const campo = { pais: 'paises', uva: 'uvas', vinicola: 'vinicolas' }[tipo];
  const titulo = { pais: 'País', uva: 'Uva', vinicola: 'Vinícola' }[tipo];
  let itens;
  if (tipo === 'pais') itens = Object.entries(op.paises).map(([k, n]) => ({ k, nome: PAIS_POR_ISO[k]?.nome || k.toUpperCase(), n, antes: bandeira(k) }));
  if (tipo === 'uva') itens = Object.entries(op.uvas).map(([k, n]) => ({ k, nome: k, n, antes: '' }));
  if (tipo === 'vinicola') itens = Object.entries(op.vinicolas).map(([k, n]) => { const v = estado.vinicolas.find((x) => x.id === k); return { k, nome: v?.nome || 'Vinícola', n, antes: avatar(v?.nome, 32) }; });
  itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const sel = new Set(f[campo]);
  const folha = abrirFolha({
    titulo,
    render(corpo) {
      corpo.innerHTML = `${itens.length > 6 ? `<label class="fld"><span class="ico">${icone('buscar', 20)}</span><input type="search" data-foco placeholder="Buscar" aria-label="Buscar ${titulo.toLowerCase()}"></label>` : ''}
        <div class="op-lista" data-ops></div>`;
      const box = corpo.querySelector('[data-ops]');
      const desenhar = (q = '') => {
        const l = itens.filter((i) => norm(i.nome).includes(norm(q)));
        box.innerHTML = l.length ? l.map((i) => `<button type="button" class="op" role="checkbox" aria-checked="${sel.has(i.k)}" data-k="${esc(i.k)}">${i.antes}<span class="txt"><span class="t1">${esc(i.nome)}</span></span><span class="cap num">${i.n}</span><span class="caixa">${sel.has(i.k) ? icone('check', 16) : ''}</span></button>`).join('')
          : `<p class="apoio">Nada por aqui.</p>`;
      };
      desenhar();
      corpo.querySelector('input')?.addEventListener('input', (e) => desenhar(e.target.value));
      box.onclick = (e) => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        const k = b.dataset.k;
        sel.has(k) ? sel.delete(k) : sel.add(k);
        b.setAttribute('aria-checked', sel.has(k));
        b.querySelector('.caixa').innerHTML = sel.has(k) ? icone('check', 16) : '';
      };
    },
    rodape(el) {
      el.innerHTML = `<button type="button" class="btn btn-texto" data-l>Limpar</button><button type="button" class="btn btn-primario compacto" data-a>Aplicar</button>`;
      el.querySelector('[data-l]').onclick = () => { f[campo] = []; folha.fechar().then(() => aoMudar()); };
      el.querySelector('[data-a]').onclick = () => { f[campo] = [...sel]; folha.fechar().then(() => aoMudar()); };
    },
  });
}

export function folhaOrdenar(ordens, atual, aoEscolher) {
  const folha = abrirFolha({
    titulo: 'Ordenar',
    render(corpo) {
      corpo.innerHTML = `<div class="op-lista" role="radiogroup" aria-label="Ordem">${ordens.map(([k, r]) => `<button type="button" class="op" role="radio" aria-checked="${k === atual}" data-k="${k}"><span class="txt"><span class="t1">${r}</span></span>${k === atual ? `<span class="marca">${icone('check', 22)}</span>` : ''}</button>`).join('')}</div>`;
      corpo.onclick = (e) => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        folha.fechar().then(() => aoEscolher(b.dataset.k));
      };
    },
  });
}
