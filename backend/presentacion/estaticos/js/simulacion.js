let v3Simulation = {status:'idle',removeRead:true,step:0,job:0,result:null,error:''};

function v3CountPaths(list){
  const nodeIds=new Set(assets.map(a=>a.id));if(!nodeIds.has('A-01')||!nodeIds.has('A-06'))throw Error('Faltan entidades necesarias para evaluar el escenario.');
  const result=[];function visit(node,trail){if(node==='A-06'){result.push(trail);return;}for(const e of list){if(!Array.isArray(e)||!nodeIds.has(e[0])||!nodeIds.has(e[1]))throw Error('El modelo contiene una relación no válida.');if(e[0]===node&&!trail.includes(e[1]))visit(e[1],[...trail,e[1]]);}}visit('A-01',['A-01']);return result;
}

function v3ModelSignature(){return JSON.stringify(activeEdges().map(e=>e.slice(0,4)));}

function v3SimulationStale(){return !!v3Simulation.result&&(v3Simulation.result.signature!==v3ModelSignature()||v3Simulation.result.revision!==v3DecisionState().evidenceRevision);}

function v3SimulationStage(){return ['Preparando escenario','Evaluando relaciones','Comparando resultados'][Math.min(2,v3Simulation.step)];}

function v3SimulationStatus(){return {idle:'Sin ejecutar',running:'Evaluando',ready:v3SimulationStale()?'Desactualizado':'Completado',cancelled:'Cancelado',error:'Error'}[v3Simulation.status];}

function v3SimulationAnnouncement(){
  if(v3Simulation.status==='running')return `Paso ${v3Simulation.step+1} de 3. ${v3SimulationStage()}. Evaluación local sobre una copia.`;
  if(v3Simulation.status==='ready')return `Simulación completada. ${v3Simulation.result.beforePaths} rutas actuales y ${v3Simulation.result.afterPaths} en el escenario. El modelo activo conserva su estado.`;
  return v3Simulation.status==='cancelled'?'Simulación cancelada. El modelo conserva su estado.':'';
}

function v3SimulationRefresh(){
  if(page!=='simulation')return;
  const output=document.getElementById('v3-simulation-output-body');
  if(!output){show('simulation');return;}
  const running=v3Simulation.status==='running';
  const pipeline=document.getElementById('v3-simulation-pipeline');if(pipeline)pipeline.innerHTML=v3SimulationPipeline();
  const status=document.getElementById('v3-simulation-status');if(status)status.textContent=v3SimulationStatus();
  const panel=document.getElementById('v3-simulation-output');if(panel)panel.setAttribute('aria-busy',String(running));
  const previousStatus=output.dataset.status;
  if(previousStatus!==v3Simulation.status||!running)output.innerHTML=v3SimulationResults(v3Simulation.status==='ready'&&previousStatus!=='ready');
  output.dataset.status=v3Simulation.status;
  const title=document.getElementById('v3-simulation-stage-title');if(title)title.textContent=v3SimulationStage();
  const progress=document.getElementById('v3-simulation-progress');
  if(progress){progress.setAttribute('aria-valuenow',String(v3Simulation.step));progress.setAttribute('aria-valuetext',`${v3Simulation.step} de 3 etapas completadas`);progress.style.setProperty('--v3-progress',`${v3Simulation.step/3*100}%`);}
  const counter=document.getElementById('v3-simulation-counter');if(counter)counter.textContent=`${v3Simulation.step} de 3 etapas completadas`;
  const option=document.getElementById('v3-simulation-remove');if(option){option.disabled=running;option.checked=v3Simulation.removeRead;}
  const run=document.getElementById('v3-simulation-run');if(run){run.disabled=running;run.innerHTML=ico('graph')+' '+(running?'Evaluando escenario':v3Simulation.status==='ready'?'Volver a simular':v3Simulation.status==='error'?'Reintentar':'Simular impacto');}
  const cancel=document.getElementById('v3-simulation-cancel');if(cancel){const hadFocus=document.activeElement===cancel;cancel.hidden=!running;if(!running&&hadFocus)v3HitlFocus('v3-simulation-run');}
  const live=document.getElementById('v3-simulation-live'),message=v3SimulationAnnouncement();if(live&&live.textContent!==message)live.textContent=message;
}

