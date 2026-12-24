import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España y Latinoamérica. Fuentes comprobadas el 21/12/2026. */
export const ES_HABLAME_DE_TI: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'hablame-de-ti-entrevista',
  title: '«Háblame de ti» en una entrevista: estructura y ejemplos',
  description:
    'Cómo responder a «háblame de ti» en una entrevista de trabajo: tres partes, minuto y medio y ejemplos para enfermería, ventas, primer empleo y cambio de oficio.',
  h1: '«Háblame de ti» en una entrevista: estructura y ejemplo',
  crumb: 'Háblame de ti',
  eyebrow: 'Entrevista',
  lead: 'Es la primera pregunta de casi todas las entrevistas y la que más se improvisa. No te piden tu vida: quieren saber por qué estás sentado ahí.',
  short: {
    text: 'Responde en minuto y medio con tres partes: qué haces ahora, un resultado que tenga que ver con el puesto y por qué te interesa esta empresa. Termina ahí y deja que pregunten. No recites el currículum ni empieces por el lugar donde naciste.',
    table: {
      caption: 'Las tres partes',
      head: ['Parte', 'Qué decir', 'Tiempo'],
      rows: [
        ['Presente', 'Puesto, sector y lo que haces cada semana', '20 segundos'],
        ['Prueba', 'Un caso con resultado, parecido a lo que piden', '45 segundos'],
        ['Motivo', 'Qué te atrae de este puesto en concreto', '25 segundos'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Preparar la entrevista con la oferta delante',
    href: '/signup',
    note: 'Las entrevistas de práctica con IA están en los planes de pago y parten de tu propia experiencia.',
    signedIn: true,
  },
  sections: [
    {
      id: 'quieren',
      title: 'Lo que está escuchando quien pregunta',
      symptom: 'Te quedas en blanco porque la pregunta es demasiado abierta.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quien te entrevista suele tener tu currículum abierto y lo ha leído por encima. Con esta pregunta decide por dónde seguir. Si mencionas una migración de sistemas, lo más probable es que la siguiente pregunta vaya de eso. Es tu ocasión de elegir el tema.',
        },
        {
          kind: 'paragraph',
          text: 'Por eso conviene dejar un hilo del que tirar. Nombra el caso y el resultado, sin contar cada paso.',
        },
      ],
    },
    {
      id: 'construir',
      title: 'Prepárala en un cuarto de hora',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Subraya en la oferta las dos tareas que más se repiten.',
            'Busca en tu experiencia un caso que demuestre cada una.',
            'Quédate con el mejor y resúmelo en dos frases.',
            'Escribe una sola razón por la que quieres este puesto y no otro.',
            'Dilo en voz alta con el cronómetro. Si pasas de dos minutos, quita contexto.',
          ],
        },
      ],
    },
    {
      id: 'ejemplos',
      title: 'Cuatro respuestas completas',
      blocks: [
        {
          kind: 'example',
          title: 'Enfermera que cambia de hospital',
          text: 'Soy enfermera y llevo cinco años en urgencias, en un hospital comarcal. El año pasado coordiné el cambio de protocolo de triaje en mi turno y la espera de los casos leves bajó unos veinte minutos. Me interesa vuestra unidad porque trabajáis con pacientes crónicos, y es donde quiero especializarme.',
          why: 'Un caso, un número aproximado y un motivo que solo vale para esa unidad.',
        },
        {
          kind: 'example',
          title: 'Comercial que vuelve a su sector',
          text: 'Vendo maquinaria agrícola en Jaén y Córdoba, con unos ochenta clientes. Este año recuperé once que habían dejado de comprar, sobre todo por visitarlos fuera de campaña. Vosotros estáis abriendo la zona de Granada y es un territorio que conozco.',
          why: 'Habla de clientes, que es lo que le importa a quien contrata a un comercial.',
        },
        {
          kind: 'example',
          title: 'Primer empleo',
          text: 'Terminé en junio el grado superior de Administración de Sistemas. En las prácticas me ocupé de las altas de usuarios de un colegio con trescientos equipos y dejé escrita una guía que todavía usan. Busco un puesto de soporte donde pueda aprender de redes, y en la oferta decís que el equipo rota por las dos áreas.',
          why: 'Sin experiencia larga, el resultado puede venir de las prácticas.',
        },
        {
          kind: 'example',
          title: 'Cambio de oficio',
          text: 'He sido profesora de secundaria nueve años. Lo que más hacía era convertir temas difíciles en material claro, y en 2025 preparé un curso en línea que siguieron 140 alumnos. Quiero dedicarme a formación en empresa, y por eso me llamó la atención vuestro programa para personal de tienda.',
          why: 'Explica el cambio por lo que ya sabía hacer, sin disculparse.',
        },
      ],
    },
    {
      id: 'tono',
      title: 'De tú o de usted',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España muchas empresas tutean desde el primer correo. En banca, administración o despachos todavía se oye el usted, y en México y Colombia es lo más prudente al empezar. Copia el trato que use quien te entrevista y mantenlo hasta el final.',
        },
      ],
    },
    {
      id: 'errores',
      title: 'Lo que alarga la respuesta sin mejorarla',
      blocks: [
        {
          kind: 'compare',
          weak: 'Pues nací en Burgos, luego estudié en Valladolid, empecé en una empresa pequeña, después pasé a otra…',
          strong:
            'Soy delineante y ahora llevo los planos de estructura metálica de un taller de Burgos.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Contar todos los empleos en orden.',
            'Decir que eres perfeccionista, proactivo y buen compañero sin un solo ejemplo.',
            'Hablar mal de tu jefe actual.',
            'Entrar en hijos, pareja o salud. No tienen que ver con el puesto.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Otras preguntas habituales y qué buscan',
              href: '/es/blog/preguntas-entrevista-de-trabajo',
            },
          ],
        },
      ],
      action: {
        label: 'Encontrar el caso que vas a contar',
        href: '/signup',
        note: 'El coach de IA te pregunta por tu trabajo y te ayuda a encontrar resultados. El plan gratuito incluye tres conversaciones al mes.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Y si dicen «preséntate» o «cuéntame tu trayectoria»?',
      answer:
        'Es la misma pregunta. Con «trayectoria» puedes añadir una frase sobre el paso anterior, siempre que explique cómo llegaste al actual.',
    },
    {
      question: '¿Me la aprendo de memoria?',
      answer:
        'Aprende las tres ideas, no las frases. Si la recitas, cualquier interrupción puede dejarte en blanco.',
    },
    {
      question: '¿Menciono que estoy en paro?',
      answer:
        'Sí, con naturalidad y en pocas palabras: qué hacías hasta que terminó y qué buscas ahora.',
    },
    {
      question: '¿Puedo hablar de aficiones?',
      answer: 'Al final y si tienen relación con el puesto o te preguntan. Una frase basta.',
    },
  ],
  sources: [],
  related: [
    'preguntas-entrevista-de-trabajo',
    'negociar-salario-oferta',
    'pretensiones-salariales-que-responder',
  ],
  queries: [
    'háblame de ti entrevista',
    'hablame de ti entrevista de trabajo ejemplos',
    'como presentarse en una entrevista de trabajo',
  ],
};
