const nodeStyle={ 'Exposición':['globe','#74baff'],'API':['api','#66d4fd'],'Aplicación':['assets','#9eafff'],'Identidad':['identities','#b7a7f8'],'Rol':['key','#f5c17c'],'Datos':['data','#ff8798']};

let graphZoom=1,graphPathOnly=false;

function graph(){const coords={'A-01':[102,78],'A-02':[365,78],'A-03':[630,78],'A-04':[630,235],'A-05':[365,235],'A-06':[102,235],'A-07':[365,385]};const connected=new Set(paths().flat());const present=assets.filter(a=>!graphPathOnly||a.id!=='A-07');return `<div class="graphbar"><span><span class="dot"></span>${present.length} entidades · ${activeEdges().length} relaciones <span style="color:#6c879e">/ Modelo ficticio</span></span><div class="actions" style="gap:5px"><button onclick="togglePathOnly()">${graphPathOnly?'Todos los nodos':'Ruta inicial'}</button><button aria-label="Alejar" onclick="changeZoom(-.2)">−</button><button aria-label="Restablecer zoom" onclick="changeZoom(0)">${Math.round(graphZoom*100)}%</button><button aria-label="Acercar" onclick="changeZoom(.2)">+</button></div></div><div class="graphbg" id="graph-canvas"><svg style="width:${graphZoom*100}%" viewBox="0 0 732 ${graphPathOnly?320:450}" role="img" aria-label="Grafo de relaciones de Andina Pay"><defs><marker id="p-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#ee8290"/></marker><marker id="g-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#6b9abc"/></marker></defs>${activeEdges().map(e=>{const [x,y]=coords[e[0]],[a,b]=coords[e[1]],dx=a-x,dy=b-y,ux=Math.sign(dx),uy=Math.sign(dy),hazard=connected.has(e[0])&&connected.has(e[1]),color=hazard?'#ee8290':'#6b9abc';const x1=x+ux*87,y1=y+uy*34,x2=a-ux*93,y2=b-uy*40;return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.8" marker-end="url(#${hazard?'p':'g'}-arrow)"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" opacity=".6" stroke-width="2.4" class="dash"/><text x="${(x+a)/2+(dx===0?12:0)}" y="${(y+b)/2-9}" fill="#a9b9cc" text-anchor="${dx===0?'start':'middle'}" font-size="10">${e[2]}</text>`}).join('')}${state.verified?'<line x1="278" y1="235" x2="195" y2="235" stroke="#59d8a9" stroke-dasharray="4 6" opacity=".7"/><text x="234" y="223" text-anchor="middle" fill="#59d8a9" font-size="10">✕ interrumpida</text>':''}${present.map(a=>{const [x,y]=coords[a.id], [ic,color]=nodeStyle[a.type],danger=a.id==='A-06',active=selected===a.id;return `<g class="graph-node" data-node="${a.id}" onclick="selectNode('${a.id}')" tabindex="0" role="button" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('${a.id}')}" aria-label="${esc(a.name)}"><rect x="${x-86}" y="${y-32}" width="172" height="64" rx="9" fill="${active?'#173a52':danger?'#2b2230':'#162438'}" stroke="${active?'#63d8ff':danger?'#d8788b':'#354d65'}" stroke-width="${active?2:1}"/><rect x="${x-75}" y="${y-20}" width="28" height="28" rx="6" fill="${color}" opacity=".14"/><svg x="${x-70}" y="${y-15}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${iconPaths[ic]}</svg><text x="${x-41}" y="${y-7}" fill="${color}" font-size="9.5" font-weight="600">${a.type.toUpperCase()}</text><text x="${x-41}" y="${y+9}" fill="#edf4fc" font-size="${a.name.length>18?9.3:11}" font-weight="600">${esc(a.name)}</text><circle cx="${x+75}" cy="${y-22}" r="3" fill="${danger?'#ff8593':'#65a8d3'}"/></g>`}).join('')}</svg></div><div class="legend"><span><i style="background:#ee8290"></i>Ruta de riesgo activa</span><span><i style="background:#6b9abc"></i>Relación del modelo</span><span><i style="background:#59d8a9"></i>Relación interrumpida</span><span>Selecciona un nodo para investigar</span></div>`}

function changeZoom(d){graphZoom=d===0?1:Math.min(1.8,Math.max(.8,Math.round((graphZoom+d)*10)/10));show(page)}

function togglePathOnly(){graphPathOnly=!graphPathOnly;show(page)}

function graphPanel(){return panel('Security Context Graph <span class="sub">Visualización de entidades y relaciones de riesgo</span>',graph(),page==='graph'?badge('INTERACTIVO'):`<button onclick="show('graph')" style="font-size:11px">Explorar grafo ↗</button>`)}

function riskcard(){const n=paths().length;return `<div class="panelbody"><div class="risk-score ${n?'':'clear'}"><div class="score">${n?'01':'00'}</div><div><b>${n?'Ruta crítica abierta':'Ruta interrumpida'}</b><small>Resultado del modelo de demostración</small></div></div><div class="riskrow"><div>${badge(n?'CRÍTICA':'VERIFICADO EN DEMO',n?'red':'green')} <small>AP-001</small></div><b>Exposición de datos de transacciones</b><p>${n?'La cadena relaciona un servicio público con un activo de datos crítico.':'La relación de lectura se retiró del grafo ficticio.'}</p><div class="progress-pills" style="margin-top:10px"><span class="badge">5 relaciones iniciales</span><span class="badge">6 entidades en ruta</span></div><button onclick="show('paths')">Investigar ruta ↗</button></div><div class="riskrow"><b>Acción recomendada</b><p>Revisar y restringir el permiso ficticio de lectura con aprobación humana.</p><button onclick="show('remediation')">Abrir remediación →</button></div></div>`}

function pathsView(){return heading('Attack Path Intelligence','Investiga relaciones de riesgo con evidencia por eslabón',`<button class="primary" onclick="show('remediation')">${ico('remediation')} &nbsp; Revisar remediación</button>`)+`<div class="notice">${state.verified?'En el modelo ficticio, la ruta ya no alcanza el destino. Esto no demuestra que un sistema real sea seguro.':'AP-001 es una hipótesis calculada a partir de relaciones ficticias, no una prueba de explotación.'}</div><div class="split">${graphPanel()}${panel('Investigación · AP-001',riskcard())}</div>${panel('Trazabilidad de evidencia',table(['Origen','Relación','Destino','Fuente de evidencia'],activeEdges().map(e=>[assets.find(a=>a.id===e[0]).name,e[2],assets.find(a=>a.id===e[1]).name,e[3]]),false))}`}

let v3GraphFilter = 'all', v3GraphDepth = 0, v3GraphScale = 1;

let v3GraphPan = { x: 0, y: 0 }, v3GraphDrag = null;

let v3GraphPinned = null, v3GraphInspectorTab = 'summary';

const v3GraphTabs = [['summary','Resumen'],['evidence','Evidencia'],['relations','Relaciones'],['history','Historial']];

const v3GraphFilters = [['all','Todo el modelo'],['path','Ruta activa'],['iam','IAM'],['cloud','AWS'],['api','API']];

function v3GraphSelection() { return assets.find(a => a.id === selected) || assets[0]; }

function v3GraphInspected() { return assets.find(a => a.id === v3GraphPinned) || v3GraphSelection(); }

function v3GraphNearby(id, depth) {
  const found = new Set([id]);
  let frontier = [id];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const node of frontier) for (const edge of activeEdges()) {
      const other = edge[0] === node ? edge[1] : edge[1] === node ? edge[0] : null;
      if (other && !found.has(other)) { found.add(other); next.push(other); }
    }
    frontier = next;
  }
  return found;
}

function v3GraphVisible() {
  const route = new Set(paths().flat());
  const nearby = v3GraphDepth ? v3GraphNearby(selected, v3GraphDepth) : null;
  return assets.filter(a => {
    const matched = v3GraphFilter === 'all' ||
      v3GraphFilter === 'path' && route.has(a.id) ||
      v3GraphFilter === 'iam' && ['Identidad','Rol'].includes(a.type) ||
      v3GraphFilter === 'cloud' && a.source.includes('AWS') ||
      v3GraphFilter === 'api' && a.type === 'API';
    return matched && (!nearby || nearby.has(a.id));
  });
}

function v3GraphRememberFocus() {
  const active = document.activeElement;
  if (!active || !document.getElementById('content')?.contains(active)) return null;
  const node = active.closest?.('[data-v3-node]');
  return node ? {node:node.getAttribute('data-v3-node')} : active.id ? {id:active.id} : null;
}

function v3GraphRestoreFocus(target) {
  if (!target) return;
  const element = target.id ? document.getElementById(target.id) :
    [...document.querySelectorAll('[data-v3-node]')].find(node => node.getAttribute('data-v3-node') === target.node);
  element?.focus({preventScroll:true});
}

function v3GraphRefresh(animateInspector = false) {
  if (page !== 'graph') { show('graph'); return; }
  const top = window.scrollY || 0, focus = v3GraphRememberFocus();
  const inspector = document.querySelector('.v3-entity-inspector');
  const inspectorBody = inspector?.querySelector('.v3-inspector-tabpanel');
  const keepInspector = !animateInspector && inspector?.querySelector('#v3-entity-id')?.value === v3GraphInspected().id &&
    inspectorBody?.getAttribute('aria-labelledby') === 'v3-inspector-tab-' + v3GraphInspectorTab;
  const inspectorScroll = inspectorBody?.scrollTop || 0;
  const inspectorFocus = keepInspector && inspector.contains(document.activeElement) ? document.activeElement : null;
  if (keepInspector) {
    inspector.classList.remove('v3-inspector-enter');
    inspectorBody.classList.remove('v3-inspector-tab-enter');
  }
  document.getElementById('content').innerHTML = investigationView(animateInspector);
  if (keepInspector) {
    document.querySelector('.v3-entity-inspector')?.replaceWith(inspector);
    inspectorBody.scrollTop = inspectorScroll;
    v3GraphUpdatePinNotice();
    inspectorFocus?.focus({preventScroll:true});
  }
  v3GraphRestoreFocus(focus);
  window.scrollTo(0, top);
}

function v3GraphReplaceInspector(animate = false) {
  const inspector = document.querySelector('.v3-entity-inspector');
  if (!inspector) return;
  const top = inspector.querySelector('.v3-inspector-tabpanel')?.scrollTop || 0;
  const focus = v3GraphRememberFocus();
  inspector.outerHTML = v3GraphInspector(animate);
  if (!animate) {
    const body = document.getElementById('v3-inspector-tabpanel');
    if (body) body.scrollTop = top;
  }
  v3GraphRestoreFocus(focus);
}

function v3GraphPinNotice() {
  if (!v3GraphPinned || selected === v3GraphPinned) return '';
  return `<div class="v3-pin-notice"><p>Seleccionada: <b>${esc(v3GraphSelection().name)}</b></p><button onclick="v3GraphFollowSelection()">Mostrar selección</button></div>`;
}

function v3GraphUpdatePinNotice() {
  const inspector = document.querySelector('.v3-entity-inspector');
  const pinButton = inspector?.querySelector('.v3-pin-button');
  if (pinButton) {
    pinButton.classList.toggle('is-pinned', Boolean(v3GraphPinned));
    pinButton.setAttribute('aria-pressed', String(Boolean(v3GraphPinned)));
    pinButton.setAttribute('aria-label', v3GraphPinned ? 'Desfijar inspector' : 'Fijar entidad en el inspector');
    if (pinButton.lastChild?.nodeType === 3) pinButton.lastChild.textContent = v3GraphPinned ? 'Fijado' : 'Fijar';
  }
  const notice = inspector?.querySelector('.v3-pin-notice');
  if (!v3GraphPinned || selected === v3GraphPinned) { notice?.remove(); return; }
  if (notice) {
    const name = notice.querySelector('b');
    if (name) name.textContent = v3GraphSelection().name;
  } else inspector?.querySelector('.v3-entity-id-row')?.insertAdjacentHTML('afterend', v3GraphPinNotice());
}

function v3GraphUpdateSelection() {
  for (const node of document.querySelectorAll('[data-v3-node]')) {
    const active = node.getAttribute('data-v3-node') === selected;
    node.classList.toggle('is-selected', active);
    node.setAttribute('aria-pressed', String(active));
  }
  let order = 0;
  for (const edge of document.querySelectorAll('[data-v3-edge]')) {
    const relevant = edge.dataset.v3Source === selected || edge.dataset.v3Target === selected;
    edge.classList.toggle('v3-edge-relevant', relevant);
    edge.classList.toggle('v3-edge-muted', !relevant);
    edge.style.setProperty('--v3-edge-delay', (relevant ? order++ * 70 : 0) + 'ms');
  }
}

function v3GraphAnimateSelection() {
  const svg = document.querySelector('.v3-graph-svg');
  if (!svg) return;
  svg.classList.remove('v3-selection-motion');
  void svg.getBoundingClientRect().width;
  svg.classList.add('v3-selection-motion');
}

function v3GraphOpenFiltered(filter = 'all', entityId) {
  v3GraphFilter = v3GraphFilters.some(([key]) => key === filter) ? filter : 'all';
  v3GraphDepth = 0;
  if (assets.some(a => a.id === entityId)) selected = entityId;
  show('graph');
}

function v3GraphSetFilter(filter) {
  if (!v3GraphFilters.some(([key]) => key === filter)) return;
  v3GraphFilter = filter;
  v3GraphRefresh();
  document.getElementById('v3-graph-filter-' + filter)?.focus();
}

function v3GraphSetDepth(value) {
  v3GraphDepth = Math.max(0, Math.min(3, Number(value) || 0));
  v3GraphRefresh();
  document.getElementById('v3-graph-depth')?.focus();
}

function v3InspectNode(id, replacePinned = false) {
  if (!assets.some(a => a.id === id)) return;
  const previousInspected = v3GraphInspected().id;
  const previousSelection = selected;
  const fromInspector = Boolean(document.activeElement?.closest?.('.v3-entity-inspector'));
  selected = id;
  if (replacePinned && v3GraphPinned) v3GraphPinned = id;
  const inspectorChanged = previousInspected !== v3GraphInspected().id;
  if (inspectorChanged) v3GraphInspectorTab = 'summary';
  const canUpdateCanvas = page === 'graph' && !v3GraphDepth &&
    document.querySelector('.v3-graph-svg') && !document.querySelector('.v3-selection-outside') &&
    v3GraphVisible().some(a => a.id === selected);
  if (canUpdateCanvas) {
    v3GraphUpdateSelection();
    if (inspectorChanged) v3GraphReplaceInspector(true);
    else if (v3GraphPinned) v3GraphUpdatePinNotice();
  } else v3GraphRefresh(inspectorChanged);
  if (previousSelection !== selected) v3GraphAnimateSelection();
  if (fromInspector && inspectorChanged) document.querySelector('.v3-entity-head h3')?.focus({preventScroll:true});
}

function v3GraphRevealSelected() { v3GraphFilter = 'all'; v3GraphDepth = 0; v3GraphRefresh(); }

function v3GraphPin() {
  const previous = v3GraphInspected().id;
  v3GraphPinned = v3GraphPinned ? null : selected;
  const changed = previous !== v3GraphInspected().id;
  if (changed) v3GraphInspectorTab = 'summary';
  v3GraphRefresh(changed);
}

function v3GraphFollowSelection() {
  v3GraphPinned = null; v3GraphInspectorTab = 'summary';
  v3GraphRefresh(true);
  document.querySelector('.v3-entity-head h3')?.focus({preventScroll:true});
}

function v3GraphSetTab(tab) {
  if (!v3GraphTabs.some(([id]) => id === tab)) return;
  if (tab === v3GraphInspectorTab) return;
  v3GraphInspectorTab = tab;
  const body = document.getElementById('v3-inspector-tabpanel'), entity = v3GraphInspected();
  if (!body) { v3GraphRefresh(); return; }
  for (const [key] of v3GraphTabs) {
    const button = document.getElementById('v3-inspector-tab-' + key);
    button?.setAttribute('aria-selected', String(tab === key));
    if (button) button.tabIndex = tab === key ? 0 : -1;
  }
  body.setAttribute('aria-labelledby', 'v3-inspector-tab-' + tab);
  body.innerHTML = v3GraphInspectorBody(entity, tab);
  body.scrollTop = 0;
  body.classList.remove('v3-inspector-tab-enter');
  void body.getBoundingClientRect().width;
  body.classList.add('v3-inspector-tab-enter');
  document.getElementById('v3-inspector-tab-' + tab)?.focus({preventScroll:true});
}

function v3GraphTabKey(event, tab) {
  const keys = ['ArrowRight','ArrowLeft','Home','End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const index = v3GraphTabs.findIndex(([id]) => id === tab);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? v3GraphTabs.length - 1 :
    (index + (event.key === 'ArrowRight' ? 1 : -1) + v3GraphTabs.length) % v3GraphTabs.length;
  v3GraphSetTab(v3GraphTabs[next][0]);
}

async function v3GraphCopyId() {
  const id = v3GraphInspected().id;
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(id); notify('Identificador copiado: ' + id); return; }
  } catch (_) {}
  const field = document.getElementById('v3-entity-id');
  field?.focus(); field?.select();
  notify('Identificador seleccionado. Usa Ctrl+C o el menú Copiar.');
}

function v3GraphZoom(delta) {
  if (!delta) { v3GraphScale = 1; v3GraphPan = { x: 0, y: 0 }; }
  else v3GraphScale = Math.max(.6, Math.min(1.8, Math.round((v3GraphScale + delta) * 10) / 10));
  const layer = document.getElementById('v3-graph-layer');
  if (layer) layer.setAttribute('transform', v3GraphTransform());
  const label = document.getElementById('v3-graph-zoom-reset');
  if (label) label.textContent = Math.round(v3GraphScale * 100) + '%';
}

function v3GraphPanStart(event) {
  if (event.target.closest('[data-v3-node]') || event.button !== 0) return;
  const svg = event.currentTarget;
  const bounds = svg.getBoundingClientRect();
  v3GraphDrag = { id:event.pointerId, x:event.clientX, y:event.clientY, px:v3GraphPan.x, py:v3GraphPan.y, factor:Math.max(780 / bounds.width, 550 / bounds.height) };
  svg.setPointerCapture?.(event.pointerId);
}

function v3GraphPanMove(event) {
  if (!v3GraphDrag || event.pointerId !== v3GraphDrag.id) return;
  v3GraphPan.x = v3GraphDrag.px + (event.clientX - v3GraphDrag.x) * v3GraphDrag.factor;
  v3GraphPan.y = v3GraphDrag.py + (event.clientY - v3GraphDrag.y) * v3GraphDrag.factor;
  document.getElementById('v3-graph-layer')?.setAttribute('transform', v3GraphTransform());
}

function v3GraphPanEnd(event) {
  if (!v3GraphDrag || event.pointerId !== v3GraphDrag.id) return;
  v3GraphDrag = null;
  if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
}

function v3GraphTransform() { return `translate(${390 + v3GraphPan.x} ${275 + v3GraphPan.y}) scale(${v3GraphScale}) translate(-390 -275)`; }

function v3GraphIcon(key, x, y, size=24) {
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[key] || iconPaths.graph}</svg>`;
}

