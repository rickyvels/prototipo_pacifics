let v3DecisionMotion = null, v3VerificationBusy = false;

function v3HitlFocus(id){const target=document.getElementById(id);if(target&&!target.disabled)target.focus({preventScroll:true});}

function v3DecisionFeedback(){
  const banner=document.getElementById('v3-decision-feedback');
  const live=document.getElementById('v3-hitl-live');
  if(!banner||!live)return;
  const message=banner.dataset.message;
  setTimeout(()=>{if(page==='decisions'&&live.isConnected&&live.textContent!==message)live.textContent=message;},0);
}

function v3DecisionConfirmation(motion){return `<div id="v3-hitl-live" class="v3-hitl-sr" role="status" aria-live="polite" aria-atomic="true"></div>${motion?`<div id="v3-decision-feedback" class="v3-decision-feedback v3-feedback-${motion.tone}" data-message="${esc(motion.message)}" aria-hidden="true"><span>${ico(motion.tone==='danger'?'findings':motion.tone==='success'?'remediation':'audit')}</span><div><b>${esc(motion.message)}</b><small>Decisión registrada en el historial del escenario.</small></div></div>`:''}`;}

function v3DecisionState(){
  if(!state.decision || typeof state.decision!=='object'){
    state.decision={status:state.approved?'approved':'pending',reason:'',evidenceRevision:1,approvedRevision:state.approved?1:null,history:[],executionRecorded:false};
  }
  const d=state.decision;
  if(!['pending','approved','rejected','awaiting_evidence'].includes(d.status))d.status='pending';
  if(!Number.isInteger(d.evidenceRevision)||d.evidenceRevision<1)d.evidenceRevision=1;
  if(!Array.isArray(d.history))d.history=[];
  if(typeof d.reason!=='string')d.reason='';
  if(d.status==='approved'&&d.approvedRevision!==d.evidenceRevision){d.status='pending';state.approved=false;}
  if(d.status!=='approved'&&!state.verified)state.approved=false;
  return d;
}

function v3DecisionLabel(){
  if(state.verified)return ['Verificado en demo','success'];
  return {pending:['Pendiente de revisión','warning'],approved:['Aprobado · sin ejecutar','success'],rejected:['Rechazado','danger'],awaiting_evidence:['Esperando evidencia','warning']}[v3DecisionState().status];
}

function v3DecisionBadge(changed=false){const [label,tone]=v3DecisionLabel();return `<span class="v3-status v3-status-${tone}${changed?' v3-status-changed':''}">${label}</span>`;}

function v3CanExecuteDecision(){const d=v3DecisionState();return (!sessionRequired||allowedActions.includes('verify'))&&!state.verified&&state.approved===true&&d.status==='approved'&&d.approvedRevision===d.evidenceRevision;}

function v3DecisionHistory(event,title,note){const d=v3DecisionState();d.history.unshift({at:new Date().toISOString(),event,title,note,revision:d.evidenceRevision,actor:'Analista demo'});log(event,`${title} · Revisión ${d.evidenceRevision}${note?' · '+note:''}`);}

function v3Reason(explicit){return String(explicit===undefined?(document.getElementById('v3-decision-reason')?.value||''):explicit).trim().slice(0,2000);}

function v3ReasonRequired(reason){if(reason)return true;const input=document.getElementById('v3-decision-reason');if(input){input.setAttribute('aria-invalid','true');input.focus();}const err=document.getElementById('v3-reason-error');if(err)err.textContent='Añade un motivo para registrar esta decisión.';notify('Añade un motivo para continuar.');return false;}

function v3DecisionRefresh(message,focusId){
  const wasHere=page==='decisions',scroll=typeof window!=='undefined'?window.scrollY:0;
  const d=v3DecisionState(),[,tone]=v3DecisionLabel();
  v3DecisionMotion={at:d.history[0]?.at,message:message||d.history[0]?.title||'Revisión actualizada',tone};
  save();show('decisions');
  if(wasHere&&typeof window!=='undefined')window.scrollTo(0,scroll);
  v3HitlFocus(focusId||(!wasHere?'v3-decision-title':d.status==='pending'?'v3-review-ack':d.status==='approved'?'v3-decision-verify':'v3-decision-reopen'));
  v3DecisionFeedback();
}

