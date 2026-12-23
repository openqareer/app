/**
 * B874: textos en español neutro (tú), comprensible en España y en Latinoamérica.
 * Sin plataformas ni secciones rusas. Solo se promete lo que está en `CAPABILITIES`
 * y `BOUNDARIES` (`shared/aeoSurface.ts`); los límites de los planes repiten la
 * tabla `COMPARE_ROWS` y los precios los pone el diseño desde `tariffPrices`.
 */
import { ES_FAQ_TOPICS } from './esFaq';
import type { SiteContent } from './types';

export const ES_CONTENT: SiteContent = {
  chrome: {
    skip: 'Saltar al contenido',
    brandLabel: 'OpenQareer, inicio',
    sections: 'Secciones',
    menu: 'Menú',
    pricing: 'Planes',
    faq: 'Preguntas',
    blog: 'Blog',
    support: 'Soporte',
    about: 'Quiénes somos',
    signIn: 'Iniciar sesión',
    openWorkspace: 'Abrir mi espacio',
    admin: 'Administración',
    footerAbout:
      'Ofertas de las páginas de empleo de las empresas en una sola lista, un currículum para cada oferta hecho con tus datos, candidaturas y práctica de entrevistas.',
    product: 'Producto',
    legal: 'Legal',
    // Los textos legales están en inglés (y en ruso); los enlaces llevan a ellos.
    legalLinks: [
      'Términos (en inglés)',
      'Privacidad (en inglés)',
      'Consentimiento (en inglés)',
      'Exención de responsabilidad (en inglés)',
    ],
    cookieSettings: 'Ajustes de cookies',
    home: 'Inicio',
    breadcrumbs: 'Ruta de navegación',
  },
  tariffs: {
    title: 'Precios de OpenQareer: Free y planes mensuales',
    description:
      'Free sin límite de tiempo, y Standard, Pro y Max: compatibilidad con ofertas, currículum y carta adaptados, coach de carrera con IA y práctica de entrevistas.',
    kicker: 'Planes',
    heading: 'De elegir un puesto a recibir una oferta',
    lead: 'Empieza gratis: mira qué puestos respalda tu experiencia y abre las ofertas que encajan. Elige un plan de pago cuando necesites más candidaturas, puestos y práctica de entrevistas.',
    recommended: 'Recomendado',
    stepsHeading: 'Así funciona una candidatura en todos los planes',
    steps: [
      {
        title: 'Elige una oferta',
        text: 'Escoge un empleo con su porcentaje de compatibilidad y mira qué falta.',
      },
      {
        title: 'Currículum y carta',
        text: 'OpenQareer prepara los dos para esa oferta con tus datos.',
      },
      {
        title: 'Revisa y envía',
        text: 'Lees, editas y envías la candidatura tú.',
      },
    ],
    paymentHeading: 'Pago',
    payment: [
      {
        question: '¿Cómo cancelo?',
        answer:
          'Desactiva la renovación automática en tu cuenta, en «Suscripción y pagos». El plan sigue hasta el final del mes pagado. Sin renovación automática, el mes siguiente no se cobra.',
      },
      {
        question: '¿Qué pasa después de cancelar?',
        answer: 'Tu perfil, tus puestos y el historial de candidaturas quedan en Free.',
      },
      {
        question: '¿Pueden devolverme el dinero?',
        answer: 'Sí. Escribe a support@openqareer.com.',
      },
      {
        question: '¿En qué moneda están los precios?',
        answer:
          'Los precios se muestran en la moneda de tu región. Ves el importe exacto antes de pagar.',
      },
    ],
  },
  tiers: {
    free: {
      who: 'Saber dónde estás',
      term: 'sin límite de tiempo',
      points: [
        'Recomendaciones de puestos',
        'Compatibilidad con ofertas: 1 puesto',
        'Editor de currículum, importación desde LinkedIn y revisión ATS',
        'Currículum y carta adaptados: 2 al mes',
        'Coach de carrera con IA: 3 conversaciones al mes',
      ],
      action: 'Empezar gratis',
    },
    go: {
      who: 'Más puestos y candidaturas',
      term: 'al mes',
      lead: 'Todo lo de Free, y además:',
      points: [
        'Compatibilidad con ofertas: 3 puestos',
        'Currículum y carta adaptados: 30 al mes',
        'Práctica de entrevistas: 3 al mes',
        'Una vía para llegar a personas de la empresa que te interesa y un plan para las primeras semanas',
        'Coach de carrera con IA: 10 conversaciones al mes',
      ],
      action: 'Elegir Standard',
    },
    pro: {
      who: 'Preparar entrevistas y todos los puestos',
      term: 'al mes',
      lead: 'Todo lo de Standard, y además:',
      points: [
        'Compatibilidad con ofertas: todos los puestos',
        'Currículum y carta adaptados: 150 al mes',
        'Práctica de entrevistas: 15 al mes',
        'Preguntas de entrevista y pruebas de competencias',
        'Coach de carrera con IA: 40 conversaciones al mes',
      ],
      action: 'Elegir Pro',
    },
    max: {
      who: 'Una búsqueda intensiva',
      term: 'al mes',
      lead: 'Todo lo de Pro, y además:',
      points: [
        'Currículum y carta adaptados: sin límite',
        'Práctica de entrevistas: sin límite',
        'Análisis de tus entrevistas',
        'Ayuda para negociar la oferta',
        'Apoyo con tu cuenta de LinkedIn y optimización del perfil',
        'Coach de carrera con IA: sin límite',
        'Candidatura automática (más adelante)',
      ],
      action: 'Elegir Max',
    },
  },
  faq: {
    title: 'Preguntas y respuestas sobre búsqueda de empleo · OpenQareer',
    description:
      'Cómo elegir un puesto, escribir un currículum para sistemas ATS, postularte, pasar la entrevista y hablar de la oferta, y cómo funciona OpenQareer.',
    heading: 'Preguntas y respuestas',
    lead: 'Respuestas cortas sobre la búsqueda de empleo y sobre el servicio.',
    topics: ES_FAQ_TOPICS,
  },
  support: {
    title: 'Soporte de OpenQareer',
    description:
      'Escribe al soporte de OpenQareer por correo sobre tu currículum, las ofertas, los planes o tus datos.',
    heading: 'Soporte',
    lead: 'Escribe a support@openqareer.com. Respondemos en un día hábil.',
    cards: [
      {
        title: 'Qué incluir',
        text: 'El correo de tu cuenta, qué hiciste, qué esperabas y qué pasó. Una captura de pantalla ayuda. No envíes nunca tu contraseña.',
      },
      {
        title: 'Reembolsos',
        text: 'Escribe desde el correo de tu cuenta e indica de qué pago se trata.',
      },
      {
        title: 'Tus datos',
        text: 'Puedes exportar tus datos y borrarlos junto con la cuenta en los ajustes del espacio de trabajo.',
      },
    ],
  },
  about: {
    title: 'Quiénes somos · OpenQareer',
    description:
      'Qué hace OpenQareer, quién lo crea, de dónde salen las ofertas y cómo se usa el porcentaje de compatibilidad.',
    heading: 'Sobre OpenQareer',
    lead: 'OpenQareer te ayuda a elegir un puesto a partir de tu propia experiencia y a preparar cada candidatura para él.',
    sections: [
      {
        title: 'Qué hace',
        paragraphs: [
          'Convierte un currículum o un perfil de LinkedIn en un conjunto de datos, muestra qué puestos respaldan esos datos, los compara con las ofertas y prepara un currículum y una carta para la que elijas.',
          'No es una agencia de selección ni promete un empleo. Nada llega a una empresa sin ti.',
        ],
      },
      {
        title: 'De dónde salen las ofertas',
        paragraphs: [
          'De las páginas de empleo de las empresas (Greenhouse, Lever, Ashby, Workable, Recruitee), de fuentes abiertas de empleo y de LinkedIn. Los duplicados se unen en una ficha que indica empresa, lugar, fuente y fecha de observación.',
        ],
      },
      {
        title: 'Quién lo crea',
        paragraphs: ['OpenQareer fue fundado por Alexey Denisov.'],
      },
    ],
  },
};
