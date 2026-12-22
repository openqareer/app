import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España; los ejemplos sirven en cualquier país de habla hispana. Fuentes comprobadas el 21/12/2026. */
export const ES_PUNTOS_FUERTES: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'puntos-fuertes-y-debiles',
  title: 'Puntos fuertes y débiles en una entrevista: ejemplos reales',
  description:
    'Cómo responder a los puntos fuertes y débiles en una entrevista: elegir tres según la oferta, probarlos con un hecho y nombrar un defecto sin hacerte daño.',
  h1: 'Puntos fuertes y débiles: responder con hechos',
  crumb: 'Puntos fuertes y débiles',
  eyebrow: 'Entrevista',
  lead: '«Soy perfeccionista» no le dice nada a quien te entrevista. Un hecho pequeño y comprobable, sí.',
  short: {
    text: 'Elige dos o tres puntos fuertes que la oferta pida y ten un hecho para cada uno. Como punto débil, escoge algo real que no sea esencial en ese puesto, di qué consecuencia tuvo y qué haces ahora para que no se repita. En total, menos de dos minutos.',
    table: {
      caption: 'Qué busca la pregunta',
      head: ['Si dices', 'Lo que oye la otra persona'],
      rows: [
        ['Un adjetivo suelto', 'No tiene ejemplos'],
        ['Un hecho con contexto', 'Sabe en qué es buena'],
        ['«Trabajo demasiado»', 'Está evitando la pregunta'],
        ['Un defecto con remedio', 'Se conoce y corrige'],
        ['Un defecto grave para el puesto', 'Riesgo'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Ensayar la respuesta con tu oferta',
    href: '/signup',
    note: 'En los planes de pago hay entrevistas de práctica con IA. Te dan comentarios y no adivinan el resultado.',
    signedIn: true,
  },
  sections: [
    {
      id: 'elegir',
      title: 'Tres puntos fuertes que salen del anuncio',
      symptom: 'Tienes diez cualidades y no sabes cuál decir.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Subraya en la oferta lo que se repite. Al lado, escribe la última vez que hiciste eso. Si no recuerdas ninguna, no es tu punto fuerte para este puesto.',
        },
        {
          kind: 'table',
          caption: 'Del anuncio a la respuesta',
          head: ['Pide la oferta', 'Punto fuerte', 'Hecho'],
          rows: [
            [
              '«Trato con familias»',
              'Escucho antes de proponer',
              'Recuperé a dos familias que iban a cambiar de guardería',
            ],
            [
              '«Picos de trabajo»',
              'Ordeno por urgencia',
              'Cerré 90 pedidos el Black Friday con una persona menos',
            ],
            ['«Autonomía»', 'Resuelvo y aviso', 'Llevé sola el taller tres semanas de agosto'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Cambia la lista en cada proceso. La misma persona puede destacar la calma en una residencia y la rapidez en una cocina.',
        },
      ],
    },
    {
      id: 'decir',
      title: 'Cómo se dice en voz alta',
      blocks: [
        {
          kind: 'example',
          title: 'Educadora infantil',
          text: 'Se me da bien hablar con las familias cuando están preocupadas. En marzo una madre quería sacar al niño porque lloraba al entrar. Le propuse quedarse diez minutos cada mañana durante una semana y le mandaba un mensaje a las once. A la segunda semana entraba solo.',
          why: 'Situación, qué hizo y cómo terminó. Se cuenta en treinta segundos.',
        },
        {
          kind: 'example',
          title: 'Mozo de almacén',
          text: 'Soy ordenado, y lo noto en los errores. En mi pasillo cambié las etiquetas de altura y dejamos de confundir dos referencias que se parecían. Antes salían mal tres o cuatro cajas por semana.',
          why: 'Un adjetivo, y enseguida la prueba. El número es modesto y por eso se cree.',
        },
        {
          kind: 'compare',
          weak: 'Soy muy trabajador, responsable y con don de gentes.',
          strong: 'Cuando hay una queja, los compañeros me la pasan a mí.',
        },
      ],
    },
    {
      id: 'debil',
      title: 'Un punto débil que puedas contar',
      symptom: 'Te preguntan por un defecto y se te queda la mente en blanco.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sirve cualquier cosa verdadera que ya estés corrigiendo. Compruébala con dos preguntas: ¿es imprescindible en este trabajo? ¿Puedo decir qué he cambiado?',
        },
        {
          kind: 'example',
          title: 'Programadora',
          text: 'Me cuesta pedir ayuda. El año pasado estuve dos días atascada con un fallo que una compañera resolvió en media hora. Ahora, si en dos horas no avanzo, escribo en el canal del equipo con lo que ya he probado.',
          why: 'Hay una consecuencia y una regla concreta. No suena a virtud disfrazada.',
        },
        {
          kind: 'example',
          title: 'Dependiente',
          text: 'Hablar en grupo me pone nervioso. En tienda no me pasa con los clientes, pero sí en las reuniones. Este otoño me ofrecí a explicar yo las novedades de los lunes, cinco minutos, y ya lo llevo mejor.',
          why: 'El defecto existe y no toca lo esencial del puesto.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'No digas lo que la oferta marca como imprescindible.',
            'No digas un defecto sin contar qué haces con él.',
            'No hables de tu salud ni de tu familia.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'En España la empresa ni siquiera puede preguntarte por tu salud durante la selección, así que no la ofrezcas como punto débil.',
          sourceIds: ['igualdad'],
        },
      ],
    },
    {
      id: 'repregunta',
      title: 'Las repreguntas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quien entrevista bien no se queda en la primera respuesta. Prepárate para estas tres.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            '«¿Qué diría de ti tu antigua jefa?» Cita algo que de verdad te dijera, aunque sea pequeño.',
            '«Dime otro punto débil». Ten un segundo, más leve, y no improvises.',
            '«¿Y cómo lo mides?» Da la cifra si la tienes y di «más o menos» si es aproximada.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si te piden tres de cada, dilos en una frase cada uno y ofrece ampliar el que les interese.',
        },
      ],
    },
    {
      id: 'ensayo',
      title: 'Diez minutos de ensayo',
      blocks: [
        {
          kind: 'checklist',
          title: 'Lista para la noche anterior',
          items: [
            'Dos o tres puntos fuertes con un hecho cada uno.',
            'Un punto débil con su remedio y otro de reserva.',
            'Todo dicho en voz alta, no solo leído.',
            'Ninguna respuesta pasa de un minuto.',
            'Los hechos coinciden con tu currículum.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No memorices el texto. Quédate con la palabra que abre cada historia, y el resto saldrá distinto cada vez, que es lo natural.',
        },
      ],
      action: {
        label: 'Encontrar hechos en tu experiencia',
        href: '/signup',
        note: 'El asesor con IA te pregunta por situaciones concretas de tu trabajo. En el plan gratuito tienes tres conversaciones.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Puedo decir que no tengo puntos débiles?',
      answer: 'Mejor no. Suena a que no te has parado a pensarlo o a que no quieres contarlo.',
    },
    {
      question: '¿Sirve «soy impaciente»?',
      answer: 'Solo con un caso real y un cambio. Si no, es otra frase hecha.',
    },
    {
      question: '¿Y si es mi primer empleo?',
      answer:
        'Usa estudios, prácticas, deporte o voluntariado. Lo que cuenta es el hecho, no el sueldo que cobrabas.',
    },
    {
      question: '¿Los pongo en el currículum?',
      answer: 'Los puntos fuertes, convertidos en logros. Los débiles, no.',
    },
  ],
  sources: [
    {
      id: 'igualdad',
      title: 'Ley 15/2022 para la igualdad de trato y la no discriminación, artículo 9',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-11589',
      date: '2026-12-21',
    },
  ],
  related: [
    'preguntas-entrevista-de-trabajo',
    'hablame-de-ti-entrevista',
    'preguntas-al-entrevistador',
  ],
  queries: [
    'puntos fuertes y débiles entrevista',
    '3 puntos fuertes y debiles entrevista',
    'ejemplos puntos fuertes y debiles entrevista',
  ],
};
