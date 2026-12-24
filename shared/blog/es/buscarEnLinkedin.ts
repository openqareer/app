import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España y Latinoamérica. Fuentes comprobadas el 21/12/2026. */
export const ES_BUSCAR_EN_LINKEDIN: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'buscar-trabajo-en-linkedin',
  title: 'Buscar trabajo en LinkedIn: filtros, alertas y mensajes',
  description:
    'Cómo buscar trabajo en LinkedIn sin perder la tarde: búsquedas que funcionan, alertas útiles, «Open to work» en privado y mensajes que se contestan.',
  h1: 'Buscar trabajo en LinkedIn: filtros, alertas y mensajes',
  crumb: 'Trabajo en LinkedIn',
  eyebrow: 'Búsqueda de empleo',
  lead: 'Al buscar trabajo en LinkedIn se pierde mucho tiempo mirando. Con tres búsquedas guardadas y dos mensajes bien escritos a la semana ya le sacas más partido que a una hora diaria de portada.',
  short: {
    text: 'Guarda tres búsquedas con nombres distintos del mismo puesto y activa una alerta para cada una. Filtra por fecha de publicación y mira solo lo nuevo. En las ofertas que de verdad te interesan, inscríbete y escribe además a alguien del equipo. Si trabajas, activa «Open to work» solo para técnicos de selección, sabiendo que no es infalible.',
    table: {
      caption: 'Un reparto semanal que se puede mantener',
      head: ['Día', 'Tarea', 'Tiempo'],
      rows: [
        ['Lunes', 'Revisar alertas y elegir cinco ofertas', '30 min'],
        ['Martes', 'Adaptar el currículum e inscribirte en dos o tres', '60 min'],
        ['Jueves', 'Dos mensajes a personas del equipo', '20 min'],
        ['Viernes', 'Seguimiento y limpieza de alertas', '15 min'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Reunir ofertas de varias webs en una lista',
    href: '/signup',
    note: 'Junta vacantes de distintas fuentes, quita las repetidas y las ordena según tu experiencia.',
    signedIn: true,
  },
  sections: [
    {
      id: 'busqueda',
      title: 'Busca el puesto con sus otros nombres',
      symptom: 'La búsqueda «administrativo» devuelve miles de resultados.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cada empresa llama al mismo trabajo de una forma. Si solo pruebas una, te pierdes el resto. Las comillas buscan la frase exacta, y OR en mayúsculas suma alternativas.',
        },
        {
          kind: 'table',
          caption: 'Búsquedas que puedes adaptar',
          head: ['Si buscas', 'Prueba con'],
          rows: [
            [
              'Atención al cliente',
              '"atención al cliente" OR "customer support" OR "soporte a clientes"',
            ],
            ['Control de gestión', '"controller" OR "control de gestión" OR "analista financiero"'],
            ['Logística', '"jefe de almacén" OR "responsable de logística" OR "supply chain"'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Luego aplica pocos filtros: ubicación, modalidad y fecha. El nivel de experiencia lo rellena la empresa y muchas veces está mal, así que déjalo para el final.',
        },
      ],
    },
    {
      id: 'alertas',
      title: 'Alertas que no molestan',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Al activar una alerta sobre una búsqueda, LinkedIn te avisa a diario por correo y en la aplicación si no cambias nada. El máximo son 20 a la vez. Con tres o cuatro bien hechas tienes suficiente.',
          sourceIds: ['alertas'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Una alerta por nombre de puesto, no por empresa.',
            'Aviso diario para el puesto principal y semanal para los demás.',
            'Si una alerta lleva dos semanas sin darte nada, cámbiala.',
          ],
        },
      ],
    },
    {
      id: 'privado',
      title: 'Que no se entere tu empresa',
      symptom: 'Quieres que te encuentren, pero sigues trabajando.',
      blocks: [
        {
          kind: 'paragraph',
          text: '«Open to work» puede mostrarse a todo el mundo, con el marco verde, o solo a quienes usan la herramienta de selección. En la segunda opción LinkedIn procura ocultarlo a los reclutadores de tu empresa actual, pero advierte de que no garantiza una privacidad completa.',
          sourceIds: ['otw'],
        },
        {
          kind: 'paragraph',
          text: 'Para saber cuál es tu empresa, usa el puesto que tienes marcado como actual. Si el perfil está desactualizado o tu empresa trabaja con una consultora externa, el filtro puede fallar.',
        },
      ],
    },
    {
      id: 'perfil',
      title: 'El titular y las tres primeras líneas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El titular acompaña a tu nombre en búsquedas, comentarios e invitaciones. Dedícalo al puesto y a una especialidad.',
        },
        {
          kind: 'compare',
          weak: 'En búsqueda activa de nuevos retos. Apasionado por las personas.',
          strong: 'Técnica de nóminas. Convenio del metal y A3Nom. Bilbao',
        },
      ],
    },
    {
      id: 'mensajes',
      title: 'Escribir a alguien que no conoces',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Funciona mejor escribir a quien sería tu compañero o tu jefe que al buzón general. Busca la empresa, entra en «Personas» y filtra por departamento.',
        },
        {
          kind: 'example',
          title: 'Primer mensaje',
          text: 'Hola, Teresa. He visto la vacante de técnico de calidad en Martorell y me he inscrito hoy. Llevo cuatro años con auditorías IATF en un proveedor de inyección. ¿Es un puesto nuevo o una sustitución? Me ayudaría a preparar mejor la candidatura.',
          why: 'Se lee en diez segundos y la pregunta se contesta en una línea.',
        },
        {
          kind: 'paragraph',
          text: 'Si no responde, escribe una vez más pasada una semana. Después, déjalo.',
        },
      ],
      action: {
        label: 'Escribir un mensaje para la oferta',
        href: '/signup',
        note: 'Parte de datos confirmados de tu currículum. Lo revisas y lo envías tú.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Pago la versión Premium?',
      answer:
        'No es imprescindible para buscar ni para inscribirte. Si dudas, prueba el mes gratuito cuando tengas la búsqueda en marcha y cancela antes de que te cobren.',
    },
    {
      question: '¿«Solicitud sencilla» sirve de algo?',
      answer:
        'Sirve para ofertas donde encajas claramente. Como cuesta un clic, llegan muchas candidaturas: adapta al menos el currículum que adjuntas.',
    },
    {
      question: '¿Hace falta publicar contenido?',
      answer: 'No. Un perfil completo y los mensajes directos pesan más en una búsqueda con plazo.',
    },
    {
      question: '¿El marco verde perjudica?',
      answer:
        'Hay opiniones para todo. Si ahora no trabajas, te ahorra preguntas. Si trabajas, la opción privada es la razonable.',
    },
  ],
  sources: [
    {
      id: 'alertas',
      title: 'Job alerts on LinkedIn',
      publisher: 'Ayuda de LinkedIn',
      url: 'https://www.linkedin.com/help/linkedin/answer/a511279',
      date: '2026-12-21',
    },
    {
      id: 'otw',
      title: 'Let recruiters know you’re Open to Work',
      publisher: 'Ayuda de LinkedIn',
      url: 'https://www.linkedin.com/help/linkedin/answer/a507508',
      date: '2026-12-21',
    },
  ],
  related: ['infojobs-como-funciona', 'ofertas-de-empleo-falsas', 'carta-de-presentacion'],
  queries: [
    'buscar trabajo en linkedin',
    'como buscar trabajo en linkedin',
    'linkedin perfil profesional',
    'linkedin empleo',
  ],
};