async function v3ServerDecision(type,note,reviewed=false){
  if(v3DecisionBusy)return false;
  v3DecisionBusy=true;
  try{
    const saved=await legacyAction(type,note,{revision:v3DecisionState().evidenceRevision,reviewed});
    if(saved&&page==='decisions')v3HitlFocus('v3-decision-title');
    return saved;
  }finally{v3DecisionBusy=false;}
}

let v3DecisionBusy=false;

function v3ApproveDecision(reviewed){
  const d=v3DecisionState();
  if(state.verified){notify('La propuesta ya fue verificada en la demo.');return false;}
  if(d.status!=='pending'){notify('Reabre la revisión antes de aprobar.');return false;}
  const acknowledged=reviewed===undefined?document.getElementById('v3-review-ack')?.checked:reviewed;
  if(!acknowledged){notify('Confirma que revisaste el alcance y la evidencia.');document.getElementById('v3-review-ack')?.focus();return false;}
  if(sessionRequired)return v3ServerDecision('approve',v3Reason(),true);
  d.status='approved';d.reason=v3Reason();d.approvedRevision=d.evidenceRevision;state.approved=true;
  v3DecisionHistory('HITL_APPROVED','Propuesta aprobada',d.reason||'Alcance y evidencia revisados. Ejecución pendiente.');
  v3DecisionRefresh('Aprobación registrada. La ejecución sigue pendiente.');return true;
}

function v3RejectDecision(reason){
  const d=v3DecisionState();if(state.verified){notify('Esta propuesta ya se verificó.');return false;}
  const note=v3Reason(reason);if(!v3ReasonRequired(note))return false;
  if(sessionRequired)return v3ServerDecision('reject',note);
  d.status='rejected';d.reason=note;d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_REJECTED','Propuesta rechazada',note);v3DecisionRefresh('Propuesta rechazada. La ejecución queda bloqueada.');return true;
}

function v3RequestEvidence(reason){
  const d=v3DecisionState();if(state.verified){notify('Esta propuesta ya se verificó.');return false;}
  const note=v3Reason(reason);if(!v3ReasonRequired(note))return false;
  if(sessionRequired)return v3ServerDecision('request-evidence',note);
  d.status='awaiting_evidence';d.reason=note;d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_EVIDENCE_REQUESTED','Evidencia solicitada',note);v3DecisionRefresh('Evidencia solicitada. La ejecución queda bloqueada.');return true;
}

function v3ReopenDecision(){
  const d=v3DecisionState();if(state.verified){notify('Esta propuesta ya se verificó.');return false;}
  if(sessionRequired)return v3ServerDecision('reopen');
  d.status='pending';d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_REOPENED','Revisión reabierta','Se requiere una nueva decisión del analista.');v3DecisionRefresh();return true;
}

function v3RefreshEvidence(){
  const d=v3DecisionState();if(state.verified){notify('La revisión verificada se conserva en el historial.');return false;}
  if(sessionRequired)return v3ServerDecision('refresh-evidence');
  d.evidenceRevision+=1;d.status='pending';d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_EVIDENCE_REVISED','Evidencia de prueba revisada','Nueva versión de la misma muestra ficticia. Cualquier aprobación anterior queda invalidada.');
  v3DecisionRefresh('Nueva revisión de evidencia. Revisa y decide de nuevo.','v3-decision-refresh');return true;
}

async function v3VerifyDecision(){
  if(v3VerificationBusy)return false;
  if(!v3CanExecuteDecision()){notify('Hace falta una aprobación vigente para aplicar la demo.');return false;}
  v3VerificationBusy=true;
  const trigger=document.getElementById('v3-decision-verify');if(trigger){trigger.disabled=true;trigger.setAttribute('aria-busy','true');}
  try{await action('verify');if(state.verified&&page==='decisions')v3HitlFocus('v3-decision-title');return state.verified===true;}
  finally{v3VerificationBusy=false;const button=document.getElementById('v3-decision-verify');if(button){button.disabled=!v3CanExecuteDecision();button.removeAttribute('aria-busy');}}
}

