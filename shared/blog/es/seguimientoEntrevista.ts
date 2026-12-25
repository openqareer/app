import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España y Latinoamérica. Fuentes comprobadas el 21/12/2026. */
export const ES_SEGUIMIENTO_ENTREVISTA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'seguimiento-entrevista',
  title: 'Mensaje de seguimiento después de la entrevista: ejemplos',
  description:
    'Qué escribir después de una entrevista de trabajo, cuándo insistir si no contestan y cuándo dejarlo. Cuatro mensajes cortos para copiar y adaptar.',
  h1: 'Mensaje de seguimiento después de la entrevista',
  crumb: 'Seguimiento',
  eyebrow: 'Después de la entrevista',
  lead: 'La entrevista fue bien, te dijeron «te llamamos» y han pasado nueve días. Un mensaje corto puede desbloquearlo. Cuatro seguidos, no.',
  short: {
    text: 'Escribe el mismo día o al siguiente para dar las gracias y añadir un dato útil. Si te dieron una fecha, espera a que pase y un día laborable más. Si no te la dieron, pregunta a la semana. Tras un segundo mensaje sin respuesta, da el proceso por cerrado en tu lista y sigue con otros.',
    table: {
      caption: 'Cuándo escribir',
      head: ['Momento', 'Qué mandar'],
      rows: [
        ['Mismo día o siguiente', 'Gracias y un dato que faltó'],
        ['Pasada la fecha que te dieron', 'Pregunta por el siguiente paso'],
        ['Una semana sin fecha', 'Pregunta si el proceso sigue abierto'],
        ['Otra oferta en la mano', 'Aviso con tu fecha límite'],
        ['Dos mensajes sin respuesta', 'Nada más'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Tener más procesos en marcha',
    href: '/signup',
    note: 'Verás vacantes nuevas que encajan contigo. Esperar una sola respuesta se hace largo.',
    signedIn: true,
  },
  sections: [
    {
      id: 'primero',
      title: 'El mensaje del mismo día',
      symptom: 'Sales de la entrevista y te acuerdas de lo que no dijiste.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No es un trámite de cortesía. Sirve para completar una respuesta floja o enviar algo que prometiste.',
        },
        {
          kind: 'example',
          title: 'Con un dato que faltó',
          text: 'Hola, Nuria:\n\nGracias por la conversación de esta mañana. Me preguntaste por el inventario de fin de año y me quedé corto: lo coordiné en 2024 y 2025, con cinco personas y dos almacenes. El segundo año terminamos un día antes.\n\nMe interesa el puesto. Quedo pendiente de lo que me digas el jueves.\n\nUn saludo,\nGonzalo Rey',
          why: 'Completa una respuesta concreta y repite la fecha que acordaron.',
        },
        {
          kind: 'paragraph',
          text: 'Si no hay nada que añadir, dos líneas de agradecimiento bastan. No repitas tu currículum.',
        },
      ],
    },
    {
      id: 'fecha',
      title: 'Cuando se pasa la fecha',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Una fecha en selección es una previsión. Falta una firma, alguien está de baja o apareció otro candidato. Escribe a la persona con la que hablaste, en el mismo hilo.',
        },
        {
          kind: 'example',
          title: 'Pregunta sencilla',
          text: 'Hola, Nuria:\n\nMe comentaste que decidiríais el jueves. ¿Sabéis ya cuál es el siguiente paso?\n\nSigo interesado y puedo empezar a mitad de febrero.\n\nGracias,\nGonzalo',
          why: 'Una pregunta, una disponibilidad y ningún reproche.',
        },
        {
          kind: 'compare',
          weak: 'Todavía estoy esperando su respuesta.',
          strong: '¿Sabéis ya cuál es el siguiente paso?',
        },
        {
          kind: 'paragraph',
          text: 'En agosto, en Semana Santa y entre Navidad y Reyes hay menos gente para decidir. Si tu fecha cae ahí, cuenta desde la vuelta.',
        },
      ],
    },
    {
      id: 'oferta',
      title: 'Cuando tienes otra oferta',
      symptom: 'Una empresa te da hasta el viernes y la que prefieres no ha dicho nada.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es el único caso en que conviene meter prisa, siempre que sea verdad.',
        },
        {
          kind: 'example',
          title: 'Aviso con plazo real',
          text: 'Buenos días, Nuria:\n\nHe recibido una oferta de otra empresa y tengo que contestar el viernes a mediodía. Vuestro puesto es el que más me encaja, por el tipo de almacén y la zona.\n\n¿Podríais decirme antes si seguís contando conmigo?\n\nGracias,\nGonzalo Rey',
          why: 'Fecha, preferencia y pregunta. No menciona cifras ni amenaza.',
        },
        {
          kind: 'paragraph',
          text: 'Si al preguntarte por la otra oferta quieren saber también cuánto cobras ahora, no tienes que decirlo. En España la ley no permite pedir a los candidatos su historial salarial.',
          sourceIds: ['empleo', 'conv'],
        },
        {
          kind: 'paragraph',
          text: 'Si contestan que no llegan a tiempo, ya tienes la información que te faltaba. No inventes una oferta: la pregunta siguiente suele ser de quién es.',
        },
      ],
    },
    {
      id: 'canal',
      title: 'Correo, LinkedIn o teléfono',
      blocks: [
        {
          kind: 'table',
          caption: 'Elegir el canal',
          head: ['Os habéis escrito por', 'Úsalo para seguir'],
          rows: [
            ['Correo', 'Correo, respondiendo al último'],
            ['Portal de empleo', 'El chat del portal, y correo si lo tienes'],
            ['LinkedIn', 'Un mensaje allí'],
            ['Solo teléfono', 'Llamada por la mañana y mensaje si no lo cogen'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'WhatsApp solo si la empresa lo ha usado antes contigo. Y nunca a dos personas a la vez con el mismo texto.',
        },
      ],
    },
    {
      id: 'cerrar',
      title: 'Cuándo dejarlo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Dos mensajes son suficientes. Si no hay respuesta, apunta «cerrado sin respuesta» con la fecha. No significa que lo hicieras mal: a veces el puesto se congela y nadie avisa.',
        },
        {
          kind: 'example',
          title: 'Último mensaje, si quieres dejar la puerta abierta',
          text: 'Hola, Nuria:\n\nEntiendo que habéis seguido con otra persona. Me gustó conocer el equipo y, si más adelante buscáis a alguien para logística, me encantará hablar.\n\nSuerte con la campaña,\nGonzalo',
          why: 'Cierra tú, con buen tono, y dejas de mirar el correo.',
        },
        {
          kind: 'checklist',
          title: 'Lo que apuntas de cada proceso',
          items: [
            'Persona, puesto y fecha de la última conversación.',
            'Fecha que te dieron.',
            'Mensajes enviados.',
            'Preguntas que te costaron, para la próxima.',
          ],
        },
      ],
      action: {
        label: 'Preparar mejor la siguiente entrevista',
        href: '/signup',
        note: 'El coach de IA te ayuda a rehacer las respuestas flojas con hechos tuyos. El plan gratuito incluye tres conversaciones al mes.',
        signedIn: true,
      },
    },
  ],
  faq: [
    { question: '¿Queda mal insistir?', answer: 'Una vez, no. Tres mensajes en una semana, sí.' },
    {
      question: '¿Tengo que dar las gracias siempre?',
      answer:
        'No es obligatorio y no decide nada por sí solo. Merece la pena cuando aportas algo o cuando la persona te dedicó tiempo de verdad.',
    },
    {
      question: '¿Pregunto por qué me han descartado?',
      answer:
        'Sí, con una pregunta concreta: «¿Qué experiencia os faltó en mi perfil?». Muchas empresas no contestan, pero alguna lo hará.',
    },
    {
      question: '¿Y si la entrevista la hizo una consultora?',
      answer: 'Escribe a la consultora, no a su cliente. Ella lleva el proceso.',
    },
  ],
  sources: [
    {
      id: 'empleo',
      title: 'Ley 3/2023 de Empleo, artículo 5 g)',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-5365',
      date: '2026-12-21',
    },
    {
      id: 'conv',
      title: 'Resolución de 26 de noviembre de 2026: convalidación del Real Decreto-ley 39/2026',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-25022',
      date: '2026-12-21',
    },
  ],
  related: [
    'preguntas-al-entrevistador',
    'rechazar-oferta-de-trabajo',
    'no-me-llaman-para-entrevistas',
  ],
  queries: [
    'mensaje seguimiento entrevista',
    'seguimiento entrevista de trabajo ejemplos',
    'email despues de entrevista ejemplo',
  ],
};
