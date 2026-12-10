document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('app').style.display==='grid'){e.preventDefault();searchOpen()}if(e.key==='Escape'&&!$('search-layer').classList.contains('hidden'))searchClose()});

let v3CommandResults = [], v3CommandActive = -1;

function v3SearchNorm(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function v3ParseSearch(raw) {
  const input = String(raw || '').slice(0, 300), tokens = [], fields = {};
  const aliases = { fuente:'source', source:'source', severidad:'severity', severity:'severity', prioridad:'priority', priority:'priority', tipo:'type', type:'type', exposure:'exposure', exposicion:'exposure', estado:'status', status:'status' };
  const rest = input.replace(/(?:^|\s)(source|fuente|severity|severidad|priority|prioridad|type|tipo|exposure|exposicion|estado|status):(?:"([^"]*)"|'([^']*)'|(\S+))/gi, (whole, key, quoted, single, bare) => {
    const field = aliases[key.toLowerCase()], value = quoted ?? single ?? bare ?? '';
    fields[field] = v3SearchNorm(value); tokens.push({ field, value, raw:whole.trim() });
    return ' ';
  });
  return { input, fields, tokens, text:rest.replace(/\s+/g, ' ').trim(), terms:v3SearchNorm(rest).split(/\s+/).filter(Boolean) };
}

function v3SeverityValue(value) {
  const v = v3SearchNorm(value);
  return ({ critical:'critica', critico:'critica', critica:'critica', high:'alta', alto:'alta', alta:'alta', medium:'media', medio:'media', media:'media', low:'baja', bajo:'baja', baja:'baja', resolved:'resuelto', resuelta:'resuelto', resuelto:'resuelto' })[v] || v;
}

function v3IsPublicAsset(asset) {
  if (!asset) return false;
  return asset.type === 'Exposición' || activeEdges().some(e => e[1] === asset.id && assets.some(a => a.id === e[0] && a.type === 'Exposición'));
}

function v3MatchesType(asset, value) {
  if (!value) return true;
  if (!asset) return false;
  const type = v3SearchNorm(asset.type), v = v3SearchNorm(value);
  if (['iam','identity','identidad','identidades','role','roles'].includes(v)) return ['identidad','rol'].includes(type);
  if (v === 'cloud') return v3SearchNorm(asset.source).includes('aws');
  if (['application','app','aplicaciones'].includes(v)) return type === 'aplicacion';
  if (['data','datos','database'].includes(v)) return type === 'datos';
  if (['exposed','public','expuestos','exposicion'].includes(v)) return v3IsPublicAsset(asset);
  return type.includes(v);
}

function v3MatchesFinding(finding, parsed) {
  const p = typeof parsed === 'string' ? v3ParseSearch(parsed) : parsed;
  const a = assets.find(item => item.name === finding[2]), f = p.fields;
  if (f.source && !v3SearchNorm(finding[5]).includes(f.source)) return false;
  if (f.severity && v3SeverityValue(finding[3]) !== v3SeverityValue(f.severity)) return false;
  if (f.priority && v3SeverityValue(prioritized(finding)) !== v3SeverityValue(f.priority)) return false;
  if (!v3MatchesType(a, f.type)) return false;
  if (f.exposure && (['public','publica','publico','internet','true'].includes(f.exposure) ? !v3IsPublicAsset(a) : true)) return false;
  if (f.status) {
    const resolved = prioritized(finding) === 'Resuelto';
    if (['open','abierto','abiertos'].includes(f.status) ? resolved : ['resolved','resuelto','resueltos'].includes(f.status) ? !resolved : true) return false;
  }
  const corpus = v3SearchNorm([...finding, prioritized(finding), a?.type || ''].join(' '));
  return p.terms.every(term => corpus.includes(term));
}

function v3MatchesAsset(asset, parsed) {
  const p = typeof parsed === 'string' ? v3ParseSearch(parsed) : parsed, f = p.fields;
  if (f.source && !v3SearchNorm(asset.source).includes(f.source)) return false;
  if (f.severity && v3SeverityValue(asset.critical) !== v3SeverityValue(f.severity)) return false;
  if (f.priority && !findings.some(item => item[2] === asset.name && v3SeverityValue(prioritized(item)) === v3SeverityValue(f.priority))) return false;
  if (!v3MatchesType(asset, f.type)) return false;
  if (f.exposure && (['public','publica','publico','internet','true'].includes(f.exposure) ? !v3IsPublicAsset(asset) : true)) return false;
  if (f.status && !findings.some(item => item[2] === asset.name && v3MatchesFinding(item, { fields:{status:f.status}, terms:[] }))) return false;
  const corpus = v3SearchNorm([asset.id, asset.name, asset.type, asset.owner, asset.source, asset.critical].join(' '));
  return p.terms.every(term => corpus.includes(term));
}

