// Formulário único: Novo vinho (Já provei / Quero provar), Provei, Nova degustação, Editar vinho, Editar degustação.
import { icone, estrela } from '../icones.js?v=5';
import { TIPOS, PAIS_POR_ISO, AROMAS, SENSORIAL, NIVEIS } from '../catalogo.js?v=5';
import { abas, ligarAbas, dot, bandeira, avatar, garrafa, chip } from '../componentes.js?v=5';
import { abrirSeletorVinicola, abrirSeletorPais, abrirSeletorUva, ligarAutocompletar, regioesSugeridas } from './seletores.js?v=5';
import { confirmar, toast } from '../ui.js?v=5';
import { esc, fmtNota, fmtDataCampo, fmtPrecoCentavos, isoDia, paraData, anoAtual, debounce, local, vibrar, capitalizarPalavras, plural } from '../util.js?v=5';
import { LIMITES, FOTOS_ATIVAS } from '../schema.js?v=5';
import { getEstado } from '../store.js?v=5';
import * as store from '../store.js?v=5';
import { parecidos, vinicolaDe, degustacoesDe, vinicolaPorId } from '../model.js?v=5';
import { navegar, voltar } from '../app.js?v=5';
import { destacarNovo } from './quero-provar.js?v=5';

const CHAVE_RASCUNHO = 'adeca:rascunho:novo';

let ctx = null;
let F = null;        // estado do formulário
let sujo = false;
let saindo = false;

const vinhoVazio = () => ({ nome: '', tipo: '', vinicola_id: '', safra: '', teor_alcoolico: '', uvas: [], pais_iso: '', regiao: '' });
const avalVazia = () => ({ nota: null, data: isoDia(new Date()), corpo: '', acidez: '', taninos: '', docura: '', aromas: [], local: '', ocasiao: '', companhia: '', harmonizacao: '', preco_pago: null, compraria_de_novo: '', comentario: '' });

function vinhoParaForm(v) {
  return { nome: v.nome || '', tipo: v.tipo || '', vinicola_id: v.vinicola_id || '', safra: v.safra != null ? String(v.safra) : '', teor_alcoolico: v.teor_alcoolico != null ? String(v.teor_alcoolico).replace('.', ',') : '', uvas: [...(v.uvas || [])], pais_iso: v.pais_iso || '', regiao: v.regiao || '' };
}
function degParaForm(d) {
  const a = avalVazia();
  for (const k of Object.keys(a)) if (d[k] != null) a[k] = Array.isArray(d[k]) ? [...d[k]] : d[k];
  a.data = isoDia(paraData(d.data) || new Date());
  return a;
}

// ---------- montar ----------
export function montar(c, estado) {
  ctx = c;
  sujo = false; saindo = false;
  const m = c.modo;
  F = { modoForm: m, situacao: 'provado', vinho: vinhoVazio(), aval: avalVazia(), alvoId: c.params.id || null, erros: {}, abertos: {} };

  if (m === 'novo') {
    F.situacao = c.query.get('modo') === 'desejo' ? 'desejo' : 'provado';
    const r = local.get(CHAVE_RASCUNHO);
    if (r && Date.now() - r.t < 24 * 3600e3) {
      Object.assign(F.vinho, r.vinho); Object.assign(F.aval, r.aval); F.situacao = r.situacao || F.situacao;
      sujo = true;
      setTimeout(() => toast('Rascunho recuperado', { acao: 'Descartar', aoAcao: () => { local.del(CHAVE_RASCUNHO); sujo = false; montar(c, getEstado()); } }), 300);
    }
  } else if (m === 'provei' || m === 'editar-vinho' || m === 'degustar') {
    const v = estado.vinhos.find((x) => x.id === F.alvoId);
    if (!v) return naoEncontrado();
    F.vinho = vinhoParaForm(v);
  } else if (m === 'editar-degustacao') {
    const d = estado.degustacoes.find((x) => x.id === F.alvoId);
    if (!d) return naoEncontrado();
    F.aval = degParaForm(d);
    F.vinhoId = d.vinho_id;
    // blocos com dados começam abertos
    F.abertos = { contexto: !!(d.local || d.ocasiao || d.companhia || d.harmonizacao), compra: !!(d.preco_pago != null || d.compraria_de_novo), comentario: !!d.comentario };
  }

  const titulos = { novo: 'Novo vinho', provei: 'Provei', degustar: 'Nova degustação', 'editar-vinho': 'Editar vinho', 'editar-degustacao': 'Editar degustação' };
  document.title = `${titulos[m]} · Adeca`;
  const comVinho = m === 'novo' || m === 'provei' || m === 'editar-vinho';
  const comAval = m !== 'editar-vinho';
  const comModo = m === 'novo';

  ctx.raiz.innerHTML = `
    <header class="cab">
      <button type="button" class="ib" data-fechar aria-label="Fechar">${icone('fechar', 22)}</button>
      <span class="cab-titulo">${titulos[m]}</span>
      <span class="cab-vazio"></span>
    </header>
    <form class="conteudo g24" novalidate style="padding-top:8px" autocomplete="off">
      ${comModo ? `<div style="display:flex;flex-direction:column;gap:10px">
        ${abas('Situação do vinho', [{ valor: 'provado', rotulo: 'Já provei', ic: 'check' }, { valor: 'desejo', rotulo: 'Quero provar', ic: 'taca' }], F.situacao, { alto: true })}
        <p class="cap" data-legenda-modo></p></div>` : ''}
      ${!comVinho ? resumoVinho(estado) : ''}
      ${comVinho ? `<section class="secao-vinho" style="display:flex;flex-direction:column;gap:18px" aria-labelledby="sv"><h2 class="h2" id="sv">O vinho</h2>${camposVinho()}</section>` : ''}
      ${comAval ? `<section data-aval style="display:flex;flex-direction:column;gap:18px" aria-labelledby="sa"><div class="colapso" data-aval-colapso><div><div style="display:flex;flex-direction:column;gap:18px;padding:2px;margin:-2px"><h2 class="h2" id="sa">Avaliação</h2>${camposAval()}</div></div></div></section>` : ''}
      ${m === 'editar-degustacao' ? `<button type="button" class="link link-perigo" data-excluir-deg style="align-self:flex-start">Excluir degustação</button>` : ''}
    </form>
    <div class="rodape"><button type="button" class="btn btn-primario largo" data-salvar></button></div>`;

  ligar(estado);
  aplicarSituacao(false);
}

