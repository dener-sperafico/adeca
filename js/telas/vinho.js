// Detalhe do vinho.
import { icone } from '../icones.js?v=5';
import { SENSORIAL, PAIS_POR_ISO, AROMA_NOME } from '../catalogo.js?v=5';
import { garrafa, bandeira, avatar, pilulaTipo, estrelasLeitura, medidor, chip } from '../componentes.js?v=5';
import { degustacoesDe, mediaDe, vinicolaDe, sensorialConsolidado, aromasTop, indice } from '../model.js?v=5';
import { esc, fmtNota, fmtData, fmtPreco, fmtTeor, plural, vibrar, norm } from '../util.js?v=5';
import { abrirFolha, confirmar, toast } from '../ui.js?v=5';
import { navegar, voltar } from '../app.js?v=5';
import * as store from '../store.js?v=5';
import { getEstado } from '../store.js?v=5';
import { folhaLista } from './adega.js?v=5';
import { LIMITES } from '../schema.js?v=5';

let ctx = null;

export function montar(c, estado) {
  ctx = c;
  desenhar(estado);
}

export function atualizar(estado) { if (ctx) desenhar(estado); }

function desenhar(estado) {
  const v = estado.vinhos.find((x) => x.id === ctx.params.id);
  if (!v) {
    if (!estado.carregado) { ctx.raiz.innerHTML = `<div class="topo-vinho"></div>`; return; }
    document.title = 'Vinho não encontrado · Adeca';
    ctx.raiz.innerHTML = `<header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
      <div class="conteudo"><div class="vazio-estado"><span class="circ">${icone('adega', 48)}</span><p class="tit">Vinho não encontrado</p><a class="btn btn-primario" href="#/adega">Voltar para a adega</a></div></div>`;
    ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('adega');
    return;
  }
  document.title = `${v.nome} · Adeca`;
  const desejo = v.status === 'quero_provar';
  const vin = vinicolaDe(estado, v);
  const degs = degustacoesDe(estado, v.id);
  const media = mediaDe(estado, v.id);
  const idx = indice(estado);
  const preco = idx.precoMedio.get(v.id);
  const pais = PAIS_POR_ISO[v.pais_iso]?.nome;
  const origemLocal = [v.regiao, pais].filter(Boolean).join(', ');
  const origem = [origemLocal, v.safra != null ? String(v.safra) : ''].filter(Boolean).join(' · ');
  const sensoriais = SENSORIAL.map(([k, n]) => [n, sensorialConsolidado(degs, k)]);
  const temSens = sensoriais.some(([, x]) => x);
  const aromas = aromasTop(degs);
  const y = window.scrollY;

  ctx.raiz.innerHTML = `
    <div class="topo-vinho">
      ${garrafa(v.tipo, 190, 'garrafa-g')}
      <div class="topo-acoes">
        <button type="button" class="ib sobre-nevoa" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button>
        <div>
          ${desejo ? '' : `<button type="button" class="ib sobre-nevoa${v.favorito ? ' ativo' : ''}" data-fav aria-label="Favoritar" aria-pressed="${!!v.favorito}"><span class="coracao" style="display:inline-flex">${icone(v.favorito ? 'favorito-cheio' : 'favorito', 22)}</span></button>`}
          <button type="button" class="ib sobre-nevoa" data-mais aria-label="Mais opções">${icone('mais', 22)}</button>
        </div>
      </div>
    </div>
    <div class="conteudo g24" style="padding-bottom:24px">
      <div style="display:flex;flex-direction:column;gap:8px">
        ${pilulaTipo(v)}
        <h1 class="h1" style="display:flex;align-items:center;gap:8px">${esc(v.nome)}${v._pendente ? `<span class="pendente" title="Aguardando envio">${icone('sincronizar', 14)}</span>` : ''}</h1>
        ${vin ? `<a class="linha-vinicola" href="#/vinicola/${esc(vin.id)}">${avatar(vin.nome, 28, vin.logo_url)}${esc(vin.nome)}${icone('seta-direita', 16)}</a>` : ''}
        ${origem ? `<div class="linha-origem">${bandeira(v.pais_iso)}<span>${esc(origem)}</span></div>` : ''}
      </div>

      ${desejo ? `<div class="card" style="background:var(--pilula);color:var(--vinho);font-weight:700">Você ainda não provou este vinho</div>` : `
      <div class="card card-nota">
        <span class="media num">${fmtNota(media)}</span>
        <span style="display:flex;flex-direction:column;gap:4px">${estrelasLeitura(media, 16)}<span class="cap">${degs.length === 1 ? '1 degustação' : `Média de ${plural(degs.length, 'degustação', 'degustações')}`}</span></span>
      </div>`}

      <section class="dados" aria-label="Dados do vinho">
        <div><span class="cap">Safra</span><div class="v num">${v.safra != null ? esc(String(v.safra)) : '—'}</div></div>
        <div><span class="cap">Uvas</span><div class="v">${v.uvas?.length ? esc(v.uvas.join(', ')) : '—'}</div></div>
        <div><span class="cap">Teor alcoólico</span><div class="v num">${v.teor_alcoolico != null ? esc(fmtTeor(v.teor_alcoolico)) : '—'}</div></div>
        <div><span class="cap">Preço médio pago</span><div class="v num">${preco != null ? esc(fmtPreco(preco)) : '—'}</div></div>
      </section>

      ${desejo ? '' : `<section style="display:flex;flex-direction:column;gap:12px" aria-labelledby="ps">
        <h2 class="h2" id="ps">Perfil sensorial</h2>
        ${temSens ? sensoriais.map(([n, x]) => medidor(n, x)).join('') : `<p class="cap">Sem perfil sensorial registrado</p>`}
        ${aromas.length ? `<div class="chips">${aromas.map((a) => `<span class="pill g">${esc(AROMA_NOME[a])}</span>`).join('')}</div>` : ''}
      </section>`}

      <section style="display:flex;flex-direction:column;gap:12px" aria-labelledby="org">
        <h2 class="h2" id="org">Organizar</h2>
        <div class="chips">
          ${(v.tags || []).map((t) => chip(`#${t}`, { attrs: `data-ir-tag="${esc(t)}"` })).join('')}
          <button type="button" class="chip adicionar" data-add-tag>${icone('mais_simples', 16)}Tag</button>
        </div>
        <div class="chips">
          ${(v.listas || []).map((id) => estado.listas.find((l) => l.id === id)).filter(Boolean).map((l) => chip(l.nome, { attrs: `data-ir-lista="${esc(l.id)}"` })).join('')}
          <button type="button" class="chip adicionar" data-add-lista>${icone('mais_simples', 16)}Lista</button>
        </div>
      </section>

      ${desejo ? '' : `<section style="display:flex;flex-direction:column" aria-labelledby="dg">
        <h2 class="h2" id="dg" style="margin-bottom:4px">Degustações</h2>
        ${degs.map((d) => {
          const contexto = [d.local, d.ocasiao].filter(Boolean).join(' · ');
          return `<a class="degust" href="#/degustacao/${esc(d.id)}/editar">
            <span class="l1"><span>${esc(fmtData(d.data))}</span>${estrelasLeitura(d.nota, 14)}</span>
            ${contexto ? `<span class="cap">${esc(contexto)}</span>` : ''}
            ${d.comentario ? `<span class="com">${esc(d.comentario)}</span>` : ''}
          </a>`;
        }).join('')}
      </section>`}
    </div>
    <div class="rodape">
      ${desejo ? `<a class="btn btn-primario largo" href="#/vinho/${esc(v.id)}/provei">${icone('check', 22)}Provei</a>`
        : `<a class="btn btn-primario largo" href="#/vinho/${esc(v.id)}/degustar">${icone('adicionar', 22)}Registrar degustação</a>`}
    </div>`;
  if (y) window.scrollTo(0, y);
  ligar(v, desejo, degs, media, vin);
}

function ligar(v, desejo, degs, media, vin) {
  const r = ctx.raiz;
  r.querySelector('[data-voltar]').onclick = () => voltar(desejo ? 'quero-provar' : 'adega');
  r.querySelector('[data-fav]')?.addEventListener('click', (e) => {
    const marcou = store.favoritar(v.id);
    const b = e.currentTarget;
    b.classList.toggle('ativo', marcou);
    b.setAttribute('aria-pressed', marcou);
    const cor = b.querySelector('.coracao');
    cor.innerHTML = icone(marcou ? 'favorito-cheio' : 'favorito', 22);
    cor.classList.remove('anima'); void cor.offsetWidth; cor.classList.add('anima');
    if (marcou) { vibrar(); toast('Adicionado aos favoritos'); }
  });
  r.querySelector('[data-mais]').onclick = () => menuMais(v, desejo, degs, media, vin);
  r.querySelectorAll('[data-ir-tag]').forEach((b) => { b.onclick = () => navegar(`adega?tag=${encodeURIComponent(b.dataset.irTag)}`); });
  r.querySelectorAll('[data-ir-lista]').forEach((b) => { b.onclick = () => navegar(`adega/lista/${b.dataset.irLista}`); });
  r.querySelector('[data-add-tag]').onclick = () => folhaTags(v);
  r.querySelector('[data-add-lista]').onclick = () => folhaListas(v);
}

function menuMais(v, desejo, degs, media, vin) {
  const folha = abrirFolha({
    titulo: 'Opções',
    render(corpo) {
      corpo.innerHTML = `<div class="op-lista">
        <button type="button" class="op" data-a="editar">${icone('editar', 22)}<span class="txt"><span class="t1">Editar vinho</span></span></button>
        ${desejo ? `<button type="button" class="op" data-a="provei">${icone('check', 22)}<span class="txt"><span class="t1">Marcar como provado</span></span></button>` : ''}
        <button type="button" class="op" data-a="lista">${icone('degustacao', 22)}<span class="txt"><span class="t1">Adicionar a uma lista</span></span></button>
        <button type="button" class="op" data-a="compartilhar">${icone('exportar', 22)}<span class="txt"><span class="t1">Compartilhar</span></span></button>
        <button type="button" class="op perigo" data-a="excluir">${icone('lixeira', 22)}<span class="txt"><span class="t1">${desejo ? 'Remover da lista' : 'Excluir vinho'}</span></span></button>
      </div>`;
      corpo.onclick = async (e) => {
        const b = e.target.closest('[data-a]');
        if (!b) return;
        const a = b.dataset.a;
        await folha.fechar();
        if (a === 'editar') navegar(`vinho/${v.id}/editar`);
        if (a === 'provei') navegar(`vinho/${v.id}/provei`);
        if (a === 'lista') folhaListas(v);
        if (a === 'compartilhar') compartilhar(v, media, vin);
        if (a === 'excluir') desejo ? removerDesejo(v) : excluir(v, degs);
      };
    },
  });
}

async function compartilhar(v, media, vin) {
  const partes = [v.nome, vin?.nome, v.safra].filter(Boolean).join(' · ');
  const texto = media != null ? `${partes} — nota ${fmtNota(media)}` : partes;
  try {
    if (navigator.share) { await navigator.share({ text: texto }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(texto); toast('Copiado'); } catch { toast('Algo deu errado. Tente de novo.'); }
}

async function excluir(v, degs) {
  const ok = await confirmar({
    titulo: `Excluir ${v.nome}?`,
    texto: degs.length ? `O vinho e ${degs.length === 1 ? 'a degustação dele' : `as ${degs.length} degustações dele`} serão apagados. Não dá para desfazer.` : 'Não dá para desfazer.',
    acoes: [{ rotulo: 'Excluir', valor: true, estilo: 'perigo' }, { rotulo: 'Cancelar', valor: null, estilo: 'texto' }],
  });
  if (!ok) return;
  store.excluirVinho(v.id);
  navegar('adega', { substituir: true });
  toast('Vinho excluído');
}

function removerDesejo(v) {
  const copia = store.removerDaLista(v.id);
  navegar('quero-provar', { substituir: true });
  toast('Removido da lista', { acao: 'Desfazer', aoAcao: () => store.restaurarVinho(copia) });
}

// ---------- tags ----------
function folhaTags(v) {
  const sel = new Set(v.tags || []);
  const todas = () => [...new Set([...getEstado().vinhos.flatMap((x) => x.tags || []), ...sel])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const folha = abrirFolha({
    titulo: 'Tags',
    render(corpo) {
      corpo.innerHTML = `<div class="campo"><label class="rotulo" for="nt">Nova tag</label>
          <div style="display:flex;gap:8px"><input class="fld" id="nt" data-foco maxlength="${LIMITES.tag}" autocapitalize="none" placeholder="churrasco" enterkeyhint="done"><button type="button" class="btn btn-secundario compacto" data-add style="height:52px">Adicionar</button></div></div>
        <div class="chips" data-tags></div>
        <button type="button" class="btn btn-primario largo" data-pronto>Pronto</button>`;
      const box = corpo.querySelector('[data-tags]');
      const desenhar = () => { box.innerHTML = todas().map((t) => chip(`#${t}`, { on: sel.has(t), attrs: `data-t="${esc(t)}"` })).join(''); };
      desenhar();
      const input = corpo.querySelector('#nt');
      input.addEventListener('input', () => { const l = input.value.toLowerCase().replace(/^#+/, ''); if (l !== input.value) input.value = l; });
      const adicionar = () => {
        const t = input.value.trim().replace(/\s+/g, '-');
        if (!t) return;
        const existente = todas().find((x) => norm(x) === norm(t));
        sel.add(existente || t); input.value = ''; desenhar();
      };
      corpo.querySelector('[data-add]').onclick = adicionar;
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } });
      box.onclick = (e) => {
        const b = e.target.closest('[data-t]');
        if (!b) return;
        const t = b.dataset.t;
        sel.has(t) ? sel.delete(t) : sel.add(t);
        desenhar();
      };
      corpo.querySelector('[data-pronto]').onclick = () => { if (input.value.trim()) adicionar(); folha.fechar(); };
    },
    aoFechar: () => {
      const novas = [...sel];
      const antes = v.tags || [];
      if (novas.length !== antes.length || novas.some((t) => !antes.includes(t))) store.definirTags(v.id, novas);
    },
  });
}

