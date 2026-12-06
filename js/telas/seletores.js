// Folhas de seleção: vinícola (com Nova vinícola), país e uva.
import { icone } from '../icones.js?v=5';
import { PAISES, PAIS_POR_ISO, REGIOES, UVAS } from '../catalogo.js?v=5';
import { avatar, bandeira } from '../componentes.js?v=5';
import { abrirFolha } from '../ui.js?v=5';
import { esc, norm, debounce, iniciais, paraData } from '../util.js?v=5';
import { getEstado } from '../store.js?v=5';
import * as store from '../store.js?v=5';
import { valoresUsados, todasVinicolas as todasDoModelo, vinicolaPorId } from '../model.js?v=5';
import { LIMITES, CATALOGO_VINICOLAS_ATIVO } from '../schema.js?v=5';

// ---------- vinícolas ----------
function todasVinicolas() {
  const e = getEstado();
  // Junta as vinícolas da pessoa e as do catálogo (já unificadas no modelo).
  const lista = [...todasDoModelo(e)];
  void CATALOGO_VINICOLAS_ATIVO;
  // ordem: usadas por uso mais recente; depois alfabética
  const uso = new Map();
  for (const v of e.vinhos) {
    if (!v.vinicola_id) continue;
    const t = paraData(v.ultima_degustacao_em || v.atualizado_em || v.criado_em)?.getTime() || 0;
    uso.set(v.vinicola_id, Math.max(uso.get(v.vinicola_id) || 0, t));
  }
  return lista.sort((a, b) => ((uso.get(b.id) || 0) - (uso.get(a.id) || 0)) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

const linhaOrigem = (v) => {
  const p = PAIS_POR_ISO[v.pais_iso]?.nome;
  return [v.regiao || v.cidade, p].filter(Boolean).join(', ');
};

export function abrirSeletorVinicola({ atual, aoEscolher, direto = false, nomeInicial = '' }) {
  let pais = '';
  let q = '';
  const folha = abrirFolha({ titulo: 'Escolher vinícola', render: renderLista });
  if (direto) folha.trocar(passoNova(nomeInicial, false));

  function renderLista(corpo) {
    const vs = todasVinicolas();
    const contPais = {};
    vs.forEach((v) => { if (v.pais_iso) contPais[v.pais_iso] = (contPais[v.pais_iso] || 0) + 1; });
    const paises = Object.entries(contPais).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    corpo.innerHTML = `
      <label class="fld"><span class="ico">${icone('buscar', 20)}</span><input type="search" data-foco placeholder="Buscar por nome, país, cidade ou região" aria-label="Buscar vinícola" value="${esc(q)}" autocomplete="off"></label>
      ${paises.length ? `<div class="hs" data-paises>${[''].concat(paises).map((k) => `<button type="button" class="chip compacto${pais === k ? ' on' : ''}" aria-pressed="${pais === k}" data-p="${k}">${k ? bandeira(k) + esc(PAIS_POR_ISO[k]?.nome || k) : 'Todas'}</button>`).join('')}</div>` : ''}
      <div class="op-lista" data-lista></div>
      <div data-fim></div>`;
    const input = corpo.querySelector('input');
    const desenhar = () => {
      const qq = norm(q);
      const l = vs.filter((v) => (!pais || v.pais_iso === pais) && (!qq || norm([v.nome, PAIS_POR_ISO[v.pais_iso]?.nome, v.regiao, v.cidade].join(' ')).includes(qq)));
      const box = corpo.querySelector('[data-lista]');
      const fim = corpo.querySelector('[data-fim]');
      if (!l.length && q) {
        box.innerHTML = `<p class="apoio" style="padding:8px 0">Nenhuma vinícola com '${esc(q)}'</p>`;
        fim.innerHTML = `<div class="nao-encontrou"><span><strong>Não encontrou?</strong> Cadastre com nome, país e cidade ou região.</span><button type="button" class="btn btn-primario compacto" data-nova>Cadastrar '${esc(q.length > 14 ? q.slice(0, 14) + '…' : q)}'</button></div>`;
      } else {
        box.innerHTML = (atual ? `<button type="button" class="op" data-sem><span class="txt"><span class="t1" style="color:var(--texto-2);font-weight:600">Sem vinícola</span></span></button>` : '')
          + l.map((v) => `<button type="button" class="op" data-id="${esc(v.id)}">${avatar(v.nome, 40, v.logo_url)}<span class="txt"><span class="t1">${esc(v.nome)}</span>${linhaOrigem(v) ? `<span class="t2">${bandeira(v.pais_iso)}${esc(linhaOrigem(v))}</span>` : ''}</span>${v.id === atual ? `<span class="marca">${icone('check', 22)}</span>` : ''}</button>`).join('');
        fim.innerHTML = `<div class="nao-encontrou"><span><strong>Não encontrou?</strong> Cadastre com nome, país e cidade ou região.</span><button type="button" class="btn btn-primario compacto" data-nova>Nova vinícola</button></div>`;
      }
      fim.querySelector('[data-nova]').onclick = () => folha.trocar(passoNova(q, true));
    };
    desenhar();
    input.addEventListener('input', debounce(() => { q = input.value; desenhar(); }, 150));
    corpo.querySelector('[data-paises]')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      pais = b.dataset.p;
      corpo.querySelectorAll('[data-p]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      desenhar();
    });
    corpo.querySelector('[data-lista]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id], [data-sem]');
      if (!b) return;
      folha.fechar();
      aoEscolher(b.dataset.id ? vinicolaPorId(getEstado(), b.dataset.id) : null);
    });
  }

  function passoNova(nome, comVoltar) {
    const dados = { nome: nome || '', pais_iso: '', regiao: '' };
    return {
      titulo: 'Nova vinícola',
      voltar: comVoltar ? () => folha.trocar({ titulo: 'Escolher vinícola', render: renderLista }) : null,
      render(corpo) {
        corpo.innerHTML = `
          <div style="display:flex;justify-content:center;padding:4px 0 8px"><span data-av>${avatar(dados.nome || '?', 104)}</span></div>
          <div class="campo" data-c="nome"><label class="rotulo" for="vn">Nome *</label><input class="fld" id="vn" data-foco maxlength="${LIMITES.vinicola_nome}" value="${esc(dados.nome)}" autocapitalize="words"><span class="msg-erro" hidden>Preencha o nome</span></div>
          <div data-dup></div>
          <div class="campo"><span class="rotulo">País</span><button type="button" class="fld sel" data-pais></button></div>
          <div class="campo"><label class="rotulo" for="vr">Cidade ou região</label><label class="fld"><span class="ico">${icone('regiao', 20)}</span><input id="vr" maxlength="${LIMITES.regiao}" autocomplete="off" autocapitalize="words"></label><div data-sug></div></div>
          <button type="button" class="btn btn-primario largo" data-salvar>Salvar vinícola</button>`;
        const nomeEl = corpo.querySelector('#vn');
        const desenharPais = () => {
          corpo.querySelector('[data-pais]').innerHTML = `<span class="valor">${dados.pais_iso ? bandeira(dados.pais_iso) + esc(PAIS_POR_ISO[dados.pais_iso].nome) : '<span class="vazio">Escolher país</span>'}</span>${icone('seta-baixo', 20)}`;
        };
        desenharPais();
        const checarDup = () => {
          const n = norm(nomeEl.value);
          const dup = n && todasDoModelo(getEstado()).find((v) => norm(v.nome) === n && (v.pais_iso || '') === (dados.pais_iso || ''));
          const box = corpo.querySelector('[data-dup]');
          box.innerHTML = dup ? `<div class="aviso-dup"><span>Já existe '${esc(dup.nome)}' na lista</span><button type="button" class="link" data-usar>Usar esta</button></div>` : '';
          box.querySelector('[data-usar]')?.addEventListener('click', () => { folha.fechar(); aoEscolher(dup); });
        };
        nomeEl.addEventListener('input', () => {
          dados.nome = nomeEl.value;
          corpo.querySelector('[data-av]').innerHTML = avatar(iniciais(dados.nome) ? dados.nome : '?', 104);
          corpo.querySelector('[data-c]').classList.remove('erro');
          corpo.querySelector('.msg-erro').hidden = true;
          checarDup();
        });
        checarDup();
        corpo.querySelector('[data-pais]').onclick = () => abrirSeletorPais({ atual: dados.pais_iso, aoEscolher: (iso) => { dados.pais_iso = iso; desenharPais(); checarDup(); } });
        const reg = corpo.querySelector('#vr');
        ligarAutocompletar(reg, corpo.querySelector('[data-sug]'), () => regioesSugeridas(dados.pais_iso), (v) => { dados.regiao = v; });
        reg.addEventListener('input', () => { dados.regiao = reg.value; });
        corpo.querySelector('[data-salvar]').onclick = () => {
          const n = nomeEl.value.trim();
          if (!n) { corpo.querySelector('[data-c]').classList.add('erro'); corpo.querySelector('.msg-erro').hidden = false; nomeEl.focus(); return; }
          const id = store.criarVinicola({ nome: n, pais_iso: dados.pais_iso, regiao: reg.value.trim(), visitei: false });
          folha.fechar();
          aoEscolher({ id, nome: n, pais_iso: dados.pais_iso, regiao: reg.value.trim(), _origem: 'propria' });
        };
      },
    };
  }
  return folha;
}

