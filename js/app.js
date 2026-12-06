// Entrada: escolhe o backend, cuida do login, da navegação por hash e da troca de telas.
import { simbolo, icone } from './icones.js?v=5';
import { navInferior } from './componentes.js?v=5';
import { conectar, desconectar, assinar, getEstado } from './store.js?v=5';
import { fecharTodasFolhas, toast, temCamadaAberta } from './ui.js?v=5';
import { esc } from './util.js?v=5';

import * as Inicio from './telas/inicio.js?v=5';
import * as Adega from './telas/adega.js?v=5';
import * as QueroProvar from './telas/quero-provar.js?v=5';
import * as Perfil from './telas/perfil.js?v=5';
import * as Form from './telas/formulario.js?v=5';
import * as Vinho from './telas/vinho.js?v=5';
import * as Vinicola from './telas/vinicola.js?v=5';
import * as Vinicolas from './telas/vinicolas.js?v=5';
import * as ListaVinhos from './telas/lista.js?v=5';
import * as Exportar from './telas/exportar.js?v=5';
import * as Admin from './telas/admin.js?v=5';

export const DEMO = new URLSearchParams(location.search).get('demo') === '1';
const app = document.getElementById('app');

let backend = null;
let sessao = { estado: 'carregando', usuario: null };
let telaAtual = null;
let rotaAnterior = null;
const rolagens = {};

export const ctxGlobal = { usuario: () => sessao.usuario, backend: () => backend, demo: DEMO };

// ---------- rotas ----------
const ROTAS = [
  { re: /^inicio$/, tela: Inicio, nav: 'inicio', tipo: 'aba' },
  { re: /^adega(?:\/(listas|tags))?$/, tela: Adega, nav: 'adega', tipo: 'aba', p: ['aba'] },
  { re: /^adega\/lista\/([^/]+)$/, tela: ListaVinhos, tipo: 'filha', p: ['id'] },
  { re: /^quero-provar$/, tela: QueroProvar, nav: 'quero-provar', tipo: 'aba' },
  { re: /^perfil$/, tela: Perfil, nav: 'perfil', tipo: 'aba' },
  { re: /^novo$/, tela: Form, tipo: 'form', modo: 'novo' },
  { re: /^vinho\/([^/]+)\/provei$/, tela: Form, tipo: 'form', modo: 'provei', p: ['id'] },
  { re: /^vinho\/([^/]+)\/degustar$/, tela: Form, tipo: 'form', modo: 'degustar', p: ['id'] },
  { re: /^vinho\/([^/]+)\/editar$/, tela: Form, tipo: 'form', modo: 'editar-vinho', p: ['id'] },
  { re: /^degustacao\/([^/]+)\/editar$/, tela: Form, tipo: 'form', modo: 'editar-degustacao', p: ['id'] },
  { re: /^vinho\/([^/]+)$/, tela: Vinho, tipo: 'filha', p: ['id'] },
  { re: /^vinicola\/([^/]+)$/, tela: Vinicola, tipo: 'filha', p: ['id'] },
  { re: /^vinicolas$/, tela: Vinicolas, tipo: 'filha' },
  { re: /^ajustes\/exportar$/, tela: Exportar, tipo: 'filha' },
  { re: /^admin\/catalogo$/, tela: Admin, tipo: 'filha' },
];

export function lerHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const [caminho, q = ''] = h.split('?');
  return { caminho: caminho || 'inicio', query: new URLSearchParams(q) };
}

export function navegar(rota, { substituir = false } = {}) {
  const alvo = '#/' + rota.replace(/^#?\/?/, '');
  if (substituir) { history.replaceState(history.state, '', alvo); rotear(); } else location.hash = alvo;
}

// Atualiza só os parâmetros da URL (filtros), sem empilhar histórico nem remontar a tela.
export function trocarQuery(params) {
  const { caminho } = lerHash();
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v == null || v === '' || v === false || (Array.isArray(v) && !v.length)) continue;
    q.set(k, Array.isArray(v) ? v.join(',') : v === true ? '1' : v);
  }
  const s = q.toString();
  history.replaceState(history.state, '', `#/${caminho}${s ? '?' + s : ''}`);
}

