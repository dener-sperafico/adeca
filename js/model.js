// Regras do domínio: funções puras sobre o estado { vinhos, degustacoes, vinicolas, listas }.
import { PAIS_POR_ISO, AROMAS, TIPOS } from './catalogo.js?v=2';
import { norm, paraData, meioPonto } from './util.js?v=2';
import { CATALOGO_VINICOLAS_ATIVO } from './schema.js?v=2';

const tempo = (v) => paraData(v)?.getTime() ?? 0;

// ---------- índice (recalculado a cada mudança de estado) ----------
let cacheEstado = null;
let cacheIndice = null;

export function indice(estado) {
  if (estado === cacheEstado && cacheIndice) return cacheIndice;
  const degPorVinho = new Map();
  for (const d of estado.degustacoes) {
    if (!degPorVinho.has(d.vinho_id)) degPorVinho.set(d.vinho_id, []);
    degPorVinho.get(d.vinho_id).push(d);
  }
  for (const lista of degPorVinho.values()) lista.sort(ordemDegustacao);
  const media = new Map();
  const precoMedio = new Map();
  const ultima = new Map();
  for (const [id, lista] of degPorVinho) {
    const notas = lista.map((d) => d.nota).filter((n) => typeof n === 'number');
    if (notas.length) media.set(id, notas.reduce((a, b) => a + b, 0) / notas.length);
    const precos = lista.map((d) => d.preco_pago).filter((n) => typeof n === 'number');
    if (precos.length) precoMedio.set(id, precos.reduce((a, b) => a + b, 0) / precos.length);
    if (lista.length) ultima.set(id, tempo(lista[0].data) || tempo(lista[0].criado_em));
  }
  // Vinícolas: próprias + catálogo (com "visitei" e "observacoes" da pessoa, em vinicolas_info).
  const info = new Map((estado.vinicolas_info || []).map((i) => [i.id, i]));
  const proprias = estado.vinicolas.map((v) => ({ ...v, _origem: 'propria' }));
  const catalogo = CATALOGO_VINICOLAS_ATIVO ? (estado.catalogo || []).map((c) => {
    const i = info.get(c.id);
    return { ...c, visitei: !!i?.visitei, observacoes: i?.observacoes || '', _origem: 'catalogo', _info: !!i };
  }) : [];
  const vinicolasTodas = [...proprias, ...catalogo];
  const vinicolaPorId = new Map(vinicolasTodas.map((v) => [v.id, v]));
  const vinhoPorId = new Map(estado.vinhos.map((v) => [v.id, v]));
  cacheEstado = estado;
  cacheIndice = { degPorVinho, media, precoMedio, ultima, vinicolaPorId, vinhoPorId, vinicolasTodas };
  return cacheIndice;
}

export function ordemDegustacao(a, b) {
  return (tempo(b.data) - tempo(a.data)) || (tempo(b.criado_em) - tempo(a.criado_em));
}

export const degustacoesDe = (estado, vinhoId) => indice(estado).degPorVinho.get(vinhoId) || [];
export const mediaDe = (estado, vinhoId) => indice(estado).media.get(vinhoId);
export const todasVinicolas = (estado) => indice(estado).vinicolasTodas;
export const vinicolaPorId = (estado, id) => (id ? indice(estado).vinicolaPorId.get(id) : null);
export const vinicolaDe = (estado, vinho) => (vinho?.vinicola_id ? indice(estado).vinicolaPorId.get(vinho.vinicola_id) : null);
export const provados = (estado) => estado.vinhos.filter((v) => v.status === 'provado');
export const desejados = (estado) => estado.vinhos.filter((v) => v.status === 'quero_provar');

export const estrelasDaMedia = (m) => (m == null ? 0 : meioPonto(m));

// ---------- linha do item: região ou uva ----------
export function regiaoOuUva(vinho) {
  const pais = PAIS_POR_ISO[vinho.pais_iso];
  const uva = vinho.uvas?.[0];
  const reg = vinho.regiao;
  if (!pais) return reg || uva || '';
  if (pais.velho_mundo) return reg || uva || '';
  return uva || reg || '';
}

