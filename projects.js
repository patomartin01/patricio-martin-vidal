// Contenido de cada caso. Solo datos que salen de archivos o que Pato confirmó.
// "draft: true" = falta que Pato confirme rol, resultado o permiso de mostrarlo.
window.PROJECTS = [
  {
    id: "navana",
    name: "Navana",
    line: "Cabins in nature",
    draft: true,
    video: "videos/navana.mp4", raw: true, cover: "media/navana/modelo/portada.jpg", // último modelo (D154, dic 2026); video = sus fotos con zoom lento (tools/navana_video.py), sin intro que recortar
    gallery: ["media/navana/modelo/entrada.jpg", "media/navana/modelo/fogata.jpg", "media/navana/modelo/interior.jpg", "media/navana/modelo/claro.jpg"],
    why: "I love nature and real connections. That’s why I’m building Navana: cabins in nature.",
    problem: "Staying in nature in Mexico meant improvised glamping or a boutique at about 500 USD a night. Nothing in between.",
    built: "The tools to run it and decide with data: Navana OS for operations and a competitor tracker for rates and occupancy.",
    role: "Founder and CEO: business model, finances and fundraising. I built the tools to run it with AI. The public site is by Cakao Studio.",
    stack: "",
    result: "More than 350 landowners on the waitlist.",
    url: "",
    es: { result: "Más de 350 dueños de terreno en lista de espera.", role: "Fundador y CEO: modelo de negocio, finanzas y levantamiento de capital. Las herramientas para operarlo las construí yo con IA. El sitio público es de Cakao Studio.", problem: "Quedarse en la naturaleza en México era glamping improvisado o una boutique de unos 500 USD la noche. Nada en medio.", line: "Cabañas en la naturaleza",
      why: "Me encanta la naturaleza y las conexiones reales. Por eso construyo Navana: cabañas en la naturaleza.",
      built: "Las herramientas para operarlo y decidir con datos: Navana OS para la operación y un monitoreo de competencia para tarifas y ocupación." },
    // las herramientas de Navana viven dentro de su caso, no como proyectos aparte
    parts: [
      { id: "navana-os",
        name: "Navana OS",
        line: "Operating system for a cabin startup",
        draft: true,
        video: "videos/navana-os.mp4", cover: "videos/navana-os.jpg", gallery: [], // grabación: mapa (lista borrosa), tarifas, insights, mercado anónimo
        problem: "Bookings, cleaning, door codes, leads and investor relations lived across spreadsheets and chats.",
        built: "An internal admin on top of the public site: lead pipeline, bookings, cleaning, smart-lock PINs, market intelligence and investor tools, behind role-based access.",
        role: "I designed it and built it with a partner.",
        stack: "React · TypeScript · Vite · Supabase (RLS, RPC, Edge Functions) · Vercel",
        result: "It’s how we run Navana: leads, bookings, cleaning and investors in one place.",
        url: "",
        es: { result: "Es con lo que operamos Navana: leads, reservas, limpieza e inversionistas en un solo lugar.", role: "Lo diseñé y lo construí con un socio.", line: "Sistema operativo para una startup de cabañas",
          problem: "Reservas, limpieza, códigos de puerta, leads y relación con inversionistas vivían entre hojas de cálculo y chats.",
          built: "Un admin interno sobre el sitio público: pipeline de leads, reservas, limpieza, PINs de cerraduras inteligentes, inteligencia de mercado y herramientas para inversionistas, con acceso por roles." }
      },
      { id: "benchmark",
        name: "Competitor Benchmark Tracker",
        line: "Competitor tracking for a cabin startup",
        draft: true,
        video: "videos/benchmark.mp4", cover: "videos/benchmark.jpg",
        problem: "The financial model of a cabin startup ran on occupancy and rate assumptions. Nobody knew if the direct competitor was actually full, or at what price.",
        built: "A collector in plain Python that snapshots a competitor’s public availability twice a day across 7 locations and 120 nights, plus a dashboard that turns it into plain-language reads: weekend fill, rate curves and measured occupancy vs. the model. It feeds the Market module of Navana OS.",
        role: "I designed and built it end to end.",
        stack: "Python 3.12 (standard library) · CSV/gzip · vanilla JS + SVG · Supabase Edge Function",
        result: "Running since Dec 15, 2026. About 880 searches per run, zero errors in the first four runs. Occupancy reads are still preliminary.",
        url: "",
        es: { role: "Lo diseñé y lo construí de punta a punta.", line: "Monitoreo de competencia para una startup de cabañas",
          problem: "El modelo financiero de una startup de cabañas dependía de supuestos de ocupación y tarifa. Nadie sabía si el competidor directo de verdad se llenaba, ni a qué precio.",
          built: "Un recolector en Python puro que toma dos veces al día la disponibilidad pública de un competidor en 7 ubicaciones y 120 noches, y un tablero que lo traduce a lecturas claras: llenado de fin de semana, curvas de tarifa y ocupación medida contra el modelo. Alimenta el módulo de Mercado de Navana OS.",
          result: "Corriendo desde el 15 de diciembre de 2026. Unas 880 búsquedas por corrida y cero errores en las primeras cuatro. Las lecturas de ocupación todavía son preliminares." }
      }
    ]
  },
  {
    id: "opalo",
    name: "Ópalo",
    line: "Hands-on AI mentoring program",
    draft: true,
    video: "videos/opalo.mp4", cover: "videos/opalo.jpg",
    problem: "Non-technical professionals use AI to ask questions, not to build anything that saves them work.",
    built: "A six-module 1:1 live program, from setting up Claude, GitHub and Vercel to a RAG search engine and a capstone, using a 70/20/10 method. Plus a platform to publish courses, invite students and schedule live sessions.",
    role: "I designed the program, teach it and built the platform.",
    stack: "Next.js 15 · React · Supabase · Resend · Google Calendar API · Three.js",
    result: "Live, with students taking the program.",
    url: "https://opalo-alpha.vercel.app",
    es: { role: "Diseñé el programa, lo doy y construí la plataforma.", result: "En línea y con alumnos tomando el programa.", line: "Programa de mentoría práctica en IA",
      problem: "Profesionistas no técnicos usan la IA para hacer preguntas, no para construir algo que les ahorre trabajo.",
      built: "Un programa en vivo 1:1 de seis módulos, desde configurar Claude, GitHub y Vercel hasta un buscador con RAG y un proyecto final, con método 70/20/10. Más una plataforma para publicar cursos, invitar alumnos y agendar sesiones en vivo." }
  },
  {
    id: "ai-superpowers",
    name: "AI Superpowers",
    line: "AI workshop campaign",
    draft: true,
    video: "videos/ai-superpowers.mp4", cover: "videos/ai-superpowers.jpg",
    problem: "Every workshop started from scratch: invitation, sign-up and follow-up.",
    built: "Landing page, email invitation and an AI profiler for a workshop on AI agents and no-code development.",
    role: "I designed and built it for Xertica.",
    stack: "HTML · Node · Apps Script · Cloud Run · Gemini",
    result: "It became the template to launch each new workshop.",
    url: "https://xertica-workshop-ai-superpowers.vercel.app",
    es: { problem: "Cada taller empezaba de cero: invitación, registro y seguimiento.", role: "Lo diseñé y lo construí para Xertica.", result: "Quedó como la plantilla para lanzar cada taller nuevo.", line: "Campaña de talleres de IA",
      built: "Landing, invitación por correo y un perfilador con IA para un taller de agentes de IA y desarrollo sin código." }
  },
  {
    id: "msp-finops",
    name: "MSP FinOps",
    line: "Landing and CRM for a FinOps service",
    draft: true,
    video: "videos/msp-finops.mp4", cover: "videos/msp-finops.jpg",
    problem: "Variable cloud costs take predictability away from a company’s finances.",
    built: "Public landing page and an internal CRM portal for a cloud FinOps managed service.",
    role: "I designed and built it for Xertica.",
    stack: "HTML · JavaScript · Firebase · Vercel",
    result: "Landing live, with its prospect portal.",
    url: "https://xertica-msp-finops.vercel.app",
    es: { result: "Landing en línea, con su portal de prospectos.", role: "La diseñé y la construí para Xertica.", problem: "Los costos variables de la nube le quitan predictibilidad a las finanzas de una empresa.", line: "Landing y CRM para un servicio FinOps",
      built: "Landing pública y un portal CRM interno para un servicio administrado de FinOps en la nube." }
  }
  ,{
    id: "herramienta-commit",
    name: "Inteligencia de Consumo",
    line: "Cloud consumption against contracts, for a sales team",
    draft: true, // falta permiso de Xertica. Demo de staging con nombres, IDs y montos alterados en el navegador antes de capturar
    video: "videos/herramienta-commit.mp4", cover: "videos/herramienta-commit.jpg",
    problem: "Every client’s contracts and cloud consumption lived in spreadsheets.",
    built: "A console that crosses each account’s GCP consumption with its commits and contracts, with progress, risk lights and AI-drafted proposals. Company sign-in only.",
    role: "I designed and built it for Xertica’s sales team.",
    stack: "React · Vite · Express on Cloud Run · Firestore · Google Sheets · Gemini",
    result: "More business: the sales team understands how each client consumes and decides where to grow, strategically.",
    url: "",
    es: { role: "La diseñé y la construí para el equipo comercial de Xertica.", line: "Consumo de nube contra contratos, para el equipo comercial",
      problem: "Los contratos y el consumo de nube de cada cliente vivían en hojas de cálculo.",
      built: "Una consola que cruza el consumo de GCP de cada cuenta con sus commits y contratos, con avance, semáforos de riesgo y propuestas armadas con IA. Solo se entra con cuenta de la empresa.",
      result: "Más negocio: el equipo comercial entiende cómo consume cada cliente y decide con estrategia dónde crecer." }
  }
  ,{
    id: "apeto",
    name: "APETO",
    line: "Brand and pre-launch site for an empanada kiosk",
    draft: true,
    video: "videos/apeto.mp4", cover: "videos/apeto.jpg", gallery: ["covers/apeto-personaje.jpg", "covers/apeto-menu.jpg"],
    problem: "A new brand had to be born with a face and a voice before opening day.",
    built: "Brand book, pre-launch landing and a four-phase social plan for a puff-pastry empanada kiosk in Mexico City. Reference images and the character sketch were made with AI (Gemini); an illustrator redraws them in vector.",
    role: "Brand, site and social plan, made with AI.",
    stack: "Vite · GSAP · Lenis · Gemini (images) · HyperFrames",
    result: "Brand and site ready for opening.",
    url: "",
    es: { result: "Marca y sitio listos para la apertura.", role: "Marca, sitio y plan de redes, hechos con IA.", problem: "Una marca nueva tenía que nacer con cara y voz antes de abrir.", line: "Marca y web de preapertura para un kiosko de empanadas",
      built: "Manual de marca, landing de preapertura y un plan de redes en cuatro fases para un kiosko de empanadas de hojaldre en la CDMX. Las imágenes de referencia y el boceto del personaje se hicieron con IA (Gemini); un ilustrador los pasa a vector." }
  }
  ,{
    id: "nao",
    name: "NAO",
    line: "App for off-road motorcycle group rides",
    draft: true,
    video: "videos/nao.mp4", cover: "videos/nao.jpg",
    problem: "Organizing group rides on dirt roads happened across chats.",
    built: "A garage, crews with invite codes, route proposals and voting, rides with RSVP and checklist, maps and live route recording. Web and mobile app.",
    role: "I designed and built it.",
    stack: "Next.js · Supabase · Capacitor · MapLibre · Web Push",
    result: "Live on the web and as a mobile app.",
    url: "https://nao-club-three.vercel.app",
    es: { result: "En línea como web y como app móvil.", role: "La diseñé y la construí.", line: "App para rodadas en grupo de moto de terracería",
      problem: "Organizar rodadas en grupo por terracería pasaba entre chats.",
      built: "Garaje, crews con clave de invitación, propuesta y votación de rutas, rodadas con confirmación y checklist, mapas y grabación de ruta en vivo. Web y app móvil." }
  }
  ,{
    id: "padelite",
    name: "Padelite",
    line: "Operations dashboard for a padel club",
    draft: true,
    video: "videos/padelite.mp4", cover: "videos/padelite.jpg",
    problem: "A club loses bookings after hours: on a Sunday at 9 pm people book somewhere else.",
    built: "A demo for a five-court club in Mexico City: today’s schedule, the agent’s inbox, occupancy, players, competitors and channels. Sample data.",
    role: "I designed the proposal and built the dashboard with the Ascenta team.",
    stack: "Next.js · Tailwind · Zustand · Recharts",
    result: "A working demo, ready to show the club.",
    url: "",
    es: { result: "Una demo que ya funciona, lista para enseñarle al club.", role: "Diseñé la propuesta y construí el tablero con el equipo de Ascenta.", problem: "Un club pierde reservas fuera de horario: un domingo a las 9 pm la gente reserva en otro lado.", line: "Tablero de operación para un club de pádel",
      built: "Una demo para un club de 5 canchas en la CDMX: agenda del día, bandeja del agente, ocupación, jugadores, competencia y canales. Con datos de ejemplo." }
  }
  ,{
    id: "andrea",
    name: "Andrea Reyes",
    line: "Architecture portfolio",
    draft: true,
    video: "videos/andrea.mp4", cover: "covers/andrea.jpg",
    problem: "Her work lived in a PDF nobody scrolled to the end.",
    built: "A site for an architect’s work from 2023 to 2026: a 3D scene that changes shape as you scroll, projects that open from their image and a category filter.",
    role: "I designed and built the site.",
    stack: "HTML · CSS · JavaScript · Three.js · GSAP · Lenis · Vercel",
    result: "Her work now opens like a walk through her projects, not a file to download.",
    url: "https://portafolio-andrea-jet.vercel.app",
    es: { result: "Su obra ahora se recorre como un paseo por sus proyectos, no como un archivo que descargar.", role: "Diseñé y construí el sitio.", line: "Portafolio de arquitectura",
      problem: "Su obra vivía en un PDF que nadie terminaba de recorrer.",
      built: "Un sitio para la obra de una arquitecta de 2023 a 2026: una escena 3D que cambia de forma con el scroll, proyectos que se abren desde su imagen y filtro por categoría." }
  }
];
// orden en que se muestran
const ORDER = ["navana", "herramienta-commit", "andrea", "nao", "opalo", "ai-superpowers", "apeto", "padelite", "msp-finops"];
window.PROJECTS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
// tipo de trabajo y para quién, para el índice
const KIND = { navana: ["Proyecto propio", "Own venture", "Navana"], benchmark: ["Datos", "Data", "Navana"], "navana-os": ["Producto", "Product", "Navana"], opalo: ["Educación", "Education", "Ópalo"],
  "ai-superpowers": ["Campaña", "Campaign", "Xertica"], "msp-finops": ["Campaña", "Campaign", "Xertica"], "herramienta-commit": ["Herramienta interna", "Internal tool", "Xertica"],
  apeto: ["Marca", "Brand", "APETO"], nao: ["App", "App", "NAO"], padelite: ["Demo", "Demo", "Ascenta"],
  andrea: ["Sitio web", "Website", "Andrea Reyes"] };
window.PROJECTS.forEach(p => { const k = KIND[p.id] || []; p.kind = k[1]; p.org = k[2]; (p.es ||= {}).kind = k[0]; });