function naoEncontrado() {
  document.title = 'Não encontrado · Adeca';
  ctx.raiz.innerHTML = `<header class="cab"><button type="button" class="ib" data-fechar aria-label="Fechar">${icone('fechar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
    <div class="conteudo"><div class="vazio-estado"><span class="circ">${icone('adega', 48)}</span><p class="tit">Não encontrado</p><p class="txt">Este registro não existe mais.</p><a class="btn btn-primario" href="#/adega">Voltar para a adega</a></div></div>`;
  ctx.raiz.querySelector('[data-fechar]').onclick = () => voltar('adega');
}

function resumoVinho(estado) {
  const vid = F.modoForm === 'editar-degustacao' ? F.vinhoId : F.alvoId;
  const v = estado.vinhos.find((x) => x.id === vid);
  if (!v) return '';
  const vin = vinicolaDe(estado, v);
  const linha = [vin?.nome, v.safra].filter(Boolean).join(' · ');
  return `<div style="display:flex;gap:14px;align-items:center;background:var(--nevoa);border-radius:var(--r-card);padding:12px 16px">
    <span class="btl" style="background:var(--branco)">${garrafa(v.tipo)}</span>
    <span style="min-width:0"><span style="display:block;font-weight:800;font-size:1rem">${esc(v.nome)}</span>${linha ? `<span class="apoio">${esc(String(linha))}</span>` : ''}</span>
  </div>`;
}

// ---------- seção O vinho ----------
function camposVinho() {
  const v = F.vinho;
  return `
    ${FOTOS_ATIVAS ? `<div class="campo"><span class="rotulo">Foto</span><label class="foto-quadro">${icone('foto', 22)}Foto<input type="file" accept="image/*" hidden data-foto></label></div>` : ''}
    <div class="campo" data-c="nome">
      <label class="rotulo" for="f-nome">Nome *</label>
      <input class="fld" id="f-nome" maxlength="${LIMITES.nome}" value="${esc(v.nome)}" autocapitalize="words" enterkeyhint="next">
      <span class="msg-erro" hidden>Preencha o nome</span>
      <div data-dup></div>
    </div>
    <div class="campo" data-c="tipo">
      <span class="rotulo" id="r-tipo">Tipo *</span>
      <div class="chips" role="radiogroup" aria-labelledby="r-tipo" data-tipos>${TIPOS.map(([k, n]) => `<button type="button" class="chip" role="radio" aria-checked="${v.tipo === k}" data-tipo="${k}">${dot(k)}${n}</button>`).join('')}</div>
      <span class="msg-erro" hidden>Escolha o tipo</span>
    </div>
    <div class="campo"><span class="rotulo">Vinícola</span><button type="button" class="fld sel" data-vinicola aria-label="Vinícola"></button></div>
    <div class="grade2">
      <div class="campo" data-c="safra">
        <label class="rotulo" for="f-safra">Safra</label>
        <label class="fld"><span class="ico">${icone('safra', 20)}</span><input id="f-safra" inputmode="numeric" maxlength="4" placeholder="2021" value="${esc(v.safra)}"></label>
        <span class="msg-erro" hidden></span>
        <span class="ajuda"><button type="button" class="link" data-nv style="min-height:32px;font-size:.75rem">Sem safra (NV)</button></span>
      </div>
      <div class="campo" data-c="teor">
        <label class="rotulo" for="f-teor">Teor alcoólico</label>
        <label class="fld"><input id="f-teor" inputmode="decimal" maxlength="4" placeholder="13,5" value="${esc(v.teor_alcoolico)}"><span class="sufixo">%</span></label>
        <span class="msg-erro" hidden>Use um número de 0 a 25</span>
      </div>
    </div>
    <div class="campo"><span class="rotulo">Uvas</span><div class="chips" data-uvas></div></div>
    <div class="campo"><span class="rotulo">País</span><button type="button" class="fld sel" data-pais aria-label="País"></button></div>
    <div class="campo">
      <label class="rotulo" for="f-regiao">Região</label>
      <label class="fld"><span class="ico">${icone('regiao', 20)}</span><input id="f-regiao" maxlength="${LIMITES.regiao}" value="${esc(v.regiao)}" autocapitalize="words"></label>
      <div data-sug></div>
    </div>`;
}