function v3GraphCanvas(visible) {
  if (!visible.length) return `<div class="v3-graph-empty">${ico('graph')}<h3>${v3GraphFilter === 'path' && state.verified ? 'La ruta está interrumpida' : 'No hay entidades con estos filtros'}</h3><p>${v3GraphFilter === 'path' && state.verified ? 'La verificación retiró el permiso de lectura del modelo. Puedes explorar las relaciones restantes.' : 'Amplía el alcance o cambia el tipo de entidad.'}</p><button onclick="v3GraphRevealSelected()">Mostrar todo el modelo</button></div>`;
  const coords = {'A-01':[110,100],'A-02':[390,100],'A-03':[670,100],'A-04':[670,300],'A-05':[390,300],'A-06':[110,300],'A-07':[390,475]};
  const visual = {'Exposición':['globe','#6dcbd6'],'API':['api','#6ab9ed'],'Aplicación':['assets','#99a5e9'],'Identidad':['identities','#b5a0ef'],'Rol':['key','#dfbd7e'],'Datos':['data','#ef8fa2']};
  const ids = new Set(visible.map(a => a.id));
  const route = new Set(paths().flat());
  const links = activeEdges().filter(e => ids.has(e[0]) && ids.has(e[1]));
  let focusOrder = 0;
  const edgesMarkup = links.map((e, edgeIndex) => {
    const [x,y] = coords[e[0]], [tx,ty] = coords[e[1]];
    const vertical = x === tx, dx = Math.sign(tx-x), dy = Math.sign(ty-y);
    const sx = x + dx*92, sy = y+dy*38, ex = tx-dx*100, ey = ty-dy*45;
    const active = route.has(e[0]) && route.has(e[1]);
    const relevant = e[0] === selected || e[1] === selected;
    const delay = relevant ? focusOrder++ * 70 : 0;
    const labelX = (x+tx)/2+(vertical?-17:0), labelY = (y+ty)/2+(vertical?0:-12);
    const packets = [0, 1].map(packet => `<g class="v5-edge-packet" style="--v5-packet-delay:${-edgeIndex * 480 - packet * 1700}ms"><circle class="v5-packet-bloom" r="8"/><circle class="v5-packet-core" r="3"/><circle class="v5-packet-center" r="1.2"/></g>`).join('');
    return `<g data-v3-edge="${e[0]}-${e[1]}" data-v3-source="${e[0]}" data-v3-target="${e[1]}" class="v3-graph-edge ${active?'v3-edge-risk':''} ${relevant?'v3-edge-relevant':'v3-edge-muted'}" style="--v3-edge-delay:${delay}ms;--v5-travel-x:${ex-sx}px;--v5-travel-y:${ey-sy}px"><line class="v5-edge-aura" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" aria-hidden="true"/><line class="v3-edge-base-line" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" marker-end="url(#v3-${active?'risk':'context'}-arrow)"/><line class="v3-edge-focus-line" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" pathLength="1" marker-end="url(#v3-focus-arrow)" aria-hidden="true"/><line class="v4-edge-flow" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" aria-hidden="true"/><g class="v5-edge-packets" transform="translate(${sx} ${sy})" aria-hidden="true">${packets}</g><text x="${labelX}" y="${labelY}" text-anchor="${vertical?'end':'middle'}">${esc(e[2])}</text></g>`;
  }).join('');
  const nodesMarkup = visible.map((a, nodeIndex) => {
    const [x,y]=coords[a.id], [icon,color]=visual[a.type];
    const isSelected = selected===a.id, isPinned = v3GraphPinned===a.id;
    const connected = links.some(e => e[0] === a.id || e[1] === a.id);
    return `<g class="v3-graph-node ${isSelected?'is-selected':''} ${a.critical==='Crítica'?'is-critical':''}" data-v3-node="${a.id}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-pressed="${isSelected}" aria-label="Inspeccionar ${esc(a.name)}, ${esc(a.type)}" onclick="v3InspectNode('${a.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();v3InspectNode('${a.id}')}" style="--v3-entity-color:${color};--v5-node-delay:${-nodeIndex * 650}ms"><title>${esc(a.name)} · ${esc(a.type)} · Criticidad ${esc(a.critical)}</title><rect class="v4-node-halo" x="-94" y="-39" width="188" height="78" rx="12" aria-hidden="true"/><rect class="v3-node-surface" x="-91" y="-36" width="182" height="72" rx="10"/><path class="v5-node-accent" d="M-73-35H-40" aria-hidden="true"/>${connected?'<circle class="v5-node-signal" cx="-63.5" cy="-7.5" r="18" aria-hidden="true"/>':''}<rect class="v3-node-icon-bg" x="-79" y="-23" width="31" height="31" rx="7"/>${v3GraphIcon(icon,-74,-18,21)}<text class="v3-node-type" x="-38" y="-9">${esc(a.type)}</text><text class="v3-node-name" x="-79" y="25">${esc(a.name)}</text><text class="v3-node-id" x="78" y="-13" text-anchor="end">${a.id}</text><circle cx="84" cy="-29" r="4" class="v3-node-selected-dot"/>${isPinned?'<text class="v3-node-pin" x="78" y="23" text-anchor="end">●</text>':''}</g>`;
  }).join('');
  return `<svg class="v3-graph-svg" viewBox="0 0 780 550" role="group" aria-label="Grafo interactivo: ${visible.length} entidades y ${links.length} relaciones visibles" onpointerdown="v3GraphPanStart(event)" onpointermove="v3GraphPanMove(event)" onpointerup="v3GraphPanEnd(event)" onpointercancel="v3GraphPanEnd(event)"><defs><pattern id="v3-graph-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="var(--v3-grid-dot)"/></pattern><marker id="v3-risk-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="var(--v3-risk)" stroke-width="1.2"/></marker><marker id="v3-focus-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="var(--v3-selected)" stroke-width="1.2"/></marker><marker id="v3-context-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="var(--v3-context)" stroke-width="1.2"/></marker></defs><rect width="780" height="550" fill="url(#v3-graph-dot-grid)"/><g id="v3-graph-layer" transform="${v3GraphTransform()}">${edgesMarkup}${nodesMarkup}</g></svg>`;
}