function v3SimulationYield(){
  const started=Date.now(),job=v3Simulation.job;
  return new Promise(resolve=>{
    const finishStage=()=>{
      if(job!==v3Simulation.job||Date.now()-started>=900){resolve();return;}
      setTimeout(finishStage,50);
    };
    setTimeout(finishStage,50);
  });
}

function v3SetSimulationRemove(checked){if(v3Simulation.status==='running')return;v3Simulation.removeRead=!!checked;v3Simulation.result=null;v3Simulation.status='idle';v3Simulation.error='';v3Simulation.step=0;v3SimulationRefresh();}

async function v3RunSimulation(){
  if(v3Simulation.status==='running')return false;
  const focusRun=['v3-simulation-run','v3-simulation-retry'].includes(document.activeElement?.id);
  const job=++v3Simulation.job;v3Simulation.status='running';v3Simulation.step=0;v3Simulation.error='';v3Simulation.result=null;v3SimulationRefresh();
  if(focusRun)v3HitlFocus('v3-simulation-cancel');
  try{
    await v3SimulationYield();if(job!==v3Simulation.job)return false;
    const before=activeEdges().map(e=>[...e]);const revision=v3DecisionState().evidenceRevision;const signature=JSON.stringify(before.map(e=>e.slice(0,4)));const removeRead=v3Simulation.removeRead;
    v3Simulation.step=1;v3SimulationRefresh();
    await v3SimulationYield();if(job!==v3Simulation.job)return false;
    const initialPaths=v3CountPaths(before);const after=removeRead?before.filter(e=>!(e[0]==='A-05'&&e[1]==='A-06')):before.map(e=>[...e]);const projectedPaths=v3CountPaths(after);
    v3Simulation.step=2;v3SimulationRefresh();
    await v3SimulationYield();if(job!==v3Simulation.job)return false;
    v3Simulation.result={at:new Date().toISOString(),revision,signature,before:before.length,after:after.length,beforePaths:initialPaths.length,afterPaths:projectedPaths.length,changed:before.length-after.length,initialPaths,projectedPaths,affected:before.length!==after.length?['A-05','A-06']:[]};v3Simulation.step=3;v3Simulation.status='ready';v3SimulationRefresh();return true;
  }catch(error){if(job!==v3Simulation.job)return false;v3Simulation.status='error';v3Simulation.error=String(error?.message||'No se pudo evaluar el modelo.');v3SimulationRefresh();return false;}
}

function v3CancelSimulation(){if(v3Simulation.status!=='running')return;v3Simulation.job+=1;v3Simulation.status='cancelled';v3Simulation.result=null;v3SimulationRefresh();}

function v3SubmitSimulation(){
  const r=v3Simulation.result;if(v3Simulation.status!=='ready'||!r||v3SimulationStale()){notify('Vuelve a simular el estado actual antes de enviar la propuesta.');return false;}
  if(!r.changed||state.verified){notify('El escenario no propone un cambio nuevo.');return false;}
  const d=v3DecisionState();d.status='pending';d.approvedRevision=null;d.reason='';d.sourceSimulation={at:r.at,revision:r.revision,beforePaths:r.beforePaths,afterPaths:r.afterPaths};state.approved=false;
  v3DecisionHistory('HITL_SIMULATION_SUBMITTED','Escenario enviado a revisión',`${r.beforePaths} ${r.beforePaths===1?'ruta activa':'rutas activas'} en el estado actual; ${r.afterPaths} en el escenario. Se requiere una nueva aprobación.`);v3DecisionRefresh('Propuesta enviada a revisión. Se requiere aprobación humana.');return true;
}

