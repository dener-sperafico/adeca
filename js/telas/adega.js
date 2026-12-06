// Adega: vinhos provados, com busca, filtros, ordenação e as abas Listas e Tags.
import { icone } from '../icones.js?v=2';
import { itemVinho, vazio, abas, ligarAbas, garrafa, esqueleto, chip, nadaEncontrado } from '../componentes.js?v=2';
import { provados, filtrar, ordenar, ORDENS_ADEGA, filtrosAtivos, tagsComContagem } from '../model.js?v=2';
import { esc, plural } from '../util.js?v=2';
import { lerFiltros, gravarFiltros, campoBusca, ligarBusca, linhaFiltros, ligarFiltros, folhaOrdenar, mostrarChip } from './filtros.js?v=2';
import { navegar } from '../app.js?v=2';
import { abrirFolha, confirmar, toast } from '../ui.js?v=2';
import * as store from '../store.js?v=2';
import { getEstado } from '../store.js?v=2';
import { LIMITES } from '../schema.js?v=2';

let ctx = null, f = null, aba = 'vinhos';

export function montar(c, estado) {
  ctx = c;
  aba = c.params.aba || 'vinhos';
  f = lerFiltros(c.query);
  if (!f.ordem) f.ordem = 'recentes';
  document.title = 'Adega · Adeca';
  ctx.raiz.innerHTML = `<div class="conteudo">
    <div><h1 class="h1">Adega</h1><p class="sub" data-sub></p></div>
    ${campoBusca('Nome, vinícola, uva ou região', f.q)}
    <div data-fl></div>
    ${abas('Seções da adega', [{ valor: 'vinhos', rotulo: 'Vinhos' }, { valor: 'listas', rotulo: 'Listas' }, { valor: 'tags', rotulo: 'Tags' }], aba)}
    <div data-corpo></div>
  </div>`;
  ligarBusca(ctx.raiz, f, () => { gravarFiltros(f); desenharCorpo(getEstado(), true); desenharSub(getEstado()); });
  ligarAbas(ctx.raiz, (v) => {
    aba = v;
    const rota = v === 'vinhos' ? 'adega' : `adega/${v}`;
    history.replaceState(history.state, '', `#/${rota}${v === 'vinhos' ? location.hash.replace(/^[^?]*/, '') : ''}`);
    desenharCorpo(getEstado(), true);
  });
  atualizar(estado);
}

export function atualizar(estado) {
  if (!ctx) return;
  desenharSub(estado);
  desenharFiltros(estado);
  desenharCorpo(estado);
}

function conjunto(estado) { return provados(estado); }

function desenharSub(estado) {
  const total = conjunto(estado).length;
  const vis = filtrar(estado, conjunto(estado), f).length;
  ctx.raiz.querySelector('[data-sub]').textContent = (filtrosAtivos(f) || f.q) ? `${vis} de ${plural(total, 'vinho', 'vinhos')}` : `${plural(total, 'vinho provado', 'vinhos provados')}`;
}

function desenharFiltros(estado, chipFoco) {
  const box = ctx.raiz.querySelector('[data-fl]');
  const sl = box.querySelector('[data-filtros]')?.scrollLeft || 0;
  box.innerHTML = linhaFiltros(estado, f);
  box.querySelector('[data-filtros]').scrollLeft = sl;
  ligarFiltros(box, getEstado, () => conjunto(getEstado()), f, (tipo) => {
    gravarFiltros(f);
    if (aba !== 'vinhos') { aba = 'vinhos'; navegar(`adega${location.hash.replace(/^[^?]*/, '')}`, { substituir: true }); return; }
    desenharFiltros(getEstado(), tipo ? `[data-tipo="${tipo}"]` : null);
    desenharSub(getEstado());
    desenharCorpo(getEstado(), true);
  });
  if (chipFoco) mostrarChip(box, chipFoco);
}