function v3GraphEvidence(a) {
  const records = [{kind:'Inventario',title:a.name,source:a.source,detail:`${a.type} · Responsable: ${a.owner} · Criticidad: ${a.critical}`}];
  for (const f of findings.filter(f=>f[2]===a.name)) records.push({kind:'Hallazgo '+f[0],title:f[1],source:f[5],detail:`Severidad: ${f[3]} · Prioridad contextual: ${prioritized(f)}`});
  for (const e of activeEdges().filter(e=>e[0]===a.id||e[1]===a.id)) records.push({kind:'Relación',title:`${assets.find(n=>n.id===e[0]).name} · ${e[2]} · ${assets.find(n=>n.id===e[1]).name}`,source:e[3],detail:'Relación definida en el conjunto de demostración.'});
  return records;
}

function v3GraphInspectorSummary(a) {
  const localFindings = findings.filter(f=>f[2]===a.name);
  const related = activeEdges().filter(e=>e[0]===a.id||e[1]===a.id);
  return `<dl class="v3-entity-facts"><div><dt>Responsable</dt><dd>${esc(a.owner)}</dd></div><div><dt>Criticidad</dt><dd>${sev(a.critical)}</dd></div><div><dt>Fuente</dt><dd>${esc(a.source)}</dd></div><div><dt>Relaciones activas</dt><dd>${related.length}</dd></div></dl><div class="v3-inspector-section-head"><h4>Hallazgos relacionados</h4><span>${localFindings.length}</span></div>${localFindings.map(f=>`<button class="v3-entity-finding" onclick="${typeof openFinding==='function'?'openFinding':'cloudOpenFinding'}('${f[0]}')"><span>${sev(prioritized(f))}<small>${f[0]}</small></span><b>${esc(f[1])}</b><small>${esc(f[5])}</small></button>`).join('')||'<p class="v3-inspector-empty">No hay hallazgos asociados a esta entidad.</p>'}<div class="v3-entity-context"><span>${ico('graph')}</span><p>${a.id==='A-07'?'Esta entidad está aislada en el modelo actual.':state.verified&&['A-05','A-06'].includes(a.id)?'La verificación interrumpió la relación de lectura entre el rol y el destino crítico.':v3GraphRouteContains(a.id)?'Esta entidad forma parte de la ruta activa AP-001. Consulta la evidencia antes de decidir.':'No forma parte de una ruta activa al destino crítico.'}</p></div>`;
}