function v3AfterLegacyAction(type){
  if(type==='reset'){v3DecisionMotion=null;v3Simulation.job+=1;v3Simulation={status:'idle',removeRead:true,step:0,job:v3Simulation.job,result:null,error:''};return;}
  if(type==='verify'&&state.verified){const d=v3DecisionState();if(!d.executionRecorded){d.executionRecorded=true;v3DecisionHistory('HITL_VERIFIED','Cambio verificado en el modelo','La relación de lectura se retiró y la ruta ya no alcanza el destino crítico.');v3DecisionMotion={at:d.history[0]?.at,message:'Cambio verificado. La ruta ya no alcanza el activo crítico.',tone:'success'};save();}}
}

function v3FormatTime(value){return new Date(value).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});}

function v3DecisionTimeline(changedAt){const d=v3DecisionState();return d.history.length?`<ol class="v3-history">${d.history.slice(0,8).map((h,i)=>`<li class="${i===0&&changedAt===h.at?'v3-history-new':''}"><span class="v3-history-dot" aria-hidden="true"></span><div><strong>${esc(h.title)}</strong><p>${esc(h.note)}</p><small>${esc(h.actor)} · Rev. ${h.revision} · <time datetime="${esc(h.at)}">${esc(v3FormatTime(h.at))}</time></small></div></li>`).join('')}</ol>`:'<div class="v3-history-empty">Todavía no hay decisiones registradas. La revisión de esta propuesta empieza aquí.</div>';}

