import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_DESPIDO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'despido-que-hacer',
  title: 'Me han despedido: qué hacer en la primera semana y los plazos',
  description:
    'Qué hacer si te despiden en España: cómo firmar la carta, 20 días hábiles para reclamar, 15 días para pedir el paro y qué papeles guardar desde hoy.',
  h1: 'Me han despedido: papeles, plazos y primera semana',
  crumb: 'Despido',
  eyebrow: 'Despido',
  lead: 'Hoy no hace falta decidir tu futuro. Hace falta guardar los papeles y no perder dos plazos, porque corren desde ya.',
  short: {
    text: 'Recoge la carta y firma «recibido, no conforme» con la fecha. En España tienes 20 días hábiles para impugnar el despido y 15 días para pedir el paro. Puedes hacer las dos cosas a la vez: una no anula la otra. Llama esta semana a un sindicato o a un abogado laboralista, aunque creas que la empresa tiene razón.',
    table: {
      caption: 'Los plazos en España',
      head: ['Qué', 'Plazo', 'Cuenta desde'],
      rows: [
        ['Impugnar el despido', '20 días hábiles', 'El día siguiente al despido'],
        ['Solicitar el paro', '15 días', 'El fin del contrato'],
        ['Reclamar salarios impagados', '1 año', 'Cuando debieron pagarse'],
        ['Preaviso en despido objetivo', '15 días', 'La entrega de la carta'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Empezar a mirar ofertas cuando puedas',
    href: '/signup',
    note: 'Verás vacantes según tu experiencia. Los plazos van primero.',
    signedIn: true,
  },
  sections: [
    {
      id: 'hoy',
      title: 'El primer día',
      symptom: 'Te llaman a una sala y hay dos personas y una carta.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Lee la carta. Busca la fecha del despido y los motivos.',
            'Firma solo para acusar recibo: «Recibido, no conforme», la fecha de hoy y tu firma.',
            'Pide copia de todo, también del finiquito.',
            'No discutas los motivos allí ni firmes que estás de acuerdo.',
            'Devuelve el material y pide un recibo.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'En España el despido tiene que ser por escrito, con los hechos y la fecha de efectos. Si te lo dicen de palabra y no te dejan volver, escribe ese mismo día a la empresa preguntando si estás despedido, y busca ayuda enseguida: el plazo puede estar corriendo.',
          sourceIds: ['et'],
        },
        {
          kind: 'example',
          title: 'Mensaje tras un despido de palabra',
          text: 'Buenos días:\n\nHoy, 14 de enero, a las 9:10, Rafael Lozano me ha dicho que no vuelva a trabajar. No he recibido ninguna carta. Pido que me confirméis por escrito si estoy despedida, desde qué fecha y por qué motivo. Mientras tanto sigo a vuestra disposición.\n\nAnabel Torres, turno de mañana',
          why: 'Deja fecha, hora, nombre y disposición a trabajar. Mándalo desde tu correo personal.',
        },
      ],
    },
    {
      id: 'tipo',
      title: 'Qué clase de despido es',
      blocks: [
        {
          kind: 'table',
          caption: 'Tres nombres que verás en los papeles',
          head: ['Tipo', 'Qué alega la empresa', 'Indemnización de entrada'],
          rows: [
            [
              'Objetivo',
              'Causas económicas, organizativas, falta de adaptación',
              '20 días por año, máximo 12 mensualidades',
            ],
            ['Disciplinario', 'Un incumplimiento tuyo grave', 'Ninguna'],
            [
              'Colectivo',
              'Las mismas causas, para muchas personas',
              'Lo negociado, mínimo 20 días por año',
            ],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Procedente, improcedente o nulo es lo que decide después un juez o se acuerda en la conciliación. Si es improcedente, la empresa elige, en general, entre readmitirte o pagarte 33 días de salario por año, con un máximo de 24 mensualidades. La parte trabajada antes del 12 de febrero de 2012 se calcula de otra forma.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'Es nulo cuando la causa es una discriminación o vulnera derechos fundamentales. En ese caso tienen que readmitirte. La ley también protege situaciones como el embarazo o ciertos permisos: en ellas el despido es nulo salvo que se declare procedente.',
        },
      ],
    },
    {
      id: 'veinte',
      title: 'Los veinte días hábiles',
      symptom: 'Piensas esperar a que te paguen el finiquito para reclamar.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No esperes. El plazo es de caducidad: si pasa, pierdes la acción aunque tengas razón. No cuentan sábados, domingos ni festivos.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'Lo primero suele ser la papeleta de conciliación en el servicio de mediación de tu comunidad, el SMAC o el que tenga ese papel. Presentarla suspende el plazo. Vuelve a correr al día siguiente del intento, o a los 15 días hábiles si no se ha celebrado. Si no hay acuerdo, sigue la demanda ante el juzgado.',
          sourceIds: ['lrjs'],
        },
        {
          kind: 'paragraph',
          text: 'Cuenta los días con quien te asesore. Un error de un solo día se paga caro.',
        },
      ],
    },
    {
      id: 'paro',
      title: 'Pedir la prestación',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un despido te da acceso al paro aunque sea disciplinario y aunque lo hayas reclamado, si has cotizado al menos 360 días en los seis últimos años. Inscríbete como demandante de empleo en tu comunidad y presenta la solicitud al SEPE.',
          sourceIds: ['lgss'],
        },
        {
          kind: 'paragraph',
          text: 'Si la pides tarde, la cobras desde la solicitud y pierdes los días de retraso. Si te quedaban vacaciones sin disfrutar y te las pagan, el paro empieza cuando pasa ese periodo, y los 15 días cuentan desde ahí.',
          sourceIds: ['lgss'],
        },
        {
          kind: 'paragraph',
          text: 'La cuantía es el 70 por ciento de la base reguladora los primeros 180 días y el 60 por ciento después, entre un mínimo y un máximo.',
          sourceIds: ['lgss'],
        },
      ],
    },
    {
      id: 'semana',
      title: 'El resto de la semana',
      blocks: [
        {
          kind: 'checklist',
          title: 'Papeles en una carpeta',
          items: [
            'Carta de despido y finiquito.',
            'Contrato, anexos y doce últimas nóminas.',
            'Certificado de empresa.',
            'Cuadrantes, correos y mensajes que ya tenías en tu poder.',
            'Nombres de compañeros que vieron lo ocurrido.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No descargues bases de clientes ni documentos internos de la empresa. Puede volverse contra ti.',
        },
        {
          kind: 'paragraph',
          text: 'Después, haz cuentas: qué entra, qué sale y cuántos meses aguantas. Con ese número sabrás si puedes elegir o si necesitas un trabajo puente. Y cuéntaselo a dos o tres personas de confianza del sector.',
        },
      ],
    },
    {
      id: 'contarlo',
      title: 'Cómo contarlo en una entrevista',
      blocks: [
        {
          kind: 'compare',
          weak: 'Mi jefe me tenía manía.',
          strong: 'La empresa cerró la línea de reparto y salimos cuatro personas.',
        },
        {
          kind: 'example',
          title: 'Si fue disciplinario',
          text: 'Hubo un desacuerdo sobre cómo se hicieron las cosas y terminamos la relación. No me gusta cómo acabó. Lo que hice allí durante tres años fue llevar el taller de chapa, y puedes hablar con Julián, que fue mi encargado.',
          why: 'No miente, no se extiende y ofrece una referencia.',
        },
        {
          kind: 'paragraph',
          text: 'Una frase y vuelta al trabajo. Si estás en pleno juicio, no entres en detalles.',
        },
      ],
      action: {
        label: 'Rehacer tu currículum sin prisa',
        href: '/signup',
        note: 'Parte de lo que confirmas. Si no sabes por dónde seguir, en el plan gratuito tienes tres conversaciones al mes con el coach de IA.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Pierdo algo si firmo la carta?',
      answer: 'Firmar que la recibes no es aceptar. Lo importante es la fecha y el «no conforme».',
    },
    {
      question: '¿Cobro el finiquito si reclamo?',
      answer:
        'Sí. Lo que la empresa te debe por salarios y vacaciones no depende de que impugnes el despido.',
    },
    {
      question: '¿Puedo aceptar otro trabajo mientras reclamo?',
      answer: 'Sí. Cuéntaselo a tu abogado, porque puede influir en los salarios que se reclaman.',
    },
    {
      question: '¿Hay abogado gratis?',
      answer:
        'Los trabajadores tienen reconocida la asistencia jurídica gratuita en la jurisdicción social. Pregunta en el colegio de abogados de tu provincia.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 53, 55, 56 y 59',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
    {
      id: 'lrjs',
      title: 'Ley 36/2011 reguladora de la jurisdicción social, artículos 63 a 65',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2011-15936',
      date: '2026-12-21',
    },
    {
      id: 'lgss',
      title: 'Ley General de la Seguridad Social, artículos 266 a 270',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
      date: '2026-12-21',
    },
  ],
  related: ['finiquito-baja-voluntaria', 'sepe-ofertas-de-empleo', 'cambiar-de-trabajo-a-los-50'],
  queries: [
    'despido que hacer',
    'despido improcedente',
    'despido objetivo',
    'despido disciplinario tiene paro',
  ],
};