// ---------- perfil sensorial ----------
export function sensorialConsolidado(degs, atributo) {
  const cont = {};
  let melhor = null;
  for (const d of degs) {           // degs vem da mais recente para a mais antiga
    const v = d[atributo];
    if (!v) continue;
    cont[v] = (cont[v] || 0) + 1;
  }
  const max = Math.max(0, ...Object.values(cont));
  if (!max) return null;
  for (const d of degs) {           // empate: o da degustação mais recente
    if (d[atributo] && cont[d[atributo]] === max) { melhor = d[atributo]; break; }
  }
  return melhor;
}

export function aromasTop(degs, n = 3) {
  const cont = {};
  for (const d of degs) for (const a of d.aromas || []) cont[a] = (cont[a] || 0) + 1;
  const ordem = AROMAS.map(([k]) => k);
  return Object.keys(cont).sort((a, b) => (cont[b] - cont[a]) || (ordem.indexOf(a) - ordem.indexOf(b))).slice(0, n);
}

// ---------- busca e filtros ----------
export function textoBusca(estado, v) {
  const vin = vinicolaDe(estado, v);
  return norm([v.nome, vin?.nome, ...(v.uvas || []), v.regiao, PAIS_POR_ISO[v.pais_iso]?.nome].filter(Boolean).join(' '));
}

export function filtrar(estado, vinhos, f) {
  const q = norm(f.q || '');
  const idx = indice(estado);
  return vinhos.filter((v) => {
    if (q && !textoBusca(estado, v).includes(q)) return false;
    if (f.tipos?.length && !f.tipos.includes(v.tipo)) return false;
    if (f.paises?.length && !f.paises.includes(v.pais_iso)) return false;
    if (f.uvas?.length && !(v.uvas || []).some((u) => f.uvas.includes(u))) return false;
    if (f.vinicolas?.length && !f.vinicolas.includes(v.vinicola_id)) return false;
    if (f.nota && !((idx.media.get(v.id) ?? -1) >= f.nota)) return false;
    if (f.fav && !v.favorito) return false;
    if (f.tag && !(v.tags || []).includes(f.tag)) return false;
    if (f.lista && !(v.listas || []).includes(f.lista)) return false;
    return true;
  });
}

export function filtrosAtivos(f) {
  return !!(f.tipos?.length || f.paises?.length || f.uvas?.length || f.vinicolas?.length || f.nota || f.fav || f.tag || f.lista);
}

export const ORDENS_ADEGA = [
  ['recentes', 'Mais recentes'],
  ['nota', 'Melhor nota'],
  ['nome', 'Nome (A–Z)'],
  ['safra', 'Safra'],
  ['degustados', 'Mais degustados'],
];
export const ORDENS_DESEJO = [
  ['adicionados', 'Adicionados recentemente'],
  ['nome', 'Nome (A–Z)'],
  ['pais', 'País'],
];

export function ordenar(estado, vinhos, ordem) {
  const idx = indice(estado);
  const nDeg = (v) => (idx.degPorVinho.get(v.id) || []).length;
  const ult = (v) => idx.ultima.get(v.id) || tempo(v.ultima_degustacao_em) || tempo(v.criado_em);
  const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' });
  const l = [...vinhos];
  switch (ordem) {
    case 'nota': return l.sort((a, b) => ((idx.media.get(b.id) ?? -1) - (idx.media.get(a.id) ?? -1)) || (nDeg(b) - nDeg(a)) || (ult(b) - ult(a)));
    case 'nome': return l.sort(porNome);
    case 'safra': return l.sort((a, b) => (typeof b.safra === 'number' ? b.safra : -1) - (typeof a.safra === 'number' ? a.safra : -1) || porNome(a, b));
    case 'degustados': return l.sort((a, b) => (nDeg(b) - nDeg(a)) || (ult(b) - ult(a)));
    case 'adicionados': return l.sort((a, b) => tempo(b.criado_em) - tempo(a.criado_em));
    case 'pais': return l.sort((a, b) => (PAIS_POR_ISO[a.pais_iso]?.nome || '~').localeCompare(PAIS_POR_ISO[b.pais_iso]?.nome || '~', 'pt-BR') || porNome(a, b));
    default: return l.sort((a, b) => ult(b) - ult(a));
  }
}