function decisionCenterView(){
  const d=v3DecisionState();const canReview=!state.verified&&(!sessionRequired||allowedActions.includes('approve'));const pending=d.status==='pending';const motion=v3DecisionMotion;v3DecisionMotion=null;
  return `<div class="v3-hitl-page"><div class="heading"><div><div class="eyebrow">OPERACIONES / HUMAN-IN-THE-LOOP</div><h2 id="v3-decision-title" tabindex="-1">Centro de decisiones</h2><p>Revisa la evidencia y autoriza una acción sobre el modelo de demostración.</p></div><button onclick="show('simulation')">${ico('paths')} Simular impacto</button></div>
    ${v3DecisionConfirmation(motion)}<div class="v3-decision-layout"><div class="v3-decision-main"><section class="v3-work-card"><div class="v3-work-head"><div><span class="v3-overline">DEC-0042 · PLAN R-001</span><h3>Restringir el permiso de lectura</h3></div>${v3DecisionBadge(!!motion)}</div><div class="v3-plan-body"><p class="v3-plan-intro">La identidad de pagos alcanza un activo de datos crítico a través de un rol con permisos amplios.</p><div class="v3-resource-chain"><span>${ico('key')}<span><small>Rol afectado</small><b>payment-read-role</b></span></span><span class="v3-chain-connector" aria-hidden="true">${ico('paths')}</span><span>${ico('data')}<span><small>Destino crítico</small><b>transactions-backup</b></span></span></div><div class="v3-change-grid"><div><span class="v3-overline">CONFIGURACIÓN ACTUAL</span><code>payment-read-role <b>lee</b> transactions-backup</code><span class="v3-change-foot">${state.verified?'Relación retirada del modelo':'Relación presente en el grafo'}</span></div><div class="v3-change-proposed"><span class="v3-overline">CAMBIO PROPUESTO</span><code>Retirar la relación de lectura</code><span class="v3-change-foot">Alcance: un vínculo del escenario ficticio</span></div></div><div class="v3-review-facts"><div><small>Prioridad del hallazgo</small><b>${state.verified?'Resuelto en demo':'Crítica por contexto'}</b></div><div><small>Evidencia</small><b>Revisión ${d.evidenceRevision}</b></div><div><small>Rutas al destino</small><b>${paths().length} ${paths().length===1?'ruta activa':'rutas activas'}</b></div></div><div class="v3-evidence-block"><div class="v3-subhead"><h4>Evidencia para decidir</h4><button class="v3-quiet-button" ${!canReview?'disabled':''} id="v3-decision-refresh" onclick="if(event.detail<2)v3RefreshEvidence()">Actualizar muestra</button></div><button class="v3-evidence-row" onclick="selected='A-05';show('graph')"><span class="v3-evidence-symbol">${ico('identities')}</span><span><strong>F-003 · Permisos de lectura amplios</strong><small>AWS IAM demo · payment-read-role</small></span><span class="v3-evidence-tag">Hallazgo</span></button><button class="v3-evidence-row" onclick="show('paths')"><span class="v3-evidence-symbol">${ico('graph')}</span><span><strong>Rol y activo de datos relacionados</strong><small>Política IAM ficticia · evidencia del vínculo</small></span><span class="v3-evidence-tag">Relación</span></button><button class="v3-evidence-row" onclick="show('paths')"><span class="v3-evidence-symbol">${ico('paths')}</span><span><strong>AP-001 · Exposición hasta datos críticos</strong><small>Grafo de Andina Pay · ${state.verified?'ruta interrumpida':'5 vínculos en la ruta inicial'}</small></span><span class="v3-evidence-tag">Contexto</span></button></div><div class="v3-scope-note">${ico('remediation')} La aprobación autoriza únicamente este plan y esta revisión de evidencia. El impacto operativo real está pendiente de validar.</div></div></section><section class="v3-work-card"><div class="v3-work-head"><div><span class="v3-overline">TRAZABILIDAD</span><h3>Historial de decisiones</h3></div><button class="v3-quiet-button" onclick="show('audit')">Abrir auditoría</button></div>${v3DecisionTimeline(motion?.at)}</section></div>
    <aside class="v3-decision-review v3-work-card"><div class="v3-work-head"><div><span class="v3-overline">REVISIÓN HUMANA</span><h3>Tu decisión</h3></div>${ico('remediation')}</div><div class="v3-review-body"><div class="v3-review-assignee"><span class="v3-review-avatar">DA</span><div><b>Analista demo</b><small>Revisor del escenario</small></div></div>${d.reason?`<div class="v3-existing-note"><span>${d.status==='awaiting_evidence'?'Evidencia requerida':'Último comentario'}</span><p>${esc(d.reason)}</p></div>`:''}${state.verified?`<div class="v3-complete-state">${ico('remediation')}<h4>Verificación completada</h4><p>El modelo ya no encuentra una ruta al activo crítico. La evidencia de la decisión queda en el historial.</p><button onclick="show('graph')">Revisar grafo actualizado</button></div>`:`<label class="v3-field-label" for="v3-decision-reason">Comentario de revisión</label><textarea id="v3-decision-reason" class="v3-review-comment" maxlength="2000" rows="4" placeholder="Documenta el contexto, el motivo de rechazo o la evidencia que falta…" aria-describedby="v3-reason-error"></textarea><p id="v3-reason-error" class="v3-form-error" role="alert"></p><small class="v3-field-hint">Obligatorio para rechazar o solicitar evidencia.</small>${pending?`<label class="v3-acknowledge"><input id="v3-review-ack" type="checkbox"><span>Revisé el alcance y la evidencia de la revisión ${d.evidenceRevision}.</span></label><div class="v3-decision-buttons"><button class="primary" id="v3-decision-approve" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3ApproveDecision()">${ico('remediation')} Aprobar propuesta</button><button id="v3-decision-request" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RequestEvidence()">Solicitar evidencia</button><button class="v3-danger-button" id="v3-decision-reject" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RejectDecision()">Rechazar propuesta</button></div>`:d.status==='approved'?`<div class="v3-approval-state">${ico('remediation')}<span>Aprobación vigente · revisión ${d.approvedRevision}</span></div><p class="v3-execute-copy">La aprobación está registrada. Puedes aplicar el cambio al modelo ficticio y reevaluar la ruta.</p><div class="v3-decision-buttons"><button class="primary" id="v3-decision-verify" onclick="if(event.detail<2)v3VerifyDecision()" ${v3CanExecuteDecision()?'':'disabled'}>Aplicar al modelo y verificar</button><button id="v3-decision-request" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RequestEvidence()">Solicitar más evidencia</button><button class="v3-danger-button" id="v3-decision-reject" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RejectDecision()">Revocar y rechazar</button></div>`:`<div class="v3-decision-held">${ico('audit')}<span>${d.status==='rejected'?'La propuesta está rechazada.':'La revisión espera evidencia adicional.'} La ejecución está bloqueada.</span></div><button class="v3-wide-button" id="v3-decision-reopen" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3ReopenDecision()">Reabrir revisión</button>`}<div class="v3-local-note">DEMO LOCAL · Las acciones afectan al modelo de Andina Pay.</div>`}</div></aside></div></div>`;
}

