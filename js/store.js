// Estado no aparelho + ações. Lê do backend (Firebase ou demonstração) e grava em lote.
import { limpar } from './schema.js?v=4';
import { novoId } from './util.js?v=4';
import { degustacoesDe, ordemDegustacao, vinicolaPorId } from './model.js?v=4';
import { COLECOES } from './schema.js?v=4';

let backend = null;
let estado = { vinhos: [], degustacoes: [], vinicolas: [], vinicolas_info: [], catalogo: [], listas: [], prefs: {}, carregado: false };
const recebidas = new Set();
const ouvintes = new Set();
let desligar = null;

export const getEstado = () => estado;
export const assinar = (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn); };
const avisar = () => ouvintes.forEach((fn) => fn(estado));

export function conectar(b, aoErro) {
  backend = b;
  desligar?.();
  recebidas.clear();
  desligar = backend.ouvir((col, docs) => {
    recebidas.add(col);
    estado = { ...estado, [col]: docs, carregado: COLECOES.every((c) => recebidas.has(c)) };
    avisar();
  }, aoErro);
}

export function desconectar() { desligar?.(); desligar = null; estado = { vinhos: [], degustacoes: [], vinicolas: [], vinicolas_info: [], catalogo: [], listas: [], prefs: {}, carregado: false }; }

const agora = () => new Date();
const vinho = (id) => estado.vinhos.find((v) => v.id === id);
const semMeta = (o) => { const { _pendente, ...r } = o; return r; };

function ultimaData(vinhoId, ignorarId, extra) {
  const degs = degustacoesDe(estado, vinhoId).filter((d) => d.id !== ignorarId);
  if (extra) degs.push(extra);
  degs.sort(ordemDegustacao);
  return degs[0]?.data || null;
}

function commit(ops, contadores) { return backend.commit(ops, contadores); }

// ---------- vinhos ----------
export function criarVinho(dadosVinho, degustacao) {
  const id = novoId();
  const t = agora();
  const ops = [];
  const cont = { total_vinhos: 1 };
  const v = limpar({ ...dadosVinho, favorito: false, tags: [], listas: [], criado_em: t, atualizado_em: t });
  if (degustacao) {
    const did = novoId();
    v.ultima_degustacao_em = degustacao.data;
    ops.push({ tipo: 'set', col: 'degustacoes', id: did, dados: limpar({ ...degustacao, vinho_id: id, criado_em: t, atualizado_em: t }) });
    cont.total_degustacoes = 1;
    cont.ultima_degustacao_em = t;
  }
  ops.unshift({ tipo: 'set', col: 'vinhos', id, dados: v });
  commit(ops, cont);
  return id;
}

export function editarVinho(id, dadosVinho) {
  const atual = semMeta(vinho(id));
  const manter = { status: atual.status, favorito: atual.favorito, tags: atual.tags || [], listas: atual.listas || [], criado_em: atual.criado_em, ultima_degustacao_em: atual.ultima_degustacao_em };
  const novo = limpar({ ...manter, ...dadosVinho, atualizado_em: agora() });
  commit([{ tipo: 'set', col: 'vinhos', id, dados: novo }]);
}

export function marcarProvado(id, dadosVinho, degustacao) {
  const atual = semMeta(vinho(id));
  const t = agora();
  const did = novoId();
  const novo = limpar({
    favorito: atual.favorito, tags: atual.tags || [], listas: atual.listas || [], criado_em: atual.criado_em,
    ...dadosVinho, status: 'provado', ultima_degustacao_em: degustacao.data, atualizado_em: t,
  });
  commit([
    { tipo: 'set', col: 'vinhos', id, dados: novo },
    { tipo: 'set', col: 'degustacoes', id: did, dados: limpar({ ...degustacao, vinho_id: id, criado_em: t, atualizado_em: t }) },
  ], { total_degustacoes: 1, ultima_degustacao_em: t });
}

export function favoritar(id) {
  const v = vinho(id);
  commit([{ tipo: 'update', col: 'vinhos', id, dados: { favorito: !v.favorito, atualizado_em: agora() } }]);
  return !v.favorito;
}

export function excluirVinho(id) {
  const degs = degustacoesDe(estado, id);
  const ops = [{ tipo: 'delete', col: 'vinhos', id }, ...degs.map((d) => ({ tipo: 'delete', col: 'degustacoes', id: d.id }))];
  commit(ops, { total_vinhos: -1, ...(degs.length ? { total_degustacoes: -degs.length } : {}) });
}

// Remove da Quero provar e devolve o que precisa para desfazer.
export function removerDaLista(id) {
  const copia = semMeta(vinho(id));
  commit([{ tipo: 'delete', col: 'vinhos', id }], { total_vinhos: -1 });
  return copia;
}
export function restaurarVinho(copia) {
  const { id, ...dados } = copia;
  commit([{ tipo: 'set', col: 'vinhos', id, dados }], { total_vinhos: 1 });
}

export function definirTags(id, tags) {
  commit([{ tipo: 'update', col: 'vinhos', id, dados: { tags, atualizado_em: agora() } }]);
}
export function definirListas(id, listas) {
  commit([{ tipo: 'update', col: 'vinhos', id, dados: { listas, atualizado_em: agora() } }]);
}

