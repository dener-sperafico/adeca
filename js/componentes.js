// Componentes: funções que devolvem HTML. As telas só montam componentes.
import { icone, estrela } from './icones.js?v=1';
import { PAIS_POR_ISO, TIPO_NOME, NIVEL_NOME } from './catalogo.js?v=1';
import { esc, fmtNota, fmtData, iniciais } from './util.js?v=1';
import { mediaDe, regiaoOuUva, vinicolaDe, estrelasDaMedia } from './model.js?v=1';

// ---------- garrafa ----------
const GARRAFA = {
  tinto: { corpo: 'var(--tipo-tinto)', rotulo: 'var(--rose)', contorno: false },
  branco: { corpo: 'var(--tipo-branco)', rotulo: '#FFFFFF', contorno: true },
  rose: { corpo: 'var(--tipo-rose)', rotulo: '#FFFFFF', contorno: false },
  espumante: { corpo: '#FFFFFF', rotulo: 'var(--nevoa)', contorno: true },
  outro: { corpo: 'var(--tipo-outro)', rotulo: '#FFFFFF', contorno: false },
};
export function garrafa(tipo, altura = 58, classe = '') {
  const g = GARRAFA[tipo] || GARRAFA.outro;
  const c = g.contorno ? ' stroke="#6B6470" stroke-width="2"' : '';
  return `<svg class="${classe}" viewBox="0 0 34 110" height="${altura}" width="${Math.round(altura * 34 / 110)}" aria-hidden="true"><path d="M12 2h10v26c0 6 10 10 10 22v56H2V50c0-12 10-16 10-22z" fill="${g.corpo}"${c}/><rect x="3" y="62" width="28" height="26" fill="${g.rotulo}"/></svg>`;
}

export const corTipo = (t) => ({ tinto: 'var(--tipo-tinto)', branco: 'var(--tipo-branco)', rose: 'var(--tipo-rose)', espumante: 'var(--tipo-espumante)', outro: 'var(--tipo-outro)' }[t] || 'var(--tipo-outro)');
export const dot = (t) => `<i class="dot" style="background:${corTipo(t)}"></i>`;

// ---------- bandeira, avatar, pílula ----------
export function bandeira(iso) {
  if (!iso || !PAIS_POR_ISO[iso]) return '';
  return `<img class="fl" src="icons/flags/4x3/${iso}.svg" alt="" width="20" height="14" loading="lazy">`;
}

export function avatar(nome, tamanho = 40, logo = null, fonte = null) {
  const f = fonte || Math.round(tamanho * 0.38);
  const dentro = logo ? `<img src="${esc(logo)}" alt="">` : esc(iniciais(nome));
  return `<span class="av" style="width:${tamanho}px;height:${tamanho}px;font-size:${f}px" aria-hidden="true">${dentro}</span>`;
}

export function avatarPessoa(usuario, tamanho = 40) {
  if (usuario?.foto) return `<span class="av" style="width:${tamanho}px;height:${tamanho}px"><img src="${esc(usuario.foto)}" alt="" referrerpolicy="no-referrer"></span>`;
  const ini = (usuario?.nome || '?').trim()[0]?.toUpperCase() || '?';
  return `<span class="av" style="width:${tamanho}px;height:${tamanho}px;font-size:${Math.round(tamanho * 0.38)}px">${esc(ini)}</span>`;
}

export function pilulaTipo(v) {
  const t = TIPO_NOME[v.tipo] || 'Outro';
  return `<span class="pill">${esc(v.uvas?.[0] ? `${t} · ${v.uvas[0]}` : t)}</span>`;
}

// ---------- estrelas ----------
export function estrelasLeitura(nota, tamanho = 14) {
  const n = estrelasDaMedia(nota);
  let h = '';
  for (let i = 1; i <= 5; i++) h += estrela(n >= i ? 1 : n >= i - 0.5 ? 0.5 : 0, tamanho);
  return `<span class="estrelas" role="img" aria-label="${fmtNota(nota)} de 5">${h}</span>`;
}

export function notaCurta(n) {
  if (n == null) return '';
  return `<span class="nota-curta num">${estrela(1, 14)}${fmtNota(n)}</span>`;
}

// ---------- item de vinho ----------
// variante: 'nota' | 'data' | 'provei'
export function itemVinho(estado, v, { variante = 'nota', degustacao = null, destaque = false } = {}) {
  const vin = vinicolaDe(estado, v);
  const ru = regiaoOuUva(v);
  const safra = v.safra != null ? String(v.safra) : '';
  const origem = [ru, safra].filter(Boolean).join(' · ');
  const pais = PAIS_POR_ISO[v.pais_iso]?.nome;
  let dir = '';
  if (variante === 'nota') {
    const m = mediaDe(estado, v.id);
    dir = `${notaCurta(m)}${v.favorito ? `<span style="color:var(--vinho);display:inline-flex">${icone('favorito-cheio', 16)}</span>` : ''}`;
  } else if (variante === 'data' && degustacao) {
    dir = `${notaCurta(degustacao.nota)}<span class="cap">${esc(fmtData(degustacao.data, { relativo: false }))}</span>`;
  } else if (variante === 'provei') {
    dir = `<button type="button" class="btn btn-contorno compacto" data-provei="${esc(v.id)}">Provei</button>`;
  }
  const pend = v._pendente ? `<span class="pendente" title="Aguardando envio">${icone('sincronizar', 14)}</span>` : '';
  const rotulo = [v.nome, vin?.nome, pais, ru, safra].filter(Boolean).join(', ');
  return `<a class="item${destaque ? ' destaque' : ''}" href="#/vinho/${esc(v.id)}" data-id="${esc(v.id)}" aria-label="${esc(rotulo)}">
    <span class="btl">${garrafa(v.tipo)}</span>
    <span class="item-texto">
      <span class="item-nome"><span>${esc(v.nome)}</span>${pend}</span>
      ${vin ? `<span class="item-linha"><span>${esc(vin.nome)}</span></span>` : ''}
      ${origem ? `<span class="item-linha">${bandeira(v.pais_iso)}<span>${esc(origem)}</span></span>` : ''}
    </span>
    <span class="item-dir">${dir}</span>
  </a>`;
}