function v3GraphRouteContains(id) { return paths().some(route=>route.includes(id)); }

function v3GraphInspectorEvidence(a) {
  return `<div class="v3-evidence-intro"><b>${v3GraphEvidence(a).length} registros de evidencia</b><p>Fuentes del escenario de demostración.</p></div>${v3GraphEvidence(a).map((item,i)=>`<details class="v3-evidence-record" ${i===0?'open':''}><summary><span>${ico(item.kind.startsWith('Hallazgo')?'findings':item.kind==='Relación'?'graph':'assets')}</span><div><b>${esc(item.kind)}</b><small>${esc(item.source)}</small></div><i aria-hidden="true">+</i></summary><div class="v3-evidence-detail"><strong>${esc(item.title)}</strong><p>${esc(item.detail)}</p><span class="v3-demo-label">Evidencia de demo</span></div></details>`).join('')}`;
}

function v3GraphInspectorRelations(a) {
  const relations=activeEdges().filter(e=>e[0]===a.id||e[1]===a.id);
  return `<div class="v3-evidence-intro"><b>${relations.length} relaciones activas</b><p>Cada conexión conserva su fuente.</p></div>${relations.map(e=>{const outgoing=e[0]===a.id, other=assets.find(n=>n.id===(outgoing?e[1]:e[0]));return `<button class="v3-related-entity" onclick="v3InspectNode('${other.id}',true)"><span class="v3-related-icon">${ico((nodeStyle[other.type]||['graph'])[0])}</span><span><small>${outgoing?'Salida':'Entrada'} · ${esc(e[2])}</small><b>${esc(other.name)}</b><small>${esc(e[3])}</small></span></button>`}).join('')||'<p class="v3-inspector-empty">No hay relaciones activas para esta entidad.</p>'}`;
}

