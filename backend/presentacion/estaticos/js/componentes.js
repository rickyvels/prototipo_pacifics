const $=x=>document.getElementById(x);

const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

function notify(m){$('toast').textContent=m;$('toast').classList.remove('hidden');setTimeout(()=>$('toast').classList.add('hidden'),3000)}

// Grupo y página actuales para la ruta de navegación (PACIFICS / Grupo / Página).
let migaGrupo='Operación', migaPagina='Centro de mando';

function heading(title,desc,act=''){return `<div class="heading"><div><div class="eyebrow">PACIFICS / ${esc(migaGrupo)} / ${esc(migaPagina)}</div><h2>${title}</h2><p>${desc}</p></div>${act}</div>`}

function kpis(items){return `<div class="v7-kpis">${items.map(([label,value,note='',tone=''])=>`<div class="v7-kpi ${tone}"><small>${label}</small><strong>${value}</strong>${note?`<span>${note}</span>`:''}</div>`).join('')}</div>`}

function pestanas(items,active,label='Secciones'){return `<div class="v7-tabs" role="tablist" aria-label="${esc(label)}">${items.map(([id,text])=>`<button type="button" role="tab" aria-selected="${id===active}" onclick="show('${id}')">${text}</button>`).join('')}</div>`}

const fechaLegible=iso=>{const d=new Date(iso);return Number.isNaN(d.getTime())?String(iso??''):d.toLocaleString('es-PE',{dateStyle:'medium',timeStyle:'short'})};

async function pedirJson(url,body){
  const options=body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  const response=await fetch(url,options);
  if(response.status===401){location.replace('/login');throw Error('La sesión expiró.')}
  let data=null;try{data=await response.json()}catch{}
  if(!response.ok)throw Error(data?.error||'No se pudo completar la acción.');
  return data;
}

async function copiarTexto(texto,mensaje='Copiado'){try{await navigator.clipboard.writeText(texto);notify(mensaje)}catch{notify('No se pudo copiar. Selecciona el texto y cópialo a mano.')}}

function badge(t,c=''){return `<span class="badge ${c}">${esc(t)}</span>`}

function sev(s){return badge(s,s==='Crítica'?'red':s==='Alta'?'amber':s==='Media'?'':'green')}

function panel(title,body,extra=''){return `<section class="panel"><div class="panelhead"><h3>${title}</h3>${extra}</div>${body}</section>`}

const iconPaths={overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',graph:'<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m7 7 3 3m4 4 3 3m0-10-3 3m-4 4-3 3"/>',paths:'<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h5a4 4 0 0 0 4-4V9m-4 4 4-4 4 4"/>',findings:'<path d="M12 3 2 20h20L12 3Zm0 6v5m0 3v.1"/>',assets:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.1M7 16.5h.1m4-9h6m-6 9h6"/>',identities:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M2 12h3m14 0h3"/>',cloud:'<path d="M6 17a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6Z"/>',remediation:'<path d="M12 3 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Zm-4 9 3 3 5-6"/>',integrations:'<path d="M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0V8Zm6 9v4"/>',future:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',audit:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',backend:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',external:'<path d="M13 4h7v7m0-7L10 14m7-1v7H4V7h7"/>',data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',key:'<circle cx="8" cy="8" r="4"/><path d="m11 11 9 9m-4-4 3-3m-6 0 3-3"/>',api:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-13 4-3 2 3 2m8-4 3 2-3 2"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18m0-18c5 5 5 13 0 18"/>'};

function ico(k){return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[k]||iconPaths.graph}</svg>`}

function table(headers,rows,search=true){return `<div class="tablewrap">${search?'<div class="toolbar"><input id="filter" aria-label="Buscar registros" placeholder="Buscar en esta vista…" oninput="filterTable(this.value)"><div style="display:flex;gap:8px;align-items:center"><small id="result-count">'+rows.length+' registros</small><button onclick="exportTable()" style="font-size:11px;padding:7px 10px">Exportar CSV ↓</button></div></div>':''}<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody id="rows">${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><div id="empty-table" class="empty hidden">No hay resultados con este filtro.</div></div>`}

// Una celda que empieza por = + - @ se ejecutaría como fórmula al abrir el CSV en una hoja de cálculo.
function csvCell(text){return '"'+(/^[=+\-@\t\r]/.test(text)?"'"+text:text).replace(/"/g,'""')+'"'}

function exportTable(){const table=$('rows')?.closest('table');if(!table)return;const csv=[...table.querySelectorAll('tr')].filter(t=>!t.hidden).map(t=>[...t.cells].map(c=>csvCell(c.textContent.trim())).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='pacifics-'+page+'-demo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

const sessionViewPreferences=new Map();

function v3ReadLocal(key, fallback) {
  if(sessionRequired)return sessionViewPreferences.get(key)??fallback;
  try { const parsed = JSON.parse(localStorage.getItem(key)); return parsed ?? fallback; } catch (_) { return fallback; }
}

function v3WriteLocal(key, value) { if(sessionRequired){sessionViewPreferences.set(key,value);return true}try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } }

function filterTable(value) {
  if (page==='findings' && $('v3-finding-controls')) { v3FilterFindings(value); return; }
  const rows=[...document.querySelectorAll('#rows tr')];rows.forEach(row=>row.hidden=!v3SearchNorm(row.textContent).includes(v3SearchNorm(value)));
  const count=rows.filter(row=>!row.hidden).length;if($('result-count'))$('result-count').textContent=count+' registros';$('empty-table')?.classList.toggle('hidden',!!count);
}
