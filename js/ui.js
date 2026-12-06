// Folha inferior, toast e diálogo de confirmação.
import { icone } from './icones.js?v=5';
import { esc } from './util.js?v=5';

const pilha = [];   // folhas/diálogos abertos (topo = último)

// Fecha a camada do topo quando o usuário usa o voltar do navegador/Android.
window.addEventListener('popstate', () => {
  const topo = pilha[pilha.length - 1];
  if (topo && history.state?.camada !== topo.id) topo._fecharSemHistorico();
});

window.addEventListener('keydown', (e) => {
  const topo = pilha[pilha.length - 1];
  if (!topo) return;
  if (e.key === 'Escape') { e.preventDefault(); topo.fechar(); }
  if (e.key === 'Tab') prenderFoco(e, topo.el);
});

function prenderFoco(e, raiz) {
  const f = [...raiz.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
}

let seq = 0;
function camadaBase(classe = '') {
  const id = 'c' + (++seq);
  const el = document.createElement('div');
  el.className = 'camada ' + classe;
  el.innerHTML = '<div class="camada-fundo"></div>';
  document.body.appendChild(el);
  const origem = document.activeElement;
  history.pushState({ ...(history.state || {}), camada: id }, '');
  let fechada = false;
  let resolverFechar;
  const fechou = new Promise((r) => { resolverFechar = r; });
  const obj = {
    id, el, fechou,
    _fecharSemHistorico() {
      if (fechada) return;
      fechada = true;
      pilha.splice(pilha.indexOf(obj), 1);
      el.classList.add('saindo');
      setTimeout(() => { el.remove(); try { origem?.focus?.(); } catch { /* ignora */ } obj.aoFechar?.(); resolverFechar(); }, 260);
    },
    fechar() {
      if (fechada) return fechou;
      if (history.state?.camada === id) history.back(); else obj._fecharSemHistorico();
      return fechou;
    },
  };
  pilha.push(obj);
  el.querySelector('.camada-fundo').addEventListener('click', () => obj.fechar());
  return obj;
}

// ---------- folha inferior ----------
// abrirFolha({ titulo, render(corpo, folha), rodape?(el, folha), voltar?, aoFechar? })
export function abrirFolha(op) {
  const c = camadaBase();
  const folha = document.createElement('div');
  folha.className = 'folha';
  folha.setAttribute('role', 'dialog');
  folha.setAttribute('aria-modal', 'true');
  c.el.appendChild(folha);
  c.aoFechar = op.aoFechar;

  const montar = (o, troca = false) => {
    const tid = 't' + c.id;
    folha.setAttribute('aria-labelledby', tid);
    folha.innerHTML = `
      <div class="folha-topo">
        <div class="puxador" aria-hidden="true"></div>
        <div class="folha-cab">
          ${o.voltar ? `<button class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button>` : ''}
          <h2 class="tit" id="${tid}" tabindex="-1">${esc(o.titulo)}</h2>
          <button class="ib" data-fechar aria-label="Fechar">${icone('fechar', 22)}</button>
        </div>
      </div>
      <div class="folha-corpo${troca ? ' troca' : ''}"></div>
      ${o.rodape ? '<div class="folha-rodape"></div>' : ''}`;
    folha.querySelector('[data-fechar]').onclick = () => c.fechar();
    if (o.voltar) folha.querySelector('[data-voltar]').onclick = o.voltar;
    const corpo = folha.querySelector('.folha-corpo');
    o.render(corpo, api);
    if (o.rodape) o.rodape(folha.querySelector('.folha-rodape'), api);
    arrastar(folha.querySelector('.folha-topo'), folha, c);
    requestAnimationFrame(() => {
      const alvo = corpo.querySelector('input[data-foco], input[type=search]') || folha.querySelector('.tit');
      alvo?.focus({ preventScroll: true });
    });
  };
  const api = { el: folha, fechar: () => c.fechar(), fechou: c.fechou, trocar: (o) => montar(o, true) };
  montar(op);
  c.api = api;
  return api;
}

function arrastar(alca, folha, camada) {
  let y0 = null, t0 = 0, dy = 0;
  alca.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    y0 = e.clientY; t0 = performance.now(); dy = 0;
    alca.setPointerCapture(e.pointerId);
    folha.style.transition = 'none';
  });
  alca.addEventListener('pointermove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    folha.style.transform = `translateY(${dy}px)`;
  });
  const soltar = () => {
    if (y0 == null) return;
    const vel = dy / Math.max(1, performance.now() - t0);
    y0 = null;
    folha.style.transition = '';
    if (dy > 80 || vel > 0.6) { folha.style.transform = ''; camada.fechar(); }
    else folha.style.transform = '';
  };
  alca.addEventListener('pointerup', soltar);
  alca.addEventListener('pointercancel', soltar);
}

export function fecharTodasFolhas() {
  [...pilha].reverse().forEach((c) => c._fecharSemHistorico());
}
export const temCamadaAberta = () => pilha.length > 0;

// ---------- toast ----------
let toastAtual = null;
export function toast(texto, { acao, aoAcao, duracao } = {}) {
  toastAtual?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<span>${esc(texto)}</span>${acao ? `<button type="button">${esc(acao)}</button>` : ''}`;
  const temNav = document.querySelector('.nav');
  const temRodape = document.querySelector('.rodape');
  let base = 24;
  if (temNav) base = 16 + 76 + 16;
  else if (temRodape) base = temRodape.offsetHeight + 16;
  el.style.bottom = `calc(${base}px + env(safe-area-inset-bottom))`;
  document.body.appendChild(el);
  toastAtual = el;
  const sair = () => { el.classList.add('saindo'); setTimeout(() => el.remove(), 220); if (toastAtual === el) toastAtual = null; };
  if (acao) el.querySelector('button').onclick = () => { aoAcao?.(); sair(); };
  setTimeout(sair, duracao || (acao ? 6000 : 4000));
}

// ---------- diálogo ----------
// confirmar({ titulo, texto, acoes: [{ rotulo, valor, estilo: 'primario'|'perigo'|'texto' }] }) → Promise(valor|null)
export function confirmar({ titulo, texto, acoes }) {
  return new Promise((resolve) => {
    const c = camadaBase('dialogo-camada');
    let valor = null;
    const d = document.createElement('div');
    d.className = 'dialogo';
    d.setAttribute('role', 'alertdialog');
    d.setAttribute('aria-modal', 'true');
    d.innerHTML = `<p class="tit" id="dt${c.id}">${esc(titulo)}</p>${texto ? `<p class="txt">${esc(texto)}</p>` : ''}<div class="acoes"></div>`;
    d.setAttribute('aria-labelledby', 'dt' + c.id);
    const box = d.querySelector('.acoes');
    let cancelar = null;
    for (const a of acoes) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn largo ${a.estilo === 'perigo' ? 'btn-perigo' : a.estilo === 'texto' ? 'btn-texto' : 'btn-primario'}`;
      b.textContent = a.rotulo;
      b.onclick = () => { valor = a.valor; c.fechar(); };
      box.appendChild(b);
      if (a.valor == null) cancelar = b;
    }
    c.el.appendChild(d);
    c.aoFechar = () => resolve(valor);
    requestAnimationFrame(() => (cancelar || box.lastChild)?.focus());
  });
}
