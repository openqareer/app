import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 24/12/2026. */
export const ES_AI_JOB_SEARCH_TOOLS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'herramientas-ia-para-buscar-trabajo',
  title: 'Herramientas de IA para buscar trabajo: cuál usar y cuándo',
  description:
    'Herramientas de IA para buscar trabajo en España: asistentes generales, creadores de CV, seguimiento de candidaturas y encaje con ofertas, con sus precios.',
  h1: 'Herramientas de IA para buscar trabajo',
  crumb: 'Herramientas de IA',
  eyebrow: 'Buscar trabajo',
  lead: 'Cada herramienta resuelve una parte distinta: redactar, maquetar el currículum, ordenar candidaturas o comparar tu perfil con una oferta. Conviene elegir según el paso que más te cuesta.',
  short: {
    text: 'Para redactar y preparar entrevistas sirve un asistente general como ChatGPT, Claude o Gemini. Para maquetar el currículum, Kickresume, Rezi o Europass; para llevar el control de las candidaturas, Huntr. Para ver si encajas en una oferta, InfoJobs lo calcula dentro de su portal y OpenQareer selecciona ofertas para tu puesto y las compara con tu currículum.',
    table: {
      caption: 'Qué usar según la tarea',
      head: ['Necesitas', 'Opciones'],
      rows: [
        ['Redactar y practicar', 'ChatGPT, Claude, Gemini'],
        ['Un currículum maquetado', 'Kickresume, Rezi, Europass'],
        ['Controlar candidaturas', 'Huntr'],
        ['Encaje con ofertas', 'InfoJobs, OpenQareer'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver tu encaje con ofertas',
    href: '/signup',
    note: 'Compara tu currículum con las ofertas seleccionadas para tu puesto y señala lo que falta.',
    signedIn: true,
  },
  sections: [
    {
      id: 'asistentes',
      title: 'Asistentes generales: ChatGPT, Claude y Gemini',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Su punto fuerte es la flexibilidad. Puedes pegar la oferta, pedir preguntas de entrevista, ensayar respuestas o acortar una carta. La calidad depende de lo que les cuentes. Si quieres instrucciones listas para copiar, están en la guía sobre el currículum con IA.',
        },
        {
          kind: 'table',
          caption: 'Precios al mes según cada web',
          head: ['Herramienta', 'Gratis', 'De pago'],
          rows: [
            ['ChatGPT', '0 €', 'Go 8 €, Plus 23 €, Pro desde 103 €'],
            ['Claude', '0 $', 'Pro 20 $; 17 $ con pago anual'],
            ['Gemini', '0 €', 'Plus 4,99 €, Pro 21,99 €'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'ChatGPT gratis ofrece chats de texto ilimitados, sujetos a medidas contra abusos, y limita los mensajes con archivos adjuntos. Claude gratis tiene un uso limitado cada cinco horas y cada semana. El plan sin coste de Gemini incluye Deep Research y Canvas.',
          sourceIds: ['chatgpt', 'claude', 'gemini'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Currículum con IA: qué delegar',
              href: '/es/blog/curriculum-con-ia',
            },
          ],
        },
      ],
    },
    {
      id: 'curriculum',
      title: 'Creadores de currículum: Kickresume, Rezi y Europass',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Kickresume tiene web en español. Su plan gratuito incluye 4 plantillas de currículum, 4 de carta y descargas sin límite; el redactor con IA y la validación del CV con IA son de pago. Premium cuesta 24 $ al mes, 54 $ cada tres meses o 96 $ al año.',
          sourceIds: ['kickresume'],
        },
        {
          kind: 'paragraph',
          text: 'Rezi, en inglés, permite crear, editar y descargar el currículum gratis y sin marca de agua. Pro cuesta 29 $ al mes y hay un pago único de 149 $.',
          sourceIds: ['rezi'],
        },
        {
          kind: 'paragraph',
          text: 'Europass es la herramienta gratuita de la Unión Europea para crear el currículum y las cartas de presentación, que puedes guardar y compartir en 31 idiomas. Encaja bien cuando una convocatoria pide ese formato o buscas fuera de España.',
          sourceIds: ['europass'],
        },
      ],
    },
    {
      id: 'seguimiento',
      title: 'Seguimiento de candidaturas: Huntr',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Huntr, en inglés, organiza la búsqueda, crea currículums y cartas adaptados con IA y rellena formularios de candidatura con un clic. Tiene plan gratuito; Pro cuesta 40 $ al mes o 30 $ al mes con cobro trimestral.',
          sourceIds: ['huntr', 'huntr-precios'],
        },
      ],
    },
    {
      id: 'encaje',
      title: 'Encaje con la oferta dentro del portal: InfoJobs',
      blocks: [
        {
          kind: 'paragraph',
          text: 'How you Match, de InfoJobs, valora cuánto cumples los requisitos de una oferta. Da más peso a los años de experiencia y la provincia, y después a estudios, sector, idiomas y conocimientos. El cálculo sobre el salario solo lo ve el candidato. Su ventaja es que aparece donde ya buscas.',
          sourceIds: ['infojobs-hym'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Para escribir, ensayar o resolver una duda suelta, un asistente general suele dar más juego.',
            'Para diseño y variedad de plantillas, los creadores de currículum ofrecen más opciones.',
            'Para ver el encaje sin salir de InfoJobs, su indicador te ahorra pasos.',
          ],
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'Qué añade OpenQareer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Reúne más de 2 millones de ofertas de páginas de empleo de empresas, fuentes abiertas y otros orígenes, y junta las repetidas en una ficha con la fuente y la fecha en que se detectó. En las ofertas que selecciona para tu puesto objetivo compara tu currículum y muestra lo que falta. La IA redacta currículum, carta y respuestas solo con datos de tu experiencia. Tú revisas, haces un clic y la app para Mac o Windows envía la candidatura; sin ese clic no sale nada.',
          sourceIds: ['openqareer'],
        },
        {
          kind: 'table',
          caption: 'Planes de OpenQareer al mes',
          head: ['Plan', 'Precio', 'Incluye'],
          rows: [
            ['Free', '0 $', '1 puesto, 2 CV con carta'],
            ['Standard', '19 $', '3 puestos, 30 CV con carta'],
            ['Pro', '39 $', 'Todos los puestos, 150'],
            ['Max', '79 $', 'CV, cartas y práctica sin límite'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'El plan Free incluye además 3 conversaciones al mes con el asesor de IA. También hay editor de currículum con revisión ATS, rutas para llegar a personas dentro de la empresa y práctica de entrevistas con el método STAR.',
          sourceIds: ['openqareer'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Planes y precios', href: '/es/tariffs' },
            { label: 'Revisar tu currículum', href: '/es/tools/resume' },
            {
              label: 'Portales de empleo en España',
              href: '/es/blog/portales-de-empleo-en-espana',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Puedo buscar trabajo con IA sin pagar?',
      answer:
        'Sí. ChatGPT, Claude y Gemini tienen plan gratuito, Europass es gratis y Kickresume, Rezi, Huntr y OpenQareer permiten empezar sin pagar, cada uno con sus límites.',
    },
    {
      question: '¿Qué herramienta está en español?',
      answer:
        'ChatGPT, Claude y Gemini responden en español, Kickresume y Europass tienen web en español e InfoJobs es un portal español.',
    },
    {
      question: '¿La IA envía candidaturas sola en OpenQareer?',
      answer:
        'No. Prepara los textos, tú los revisas y la candidatura sale cuando haces clic, desde la app para Mac o Windows.',
    },
    {
      question: '¿Cómo evito que la IA invente experiencia?',
      answer:
        'Dale fechas, funciones y cifras tuyas, pídele que no añada datos y lee el texto entero antes de usarlo.',
    },
  ],
  sources: [
    {
      id: 'chatgpt',
      title: 'Precios de ChatGPT',
      publisher: 'OpenAI',
      url: 'https://chatgpt.com/es-ES/pricing/',
      date: '2026-12-24',
    },
    {
      id: 'claude',
      title: 'Precios de Claude',
      publisher: 'Anthropic',
      url: 'https://claude.com/es/pricing',
      date: '2026-12-24',
    },
    {
      id: 'gemini',
      title: 'Suscripciones de Gemini',
      publisher: 'Google',
      url: 'https://gemini.google/es/subscriptions/',
      date: '2026-12-24',
    },
    {
      id: 'kickresume',
      title: 'Precios de Kickresume',
      publisher: 'Kickresume',
      url: 'https://www.kickresume.com/es/precios/',
      date: '2026-12-24',
    },
    {
      id: 'rezi',
      title: 'Rezi Pricing',
      publisher: 'Rezi',
      url: 'https://www.rezi.ai/pricing',
      date: '2026-12-24',
    },
    {
      id: 'europass',
      title: 'Europass',
      publisher: 'Unión Europea',
      url: 'https://europass.europa.eu/es',
      date: '2026-12-24',
    },
    {
      id: 'huntr',
      title: 'Huntr: seguimiento de candidaturas y currículum con IA',
      publisher: 'Huntr',
      url: 'https://huntr.co/',
      date: '2026-12-24',
    },
    {
      id: 'huntr-precios',
      title: 'Huntr Pricing Plans',
      publisher: 'Huntr',
      url: 'https://huntr.co/pricing',
      date: '2026-12-24',
    },
    {
      id: 'infojobs-hym',
      title: 'How you Match',
      publisher: 'InfoJobs',
      url: 'https://nosotros.infojobs.net/inteligencia-artificial/infojobs-hym/',
      date: '2026-12-24',
    },
    {
      id: 'openqareer',
      title: 'Planes de OpenQareer',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/es/tariffs',
      date: '2026-12-24',
    },
  ],
  related: ['portales-de-empleo-en-espana', 'curriculum-con-ia', 'curriculum-ats'],
  queries: [
    'ia para buscar trabajo',
    'herramientas ia buscar empleo',
    'inteligencia artificial buscar trabajo',
  ],
};
