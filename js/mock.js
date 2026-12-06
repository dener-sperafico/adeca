// Backend falso para o modo demonstração (?demo=1). Dados de exemplo fictícios, só neste navegador.
import { COLECOES } from './schema.js?v=5';
import { local } from './util.js?v=5';

const CHAVE = 'adeca:demo:dados';
const ouvintes = new Set();
let dados = null;
const usuario = { uid: 'demo', email: 'demo@adeca.app', nome: 'Dener', foto: null, admin: true };

const diasAtras = (n) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(20, 0, 0, 0); return d; };

function semente() {
  const vinicolas = [
    { id: 'vc1', nome: 'Bodega Alta Cumbre', pais_iso: 'ar', regiao: 'Vale de Uco', visitei: true, observacoes: 'Visita guiada muito boa, com degustação no fim.' },
    { id: 'vc2', nome: 'Quinta do Vale Novo', pais_iso: 'pt', regiao: 'Douro' },
    { id: 'vc3', nome: 'Casa Serrana', pais_iso: 'br', regiao: 'Vale dos Vinhedos' },
    { id: 'vc4', nome: 'Viña Costa Fría', pais_iso: 'cl', regiao: 'Vale de Casablanca' },
    { id: 'vc5', nome: 'Domaine des Collines', pais_iso: 'fr', regiao: 'Rhône' },
    { id: 'vc6', nome: 'Tenuta Il Poggio', pais_iso: 'it', regiao: 'Toscana' },
  ];
  const v = (id, o) => ({ id, favorito: false, tags: [], listas: [], uvas: [], criado_em: diasAtras(o._c ?? 30), atualizado_em: diasAtras(o._c ?? 30), ...o, _c: undefined });
  const vinhos = [
    v('v1', { status: 'provado', nome: 'Malbec Reserva', tipo: 'tinto', vinicola_id: 'vc1', vinicola_origem: 'propria', safra: 2021, teor_alcoolico: 14, uvas: ['Malbec'], pais_iso: 'ar', regiao: 'Vale de Uco', favorito: true, tags: ['churrasco'], listas: ['l1'], _c: 80 }),
    v('v2', { status: 'provado', nome: 'Douro Tinto Colheita', tipo: 'tinto', vinicola_id: 'vc2', vinicola_origem: 'propria', safra: 2019, teor_alcoolico: 13.5, uvas: ['Touriga Nacional', 'Touriga Franca', 'Tinta Roriz'], pais_iso: 'pt', regiao: 'Douro', _c: 60 }),
    v('v3', { status: 'provado', nome: 'Espumante Brut Nature', tipo: 'espumante', vinicola_id: 'vc3', vinicola_origem: 'propria', safra: 'NV', teor_alcoolico: 12, uvas: ['Chardonnay', 'Pinot Noir'], pais_iso: 'br', regiao: 'Vale dos Vinhedos', tags: ['celebração'], _c: 50 }),
    v('v4', { status: 'provado', nome: 'Sauvignon Blanc Costa', tipo: 'branco', vinicola_id: 'vc4', vinicola_origem: 'propria', safra: 2023, teor_alcoolico: 12.5, uvas: ['Sauvignon Blanc'], pais_iso: 'cl', regiao: 'Vale de Casablanca', _c: 40 }),
    v('v5', { status: 'provado', nome: 'Côtes du Rhône Rosé', tipo: 'rose', vinicola_id: 'vc5', vinicola_origem: 'propria', safra: 2022, uvas: ['Grenache', 'Cinsault'], pais_iso: 'fr', regiao: 'Rhône', _c: 35 }),
    v('v6', { status: 'provado', nome: 'Chianti Classico Riserva', tipo: 'tinto', vinicola_id: 'vc6', vinicola_origem: 'propria', safra: 2018, teor_alcoolico: 14, uvas: ['Sangiovese'], pais_iso: 'it', regiao: 'Toscana', favorito: true, listas: ['l1'], _c: 20 }),
    v('v7', { status: 'provado', nome: 'Alvarinho Vinhas Velhas', tipo: 'branco', safra: 2022, uvas: ['Alvarinho'], pais_iso: 'pt', regiao: 'Vinho Verde', _c: 12 }),
    v('v8', { status: 'quero_provar', nome: 'Gran Reserva Cabernet Franc', tipo: 'tinto', vinicola_id: 'vc1', vinicola_origem: 'propria', safra: 2020, uvas: ['Cabernet Franc'], pais_iso: 'ar', regiao: 'Vale de Uco', _c: 5 }),
    v('v9', { status: 'quero_provar', nome: 'Tannat Reserva', tipo: 'tinto', uvas: ['Tannat'], pais_iso: 'uy', regiao: 'Canelones', _c: 3 }),
  ];
  const d = (id, vinho_id, dias, nota, o = {}) => ({ id, vinho_id, data: diasAtras(dias), nota, aromas: [], criado_em: diasAtras(dias), atualizado_em: diasAtras(dias), ...o });
  const degustacoes = [
    d('d1', 'v1', 78, 4, { corpo: 'alto', acidez: 'medio', taninos: 'medio', docura: 'baixo', aromas: ['frutas_negras', 'especiarias'], local: 'Casa', ocasiao: 'Churrasco de domingo', preco_pago: 189, compraria_de_novo: 'sim', comentario: 'Fruta madura, final longo. Combinou muito bem com a costela.' }),
    d('d2', 'v1', 9, 4.5, { corpo: 'alto', acidez: 'medio', taninos: 'alto', aromas: ['frutas_negras', 'madeira'], local: 'Restaurante', ocasiao: 'Jantar com amigos', preco_pago: 210, compraria_de_novo: 'sim' }),
    d('d3', 'v2', 58, 4, { corpo: 'medio', acidez: 'alto', taninos: 'medio', aromas: ['frutas_vermelhas', 'floral'], preco_pago: 145, compraria_de_novo: 'talvez' }),
    d('d4', 'v3', 48, 3.5, { acidez: 'alto', docura: 'baixo', aromas: ['citricos', 'tostado'], ocasiao: 'Aniversário', preco_pago: 98 }),
    d('d5', 'v4', 38, 4, { corpo: 'baixo', acidez: 'alto', aromas: ['citricos', 'herbaceo', 'frutas_tropicais'], preco_pago: 79, compraria_de_novo: 'sim' }),
    d('d6', 'v5', 33, 3, { corpo: 'baixo', aromas: ['frutas_vermelhas'], preco_pago: 120, compraria_de_novo: 'nao' }),
    d('d7', 'v6', 18, 4.5, { corpo: 'medio', acidez: 'alto', taninos: 'alto', aromas: ['frutas_vermelhas', 'terroso'], local: 'Casa', preco_pago: 260, comentario: 'Elegante, pede comida.' }),
    d('d8', 'v7', 1, 4.5, { corpo: 'medio', acidez: 'alto', aromas: ['citricos', 'mineral'], preco_pago: 89, compraria_de_novo: 'sim' }),
    d('d9', 'v4', 0, 3.5, { acidez: 'alto', aromas: ['citricos'], local: 'Praia' }),
  ];
  const listas = [{ id: 'l1', nome: 'Para presentear', descricao: 'Vinhos que eu daria de presente', criado_em: diasAtras(25), atualizado_em: diasAtras(25) }];
  const catalogo = [
    { id: 'cat1', nome: 'Bodega Los Andes Altos', pais_iso: 'ar', regiao: 'Luján de Cuyo' },
    { id: 'cat2', nome: 'Herdade do Sobreiro', pais_iso: 'pt', regiao: 'Alentejo' },
    { id: 'cat3', nome: 'Cave Pampa Serrana', pais_iso: 'br', regiao: 'Campanha Gaúcha' },
    { id: 'cat4', nome: 'Viñedos del Sur', pais_iso: 'cl', regiao: 'Vale de Colchagua' },
  ].map((x) => ({ criado_em: diasAtras(100), atualizado_em: diasAtras(100), ...x }));
  return { vinhos, degustacoes, vinicolas: vinicolas.map((x) => ({ criado_em: diasAtras(90), atualizado_em: diasAtras(90), ...x })), vinicolas_info: [], listas, catalogo, prefs: {} };
}

