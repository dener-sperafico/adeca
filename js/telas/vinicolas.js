// Lista de vinícolas.
import { icone } from '../icones.js?v=4';
import { PAIS_POR_ISO } from '../catalogo.js?v=4';
import { avatar, bandeira, vazio } from '../componentes.js?v=4';
import { esc, norm, plural, debounce } from '../util.js?v=4';
import { voltar, navegar } from '../app.js?v=4';
import { abrirSeletorVinicola } from './seletores.js?v=4';
import { getEstado } from '../store.js?v=4';
import { vinicolasDaPessoa, todasVinicolas } from '../model.js?v=4';

let ctx = null, q = '', pais = '';

export function montar(c, estado) {
  ctx = c; q = ''; pais = '';
  document.title = 'Vinícolas · Adeca';
  ctx.raiz.innerHTML = `
    <header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
    <div class="conteudo" style="padding-top:8px">
      <div class="secao-cab" style="align-items:flex-start"><div><h1 class="h1">Vinícolas</h1><p class="sub" data-sub></p></div>
        <button type="button" class="btn btn-contorno compacto" data-nova>${icone('mais_simples', 18)}Nova vinícola</button></div>
      <label class="fld"><span class="ico">${icone('buscar', 20)}</span><input type="search" placeholder="Buscar vinícola" aria-label="Buscar vinícola" autocomplete="off"></label>
      <div data-paises></div>
      <div data-lista></div>
    </div>`;
  ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('inicio');
  ctx.raiz.querySelector('[data-nova]').onclick = () => abrirSeletorVinicola({ atual: null, direto: true, aoEscolher: (v) => { if (v) setTimeout(() => navegar(`vinicola/${v.id}`), 300); } });
  ctx.raiz.querySelector('input').addEventListener('input', debounce((e) => { q = e.target.value; desenharLista(getEstado()); }, 150));
  atualizar(estado);
}

export function atualizar(estado) {
  if (!ctx) return;
  const minhas = vinicolasDaPessoa(estado);
  const cont = {};
  minhas.forEach((v) => { if (v.pais_iso) cont[v.pais_iso] = (cont[v.pais_iso] || 0) + 1; });
  const ps = Object.entries(cont).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const box = ctx.raiz.querySelector('[data-paises]');
  box.innerHTML = ps.length > 1 ? `<div class="hs">${[''].concat(ps).map((k) => `<button type="button" class="chip compacto${pais === k ? ' on' : ''}" aria-pressed="${pais === k}" data-p="${k}">${k ? bandeira(k) + esc(PAIS_POR_ISO[k]?.nome || k) : 'Todas'}</button>`).join('')}</div>` : '';
  box.onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; pais = b.dataset.p; atualizar(getEstado()); };
  ctx.raiz.querySelector('[data-sub]').textContent = plural(minhas.length, 'vinícola', 'vinícolas');
  desenharLista(estado);
}

function desenharLista(estado) {
  const box = ctx.raiz.querySelector('[data-lista]');
  const minhas = vinicolasDaPessoa(estado);
  if (!minhas.length && !q) {
    box.innerHTML = vazio({ ic: 'vinicola', titulo: 'Nenhuma vinícola ainda', texto: 'As vinícolas aparecem aqui quando você escolhe uma ao cadastrar um vinho.' });
    return;
  }
  const qq = norm(q);
  // Sem busca: as vinícolas da pessoa. Com busca: procura também no catálogo inteiro.
  const base = qq ? todasVinicolas(estado) : minhas;
  const l = base
    .filter((v) => (!pais || v.pais_iso === pais) && (!qq || norm([v.nome, v.regiao, v.cidade, PAIS_POR_ISO[v.pais_iso]?.nome].join(' ')).includes(qq)))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const n = (id) => estado.vinhos.filter((v) => v.vinicola_id === id).length;
  box.innerHTML = l.length ? `<div class="op-lista">${l.map((v) => {
    const origem = [v.regiao || v.cidade, PAIS_POR_ISO[v.pais_iso]?.nome].filter(Boolean).join(', ');
    return `<a class="op" href="#/vinicola/${esc(v.id)}" style="min-height:64px">${avatar(v.nome, 40, v.logo_url)}<span class="txt"><span class="t1" style="font-weight:800">${esc(v.nome)}</span>${origem ? `<span class="t2">${bandeira(v.pais_iso)}${esc(origem)}</span>` : ''}</span><span class="cap">${plural(n(v.id), 'vinho', 'vinhos')}</span></a>`;
  }).join('')}</div>` : `<p class="apoio" style="padding:16px 0">Nada encontrado.</p>`;
}

export function desmontar() { ctx = null; }