// ---------- seção Avaliação ----------
function camposAval() {
  const a = F.aval;
  const bloco = (chave, titulo, sub, corpo, aberto, comFundo = false) => `
    <div class="blk${aberto ? ' aberto' : ''}${comFundo ? ' preenchido' : ''}" data-blk="${chave}">
      <button type="button" class="blk-cab" aria-expanded="${aberto}" aria-controls="b-${chave}">
        <span><span class="blk-tit">${titulo}</span><span class="blk-sub" data-sub>${sub}</span></span>
        <span class="blk-seta">${icone('seta-baixo', 20)}</span>
      </button>
      <div class="blk-corpo" id="b-${chave}"><div class="blk-dentro"><div>${corpo}</div></div></div>
    </div>`;
  const ab = F.abertos;
  return `
    <div class="campo" data-c="nota">
      <span class="rotulo" id="r-nota">Sua nota *</span>
      <div class="nota-entrada">
        <div class="nota-estrelas" data-estrelas role="slider" tabindex="0" aria-labelledby="r-nota" aria-valuemin="0" aria-valuemax="5"></div>
        <span class="nota-valor num" data-nota-valor aria-hidden="true"></span>
      </div>
      <span class="msg-erro" hidden>Dê uma nota</span>
    </div>
    <div class="campo">
      <span class="rotulo">Data</span>
      <label class="fld" style="position:relative">
        <span class="ico">${icone('safra', 20)}</span><span data-data-txt></span>
        <input type="date" data-data aria-label="Data da degustação" max="${isoDia(new Date())}" value="${esc(a.data)}" style="position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer">
      </label>
    </div>
    ${bloco('sensorial', 'Perfil sensorial', 'Corpo, acidez, taninos e doçura', SENSORIAL.map(([k, n]) => `
      <div class="sens-linha"><span class="sens-nome" id="s-${k}">${n}</span>
        <div class="sens-seg" role="radiogroup" aria-labelledby="s-${k}" data-sens="${k}">${NIVEIS.map(([nk, nn]) => `<button type="button" role="radio" aria-checked="${a[k] === nk}" data-n="${nk}">${nn}</button>`).join('')}</div>
      </div>`).join(''), true, true)}
    ${bloco('aromas', 'Aromas', 'Famílias de aroma', `<div class="chips" data-aromas>${AROMAS.map(([k, n]) => `<button type="button" class="chip compacto${a.aromas.includes(k) ? ' on' : ''}" aria-pressed="${a.aromas.includes(k)}" data-ar="${k}">${n}</button>`).join('')}</div>`, true)}
    ${bloco('contexto', 'Contexto', 'Local, ocasião, companhia, harmonização', `
      <div class="campo"><label class="rotulo" for="f-local">Local</label><input class="fld" id="f-local" maxlength="${LIMITES.local}" value="${esc(a.local)}" data-av="local" autocapitalize="sentences"></div>
      <div class="campo"><label class="rotulo" for="f-ocasiao">Ocasião</label><input class="fld" id="f-ocasiao" maxlength="${LIMITES.ocasiao}" value="${esc(a.ocasiao)}" data-av="ocasiao" autocapitalize="sentences"></div>
      <div class="campo"><label class="rotulo" for="f-comp">Companhia</label><input class="fld" id="f-comp" maxlength="${LIMITES.companhia}" value="${esc(a.companhia)}" data-av="companhia" autocapitalize="words"></div>
      <div class="campo"><label class="rotulo" for="f-harm">Harmonização</label><label class="fld"><span class="ico">${icone('harmonizacao', 20)}</span><input id="f-harm" maxlength="${LIMITES.harmonizacao}" value="${esc(a.harmonizacao)}" data-av="harmonizacao" autocapitalize="sentences"></label></div>`, !!ab.contexto)}
    ${bloco('compra', 'Compra', 'Preço pago e se compraria de novo', `
      <div class="campo"><label class="rotulo" for="f-preco">Preço pago</label><input class="fld num" id="f-preco" inputmode="numeric" placeholder="R$ 0,00" value="${a.preco_pago != null ? esc(fmtPrecoCentavos(a.preco_pago)) : ''}"></div>
      <div class="campo"><span class="rotulo" id="r-cdn">Compraria de novo</span><div class="chips" role="radiogroup" aria-labelledby="r-cdn" data-cdn>${[['sim', 'Sim'], ['talvez', 'Talvez'], ['nao', 'Não']].map(([k, n]) => `<button type="button" class="chip" role="radio" aria-checked="${a.compraria_de_novo === k}" data-k="${k}">${n}</button>`).join('')}</div></div>`, !!ab.compra)}
    ${bloco('comentario', 'Comentário', 'O que achou', `<textarea class="fld" id="f-com" rows="4" maxlength="${LIMITES.comentario}" aria-label="Comentário" data-av="comentario" autocapitalize="sentences">${esc(a.comentario)}</textarea>`, !!ab.comentario)}`;
}