function v3SimulationPipeline(){
  const status=v3Simulation.status;
  return `<ol class="v3-simulation-pipeline">${['Preparando escenario','Evaluando relaciones','Comparando resultados'].map((title,i)=>`<li class="${v3Simulation.step>i?'is-done':status==='running'&&v3Simulation.step===i?'is-active':''}" ${status==='running'&&v3Simulation.step===i?'aria-current="step"':''}><span aria-hidden="true">${v3Simulation.step>i?ico('remediation'):ico(i===0?'assets':i===1?'graph':'paths')}</span><div><b>${title}</b><small>${v3Simulation.step>i?'Completado':status==='running'&&v3Simulation.step===i?'Evaluación local en curso':status==='cancelled'?'Cancelado':status==='error'?'Interrumpido':'Pendiente'}</small></div></li>`).join('')}</ol>`;
}

function v3ScenarioPath(label,count,removed){const ids=['A-01','A-02','A-03','A-04','A-05','A-06'];return `<div class="v3-scenario-path ${removed?'is-projected':''}"><div class="v3-scenario-path-title"><b>${label}</b><span class="v3-status ${count?'v3-status-danger':'v3-status-success'}">${count} ${count===1?'ruta activa':'rutas activas'}</span></div><div class="v3-path-chips">${ids.map((id,i)=>`<span class="${removed&&id==='A-06'?'is-isolated':''}">${ico(id==='A-01'?'globe':id==='A-05'?'key':id==='A-06'?'data':id==='A-04'?'identities':'assets')}<small>${esc(assets.find(a=>a.id===id)?.name||id)}</small></span>${i<ids.length-1?`<i class="${removed&&i===4?'is-cut':''}" aria-label="${removed&&i===4?'Relación retirada':'Relación'}">${removed&&i===4?'×':'—'}</i>`:''}`).join('')}</div></div>`;}