function v3CommandCatalog() {
  const views = nav.flatMap(group => group[1]).map(([id, , label]) => ({ key:'view:'+id, kind:'view', id, title:label, detail:'Abrir vista', group:'Vistas', icon:id }));
  const entities = assets.map(a => ({ key:'asset:'+a.id, kind:'asset', id:a.id, title:a.name, detail:`${a.type} · ${a.source}`, group:'Activos', icon:nodeStyle[a.type]?.[0] || 'assets', asset:a }));
  const issues = findings.map(f => ({ key:'finding:'+f[0], kind:'finding', id:f[0], title:f[1], detail:`${f[0]} · ${prioritized(f)} · ${f[2]}`, group:'Hallazgos', icon:'findings', finding:f }));
  const commands = [
    { key:'action:review', kind:'view', id:'decisions', title:'Revisar una decisión HITL', detail:'Aprobar, rechazar o pedir evidencia', group:'Acciones', icon:'remediation' },
    { key:'action:simulate', kind:'view', id:'simulation', title:'Simular una remediación', detail:'Comparar escenarios sin aplicar cambios', group:'Acciones', icon:'graph' },
    { key:'query:critical', kind:'query', id:'priority:critical', title:'Investigar hallazgos críticos', detail:'Prioridad contextual crítica', group:'Acciones', icon:'findings' }
  ];
  return [...commands, ...views, ...entities, ...issues];
}

function v3RecentCommands(catalog) {
  const stored = v3ReadLocal('pacifics-v3-recent-commands', []);
  if (!Array.isArray(stored)) return [];
  return stored.slice(0, 4).map(item => {
    const exact = catalog.find(c => c.key === item?.key);
    if (exact) return { ...exact, group:'Recientes' };
    if (item?.kind === 'query' && typeof item.id === 'string' && item.id.length <= 300) return { key:'query:'+item.id, kind:'query', id:item.id, title:item.id, detail:'Vista de hallazgos', icon:'search', group:'Recientes' };
    return null;
  }).filter(Boolean);
}

function v3RecordCommand(item) {
  const previous = v3ReadLocal('pacifics-v3-recent-commands', []);
  const recent = Array.isArray(previous) ? previous.filter(x => x?.key !== item.key) : [];
  v3WriteLocal('pacifics-v3-recent-commands', [{ key:item.key, kind:item.kind, id:item.id }, ...recent].slice(0, 8));
}

function v3BuildCommandResults(query) {
  const parsed = v3ParseSearch(query), catalog = v3CommandCatalog();
  if (parsed.tokens.length) {
    const matches = catalog.filter(item => item.kind === 'asset' ? v3MatchesAsset(item.asset, parsed) : item.kind === 'finding' ? v3MatchesFinding(item.finding, parsed) : false);
    const count = findings.filter(f => v3MatchesFinding(f, parsed)).length;
    return [{ key:'query:'+query, kind:'query', id:query, title:'Abrir hallazgos con estos filtros', detail:`${count} de ${findings.length} hallazgos · Consulta local`, group:'Vista filtrada', icon:'search' }, ...matches].slice(0, 18);
  }
  if (parsed.text) return catalog.filter(item => parsed.terms.every(term => v3SearchNorm(item.title+' '+item.detail+' '+item.id).includes(term))).slice(0, 18);
  const recent = v3RecentCommands(catalog), used = new Set(recent.map(item => item.key));
  const preferred = catalog.filter(item => item.group === 'Acciones' || item.kind === 'view' && ['overview','cloud','graph','decisions','simulation'].includes(item.id));
  return [...recent, ...preferred.filter(item => !used.has(item.key))].slice(0, 12);
}

function searchOpen() {
  $('search-layer').classList.remove('hidden');
  const input = $('global-search'); input.value = '';
  input.placeholder = 'Buscar o escribir source:aws priority:critical';
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', 'v3-command-list');
  input.setAttribute('aria-label', 'Buscar activos, hallazgos, vistas y acciones');
  searchRender(''); input.focus();
  const hint = document.querySelector('#search-layer .search-hint');
  if (hint) hint.textContent = '↑ ↓ Seleccionar · Enter Abrir · Esc Cerrar · Consulta local sobre la demo';
}

