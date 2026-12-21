import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_SEPE_OFERTAS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'sepe-ofertas-de-empleo',
  title: 'Ofertas de empleo del SEPE: dónde están y cómo usarlas',
  description:
    'Dónde se ven las ofertas de empleo del SEPE, qué es Empléate, por qué tu comunidad autónoma tiene otro portal y cómo combinarlo con el resto de la búsqueda.',
  h1: 'Ofertas de empleo del SEPE: dónde están y qué te falta por mirar',
  crumb: 'Ofertas del SEPE',
  eyebrow: 'Buscar trabajo',
  lead: 'Mucha gente entra en la web del SEPE, no encuentra ofertas y se va. Están en otra dirección, y las de tu comunidad, en una tercera.',
  short: {
    text: 'En España las ofertas públicas se consultan en Empléate, el portal único de empleo. Tu inscripción como demandante la lleva el servicio de tu comunidad autónoma, que además publica sus propias vacantes. Revisa los dos una vez por semana, crea alertas y añade las webs de empresas y los portales privados, porque ninguna lista las tiene todas.',
    table: {
      caption: 'Quién hace qué',
      head: ['Necesitas', 'Dónde'],
      rows: [
        ['Cobrar el paro', 'SEPE'],
        ['Inscribirte y sellar la demanda', 'Servicio de empleo de tu comunidad'],
        ['Ver ofertas de toda España', 'Empléate'],
        ['Ofertas gestionadas en tu zona', 'Portal autonómico: Lanbide, SOC, SAE, Labora…'],
        ['Empleo público', 'Boletines oficiales y administracion.gob.es'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Reunir el resto de vacantes',
    href: '/signup',
    note: 'Junta ofertas de varias fuentes privadas y quita las repetidas. No sustituye a tu inscripción como demandante.',
    signedIn: true,
  },
  sections: [
    {
      id: 'empleate',
      title: 'Empléate, el buscador',
      symptom: 'Entras en sepe.es y solo ves trámites de prestaciones.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Empléate reúne ofertas del Sistema Nacional de Empleo, de los servicios autonómicos y de portales privados. Es gratuito. Si te registras, puedes guardar tu currículum, inscribirte y recibir avisos.',
          sourceIds: ['empleate'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escribe el puesto y la provincia. Prueba también el nombre antiguo del oficio.',
            'Ordena por fecha y descarta lo que lleve más de un mes.',
            'Abre la oferta y mira de dónde viene. Si es de otro portal, la inscripción termina allí.',
            'Crea una alerta por puesto y otra por provincia.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si el mismo anuncio aparece en tres sitios, inscríbete una vez, en la web de la empresa si la tiene.',
        },
      ],
    },
    {
      id: 'comunidad',
      title: 'El portal de tu comunidad',
      symptom: 'Vives en Madrid y buscas «SEPE Madrid ofertas».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Las políticas de empleo están transferidas. En Madrid, Andalucía o Cataluña tu oficina depende del servicio autonómico, no del SEPE, salvo en Ceuta y Melilla. Parte de las ofertas las gestiona esa oficina: hace una preselección entre los demandantes inscritos y envía a los que encajan.',
          sourceIds: ['ley'],
        },
        {
          kind: 'paragraph',
          text: 'Por eso importa tanto lo que consta en tu ficha. Si te diste de alta como dependienta hace seis años y desde entonces llevas almacenes, te llamarán para tiendas.',
        },
        {
          kind: 'checklist',
          title: 'Lo que debe estar al día en tu demanda',
          items: [
            'Las ocupaciones que buscas, con más de una.',
            'Tus carnés, incluidos carretilla, manipulador o el C.',
            'Los cursos terminados y las fechas.',
            'Teléfono y correo actuales.',
            'Si aceptas otros municipios, turnos o jornada parcial.',
          ],
        },
      ],
    },
    {
      id: 'cita',
      title: 'Aprovechar la cita de orientación',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quien está inscrito tiene derecho a orientación. La ley reconoce un catálogo de servicios garantizados, con un perfil individual y un itinerario personalizado. Pídelo con esas palabras.',
          sourceIds: ['ley'],
        },
        {
          kind: 'example',
          title: 'Qué decir en la cita',
          text: 'Busco trabajo de auxiliar de almacén o de preparador de pedidos en Getafe y alrededores. Tengo el carné de carretilla desde 2023. Quería actualizar mis ocupaciones, saber qué cursos con prácticas empiezan antes de abril y si tenéis ofertas abiertas de esas dos.',
          why: 'Tres peticiones concretas. La persona que atiende puede resolverlas en la misma cita.',
        },
        {
          kind: 'paragraph',
          text: 'Pregunta también por los cursos que certifican una cualificación. En sanidad sociosanitaria, vigilancia o electricidad pueden abrirte ofertas que hoy no puedes ni pedir.',
        },
      ],
    },
    {
      id: 'prestacion',
      title: 'Si cobras el paro',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Al recibir la prestación en España te comprometes a buscar empleo y a acudir cuando te citen. Incumplir el acuerdo de actividad o faltar a una cita sin causa puede costarte un mes de prestación la primera vez.',
          sourceIds: ['lisos'],
        },
        {
          kind: 'paragraph',
          text: 'Guarda lo que haces: capturas de inscripciones, correos y fechas de entrevistas. Si te lo piden, lo tendrás. Y si rechazas una oferta del servicio público, mira antes si legalmente es adecuada, porque ahí la sanción es mayor.',
        },
      ],
    },
    {
      id: 'semana',
      title: 'Cómo repartir la semana',
      blocks: [
        {
          kind: 'table',
          caption: 'Un reparto posible para cuatro horas',
          head: ['Día', 'Qué hacer', 'Tiempo'],
          rows: [
            ['Lunes', 'Empléate y portal autonómico, solo lo nuevo', '40 min'],
            ['Martes', 'Webs de diez empresas de tu zona', '60 min'],
            ['Miércoles', 'Dos candidaturas bien hechas', '90 min'],
            ['Viernes', 'Seguimiento y registro', '50 min'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Las candidaturas trabajadas son las que dan entrevistas. Si las listas se comen toda la semana, quita una.',
        },
      ],
      action: {
        label: 'Preparar el currículum de una oferta concreta',
        href: '/signup',
        note: 'Ordena tu experiencia según el anuncio. Funciona con ofertas de cualquier portal, porque pegas el texto.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Tengo que estar en paro para usar Empléate?',
      answer:
        'No. Cualquiera puede buscar y registrarse. También puedes inscribirte en tu servicio autonómico para mejorar de empleo.',
    },
    {
      question: '¿El SEPE me llamará con ofertas?',
      answer:
        'Quien llama suele ser la oficina de tu comunidad, y solo si tu ficha encaja con una oferta que gestionan.',
    },
    {
      question: '¿Son fiables las ofertas de Empléate?',
      answer:
        'Muchas vienen de otros portales. Comprueba la empresa igual que harías en cualquier web.',
    },
    {
      question: '¿Dónde veo las oposiciones?',
      answer:
        'En los boletines oficiales y en el buscador de empleo público de administracion.gob.es. No son ofertas de Empléate.',
    },
  ],
  sources: [
    {
      id: 'empleate',
      title: 'Portal Único de Empleo Empléate: hoja informativa 2025',
      publisher: 'SEPE',
      url: 'https://www.sepe.es/dam/jcr:c2999904-db8b-4cf0-a889-06cb1db22cf0/HojaInf2025_Empl%C3%A9ate.pdf',
      date: '2026-12-21',
    },
    {
      id: 'ley',
      title: 'Ley 3/2023 de Empleo: servicios autonómicos y servicios garantizados',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-5365',
      date: '2026-12-21',
    },
    {
      id: 'lisos',
      title: 'Ley sobre Infracciones y Sanciones en el Orden Social, artículos 24 y 47',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2000-15060',
      date: '2026-12-21',
    },
  ],
  related: ['infojobs-como-funciona', 'rechazar-oferta-de-trabajo', 'ofertas-de-empleo-falsas'],
  queries: [
    'sepe ofertas de empleo',
    'sepe ofertas de empleo por provincias',
    'sepe ofertas de empleo madrid',
    'empleate sepe',
  ],
};