// ---------- comportamento ----------
function ligar(estado) {
  const r = ctx.raiz;
  r.querySelector('[data-fechar]').onclick = fechar;
  r.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  r.querySelector('[data-salvar]').onclick = salvar;
  if (F.modoForm === 'novo') ligarAbas(r, (v) => { F.situacao = v; aplicarSituacao(true); mudou(); });

  if (r.querySelector('#f-nome')) ligarVinho();
  if (r.querySelector('[data-aval]')) ligarAval();
  r.querySelector('[data-excluir-deg]')?.addEventListener('click', excluirDeg);
  void estado;
}

function aplicarSituacao(animar) {
  const r = ctx.raiz;
  const leg = r.querySelector('[data-legenda-modo]');
  if (leg) leg.textContent = F.situacao === 'provado' ? 'Registra o vinho com a sua avaliação.' : 'Guarda o vinho na lista. A avaliação aparece quando você marcar Provei.';
  const col = r.querySelector('[data-aval-colapso]');
  if (col) {
    const mostrar = F.situacao === 'provado';
    col.style.transition = animar ? 'grid-template-rows var(--dur-media) var(--ease-sai), opacity var(--dur-media)' : 'none';
    col.style.gridTemplateRows = mostrar ? '1fr' : '0fr';
    col.style.opacity = mostrar ? '1' : '0';
    col.inert = !mostrar;
  }
  const textos = { novo: F.situacao === 'provado' ? 'Salvar na adega' : 'Salvar em Quero provar', provei: 'Salvar na adega', degustar: 'Salvar degustação', 'editar-vinho': 'Salvar alterações', 'editar-degustacao': 'Salvar alterações' };
  r.querySelector('[data-salvar]').textContent = textos[F.modoForm];
}

const salvarRascunho = debounce(() => {
  if (F?.modoForm !== 'novo' || saindo) return;
  local.set(CHAVE_RASCUNHO, { t: Date.now(), vinho: F.vinho, aval: F.aval, situacao: F.situacao });
}, 500);

function mudou() { sujo = true; salvarRascunho(); }

function limparErro(chave) {
  const c = ctx.raiz.querySelector(`[data-c="${chave}"]`);
  if (!c) return;
  c.classList.remove('erro');
  const m = c.querySelector('.msg-erro');
  if (m) m.hidden = true;
}
function mostrarErro(chave, msg) {
  const c = ctx.raiz.querySelector(`[data-c="${chave}"]`);
  if (!c) return;
  c.classList.add('erro');
  const m = c.querySelector('.msg-erro');
  if (m) { if (msg) m.textContent = msg; m.hidden = false; }
}

