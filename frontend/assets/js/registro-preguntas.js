/* Preguntas de la encuesta de registro (registro.html).
   - id: columna de la tabla encuesta_validacion en Supabase.
   - opciones: [valor que se guarda, texto en español, texto en inglés].
   - varias: se puede marcar más de una; max limita cuántas.
   - solas: opciones que no se combinan con las demás.
   Si cambias una pregunta, sube VERSION para no mezclar respuestas de encuestas distintas. */
(() => {
  "use strict";

  const VERSION = 1;

  const PREGUNTAS = [
    {
      id: "rol",
      texto: { es: "¿Qué haces en tu trabajo?", en: "What do you do at work?" },
      opciones: [
        ["soc", "Analista de SOC", "SOC analyst"],
        ["vulnerabilidades", "Gestión de vulnerabilidades", "Vulnerability management"],
        ["red-team", "Red team o pentesting", "Red team or pentesting"],
        ["responsable", "Dirijo seguridad o soy CISO", "I lead security or I'm the CISO"],
        ["ti", "TI, infraestructura o desarrollo", "IT, infrastructure or development"],
        ["consultoria", "Consultoría o servicio gestionado", "Consulting or managed services"],
        ["otro", "Otra cosa", "Something else"],
      ],
    },
    {
      id: "tamano",
      texto: { es: "¿Cuántas personas trabajan en tu organización?", en: "How many people work in your organization?" },
      opciones: [
        ["1-50", "Hasta 50", "Up to 50"],
        ["51-250", "De 51 a 250", "51 to 250"],
        ["251-1000", "De 251 a 1000", "251 to 1,000"],
        ["mas-1000", "Más de 1000", "More than 1,000"],
        ["varios-clientes", "Trabajo para varios clientes", "I work for several clients"],
      ],
    },
    {
      id: "escaner",
      varias: true,
      solas: ["ninguno", "no-digo"],
      texto: { es: "¿Con qué buscan vulnerabilidades?", en: "What do you use to find vulnerabilities?" },
      opciones: [
        ["qualys", "Qualys", "Qualys"],
        ["tenable", "Tenable o Nessus", "Tenable or Nessus"],
        ["rapid7", "Rapid7", "Rapid7"],
        ["defender", "Microsoft Defender", "Microsoft Defender"],
        ["otro", "Otra herramienta", "Another tool"],
        ["ninguno", "No usamos ninguna", "We don't use any"],
        ["no-digo", "Prefiero no decirlo", "I'd rather not say"],
      ],
    },
    {
      id: "tiempo_cve",
      texto: {
        es: "La última vez que salió un CVE crítico, ¿cuánto tardaron en saber qué equipos estaban afectados?",
        en: "Last time a critical CVE came out, how long did it take to know which machines were affected?",
      },
      opciones: [
        ["menos-1h", "Menos de una hora", "Less than an hour"],
        ["horas", "Unas horas", "A few hours"],
        ["1-3-dias", "Entre uno y tres días", "One to three days"],
        ["mas-3-dias", "Más de tres días", "More than three days"],
        ["sin-certeza", "Nunca lo supimos con certeza", "We never knew for sure"],
        ["no-me-toco", "No me ha tocado", "I haven't been through one"],
      ],
    },
    {
      id: "metodo_cve",
      varias: true,
      solas: ["no-se"],
      texto: { es: "¿Cómo lo averiguaron, o cómo lo harían?", en: "How did you find out, or how would you?" },
      opciones: [
        ["escaneo", "Lanzando un escaneo", "Running a scan"],
        ["excel", "Cruzando exportaciones en Excel", "Cross-checking exports in Excel"],
        ["scripts", "Con scripts propios", "With our own scripts"],
        ["edr", "Consultando el EDR", "Querying the EDR"],
        ["preguntando", "Preguntando a cada equipo", "Asking each team"],
        ["proveedor", "Nos avisó un proveedor", "A vendor told us"],
        ["no-se", "No lo sé", "I don't know"],
      ],
    },
    {
      id: "mas_trabajo",
      varias: true,
      max: 2,
      texto: { es: "¿Qué parte les da más trabajo?", en: "Which part takes the most work?" },
      opciones: [
        ["inventario", "Saber qué equipos tenemos", "Knowing which machines we have"],
        ["cruzar", "Cruzar datos de varias herramientas", "Matching data from several tools"],
        ["priorizar", "Decidir qué va primero", "Deciding what goes first"],
        ["responsable", "Encontrar al responsable de cada equipo", "Finding who owns each machine"],
        ["parche", "Conseguir que se aplique el parche", "Getting the patch applied"],
        ["comprobar", "Comprobar que quedó resuelto", "Checking it was really fixed"],
      ],
    },
    {
      id: "cierre",
      texto: {
        es: "Cuando se cierra un ticket, ¿cómo comprueban que el riesgo desapareció?",
        en: "When a ticket is closed, how do you check the risk is gone?",
      },
      opciones: [
        ["reescaneo", "Volvemos a escanear", "We scan again"],
        ["explotacion", "Probamos si todavía se puede explotar", "We test whether it can still be exploited"],
        ["graves", "Solo lo comprobamos en los casos graves", "We only check the serious ones"],
        ["confianza", "Confiamos en quien aplicó el parche", "We trust whoever applied the patch"],
        ["no", "No lo comprobamos", "We don't check"],
        ["no-se", "No lo sé", "I don't know"],
      ],
    },
    {
      id: "frenos",
      varias: true,
      max: 2,
      solas: ["nada"],
      texto: { es: "¿Qué te frenaría para probar Pacifics?", en: "What would stop you from trying Pacifics?" },
      opciones: [
        ["datos", "Dar acceso a nuestros datos", "Giving access to our data"],
        ["startup", "Que sea una empresa nueva", "That it's a new company"],
        ["certificaciones", "Que aún no tenga certificaciones", "That it has no certifications yet"],
        ["ia", "Que la IA se equivoque", "AI getting it wrong"],
        ["integracion", "Conectarlo con lo que ya usamos", "Connecting it to what we already use"],
        ["presupuesto", "El presupuesto", "Budget"],
        ["nada", "Nada, lo probaría", "Nothing, I'd try it"],
      ],
    },
    {
      id: "decide",
      texto: { es: "¿Quién decide si se compra una herramienta así?", en: "Who decides whether to buy a tool like this?" },
      opciones: [
        ["yo", "Yo", "I do"],
        ["seguridad", "Quien dirige seguridad", "The head of security"],
        ["ti", "Quien dirige TI", "The head of IT"],
        ["direccion", "La dirección general", "Senior management"],
        ["comite", "Un comité o el área de compras", "A committee or procurement"],
        ["no-se", "No lo sé", "I don't know"],
      ],
    },
    {
      id: "pago_mensual",
      texto: {
        es: "Si les ahorrara ese trabajo, ¿cuánto pagaría tu organización al mes?",
        en: "If it saved you that work, how much would your organization pay per month?",
      },
      opciones: [
        ["menos-200", "Menos de 200 USD", "Under 200 USD"],
        ["200-1000", "Entre 200 y 1000 USD", "200 to 1,000 USD"],
        ["1000-5000", "Entre 1000 y 5000 USD", "1,000 to 5,000 USD"],
        ["mas-5000", "Más de 5000 USD", "Over 5,000 USD"],
        ["no-pagaria", "No pagaría por esto", "We wouldn't pay for this"],
        ["no-se", "No lo sé", "I don't know"],
      ],
    },
    {
      id: "compromiso",
      texto: { es: "¿Qué te gustaría hacer ahora?", en: "What would you like to do now?" },
      opciones: [
        ["piloto", "Probarlo con un caso nuestro ya resuelto", "Try it on a case we already solved"],
        ["demo", "Ver una demo de 20 minutos", "See a 20-minute demo"],
        ["novedades", "Que me avisen cuando haya novedades", "Hear from you when there's news"],
        ["nada", "Nada por ahora, solo quería opinar", "Nothing for now, I just wanted to weigh in"],
      ],
    },
  ];

  Object.assign(window.Pacifics, { encuesta: { VERSION, PREGUNTAS } });
})();
