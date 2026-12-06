// Página da vinícola.
import { icone } from '../icones.js?v=4';
import { PAIS_POR_ISO } from '../catalogo.js?v=4';
import { avatar, bandeira, itemVinho } from '../componentes.js?v=4';
import { vinhosDaVinicola, mediaDe, degustacoesDe, ordenar, vinicolaPorId } from '../model.js?v=4';
import { esc, fmtNota } from '../util.js?v=4';
import { abrirFolha, toast } from '../ui.js?v=4';
import { voltar } from '../app.js?v=4';
import * as store from '../store.js?v=4';
import { getEstado } from '../store.js?v=4';
import { abrirSeletorPais, ligarAutocompletar, regioesSugeridas } from './seletores.js?v=4';
import { LIMITES, FOTOS_ATIVAS } from '../schema.js?v=4';

let ctx = null;

export function montar(c, estado) { ctx = c; desenhar(estado); }
export function atualizar(estado) { if (ctx) desenhar(estado); }

function desenhar(estado) {
  const vc = vinicolaPorId(estado, ctx.params.id);
  if (!vc) {
    if (!estado.carregado) return;
    ctx.raiz.innerHTML = `<header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
      <div class="conteudo"><div class="vazio-estado"><span class="circ">${icone('vinicola', 48)}</span><p class="tit">Vinícola não encontrada</p><a class="btn btn-primario" href="#/vinicolas">Ver vinícolas</a></div></div>`;
    ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('vinicolas');
    return;
  }
  document.title = `${vc.nome} · Adeca`;
  const vs = vinhosDaVinicola(estado, vc.id);
  const prov = ordenar(estado, vs.filter((v) => v.status === 'provado'), 'nota');
  const desejo = vs.filter((v) => v.status === 'quero_provar');
  const nDeg = prov.reduce((a, v) => a + degustacoesDe(estado, v.id).length, 0);
  const medias = prov.map((v) => mediaDe(estado, v.id)).filter((m) => m != null);
  const media = medias.length ? medias.reduce((a, b) => a + b, 0) / medias.length : null;
  const origem = [vc.regiao, PAIS_POR_ISO[vc.pais_iso]?.nome].filter(Boolean).join(', ');
  const y = window.scrollY;

  ctx.raiz.innerHTML = `
    <header class="cab">
      <button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button>
      <span class="cab-titulo"></span>
      <button type="button" class="ib" data-editar aria-label="${vc._origem === 'catalogo' && !ctx.usuario?.admin ? 'Editar observações' : 'Editar vinícola'}">${icone('editar', 22)}</button>
    </header>
    <div class="conteudo g24" style="padding-top:8px">
      <div class="vinicola-topo">
        <span class="av-grande">${avatar(vc.nome, 104, vc.logo_url)}${FOTOS_ATIVAS ? `<button type="button" class="cam" aria-label="Logo">${icone('foto', 18)}</button>` : ''}</span>
        ${FOTOS_ATIVAS && !vc.logo_url ? `<span class="cap">Logo opcional. Sem logo, ficam as iniciais.</span>` : ''}
        <h1 class="h1">${esc(vc.nome)}</h1>
        ${origem ? `<div class="linha-origem">${bandeira(vc.pais_iso)}<span>${esc(origem)}</span></div>` : ''}
        ${vc.cidade && vc.cidade !== vc.regiao ? `<div class="cap">${esc([vc.cidade, vc.estado].filter(Boolean).join(', '))}</div>` : ''}
      </div>
      <div class="contadores">
        <div class="mini-cont"><span class="n num">${prov.length}</span><span class="cap">Vinhos</span></div>
        <div class="mini-cont"><span class="n num">${nDeg}</span><span class="cap">Degustações</span></div>
        <div class="mini-cont"><span class="n num">${media != null ? fmtNota(media) : '—'}</span><span class="cap">Nota média</span></div>
      </div>
      <button type="button" class="interruptor-linha" role="switch" aria-checked="${!!vc.visitei}" data-visitei><span>Já visitei</span><span class="interruptor" aria-hidden="true"></span></button>
      <section style="display:flex;flex-direction:column;gap:8px" aria-labelledby="obs">
        <h2 class="h2" id="obs">Observações</h2>
        ${vc.observacoes ? `<p style="font-size:.9375rem;line-height:1.5;white-space:pre-line">${esc(vc.observacoes)}</p>` : `<button type="button" class="link" data-obs style="align-self:flex-start">Adicionar observação</button>`}
      </section>
      <section aria-labelledby="vv">
        <h2 class="h2" id="vv" style="margin-bottom:4px">Vinhos desta vinícola</h2>
        ${vs.length ? `<div class="lista">${prov.map((v) => itemVinho(estado, v)).join('')}${desejo.map((v) => itemVinho(estado, v, { variante: 'provei' })).join('')}</div>` : `<p class="cap">Nenhum vinho desta vinícola ainda.</p>`}
      </section>
    </div>`;
  if (y) window.scrollTo(0, y);

  const r = ctx.raiz;
  r.querySelector('[data-voltar]').onclick = () => voltar('vinicolas');
  const soObs = vc._origem === 'catalogo' && !ctx.usuario?.admin;
  r.querySelector('[data-editar]').onclick = () => (soObs ? editarObs(vc) : editar(vc));
  r.querySelector('[data-obs]')?.addEventListener('click', () => (vc._origem === 'catalogo' ? editarObs(vc) : editar(vc, true)));
  r.querySelector('[data-visitei]').onclick = (e) => {
    const b = e.currentTarget;
    const novo = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', novo);
    store.atualizarVinicola(vc.id, { visitei: novo });
  };
  r.querySelectorAll('[data-provei]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); location.hash = `#/vinho/${b.dataset.provei}/provei`; }));
}

function editar(vc, focarObs = false) {
  const d = { nome: vc.nome, pais_iso: vc.pais_iso || '', regiao: vc.regiao || '', observacoes: vc.observacoes || '' };
  const folha = abrirFolha({
    titulo: 'Editar vinícola',
    render(corpo) {
      corpo.innerHTML = `
        <div class="campo" data-c="nome"><label class="rotulo" for="en">Nome *</label><input class="fld" id="en" ${focarObs ? '' : 'data-foco'} maxlength="${LIMITES.vinicola_nome}" value="${esc(d.nome)}" autocapitalize="words"><span class="msg-erro" hidden>Preencha o nome</span></div>
        <div class="campo"><span class="rotulo">País</span><button type="button" class="fld sel" data-pais></button></div>
        <div class="campo"><label class="rotulo" for="er">Cidade ou região</label><label class="fld"><span class="ico">${icone('regiao', 20)}</span><input id="er" maxlength="${LIMITES.regiao}" value="${esc(d.regiao)}" autocapitalize="words"></label><div data-sug></div></div>
        <div class="campo"><label class="rotulo" for="eo">Observações</label><textarea class="fld" id="eo" rows="4" maxlength="${LIMITES.observacoes}" ${focarObs ? 'data-foco' : ''}>${esc(d.observacoes)}</textarea></div>
        <button type="button" class="btn btn-primario largo" data-salvar>Salvar alterações</button>`;
      const pais = corpo.querySelector('[data-pais]');
      const desenharPais = () => { pais.innerHTML = `<span class="valor">${d.pais_iso ? bandeira(d.pais_iso) + esc(PAIS_POR_ISO[d.pais_iso]?.nome || '') : '<span class="vazio">Escolher país</span>'}</span>${icone('seta-baixo', 20)}`; };
      desenharPais();
      pais.onclick = () => abrirSeletorPais({ atual: d.pais_iso, aoEscolher: (iso) => { d.pais_iso = iso; desenharPais(); } });
      const reg = corpo.querySelector('#er');
      ligarAutocompletar(reg, corpo.querySelector('[data-sug]'), () => regioesSugeridas(d.pais_iso), () => {});
      if (focarObs) requestAnimationFrame(() => corpo.querySelector('#eo').focus());
      corpo.querySelector('[data-salvar]').onclick = () => {
        const nome = corpo.querySelector('#en').value.trim();
        if (!nome) { corpo.querySelector('[data-c]').classList.add('erro'); corpo.querySelector('.msg-erro').hidden = false; return; }
        const obs = corpo.querySelector('#eo').value.trim() || null;
        if (vc._origem === 'catalogo') {
          store.gravarCatalogo([{ id: vc.id, nome, pais_iso: d.pais_iso || null, regiao: reg.value.trim() || null, logo_url: vc.logo_url }]).catch(() => toast('Algo deu errado. Tente de novo.'));
          store.atualizarVinicola(vc.id, { observacoes: obs });
        } else store.atualizarVinicola(vc.id, { nome, pais_iso: d.pais_iso || null, regiao: reg.value.trim() || null, observacoes: obs });
        folha.fechar();
        toast('Alterações salvas');
      };
    },
  });
  void getEstado;
}

// Vinícola do catálogo: a pessoa só edita as próprias observações.
function editarObs(vc) {
  const folha = abrirFolha({
    titulo: 'Observações',
    render(corpo) {
      corpo.innerHTML = `<p class="cap">Nome, país e cidade ou região vêm do catálogo do Adeca. As observações são só suas.</p>
        <textarea class="fld" id="eo" rows="5" data-foco maxlength="${LIMITES.observacoes}" aria-label="Observações">${esc(vc.observacoes || '')}</textarea>
        <button type="button" class="btn btn-primario largo" data-salvar>Salvar</button>`;
      requestAnimationFrame(() => corpo.querySelector('#eo').focus());
      corpo.querySelector('[data-salvar]').onclick = () => {
        store.atualizarVinicola(vc.id, { observacoes: corpo.querySelector('#eo').value.trim() });
        folha.fechar();
        toast('Alterações salvas');
      };
    },
  });
}

export function desmontar() { ctx = null; }