function v3GraphInspectorHistory() {
  return `<div class="v3-evidence-intro"><b>Actividad del escenario</b><p>Registro local de revisión y remediación.</p></div><div class="v3-entity-history">${state.logs.slice(0,8).map(l=>{const date=new Date(l.time);const when=Number.isNaN(date.getTime())?l.time:date.toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'});return `<article><i aria-hidden="true"></i><div><b>${esc(typeof auditTitle==='function'?auditTitle(l.event):l.event)}</b><p>${esc(l.detail)}</p><time datetime="${esc(l.time)}">${esc(when)}</time></div></article>`}).join('')}</div><button class="v3-inspector-log-link" onclick="show('audit')">Abrir registro completo</button>`;
}

function v3GraphInspectorBody(a, tab) {
  return tab==='evidence'?v3GraphInspectorEvidence(a):tab==='relations'?v3GraphInspectorRelations(a):tab==='history'?v3GraphInspectorHistory():v3GraphInspectorSummary(a);
}

function v3GraphInspector(animate = false) {
  const a=v3GraphInspected(), [icon,color]=nodeStyle[a.type]||['graph','#6ac8ed'];
  const tab=v3GraphInspectorTab;
  const body=v3GraphInspectorBody(a, tab);
  return `<aside class="v3-entity-inspector ${animate?'v3-inspector-enter':''}" aria-label="Inspector contextual de entidad"><div class="v3-inspector-topline"><span>CONTEXT INSPECTOR</span><button id="v3-pin-inspector" class="v3-pin-button ${v3GraphPinned?'is-pinned':''}" aria-pressed="${Boolean(v3GraphPinned)}" onclick="v3GraphPin()" aria-label="${v3GraphPinned?'Desfijar inspector':'Fijar entidad en el inspector'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m8 3 8 0-1 6 4 4v2H5v-2l4-4-1-6Zm4 12v7"/></svg>${v3GraphPinned?'Fijado':'Fijar'}</button></div><div class="v3-entity-head"><span class="v3-entity-avatar" style="--v3-entity-color:${color}">${ico(icon)}</span><div><small>${esc(a.type)}</small><h3 tabindex="-1">${esc(a.name)}</h3></div></div><div class="v3-entity-id-row"><label for="v3-entity-id">ID</label><input id="v3-entity-id" readonly value="${a.id}" aria-label="Identificador de la entidad"><button onclick="v3GraphCopyId()" aria-label="Copiar identificador ${a.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>Copiar</button><span class="v3-demo-label">Demo</span></div>${v3GraphPinNotice()}<div class="v3-inspector-tabs" role="tablist" aria-label="Información de la entidad">${v3GraphTabs.map(([key,label])=>`<button id="v3-inspector-tab-${key}" role="tab" aria-selected="${tab===key}" aria-controls="v3-inspector-tabpanel" tabindex="${tab===key?0:-1}" onclick="v3GraphSetTab('${key}')" onkeydown="v3GraphTabKey(event,'${key}')">${label}</button>`).join('')}</div><div class="v3-inspector-tabpanel" id="v3-inspector-tabpanel" role="tabpanel" aria-labelledby="v3-inspector-tab-${tab}" tabindex="0">${body}</div><div class="v3-inspector-actions"><button class="primary" onclick="show('decisions')">Revisar decisión HITL</button><button onclick="show('simulation')">Simular cambio</button></div></aside>`;
}

