// Utilitários: texto, datas, formatação, IDs, arquivos.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function novoId() {
  const a = new Uint8Array(10);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
}

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- datas ----------
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MES_CURTO = MESES;

export function paraData(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v.toDate === 'function') return v.toDate();
  if (typeof v === 'number') return new Date(v);
  if (typeof v === 'string') return new Date(v.length === 10 ? v + 'T12:00:00' : v);
  if (v.seconds != null) return new Date(v.seconds * 1000);
  return null;
}

export function mesmoDia(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function fmtData(v, { relativo = true } = {}) {
  const d = paraData(v);
  if (!d) return '';
  const hoje = new Date();
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1);
  if (relativo && mesmoDia(d, hoje)) return 'Hoje';
  if (relativo && mesmoDia(d, ontem)) return 'Ontem';
  const base = `${d.getDate()} ${MESES[d.getMonth()]}`;
  return d.getFullYear() === hoje.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

export function fmtDataCampo(v) {
  const d = paraData(v);
  if (!d) return '';
  const base = `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
  const hoje = new Date();
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1);
  if (mesmoDia(d, hoje)) return `Hoje, ${base}`;
  if (mesmoDia(d, ontem)) return `Ontem, ${base}`;
  return base;
}

export function isoDia(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export const anoAtual = () => new Date().getFullYear();

// ---------- números ----------
export const fmtNota = (n) => (n == null || isNaN(n) ? '–' : Number(n).toFixed(1).replace('.', ','));
const moeda0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const moeda2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
export const fmtPreco = (n) => (n == null ? '' : moeda0.format(n).replace(/ /g, ' '));
export const fmtPrecoCentavos = (n) => (n == null ? '' : moeda2.format(n).replace(/ /g, ' '));
export const fmtTeor = (n) => (n == null ? '' : `${String(n).replace('.', ',')}%`);
export const meioPonto = (n) => Math.round(n * 2) / 2;

// ---------- armazenamento local (sempre protegido) ----------
export const local = {
  get(k) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço ou bloqueado */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignora */ } },
};

export function vibrar() { try { navigator.vibrate?.(10); } catch { /* sem suporte */ } }

export function baixar(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const reduzMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Iniciais da vinícola: duas primeiras palavras significativas.
const IGNORAR = new Set(['de', 'da', 'do', 'das', 'dos', 'del', 'la', 'le', 'di', 'du', 'des', 'e', 'y']);
export function iniciais(nome) {
  const p = String(nome || '').trim().split(/\s+/).filter((w) => w && !IGNORAR.has(w.toLowerCase()));
  if (!p.length) return '';
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[1][0]).toUpperCase();
}

export const capitalizarPalavras = (s) => s.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