// ---------- outros ----------
export function chip(rotulo, { on = false, attrs = '', classe = '', antes = '', depois = '' } = {}) {
  return `<button type="button" class="chip ${classe}${on ? ' on' : ''}" aria-pressed="${on}" ${attrs}>${antes}${esc(rotulo)}${depois}</button>`;
}

export function vazio({ ic, titulo, texto, botao, href, menor = false, attrsBotao = '' }) {
  return `<div class="vazio-estado${menor ? ' menor' : ''}">
    ${menor ? '' : `<span class="circ">${icone(ic || 'adega', 48)}</span>`}
    <p class="tit">${esc(titulo)}</p>
    ${texto ? `<p class="txt">${esc(texto)}</p>` : ''}
    ${botao ? (href ? `<a class="btn btn-primario" href="${href}">${esc(botao)}</a>` : `<button type="button" class="btn btn-primario" ${attrsBotao}>${esc(botao)}</button>`) : ''}
  </div>`;
}

export function nadaEncontrado() {
  return `<div class="vazio-estado"><span class="circ">${icone('buscar', 48)}</span><p class="tit">Nada encontrado</p><p class="txt">Tente outros filtros ou outra busca.</p><button type="button" class="btn btn-texto" data-limpar-tudo>Limpar filtros</button></div>`;
}

export function medidor(nome, nivel) {
  const n = { baixo: 1, medio: 2, alto: 3 }[nivel] || 0;
  const txt = nivel ? NIVEL_NOME[nivel].toLowerCase() : 'sem dados';
  return `<div class="medidor" role="img" aria-label="${esc(nome)}: ${esc(txt)}">
    <span class="sens-nome">${esc(nome)}</span>
    <span class="mt"><i class="${n >= 1 ? 'on' : ''}"></i><i class="${n >= 2 ? 'on' : ''}"></i><i class="${n >= 3 ? 'on' : ''}"></i></span>
    <span class="cap nivel">${nivel ? esc(NIVEL_NOME[nivel]) : '—'}</span>
  </div>`;
}

export function esqueleto(n = 4) {
  let h = '';
  for (let i = 0; i < n; i++) h += `<div class="esq" aria-hidden="true"><i style="width:52px;height:72px;border-radius:14px"></i><span style="flex:1;display:flex;flex-direction:column;gap:8px"><i style="height:16px;width:70%"></i><i style="height:12px;width:45%"></i><i style="height:12px;width:55%"></i></span></div>`;
  return `<div aria-busy="true" aria-label="Carregando">${h}</div>`;
}

// Abas segmentadas. opcoes: [{ valor, rotulo, ic? }]
export function abas(nome, opcoes, atual, { alto = false } = {}) {
  const i = Math.max(0, opcoes.findIndex((o) => o.valor === atual));
  return `<div class="seg${alto ? ' alto' : ''}" role="tablist" aria-label="${esc(nome)}" data-abas style="--n:${opcoes.length}">
    <span class="seg-polegar" style="width:calc((100% - 8px) / ${opcoes.length});transform:translateX(${i * 100}%)"></span>
    ${opcoes.map((o) => `<button type="button" class="seg-op" role="tab" aria-selected="${o.valor === atual}" tabindex="${o.valor === atual ? 0 : -1}" data-valor="${esc(o.valor)}">${o.ic ? icone(o.ic, 18) : ''}${esc(o.rotulo)}</button>`).join('')}
  </div>`;
}

// Liga o comportamento das abas (polegar deslizando, setas do teclado).
export function ligarAbas(raiz, aoMudar) {
  const seg = raiz.querySelector('[data-abas]') || raiz;
  const ops = [...seg.querySelectorAll('.seg-op')];
  const pol = seg.querySelector('.seg-polegar');
  const marcar = (b, focar) => {
    const i = ops.indexOf(b);
    ops.forEach((o) => { o.setAttribute('aria-selected', o === b); o.tabIndex = o === b ? 0 : -1; });
    pol.style.transform = `translateX(${i * 100}%)`;
    if (focar) b.focus();
    aoMudar(b.dataset.valor);
  };
  ops.forEach((b) => {
    b.onclick = () => { if (b.getAttribute('aria-selected') !== 'true') marcar(b); };
    b.onkeydown = (e) => {
      const i = ops.indexOf(b);
      if (e.key === 'ArrowRight') marcar(ops[(i + 1) % ops.length], true);
      if (e.key === 'ArrowLeft') marcar(ops[(i - 1 + ops.length) % ops.length], true);
    };
  });
}

export function navInferior(ativo) {
  const it = (rota, ic, rot, nome) => `<a href="#/${rota}" class="ni${ativo === nome ? ' on' : ''}" data-nav="${nome}" ${ativo === nome ? 'aria-current="page"' : ''}><span class="ni-p">${icone(ic, 22)}</span>${rot}</a>`;
  return `<nav class="nav" aria-label="Navegação principal">
    ${it('inicio', 'inicio', 'Início', 'inicio')}
    ${it('adega', 'adega', 'Adega', 'adega')}
    <a href="#/novo" class="fab" aria-label="Novo vinho">${icone('adicionar', 26)}</a>
    ${it('quero-provar', 'taca', 'Quero provar', 'quero-provar')}
    ${it('perfil', 'perfil', 'Perfil', 'perfil')}
  </nav>`;
}