async function action(type,value){
  if(type==='approve'){show('decisions');return;}
  if(type==='verify'&&!v3CanExecuteDecision()){notify('Revisa y aprueba la propuesta vigente antes de verificar.');show('decisions');return;}
  if(type==='verify'&&sessionRequired)return v3ServerDecision('verify');
  const succeeded=await legacyAction(type,value);
  if(!succeeded)return;
  v3AfterLegacyAction(type);
  if($('app').style.display==='grid')show(page);
}

function remediation(){
  const allowed=v3CanExecuteDecision(),done=state.verified;
  return heading('Verificación de remediación','Una decisión aprobada y un resultado comprobado son pasos distintos.',`<button onclick="show('decisions')">${ico('decisions')} Revisar decisión</button>`)+
  `<div class="v3-verification-grid"><section class="panel"><div class="panelhead"><h3>R-001 · Permiso de lectura</h3>${badge(done?'VERIFICADO':allowed?'APROBADO':'REQUIERE REVISIÓN',done?'green':allowed?'':'amber')}</div><div class="panelbody"><h3>Restringir acceso a transactions-backup</h3><p class="v3-verification-copy">La verificación retira la relación de lectura del escenario local y vuelve a calcular las rutas de acceso. El resto de relaciones permanece en el modelo.</p><div class="v3-verification-facts"><div><small>Origen del permiso</small><b>payment-read-role</b></div><div><small>Relación</small><b>A-05 · lee · A-06</b></div><div><small>Resultado esperado</small><b>Ruta AP-001 interrumpida</b></div></div><div class="v3-verification-actions"><button class="primary" onclick="action('verify')" ${!allowed||done?'disabled':''}>${ico('remediation')} Verificar en la demo</button><button onclick="show('simulation')">${ico('simulation')} Simular primero</button></div><p class="v3-secondary">${done?'El resultado ya está registrado en la auditoría.':allowed?'La propuesta vigente cuenta con aprobación humana.':'Completa la revisión de evidencias en el Decision Center.'}</p></div></section><section class="panel"><div class="panelhead"><h3>Impacto observado</h3>${badge('ESCENARIO LOCAL')}</div><div class="panelbody"><div class="v3-impact-number"><span>1</span><span class="v3-impact-divider">/</span><b class="${done?'green':'amber'}">${paths().length}</b></div><p>Ruta inicial / rutas activas actuales</p><div class="v3-verification-facts"><div><small>Relaciones actuales</small><b>${activeEdges().length} de ${edges.length} iniciales</b></div><div><small>Hallazgos críticos</small><b>${findings.filter(f=>prioritized(f)==='Crítica').length}</b></div></div><button onclick="show('audit')">${ico('audit')} Consultar evidencia de ejecución</button></div></section></div>`;
}

function v3RiskActions(){
  const d=v3DecisionState(),pending=!state.verified&&d.status!=='rejected';
  return `<section class="v3-next-action"><span class="v3-next-icon">${ico('decisions')}</span><div><b>${state.verified?'La ruta AP-001 está verificada':'Una decisión conecta el análisis con la acción'}</b><p>${state.verified?'Consulta la evidencia del cambio y los hallazgos que permanecen abiertos.':d.status==='awaiting_evidence'?'Hay evidencia adicional solicitada antes de aprobar la propuesta.':d.status==='approved'?'La propuesta está aprobada. Puedes verificar el resultado en el escenario.':'Investiga la ruta, compara el escenario y revisa la propuesta de remediación.'}</p></div><button class="primary" onclick="show('${state.verified?'audit':'decisions'}')">${state.verified?'Ver auditoría':'Abrir decisión'}${pending?'<span class="v3-button-dot" aria-hidden="true"></span>':''}</button></section>`;
}