// ---------- país ----------
export function abrirSeletorPais({ atual, aoEscolher }) {
  const folha = abrirFolha({
    titulo: 'Escolher país',
    render(corpo) {
      corpo.innerHTML = `<label class="fld"><span class="ico">${icone('buscar', 20)}</span><input type="search" data-foco placeholder="Buscar país" aria-label="Buscar país" autocomplete="off"></label><div class="op-lista" data-l></div>`;
      const box = corpo.querySelector('[data-l]');
      const ordenados = [...PAISES].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      const desenhar = (q = '') => {
        const l = ordenados.filter((p) => norm(p.nome).includes(norm(q)));
        box.innerHTML = (atual ? `<button type="button" class="op" data-iso=""><span class="txt"><span class="t1" style="color:var(--texto-2);font-weight:600">Sem país</span></span></button>` : '')
          + l.map((p) => `<button type="button" class="op" data-iso="${p.iso}">${bandeira(p.iso)}<span class="txt"><span class="t1">${esc(p.nome)}</span></span>${p.iso === atual ? `<span class="marca">${icone('check', 22)}</span>` : ''}</button>`).join('');
      };
      desenhar();
      corpo.querySelector('input').addEventListener('input', (e) => desenhar(e.target.value));
      box.onclick = (e) => {
        const b = e.target.closest('[data-iso]');
        if (!b) return;
        folha.fechar();
        aoEscolher(b.dataset.iso || '');
      };
    },
  });
}