function desenharCorpo(estado, fade = false) {
  const corpo = ctx.raiz.querySelector('[data-corpo]');
  if (fade) { corpo.classList.remove('entra-fade'); void corpo.offsetWidth; corpo.classList.add('entra-fade'); }
  if (aba === 'listas') return desenharListas(estado, corpo);
  if (aba === 'tags') return desenharTags(estado, corpo);

  const todos = conjunto(estado);
  if (!estado.carregado && !todos.length) { corpo.innerHTML = esqueleto(5); return; }
  if (!todos.length) {
    corpo.innerHTML = vazio({ ic: 'adega', titulo: 'Sua adega está vazia', texto: 'Registre o primeiro vinho e ele aparece aqui, com nota e tudo.', botao: 'Registrar primeiro vinho', href: '#/novo' });
    return;
  }
  const lista = ordenar(estado, filtrar(estado, todos, f), f.ordem);
  const rotOrdem = ORDENS_ADEGA.find(([k]) => k === f.ordem)?.[1] || 'Mais recentes';
  corpo.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
      <span class="cap">${esc(rotOrdem)}</span>
      <button type="button" class="link" data-ordenar>Ordenar ${icone('seta-baixo', 16)}</button>
    </div>
    ${lista.length ? `<div class="lista">${lista.map((v) => itemVinho(estado, v)).join('')}</div>`
      : nadaEncontrado()}`;
  corpo.querySelector('[data-ordenar]').onclick = () => folhaOrdenar(ORDENS_ADEGA, f.ordem, (k) => { f.ordem = k; gravarFiltros(f); desenharCorpo(getEstado(), true); });
  corpo.querySelector('[data-limpar-tudo]')?.addEventListener('click', () => {
    Object.assign(f, { q: '', tipos: [], paises: [], uvas: [], vinicolas: [], nota: null, fav: false, tag: '' });
    ctx.raiz.querySelector('[data-busca] input').value = '';
    gravarFiltros(f); atualizar(getEstado());
  });
}

// ---------- aba Listas ----------
function desenharListas(estado, corpo) {
  const ls = [...estado.listas].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const cab = `<div style="display:flex;justify-content:flex-end"><button type="button" class="btn btn-contorno compacto" data-nova>${icone('mais_simples', 18)}Nova lista</button></div>`;
  if (!ls.length) {
    corpo.innerHTML = vazio({ ic: 'degustacao', titulo: 'Nenhuma lista ainda', texto: "Crie listas como 'Viagem a Mendoza' ou 'Para presentear'.", botao: 'Nova lista', attrsBotao: 'data-nova' });
  } else {
    corpo.innerHTML = cab + `<div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${ls.map((l) => {
      const vs = estado.vinhos.filter((v) => (v.listas || []).includes(l.id));
      return `<a class="lista-card" href="#/adega/lista/${esc(l.id)}"><span style="min-width:0"><span style="display:block;font-weight:800;font-size:1rem">${esc(l.nome)}</span><span class="apoio">${plural(vs.length, 'vinho', 'vinhos')}</span></span><span class="garrafas">${vs.slice(0, 3).map((v) => garrafa(v.tipo, 40)).join('')}</span></a>`;
    }).join('')}</div>`;
  }
  corpo.querySelectorAll('[data-nova]').forEach((b) => { b.onclick = () => folhaLista(); });
}

export function folhaLista(lista = null, aoCriar) {
  const folha = abrirFolha({
    titulo: lista ? 'Renomear lista' : 'Nova lista',
    render(corpo) {
      corpo.innerHTML = `<div class="campo" data-c="nome"><label class="rotulo" for="ln">Nome *</label><input class="fld" id="ln" data-foco maxlength="${LIMITES.lista_nome}" value="${esc(lista?.nome || '')}" autocapitalize="sentences"><span class="msg-erro" hidden>Preencha o nome</span></div>
        <div class="campo"><label class="rotulo" for="ld">Descrição</label><input class="fld" id="ld" maxlength="${LIMITES.lista_descricao}" value="${esc(lista?.descricao || '')}"></div>
        <button type="button" class="btn btn-primario largo" data-salvar>${lista ? 'Salvar alterações' : 'Criar lista'}</button>`;
      const nome = corpo.querySelector('#ln');
      nome.addEventListener('input', () => { corpo.querySelector('[data-c]').classList.remove('erro'); corpo.querySelector('.msg-erro').hidden = true; });
      corpo.querySelector('[data-salvar]').onclick = () => {
        const n = nome.value.trim();
        if (!n) { corpo.querySelector('[data-c]').classList.add('erro'); corpo.querySelector('.msg-erro').hidden = false; nome.focus(); return; }
        const d = corpo.querySelector('#ld').value.trim();
        if (lista) { store.renomearLista(lista.id, n, d); toast('Alterações salvas'); }
        else { const id = store.criarLista(n, d); aoCriar?.(id); }
        folha.fechar();
      };
    },
  });
}

// ---------- aba Tags ----------
function desenharTags(estado, corpo) {
  const tags = tagsComContagem(estado);
  if (!tags.length) { corpo.innerHTML = vazio({ ic: 'degustacao', titulo: 'Nenhuma tag ainda', texto: 'Adicione tags no detalhe de cada vinho.' }); return; }
  corpo.innerHTML = `<div class="chips" style="margin-top:4px">${tags.map(([t, n]) => chip(`#${t} · ${n}`, { attrs: `data-tag="${esc(t)}"` })).join('')}</div>
    <p class="cap" style="margin-top:12px">Toque para filtrar. Segure para renomear ou excluir.</p>`;
  corpo.querySelectorAll('[data-tag]').forEach((b) => {
    let timer = null, segurou = false;
    const tag = b.dataset.tag;
    b.addEventListener('pointerdown', () => { segurou = false; timer = setTimeout(() => { segurou = true; menuTag(tag); }, 500); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => clearTimeout(timer)));
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); clearTimeout(timer); if (!segurou) { segurou = true; menuTag(tag); } });
    b.addEventListener('click', () => {
      if (segurou) return;
      Object.assign(f, { tag, tipos: [], paises: [], uvas: [], vinicolas: [], nota: null, fav: false, q: '' });
      aba = 'vinhos';
      gravarFiltros(f);
      navegar(`adega${location.hash.replace(/^[^?]*/, '')}`, { substituir: true });
    });
  });
}

function menuTag(tag) {
  const folha = abrirFolha({
    titulo: `#${tag}`,
    render(corpo) {
      corpo.innerHTML = `<div class="op-lista"><button type="button" class="op" data-r><span class="txt"><span class="t1">Renomear</span></span></button><button type="button" class="op perigo" data-x><span class="txt"><span class="t1">Excluir tag</span></span></button></div>`;
      corpo.querySelector('[data-r]').onclick = () => folha.trocar({
        titulo: 'Renomear tag',
        voltar: () => { folha.fechar(); menuTag(tag); },
        render(c2) {
          c2.innerHTML = `<div class="campo"><label class="rotulo" for="nt">Nome da tag</label><input class="fld" id="nt" data-foco maxlength="${LIMITES.tag}" value="${esc(tag)}" autocapitalize="none"></div><button type="button" class="btn btn-primario largo" data-s>Salvar</button>`;
          c2.querySelector('[data-s]').onclick = () => {
            const n = c2.querySelector('#nt').value.toLowerCase().replace(/^#+/, '').trim();
            if (n && n !== tag) { store.renomearTag(tag, n); toast('Alterações salvas'); }
            folha.fechar();
          };
        },
      });
      corpo.querySelector('[data-x]').onclick = async () => {
        await folha.fechar();
        const ok = await confirmar({ titulo: `Excluir #${tag}?`, texto: 'A tag sai de todos os vinhos. Os vinhos continuam na adega.', acoes: [{ rotulo: 'Excluir', valor: true, estilo: 'perigo' }, { rotulo: 'Cancelar', valor: null, estilo: 'texto' }] });
        if (ok) { store.excluirTag(tag); toast('Tag excluída'); }
      };
    },
  });
}

export function desmontar() { ctx = null; }
