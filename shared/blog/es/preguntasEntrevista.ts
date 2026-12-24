import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_PREGUNTAS_ENTREVISTA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'preguntas-entrevista-de-trabajo',
  title: 'Preguntas de entrevista de trabajo: qué quieren saber',
  description:
    'Las preguntas más habituales en una entrevista de trabajo, qué hay detrás de cada una, cómo preparar las respuestas y las que no te pueden hacer.',
  h1: 'Preguntas de entrevista de trabajo: qué quieren saber',
  crumb: 'Preguntas de entrevista',
  eyebrow: 'Entrevista',
  lead: 'Las preguntas de una entrevista de trabajo cambian de forma, pero casi todas buscan lo mismo: si sabes hacer el trabajo, si te quedarás y si se puede trabajar contigo.',
  short: {
    text: 'Prepara cinco historias cortas de tu experiencia en lugar de treinta respuestas. Con un problema resuelto, un error, un conflicto, un resultado y algo que aprendiste rápido cubres la mayoría de las preguntas. En España no pueden preguntarte por tu salud, ni desde noviembre de 2026 por lo que cobrabas.',
    table: {
      caption: 'La pregunta y lo que hay detrás',
      head: ['Te preguntan', 'Quieren saber', 'Lleva preparado'],
      rows: [
        [
          '¿Por qué quieres cambiar?',
          'Si te irás igual de rápido',
          'Un motivo que mire hacia delante',
        ],
        ['Cuéntame un problema difícil', 'Cómo piensas', 'Un caso con tu parte clara'],
        ['¿Un error reciente?', 'Si lo reconoces', 'Qué pasó y qué cambiaste'],
        [
          '¿Qué sabes de nosotros?',
          'Si te interesa este puesto',
          'Un dato que no esté en la portada',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Practicar con preguntas de tu oferta',
    href: '/signup',
    note: 'Las entrevistas de práctica con IA están en los planes de pago.',
    signedIn: true,
  },
  sections: [
    {
      id: 'historias',
      title: 'Cinco historias en vez de treinta respuestas',
      symptom: 'Has leído listas de preguntas y no recuerdas ninguna respuesta.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escribe cada historia en cuatro líneas: la situación, lo que te tocaba a ti, lo que hiciste y cómo acabó. Una misma historia sirve para varias preguntas.',
        },
        {
          kind: 'table',
          caption: 'Qué historia usar',
          head: ['Historia', 'Sirve para'],
          rows: [
            ['Un encargo que iba mal y se arregló', 'Problemas, presión, plazos'],
            ['Un desacuerdo con un compañero', 'Trabajo en equipo, carácter'],
            ['Un fallo tuyo', 'Errores, puntos débiles'],
            ['Algo que mejoraste sin que te lo pidieran', 'Iniciativa, logros'],
            ['Una herramienta que aprendiste por tu cuenta', 'Adaptación, formación'],
          ],
        },
        {
          kind: 'example',
          title: 'Un error, contado bien',
          text: 'En abril mandé a imprenta un catálogo con un precio antiguo. Lo vi al recibir la primera caja, paré el reparto y avisé a mi jefa esa misma mañana. Reimprimimos cuatro páginas. Desde entonces los precios los valida otra persona antes de cerrar el archivo, y no ha vuelto a pasar.',
          why: 'Reconoce el fallo sin dramatizar y acaba en el cambio, que es lo que se evalúa.',
        },
      ],
    },
    {
      id: 'cambio',
      title: '«¿Por qué te vas de tu empresa?»',
      blocks: [
        {
          kind: 'compare',
          weak: 'Porque mi jefe es imposible y no pagan bien.',
          strong:
            'Llevo cuatro años con el mismo tipo de proyecto y quiero trabajar con producto propio, que es lo que hacéis aquí.',
        },
        {
          kind: 'paragraph',
          text: 'Si te despidieron, dilo en una frase, sin detalles: «Cerraron el departamento en septiembre». Luego vuelve al puesto.',
        },
      ],
    },
    {
      id: 'trampa',
      title: 'Las preguntas que parecen una trampa',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            '«¿Dónde te ves en cinco años?» Habla de lo que quieres saber hacer, no de un cargo.',
            '«¿Por qué deberíamos contratarte?» Elige el requisito más importante de la oferta y da tu mejor prueba.',
            '«¿Estás en otros procesos?» Di que sí si es cierto, sin nombres. Si no, di que has empezado por los que más te interesan.',
            '«¿Cuál es tu mayor defecto?» Uno real, que no impida hacer el trabajo, y lo que haces para compensarlo.',
          ],
        },
      ],
    },
    {
      id: 'prohibidas',
      title: 'Lo que no te pueden preguntar en España',
      symptom: 'Te preguntan si piensas tener hijos.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La ley española prohíbe excluir a alguien en el acceso al empleo por motivos como el sexo, la edad, el origen, la religión, la orientación sexual o la salud. Añade algo muy concreto: quien contrata no puede preguntar por tu estado de salud.',
          sourceIds: ['ley15'],
        },
        {
          kind: 'paragraph',
          text: 'Pedir datos prohibidos en un proceso de selección figura entre las infracciones muy graves. Y desde el 19 de noviembre de 2026 tampoco pueden preguntarte cuánto ganas o ganabas.',
          sourceIds: ['lisos', 'empleo', 'conv'],
        },
        {
          kind: 'example',
          title: 'Si preguntan por hijos o pareja',
          text: 'Mi situación personal no afecta a la disponibilidad que pide el puesto. Puedo hacer los turnos que habéis comentado.',
          why: 'Contesta a la preocupación laboral y cierra el tema. También puedes negarte sin más.',
        },
        {
          kind: 'paragraph',
          text: 'Si crees que te han descartado por eso, apunta fecha, nombres y palabras exactas. Puedes acudir a la Inspección de Trabajo o a un sindicato.',
        },
      ],
    },
    {
      id: 'vispera',
      title: 'La víspera',
      blocks: [
        {
          kind: 'checklist',
          title: 'Media hora de preparación',
          items: [
            'Relee la oferta y marca las tres tareas principales.',
            'Asigna una historia a cada una.',
            'Mira la web de la empresa y una noticia reciente.',
            'Prepara dos preguntas para ellos.',
            'Comprueba la dirección, el enlace y el nombre de quien te recibe.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Prepara la primera respuesta', href: '/es/blog/hablame-de-ti-entrevista' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Cuánto debe durar una respuesta?',
      answer:
        'Entre uno y dos minutos. Si necesitas más, para y pregunta: «¿Quieres que entre en detalle?».',
    },
    {
      question: '¿Qué hago si no sé la respuesta?',
      answer:
        'Dilo y explica cómo lo averiguarías. En puestos técnicos suele valorarse más que una respuesta inventada.',
    },
    {
      question: '¿Puedo llevar notas?',
      answer: 'Sí. Una hoja con tus preguntas y dos datos es normal. Leer las respuestas, no.',
    },
    {
      question: '¿Estas reglas valen en México o Colombia?',
      answer:
        'Los consejos para preparar respuestas sí. Las normas sobre preguntas prohibidas que se citan aquí son españolas, así que consulta la ley de tu país.',
    },
  ],
  sources: [
    {
      id: 'ley15',
      title: 'Ley 15/2022 integral para la igualdad de trato, artículos 2 y 9',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-11589',
      date: '2026-12-21',
    },
    {
      id: 'lisos',
      title: 'Ley sobre Infracciones y Sanciones en el Orden Social, artículo 16.1 c)',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2000-15060',
      date: '2026-12-21',
    },
    {
      id: 'empleo',
      title: 'Ley 3/2023 de Empleo, artículo 5 g), en la redacción del Real Decreto-ley 39/2026',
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
    'hablame-de-ti-entrevista',
    'negociar-salario-oferta',
    'pretensiones-salariales-que-responder',
  ],
  queries: [
    'entrevista de trabajo preguntas y respuestas',
    'entrevista de trabajo preguntas',
    'preguntas trampa entrevista de trabajo',
  ],
};
