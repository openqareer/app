import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_PREGUNTAS_ENTREVISTADOR: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'preguntas-al-entrevistador',
  title: 'Preguntas al entrevistador que te aclaran la oferta',
  description:
    'Qué preguntas hacer al entrevistador al final: sobre el trabajo diario, el convenio, el periodo de prueba y el teletrabajo, y cómo leer lo que contesta.',
  h1: 'Preguntas al entrevistador que aclaran la oferta',
  crumb: 'Preguntas al entrevistador',
  eyebrow: 'Entrevista',
  lead: '«¿Tienes alguna pregunta?» no es una despedida. Son cinco minutos para saber si quieres ese trabajo.',
  short: {
    text: 'Lleva cinco preguntas y haz tres, según lo que ya te hayan contado. La primera, sobre el trabajo de los primeros meses. La segunda, sobre el equipo. La tercera, sobre el proceso y las fechas. Deja las condiciones para quien pueda contestarlas, y pide por escrito las que te importen de verdad.',
    table: {
      caption: 'A quién preguntar cada cosa',
      head: ['Persona', 'Pregúntale por'],
      rows: [
        ['Recursos Humanos', 'Convenio, sueldo, periodo de prueba, horario'],
        ['Tu futura jefa', 'Prioridades, medios, cómo da su opinión'],
        ['Un compañero', 'Un día normal, lo que más cuesta'],
        ['Dirección', 'Planes para el equipo este año'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Llegar a la entrevista con la oferta analizada',
    href: '/signup',
    note: 'Verás qué pide el anuncio y qué te falta. De los huecos salen buenas preguntas.',
    signedIn: true,
  },
  sections: [
    {
      id: 'trabajo',
      title: 'Sobre el trabajo de verdad',
      symptom: 'La oferta promete «un entorno dinámico» y no sabes qué harás el lunes.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            '¿Qué debería estar resuelto a los tres meses?',
            '¿Por qué está libre el puesto?',
            '¿Qué parte del trabajo se le hace más pesada al equipo?',
            '¿Con qué programas y equipos trabajaría desde el primer día?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Fíjate en si la respuesta es concreta. «Tendrías que cerrar los inventarios de dos tiendas» describe un puesto. «Un poco de todo» describe un hueco que nadie ha pensado.',
        },
      ],
    },
    {
      id: 'condiciones',
      title: 'Sobre las condiciones',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Con Recursos Humanos puedes hablar claro. En España la empresa debe informarte por escrito de los elementos esenciales del contrato.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'Desde noviembre de 2026 el convenio y el sueldo inicial tienen que constar ya en la oferta. Si faltan, son tu primera pregunta.',
          sourceIds: ['empleo', 'conv'],
        },
        {
          kind: 'table',
          caption: 'Preguntas cortas y por qué importan',
          head: ['Pregunta', 'Por qué importa'],
          rows: [
            ['¿Qué convenio y qué grupo profesional?', 'Fijan mínimos, jornada y preaviso'],
            [
              '¿Cuánto dura el periodo de prueba?',
              'Durante ese tiempo te pueden cesar sin indemnización',
            ],
            ['¿En cuántas pagas se cobra?', 'Cambia la nómina de cada mes'],
            [
              '¿El teletrabajo va en un acuerdo firmado?',
              'Sin acuerdo es una costumbre que se puede perder',
            ],
            ['¿Cómo se fichan y compensan las horas extra?', 'Te dice cómo es la jornada real'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'En el teletrabajo regular la ley española pide un acuerdo por escrito antes de empezar, con el horario, los medios y la compensación de gastos. Se considera regular desde el 30 por ciento de la jornada en tres meses. Dos días de cada cinco lo superan.',
          sourceIds: ['remoto'],
        },
      ],
    },
    {
      id: 'equipo',
      title: 'Sobre las personas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Estas preguntas funcionan mejor con quien sería tu jefa o tu compañero.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            '¿Cómo sabré si lo estoy haciendo bien?',
            '¿Quién hacía antes este trabajo y puedo hablar con esa persona?',
            '¿Qué hacéis cuando dos urgencias llegan a la vez?',
          ],
        },
        {
          kind: 'example',
          title: 'Una conversación que dice mucho',
          text: 'Tú: ¿Por qué está libre el puesto?\nElla: Bueno, es un puesto exigente.\nTú: ¿Cuántas personas han pasado por él en los dos últimos años?\nElla: Tres.\nTú: ¿Qué ha cambiado desde la última?',
          why: 'La segunda pregunta pide un número y la tercera, un cambio. Si no hay cambio, tú serás la cuarta.',
        },
      ],
    },
    {
      id: 'evitar',
      title: 'Lo que conviene callar o aplazar',
      blocks: [
        {
          kind: 'compare',
          weak: '¿A qué se dedica la empresa?',
          strong: 'He visto que vendéis a hospitales. ¿También a clínicas pequeñas?',
        },
        {
          kind: 'paragraph',
          text: 'Preguntar lo que ya está en la web resta puntos. Las vacaciones y el sueldo se preguntan sin problema, pero no como primera frase ni a quien no puede contestar.',
        },
        {
          kind: 'paragraph',
          text: 'Tampoco preguntes «¿qué tal lo he hecho?». Pone a la otra persona en un compromiso. Cambia la pregunta: «¿Hay algo de mi experiencia que te genere dudas?». Así puedes aclararlo en el momento.',
        },
      ],
    },
    {
      id: 'cierre',
      title: 'La última, siempre',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Termina con el proceso: qué pasos quedan, quién decide y en qué fecha sabrás algo. Apúntalo delante de ellos.',
        },
        {
          kind: 'example',
          title: 'Cierre de la entrevista',
          text: 'Me ha quedado claro el puesto y me interesa. ¿Cuál es el siguiente paso y para cuándo? Si el viernes 22 no sé nada, ¿te escribo a ti?',
          why: 'Pone una fecha y consigue permiso para insistir.',
        },
        {
          kind: 'paragraph',
          text: 'Al salir, dedica cinco minutos a escribir las respuestas. Si haces tres entrevistas en una semana, el viernes ya las habrás mezclado.',
        },
      ],
      action: {
        label: 'Repasar tu respuesta a las dudas que salgan',
        href: '/signup',
        note: 'El coach de IA parte de tu experiencia y te ayuda a ordenar los hechos. El plan gratuito trae tres conversaciones al mes.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Cuántas preguntas hago?',
      answer:
        'Tres suelen bastar. Si la conversación sigue, continúa mientras la otra persona tenga tiempo.',
    },
    {
      question: '¿Puedo llevarlas apuntadas?',
      answer:
        'Sí. Una libreta o una nota en papel queda bien. El móvil puede parecer que miras mensajes.',
    },
    {
      question: '¿Y si ya han contestado a todo?',
      answer:
        'Repite un punto y profundiza: «Has dicho que el cierre es el día 5. ¿Qué lo retrasa normalmente?».',
    },
    {
      question: '¿Pregunto por el sueldo en la primera entrevista?',
      answer:
        'Si no aparecía en la oferta, sí, y a Recursos Humanos. Te evita dos entrevistas más para nada.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 8 y 14',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
    {
      id: 'empleo',
      title: 'Ley 3/2023 de Empleo, artículo 5 g)',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-5365',
      date: '2026-12-21',
    },
    {
      id: 'remoto',
      title: 'Ley 10/2021 de trabajo a distancia, artículos 1, 6 y 7',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2021-11472',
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
  related: ['preguntas-entrevista-de-trabajo', 'transparencia-salarial', 'periodo-de-prueba'],
  queries: [
    'preguntas al entrevistador',
    'preguntas para hacer al entrevistador',
    '3 preguntas al entrevistador',
    'preguntas al final de la entrevista',
  ],
};
