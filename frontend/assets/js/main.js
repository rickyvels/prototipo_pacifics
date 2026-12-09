/* ==========================================================================
   Pacifics — interacciones del sitio (prototipo, sin dependencias)
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     Iconos (trazos de 24x24, estilo lineal)
     Uso en HTML: <span class="ico" data-icon="arrow"></span>
     ------------------------------------------------------------------------ */
  const SHIELD = '<path d="M12 3 5 6v5.2c0 4.4 3 8.2 7 9.8 4-1.6 7-5.4 7-9.8V6l-7-3Z"/>';
  const ICONS = {
    arrow: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
    "arrow-right": '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    "chevron-right": '<path d="m9 6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5 10 17.5 19 7"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    shield: SHIELD,
    "shield-alert": SHIELD + '<path d="M12 8.5v3.5M12 15.5h.01"/>',
    "shield-check": SHIELD + '<path d="m9 12 2 2 4-4.2"/>',
    "shield-question": SHIELD + '<path d="M10 9.6a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3M12 15.5h.01"/>',
    cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.9 9a4.75 4.75 0 0 1-.4 9.5H7Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    "user-x": '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 11-5.7M16.5 15.5l4.5 4.5M21 15.5 16.5 20"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    bug: '<rect x="7" y="8" width="10" height="12" rx="5"/><path d="M9 8V7a3 3 0 0 1 6 0v1M12 12v8M3 13h4M17 13h4M4 7.5 7 9.5M20 7.5l-3 2M4 19.5l3-2M20 19.5l-3-2"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    server: '<rect x="3" y="3.5" width="18" height="7.5" rx="2"/><rect x="3" y="13" width="18" height="7.5" rx="2"/><path d="M7 7.25h.01M7 16.75h.01"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    branch: '<circle cx="6" cy="5.5" r="2.5"/><circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="7.5" r="2.5"/><path d="M6 8v8M18 10c0 4.5-5 4-10.4 7.2"/>',
    bell: '<path d="M6 8.5a6 6 0 0 1 12 0c0 6.5 3 8.5 3 8.5H3s3-2 3-8.5"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    "eye-off": '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7a12.8 12.8 0 0 1-2.3 3.3M6.6 6.6C4.4 8 2.8 10 2 12c1 2.5 5 7 10 7 1.7 0 3.3-.5 4.6-1.3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    unlink: '<path d="M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 0 1 4.2 7.7M8 12h3M3 3l18 18"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L3.5 17.5a2.1 2.1 0 0 0 3 3l5.9-5.9a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z"/>',
    plug: '<path d="M9 2.5v5M15 2.5v5M6 7.5h12v3.5a6 6 0 0 1-12 0V7.5ZM12 17v4.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4.5V8M9 13v1.5M15 13v1.5M2 14h2M20 14h2"/><circle cx="12" cy="3.5" r="1"/>',
    merge: '<circle cx="6" cy="5.5" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><circle cx="6" cy="18.5" r="2.5"/><path d="M6 8v8M8.5 5.5H13a5 5 0 0 1 5 5V16"/>',
    refresh: '<path d="M3.5 12a8.5 8.5 0 0 1 14.6-5.9L20.5 8.5M20.5 3.5v5h-5M20.5 12a8.5 8.5 0 0 1-14.6 5.9L3.5 15.5M3.5 20.5v-5h5"/>',
    message: '<path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3 21l1.5-5.4A8.5 8.5 0 1 1 21 12Z"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2 2"/>',
    sparkles: '<path d="M11 3.5 12.8 8.2 17.5 10l-4.7 1.8L11 16.5l-1.8-4.7L4.5 10l4.7-1.8L11 3.5Z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>',
    "file-check": '<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9l-6-6Z"/><path d="M14 3v6h6M9 15l2 2 4-4"/>',
    chart: '<path d="M3.5 3.5v17h17"/><path d="m7.5 14.5 4-4 3 3 5-6"/>',
    code: '<path d="m8 17-5-5 5-5M16 7l5 5-5 5"/>',
    hash: '<path d="M5 9h14M5 15h14M10.5 3 8.5 21M15.5 3l-2 18"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    radar: '<path d="M19.1 4.9A10 10 0 1 0 22 12"/><path d="M16.2 7.8A6 6 0 1 0 18 12"/><circle cx="12" cy="12" r="1.8"/><path d="m13.3 10.7 6.2-6.2"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/>',
    building: '<rect x="4.5" y="3" width="15" height="18" rx="1.5"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10.5 21v-3h3v3"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    phone: '<path d="M21 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.1 4.2 2 2 0 0 1 3.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V17M8 7.25v.01M12 17v-3.8a2.2 2.2 0 0 1 4.4 0V17M12 10.5V17"/>',
    play: '<path d="M8 5.5v13l10.5-6.5L8 5.5Z"/>',
    graph: '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><circle cx="18.5" cy="15" r="1.8"/><path d="M8 6h8M7 8.2l3.8 7.6M17.2 8.3 13.3 15.8M14.4 17.3l2.5-1.3"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
    leaf: '<path d="M5 19c0-8 5-13 15-14-.5 9.5-5.5 15-13.5 15"/><path d="M5 19c3-4 6-6.5 9.5-8"/>',
    scale: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6a3 3 0 0 0 5 0L5 7ZM19 7l-2.5 6a3 3 0 0 0 5 0L19 7Z"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
    alert: '<path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4M12 17h.01"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    "x-circle": '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
    "arrow-left": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>'
  };

  const renderIcons = (root = document) => {
    $$("[data-icon]", root).forEach((el) => {
      const path = ICONS[el.dataset.icon];
      if (!path || el.querySelector("svg")) return;
      el.setAttribute("aria-hidden", "true");
      el.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
        path + "</svg>";
    });
  };
  renderIcons();
  window.Pacifics = { renderIcons, ICONS };

  /* ------------------------------------------------------------------------
     Header: borde al hacer scroll
     ------------------------------------------------------------------------ */
  const header = $(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Menús desplegables (hover en escritorio, click/teclado siempre)
     ------------------------------------------------------------------------ */
  const navItems = $$(".nav__item[data-dropdown]");
  const closeAll = (except) => {
    navItems.forEach((item) => {
      if (item === except) return;
      item.classList.remove("is-open");
      const btn = $(".nav__link", item);
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  };
  navItems.forEach((item) => {
    const btn = $(".nav__link", item);
    let timer;
    const open = () => {
      clearTimeout(timer);
      closeAll(item);
      item.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    };
    const close = () => {
      item.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
    };
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      item.classList.contains("is-open") ? close() : open();
    });
    item.addEventListener("mouseenter", () => { if (window.matchMedia("(hover: hover)").matches) open(); });
    item.addEventListener("mouseleave", () => { timer = setTimeout(close, 120); });
    item.addEventListener("focusout", (e) => { if (!item.contains(e.relatedTarget)) close(); });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".nav__item")) closeAll(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openItem = navItems.find((i) => i.classList.contains("is-open"));
    closeAll();
    if (openItem) $(".nav__link", openItem).focus();
    if (document.documentElement.classList.contains("menu-open")) toggleMenu(false);
  });

  /* ------------------------------------------------------------------------
     Menú móvil
     ------------------------------------------------------------------------ */
  const menuBtn = $(".menu-btn");
  const mobileNav = $(".mobile-nav");
  function toggleMenu(force) {
    if (!menuBtn || !mobileNav) return;
    const willOpen = typeof force === "boolean" ? force : !document.documentElement.classList.contains("menu-open");
    if (willOpen && header) {
      document.documentElement.style.setProperty("--nav-top", header.getBoundingClientRect().bottom + "px");
    }
    document.documentElement.classList.toggle("menu-open", willOpen);
    menuBtn.setAttribute("aria-expanded", String(willOpen));
    menuBtn.setAttribute("aria-label", willOpen ? "Cerrar menú" : "Abrir menú");
    mobileNav.inert = !willOpen;
  }
  if (menuBtn && mobileNav) {
    mobileNav.inert = true;
    menuBtn.addEventListener("click", () => toggleMenu());
    $$("a", mobileNav).forEach((a) => a.addEventListener("click", () => toggleMenu(false)));
    window.addEventListener("resize", () => { if (window.innerWidth > 960) toggleMenu(false); });
  }

  /* ------------------------------------------------------------------------
     Copiar URL
     ------------------------------------------------------------------------ */
  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch { /* sin soporte */ }
        ta.remove();
      }
      const icon = $(".pill__copy", btn);
      btn.classList.add("is-copied");
      if (icon) { icon.dataset.icon = "check"; icon.innerHTML = ""; renderIcons(btn); }
      const status = $("#copy-status");
      if (status) status.textContent = "Copiado al portapapeles";
      setTimeout(() => {
        btn.classList.remove("is-copied");
        if (icon) { icon.dataset.icon = "copy"; icon.innerHTML = ""; renderIcons(btn); }
        if (status) status.textContent = "";
      }, 1800);
    });
  });

  /* ------------------------------------------------------------------------
     Tarjetas de integraciones que rotan
     ------------------------------------------------------------------------ */
  const logoCards = $$(".logo-card[data-names]");
  if (logoCards.length && !reduceMotion) {
    logoCards.forEach((card, idx) => {
      const names = card.dataset.names.split("|").map((n) => n.split(":"));
      let i = 0;
      const nameEl = $(".logo-card__name", card);
      const catEl = $(".logo-card__cat", card);
      setTimeout(function tick() {
        card.classList.add("is-swapping");
        setTimeout(() => {
          i = (i + 1) % names.length;
          nameEl.textContent = names[i][0];
          catEl.textContent = names[i][1] || "";
          card.classList.remove("is-swapping");
        }, 450);
        setTimeout(tick, 4200);
      }, 2400 + idx * 520);
    });
  }

  /* ------------------------------------------------------------------------
     Stack interactivo: fuentes -> Pacifics -> mensaje
     ------------------------------------------------------------------------ */
  const SOURCES = {
    vulns: {
      name: "Vulnerabilidades",
      desc: "Resultados de escáneres como Tenable y Qualys. La severidad técnica es el punto de partida, no la prioridad final.",
      msg: "Tenable reporta <b>1.284 hallazgos</b>. Solo <b>3 forman parte de una ruta</b> hacia datos críticos, y uno de ellos es de severidad media en <b>api-pagos-staging</b>.<br><br><b>¿Vemos la ruta y su evidencia?</b>",
      actions: ["Ver ruta", "Ver evidencia"]
    },
    assets: {
      name: "Activos",
      desc: "Inventarios con nombres distintos para la misma cosa. La correlación los resuelve como una sola entidad.",
      msg: "Resolví <b>10.0.4.21</b> (escáner), <b>i-0a7f3c2e</b> (cloud) y <b>api.pagos-stg</b> (pentest) como una sola entidad: <b>api-pagos-staging</b>.<br><br>Está expuesta a internet mediante un balanceador.",
      actions: ["Ver entidad", "Ver relaciones"]
    },
    identity: {
      name: "Identidades",
      desc: "Roles, cuentas de servicio y permisos: quién puede llegar a cada activo crítico, y por qué camino.",
      msg: "El rol <b>rol-pagos-exec</b> de api-pagos-staging puede leer un bucket con <b>exportaciones de transacciones</b>. Es más permiso del que el servicio necesita.<br><br><b>¿Propongo una reducción de privilegio?</b>",
      actions: ["Proponer", "Ver permisos"]
    },
    cloud: {
      name: "Cloud",
      desc: "Recursos, configuraciones y etiquetas cloud: qué está expuesto y qué datos contiene cada almacén.",
      msg: "La configuración muestra que <b>api-pagos-staging</b> está publicada en internet a través de <b>alb-public-stg</b>, y que su rol alcanza <b>s3://andina-exports-tx</b>.<br><br>Cada relación queda registrada con su fuente.",
      actions: ["Ver grafo", "Ver evidencia"]
    },
    redteam: {
      name: "Red Team",
      desc: "Hallazgos de pentests y evaluaciones ofensivas que dejan de ser un PDF y se vinculan a activos e identidades.",
      msg: "El último pentest había señalado un <b>endpoint de la API de pagos sin autenticación adecuada</b>. Ese hallazgo quedó vinculado a la entidad y a su ruta.<br><br><b>¿Vemos cómo cambia la prioridad?</b>",
      actions: ["Ver prioridad", "Ver hallazgo"]
    },
    blueteam: {
      name: "Blue Team",
      desc: "Alertas de SIEM y EDR que ganan contexto de activo, identidad y rutas conocidas en el momento del triaje.",
      msg: "Llegó una alerta de <b>inicio de sesión inusual</b> sobre una cuenta que puede alcanzar un sistema crítico y que, según una evaluación previa, <b>no tiene segundo factor</b>.<br><br>Subí su prioridad y adjunté el contexto.",
      actions: ["Asignar", "Ver contexto"]
    }
  };

  const stage = $(".stack__stage");
  if (stage) {
    const svg = $(".stack__svg", stage);
    const sourceBtns = $$(".source", stage);
    const agent = $(".agent__ring", stage);
    const chat = $(".chat", stage);
    const msgEl = $(".chat__msg", stage);
    const actionsEl = $(".chat__actions", stage);
    const descName = $(".stack__desc strong");
    const descText = $(".stack__desc span");
    let active = "vulns";
    let paths = {};
    let outPath;

    const draw = () => {
      if (!svg || getComputedStyle(svg).display === "none") return;
      const box = stage.getBoundingClientRect();
      const a = agent.getBoundingClientRect();
      const c = chat.getBoundingClientRect();
      const ax = a.left - box.left;
      const ay = a.top - box.top + a.height / 2;
      const tilesRight = Math.max(...sourceBtns.map((b) => b.getBoundingClientRect().right)) - box.left;
      const defs =
        '<defs><linearGradient id="flow-grad" x1="0" x2="1" y1="0" y2="0">' +
        '<stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#34d399"/></linearGradient></defs>';
      let html = defs;
      paths = {};
      sourceBtns.forEach((b, i) => {
        const r = b.getBoundingClientRect();
        const leftCol = r.right - box.left < tilesRight - 4;
        const y = r.top - box.top + r.height / 2 + (leftCol ? 9 : -9);
        const x1 = tilesRight;
        const spread = (i - (sourceBtns.length - 1) / 2) * 7;
        const y2 = ay + spread;
        const mx = x1 + (ax - x1) * 0.55;
        const d = `M ${x1} ${y} C ${mx} ${y}, ${mx} ${y2}, ${ax} ${y2}`;
        html += `<path data-key="${b.dataset.source}" d="${d}"/>`;
      });
      const ox = a.right - box.left;
      const cx = c.left - box.left;
      const cy = c.top - box.top + Math.min(64, c.height / 2);
      const omx = ox + (cx - ox) * 0.5;
      html += `<path class="is-out" data-out d="M ${ox} ${ay} C ${omx} ${ay}, ${omx} ${cy}, ${cx} ${cy}"/>`;
      svg.innerHTML = html;
      $$("path[data-key]", svg).forEach((p) => (paths[p.dataset.key] = p));
      outPath = $("path[data-out]", svg);
      highlight();
    };

    const highlight = () => {
      Object.entries(paths).forEach(([k, p]) => p.classList.toggle("is-active", k === active));
      if (outPath) outPath.classList.add("is-active");
    };

    const select = (key, focus = false) => {
      if (!SOURCES[key]) return;
      active = key;
      sourceBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.source === key)));
      const s = SOURCES[key];
      msgEl.classList.add("is-fading");
      setTimeout(() => {
        msgEl.innerHTML = s.msg;
        actionsEl.innerHTML = s.actions.map((t) => `<span>${t}</span>`).join("");
        msgEl.classList.remove("is-fading");
      }, reduceMotion ? 0 : 200);
      descName.textContent = s.name;
      descText.textContent = s.desc;
      highlight();
      if (focus) sourceBtns.find((b) => b.dataset.source === key)?.focus();
    };

    sourceBtns.forEach((b) => b.addEventListener("click", () => select(b.dataset.source)));
    select(active);
    draw();
    if ("ResizeObserver" in window) new ResizeObserver(() => draw()).observe(stage);
    else window.addEventListener("resize", draw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }

  /* ------------------------------------------------------------------------
     Pestañas (escenarios)
     ------------------------------------------------------------------------ */
  $$("[role='tablist']").forEach((list) => {
    const tabs = $$("[role='tab']", list);
    const activate = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (e) => {
        let next;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); activate(next, true); }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Acordeones
     ------------------------------------------------------------------------ */
  $$(".acc").forEach((acc) => {
    const single = acc.hasAttribute("data-single");
    const items = $$(".acc__item", acc);
    const setOpen = (item, on) => {
      item.classList.toggle("is-open", on);
      $(".acc__btn", item).setAttribute("aria-expanded", String(on));
      $(".acc__panel", item).inert = !on;
    };
    items.forEach((item) => {
      setOpen(item, item.classList.contains("is-open"));
      $(".acc__btn", item).addEventListener("click", () => {
        const on = !item.classList.contains("is-open");
        if (single && on) items.forEach((other) => other !== item && setOpen(other, false));
        setOpen(item, on);
      });
    });
  });

  /* ------------------------------------------------------------------------
     Consola: contadores y barras al entrar en pantalla
     ------------------------------------------------------------------------ */
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const animateConsole = (consoleEl) => {
    $$("[data-count]", consoleEl).forEach((el) => {
      const target = parseInt(el.dataset.count, 10);
      if (reduceMotion) { el.textContent = fmt(target); return; }
      const start = performance.now();
      const dur = 1100;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = fmt(Math.round(target * eased));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    $$(".sev__fill", consoleEl).forEach((el) => (el.style.width = el.dataset.width));
  };

  /* ------------------------------------------------------------------------
     Aparición al hacer scroll
     ------------------------------------------------------------------------ */
  const consoleEl = $(".console");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          if (entry.target === consoleEl) animateConsole(consoleEl);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    $$(".reveal, .chart").forEach((el) => io.observe(el));
    if (consoleEl) io.observe(consoleEl);
  } else {
    $$(".reveal, .chart").forEach((el) => el.classList.add("is-in"));
    if (consoleEl) animateConsole(consoleEl);
  }

  /* ------------------------------------------------------------------------
     Filtro de capacidades por estado
     ------------------------------------------------------------------------ */
  $$("[data-filter-group]").forEach((group) => {
    const target = $(`[data-filter-target="${group.dataset.filterGroup}"]`);
    if (!target) return;
    const buttons = $$("[data-filter]", group);
    const status = $("[data-filter-status]", group);
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.dataset.filter;
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        let shown = 0;
        $$("[data-status]", target).forEach((card) => {
          const on = f === "all" || card.dataset.status === f;
          card.hidden = !on;
          if (on) shown++;
        });
        if (status) status.textContent = `${shown} capacidades visibles`;
      });
    });
  });

  /* ------------------------------------------------------------------------
     Gráfico de barras: tooltip al pasar el puntero o enfocar con teclado
     ------------------------------------------------------------------------ */
  $$(".chart__plot").forEach((plot) => {
    const tip = $(".chart__tip", plot);
    if (!tip) return;
    const show = (bar) => {
      $("strong", tip).textContent = bar.dataset.tipTitle || "";
      $("span", tip).textContent = bar.dataset.tip || "";
      tip.hidden = false;
      const p = plot.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      const w = tip.offsetWidth;
      let left = b.right - p.left + 10;
      if (left + w > p.width) left = Math.max(0, b.right - p.left - w - 10);
      tip.style.left = left + "px";
      tip.style.top = (b.top - p.top + b.height / 2 - tip.offsetHeight / 2) + "px";
    };
    const hide = () => { tip.hidden = true; };
    $$(".bar", plot).forEach((bar) => {
      bar.addEventListener("pointerenter", () => show(bar));
      bar.addEventListener("pointerleave", hide);
      bar.addEventListener("focus", () => show(bar));
      bar.addEventListener("blur", hide);
    });
  });

  /* ------------------------------------------------------------------------
     Formularios (demo multipaso y reporte de incidente)
     Prototipo: no se envía nada a ningún servidor.
     ------------------------------------------------------------------------ */
  const validateFields = (scope) => {
    let ok = true;
    let first;
    $$("[required]", scope).forEach((field) => {
      const valid = field.checkValidity();
      field.setAttribute("aria-invalid", String(!valid));
      if (!valid && !first) first = field;
      ok = ok && valid;
    });
    const err = $(".form__error", scope);
    if (err) err.hidden = ok;
    if (first) first.focus();
    return ok;
  };

  $$("form[data-steps]").forEach((form) => {
    const steps = $$(".form__step", form);
    const bars = $$(".progress__bars i");
    const label = $(".progress__step-label");
    const count = $(".progress__count");
    let current = 0;
    const show = (i) => {
      steps.forEach((s, idx) => (s.hidden = idx !== i));
      bars.forEach((b, idx) => b.classList.toggle("is-done", idx <= i));
      if (label) label.textContent = steps[i].dataset.label || "";
      if (count) count.textContent = `Paso ${i + 1} de ${steps.length}`;
      current = i;
      const firstInput = $("input, select, textarea", steps[i]);
      if (firstInput && i > 0) firstInput.focus();
    };
    form.addEventListener("click", (e) => {
      const next = e.target.closest("[data-next]");
      const back = e.target.closest("[data-back]");
      if (next) { e.preventDefault(); if (validateFields(steps[current])) show(current + 1); }
      if (back) { e.preventDefault(); show(current - 1); }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateFields(steps[current])) return;
      finish(form);
    });
    show(0);
  });

  $$("form[data-single]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateFields(form)) return;
      finish(form);
    });
  });

  function finish(form) {
    const done = document.getElementById(form.dataset.done);
    if (!done) return;
    form.hidden = true;
    const progress = $(".progress");
    if (progress) progress.hidden = true;
    done.hidden = false;
    done.focus();
  }

  $$("input, select, textarea").forEach((f) =>
    f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true" && f.checkValidity()) f.setAttribute("aria-invalid", "false"); })
  );
})();
