// Início: contadores e últimas degustações.
import { icone, simbolo } from '../icones.js?v=4';
import { itemVinho, vazio, avatarPessoa, esqueleto } from '../componentes.js?v=4';
import { provados, desejados, vinicolasUsadas, ultimasDegustacoes } from '../model.js?v=4';
import { reduzMovimento } from '../util.js?v=4';

let ctx = null;
let contou = false;   // anima os números só uma vez por sessão

export function montar(c, estado) {
  ctx = c;
  document.title = 'Início · Adeca';
  ctx.raiz.innerHTML = `<div class="conteudo g18">
    <header style="display:flex;justify-content:space-between;align-items:center">
      <span class="logo">${simbolo(30)}<span class="logo-texto">adeca</span></span>
      <a href="#/perfil" aria-label="Perfil">${avatarPessoa(ctx.usuario, 40)}</a>
    </header>
    <div><h1 class="h1">Sua adega</h1><p class="sub">O que você provou e o que vem por aí</p></div>
    <div class="contadores" data-cont></div>
    <section style="display:flex;flex-direction:column;gap:6px" aria-labelledby="ult">
      <div class="secao-cab"><h2 class="h2" id="ult">Últimas degustações</h2><a class="link" href="#/adega">Ver adega</a></div>
      <div data-lista></div>
    </section>
  </div>`;
  atualizar(estado);
}

export function atualizar(estado) {
  if (!ctx) return;
  const nP = provados(estado).length, nQ = desejados(estado).length, nV = vinicolasUsadas(estado);
  const cont = ctx.raiz.querySelector('[data-cont]');
  const card = (href, cls, ic, n, rot, k) => `<a href="${href}" class="contador ${cls}"><span class="circ">${icone(ic, 22)}</span><span class="n num" data-n="${n}" data-k="${k}">${n}</span><span class="r">${rot}</span></a>`;
  cont.innerHTML = card('#/adega', 'forte', 'degustacao', nP, 'Provados', 'p') + card('#/quero-provar', '', 'taca', nQ, 'Quero provar', 'q') + card('#/vinicolas', '', 'vinicola', nV, 'Vinícolas', 'v');
  if (estado.carregado && !contou && (nP + nQ + nV) > 0) {
    contou = true;
    if (!reduzMovimento()) cont.querySelectorAll('[data-n]').forEach(animarNumero);
  }

  const lista = ctx.raiz.querySelector('[data-lista]');
  if (!estado.carregado && !estado.vinhos.length) { lista.innerHTML = esqueleto(3); return; }
  if (!estado.vinhos.length) {
    lista.innerHTML = vazio({ ic: 'adega', titulo: 'Sua adega está vazia', texto: 'Registre o primeiro vinho e ele aparece aqui, com nota e tudo.', botao: 'Registrar primeiro vinho', href: '#/novo' });
    return;
  }
  const ult = ultimasDegustacoes(estado, 5);
  if (!ult.length) {
    lista.innerHTML = vazio({ menor: true, titulo: 'Nenhuma degustação ainda', texto: 'Quando você provar um vinho da sua lista, ele aparece aqui.' });
    return;
  }
  lista.innerHTML = `<div class="lista">${ult.map(({ d, v }) => itemVinho(estado, v, { variante: 'data', degustacao: d })).join('')}</div>`;
}

function animarNumero(el) {
  const alvo = Number(el.dataset.n);
  const t0 = performance.now();
  const passo = (t) => {
    const p = Math.min(1, (t - t0) / 400);
    el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

export function desmontar() { ctx = null; }
