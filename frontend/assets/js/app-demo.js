/* ==========================================================================
   Pacifics — demo interactiva de la consola (plataforma.html)
   Caso ficticio «Andina Pay». Todo ocurre en el navegador: no se envía nada
   a ningún servidor. El estado se guarda en sessionStorage.
   ========================================================================== */
(() => {
  "use strict";

  const { t, numero: fmt, traducir, renderIcons, idiomaActual } = window.Pacifics;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const decimal = (n) => (idiomaActual() === "es" ? String(n).replace(".", ",") : String(n));
  const ico = (name) => `<span class="ico" data-icon="${name}"></span>`;
  const now = () => new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
  const wait = (ms) => (reduceMotion ? 150 : ms);

  /* ------------------------------------------------------------------------
     Datos ficticios
     ------------------------------------------------------------------------ */
  const SOURCES = {
    tenable: {
      name: "Tenable", label: "Tenable", short: "Tenable", cat: "Vulnerabilidades", icon: "bug", def: "tenable-prod",
      desc: "Reporte de escaneo de vulnerabilidades de los entornos de producción y staging.",
      adds: "1.284 hallazgos · 168 activos", findings: 1284, assets: 168
    },
    aws: {
      name: "AWS (solo lectura)", label: "AWS", short: "AWS", cat: "Cloud · IAM", icon: "cloud", def: "aws-andina-prod",
      desc: "Inventario de recursos, roles, políticas y etiquetas de la cuenta de AWS.",
      adds: "131 recursos · 47 roles", findings: 0, assets: 178
    },
    pentest: {
      name: "Informe de pentest", label: "Informe de pentest", short: "Pentest", cat: "Red Team", icon: "target", def: "pentest-api-pagos",
      desc: "Hallazgos de la última evaluación ofensiva, cargados como datos y no como un PDF.",
      adds: "23 hallazgos · 12 activos", findings: 23, assets: 12
    }
  };
  const KEYS = Object.keys(SOURCES);
  // Identificadores compartidos entre fuentes (inclusión–exclusión): 358 → 214 entidades.
  const OVERLAP = { "tenable|aws": 141, "tenable|pentest": 9, "aws|pentest": 7 };
  const TRIPLE = 13;

  const UPCOMING = [
    { name: "Qualys", cat: "Vulnerabilidades", icon: "bug", status: "dev", label: "En desarrollo", desc: "Ingesta de hallazgos y activos de Qualys, junto a Tenable." },
    { name: "Directorios de identidad", cat: "Identidades", icon: "user", status: "plan", label: "Planificado", desc: "Usuarios, grupos y privilegios efectivos para el contexto de identidad." },
    { name: "SIEM y EDR", cat: "Blue Team", icon: "shield", status: "vision", label: "Visión futura", desc: "Alertas y detecciones con contexto de activo, identidad y ruta." }
  ];

  const VULNS = [
    { id: "PX-0007", src: "tenable", title: "Ejecución remota en el servidor de reportes", asset: "reportes-int-01", sev: "crit", cvss: 9.8, exposed: false, path: false, ctx: "Interno, sin ruta a datos críticos" },
    { id: "PX-0019", src: "tenable", title: "Escalada de privilegios local en el kernel", asset: "batch-worker-03", sev: "crit", cvss: 9.1, exposed: false, path: false, ctx: "Requiere acceso previo; sin ruta conocida" },
    { id: "PX-0088", src: "tenable", title: "Inyección SQL en un panel de administración heredado", asset: "admin-legacy", sev: "high", cvss: 8.1, exposed: false, path: false, ctx: "Solo accesible por VPN" },
    { id: "PT-04", src: "pentest", title: "Endpoint /v1/export sin autenticación adecuada", asset: "api-pagos-staging", sev: "high", cvss: 7.5, exposed: true, path: true, ctx: "Entrada de la ruta a datos de transacciones" },
    { id: "PX-0031", src: "tenable", title: "TLS obsoleto en un balanceador interno", asset: "lb-int-02", sev: "high", cvss: 7.4, exposed: false, path: false, ctx: "Interno, sin datos sensibles" },
    { id: "PX-0142", src: "tenable", title: "Deserialización insegura en la librería de parsing v2.1", asset: "api-pagos-staging", sev: "med", cvss: 6.5, exposed: true, path: true, ctx: "Eslabón central de la ruta a datos de transacciones" },
    { id: "PT-07", src: "pentest", title: "Rol de ejecución con lectura sobre exportaciones", asset: "rol-pagos-exec", sev: "med", cvss: 5.4, exposed: false, path: true, ctx: "Da acceso a los datos de transacciones" },
    { id: "PX-0203", src: "tenable", title: "Cabeceras de seguridad ausentes", asset: "web-portal-prod", sev: "low", cvss: 3.1, exposed: true, path: false, ctx: "Expuesto, sin impacto en datos" }
  ];
  const SEV = { crit: "Crítica", high: "Alta", med: "Media", low: "Baja" };

  const ENTITIES = [
    {
      key: true, name: "api-pagos-staging", kind: "Servicio de pagos · instancia EC2", crit: "Crítico · expuesto a internet",
      ids: [["10.0.4.21", "tenable", "IP en el escaneo"], ["i-0a7f3c2e", "aws", "Instancia EC2"], ["api.pagos-stg.andinapay.example", "pentest", "Host del pentest"]],
      rels: [["expuesta vía", "alb-public-stg", "aws"], ["ejecuta", "pagos-api con librería de parsing v2.1", "tenable"], ["usa el rol", "rol-pagos-exec", "aws"], ["tiene el endpoint", "/v1/export", "pentest"]]
    },
    {
      name: "s3://andina-exports-tx", kind: "Almacén S3", crit: "Datos de transacciones",
      ids: [["arn:aws:s3:::andina-exports-tx", "aws", "ARN"]],
      rels: [["etiqueta", "data=transacciones", "aws"], ["legible por", "rol-pagos-exec", "aws"]]
    },
    {
      name: "rol-pagos-exec", kind: "Rol IAM de ejecución", crit: "Privilegios amplios",
      ids: [["role/rol-pagos-exec", "aws", "Rol IAM"], ["rol de ejecución de la API", "pentest", "Hallazgo PT-07"]],
      rels: [["asignado a", "api-pagos-staging", "aws"], ["puede leer", "s3://andina-exports-tx", "aws"]]
    },
    {
      name: "web-portal-prod", kind: "Portal web de clientes", crit: "Expuesto a internet",
      ids: [["10.0.2.10", "tenable", "IP en el escaneo"], ["i-03b1d9aa", "aws", "Instancia EC2"]],
      rels: [["expuesto vía", "alb-public-prod", "aws"]]
    },
    {
      name: "reportes-int-01", kind: "Servidor interno de reportes", crit: "Interno",
      ids: [["10.0.9.44", "tenable", "IP en el escaneo"], ["i-0c55e2f1", "aws", "Instancia EC2"]],
      rels: [["sin acceso a", "datos de transacciones", "aws"]]
    },
    {
      name: "consultora-migracion", kind: "Rol IAM sin uso", crit: "Puede asumir un rol de producción",
      ids: [["role/consultora-migracion", "aws", "Rol IAM"]],
      rels: [["puede asumir", "rol-prod-admin", "aws"]]
    }
  ];

  const NODES = [
    { name: "Internet · alb-public-stg", src: "AWS" },
    { name: "Endpoint /v1/export sin autenticación adecuada", src: "Pentest" },
    { name: "Librería de parsing con vulnerabilidad media", src: "Tenable" },
    { name: "rol-pagos-exec con permisos amplios", src: "AWS IAM" },
    { name: "s3://andina-exports-tx · transacciones", src: "Etiquetas AWS" }
  ];
  const CUT_NODE = 3;

  const ACTIONS = [
    { key: "role", node: 3, title: "Reducir los permisos de rol-pagos-exec", desc: "Quitar la lectura sobre s3://andina-exports-tx: el servicio no la necesita.", effect: "Corta la ruta", effort: "Esfuerzo bajo", owner: "Equipo cloud" },
    { key: "endpoint", node: 1, title: "Restringir el endpoint /v1/export", desc: "Exigir autenticación y limitar el acceso desde internet.", effect: "Elimina la entrada", effort: "Esfuerzo medio", owner: "Equipo de pagos" },
    { key: "lib", node: 2, title: "Actualizar la librería de parsing a v2.4", desc: "Corrige la deserialización insegura del hallazgo PX-0142.", effect: "Elimina un eslabón", effort: "Esfuerzo medio", owner: "Equipo de pagos" }
  ];

  const VIEWS = {
    inicio: "Inicio", fuentes: "Fuentes", activos: "Activos", vulnerabilidades: "Vulnerabilidades",
    rutas: "Rutas de ataque", remediacion: "Remediación", evidencia: "Evidencia", ajustes: "Ajustes"
  };

  /* ------------------------------------------------------------------------
     Estado
     ------------------------------------------------------------------------ */
  const STORE = "pacifics-demo-v2";
  const fresh = () => ({
    connected: {},
    correlated: false,
    discovered: false,
    actions: { role: "pending", endpoint: "pending", lib: "pending" },
    verified: false,
    fixedNode: null,
    hideOnb: false,
    sort: "severity",
    log: [{ hora: now(), texto: "Se creó la organización de demo «Andina Pay»." }]
  });
  let state;
  try { state = JSON.parse(sessionStorage.getItem(STORE)) || fresh(); } catch { state = fresh(); }
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch { /* sin almacenamiento */ } };
  let busy = null;
  let current = "inicio";

  const isOn = (k) => Boolean(state.connected[k]);
  const onKeys = () => KEYS.filter(isOn);
  const allOn = () => KEYS.every(isOn);
  const missing = () => KEYS.filter((k) => !isOn(k));
  const rawIds = () => onKeys().reduce((n, k) => n + SOURCES[k].assets, 0);
  const entities = () => {
    const on = onKeys();
    let n = rawIds();
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) n -= OVERLAP[`${on[i]}|${on[j]}`] || 0;
    if (on.length === 3) n += TRIPLE;
    return n;
  };
  const findings = () => onKeys().reduce((n, k) => n + SOURCES[k].findings, 0);
  const addLog = (texto, src, datos) => state.log.push({ hora: now(), texto, src, datos });
  const FALTAN_FUENTES = "Para descubrir la ruta completa conecta también: {fuentes}.";
  const listNames = (ks) => ks.map((k) => SOURCES[k].short).join(", ");

  /* ------------------------------------------------------------------------
     Acciones de la demo
     ------------------------------------------------------------------------ */
  const connect = (k, name) => {
    if (isOn(k)) return;
    state.connected[k] = { name };
    addLog("Fuente conectada: {fuente} («{nombre}») con acceso de solo lectura.", SOURCES[k].short, { fuente: SOURCES[k].label, nombre: name });
    if (state.correlated && !state.discovered) {
      state.correlated = false;
      addLog("Hay una fuente nueva: vuelve a correlacionar para incluirla.");
    }
  };

  const connectAll = () => {
    const todo = missing();
    if (!todo.length) { toast("Las tres fuentes de ejemplo ya están conectadas."); return; }
    todo.forEach((k) => connect(k, SOURCES[k].def));
    save(); render();
    if (todo.length === 1) toast("{fuente} conectada", { fuente: t(SOURCES[todo[0]].label) });
    else toast("{n} fuentes conectadas", { n: todo.length });
  };

  const correlate = () => {
    if (busy) return;
    if (!onKeys().length) { toast("Primero conecta al menos una fuente."); go("fuentes"); return; }
    if (state.correlated) { toast("Los activos ya están correlacionados."); return; }
    busy = "correlate"; render();
    setTimeout(() => {
      busy = null;
      state.correlated = true;
      const raw = rawIds(), ent = entities();
      addLog("Correlación completa: {ids} identificadores se resolvieron en {entidades} entidades ({duplicados} duplicados).", "Correlate", { ids: raw, entidades: ent, duplicados: raw - ent });
      if (allOn()) addLog("«api-pagos-staging» unifica 10.0.4.21 (Tenable), i-0a7f3c2e (AWS) y el host del pentest.", "Correlate");
      save(); render();
      toast("{n} entidades correlacionadas", { n: fmt(ent) });
    }, wait(1200));
  };

  const discover = () => {
    if (busy) return;
    if (!allOn()) { toast(FALTAN_FUENTES, { fuentes: listNames(missing()) }); return; }
    if (!state.correlated) { toast("Primero correlaciona los activos."); return; }
    if (state.discovered) { toast("Las rutas ya están analizadas."); go("rutas"); return; }
    busy = "discover"; render();
    setTimeout(() => {
      busy = null;
      state.discovered = true;
      addLog("Ruta crítica descubierta: internet → endpoint /v1/export → librería vulnerable → rol-pagos-exec → datos de transacciones.", "Discover");
      addLog("Priorización: la ruta pasa al primer lugar aunque ningún eslabón era crítico por separado.", "Prioritize");
      save(); render();
      toast("1 ruta crítica descubierta");
    }, wait(1400));
  };

  const act = (key) => {
    const a = ACTIONS.find((x) => x.key === key);
    if (!a || !state.discovered) return;
    const st = state.actions[key];
    if (st === "pending") {
      state.actions[key] = "approved";
      addLog("Acción aprobada por Analista de seguridad: {accion}.", "Aprobación", { accion: a.title });
      toast("Acción aprobada");
    } else if (st === "approved") {
      state.actions[key] = "applied";
      addLog("Acción aplicada (simulada): {accion}.", a.owner, { accion: a.title });
      toast("Acción aplicada. Falta verificar.");
    }
    save(); render();
  };

  const verify = () => {
    if (busy) return;
    const applied = ACTIONS.filter((a) => state.actions[a.key] === "applied");
    if (!state.discovered) { toast("Primero descubre las rutas."); return; }
    if (!applied.length) { toast("Aplica al menos una acción antes de verificar."); go("remediacion"); return; }
    if (state.verified) { toast("La ruta ya está verificada como cerrada."); return; }
    busy = "verify"; render();
    setTimeout(() => {
      busy = null;
      state.verified = true;
      state.fixedNode = Math.min(...applied.map((a) => a.node));
      addLog("Verificación tras reingestar: la ruta ya no alcanza s3://andina-exports-tx. Registrado como reducción de riesgo.", "Verify");
      save(); render();
      toast("Verificado: la ruta quedó cerrada");
    }, wait(1500));
  };

  const reset = () => {
    state = fresh(); busy = null; save();
    go("inicio"); render();
    toast("Demo reiniciada");
  };

  /* ------------------------------------------------------------------------
     Plantillas
     ------------------------------------------------------------------------ */
  const btn = (action, label, variant = "light", icon, arg) => {
    const isBusy = busy && busy === action;
    const busyLabel = { correlate: "Correlacionando…", discover: "Analizando rutas…", verify: "Verificando…" }[action];
    return `<button class="btn btn--${variant} btn--sm" type="button" data-action="${action}"${arg ? ` data-arg="${arg}"` : ""}${busy ? " disabled" : ""}>` +
      (isBusy ? `<span class="spinner" aria-hidden="true"></span>${busyLabel}` : `${icon ? ico(icon) : ""}${label}`) + "</button>";
  };
  const sevChip = (sev, text) => `<span class="sev-chip sev-chip--${sev}">${text || SEV[sev]}</span>`;
  const srcChip = (k) => `<span class="src">${esc(SOURCES[k] ? SOURCES[k].short : k)}</span>`;
  const empty = (icon, title, text, actions = "") =>
    `<div class="empty empty--card">${ico(icon)}<h3>${title}</h3><p>${text}</p>${actions ? `<div class="onb-step__actions">${actions}</div>` : ""}</div>`;
  const nextStepEmpty = (icon, title) => {
    if (!onKeys().length) return empty(icon, title, "Conecta tus fuentes para empezar: un reporte de escaneo, el inventario cloud o un informe de pentest.", btn("connect-all", "Conectar las fuentes de ejemplo", "light", "plug"));
    if (!state.correlated) return empty(icon, title, "Correlaciona los activos para construir las relaciones entre fuentes.", btn("correlate", "Correlacionar ahora", "light", "merge"));
    if (!allOn()) return empty(icon, title, t(FALTAN_FUENTES, { fuentes: listNames(missing()) }), btn("connect-all", "Conectar las que faltan", "light", "plug"));
    return empty(icon, title, "Analiza las rutas para priorizar con contexto.", btn("discover", "Analizar rutas", "light", "route"));
  };

  const steps = () => {
    const list = [
      {
        title: "Conecta tu primera fuente",
        desc: "Trae un reporte de escaneo, el inventario cloud o un informe de pentest. Todo con acceso de solo lectura.",
        done: onKeys().length > 0,
        actions: btn("connect", "Conectar fuente", "light", "plus") + btn("connect-all", "Conectar las 3 de ejemplo", "outline")
      },
      {
        title: "Correlaciona tus activos",
        desc: "Pacifics resuelve que la IP del escáner, la instancia cloud y el host del pentest son una sola entidad.",
        done: state.correlated,
        actions: btn("correlate", "Correlacionar ahora", "light", "merge")
      },
      {
        title: "Descubre rutas de ataque",
        desc: allOn()
          ? "Con las relaciones construidas, busca desde qué activos expuestos se alcanzan datos críticos."
          : t(FALTAN_FUENTES, { fuentes: listNames(missing()) }),
        done: state.discovered,
        actions: allOn() ? btn("discover", "Analizar rutas", "light", "route") : btn("connect-all", "Conectar las que faltan", "light", "plug")
      },
      {
        title: "Remedia y verifica",
        desc: "Aprueba la acción con más efecto, aplícala y comprueba que la ruta desapareció.",
        done: state.verified,
        actions: `<a class="btn btn--primary btn--sm" href="#remediacion">${ico("wrench")}Ir a remediación</a>`
      }
    ];
    const cur = list.findIndex((s) => !s.done);
    list.forEach((s, i) => (s.current = i === cur));
    return list;
  };

  const onboardingHTML = () => {
    if (state.hideOnb) return "";
    const st = steps();
    const done = st.filter((s) => s.done).length;
    if (done === 4) {
      return `<section class="onb" aria-labelledby="onb-t">
        <div class="onb__head"><div><h2 class="onb__title" id="onb-t">Recorriste el flujo completo <span class="onb__count">${t("{n} de 4", { n: 4 })}</span></h2>
        <p class="view__sub">Connect → Correlate → Discover → Prioritize → Remediate &amp; Verify, con datos ficticios. ¿Lo vemos con los tuyos?</p></div>
        <div class="onb-step__actions"><a class="btn btn--primary btn--sm" href="registro.html?ref=demo-completa">Quiero probarlo con mis datos</a>${btn("reset", "Reiniciar", "outline", "refresh")}</div></div>
        <div class="onb__bar"><i style="width:100%"></i></div></section>`;
    }
    return `<section class="onb" aria-labelledby="onb-t">
      <div class="onb__head"><h2 class="onb__title" id="onb-t">Primeros pasos <span class="onb__count">${t("{n} de 4", { n: done })}</span></h2>
      <button class="onb__hide" type="button" data-action="hide-onboarding">Ocultar guía</button></div>
      <div class="onb__bar"><i style="width:${done * 25}%"></i></div>
      <ol>${st.map((s) => `<li class="onb-step${s.done ? " is-done" : ""}${s.current ? " is-current" : ""}">
        <span class="onb-step__mark">${s.done ? ico("check") : ""}</span>
        <div><h3>${s.done ? '<span class="sr-only">Completado: </span>' : ""}${s.title}</h3><p>${s.desc}</p></div>
        <div class="onb-step__actions">${s.actions}</div></li>`).join("")}</ol></section>`;
  };

  const kpisHTML = () => {
    const n = onKeys().length;
    const routes = state.discovered ? (state.verified ? 0 : 1) : null;
    const routeDelta = state.verified
      ? '<span class="kpi__delta" style="color:#7fe3b9">cerrada</span>'
      : state.discovered ? '<span class="kpi__delta kpi__delta--crit">crítica</span>' : '<span class="kpi__delta">sin analizar</span>';
    return `<div class="kpis">
      <div class="kpi"><div class="kpi__label">Fuentes conectadas</div><div class="kpi__row"><span class="kpi__value">${n}</span><span class="kpi__delta">de 3</span></div></div>
      <div class="kpi"><div class="kpi__label">Entidades correlacionadas</div><div class="kpi__row"><span class="kpi__value">${state.correlated ? fmt(entities()) : "—"}</span>${!state.correlated && n ? '<span class="kpi__delta">sin correlacionar</span>' : ""}</div></div>
      <div class="kpi"><div class="kpi__label">Hallazgos</div><div class="kpi__row"><span class="kpi__value">${n ? fmt(findings()) : "—"}</span>${state.discovered && !state.verified ? '<span class="kpi__delta">3 en ruta</span>' : ""}</div></div>
      <div class="kpi"><div class="kpi__label">Rutas a datos críticos</div><div class="kpi__row"><span class="kpi__value">${routes === null ? "—" : routes}</span>${routeDelta}</div></div>
    </div>`;
  };

  const prioritiesHTML = () => {
    if (!state.discovered) {
      const msg = !onKeys().length ? "Conecta tus fuentes para empezar."
        : !state.correlated ? "Correlaciona los activos para construir relaciones."
        : !allOn() ? t(FALTAN_FUENTES, { fuentes: listNames(missing()) })
        : "Analiza las rutas para priorizar con contexto.";
      return `<div class="empty">${ico("route")}<h3>Aún no hay prioridades</h3><p>${msg}</p></div>`;
    }
    return `<ul>
      <li class="prio"><span class="prio__rank">1</span><span class="prio__text">Ruta hacia datos de transacciones<small>api-pagos-staging · evidencia de 3 fuentes</small></span>${state.verified ? sevChip("ok", "Cerrada") : sevChip("crit")}</li>
      <li class="prio"><span class="prio__rank">2</span><span class="prio__text">Rol de consultora sin uso puede asumir un rol de producción<small>AWS IAM · sin entrada conocida</small></span>${sevChip("high")}</li>
      <li class="prio"><span class="prio__rank">3</span><span class="prio__text">Ejecución remota en reportes-int-01<small>Crítica por CVSS, pero sin ruta a datos críticos</small></span>${sevChip("med")}</li>
    </ul>`;
  };

  const logText = ({ texto, datos = {} }) => t(texto, Object.fromEntries(
    Object.entries(datos).map(([clave, valor]) => [clave, typeof valor === "number" ? fmt(valor) : t(valor)])));
  const logItems = (items) => `<ul class="log">${items.map((e) => `<li><time>${esc(e.hora)}</time><span>${esc(logText(e))}${e.src ? `<span class="src">${esc(e.src)}</span>` : ""}</span></li>`).join("")}</ul>`;

  const sourcesHTML = () =>
    KEYS.map((k) => {
      const s = SOURCES[k], on = state.connected[k];
      return `<article class="src-card${on ? " is-on" : ""}">
        <div class="src-card__top"><span class="src-card__logo">${ico(s.icon)}</span><div><h3>${s.name}</h3><span class="src-card__cat">${s.cat}</span></div></div>
        <p>${t(s.desc)} ${t("Aporta {datos}.", { datos: t(s.adds) })}</p>
        <div class="src-card__foot">${on
          ? `<span class="on-label">Conectada · solo lectura</span><span class="mono">${esc(on.name)}</span>`
          : `<span>No conectada</span>${btn("connect", "Conectar", "outline", "plus", k)}`}</div>
      </article>`;
    }).join("") +
    UPCOMING.map((u) => `<article class="src-card is-soon">
        <div class="src-card__top"><span class="src-card__logo">${ico(u.icon)}</span><div><h3>${u.name}</h3><span class="src-card__cat">${u.cat}</span></div></div>
        <p>${u.desc}</p>
        <div class="src-card__foot"><span class="status status--${u.status}">${u.label}</span><span>No disponible en la demo</span></div>
      </article>`).join("");

  const assetsHTML = () => {
    if (!onKeys().length) return nextStepEmpty("server", "Todavía no hay activos");
    if (!state.correlated) {
      return empty("merge", t("{n} identificadores sin correlacionar", { n: fmt(rawIds()) }),
        "Cada fuente nombra los mismos activos de forma distinta. Correlacionar los resuelve como entidades únicas.",
        btn("correlate", "Correlacionar ahora", "light", "merge"));
    }
    const raw = rawIds(), ent = entities();
    const list = ENTITIES.map((e) => {
      const ids = e.ids.filter(([, k]) => isOn(k));
      if (!ids.length) return "";
      const srcs = [...new Set(ids.map(([, k]) => k))];
      const rels = e.rels.filter(([, , k]) => isOn(k));
      const miss = e.key ? missing() : [];
      return `<details class="entity${e.key ? " is-key" : ""}"${e.key ? " open" : ""}>
        <summary><span class="entity__name">${esc(e.name)}<small>${esc(t(e.kind))} · ${esc(t(e.crit))}</small></span>
        <span class="entity__srcs">${srcs.map(srcChip).join("")}</span><span class="entity__chev">${ico("chevron")}</span></summary>
        <div class="entity__body">
          <div><h4>Identificadores resueltos</h4><ul class="kv">${ids.map(([v, k, l]) => `<li><span>${esc(l)}<br><code>${esc(t(v))}</code></span>${srcChip(k)}</li>`).join("")}</ul>
          ${ids.length > 1 ? `<p class="resolved">${ico("check-circle")}${t("{n} identificadores, una sola entidad", { n: ids.length })}</p>` : ""}
          ${miss.length ? `<p class="hint">${ico("plug")}${t("Conecta {fuentes} para completar la resolución.", { fuentes: listNames(miss) })}</p>` : ""}</div>
          <div><h4>Relaciones</h4><ul class="kv">${rels.map(([r, v, k]) => `<li><span>${esc(r)} <code>${esc(t(v))}</code></span>${srcChip(k)}</li>`).join("") || "<li>Sin relaciones con las fuentes actuales</li>"}</ul></div>
        </div></details>`;
    }).join("");
    return `<p class="hint" style="margin-bottom:14px">${ico("merge")}${t("{ids} identificadores → {entidades} entidades. {duplicados} duplicados resueltos.", { ids: fmt(raw), entidades: fmt(ent), duplicados: fmt(raw - ent) })}</p>${list}
      <p class="hint" style="margin-top:14px">${ico("list")}${t("Mostrando {n} de {total} entidades ficticias.", { n: ENTITIES.length, total: fmt(ent) })}</p>`;
  };

  const vulnsHTML = () => {
    const rows = VULNS.filter((v) => isOn(v.src));
    if (!rows.length) return nextStepEmpty("bug", "Todavía no hay hallazgos");
    const onPath = (v) => v.path && state.discovered && !state.verified;
    const score = (v) => (onPath(v) ? 1000 : 0) + (v.exposed ? 100 : 0) + v.cvss * 10;
    const byCtx = state.sort === "context" && state.discovered;
    const sorted = [...rows].sort((a, b) => (byCtx ? score(b) - score(a) : b.cvss - a.cvss));
    const medRank = sorted.findIndex((v) => v.id === "PX-0142") + 1;
    const hint = byCtx
      ? "Por contexto: lo que forma parte de una ruta a datos críticos va primero."
      : state.discovered && medRank
        ? t("Por CVSS, la vulnerabilidad media de api-pagos-staging queda en el puesto {puesto}. Prueba a ordenar por contexto.", { puesto: medRank })
        : "Ordenado por CVSS. Descubre las rutas para poder priorizar con contexto.";
    const ctxCell = (v) => {
      if (!state.discovered) return '<span class="ctx-none">Sin analizar</span>';
      if (onPath(v)) return `<span class="ctx-path">${esc(v.ctx)}</span>`;
      if (v.path && state.verified) return '<span class="ctx-none">Ruta cerrada y verificada; corregir en el próximo ciclo</span>';
      return `<span class="ctx-none">${esc(v.ctx)}</span>`;
    };
    return `<div class="toolbar">
        <div class="seg" role="group" aria-label="Ordenar hallazgos">
          <button type="button" data-action="sort" data-arg="severity" aria-pressed="${!byCtx}">Por severidad</button>
          <button type="button" data-action="sort" data-arg="context" aria-pressed="${byCtx}"${state.discovered ? "" : " disabled"}>Por contexto</button>
        </div>
        <p class="hint">${ico("sparkles")}${hint}</p>
      </div>
      <div class="table-wrap"><table class="table">
        <caption class="sr-only">${byCtx ? "Hallazgos ordenados por contexto" : "Hallazgos ordenados por severidad"}</caption>
        <thead><tr><th scope="col">#</th><th scope="col">Hallazgo</th><th scope="col">Activo</th><th scope="col">Severidad</th><th scope="col">Contexto</th></tr></thead>
        <tbody>${sorted.map((v, i) => `<tr${onPath(v) ? ' class="is-path"' : ""}>
          <td class="rank">${i + 1}</td>
          <td>${esc(v.title)}<small>${v.id} · ${SOURCES[v.src].short}</small></td>
          <td class="mono">${esc(v.asset)}</td>
          <td>${sevChip(v.sev)}<small>CVSS ${decimal(v.cvss)}</small></td>
          <td>${ctxCell(v)}</td></tr>`).join("")}</tbody>
      </table></div>
      <p class="hint" style="margin-top:12px">${ico("list")}${t("Mostrando {n} de {total} hallazgos ficticios.", { n: rows.length, total: fmt(findings()) })}</p>`;
  };

  const chainHTML = () => {
    const f = state.verified ? state.fixedNode : null;
    return `<ol class="chain chain--h" aria-label="Eslabones de la ruta">${NODES.map((n, i) => {
      let cls = "chain__node";
      if (i === NODES.length - 1) cls += " chain__node--end";
      if (i === 2) cls += " chain__node--hl";
      if (f === null && i === CUT_NODE) cls += " chain__node--cut";
      if (f !== null && i === f) cls += " chain__node--cut chain__node--fixed";
      if (f !== null && i > f) cls += " is-broken";
      return `<li class="${cls}"><span class="chain__name">${esc(n.name)}</span><span class="src">${n.src}</span></li>`;
    }).join("")}</ol>`;
  };

  const actionState = (k) => ({ pending: "Pendiente de aprobación", approved: "Aprobada", applied: "Aplicada" }[state.actions[k]]);

  const routesHTML = () => {
    if (!state.discovered) return nextStepEmpty("route", "Todavía no hay rutas");
    return `<article class="route${state.verified ? " is-closed" : ""}">
        <div class="route__head"><div class="route__title">Ruta hacia datos de transacciones<small>Entrada desde internet · 5 eslabones · evidencia de 3 fuentes</small></div>
        ${state.verified ? sevChip("ok", "Cerrada · verificada") : sevChip("crit", "Crítica · abierta")}</div>
        ${chainHTML()}
        <div class="route__grid">
          <div><h3>Por qué es la prioridad número 1</h3><ul class="why">
            <li>${ico("globe")}Expuesta a internet mediante alb-public-stg.</li>
            <li>${ico("database")}Alcanza datos etiquetados como transacciones.</li>
            <li>${ico("layers")}Evidencia de tres fuentes independientes: AWS, Tenable y pentest.</li>
            <li>${ico("eye")}Ningún eslabón era «crítico» por separado.</li></ul></div>
          <div><h3>Acciones ordenadas por efecto</h3><ul class="why">${ACTIONS.map((a, i) => `<li>${ico(state.actions[a.key] === "applied" ? "check-circle" : "chevron-right")}<span><strong style="color:var(--fg-strong);font-weight:500">${i + 1}. ${t(a.title)}</strong><br>${t(a.effect)} · ${t(actionState(a.key))}</span></li>`).join("")}</ul>
            <div class="onb-step__actions" style="justify-content:flex-start;margin-top:12px"><a class="btn btn--primary btn--sm" href="#remediacion">${ico("wrench")}Ir a remediación</a></div></div>
        </div>
      </article>
      <article class="route">
        <div class="route__head"><div class="route__title">Rol de consultora sin uso puede asumir un rol de producción<small>Escenario de identidad olvidada · evidencia: AWS IAM</small></div>${sevChip("high")}</div>
        <ol class="chain chain--h chain--3" aria-label="Eslabones de la ruta">
          <li class="chain__node chain__node--hl"><span class="chain__name">consultora-migracion (sin uso)</span><span class="src">AWS IAM</span></li>
          <li class="chain__node"><span class="chain__name">Puede asumir rol-prod-admin</span><span class="src">AWS IAM</span></li>
          <li class="chain__node chain__node--end"><span class="chain__name">Recursos de producción</span><span class="src">AWS</span></li>
        </ol>
        <div class="route__grid">
          <div><h3>Por qué no es la primera</h3><ul class="why"><li>${ico("eye-off")}No hay una entrada conocida en las fuentes conectadas: ninguna credencial expuesta.</li></ul></div>
          <div><h3>Acción sugerida</h3><ul class="why"><li>${ico("key")}Eliminar el rol sin uso. Es la corrección más barata.</li></ul></div>
        </div>
      </article>`;
  };

  const remediationHTML = () => {
    if (!state.discovered) return nextStepEmpty("wrench", "Todavía no hay acciones");
    const applied = ACTIONS.some((a) => state.actions[a.key] === "applied");
    const list = ACTIONS.map((a, i) => {
      const st = state.actions[a.key];
      const control = st === "pending" ? btn("approve", "Aprobar", "light", "check", a.key)
        : st === "approved" ? btn("apply", "Marcar como aplicada", "outline", "wrench", a.key)
        : sevChip("ok", "Aplicada");
      return `<article class="action${st === "applied" ? " is-applied" : ""}">
        <span class="action__n">0${i + 1}</span>
        <div><h3>${a.title}</h3><p>${a.desc}</p>
        <div class="action__meta"><span class="src">${a.effect}</span><span class="src">${a.effort}</span><span class="src">${a.owner}</span></div></div>
        <div class="action__btns">${st === "applied" ? "" : `<span class="state">${actionState(a.key)}</span>`}${control}</div>
      </article>`;
    }).join("");
    const box = state.verified
      ? `<div class="verify is-ok"><div><h3>${ico("shield-check")} Ruta cerrada y verificada</h3><p>Tras reingestar los datos, la ruta ya no alcanza s3://andina-exports-tx. Quedó registrado como evidencia de reducción de riesgo.</p></div><a class="btn btn--outline btn--sm" href="#evidencia">${ico("file-check")}Ver evidencia</a></div>`
      : `<div class="verify"><div><h3>Verificar el resultado</h3><p>${applied ? "Reingesta las fuentes y comprueba si la ruta sigue existiendo." : "Aprueba y aplica al menos una acción. La de más efecto es reducir el rol."}</p></div>${applied ? btn("verify", "Reingestar y verificar", "light", "refresh") : '<button class="btn btn--primary btn--sm" type="button" disabled>Reingestar y verificar</button>'}</div>`;
    return `<div class="actions">${list}</div>${box}
      <p class="hint" style="margin-top:14px">${ico("users")}Pacifics propone; las personas aprueban. En esta demo, «aplicar» solo simula el cambio.</p>`;
  };

  /* ------------------------------------------------------------------------
     Render
     ------------------------------------------------------------------------ */
  const setHTML = (name, html) => {
    const el = $(`[data-render="${name}"]`);
    if (!el) return;
    el.innerHTML = html;
    renderIcons(el);
    traducir(el);
  };

  const renderNav = () => {
    const st = steps();
    const done = st.filter((s) => s.done).length;
    $("[data-steps-done]").textContent = done;
    $("[data-steps-bar]").style.width = done * 25 + "%";
    const badge = (k, v) => { const el = $(`[data-badge="${k}"]`); if (el) el.textContent = v; };
    badge("fuentes", onKeys().length || "");
    badge("activos", state.correlated ? fmt(entities()) : "");
    badge("vulnerabilidades", onKeys().length && findings() ? fmt(findings()) : "");
    badge("rutas", state.discovered && !state.verified ? "1" : "");
    const pendingActs = state.discovered ? ACTIONS.filter((a) => state.actions[a.key] !== "applied").length : 0;
    badge("remediacion", state.verified ? "" : pendingActs || "");
  };

  const render = () => {
    const active = document.activeElement;
    const sig = active && active.dataset && active.dataset.action
      ? `[data-action="${active.dataset.action}"]${active.dataset.arg ? `[data-arg="${active.dataset.arg}"]` : ""}`
      : null;
    const wasInMain = active && $("#app-main").contains(active);

    renderNav();
    setHTML("onboarding", onboardingHTML());
    setHTML("kpis", kpisHTML());
    setHTML("priorities", prioritiesHTML());
    setHTML("activity", logItems([...state.log].reverse().slice(0, 5)));
    setHTML("sources", sourcesHTML());
    setHTML("assets", assetsHTML());
    setHTML("vulns", vulnsHTML());
    setHTML("routes", routesHTML());
    setHTML("remediation", remediationHTML());
    setHTML("log", logItems([...state.log].reverse()));

    // Conservar el foco del teclado tras volver a pintar.
    if (sig && active && !document.body.contains(active)) {
      const viewEl = $(`[data-view="${current}"]`);
      const arg = active.dataset.arg;
      const next = viewEl && ($(sig, viewEl) || (arg && $(`button[data-arg="${arg}"]:not(:disabled)`, viewEl)));
      if (next && !next.disabled) next.focus();
      else if (wasInMain && viewEl) focusTitle(viewEl);
    }
  };

  const focusTitle = (viewEl) => {
    const h = $(".view__title", viewEl);
    if (!h) return;
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  };

  /* ------------------------------------------------------------------------
     Navegación entre vistas (hash)
     ------------------------------------------------------------------------ */
  const showView = (v, focus) => {
    if (!VIEWS[v]) v = "inicio";
    current = v;
    $$("[data-view]").forEach((s) => (s.hidden = s.dataset.view !== v));
    $$("[data-view-link]").forEach((a) => {
      if (a.dataset.viewLink === v) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("[data-crumb]").textContent = t(VIEWS[v]);
    document.title = t("{vista} · Demo interactiva — Pacifics", { vista: t(VIEWS[v]) });
    closeSide();
    if (focus) {
      window.scrollTo(0, 0);
      focusTitle($(`[data-view="${v}"]`));
    }
  };
  const go = (v) => {
    if (location.hash !== "#" + v) location.hash = v;
    else showView(v, true);
  };
  window.addEventListener("hashchange", () => showView(location.hash.slice(1), true));

  /* ------------------------------------------------------------------------
     Barra lateral en móvil y selector de organización
     ------------------------------------------------------------------------ */
  const app = $("#app");
  const side = $("#app-side");
  const scrim = $(".app-scrim");
  const menuBtn = $(".app-menu-btn");
  const mq = window.matchMedia("(max-width: 900px)");
  const setSideInert = () => { side.inert = mq.matches && !app.classList.contains("side-open"); };
  const openSide = () => {
    app.classList.add("side-open");
    scrim.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    setSideInert();
    const cur = $("a[aria-current]", side);
    if (cur) cur.focus();
  };
  function closeSide() {
    if (!app.classList.contains("side-open")) return;
    app.classList.remove("side-open");
    scrim.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    setSideInert();
  }
  if (mq.addEventListener) mq.addEventListener("change", setSideInert);
  setSideInert();

  const orgBtn = $(".org__btn");
  const orgMenu = $("#org-menu");
  const closeOrg = () => { orgMenu.hidden = true; orgBtn.setAttribute("aria-expanded", "false"); };
  orgBtn.addEventListener("click", () => {
    const open = orgMenu.hidden;
    orgMenu.hidden = !open;
    orgBtn.setAttribute("aria-expanded", String(open));
  });

  /* ------------------------------------------------------------------------
     Diálogo «Conectar fuente»
     ------------------------------------------------------------------------ */
  const dlg = $("#connect-dialog");
  const nameInput = $("#src-name");
  let nameEdited = false;
  const openConnect = (pref) => {
    const avail = missing();
    if (!avail.length) { toast("Ya conectaste las tres fuentes de ejemplo."); return; }
    if (typeof dlg.showModal !== "function") { connect(avail[0], SOURCES[avail[0]].def); save(); render(); return; }
    const sel = pref && !isOn(pref) ? pref : avail[0];
    const fs = $("[data-render='source-options']", dlg);
    fs.innerHTML = "<legend>Tipo de fuente</legend>" + KEYS.map((k) => `<label class="src-opt">
        <input type="radio" name="src" value="${k}"${isOn(k) ? " disabled" : ""}${k === sel ? " checked" : ""}>
        ${ico(SOURCES[k].icon)}<span><b>${SOURCES[k].name}</b><small>${t(SOURCES[k].cat)} · ${t(SOURCES[k].adds)}</small></span>
        ${isOn(k) ? '<span class="on-label">Conectada</span>' : ""}</label>`).join("");
    renderIcons(fs);
    traducir(fs);
    nameInput.value = SOURCES[sel].def;
    nameEdited = false;
    dlg.returnValue = "";
    dlg.showModal();
    const radio = $(`input[value="${sel}"]`, fs);
    if (radio) radio.focus();
  };
  dlg.addEventListener("change", (e) => {
    if (e.target.name === "src" && !nameEdited) nameInput.value = SOURCES[e.target.value].def;
  });
  nameInput.addEventListener("input", () => { nameEdited = true; });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close("cancel"); });
  dlg.addEventListener("close", () => {
    if (dlg.returnValue !== "connect") return;
    const checked = $("input[name='src']:checked", dlg);
    if (!checked) return;
    const k = checked.value;
    connect(k, nameInput.value.trim() || SOURCES[k].def);
    save(); render();
    toast("{fuente} conectada", { fuente: t(SOURCES[k].label) });
  });

  /* ------------------------------------------------------------------------
     Paleta de comandos (Ctrl K)
     ------------------------------------------------------------------------ */
  const pal = $("#palette");
  const palInput = $(".palette__input", pal);
  const palList = $("#palette-list");
  let palItems = [];
  let palSel = 0;
  const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const VIEW_ICONS = { inicio: "grid", fuentes: "plug", activos: "server", vulnerabilidades: "bug", rutas: "route", remediacion: "wrench", evidencia: "file-check", ajustes: "settings" };
  const commands = () => [
    ...Object.keys(VIEWS).map((v) => ({ group: "Ir a", label: VIEWS[v], icon: VIEW_ICONS[v], run: () => go(v) })),
    { group: "Acciones", label: "Conectar una fuente", icon: "plus", run: () => openConnect() },
    { group: "Acciones", label: "Conectar las fuentes de ejemplo", icon: "plug", run: connectAll },
    { group: "Acciones", label: "Correlacionar activos", icon: "merge", run: correlate },
    { group: "Acciones", label: "Analizar rutas de ataque", icon: "route", run: discover },
    { group: "Acciones", label: "Reingestar y verificar", icon: "refresh", run: verify },
    { group: "Acciones", label: "Reiniciar la demo", icon: "refresh", run: reset },
    { group: "Pacifics", label: "Registrarme", icon: "calendar", run: () => { location.href = "registro.html?ref=demo"; } },
    { group: "Pacifics", label: "Volver al sitio", icon: "arrow-left", run: () => { location.href = "index.html"; } }
  ].map((c) => ({ ...c, group: t(c.group), label: t(c.label) }));
  const renderPalette = () => {
    const q = norm(palInput.value.trim());
    palItems = commands().filter((c) => !q || norm(`${c.label} ${c.group}`).includes(q));
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    if (!palItems.length) {
      palList.innerHTML = `<p class="palette__empty">${esc(t("Sin resultados para «{texto}».", { texto: palInput.value }))}</p>`;
      palInput.removeAttribute("aria-activedescendant");
      return;
    }
    let html = "", group = null;
    palItems.forEach((c, i) => {
      if (c.group !== group) { group = c.group; html += `<div class="palette__group" role="presentation">${group}</div>`; }
      html += `<div class="palette__item" role="option" id="pal-${i}" data-i="${i}" aria-selected="${i === palSel}">${ico(c.icon)}${esc(c.label)}</div>`;
    });
    palList.innerHTML = html;
    renderIcons(palList);
    palInput.setAttribute("aria-activedescendant", `pal-${palSel}`);
    const sel = $(`#pal-${palSel}`, palList);
    if (sel) sel.scrollIntoView({ block: "nearest" });
  };
  const runPalette = (i) => {
    const cmd = palItems[i];
    if (!cmd) return;
    pal.close();
    setTimeout(cmd.run, 0);
  };
  const openPalette = () => {
    if (typeof pal.showModal !== "function") return;
    if (pal.open) return;
    palInput.value = "";
    palSel = 0;
    renderPalette();
    pal.showModal();
    palInput.focus();
  };
  palInput.addEventListener("input", () => { palSel = 0; renderPalette(); });
  palInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); palSel = Math.min(palSel + 1, palItems.length - 1); renderPalette(); }
    if (e.key === "ArrowUp") { e.preventDefault(); palSel = Math.max(palSel - 1, 0); renderPalette(); }
    if (e.key === "Enter") { e.preventDefault(); runPalette(palSel); }
  });
  palList.addEventListener("click", (e) => {
    const item = e.target.closest("[data-i]");
    if (item) runPalette(Number(item.dataset.i));
  });
  pal.addEventListener("click", (e) => { if (e.target === pal) pal.close(); });

  /* ------------------------------------------------------------------------
     Aviso flotante
     ------------------------------------------------------------------------ */
  const toastEl = $(".toast");
  let toastTimer;
  function toast(texto, datos) {
    $("[data-toast-text]", toastEl).textContent = t(texto, datos);
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 2800);
  }

  /* ------------------------------------------------------------------------
     Delegación de eventos
     ------------------------------------------------------------------------ */
  const HANDLERS = {
    connect: (arg) => openConnect(arg),
    "connect-all": connectAll,
    correlate,
    discover,
    verify,
    approve: act,
    apply: act,
    reset,
    palette: openPalette,
    sort: (arg) => { state.sort = arg; save(); render(); },
    "open-side": openSide,
    "close-side": closeSide,
    "close-org": closeOrg,
    "noop-org": () => { closeOrg(); toast("En esta demo solo hay una organización."); },
    "hide-onboarding": () => { state.hideOnb = true; save(); render(); toast("Guía oculta. Puedes recuperarla desde la barra lateral."); },
    "show-onboarding": () => { state.hideOnb = false; save(); render(); go("inicio"); }
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".org")) closeOrg();
    const el = e.target.closest("[data-action]");
    if (!el || el.disabled) return;
    const fn = HANDLERS[el.dataset.action];
    if (!fn) return;
    e.preventDefault();
    fn(el.dataset.arg);
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
    if (e.key === "Escape") {
      if (!orgMenu.hidden) { closeOrg(); orgBtn.focus(); }
      if (app.classList.contains("side-open")) { closeSide(); menuBtn.focus(); }
    }
  });

  /* ------------------------------------------------------------------------
     Arranque
     ------------------------------------------------------------------------ */
  // El aviso «idioma» llega al cargar la página y cada vez que se cambia de idioma.
  current = location.hash.slice(1) || "inicio";
  document.addEventListener("idioma", () => { render(); showView(current, false); });
})();