// ---------- contadores e listas ----------
// Vinícolas que importam para a pessoa: usadas em algum vinho, criadas por ela ou com anotação dela.
export function vinicolasDaPessoa(estado) {
  const idx = indice(estado);
  const usadas = new Set(estado.vinhos.map((v) => v.vinicola_id).filter(Boolean));
  return idx.vinicolasTodas.filter((v) => v._origem === 'propria' || usadas.has(v.id) || v._info);
}
export const vinicolasUsadas = (estado) => vinicolasDaPessoa(estado).length;

export function ultimasDegustacoes(estado, n = 5) {
  const idx = indice(estado);
  return [...estado.degustacoes]
    .filter((d) => idx.vinhoPorId.get(d.vinho_id)?.status === 'provado')
    .sort(ordemDegustacao)
    .slice(0, n)
    .map((d) => ({ d, v: idx.vinhoPorId.get(d.vinho_id) }));
}

export function tagsComContagem(estado) {
  const cont = {};
  for (const v of provados(estado)) for (const t of v.tags || []) cont[t] = (cont[t] || 0) + 1;
  return Object.entries(cont).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
}

export function vinhosDaVinicola(estado, id) {
  return estado.vinhos.filter((v) => v.vinicola_id === id);
}

// opções dos filtros (só o que existe no conjunto)
export function opcoesFiltro(estado, vinhos) {
  const paises = {}, uvas = {}, vinicolas = {};
  for (const v of vinhos) {
    if (v.pais_iso) paises[v.pais_iso] = (paises[v.pais_iso] || 0) + 1;
    for (const u of v.uvas || []) uvas[u] = (uvas[u] || 0) + 1;
    if (v.vinicola_id) vinicolas[v.vinicola_id] = (vinicolas[v.vinicola_id] || 0) + 1;
  }
  return { paises, uvas, vinicolas };
}

// valores já usados pela pessoa (para autocompletar)
export function valoresUsados(estado, campo) {
  const s = new Set();
  for (const v of estado.vinhos) {
    const x = v[campo];
    if (Array.isArray(x)) x.forEach((i) => s.add(i)); else if (x) s.add(x);
  }
  return [...s];
}

// ---------- duplicados ----------
export function parecidos(estado, nome, ignorarId) {
  const q = norm(nome);
  if (q.length < 3) return [];
  return estado.vinhos.filter((v) => v.id !== ignorarId && norm(v.nome).includes(q));
}

// ---------- estatísticas (só provados) ----------
export function estatisticas(estado) {
  const idx = indice(estado);
  const vs = provados(estado);
  const ids = new Set(vs.map((v) => v.id));
  const degs = estado.degustacoes.filter((d) => ids.has(d.vinho_id));

  const paises = {}, regioes = {}, uvas = {}, tipos = {};
  for (const v of vs) {
    if (v.pais_iso) {
      paises[v.pais_iso] = (paises[v.pais_iso] || 0) + 1;
      if (v.regiao) {
        regioes[v.pais_iso] ??= {};
        regioes[v.pais_iso][v.regiao] = (regioes[v.pais_iso][v.regiao] || 0) + 1;
      }
    }
    for (const u of new Set(v.uvas || [])) uvas[u] = (uvas[u] || 0) + 1;
    tipos[v.tipo] ??= { n: 0, notas: [] };
    tipos[v.tipo].n++;
    if (idx.media.has(v.id)) tipos[v.tipo].notas.push(idx.media.get(v.id));
  }
  const nRegioes = Object.values(regioes).reduce((a, r) => a + Object.keys(r).length, 0);
  const tiposL = TIPOS.filter(([k]) => tipos[k]).map(([k, nome]) => ({
    tipo: k, nome, n: tipos[k].n,
    media: tipos[k].notas.length ? tipos[k].notas.reduce((a, b) => a + b, 0) / tipos[k].notas.length : null,
  }));

  const ranking = (tipo) => vs
    .filter((v) => (!tipo || v.tipo === tipo) && idx.media.has(v.id))
    .sort((a, b) => (idx.media.get(b.id) - idx.media.get(a.id))
      || ((idx.degPorVinho.get(b.id)?.length || 0) - (idx.degPorVinho.get(a.id)?.length || 0))
      || ((idx.ultima.get(b.id) || 0) - (idx.ultima.get(a.id) || 0)))
    .slice(0, 3);

  const precos = degs.map((d) => d.preco_pago).filter((n) => typeof n === 'number');
  const precoMedio = precos.length ? precos.reduce((a, b) => a + b, 0) / precos.length : null;
  const elegiveis = vs.filter((v) => (idx.media.get(v.id) ?? 0) >= 3.5 && idx.precoMedio.get(v.id) > 0);
  let custo = null;
  if (elegiveis.length >= 2) {
    custo = elegiveis.sort((a, b) => {
      const ra = idx.media.get(a.id) / idx.precoMedio.get(a.id);
      const rb = idx.media.get(b.id) / idx.precoMedio.get(b.id);
      return (rb - ra) || (idx.media.get(b.id) - idx.media.get(a.id));
    })[0];
  }

  return {
    nVinhos: vs.length,
    paises: Object.entries(paises).sort((a, b) => b[1] - a[1]),
    regioes, nRegioes,
    uvas: Object.entries(uvas).sort((a, b) => b[1] - a[1]),
    tipos: tiposL,
    ranking,
    precoMedio,
    custo: custo ? { vinho: custo, media: idx.media.get(custo.id), preco: idx.precoMedio.get(custo.id) } : null,
    degs,
  };
}