function investigationView(animateInspector = true) {
  const visible=v3GraphVisible(), ids=new Set(visible.map(a=>a.id));
  const linkCount=activeEdges().filter(e=>ids.has(e[0])&&ids.has(e[1])).length;
  const selection=v3GraphSelection();
  return `<section class="v3-investigation"><div class="v3-investigation-heading"><div><span class="v3-section-kicker">INVESTIGATION WORKSPACE</span><h2>Security Context Graph</h2><p>Conecta entidades, revisa la evidencia y decide con contexto.</p></div><button class="v3-case-pill" onclick="show('paths')"><span class="${paths().length?'red':'green'}">${ico('paths')}</span><span>AP-001 <small>${paths().length?'Ruta crítica activa':'Ruta interrumpida'}</small></span></button></div>${v3FindingGraphBanner()}<div class="v3-graph-workspace"><div class="v3-graph-main"><section class="v3-graph-card"><div class="v3-graph-topline"><div><b>Andina Pay</b><span>Modelo de demostración</span></div><span class="v3-graph-count">${visible.length} / ${assets.length} entidades</span></div><div class="v3-graph-filters" role="group" aria-label="Filtrar entidades del grafo">${v3GraphFilters.map(([key,label])=>`<button id="v3-graph-filter-${key}" class="${v3GraphFilter===key?'active':''}" aria-pressed="${v3GraphFilter===key}" onclick="v3GraphSetFilter('${key}')">${label}</button>`).join('')}</div><div class="v3-graph-toolbar"><label for="v3-graph-depth">Alcance<select id="v3-graph-depth" onchange="v3GraphSetDepth(this.value)" aria-label="Profundidad desde la entidad seleccionada">${[[0,'Todo el modelo'],[1,'1 salto'],[2,'2 saltos'],[3,'3 saltos']].map(([n,label])=>`<option value="${n}" ${v3GraphDepth===n?'selected':''}>${label}</option>`).join('')}</select></label><div class="v3-graph-zoom" role="group" aria-label="Zoom del grafo"><button id="v3-graph-zoom-out" onclick="v3GraphZoom(-.2)" aria-label="Alejar grafo">−</button><button id="v3-graph-zoom-reset" onclick="v3GraphZoom(0)" aria-label="Recentrar grafo y restablecer zoom">${Math.round(v3GraphScale*100)}%</button><button id="v3-graph-zoom-in" onclick="v3GraphZoom(.2)" aria-label="Acercar grafo">+</button></div></div>${v3GraphDepth?`<div class="v3-scope-caption">Hasta ${v3GraphDepth} ${v3GraphDepth===1?'salto':'saltos'} desde <b>${esc(selection.name)}</b></div>`:''}${!ids.has(selected)&&visible.length?'<div class="v3-selection-outside">La selección está fuera del filtro. <button onclick="v3GraphRevealSelected()">Mostrarla en el grafo</button></div>':''}<div class="v3-graph-viewport">${v3GraphCanvas(visible)}</div><div class="v3-graph-legend"><span><i class="v3-legend-risk"></i>Ruta activa</span><span><i class="v3-legend-context"></i>Relación del modelo</span><span><i class="v3-legend-selection"></i>Selección</span><span class="v4-flow-label" title="Representación animada de las relaciones del modelo; no muestra tráfico real."><i aria-hidden="true"></i>Flujo visual · Demo</span><span>${linkCount} relaciones visibles</span></div><div class="v3-graph-hint">Arrastra el lienzo para desplazarlo. Selecciona una entidad para destacar sus relaciones e inspeccionarla.</div></section><section class="v3-route-evidence"><span class="v3-route-evidence-icon">${ico('remediation')}</span><div><h3>De la evidencia a la decisión</h3><p>${state.verified?'El permiso de lectura fue retirado del modelo. Consulta el resultado y su historial.':'La ruta conecta exposición pública, una aplicación y permisos IAM con datos críticos.'}</p></div><button onclick="show('decisions')">Revisar AP-001</button></section></div>${v3GraphInspector(animateInspector)}</div></section>`;
}

function selectNode(id){
  if(!assets.some(a=>a.id===id))return;
  if(typeof v3InspectNode==='function'){v3InspectNode(id);return;}
  selected=id;show('graph');
}
