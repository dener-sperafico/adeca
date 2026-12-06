// Ícones em linha: grade 24, traço 2, pontas arredondadas.
export const ICONES = {
  inicio: '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M10 20.5v-6h4v6"/>',
  adega: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9.5" r="1.6"/><circle cx="12" cy="9.5" r="1.6"/><circle cx="16" cy="9.5" r="1.6"/><circle cx="8" cy="14.5" r="1.6"/><circle cx="12" cy="14.5" r="1.6"/><circle cx="16" cy="14.5" r="1.6"/>',
  taca: '<path d="M7 3h10l-.8 6a4.2 4.2 0 0 1-8.4 0z"/><path d="M12 13.2V20M8 21h8"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  adicionar: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  mais_simples: '<path d="M12 5v14M5 12h14"/>',
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  favorito: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
  regiao: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.2"/>',
  safra: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  foto: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.3"/>',
  uva: '<circle cx="9" cy="10" r="2.5"/><circle cx="15" cy="10" r="2.5"/><circle cx="12" cy="14.5" r="2.5"/><circle cx="12" cy="19.5" r="2"/><path d="M12 7.5V3c1.5 0 3.5.5 4.5 2"/>',
  degustacao: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3.5"/>',
  vinicola: '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M10 21v-5h4v5"/>',
  harmonizacao: '<path d="M7 3v18M5 3v4.5a2 2 0 0 0 4 0V3M17 21V3c-2 0-3.5 3-3.5 7.5H17"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  mais: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  'seta-direita': '<path d="M9 6l6 6-6 6"/>',
  'seta-baixo': '<path d="M6 9l6 6 6-6"/>',
  'seta-cima': '<path d="M6 15l6-6 6 6"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  exportar: '<path d="M12 15V3M8 7l4-4 4 4M5 13v6.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V13"/>',
  sincronizar: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  lixeira: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
};

export function icone(nome, tamanho = 24, extra = '') {
  const preenchido = nome === 'favorito-cheio';
  const n = preenchido ? 'favorito' : nome;
  const fill = preenchido ? 'currentColor' : 'none';
  return `<svg viewBox="0 0 24 24" width="${tamanho}" height="${tamanho}" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${ICONES[n] || ''}</svg>`;
}

// Símbolo da marca: "a" que também é taça. Só no cabeçalho do Início e no login.
export function simbolo(tamanho = 30, cor = 'var(--vinho)') {
  const id = 's' + Math.random().toString(36).slice(2, 8);
  return `<svg width="${tamanho}" height="${tamanho}" viewBox="-5.5 4 100 100" aria-hidden="true"><defs><clipPath id="${id}"><rect x="0" y="58" width="100" height="42"/></clipPath></defs><circle cx="42" cy="56" r="21" fill="${cor}" clip-path="url(#${id})"/><circle cx="42" cy="56" r="25" fill="none" stroke="${cor}" stroke-width="8"/><line x1="72" y1="24" x2="72" y2="84" stroke="${cor}" stroke-width="8" stroke-linecap="round"/></svg>`;
}

const ESTRELA = 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z';
let contClip = 0;

// Uma estrela: cheia, vazia ou meia (0, .5, 1)
export function estrela(fracao, tamanho = 14) {
  if (fracao >= 1) return `<svg viewBox="0 0 24 24" width="${tamanho}" height="${tamanho}" aria-hidden="true"><path d="${ESTRELA}" fill="var(--vinho)"/></svg>`;
  if (fracao <= 0) return `<svg viewBox="0 0 24 24" width="${tamanho}" height="${tamanho}" aria-hidden="true"><path d="${ESTRELA}" fill="var(--borda)"/></svg>`;
  const id = 'e' + (++contClip);
  return `<svg viewBox="0 0 24 24" width="${tamanho}" height="${tamanho}" aria-hidden="true"><defs><clipPath id="${id}"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="${ESTRELA}" fill="var(--borda)"/><path d="${ESTRELA}" fill="var(--vinho)" clip-path="url(#${id})"/></svg>`;
}