export function linhaDoTempo(degs, modo) {
  const agora = new Date();
  if (modo === 'ano') {
    const anos = degs.map((d) => paraData(d.data)?.getFullYear()).filter(Boolean);
    const ini = Math.min(agora.getFullYear(), ...anos);
    const barras = [];
    for (let a = ini; a <= agora.getFullYear(); a++) barras.push({ rot: String(a), n: 0, atual: a === agora.getFullYear(), chave: a });
    for (const y of anos) barras.find((b) => b.chave === y).n++;
    return barras;
  }
  const barras = Array.from({ length: 12 }, (_, m) => ({ chave: m, n: 0, atual: m === agora.getMonth() }));
  for (const d of degs) {
    const dt = paraData(d.data);
    if (dt && dt.getFullYear() === agora.getFullYear()) barras[dt.getMonth()].n++;
  }
  return barras;
}

// ---------- exportação ----------
export function gerarCSV(estado) {
  const idx = indice(estado);
  const cols = ['vinho', 'status', 'tipo', 'vinicola', 'safra', 'teor_alcoolico', 'uvas', 'pais', 'regiao', 'favorito', 'tags',
    'data', 'nota', 'corpo', 'acidez', 'taninos', 'docura', 'aromas', 'local', 'ocasiao', 'companhia', 'harmonizacao', 'preco_pago', 'compraria_de_novo', 'comentario'];
  const q = (x) => {
    const s = x == null ? '' : String(x);
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const linhas = [cols.join(';')];
  const dataISO = (v) => { const d = paraData(v); return d ? d.toISOString().slice(0, 10) : ''; };
  for (const v of estado.vinhos) {
    const base = [v.nome, v.status, v.tipo, idx.vinicolaPorId.get(v.vinicola_id)?.nome, v.safra, v.teor_alcoolico, (v.uvas || []).join(', '),
      PAIS_POR_ISO[v.pais_iso]?.nome || v.pais_iso, v.regiao, v.favorito ? 'sim' : 'não', (v.tags || []).join(', ')];
    const degs = idx.degPorVinho.get(v.id) || [];
    if (!degs.length) linhas.push([...base, ...Array(14).fill('')].map(q).join(';'));
    for (const d of degs) {
      linhas.push([...base, dataISO(d.data), d.nota != null ? String(d.nota).replace('.', ',') : '', d.corpo, d.acidez, d.taninos, d.docura,
        (d.aromas || []).join(', '), d.local, d.ocasiao, d.companhia, d.harmonizacao,
        d.preco_pago != null ? String(d.preco_pago).replace('.', ',') : '', d.compraria_de_novo, d.comentario].map(q).join(';'));
    }
  }
  return '﻿' + linhas.join('\r\n');
}
