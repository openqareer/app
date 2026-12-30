import type { LocalizedGuide } from '../localized';

export const ES_GUIDE_DIRECTIVOS: LocalizedGuide = {
  language: 'es',
  kind: 'guides',
  slug: 'busqueda-de-empleo-para-directivos',
  title: 'Búsqueda de empleo para directivos: método paso a paso',
  description:
    'Búsqueda de empleo para directivos: define tu objetivo, muestra tu alcance, combina contactos, headhunters y ofertas, y prepara entrevista y oferta.',
  h1: 'Búsqueda de empleo para directivos: cómo organizarla',
  crumb: 'Empleo para directivos',
  eyebrow: 'Dirección',
  lead: 'En puestos de dirección, lo publicado es solo una parte del mercado. La búsqueda avanza cuando tienes claro el objetivo y mueves varios canales a la vez.',
  short: {
    text: 'Define dos o tres objetivos: función, tamaño de empresa, sector y situación que sabes resolver. Resume tu alcance y tus resultados en la primera página del currículum. Trabaja a la vez contactos, headhunters, ofertas publicadas y acercamiento directo, y apunta cada conversación con su fecha de seguimiento.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Ver ofertas que encajan con tu perfil',
    href: '/signup',
    note: 'Sube tu currículum, confirma los datos y revisa las ofertas seleccionadas para el puesto que buscas.',
    signedIn: true,
  },
  sections: [
    {
      id: 'objetivo',
      title: 'Define el objetivo antes de llamar a nadie',
      symptom: 'Dices que estás abierto a todo y nadie sabe para qué recomendarte.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Función: dirección general, finanzas, operaciones, comercial, tecnología o personas.',
            'Situación: crecimiento, reestructuración, relevo o integración tras una compra.',
            'Tipo de empresa: familiar, multinacional o participada por un fondo.',
            'Zona y modalidad de trabajo.',
            'Retribución aceptable, fija y variable.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Un buen objetivo cabe en una frase que tu contacto puede repetir a otra persona.',
        },
      ],
    },
    {
      id: 'curriculum',
      title: 'Un currículum que enseñe alcance y decisiones',
      symptom: 'Enumeras responsabilidades sin decir qué cambiaste.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Indica en cada puesto presupuesto, equipo, países y a quién reportabas, respetando tus compromisos de confidencialidad. Después cuenta la situación que encontraste, la decisión que tomaste y el resultado.',
        },
        {
          kind: 'compare',
          weak: 'Responsable de la estrategia comercial.',
          strong:
            'Unifiqué dos equipos comerciales tras una adquisición, con una sola cartera de grandes cuentas y una política de precios común.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Preparar el currículum', href: '/es/tools/resume' },
            { label: 'Cambiar de trabajo a los 50', href: '/es/blog/cambiar-de-trabajo-a-los-50' },
          ],
        },
      ],
    },
    {
      id: 'canales',
      title: 'Cuatro canales a la vez',
      blocks: [
        {
          kind: 'table',
          caption: 'Qué hacer en cada canal',
          head: ['Canal', 'Acción útil'],
          rows: [
            ['Contactos', 'Pide opinión sobre un tema concreto, no un puesto'],
            ['Headhunters', 'Envía objetivo y alcance, y actualízalos'],
            ['Ofertas publicadas', 'Responde con un currículum ajustado'],
            ['Acercamiento directo', 'Escribe a quien decide sobre su problema'],
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Autocandidatura', href: '/es/blog/autocandidatura' },
            { label: 'Buscar trabajo en LinkedIn', href: '/es/blog/buscar-trabajo-en-linkedin' },
          ],
        },
      ],
      action: {
        label: 'Seguir tus candidaturas',
        href: '/signup',
        note: 'Ofertas, currículum y cartas en el mismo sitio, y cada candidatura la envías tú.',
        signedIn: true,
      },
    },
    {
      id: 'oferta',
      title: 'Entrevistas y oferta',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Prepara tres situaciones: una reestructuración, un desacuerdo en el comité de dirección y una decisión difícil sobre un equipo.',
            'Pregunta qué debe haber cambiado al cabo de un año.',
            'Aclara mandato, recursos y reporte antes de hablar de cifras.',
            'Revisa por escrito el variable, el periodo de prueba, la no competencia y las condiciones de salida.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Negociar el salario', href: '/es/blog/negociar-salario-oferta' },
            { label: 'Preguntas al entrevistador', href: '/es/blog/preguntas-al-entrevistador' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Debo anunciar que estoy buscando?',
      answer:
        'Solo si tu situación lo permite. Si sigues en la empresa, empieza por personas de confianza y pide discreción.',
    },
    {
      question: '¿Cómo explico una salida pactada?',
      answer: 'Con una frase objetiva sobre el contexto y enseguida lo que buscas ahora.',
    },
    {
      question: '¿Me interesa el interim management?',
      answer:
        'Sí, si te encajan los encargos con plazo. Necesitas mostrar intervenciones concretas y su resultado.',
    },
    {
      question: '¿Cuándo hablar de retribución?',
      answer:
        'Comprueba pronto que los rangos son compatibles y negocia cuando conozcas el alcance del puesto.',
    },
  ],
  sources: [],
  related: ['autocandidatura', 'negociar-salario-oferta', 'cambiar-de-trabajo-a-los-50'],
  queries: ['busqueda de empleo para directivos', 'encontrar trabajo como director'],
};