// ---------- listas ----------
function folhaListas(v) {
  const sel = new Set(v.listas || []);
  const folha = abrirFolha({
    titulo: 'Adicionar a lista',
    render(corpo) {
      const ls = [...getEstado().listas].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      corpo.innerHTML = `<div class="op-lista">${ls.map((l) => `<button type="button" class="op" role="checkbox" aria-checked="${sel.has(l.id)}" data-l="${esc(l.id)}"><span class="txt"><span class="t1">${esc(l.nome)}</span></span><span class="caixa">${sel.has(l.id) ? icone('check', 16) : ''}</span></button>`).join('')}
        <button type="button" class="op" data-nova style="color:var(--vinho);font-weight:800">${icone('mais_simples', 22)}<span class="txt"><span class="t1">Nova lista</span></span></button></div>
        <button type="button" class="btn btn-primario largo" data-pronto>Pronto</button>`;
      corpo.onclick = (e) => {
        const b = e.target.closest('[data-l]');
        if (b) {
          const id = b.dataset.l;
          sel.has(id) ? sel.delete(id) : sel.add(id);
          b.setAttribute('aria-checked', sel.has(id));
          b.querySelector('.caixa').innerHTML = sel.has(id) ? icone('check', 16) : '';
          return;
        }
        if (e.target.closest('[data-nova]')) {
          folhaLista(null, (id) => { sel.add(id); store.definirListas(v.id, [...sel]); });
          return;
        }
        if (e.target.closest('[data-pronto]')) folha.fechar();
      };
    },
    aoFechar: () => {
      const novas = [...sel];
      const antes = v.listas || [];
      if (novas.length !== antes.length || novas.some((t) => !antes.includes(t))) store.definirListas(v.id, novas);
    },
  });
}

export function desmontar() { ctx = null; }
