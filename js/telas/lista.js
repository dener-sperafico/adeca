// Vinhos de uma lista.
import { icone } from '../icones.js?v=5';
import { itemVinho, vazio } from '../componentes.js?v=5';
import { ordenar } from '../model.js?v=5';
import { esc } from '../util.js?v=5';
import { abrirFolha, confirmar, toast } from '../ui.js?v=5';
import { voltar, navegar } from '../app.js?v=5';
import * as store from '../store.js?v=5';
import { folhaLista } from './adega.js?v=5';

let ctx = null;

export function montar(c, estado) { ctx = c; atualizar(estado); }

export function atualizar(estado) {
  if (!ctx) return;
  const l = estado.listas.find((x) => x.id === ctx.params.id);
  if (!l) {
    if (!estado.carregado) return;
    ctx.raiz.innerHTML = `<header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header><div class="conteudo">${vazio({ ic: 'degustacao', titulo: 'Lista não encontrada', botao: 'Ver listas', href: '#/adega/listas' })}</div>`;
    ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('adega/listas');
    return;
  }
  document.title = `${l.nome} · Adeca`;
  const vs = ordenar(estado, estado.vinhos.filter((v) => (v.listas || []).includes(l.id)), 'nome');
  ctx.raiz.innerHTML = `
    <header class="cab">
      <button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button>
      <span class="cab-titulo"></span>
      <button type="button" class="ib" data-mais aria-label="Mais opções">${icone('mais', 22)}</button>
    </header>
    <div class="conteudo" style="padding-top:8px">
      <div><h1 class="h1">${esc(l.nome)}</h1>${l.descricao ? `<p class="sub">${esc(l.descricao)}</p>` : ''}</div>
      ${vs.length ? `<div class="lista">${vs.map((v) => itemVinho(estado, v, { variante: v.status === 'quero_provar' ? 'provei' : 'nota' })).join('')}</div>`
        : `<p class="apoio">Nenhum vinho nesta lista. Adicione pelo detalhe de cada vinho, em Organizar.</p>`}
    </div>`;
  ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('adega/listas');
  ctx.raiz.querySelectorAll('[data-provei]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); navegar(`vinho/${b.dataset.provei}/provei`); }));
  ctx.raiz.querySelector('[data-mais]').onclick = () => {
    const folha = abrirFolha({
      titulo: l.nome,
      render(corpo) {
        corpo.innerHTML = `<div class="op-lista"><button type="button" class="op" data-r>${icone('editar', 22)}<span class="txt"><span class="t1">Renomear</span></span></button><button type="button" class="op perigo" data-x>${icone('lixeira', 22)}<span class="txt"><span class="t1">Excluir lista</span></span></button></div>`;
        corpo.querySelector('[data-r]').onclick = async () => { await folha.fechar(); folhaLista(l); };
        corpo.querySelector('[data-x]').onclick = async () => {
          await folha.fechar();
          const ok = await confirmar({ titulo: `Excluir ${l.nome}?`, texto: 'Os vinhos continuam na adega.', acoes: [{ rotulo: 'Excluir', valor: true, estilo: 'perigo' }, { rotulo: 'Cancelar', valor: null, estilo: 'texto' }] });
          if (!ok) return;
          store.excluirLista(l.id);
          navegar('adega/listas', { substituir: true });
          toast('Lista excluída');
        };
      },
    });
  };
}

export function desmontar() { ctx = null; }