const reviverDatas = (o) => {
  for (const k of ['data', 'criado_em', 'atualizado_em', 'ultima_degustacao_em']) if (o[k]) o[k] = new Date(o[k]);
  return o;
};

function carregar() {
  if (dados) return dados;
  const salvo = local.get(CHAVE);
  if (salvo) {
    dados = salvo;
    for (const c of [...COLECOES, 'catalogo']) dados[c] = (dados[c] || []).map(reviverDatas);
  } else {
    dados = semente();
    salvar();
  }
  return dados;
}

const salvar = () => local.set(CHAVE, dados);

function emitir() {
  for (const cb of ouvintes) {
    for (const c of [...COLECOES, 'catalogo']) cb(c, (dados[c] || []).map((x) => ({ ...x })));
    cb('prefs', dados.prefs || {});
  }
}

export const backend = {
  modo: 'demo',
  async iniciar(aoMudar) {
    carregar();
    const sessao = sessionStorage.getItem('adeca:demo:sessao');
    if (sessao === 'fora') { aoMudar({ estado: 'deslogado' }); return; }
    if (sessionStorage.getItem('adeca:confirmou-18') === '1') { localStorage.setItem('adeca:demo:maioridade', '1'); sessionStorage.removeItem('adeca:confirmou-18'); }
    aoMudar(localStorage.getItem('adeca:demo:maioridade') === '1' ? { estado: 'ok', usuario } : { estado: 'maioridade', usuario });
  },
  async confirmarMaioridade() { localStorage.setItem('adeca:demo:maioridade', '1'); location.reload(); },
  async entrar() { sessionStorage.removeItem('adeca:demo:sessao'); location.reload(); },
  async sair() { sessionStorage.setItem('adeca:demo:sessao', 'fora'); location.reload(); },
  usuario: () => usuario,
  ouvir(cb) {
    ouvintes.add(cb);
    setTimeout(() => { for (const c of [...COLECOES, 'catalogo']) cb(c, (dados[c] || []).map((x) => ({ ...x }))); cb('prefs', dados.prefs || {}); }, 0);
    return () => ouvintes.delete(cb);
  },
  async commit(ops) {
    for (const op of ops) {
      if (op.col === 'prefs') { dados.prefs = { ...(op.merge ? dados.prefs : {}), ...op.dados }; continue; }
      const lista = (dados[op.col] ??= []);
      const i = lista.findIndex((x) => x.id === op.id);
      if (op.tipo === 'set') {
        const novo = { ...(op.merge && i >= 0 ? lista[i] : {}), ...op.dados, id: op.id };
        if (i >= 0) lista[i] = novo; else lista.push(novo);
      } else if (op.tipo === 'update' && i >= 0) lista[i] = { ...lista[i], ...op.dados };
      else if (op.tipo === 'delete' && i >= 0) lista.splice(i, 1);
    }
    salvar();
    emitir();
  },
  async gravarCatalogo(itens) {
    dados.catalogo ??= [];
    for (const it of itens) {
      const i = dados.catalogo.findIndex((x) => x.id === it.id);
      if (i >= 0) dados.catalogo[i] = { ...dados.catalogo[i], ...it.dados }; else dados.catalogo.push({ ...it.dados, id: it.id });
    }
    salvar(); emitir();
  },
  // Só no demo: volta aos dados de exemplo.
  reiniciar() { local.del(CHAVE); dados = null; carregar(); emitir(); },
};