// Voltar: usa o histórico; sem histórico interno, vai para a tela pai lógica.
let profundidade = 0;
export function voltar(pai = 'adega') {
  if (profundidade > 0) history.back(); else navegar(pai, { substituir: true });
}

function rotear() {
  fecharTodasFolhas();
  if (sessao.estado === 'carregando') return;
  const { caminho, query } = lerHash();
  if (sessao.estado === 'deslogado' || sessao.estado === 'erro') return telaLogin();
  if (sessao.estado === 'maioridade') return telaMaioridade();
  let rota = null, params = {};
  for (const r of ROTAS) {
    const m = caminho.match(r.re);
    if (m) { rota = r; (r.p || []).forEach((n, i) => { params[n] = m[i + 1]; }); break; }
  }
  if (!rota) { navegar('inicio', { substituir: true }); return; }

  if (rotaAnterior) rolagens[rotaAnterior.chave] = window.scrollY;
  telaAtual?.desmontar?.();

  const anim = rota.tipo === 'aba' ? (rotaAnterior?.tipo === 'aba' ? 'entra-fade' : 'entra-fade') : rota.tipo === 'form' ? 'entra-baixo' : 'entra-direita';
  app.innerHTML = '';
  const raiz = document.createElement('div');
  raiz.className = `tela ${anim}${rota.nav ? ' com-nav' : ''}`;
  app.appendChild(raiz);

  const ctx = { raiz, params, query, modo: rota.modo, usuario: sessao.usuario, backend, demo: DEMO };
  telaAtual = rota.tela;
  telaAtual.montar(ctx, getEstado());

  if (rota.nav) {
    app.insertAdjacentHTML('beforeend', navInferior(rota.nav));
    app.querySelector('.nav').addEventListener('click', (e) => {
      const a = e.target.closest('[data-nav]');
      if (a && a.dataset.nav === rota.nav) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
  }

  // Restaura a rolagem da lista ao voltar de uma tela filha.
  const chave = location.hash.split('?')[0];
  const voltouDeFilha = rotaAnterior && rotaAnterior.tipo !== 'aba' && rota.tipo === 'aba';
  const y = voltouDeFilha ? (rolagens[chave] || 0) : 0;
  window.scrollTo(0, y);
  if (y) requestAnimationFrame(() => window.scrollTo(0, y));
  rotaAnterior = { chave, tipo: rota.tipo };
}

window.addEventListener('hashchange', () => {
  if (temCamadaAberta()) fecharTodasFolhas();
  rotear();
});
// Profundidade: quantas telas o app empilhou nesta sessão (para o "voltar" saber se há histórico).
let hashAnterior = location.hash;
window.addEventListener('hashchange', () => {
  // Navegação nova soma; voltar do navegador subtrai (popstate dispara antes do hashchange).
  if (!voltandoPeloHistorico) profundidade++;
  voltandoPeloHistorico = false;
  hashAnterior = location.hash;
});
let voltandoPeloHistorico = false;
window.addEventListener('popstate', () => {
  if (location.hash !== hashAnterior) { voltandoPeloHistorico = true; profundidade = Math.max(0, profundidade - 1); }
});

// ---------- login e acesso ----------
function telaLogin() {
  app.innerHTML = `<main class="login entra-fade">
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px">
      ${simbolo(96)}
      <span class="logo"><span class="logo-texto">adeca</span></span>
    </div>
    <p class="frase">Seus vinhos, suas notas</p>
    <div class="login-acoes">
      <label class="check-18">
        <input type="checkbox" id="maior18">
        <span>Tenho 18 anos ou mais</span>
      </label>
      <button type="button" class="btn btn-primario" id="entrar" disabled>Entrar com Google</button>
      <p class="legal">App para maiores de 18 anos. Ao entrar, você aceita a <a href="./privacidade.html">política de privacidade</a>.</p>
    </div>
  </main>`;
  document.title = 'Entrar · Adeca';
  const caixa = app.querySelector('#maior18');
  const botao = app.querySelector('#entrar');
  caixa.onchange = () => { botao.disabled = !caixa.checked; };
  botao.onclick = async () => {
    if (!caixa.checked) return;
    sessionStorage.setItem('adeca:confirmou-18', '1');
    try { await backend.entrar(); } catch (e) {
      if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') toast('Não foi possível entrar. Tente de novo.');
    }
  };
}

function telaMaioridade() {
  app.innerHTML = `<main class="login entra-fade">
    ${simbolo(64)}
    <div style="display:flex;flex-direction:column;gap:8px;max-width:320px">
      <h1 class="h1">Confirme sua idade</h1>
      <p class="sub">O Adeca é um app sobre vinhos, para maiores de 18 anos.</p>
    </div>
    <div style="display:flex;flex-direction:column;gap:4px;width:100%;max-width:320px">
      <button type="button" class="btn btn-primario largo" id="confirmar">Tenho 18 anos ou mais</button>
      <button type="button" class="btn btn-texto largo" id="sair">Sair</button>
    </div>
  </main>`;
  document.title = 'Confirme sua idade · Adeca';
  const b = app.querySelector('#confirmar');
  b.onclick = async () => {
    b.disabled = true;
    try { await backend.confirmarMaioridade(); } catch { b.disabled = false; toast('Não foi possível confirmar. Tente de novo.'); }
  };
  app.querySelector('#sair').onclick = () => backend.sair();
}

function telaCarregando() {
  app.innerHTML = `<div class="carregando" aria-label="Carregando">${simbolo(64)}</div>`;
}

// ---------- faixa sem internet ----------
let faixaEl = null;
function faixa(texto, tempo) {
  faixaEl?.remove();
  faixaEl = document.createElement('div');
  faixaEl.className = 'faixa';
  faixaEl.setAttribute('role', 'status');
  faixaEl.textContent = texto;
  document.body.appendChild(faixaEl);
  if (tempo) { const el = faixaEl; setTimeout(() => { el.remove(); if (faixaEl === el) faixaEl = null; }, tempo); }
}
window.addEventListener('offline', () => faixa('Sem internet. Suas alterações serão enviadas depois.'));
window.addEventListener('online', () => faixa('Conectado', 2000));

window.addEventListener('adeca:erro-gravacao', (e) => {
  toast('Algo deu errado. Tente de novo.');
});

// ---------- partida ----------
async function iniciar() {
  telaCarregando();
  backend = DEMO ? (await import('./mock.js?v=5')).backend : (await import('./firebase.js?v=5')).backend;
  if (DEMO) document.documentElement.dataset.demo = '1';
  assinar((estado) => telaAtual?.atualizar?.(estado));
  await backend.iniciar((s) => {
    const antes = sessao.estado;
    sessao = s;
    if (s.estado === 'ok' && antes !== 'ok') {
      conectar(backend, (e) => console.warn('[Adeca] leitura', e?.code));
    }
    if (s.estado !== 'ok') { desconectar(); telaAtual = null; }
    if (s.estado === 'erro') { telaLogin(); toast('Algo deu errado. Tente de novo.'); return; }
    if (s.estado === 'ok' && (location.hash === '' || location.hash === '#/' || /^#\/(entrar|maioridade)/.test(location.hash))) {
      history.replaceState(null, '', '#/inicio');
    }
    if (s.estado !== 'ok' || antes !== 'ok') rotear();
  });

  if (navigator.onLine === false) faixa('Sem internet. Suas alterações serão enviadas depois.');

  if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

iniciar();
export { icone };
