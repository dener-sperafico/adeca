// Exportar dados: CSV (uma linha por degustação) e backup completo em JSON.
import { icone } from '../icones.js?v=2';
import { gerarCSV } from '../model.js?v=2';
import { baixar, isoDia } from '../util.js?v=2';
import { toast } from '../ui.js?v=2';
import { voltar } from '../app.js?v=2';
import { getEstado, backup } from '../store.js?v=2';

export function montar(ctx) {
  document.title = 'Exportar dados · Adeca';
  ctx.raiz.innerHTML = `
    <header class="cab"><button type="button" class="ib" data-voltar aria-label="Voltar">${icone('voltar', 22)}</button><span class="cab-titulo"></span><span class="cab-vazio"></span></header>
    <div class="conteudo" style="padding-top:8px">
      <div><h1 class="h1">Exportar dados</h1><p class="sub">Baixe uma cópia dos seus vinhos e degustações.</p></div>
      <button type="button" class="btn btn-secundario largo" data-csv style="justify-content:flex-start;padding:0 20px;height:64px">${icone('exportar', 22)}<span style="display:flex;flex-direction:column;align-items:flex-start;line-height:1.2">Planilha (CSV)<span class="cap" style="font-weight:600">Abre no Excel e no Google Sheets</span></span></button>
      <button type="button" class="btn btn-secundario largo" data-json style="justify-content:flex-start;padding:0 20px;height:64px">${icone('exportar', 22)}<span style="display:flex;flex-direction:column;align-items:flex-start;line-height:1.2">Backup completo (JSON)<span class="cap" style="font-weight:600">Vinhos, degustações, vinícolas e listas</span></span></button>
    </div>`;
  ctx.raiz.querySelector('[data-voltar]').onclick = () => voltar('perfil');
  ctx.raiz.querySelector('[data-csv]').onclick = () => { baixar(`adeca-${isoDia(new Date())}.csv`, gerarCSV(getEstado()), 'text/csv;charset=utf-8'); toast('Arquivo pronto'); };
  ctx.raiz.querySelector('[data-json]').onclick = () => { baixar(`adeca-${isoDia(new Date())}.json`, JSON.stringify(backup(), null, 2), 'application/json'); toast('Arquivo pronto'); };
}
export function desmontar() {}