function ligarVinho() {
  const r = ctx.raiz;
  const v = F.vinho;
  const nome = r.querySelector('#f-nome');
  const checarDup = debounce(() => {
    const box = r.querySelector('[data-dup]');
    const ignorar = F.modoForm === 'novo' ? null : F.alvoId;
    const l = parecidos(getEstado(), nome.value, ignorar);
    if (!l.length) { box.innerHTML = ''; return; }
    const x = l[0];
    const vin = vinicolaDe(getEstado(), x);
    if (x.status === 'quero_provar') {
      box.innerHTML = `<div class="aviso-dup"><span>Está na sua lista Quero provar</span><button type="button" class="link" data-ir="vinho/${esc(x.id)}/provei">Marcar como provado</button></div>`;
    } else {
      box.innerHTML = `<div class="aviso-dup"><span>Já está na sua adega: ${esc([x.nome, vin?.nome, x.safra].filter(Boolean).join(' · '))}</span><button type="button" class="link" data-ir="vinho/${esc(x.id)}">Abrir</button></div>`;
    }
    box.querySelector('[data-ir]').onclick = async (e) => {
      const alvo = e.currentTarget.dataset.ir;
      const outros = v.tipo || v.vinicola_id || v.safra || v.uvas.length || v.pais_iso || v.regiao || F.aval.nota != null;
      if (outros) {
        const ok = await confirmar({ titulo: 'Descartar este vinho?', texto: 'O que você preencheu não será salvo.', acoes: [{ rotulo: 'Descartar', valor: true, estilo: 'perigo' }, { rotulo: 'Continuar editando', valor: null, estilo: 'texto' }] });
        if (!ok) return;
      }
      saindo = true; local.del(CHAVE_RASCUNHO);
      navegar(alvo, { substituir: true });
    };
  }, 250);
  nome.addEventListener('input', () => { v.nome = nome.value; limparErro('nome'); mudou(); checarDup(); });
  nome.addEventListener('blur', () => { if (nome.value && nome.value === nome.value.toLowerCase()) { nome.value = capitalizarPalavras(nome.value); v.nome = nome.value; } });
  if (v.nome && F.modoForm === 'novo') checarDup();

  r.querySelector('[data-tipos]').onclick = (e) => {
    const b = e.target.closest('[data-tipo]');
    if (!b) return;
    v.tipo = b.dataset.tipo;
    r.querySelectorAll('[data-tipo]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    limparErro('tipo'); mudou();
  };
  r.querySelectorAll('[data-tipo]').forEach((x) => x.classList.toggle('on', x.dataset.tipo === v.tipo));

  // vinícola
  const desenharVinicola = () => {
    const vin = vinicolaPorId(getEstado(), v.vinicola_id);
    r.querySelector('[data-vinicola]').innerHTML = `<span class="valor">${vin ? `${avatar(vin.nome, 28, vin.logo_url)}<span style="overflow:hidden;text-overflow:ellipsis">${esc(vin.nome)}</span>${bandeira(vin.pais_iso)}` : '<span class="vazio">Escolher vinícola</span>'}</span>${icone('seta-baixo', 20)}`;
  };
  desenharVinicola();
  r.querySelector('[data-vinicola]').onclick = () => abrirSeletorVinicola({
    atual: v.vinicola_id,
    aoEscolher: (vin) => {
      v.vinicola_id = vin?.id || '';
      if (vin) {
        if (!v.pais_iso && vin.pais_iso) { v.pais_iso = vin.pais_iso; desenharPais(); }
        if (!v.regiao && vin.regiao) { v.regiao = vin.regiao; r.querySelector('#f-regiao').value = vin.regiao; }
      }
      // a vinícola recém-criada pode chegar ao estado um instante depois
      setTimeout(desenharVinicola, 0); desenharVinicola();
      mudou();
    },
  });

  // safra
  const safra = r.querySelector('#f-safra');
  safra.addEventListener('input', () => {
    const limpo = safra.value.toUpperCase() === 'NV' ? 'NV' : safra.value.replace(/\D/g, '').slice(0, 4);
    if (limpo !== safra.value) safra.value = limpo;
    v.safra = limpo; limparErro('safra'); mudou();
  });
  safra.addEventListener('blur', () => validarSafra(true));
  r.querySelector('[data-nv]').onclick = () => { safra.value = 'NV'; v.safra = 'NV'; limparErro('safra'); mudou(); };

  // teor
  const teor = r.querySelector('#f-teor');
  teor.addEventListener('input', () => {
    const limpo = teor.value.replace(/[^\d,.]/g, '');
    if (limpo !== teor.value) teor.value = limpo;
    v.teor_alcoolico = limpo; limparErro('teor'); mudou();
  });
  teor.addEventListener('blur', () => validarTeor(true));

  // uvas
  const desenharUvas = () => {
    const box = r.querySelector('[data-uvas]');
    box.innerHTML = v.uvas.map((u, i) => chip(u, { on: false, attrs: `data-tirar="${i}" aria-label="Remover ${esc(u)}"`, depois: `<span class="x">${icone('fechar', 16)}</span>` })).join('')
      + (v.uvas.length < LIMITES.uvas ? `<button type="button" class="chip adicionar" data-add-uva>${icone('mais_simples', 16)}Adicionar uva</button>` : '');
  };
  desenharUvas();
  r.querySelector('[data-uvas]').onclick = (e) => {
    const t = e.target.closest('[data-tirar]');
    if (t) { v.uvas.splice(Number(t.dataset.tirar), 1); desenharUvas(); mudou(); return; }
    if (e.target.closest('[data-add-uva]')) abrirSeletorUva({ jaEscolhidas: v.uvas, aoEscolher: (u) => { if (!v.uvas.includes(u) && v.uvas.length < LIMITES.uvas) v.uvas.push(u); desenharUvas(); mudou(); } });
  };

  // país
  const desenharPais = () => {
    r.querySelector('[data-pais]').innerHTML = `<span class="valor">${v.pais_iso && PAIS_POR_ISO[v.pais_iso] ? bandeira(v.pais_iso) + esc(PAIS_POR_ISO[v.pais_iso].nome) : '<span class="vazio">Escolher país</span>'}</span>${icone('seta-baixo', 20)}`;
  };
  desenharPais();
  r.querySelector('[data-pais]').onclick = () => abrirSeletorPais({ atual: v.pais_iso, aoEscolher: (iso) => { v.pais_iso = iso; desenharPais(); mudou(); } });

  // região
  const reg = r.querySelector('#f-regiao');
  reg.addEventListener('input', () => { v.regiao = reg.value; mudou(); });
  ligarAutocompletar(reg, r.querySelector('[data-sug]'), () => regioesSugeridas(v.pais_iso), (x) => { v.regiao = x; mudou(); });
}

function validarSafra(mostrar) {
  const s = F.vinho.safra;
  if (!s || s === 'NV') return true;
  const n = Number(s);
  const ok = /^\d{4}$/.test(s) && n >= 1900 && n <= anoAtual();
  if (!ok && mostrar) mostrarErro('safra', `Use um ano entre 1900 e ${anoAtual()}`);
  return ok;
}
function validarTeor(mostrar) {
  const t = F.vinho.teor_alcoolico;
  if (!t) return true;
  const n = Number(String(t).replace(',', '.'));
  const ok = !isNaN(n) && n >= 0 && n <= 25 && /^\d{1,2}([.,]\d)?$/.test(t);
  if (!ok && mostrar) mostrarErro('teor');
  return ok;
}

function ligarAval() {
  const r = ctx.raiz;
  const a = F.aval;

  // nota
  const est = r.querySelector('[data-estrelas]');
  const valor = r.querySelector('[data-nota-valor]');
  const desenharNota = (pulo) => {
    let h = '';
    for (let i = 1; i <= 5; i++) {
      const fr = a.nota == null ? 0 : a.nota >= i ? 1 : a.nota >= i - 0.5 ? 0.5 : 0;
      h += estrela(fr, 40).replace('<svg', `<svg data-i="${i}"${pulo === i ? ' class="pula"' : ''}`);
    }
    est.innerHTML = h;
    valor.textContent = a.nota == null ? '–' : fmtNota(a.nota);
    valor.classList.toggle('vazia', a.nota == null);
    est.setAttribute('aria-valuenow', a.nota ?? 0);
    est.setAttribute('aria-valuetext', a.nota == null ? 'Sem nota' : `${fmtNota(a.nota)} de 5`);
  };
  desenharNota();
  const valorNoPonto = (x) => {
    const rect = est.getBoundingClientRect();
    const passo = rect.width / 5;
    const pos = Math.max(0, Math.min(rect.width - 0.01, x - rect.left));
    const i = Math.floor(pos / passo);
    const metade = (pos - i * passo) < passo / 2;
    return { v: i + (metade ? 0.5 : 1), i: i + 1 };
  };
  let arrastando = false, valorInicial = null, mexeu = false;
  est.addEventListener('pointerdown', (e) => {
    arrastando = true; mexeu = false; valorInicial = a.nota;
    est.setPointerCapture(e.pointerId);
    const { v, i } = valorNoPonto(e.clientX);
    if (v !== a.nota) { a.nota = v; desenharNota(i); }
  });
  est.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    const { v } = valorNoPonto(e.clientX);
    if (v !== a.nota) { a.nota = v; mexeu = true; desenharNota(); }
  });
  est.addEventListener('pointerup', (e) => {
    if (!arrastando) return;
    arrastando = false;
    const { v } = valorNoPonto(e.clientX);
    // tocar de novo no valor atual zera a nota (só quando não é obrigatória)
    const obrigatoria = F.situacao === 'provado';
    if (!mexeu && valorInicial === v && !obrigatoria) { a.nota = null; desenharNota(); }
    limparErro('nota'); mudou();
  });
  est.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const d = (e.key === 'ArrowRight' || e.key === 'ArrowUp') ? 0.5 : -0.5;
    a.nota = Math.max(0.5, Math.min(5, (a.nota ?? 0) + d));
    desenharNota(); limparErro('nota'); mudou();
  });

  // data
  const dataIn = r.querySelector('[data-data]');
  const dataTxt = r.querySelector('[data-data-txt]');
  const desenharData = () => { dataTxt.textContent = fmtDataCampo(a.data); };
  desenharData();
  dataIn.addEventListener('change', () => {
    let d = dataIn.value || isoDia(new Date());
    if (d > isoDia(new Date())) d = isoDia(new Date());
    a.data = d; dataIn.value = d; desenharData(); mudou();
  });

  // blocos
  r.querySelectorAll('[data-blk]').forEach((b) => {
    b.querySelector('.blk-cab').onclick = () => {
      const aberto = !b.classList.contains('aberto');
      b.classList.toggle('aberto', aberto);
      b.querySelector('.blk-cab').setAttribute('aria-expanded', aberto);
      F.abertos[b.dataset.blk] = aberto;
      resumirBlocos();
    };
  });

  // sensorial
  r.querySelectorAll('[data-sens]').forEach((g) => {
    g.onclick = (e) => {
      const b = e.target.closest('[data-n]');
      if (!b) return;
      const k = g.dataset.sens;
      a[k] = a[k] === b.dataset.n ? '' : b.dataset.n;
      g.querySelectorAll('[data-n]').forEach((x) => x.setAttribute('aria-checked', x.dataset.n === a[k]));
      mudou(); resumirBlocos();
    };
  });

  // aromas
  r.querySelector('[data-aromas]').onclick = (e) => {
    const b = e.target.closest('[data-ar]');
    if (!b) return;
    const k = b.dataset.ar;
    a.aromas = a.aromas.includes(k) ? a.aromas.filter((x) => x !== k) : [...a.aromas, k];
    b.classList.toggle('on', a.aromas.includes(k));
    b.setAttribute('aria-pressed', a.aromas.includes(k));
    mudou(); resumirBlocos();
  };

  // textos livres
  r.querySelectorAll('[data-av]').forEach((el) => el.addEventListener('input', () => { a[el.dataset.av] = el.value; mudou(); }));
  const com = r.querySelector('#f-com');
  const crescer = () => { com.style.height = 'auto'; com.style.height = Math.max(112, com.scrollHeight) + 'px'; };
  com.addEventListener('input', crescer);
  requestAnimationFrame(crescer);

  // preço com máscara
  const preco = r.querySelector('#f-preco');
  preco.addEventListener('input', () => {
    const dig = preco.value.replace(/\D/g, '').slice(0, 9);
    a.preco_pago = dig ? Number(dig) / 100 : null;
    preco.value = dig ? fmtPrecoCentavos(a.preco_pago) : '';
    mudou(); resumirBlocos();
  });

  // compraria de novo
  r.querySelector('[data-cdn]').onclick = (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    a.compraria_de_novo = a.compraria_de_novo === b.dataset.k ? '' : b.dataset.k;
    r.querySelectorAll('[data-cdn] [data-k]').forEach((x) => { const on = x.dataset.k === a.compraria_de_novo; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
    mudou(); resumirBlocos();
  };
  r.querySelectorAll('[data-cdn] [data-k]').forEach((x) => x.classList.toggle('on', x.dataset.k === a.compraria_de_novo));

  resumirBlocos();
}

// Subtítulo do bloco fechado vira resumo do que tem dentro.
function resumirBlocos() {
  const a = F.aval;
  const r = ctx.raiz;
  const sub = (k, padrao, resumo) => {
    const b = r.querySelector(`[data-blk="${k}"]`);
    if (!b) return;
    b.querySelector('[data-sub]').textContent = !b.classList.contains('aberto') && resumo ? resumo : padrao;
  };
  const nSens = SENSORIAL.filter(([k]) => a[k]).length;
  sub('sensorial', 'Corpo, acidez, taninos e doçura', nSens ? plural(nSens, 'atributo', 'atributos') : '');
  sub('aromas', 'Famílias de aroma', a.aromas.length ? plural(a.aromas.length, 'aroma', 'aromas') : '');
  sub('contexto', 'Local, ocasião, companhia, harmonização', [a.local, a.ocasiao, a.companhia].filter(Boolean).join(' · '));
  const cdn = { sim: 'compraria de novo', talvez: 'talvez comprasse de novo', nao: 'não compraria de novo' }[a.compraria_de_novo];
  sub('compra', 'Preço pago e se compraria de novo', [a.preco_pago != null ? fmtPrecoCentavos(a.preco_pago).replace(/,00$/, '') : '', cdn].filter(Boolean).join(' · '));
  sub('comentario', 'O que achou', a.comentario ? (a.comentario.length > 40 ? a.comentario.slice(0, 40) + '…' : a.comentario) : '');
}

// ---------- salvar ----------
function dadosVinho() {
  const v = F.vinho;
  return {
    nome: v.nome.trim(), tipo: v.tipo,
    vinicola_id: v.vinicola_id || null, vinicola_origem: v.vinicola_id ? (vinicolaPorId(getEstado(), v.vinicola_id)?._origem || 'propria') : null,
    safra: v.safra === 'NV' ? 'NV' : v.safra ? Number(v.safra) : null,
    teor_alcoolico: v.teor_alcoolico ? Number(String(v.teor_alcoolico).replace(',', '.')) : null,
    uvas: v.uvas, pais_iso: v.pais_iso || null, regiao: v.regiao.trim() || null,
  };
}
function dadosAval() {
  const a = F.aval;
  const t = (s) => (s || '').trim() || null;
  return {
    data: new Date(a.data + 'T12:00:00'), nota: a.nota,
    corpo: a.corpo || null, acidez: a.acidez || null, taninos: a.taninos || null, docura: a.docura || null,
    aromas: a.aromas, local: t(a.local), ocasiao: t(a.ocasiao), companhia: t(a.companhia), harmonizacao: t(a.harmonizacao),
    preco_pago: a.preco_pago, compraria_de_novo: a.compraria_de_novo || null, comentario: t(a.comentario),
  };
}

function validar() {
  const m = F.modoForm;
  const erros = [];
  if (m === 'novo' || m === 'provei' || m === 'editar-vinho') {
    if (!F.vinho.nome.trim()) { mostrarErro('nome', 'Preencha o nome'); erros.push('nome'); }
    if (!F.vinho.tipo) { mostrarErro('tipo'); erros.push('tipo'); }
    if (!validarSafra(true)) erros.push('safra');
    if (!validarTeor(true)) erros.push('teor');
  }
  const exigeNota = m === 'provei' || m === 'degustar' || m === 'editar-degustacao' || (m === 'novo' && F.situacao === 'provado');
  if (exigeNota && F.aval.nota == null) { mostrarErro('nota'); erros.push('nota'); }
  if (erros.length) {
    const el = ctx.raiz.querySelector(`[data-c="${erros[0]}"]`);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const foco = el.querySelector('input, [data-estrelas], [data-tipo]');
    setTimeout(() => foco?.focus({ preventScroll: true }), 300);
  }
  return !erros.length;
}

function salvar() {
  if (!validar()) return;
  const m = F.modoForm;
  saindo = true;
  try {
    if (m === 'novo') {
      local.del(CHAVE_RASCUNHO);
      if (F.situacao === 'provado') {
        const id = store.criarVinho({ ...dadosVinho(), status: 'provado' }, dadosAval());
        vibrar(); navegar(`vinho/${id}`, { substituir: true }); toast('Vinho salvo na adega');
      } else {
        const id = store.criarVinho({ ...dadosVinho(), status: 'quero_provar' }, null);
        destacarNovo(id);
        vibrar(); navegar('quero-provar', { substituir: true }); toast('Adicionado a Quero provar');
      }
    } else if (m === 'provei') {
      store.marcarProvado(F.alvoId, dadosVinho(), dadosAval());
      vibrar(); navegar(`vinho/${F.alvoId}`, { substituir: true }); toast('Movido para a adega');
    } else if (m === 'degustar') {
      store.criarDegustacao(F.alvoId, dadosAval());
      vibrar(); voltar(`vinho/${F.alvoId}`); toast('Degustação registrada');
    } else if (m === 'editar-vinho') {
      store.editarVinho(F.alvoId, dadosVinho());
      vibrar(); voltar(`vinho/${F.alvoId}`); toast('Alterações salvas');
    } else if (m === 'editar-degustacao') {
      store.editarDegustacao(F.alvoId, dadosAval());
      vibrar(); voltar(`vinho/${F.vinhoId}`); toast('Alterações salvas');
    }
  } catch (e) {
    saindo = false;
    console.error(e);
    toast('Algo deu errado. Tente de novo.');
  }
}

async function excluirDeg() {
  const estado = getEstado();
  const d = estado.degustacoes.find((x) => x.id === F.alvoId);
  if (!d) return;
  const vid = d.vinho_id;
  const unica = degustacoesDe(estado, vid).length <= 1;
  let acao = null;
  if (unica) {
    acao = await confirmar({ titulo: 'Esta é a única degustação. O que fazer com o vinho?', acoes: [
      { rotulo: 'Mover para Quero provar', valor: 'mover', estilo: 'primario' },
      { rotulo: 'Excluir o vinho', valor: 'excluir', estilo: 'perigo' },
      { rotulo: 'Cancelar', valor: null, estilo: 'texto' }] });
    if (!acao) return;
  } else {
    const ok = await confirmar({ titulo: 'Excluir degustação?', texto: 'Não dá para desfazer.', acoes: [{ rotulo: 'Excluir', valor: true, estilo: 'perigo' }, { rotulo: 'Cancelar', valor: null, estilo: 'texto' }] });
    if (!ok) return;
  }
  saindo = true;
  store.excluirDegustacao(F.alvoId, acao);
  if (acao === 'excluir') { navegar('adega', { substituir: true }); toast('Vinho excluído'); }
  else { voltar(`vinho/${vid}`); toast('Degustação excluída'); }
}

async function fechar() {
  if (sujo && !saindo) {
    const novo = F.modoForm === 'novo';
    const ok = await confirmar({
      titulo: novo ? 'Descartar este vinho?' : 'Descartar alterações?',
      texto: 'O que você preencheu não será salvo.',
      acoes: [{ rotulo: 'Descartar', valor: true, estilo: 'perigo' }, { rotulo: 'Continuar editando', valor: null, estilo: 'texto' }],
    });
    if (!ok) return;
  }
  saindo = true;
  if (F.modoForm === 'novo') local.del(CHAVE_RASCUNHO);
  const pai = F.modoForm === 'novo' ? 'inicio' : F.modoForm === 'editar-degustacao' ? `vinho/${F.vinhoId}` : `vinho/${F.alvoId}`;
  voltar(pai);
}

export function atualizar() { /* o formulário não se redesenha com o estado, para não perder o que foi digitado */ }
export function desmontar() { ctx = null; }
