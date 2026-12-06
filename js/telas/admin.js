// Catálogo de vinícolas (só o administrador): importar uma lista colada como texto.
import { icone } from '../icones.js?v=5';
import { PAISES, PAIS_POR_ISO, REGIOES } from '../catalogo.js?v=5';
import { bandeira } from '../componentes.js?v=5';
import { esc, norm, plural } from '../util.js?v=5';
import { toast } from '../ui.js?v=5';
import { voltar } from '../app.js?v=5';
import { getEstado, gravarCatalogo } from '../store.js?v=5';

// Nomes aceitos para cada país (português, inglês e abreviações comuns).
const ALIAS = {
  ar: ['argentina'], br: ['brasil', 'brazil'], cl: ['chile'], uy: ['uruguai', 'uruguay'],
  us: ['estados unidos', 'eua', 'usa', 'united states', 'estados unidos da america'], ca: ['canada'], mx: ['mexico'],
  pt: ['portugal'], es: ['espanha', 'spain', 'espana'], fr: ['franca', 'france'], it: ['italia', 'italy'],
  de: ['alemanha', 'germany', 'deutschland'], at: ['austria'], gr: ['grecia', 'greece'], hu: ['hungria', 'hungary'],
  ge: ['georgia'], lb: ['libano', 'lebanon'], il: ['israel'], za: ['africa do sul', 'south africa'],
  au: ['australia'], nz: ['nova zelandia', 'new zealand'], cn: ['china'], jp: ['japao', 'japan'],
  pe: ['peru'], bo: ['bolivia'],
};
const ISO_POR_NOME = new Map();
for (const p of PAISES) ISO_POR_NOME.set(norm(p.nome), p.iso);
for (const [iso, nomes] of Object.entries(ALIAS)) for (const n of nomes) ISO_POR_NOME.set(norm(n), iso);
for (const p of PAISES) ISO_POR_NOME.set(p.iso, p.iso);

// Usa a grafia do catálogo quando a região bate (sem acento; "Valle de/del" também vale como "Vale de/do").
function regiaoDoCatalogo(iso, texto) {
  const original = (texto || '').trim();
  if (!original || /^v[aá]rios( vales)?$/i.test(original)) return '';
  const variantes = new Set([norm(original)]);
  const v = norm(original).replace(/^valle del /, 'vale do ').replace(/^valle de /, 'vale de ');
  variantes.add(v); variantes.add(v.replace(/^vale de /, 'vale do ')); variantes.add(v.replace(/^vale do /, 'vale de '));
  const achada = (REGIOES[iso] || []).find((r) => variantes.has(norm(r)));
  return achada || original;
}

// CSV com cabeçalho (nome, pais, pais_iso, regiao, cidade, estado_provincia). Respeita aspas.
function lerCSV(texto) {
  const linhas = [];
  let campo = '', linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo); linhas.push(linha); linha = []; campo = '';
    } else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas.filter((l) => l.some((x) => x.trim()));
}

function ehCSV(texto) {
  const primeira = texto.split(/\r?\n/, 1)[0] || '';
  return /^\s*nome\s*,/i.test(primeira);
}

// Cada linha: nome; país; cidade ou região  (aceita também tabulação ou |)
export function interpretar(texto, catalogoAtual) {
  const existentes = new Set(catalogoAtual.map((c) => `${norm(c.nome)}|${c.pais_iso || ''}`));
  const vistos = new Set();
  const novos = [], repetidos = [], erros = [];
  const registrar = (item, linha, l) => {
    const chave = `${norm(item.nome)}|${item.pais_iso || ''}`;
    if (existentes.has(chave)) repetidos.push({ ...item, linha, motivo: 'Já está no catálogo' });
    else if (vistos.has(chave)) repetidos.push({ ...item, linha, motivo: 'Repetida na lista' });
    else { vistos.add(chave); novos.push({ ...item, linha }); }
    void l;
  };

  if (ehCSV(texto)) {
    const [cab, ...dados] = lerCSV(texto);
    const col = Object.fromEntries(cab.map((h, i) => [norm(h), i]));
    const pega = (l, k) => (col[k] != null ? (l[col[k]] || '').trim() : '');
    dados.forEach((l, i) => {
      const nome = pega(l, 'nome').replace(/\s+/g, ' ');
      const pais = pega(l, 'pais');
      const isoCol = pega(l, 'pais_iso').toLowerCase();
      const iso = PAIS_POR_ISO[isoCol] ? isoCol : (pais ? ISO_POR_NOME.get(norm(pais)) : '');
      const texto = l.join(', ');
      if (!nome) { erros.push({ linha: i + 2, texto, motivo: 'Sem nome' }); return; }
      if ((pais || isoCol) && !iso) { erros.push({ linha: i + 2, texto, motivo: `País "${pais || isoCol}" fora do catálogo` }); return; }
      registrar({
        nome, pais_iso: iso || '',
        regiao: iso ? regiaoDoCatalogo(iso, pega(l, 'regiao')) : pega(l, 'regiao'),
        cidade: pega(l, 'cidade'), estado: pega(l, 'estado_provincia') || pega(l, 'estado'),
      }, i + 2);
    });
    return { novos, repetidos, erros };
  }

  texto.split(/\r?\n/).forEach((linha, i) => {
    const l = linha.trim();
    if (!l) return;
    const partes = l.split(/\s*[;\t|]\s*/).map((x) => x.trim());
    const [nome, pais = '', regiao = ''] = partes;
    if (!nome) { erros.push({ linha: i + 1, texto: l, motivo: 'Sem nome' }); return; }
    const iso = pais ? ISO_POR_NOME.get(norm(pais)) : '';
    if (pais && !iso) { erros.push({ linha: i + 1, texto: l, motivo: `País "${pais}" fora do catálogo` }); return; }
    if (partes.length > 3) { erros.push({ linha: i + 1, texto: l, motivo: 'Mais de três partes na linha' }); return; }
    const chave = `${norm(nome)}|${iso || ''}`;
    const item = { nome: nome.replace(/\s+/g, ' '), pais_iso: iso || '', regiao: iso ? regiaoDoCatalogo(iso, regiao) : regiao.trim(), linha: i + 1 };
    if (existentes.has(chave)) repetidos.push({ ...item, motivo: 'Já está no catálogo' });
    else if (vistos.has(chave)) repetidos.push({ ...item, motivo: 'Repetida na lista' });
    else { vistos.add(chave); novos.push(item); }
  });
  return { novos, repetidos, erros };
}

