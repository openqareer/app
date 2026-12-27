import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_FINIQUITO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'finiquito-baja-voluntaria',
  title: 'Finiquito por baja voluntaria: conceptos que debes revisar',
  description:
    'Qué debe incluir el finiquito por baja voluntaria en España, cómo comprobar vacaciones y pagas extra, qué firmar si no cuadra y el plazo para reclamar.',
  h1: 'Finiquito por baja voluntaria: qué revisar antes de firmar',
  crumb: 'Finiquito',
  eyebrow: 'Dejar el trabajo',
  lead: 'Llega el finiquito por baja voluntaria: un papel, una cifra al final y un bolígrafo. Diez minutos con calma pueden valer varios cientos de euros.',
  short: {
    text: 'En España el finiquito liquida lo que la empresa te debe hasta tu último día: salario del mes, vacaciones sin disfrutar, parte de las pagas extra y cualquier variable pendiente. Si te vas por voluntad propia, no lleva indemnización. Pide el borrador antes del último día. Si no estás de acuerdo, firma «recibido, no conforme» con la fecha y tienes un año para reclamar.',
    table: {
      caption: 'Finiquito e indemnización no son lo mismo',
      head: ['Final del contrato', 'Finiquito', 'Indemnización'],
      rows: [
        ['Baja voluntaria', 'Sí', 'No'],
        ['Fin de contrato temporal', 'Sí', '12 días por año (no en sustitución ni formativos)'],
        ['Despido objetivo', 'Sí', '20 días por año, con tope'],
        ['Despido disciplinario procedente', 'Sí', 'No'],
        ['No superar la prueba', 'Sí', 'No'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Buscar el siguiente puesto',
    href: '/signup',
    note: 'Compara vacantes con tu experiencia mientras cierras esta etapa.',
    signedIn: true,
  },
  sections: [
    {
      id: 'partes',
      title: 'Las líneas que tienen que aparecer',
      symptom: 'En el papel solo pone «liquidación» y un total.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La ley española dice que, cuando la empresa te comunica el fin del contrato o el preaviso, debe acompañar una propuesta del documento de liquidación. Si te vas tú, pídela desglosada para poder comprobarla.',
          sourceIds: ['et'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Salario de los días trabajados del último mes.',
            'Vacaciones generadas y no disfrutadas.',
            'Parte de cada paga extra, si no están prorrateadas en la nómina.',
            'Horas extra, comisiones, pluses o dietas pendientes.',
            'Descuentos: anticipos, retención de IRPF y cotizaciones.',
            'Falta de preaviso, si la hubo y tu convenio lo permite.',
          ],
        },
      ],
    },
    {
      id: 'vacaciones',
      title: 'Comprobar las vacaciones',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si tu convenio da 30 días naturales al año, generas dos y medio por mes. Cuenta desde el 1 de enero o desde la fecha que use tu empresa hasta tu último día, y resta los que ya cogiste.',
        },
        {
          kind: 'table',
          caption: 'Un ejemplo con números redondos',
          head: ['Paso', 'Dato'],
          rows: [
            ['Último día de trabajo', '30 de junio'],
            ['Vacaciones generadas en seis meses', '15 días'],
            ['Días ya disfrutados', '6'],
            ['Pendientes de pago', '9'],
            ['Salario diario con pagas incluidas', '65 €'],
            ['Importe bruto', '585 €'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Las cifras son inventadas. El salario diario y el modo de contar los días dependen de tu convenio y de los conceptos de tu nómina.',
        },
      ],
    },
    {
      id: 'pagas',
      title: 'Comprobar las pagas extra',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mira tu nómina. Si pone «prorrata de pagas» cada mes, ya las has cobrado y no saldrán en el finiquito. Si no, te corresponde la parte generada desde la última. El convenio dice si la paga de verano se genera por semestre o por año, y eso cambia el resultado.',
          sourceIds: ['et'],
        },
      ],
    },
    {
      id: 'firma',
      title: 'Firmar sin renunciar a nada',
      symptom: 'Te dicen que si no firmas no te pagan.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Puedes pedir que esté presente un representante legal de los trabajadores cuando firmas. Si la empresa lo impide, hazlo constar en el propio documento.',
          sourceIds: ['et'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Pide copia y léela antes de sentarte.',
            'Comprueba nombre, antigüedad, fecha de fin y causa: debe decir baja voluntaria solo si lo es.',
            'Si no cuadra, escribe a mano «Recibido. No conforme», la fecha y tu firma.',
            'Si pone que has cobrado, asegúrate de que el dinero está en tu cuenta.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Firmar hoy y mirarlo en casa.',
          strong: 'Pedir el borrador tres días antes.',
        },
        {
          kind: 'example',
          title: 'Correo para pedir el borrador',
          text: 'Hola, Mercedes:\n\nMi último día es el 30 de junio. ¿Me puedes enviar antes del 26 el borrador del finiquito con el desglose de vacaciones y pagas? Así lo reviso y lo firmamos sin prisas.\n\nGracias,\nTomás Vega',
          why: 'Pide fecha y desglose, y ofrece facilidades.',
        },
      ],
    },
    {
      id: 'reclamar',
      title: 'Si falta dinero',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Empieza por escrito, con el concepto y la cantidad. Muchas diferencias son errores de cálculo. Si no lo corrigen, el plazo general para reclamar cantidades es de un año desde que pudiste exigirlas.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'Antes de la demanda hace falta un intento de conciliación en el servicio de mediación de tu comunidad. Un sindicato o un abogado laboralista puede prepararte la papeleta. No calculamos finiquitos: para eso necesitas a alguien que vea tus nóminas y tu convenio.',
          sourceIds: ['lrjs'],
        },
        {
          kind: 'checklist',
          title: 'Guarda estos papeles',
          items: [
            'Copia del finiquito firmada o con tu nota.',
            'Las doce últimas nóminas.',
            'Certificado de empresa.',
            'Contrato y anexos.',
            'Tu carta de baja con acuse.',
          ],
        },
      ],
      action: {
        label: 'Poner al día tu currículum con esta experiencia',
        href: '/signup',
        note: 'Tú confirmas los datos del puesto que dejas y salen en la versión para la próxima oferta.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Cuándo tienen que pagarme?',
      answer:
        'Lo habitual es al terminar el contrato o con la última nómina. Mira tu convenio y pide la fecha por escrito.',
    },
    {
      question: '¿El finiquito paga impuestos?',
      answer:
        'El salario, las vacaciones y las pagas tributan y cotizan como tu nómina. Por eso el neto es menor que la suma.',
    },
    {
      question: '¿Puedo cobrarlo si no firmo?',
      answer:
        'La empresa debe pagarte lo que reconoce. Si lo condiciona a tu firma, firma con «no conforme» y consulta.',
    },
    {
      question: '¿Hay finiquito si he trabajado un mes?',
      answer: 'Sí. Aunque sea poco tiempo, generas vacaciones y parte de las pagas.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 31, 49 y 59',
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
  ],
  related: ['baja-voluntaria-con-preaviso', 'despido-que-hacer', 'periodo-de-prueba'],
  queries: [
    'finiquito por baja voluntaria',
    'finiquito que es',
    'finiquito por fin de contrato',
    'finiquito calcular',
  ],
};