function v3SimulationResults(animate=false){
  const r=v3Simulation.result;const status=v3Simulation.status;
  if(status==='running')return `<div class="v3-simulation-placeholder v3-running-state"><div class="v3-loading-icon" aria-hidden="true">${ico('graph')}</div><h3 id="v3-simulation-stage-title">${v3SimulationStage()}</h3><p>Demo visual de evaluación local, por etapas, sobre una copia del grafo. El modelo activo conserva su estado.</p><div id="v3-simulation-progress" class="v3-run-progress" role="progressbar" aria-label="Progreso de la simulación local" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${v3Simulation.step}" aria-valuetext="${v3Simulation.step} de 3 etapas completadas" style="--v3-progress:${v3Simulation.step/3*100}%"><span></span></div><small id="v3-simulation-counter" class="v3-run-counter">${v3Simulation.step} de 3 etapas completadas</small><div class="v3-skeleton-lines" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
  if(status==='error')return `<div class="v3-simulation-placeholder v3-error-state" role="alert">${ico('findings')}<h3>No se pudo evaluar el escenario</h3><p>${esc(v3Simulation.error)}</p><button id="v3-simulation-retry" onclick="v3RunSimulation()">Reintentar simulación</button></div>`;
  if(!r)return `<div class="v3-simulation-placeholder">${ico('graph')}<span class="v3-overline">WHAT-IF / CONTEXT GRAPH</span><h3>${status==='cancelled'?'Simulación cancelada':'Anticipa el efecto de la remediación'}</h3><p>Retira una relación en una copia del grafo y compara las rutas que alcanzan el activo crítico.</p><div class="v3-empty-metric"><span>Estado actual<strong>${paths().length} ${paths().length===1?'ruta':'rutas'}</strong></span><span>Escenario<strong>Pendiente</strong></span></div></div>`;
  const stale=v3SimulationStale();
  return `<div class="v3-simulation-results ${animate?'is-fresh':''}">${stale?'<div class="v3-stale-note" role="status">El modelo o la evidencia cambió. Vuelve a simular antes de enviar esta propuesta.</div>':''}<div class="v3-simulation-metrics"><div><small>Rutas al destino crítico</small><strong><span>${r.beforePaths}</span><i aria-label="pasa a">/</i><b>${r.afterPaths}</b></strong><p>Estado actual / escenario</p></div><div><small>Relaciones en el modelo</small><strong><span>${r.before}</span><i aria-label="pasa a">/</i><b>${r.after}</b></strong><p>${r.changed} vínculo retirado en la copia</p></div><div><small>Entidades del cambio</small><strong>${r.affected.length}</strong><p>Rol IAM y activo de datos</p></div></div>${v3ScenarioPath('Estado actual',r.beforePaths,state.verified)}${v3ScenarioPath('Escenario simulado',r.afterPaths,r.afterPaths===0)}<div class="v3-simulation-conclusion">${ico(r.changed?'remediation':'audit')}<div><b>${r.changed?'La ruta se interrumpe en el escenario':'Este escenario no cambia el grafo'}</b><p>${r.changed?'Retirar la relación de lectura impide alcanzar transactions-backup desde Internet en este modelo.':'El vínculo ya está retirado o no seleccionaste ningún cambio.'}</p></div></div><div class="v3-result-footer"><small>Revisión ${r.revision} · ${esc(v3FormatTime(r.at))}</small><button class="primary" onclick="v3SubmitSimulation()" ${stale||!r.changed||state.verified?'disabled':''}>Enviar propuesta a revisión</button></div></div>`;
}

function simulationLabView(){return `<div class="v3-hitl-page"><div id="v3-simulation-live" class="v3-hitl-sr" role="status" aria-live="polite" aria-atomic="true"></div><div class="heading"><div><div class="eyebrow">INVESTIGACIÓN / RISK SIMULATION LAB</div><h2>Laboratorio de riesgo</h2><p>Compara un escenario antes de someter la remediación a revisión humana.</p></div><span class="v3-status v3-status-neutral">Simulación local · Dry run</span></div><div class="v3-simulation-layout"><section class="v3-work-card v3-simulation-settings"><div class="v3-work-head"><div><span class="v3-overline">CONFIGURAR ESCENARIO</span><h3>Cambio propuesto</h3></div>${ico('paths')}</div><div class="v3-simulation-settings-body"><label class="v3-simulation-option"><input id="v3-simulation-remove" type="checkbox" ${v3Simulation.removeRead?'checked':''} ${v3Simulation.status==='running'?'disabled':''} onchange="v3SetSimulationRemove(this.checked)"><span><strong>Retirar el permiso de lectura</strong><small>payment-read-role sobre transactions-backup</small></span></label><p class="v3-simulation-description">Evalúa el efecto de retirar la relación A-05 / A-06. El resto del grafo conserva sus relaciones.</p><div class="v3-simulation-inputs"><div><span>Modelo</span><b>Andina Pay</b></div><div><span>Entidades</span><b>${assets.length}</b></div><div><span>Relaciones activas</span><b>${activeEdges().length}</b></div><div><span>Evidencia</span><b>Revisión ${v3DecisionState().evidenceRevision}</b></div></div><div id="v3-simulation-pipeline">${v3SimulationPipeline()}</div><div class="v3-decision-buttons"><button id="v3-simulation-run" class="primary" onclick="v3RunSimulation()" ${v3Simulation.status==='running'?'disabled':''}>${ico('graph')} ${v3Simulation.status==='running'?'Evaluando escenario':v3Simulation.status==='ready'?'Volver a simular':v3Simulation.status==='error'?'Reintentar':'Simular impacto'}</button><button id="v3-simulation-cancel" onclick="v3CancelSimulation()" ${v3Simulation.status==='running'?'':'hidden'}>Cancelar simulación</button></div><div class="v3-local-note">La evaluación usa una copia en memoria. Aplicar un cambio requiere una decisión aprobada.</div></div></section><section id="v3-simulation-output" class="v3-work-card v3-simulation-output" aria-busy="${v3Simulation.status==='running'}"><div class="v3-work-head"><div><span class="v3-overline">COMPARACIÓN DE ESCENARIOS</span><h3>Resultado de la simulación</h3></div><span id="v3-simulation-status" class="v3-status v3-status-neutral">${v3SimulationStatus()}</span></div><div id="v3-simulation-output-body" data-status="${v3Simulation.status}">${v3SimulationResults()}</div></section></div></div>`;}