function searchClose() {
  $('search-layer').classList.add('hidden'); $('global-search').setAttribute('aria-expanded', 'false');
  $('search-label')?.closest('button')?.focus();
}

function searchRender(query) {
  const items = v3BuildCommandResults(query), groupNames = [...new Set(items.map(item => item.group))];
  v3CommandResults = groupNames.flatMap(group => items.filter(item => item.group === group));
  v3CommandActive = v3CommandResults.length ? 0 : -1;
  let index = 0;
  const groups = groupNames.map(group => `<div class="v3-command-group" role="group" aria-label="${esc(group)}"><div class="v3-command-group-title" role="presentation">${esc(group)}</div>${v3CommandResults.filter(item => item.group === group).map(item => {
    const n = index++;
    return `<button type="button" id="v3-command-result-${n}" class="v3-command-result ${n===0?'active':''}" role="option" aria-selected="${n===0}" tabindex="-1" onmouseenter="v3SelectCommand(${n})" onclick="v3RunCommand(${n})"><span class="v3-command-icon">${ico(item.icon)}</span><span class="v3-command-copy"><b>${esc(item.title)}</b><small>${esc(item.detail)}</small></span><span class="v3-command-enter" aria-hidden="true">↵</span></button>`;
  }).join('')}</div>`).join('');
  $('search-results').innerHTML = `<div class="v3-command-top"><div><strong>Command Center</strong><span>Buscar, investigar y navegar</span></div><button type="button" class="v3-command-close" onclick="searchClose()" aria-label="Cerrar búsqueda">×</button></div><div class="v3-command-shortcuts" aria-label="Filtros rápidos">${[['Críticos','priority:critical'],['AWS','source:aws'],['IAM','type:iam'],['Expuestos','exposure:public']].map(([label,q])=>`<button type="button" onclick="v3CommandQuery('${q}')">${label}</button>`).join('')}</div><div id="v3-command-list" role="listbox" aria-label="Resultados de búsqueda">${groups || '<div class="v3-command-empty"><b>No encontramos coincidencias.</b><p>Prueba con un nombre, F-002 o un filtro como source:aws.</p></div>'}</div><div class="v3-command-syntax"><code>source:</code> fuente <code>type:</code> entidad <code>priority:</code> prioridad <span>${v3CommandResults.length} resultados</span></div>`;
  $('global-search').setAttribute('aria-activedescendant', v3CommandActive >= 0 ? 'v3-command-result-'+v3CommandActive : '');
}

function v3CommandQuery(query) { $('global-search').value = query; searchRender(query); $('global-search').focus(); }

function v3SelectCommand(index) {
  if (!v3CommandResults.length) return;
  v3CommandActive = (index + v3CommandResults.length) % v3CommandResults.length;
  document.querySelectorAll('.v3-command-result').forEach((button, n) => { button.classList.toggle('active', n === v3CommandActive); button.setAttribute('aria-selected', String(n === v3CommandActive)); });
  $('global-search').setAttribute('aria-activedescendant', 'v3-command-result-'+v3CommandActive);
  $('v3-command-result-'+v3CommandActive)?.scrollIntoView?.({ block:'nearest' });
}

function v3RunCommand(index) {
  const item = v3CommandResults[index]; if (!item) return;
  v3RecordCommand(item); searchClose();
  if (item.kind === 'query') v3OpenFindingQuery(item.id);
  else if (item.kind === 'finding') v3OpenFindingQuery(item.id);
  else if (item.kind === 'asset') selectNode(item.id);
  else show(item.id);
}

function v3CommandKeydown(event) {
  if ($('search-layer').classList.contains('hidden')) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault(); event.stopImmediatePropagation(); v3SelectCommand(v3CommandActive + (event.key==='ArrowDown'?1:-1));
  } else if (event.key === 'Enter' && event.target === $('global-search')) {
    event.preventDefault(); event.stopImmediatePropagation(); if (v3CommandActive >= 0) v3RunCommand(v3CommandActive);
  } else if (event.key === 'Escape') {
    event.preventDefault(); event.stopImmediatePropagation(); searchClose();
  } else if (event.key === 'Tab') {
    const focusable = [...document.querySelectorAll('#search-layer input, #search-layer button:not([tabindex="-1"])')].filter(node => node.offsetParent !== null);
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable[focusable.length-1].focus(); }
    else if (!event.shiftKey && document.activeElement === focusable[focusable.length-1]) { event.preventDefault(); focusable[0].focus(); }
  }
}

document.addEventListener('keydown', v3CommandKeydown, true);
