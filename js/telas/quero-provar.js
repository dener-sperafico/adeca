// Quero provar: vinhos guardados para provar; "Provei" leva ao formulário.
import { icone } from '../icones.js?v=5';
import { itemVinho, vazio, esqueleto, nadaEncontrado } from '../componentes.js?v=5';
import { desejados, filtrar, ordenar, ORDENS_DESEJO, filtrosAtivos } from '../model.js?v=5';
import { esc, plural } from '../util.js?v=5';
import { lerFiltros, gravarFiltros, campoBusca, ligarBusca, linhaFiltros, ligarFiltros, folhaOrdenar, mostrarChip } from './filtros.js?v=5';
import { navegar } from '../app.js?v=5';
import { toast } from '../ui.js?v=5';
import * as store from '../store.js?v=5';
import { getEstado } from '../store.js?v=5';

let ctx = null, f = null;
let destacar = null;    // id do vinho recém-adicionado

export function destacarNovo(id) { destacar = id; }

export function montar(c, estado) {
  ctx = c;
  f = lerFiltros(c.query);
  if (!f.ordem) f.ordem = 'adicionados';
  document.title = 'Quero provar · Adeca';
  ctx.raiz.innerHTML = `<div class="conteudo">
    <div><h1 class="h1">Quero provar</h1><p class="sub" data-sub></p></div>
    ${campoBusca('Buscar na lista', f.q)}
    <div data-fl></div>
    <div data-corpo></div>
  </div>`;
  ligarBusca(ctx.raiz, f, () => { gravarFiltros(f); desenharCorpo(getEstado(), true); desenharSub(getEstado()); });
  atualizar(estado);
}

export function atualizar(estado) {
  if (!ctx) return;
  desenharSub(estado);
  desenharFiltros(estado);
  desenharCorpo(estado);
}

function desenharSub(estado) {
  const total = desejados(estado).length;
  const vis = filtrar(estado, desejados(estado), f).length;
  ctx.raiz.querySelector('[data-sub]').textContent = (filtrosAtivos(f) || f.q) ? `${vis} de ${plural(total, 'vinho', 'vinhos')}` : `${plural(total, 'vinho', 'vinhos')} na lista`;
}

function desenharFiltros(estado, chipFoco) {
  const box = ctx.raiz.querySelector('[data-fl]');
  const sl = box.querySelector('[data-filtros]')?.scrollLeft || 0;
  box.innerHTML = linhaFiltros(estado, f, { comNota: false, comFav: false });
  box.querySelector('[data-filtros]').scrollLeft = sl;
  ligarFiltros(box, getEstado, () => desejados(getEstado()), f, (tipo) => {
    gravarFiltros(f);
    desenharFiltros(getEstado(), tipo ? `[data-tipo="${tipo}"]` : null);
    desenharSub(getEstado());
    desenharCorpo(getEstado(), true);
  });
  if (chipFoco) mostrarChip(box, chipFoco);
}

function desenharCorpo(estado, fade = false) {
  const corpo = ctx.raiz.querySelector('[data-corpo]');
  if (fade) { corpo.classList.remove('entra-fade'); void corpo.offsetWidth; corpo.classList.add('entra-fade'); }
  const todos = desejados(estado);
  if (!estado.carregado && !todos.length) { corpo.innerHTML = esqueleto(4); return; }
  if (!todos.length) {
    corpo.innerHTML = vazio({ ic: 'taca', titulo: 'Nada para provar ainda', texto: 'Guarde aqui os vinhos que alguém indicou ou que você viu por aí.', botao: 'Adicionar vinho', href: '#/novo?modo=desejo' });
    return;
  }
  const lista = ordenar(estado, filtrar(estado, todos, f), f.ordem);
  const rot = ORDENS_DESEJO.find(([k]) => k === f.ordem)?.[1];
  corpo.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
      <span class="cap">${esc(rot)}</span>
      <button type="button" class="link" data-ordenar>Ordenar ${icone('seta-baixo', 16)}</button>
    </div>
    ${lista.length ? `<div class="lista">${lista.map((v) => `<div class="deslizavel" data-linha="${esc(v.id)}"><div class="remover-fundo" aria-hidden="true">Remover</div>${itemVinho(estado, v, { variante: 'provei', destaque: v.id === destacar })}</div>`).join('')}</div>` : nadaEncontrado()}
    ${todos.length <= 3 ? `<p class="cap" style="margin-top:14px">Provei abre o mesmo formulário de Novo vinho em "Já provei", com os dados preenchidos. Ao salvar, o vinho vai para a Adega.</p>` : ''}`;
  destacar = null;
  corpo.querySelector('[data-ordenar]').onclick = () => folhaOrdenar(ORDENS_DESEJO, f.ordem, (k) => { f.ordem = k; gravarFiltros(f); desenharCorpo(getEstado(), true); });
  corpo.querySelector('[data-limpar-tudo]')?.addEventListener('click', () => {
    Object.assign(f, { q: '', tipos: [], paises: [], uvas: [], vinicolas: [] });
    ctx.raiz.querySelector('[data-busca] input').value = '';
    gravarFiltros(f); atualizar(getEstado());
  });
  corpo.querySelectorAll('[data-provei]').forEach((b) => {
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); navegar(`vinho/${b.dataset.provei}/provei`); });
  });
  corpo.querySelectorAll('.deslizavel').forEach(ligarDeslize);
}

// Deslizar para a esquerda revela "Remover"; soltar depois de 50% remove.
function ligarDeslize(linha) {
  const item = linha.querySelector('.item');
  let x0 = null, y0 = 0, dx = 0, horizontal = null;
  item.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('[data-provei]')) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; horizontal = null;
  });
  item.addEventListener('pointermove', (e) => {
    if (x0 == null) return;
    const ddx = e.clientX - x0, ddy = e.clientY - y0;
    if (horizontal == null && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
      horizontal = Math.abs(ddx) > Math.abs(ddy);
      if (horizontal) { item.setPointerCapture(e.pointerId); item.style.transition = 'none'; }
    }
    if (!horizontal) return;
    dx = Math.min(0, ddx);
    item.style.transform = `translateX(${dx}px)`;
  });
  const soltar = () => {
    if (x0 == null) return;
    x0 = null;
    if (!horizontal) return;
    item.style.transition = 'transform var(--dur-media) var(--ease-sai)';
    const largura = linha.offsetWidth;
    if (-dx > largura * 0.5) {
      item.style.transform = `translateX(-${largura}px)`;
      remover(linha);
    } else if (-dx > 88) {
      item.style.transform = 'translateX(-88px)';
      linha.querySelector('.remover-fundo').onclick = () => remover(linha);
      linha.querySelector('.remover-fundo').style.cursor = 'pointer';
    } else item.style.transform = '';
    // impede o clique que abriria o detalhe logo depois de deslizar
    item.addEventListener('click', (e) => e.preventDefault(), { once: true, capture: true });
  };
  item.addEventListener('pointerup', soltar);
  item.addEventListener('pointercancel', soltar);
}

function remover(linha) {
  const id = linha.dataset.linha;
  linha.style.maxHeight = linha.offsetHeight + 'px';
  linha.classList.add('recolhe');
  setTimeout(() => {
    const copia = store.removerDaLista(id);
    toast('Removido da lista', { acao: 'Desfazer', aoAcao: () => store.restaurarVinho(copia) });
  }, 200);
}

export function desmontar() { ctx = null; }