export function renomearTag(antiga, nova) {
  const ops = estado.vinhos.filter((v) => (v.tags || []).includes(antiga)).map((v) => ({
    tipo: 'update', col: 'vinhos', id: v.id,
    dados: { tags: [...new Set(v.tags.map((t) => (t === antiga ? nova : t)))], atualizado_em: agora() },
  }));
  if (ops.length) commit(ops);
}
export function excluirTag(tag) {
  const ops = estado.vinhos.filter((v) => (v.tags || []).includes(tag)).map((v) => ({
    tipo: 'update', col: 'vinhos', id: v.id, dados: { tags: v.tags.filter((t) => t !== tag), atualizado_em: agora() },
  }));
  if (ops.length) commit(ops);
}

// ---------- degustações ----------
export function criarDegustacao(vinhoId, dados) {
  const id = novoId();
  const t = agora();
  const deg = limpar({ ...dados, vinho_id: vinhoId, criado_em: t, atualizado_em: t });
  commit([
    { tipo: 'set', col: 'degustacoes', id, dados: deg },
    { tipo: 'update', col: 'vinhos', id: vinhoId, dados: { ultima_degustacao_em: ultimaData(vinhoId, null, { ...deg, id }), atualizado_em: t } },
  ], { total_degustacoes: 1, ultima_degustacao_em: t });
  return id;
}

export function editarDegustacao(id, dados) {
  const atual = semMeta(estado.degustacoes.find((d) => d.id === id));
  const novo = limpar({ ...dados, vinho_id: atual.vinho_id, criado_em: atual.criado_em, atualizado_em: agora() });
  commit([
    { tipo: 'set', col: 'degustacoes', id, dados: novo },
    { tipo: 'update', col: 'vinhos', id: atual.vinho_id, dados: { ultima_degustacao_em: ultimaData(atual.vinho_id, id, { ...novo, id }) } },
  ]);
}

// acao quando é a última: 'mover' (volta para Quero provar) | 'excluir' (apaga o vinho)
export function excluirDegustacao(id, acao) {
  const deg = estado.degustacoes.find((d) => d.id === id);
  const vid = deg.vinho_id;
  if (acao === 'excluir') { excluirVinho(vid); return; }
  const ops = [{ tipo: 'delete', col: 'degustacoes', id }];
  const ult = ultimaData(vid, id);
  const upd = { atualizado_em: agora(), ultima_degustacao_em: ult || null };
  if (acao === 'mover') upd.status = 'quero_provar';
  ops.push({ tipo: 'update', col: 'vinhos', id: vid, dados: upd });
  commit(ops, { total_degustacoes: -1 });
}

// ---------- vinícolas ----------
export function criarVinicola(dados) {
  const id = novoId();
  const t = agora();
  commit([{ tipo: 'set', col: 'vinicolas', id, dados: limpar({ ...dados, criado_em: t, atualizado_em: t }) }]);
  return id;
}
// Vinícola própria: grava tudo. Do catálogo: "visitei" e "observacoes" vão para vinicolas_info da pessoa.
export function atualizarVinicola(id, dados) {
  const vc = vinicolaPorId(estado, id);
  if (!vc) return;
  if (vc._origem === 'catalogo') {
    const info = {};
    if ('visitei' in dados) info.visitei = !!dados.visitei;
    if ('observacoes' in dados) info.observacoes = dados.observacoes || '';
    commit([{ tipo: 'set', col: 'vinicolas_info', id, dados: { ...info, atualizado_em: agora() }, merge: true }]);
    return;
  }
  const atual = semMeta(estado.vinicolas.find((v) => v.id === id));
  commit([{ tipo: 'set', col: 'vinicolas', id, dados: limpar({ ...atual, ...dados, id: undefined, atualizado_em: agora() }) }]);
}

// Catálogo (só o administrador): grava em catalogo_vinicolas. itens: [{ id?, nome, pais_iso, regiao }]
export async function gravarCatalogo(itens) {
  const t = agora();
  const lista = itens.map((i) => ({ id: i.id || novoId(), dados: limpar({ nome: i.nome, pais_iso: i.pais_iso, regiao: i.regiao, cidade: i.cidade, estado: i.estado, logo_url: i.logo_url, atualizado_em: t, ...(i.id ? {} : { criado_em: t }) }) }));
  await backend.gravarCatalogo(lista);
  return lista.length;
}

// ---------- listas ----------
export function criarLista(nome, descricao) {
  const id = novoId();
  const t = agora();
  commit([{ tipo: 'set', col: 'listas', id, dados: limpar({ nome, descricao, criado_em: t, atualizado_em: t }) }]);
  return id;
}
export function renomearLista(id, nome, descricao) {
  const atual = semMeta(estado.listas.find((l) => l.id === id));
  commit([{ tipo: 'set', col: 'listas', id, dados: limpar({ ...atual, id: undefined, nome, descricao, atualizado_em: agora() }) }]);
}
export function excluirLista(id) {
  const ops = [{ tipo: 'delete', col: 'listas', id }];
  for (const v of estado.vinhos.filter((x) => (x.listas || []).includes(id))) {
    ops.push({ tipo: 'update', col: 'vinhos', id: v.id, dados: { listas: v.listas.filter((l) => l !== id) } });
  }
  commit(ops);
}

export function backup() {
  const limparTudo = (l) => l.map(semMeta);
  return {
    exportado_em: new Date().toISOString(),
    vinhos: limparTudo(estado.vinhos), degustacoes: limparTudo(estado.degustacoes),
    vinicolas: limparTudo(estado.vinicolas), vinicolas_info: limparTudo(estado.vinicolas_info || []), listas: limparTudo(estado.listas), preferencias: estado.prefs || {},
  };
}
