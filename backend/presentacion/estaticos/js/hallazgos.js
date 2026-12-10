let v3FindingQuery = v3QueryFromHash();

let v3FindingDetailId = null, v3FindingGraphContext = null;

function v3QueryFromHash() {
  try { const p = new URLSearchParams(String(location.hash || '').replace(/^#/, '')); return p.get('view') === 'findings' ? (p.get('q') || '').slice(0,300) : ''; } catch (_) { return ''; }
}

function v3WriteQueryHash() {
  try {
    const params = new URLSearchParams(); params.set('view','findings'); if (v3FindingQuery) params.set('q',v3FindingQuery);
    const hash = '#'+params.toString();
    if (typeof history !== 'undefined' && history.replaceState) history.replaceState(null,'',hash);
    else location.hash = hash;
    return hash;
  } catch (_) { return '#view=findings&q='+encodeURIComponent(v3FindingQuery); }
}

function v3OpenFindingQuery(query) {
  v3FindingDetailId = null;
  v3FindingQuery = String(query || '').slice(0, 300);
  show('findings');
}

function v3FindingChips() {
  const parsed=v3ParseSearch(v3FindingQuery), labels={source:'Fuente',severity:'Severidad',priority:'Prioridad',type:'Tipo',exposure:'Exposición',status:'Estado'};
  return parsed.tokens.map((token,index)=>`<button type="button" class="v3-filter-token" onclick="v3RemoveFindingToken(${index})" aria-label="Quitar filtro ${esc(labels[token.field]+': '+token.value)}"><span>${labels[token.field]}: <b>${esc(token.value)}</b></span><span aria-hidden="true">×</span></button>`).join('') + (parsed.text ? `<button type="button" class="v3-filter-token" onclick="v3RemoveFindingText()" aria-label="Quitar búsqueda de texto"><span>Texto: <b>${esc(parsed.text)}</b></span><span aria-hidden="true">×</span></button>` : '') + (v3FindingQuery ? '<button type="button" class="v3-filter-clear" onclick="v3OpenFindingQuery(\'\')">Limpiar filtros</button>' : '<span class="v3-filter-explainer">Selecciona un filtro o escribe una consulta.</span>');
}

function v3RemoveFindingToken(index) { const p=v3ParseSearch(v3FindingQuery);v3OpenFindingQuery([...p.tokens.filter((_,n)=>n!==index).map(t=>t.raw),p.text].filter(Boolean).join(' ')); }

function v3RemoveFindingText() { v3OpenFindingQuery(v3ParseSearch(v3FindingQuery).tokens.map(t=>t.raw).join(' ')); }

function v3ToggleFindingFilter(query) {
  const p=v3ParseSearch(v3FindingQuery), target=v3ParseSearch(query).tokens[0];
  const exists=p.tokens.some(t=>t.field===target.field && v3SearchNorm(t.value)===v3SearchNorm(target.value));
  const next=p.tokens.filter(t=>t.field!==target.field).map(t=>t.raw);
  if(!exists)next.push(query); if(p.text)next.push(p.text);v3OpenFindingQuery(next.join(' '));
}

function v3FilterFindings(value) {
  v3FindingQuery=String(value||'').slice(0,300);const parsed=v3ParseSearch(v3FindingQuery);
  const input=$('filter');if(input&&input.value!==v3FindingQuery)input.value=v3FindingQuery;
  let count=0;
  document.querySelectorAll('#rows tr').forEach(row=>{const finding=findings.find(f=>f[0]===row.getAttribute('data-finding'));row.hidden=!finding||!v3MatchesFinding(finding,parsed);if(!row.hidden)count++;});
  if($('result-count'))$('result-count').textContent=count+' de '+findings.length+' hallazgos';
  $('empty-table')?.classList.toggle('hidden',count>0);
  if($('v3-active-filters'))$('v3-active-filters').innerHTML=v3FindingChips();
  document.querySelectorAll('.v3-quick-filter').forEach(button=>{const q=v3ParseSearch(button.getAttribute('data-query')||'').tokens[0];const on=!!q&&parsed.fields[q.field]===v3SearchNorm(q.value);button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));});
  if(v3FindingDetailId&&!v3VisibleFindingDetail(parsed))v3CloseFindingDetail(false);
  v3WriteQueryHash();
}

function v3SavedViews() {
  const saved=v3ReadLocal('pacifics-v3-saved-views',[]);
  return Array.isArray(saved)?saved.filter(item=>typeof item?.name==='string'&&typeof item.query==='string').slice(0,6).map(item=>({name:item.name.slice(0,40),query:item.query.slice(0,300)})):[];
}

function v3SavedViewsMarkup() {
  const saved=v3SavedViews();return saved.length?saved.map((item,index)=>`<span class="v3-saved-view"><button type="button" onclick="v3LoadSavedView(${index})">${esc(item.name)}</button><button type="button" onclick="v3DeleteSavedView(${index})" aria-label="Eliminar vista ${esc(item.name)}">×</button></span>`).join(''):'<span class="v3-filter-explainer">Guarda los filtros que utilizas con frecuencia.</span>';
}

function v3ToggleSaveView() {const panel=$('v3-save-view');panel?.classList.toggle('hidden');if(panel&&!panel.classList.contains('hidden'))$('v3-view-name')?.focus();}

function v3SaveView() {
  const name=String($('v3-view-name')?.value||'').trim().slice(0,40);if(!name){notify('Escribe un nombre para esta vista.');$('v3-view-name')?.focus();return;}
  const current=v3SavedViews().filter(item=>v3SearchNorm(item.name)!==v3SearchNorm(name));
  if(!v3WriteLocal('pacifics-v3-saved-views',[{name,query:v3FindingQuery},...current].slice(0,6))){notify('No se pudo guardar la vista en este navegador.');return;}
  $('v3-saved-view-list').innerHTML=v3SavedViewsMarkup();$('v3-save-view').classList.add('hidden');notify('Vista guardada: '+name);
}

function v3LoadSavedView(index) {const item=v3SavedViews()[index];if(item)v3OpenFindingQuery(item.query);}

function v3DeleteSavedView(index) {const saved=v3SavedViews();saved.splice(index,1);if(v3WriteLocal('pacifics-v3-saved-views',saved)){$('v3-saved-view-list').innerHTML=v3SavedViewsMarkup();notify('Vista eliminada.');}else notify('No se pudo actualizar la lista de vistas.');}

async function v3CopyInvestigation() {
  const hash=v3WriteQueryHash();let value=hash;
  try {if(location.protocol==='http:'||location.protocol==='https:')value=location.href.split('#')[0]+hash;}catch(_){}
  try {if(!navigator.clipboard?.writeText)throw Error('unavailable');await navigator.clipboard.writeText(value);notify('Referencia de la vista copiada.');}
  catch(_){const container=$('v3-copy-view');container?.classList.remove('hidden');const input=$('v3-copy-value');if(input){input.value=value;input.focus();input.select?.();}notify('Selecciona y copia la referencia de esta vista.');}
}

function v3FindingsToGraph() {
  const p=v3ParseSearch(v3FindingQuery);let filter='all',entity;
  if(p.fields.exposure){filter='path';entity='A-02';}
  else if(['iam','identity','identidad','roles','role'].includes(p.fields.type)){filter='iam';}
  else if(p.fields.type==='api')filter='api';
  else if(p.fields.source==='aws'||p.fields.type==='cloud')filter='cloud';
  else if(p.fields.priority&&v3SeverityValue(p.fields.priority)==='critica')filter='path';
  const specific=findings.find(f=>v3SearchNorm(f[0])===v3SearchNorm(p.text));if(specific)entity=assets.find(a=>a.name===specific[2])?.id;
  if(typeof v3GraphOpenFiltered==='function')v3GraphOpenFiltered(filter,entity);else if(entity)selectNode(entity);else show('graph');
}

function v3VisibleFindingDetail(parsed = v3ParseSearch(v3FindingQuery)) {
  return findings.find(f => f[0] === v3FindingDetailId && v3MatchesFinding(f,parsed));
}

function v3FindingEvidencePanel(finding) {
  const [id, title, assetName, severity, , source] = finding;
  const asset = assets.find(a => a.name === assetName);
  const priority = prioritized(finding);
  const route = paths().find(ids => ids.includes(asset?.id));
  const destination = assets.find(a => a.id === route?.at(-1));
  const relations = activeEdges().filter(([from,to]) => from === asset?.id || to === asset?.id);
  const explanation = route
    ? `El activo participa en la ruta activa AP-001, desde Internet hasta ${destination?.name || 'el destino crítico'}.`
    : 'El activo no figura en una ruta activa hacia el destino crítico del escenario.';
  return `<div class="v3-finding-detail-header">
    <div><small>${esc(id)} · Escenario de Andina Pay</small><h3 id="finding-detail-title" tabindex="-1">${esc(title)}</h3></div>
    <button type="button" class="v3-finding-detail-close" onclick="v3CloseFindingDetail()">Cerrar</button>
  </div>
  <div class="v3-finding-detail-body">
    <dl class="v3-finding-detail-facts">
      <div><dt>Severidad técnica</dt><dd>${sev(severity)}</dd></div>
      <div><dt>Prioridad contextual</dt><dd>${sev(priority)}</dd></div>
      <div><dt>Activo afectado</dt><dd>${esc(assetName)}</dd></div>
      ${asset ? `<div><dt>Responsable del activo</dt><dd>${esc(asset.owner)}</dd></div>` : ''}
    </dl>
    <section class="v3-finding-context">
      <h4>Por qué se prioriza</h4>
      <p>${esc(explanation)}</p>
      ${asset ? `<p>Criticidad del activo <strong>${esc(asset.critical)}</strong></p>` : ''}
    </section>
    <section>
      <h4>Evidencia del hallazgo</h4>
      <p>${esc(source)}</p>
      ${relations.length ? `<ul class="v3-finding-evidence-list">${relations.map(([from,to,relation,edgeSource]) => {
        const fromName = assets.find(a => a.id === from)?.name || from;
        const toName = assets.find(a => a.id === to)?.name || to;
        return `<li><strong>${esc(fromName)} → ${esc(toName)}</strong>
          <small>${esc(relation)} · ${esc(edgeSource)}</small></li>`;
      }).join('')}</ul>` : ''}
    </section>
  </div>
  ${asset ? `<div class="v3-finding-detail-actions">
    <button type="button" class="primary" onclick="v3OpenFindingGraph()">${ico('graph')} Ver activo en el grafo</button>
  </div>` : ''}`;
}

function v3RenderFindingDetail(focus = false) {
  const panel = $('finding-detail');
  if (!panel) return;
  const finding = v3VisibleFindingDetail();
  if (!finding) v3FindingDetailId = null;
  panel.hidden = !finding;
  panel.innerHTML = finding ? v3FindingEvidencePanel(finding) : '';
  panel.parentElement.classList.toggle('has-detail', Boolean(finding));
  for (const row of $('rows').rows) {
    const active = Boolean(finding && row.dataset.finding === finding[0]);
    row.classList.toggle('is-inspected', active);
    row.querySelector('.v3-finding-inspect').setAttribute('aria-expanded', String(active));
  }
  if (focus) $('finding-detail-title')?.focus();
}

function v3OpenFindingDetail(id) {
  v3FindingDetailId = id;
  v3RenderFindingDetail(true);
}

function v3CloseFindingDetail(restoreFocus = true) {
  const id = v3FindingDetailId;
  v3FindingDetailId = null;
  v3RenderFindingDetail();
  if (restoreFocus) {
    const row = [...$('rows').rows].find(item => item.dataset.finding === id);
    row?.querySelector('.v3-finding-inspect')?.focus();
  }
}

function v3OpenFindingGraph() {
  const finding = v3VisibleFindingDetail();
  const asset = assets.find(a => a.name === finding?.[2]);
  if (!asset) return;
  v3FindingGraphContext = {id:finding[0], title:finding[1], query:v3FindingQuery};
  v3GraphScale = 1;
  v3GraphPan = {x:0, y:0};
  v3GraphPinned = null;
  v3GraphInspectorTab = 'relations';
  v3GraphOpenFiltered(v3GraphRouteContains(asset.id) ? 'path' : 'all', asset.id);
  $('finding-graph-return')?.focus();
}

function v3FindingGraphBanner() {
  if (!v3FindingGraphContext) return '';
  const {id, title} = v3FindingGraphContext;
  return `<div class="v3-finding-graph-context">
    <p><small>Hallazgo iniciado en la lista</small><strong>${esc(id)} · ${esc(title)}</strong></p>
    <button type="button" id="finding-graph-return" onclick="v3ReturnToFinding()">Volver a hallazgos</button>
  </div>`;
}

function v3ReturnToFinding() {
  if (!v3FindingGraphContext) return;
  const {id, query} = v3FindingGraphContext;
  v3FindingGraphContext = null;
  v3FindingQuery = query;
  v3FindingDetailId = id;
  show('findings');
  $('finding-detail-title')?.focus();
}

function analystFindingsView() {
  const parsed=v3ParseSearch(v3FindingQuery), count=findings.filter(f=>v3MatchesFinding(f,parsed)).length;
  const quick=[['Críticos','priority:critical','findings'],['AWS','source:aws','cloud'],['IAM','type:iam','identities'],['Expuestos','exposure:public','globe']];
  return `<div class="v3-analyst-findings">${heading('Hallazgos con contexto','Filtra las señales y abre su evidencia sin perder la investigación.',`<div class="actions"><button onclick="v3CopyInvestigation()">${ico('external')} Copiar vista</button><button class="primary" onclick="v3FindingsToGraph()">${ico('graph')} Ver en el grafo</button></div>`)}<div class="v3-finding-workspace"><section class="panel v3-finding-list"><div id="v3-finding-controls" class="v3-finding-controls"><div class="v3-query-row"><label for="filter" class="v3-query-input">${ico('search')}<input id="filter" value="${esc(v3FindingQuery)}" aria-label="Buscar y filtrar hallazgos" placeholder="Buscar o escribir source:aws priority:critical" oninput="filterTable(this.value)"></label><button onclick="v3ToggleSaveView()">Guardar vista</button></div><div class="v3-quick-filters" aria-label="Filtros rápidos de hallazgos">${quick.map(([label,query,icon])=>{const token=v3ParseSearch(query).tokens[0],on=parsed.fields[token.field]===v3SearchNorm(token.value);return `<button type="button" class="v3-quick-filter ${on?'active':''}" data-query="${query}" aria-pressed="${on}" onclick="v3ToggleFindingFilter('${query}')">${ico(icon)} ${label}</button>`;}).join('')}<span>Severidad técnica y prioridad contextual se filtran por separado.</span></div><div id="v3-active-filters" class="v3-active-filters">${v3FindingChips()}</div><div id="v3-save-view" class="v3-save-panel hidden"><label for="v3-view-name">Nombre de la vista</label><input id="v3-view-name" maxlength="40" placeholder="Ej. Riesgos críticos de AWS"><button class="primary" onclick="v3SaveView()">Guardar</button><button onclick="v3ToggleSaveView()">Cancelar</button></div><div class="v3-saved-row"><span>Mis vistas</span><div id="v3-saved-view-list">${v3SavedViewsMarkup()}</div></div><div id="v3-copy-view" class="v3-copy-panel hidden"><label for="v3-copy-value">Referencia de la investigación</label><input id="v3-copy-value" readonly aria-label="Referencia de vista para copiar"><button onclick="document.getElementById('v3-copy-view').classList.add('hidden')">Cerrar</button></div></div><div class="v3-findings-meta"><span id="result-count" aria-live="polite">${count} de ${findings.length} hallazgos</span><button onclick="exportTable()">${ico('audit')} Exportar CSV</button></div><div class="tablewrap"><table class="v3-findings-table"><thead><tr><th>ID</th><th>Hallazgo / Activo</th><th>Severidad</th><th>Prioridad contextual</th><th>Fuente de evidencia</th><th><span class="v3-sr-only">Acción</span></th></tr></thead><tbody id="rows">${findings.map(f=>`<tr data-finding="${f[0]}" ${v3MatchesFinding(f,parsed)?'':'hidden'}><td>${f[0]}</td><td><span class="row-title">${esc(f[1])}</span><span class="row-sub">${esc(f[2])}</span></td><td>${sev(f[3])}</td><td>${sev(prioritized(f))}</td><td>${esc(f[5])}</td><td><button type="button" class="v3-finding-inspect" aria-controls="finding-detail" aria-expanded="false" aria-label="Inspeccionar ${esc(f[0])}" onclick="v3OpenFindingDetail('${f[0]}')">Inspeccionar</button></td></tr>`).join('')}</tbody></table></div><div id="empty-table" class="v3-findings-empty ${count?'hidden':''}"><b>No hay hallazgos con estos filtros.</b><p>La demo contiene severidades Alta y Media. Usa <code>priority:critical</code> para buscar prioridad contextual crítica.</p><button onclick="v3OpenFindingQuery('')">Limpiar filtros</button></div></section><aside id="finding-detail" class="panel v3-finding-detail" aria-labelledby="finding-detail-title" hidden onkeydown="if(event.key==='Escape'){event.stopPropagation();v3CloseFindingDetail()}"></aside></div><div class="v3-query-help"><b>Sintaxis rápida</b><code>source:aws</code><code>type:iam</code><code>severity:high</code><code>priority:critical</code><code>exposure:public</code><span>También puedes combinar filtros con un nombre o ID.</span></div></div>`;
}

function v3OpenCriticalFindings(){v3OpenFindingQuery('priority:critical')}
