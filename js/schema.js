// Formato dos dados: única fonte da verdade sobre coleções e campos.
// Caminhos no Firestore: usuarios/{uid}/{colecao}/{id}

export const COLECOES = ['vinhos', 'degustacoes', 'vinicolas', 'vinicolas_info', 'listas'];

export const LIMITES = {
  nome: 80, regiao: 60, uvas: 6, local: 60, ocasiao: 60, companhia: 80, harmonizacao: 120,
  comentario: 1000, vinicola_nome: 60, lista_nome: 40, lista_descricao: 120, tag: 24, observacoes: 1000,
};

// Itens que dependem de decisão: ficam isolados aqui.
export const CATALOGO_VINICOLAS_ATIVO = true;  // catalogo_vinicolas: base mantida pelo Dener, só leitura para os demais
export const FOTOS_ATIVAS = false;             // [PENDENTE] onde guardar fotos e logos

export const CAMPOS_VINHO = ['status', 'nome', 'tipo', 'vinicola_id', 'vinicola_origem', 'safra', 'teor_alcoolico', 'uvas', 'pais_iso', 'regiao', 'foto_url', 'favorito', 'tags', 'listas', 'ultima_degustacao_em'];
export const CAMPOS_DEGUSTACAO = ['vinho_id', 'data', 'nota', 'corpo', 'acidez', 'taninos', 'docura', 'aromas', 'local', 'ocasiao', 'companhia', 'harmonizacao', 'preco_pago', 'compraria_de_novo', 'comentario'];
export const CAMPOS_VINICOLA = ['nome', 'pais_iso', 'regiao', 'logo_url', 'visitei', 'observacoes'];
export const CAMPOS_LISTA = ['nome', 'descricao'];

// Remove campos vazios: no Firestore, ausente = sem valor.
export function limpar(obj) {
  const o = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v) && !v.length && !['uvas', 'tags', 'listas', 'aromas'].includes(k)) continue;
    o[k] = v;
  }
  return o;
}