let ctx = null;

export function montar(c) {
  ctx = c;
  document.title = 'Catálogo de vinícolas · Adeca';
  if (!c.usuario?.admin) {
    ctx.raiz.innerHTML = `<header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
      <div class="conteudo"><div class="vazio-estado"><span class="circ">${icone('vinicola', 48)}</span><p class="tit">Área restrita</p><p class="txt">Só quem mantém o catálogo pode abrir esta tela.</p></div></div>`;
    ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('perfil');
    return;
  }
  ctx.raiz.innerHTML = `
    <header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
    <div class="conteudo" style="padding-top:8px">
      <div><h1 class="h1">Catálogo de vinícolas</h1><p class="sub" data-sub></p></div>
      <div class="campo">
        <label class="rotulo" for="lista">Colar lista</label>
        <textarea class="fld" id="lista" rows="8" placeholder="Bodega Alta; Argentina; Mendoza&#10;Quinta do Vale; Portugal; Douro" style="font-size:.9375rem"></textarea>
        <span class="ajuda">Uma vinícola por linha: nome; país; cidade ou região (opcional). Também aceita CSV com cabeçalho: nome, pais, pais_iso, regiao, cidade, estado_provincia.</span>
      </div>
      <button type="button" class="btn btn-secundario largo" data-conferir>Conferir lista</button>
      <div data-previa></div>
    </div>`;
  ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('perfil');
  ctx.raiz.querySelector('[data-conferir]').onclick = conferir;
  atualizar(getEstado());
}

export function atualizar(estado) {
  if (!ctx?.usuario?.admin) return;
  const sub = ctx.raiz.querySelector('[data-sub]');
  if (sub) sub.textContent = `${plural((estado.catalogo || []).length, 'vinícola', 'vinícolas')} no catálogo`;
}

function conferir() {
  const texto = ctx.raiz.querySelector('#lista').value;
  const r = interpretar(texto, getEstado().catalogo || []);
  const box = ctx.raiz.querySelector('[data-previa]');
  const linha = (i, extra = '') => `<div class="op" style="min-height:52px"><span class="txt"><span class="t1">${esc(i.nome || i.texto)}</span><span class="t2">${i.pais_iso ? bandeira(i.pais_iso) : ''}${esc([i.regiao, i.cidade && i.cidade !== i.regiao ? i.cidade : '', PAIS_POR_ISO[i.pais_iso]?.nome].filter(Boolean).join(', ') || extra)}</span></span>${i.motivo ? `<span class="cap" style="text-align:right;max-width:40%">${esc(i.motivo)}</span>` : ''}</div>`;
  box.innerHTML = `
    ${r.erros.length ? `<section style="display:flex;flex-direction:column;gap:4px"><h2 class="h2" style="color:var(--erro)">${plural(r.erros.length, 'linha com problema', 'linhas com problema')}</h2><p class="cap">Corrija no texto acima e confira de novo. Essas linhas não serão importadas.</p><div class="op-lista">${r.erros.map((e) => linha({ texto: `Linha ${e.linha}: ${e.texto}`, motivo: e.motivo })).join('')}</div></section>` : ''}
    ${r.repetidos.length ? `<section style="display:flex;flex-direction:column;gap:4px;margin-top:12px"><h2 class="h2">${plural(r.repetidos.length, 'já existente', 'já existentes')}</h2><div class="op-lista">${r.repetidos.map((i) => linha(i)).join('')}</div></section>` : ''}
    <section style="display:flex;flex-direction:column;gap:4px;margin-top:12px"><h2 class="h2">${plural(r.novos.length, 'vinícola nova', 'vinícolas novas')}</h2>
      <div class="op-lista">${r.novos.map((i) => linha(i, 'Sem país')).join('')}</div></section>
    ${r.novos.length ? `<button type="button" class="btn btn-primario largo" data-importar style="margin-top:12px">Importar ${plural(r.novos.length, 'vinícola', 'vinícolas')}</button>` : ''}`;
  box.querySelector('[data-importar]')?.addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    b.innerHTML = '<span class="spin"></span>Importando…';
    try {
      const n = await gravarCatalogo(r.novos.map(({ nome, pais_iso, regiao, cidade, estado }) => ({ nome, pais_iso, regiao, cidade, estado })));
      toast(`${plural(n, 'vinícola importada', 'vinícolas importadas')}`);
      ctx.raiz.querySelector('#lista').value = '';
      box.innerHTML = '';
    } catch (err) {
      console.error(err);
      b.disabled = false;
      b.textContent = `Importar ${plural(r.novos.length, 'vinícola', 'vinícolas')}`;
      toast(err?.code === 'permission-denied' ? 'Sem permissão para gravar no catálogo.' : 'Algo deu errado. Tente de novo.');
    }
  });
}

export function desmontar() { ctx = null; }