// ---------- uva ----------
export function abrirSeletorUva({ jaEscolhidas, aoEscolher }) {
  const folha = abrirFolha({
    titulo: 'Adicionar uva',
    render(corpo) {
      corpo.innerHTML = `<label class="fld"><span class="ico">${icone('uva', 20)}</span><input type="search" data-foco placeholder="Buscar uva" aria-label="Buscar uva" autocomplete="off" autocapitalize="words"></label><div class="op-lista" data-l></div>`;
      const box = corpo.querySelector('[data-l]');
      const usadas = valoresUsados(getEstado(), 'uvas');
      const todas = [...new Set([...usadas, ...UVAS])].filter((u) => !jaEscolhidas.includes(u));
      const desenhar = (q = '') => {
        const nq = norm(q);
        let l = todas.filter((u) => norm(u).includes(nq));
        l = l.sort((a, b) => (norm(a).startsWith(nq) ? 0 : 1) - (norm(b).startsWith(nq) ? 0 : 1) || a.localeCompare(b, 'pt-BR')).slice(0, 40);
        const exato = todas.some((u) => norm(u) === nq) || jaEscolhidas.some((u) => norm(u) === nq);
        box.innerHTML = (q.trim() && !exato ? `<button type="button" class="op" data-u="${esc(q.trim())}"><span class="txt"><span class="t1">Usar '${esc(q.trim())}'</span></span></button>` : '')
          + l.map((u) => `<button type="button" class="op" data-u="${esc(u)}"><span class="txt"><span class="t1">${esc(u)}</span></span></button>`).join('');
      };
      desenhar();
      corpo.querySelector('input').addEventListener('input', (e) => desenhar(e.target.value));
      box.onclick = (e) => {
        const b = e.target.closest('[data-u]');
        if (!b) return;
        folha.fechar();
        aoEscolher(b.dataset.u);
      };
    },
  });
}

// ---------- autocompletar de região ----------
export function regioesSugeridas(iso) {
  const usadas = valoresUsados(getEstado(), 'regiao');
  const doCatalogo = iso ? (REGIOES[iso] || []) : Object.values(REGIOES).flat();
  return [...new Set([...doCatalogo, ...usadas])];
}

export function ligarAutocompletar(input, box, fonte, aoEscolher) {
  const desenhar = () => {
    const q = norm(input.value);
    if (!q || document.activeElement !== input) { box.innerHTML = ''; return; }
    const l = fonte().filter((r) => norm(r).includes(q) && norm(r) !== q).slice(0, 5);
    box.innerHTML = l.length ? `<div class="sugestoes" role="listbox">${l.map((r) => `<button type="button" role="option" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : '';
  };
  input.addEventListener('input', desenhar);
  input.addEventListener('focus', desenhar);
  input.addEventListener('blur', () => setTimeout(() => { box.innerHTML = ''; }, 150));
  box.addEventListener('pointerdown', (e) => e.preventDefault());
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    input.value = b.dataset.r;
    aoEscolher(b.dataset.r);
    box.innerHTML = '';
    input.dispatchEvent(new Event('input'));
  });
}
