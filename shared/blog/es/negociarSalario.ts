import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_NEGOCIAR_SALARIO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'negociar-salario-oferta',
  title: 'Negociar el salario con la oferta en la mano: guía y correo',
  description:
    'Cómo negociar el salario de una oferta de trabajo en España: qué comparar, cuánto pedir, un correo de ejemplo y lo que la empresa ya no puede preguntar.',
  h1: 'Cómo negociar el salario cuando ya tienes la oferta',
  crumb: 'Negociar la oferta',
  eyebrow: 'Salario',
  lead: 'Cuando llega la oferta, la empresa ya te ha elegido y volver a empezar le cuesta tiempo. Es el mejor momento para pedir, y suele durar pocos días.',
  short: {
    text: 'Da las gracias, pide la oferta por escrito y un par de días para revisarla. Compárala en bruto anual, con las mismas pagas y el mismo variable. Después haz una sola petición, con una cifra y una razón ligada al puesto. Si no pueden mover el fijo, negocia fecha de revisión, teletrabajo o vacaciones, y que quede escrito.',
    table: {
      caption: 'Qué se puede negociar',
      head: ['Concepto', 'Pregunta útil', 'Dónde debe constar'],
      rows: [
        ['Fijo bruto anual', '¿Cuál es el máximo de la banda?', 'Contrato'],
        ['Variable', '¿Cuánto se pagó de media el año pasado?', 'Anexo con objetivos'],
        ['Revisión', '¿Se puede fijar a los seis meses?', 'Correo o contrato'],
        ['Teletrabajo', '¿Cuántos días y quién paga los gastos?', 'Acuerdo de teletrabajo'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Comparar la oferta con otras de tu perfil',
    href: '/signup',
    note: 'Verás vacantes que encajan con tu experiencia. Tener otra opción abierta ayuda más que cualquier argumento.',
    signedIn: true,
  },
  sections: [
    {
      id: 'comparar',
      title: 'Antes de pedir, pon las cifras en la misma unidad',
      symptom: 'Te ofrecen 28.000 y no sabes si es más que ahora.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España tienes derecho a dos pagas extraordinarias al año, y el convenio puede repartirlas en doce mensualidades. Por eso 2.000 euros al mes en doce pagas y 2.000 en catorce son sueldos distintos: 24.000 y 28.000 al año.',
          sourceIds: ['et'],
        },
        {
          kind: 'table',
          caption: 'La misma cantidad mensual en dos ofertas',
          head: ['Oferta', 'Mensual bruto', 'Pagas', 'Bruto anual'],
          rows: [
            ['A', '2.000 €', '12', '24.000 €'],
            ['B', '2.000 €', '14', '28.000 €'],
            ['B con 5 % de variable cobrado entero', '2.000 €', '14', '29.400 €'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Mira también el convenio que te aplican y tu grupo profesional. Marcan el suelo, y a veces la oferta queda justo ahí.',
        },
      ],
    },
    {
      id: 'cifra',
      title: 'De dónde sacar una cifra defendible',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Desde el 19 de noviembre de 2026 las ofertas de empleo en España tienen que incluir la retribución inicial del puesto y el convenio que se aplica. Si el anuncio no lo ponía, pregúntalo: es información que te deben.',
          sourceIds: ['empleo'],
        },
        {
          kind: 'paragraph',
          text: 'Los datos generales sirven para situarte, no para pedir. El INE calculó un salario medio de 29.540 euros brutos en 2024, pero la mitad de los trabajadores ganaba menos de 24.497. Para tu petición usa ofertas del mismo puesto, provincia y nivel.',
          sourceIds: ['ine'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Reúne entre cinco y diez ofertas comparables con cifra.',
            'Quédate con la mitad superior si cumples todos los requisitos.',
            'Escribe tres números: el que te haría firmar hoy, el que pides y el mínimo.',
          ],
        },
      ],
    },
    {
      id: 'pedir',
      title: 'Cómo decirlo',
      symptom: 'Te da miedo que retiren la oferta.',
      blocks: [
        {
          kind: 'example',
          title: 'Correo de contraoferta',
          text: 'Hola, Inés:\n\nGracias por la oferta. El puesto me interesa y me gustaría incorporarme el 1 de marzo.\n\nHe revisado las condiciones y quería proponeros 33.000 euros brutos anuales en lugar de 30.500. Asumiría desde el principio el cierre contable de las dos sociedades, que en la oferta figuraba como opcional, y ya lo hago ahora con el mismo programa.\n\n¿Lo podéis valorar esta semana?\n\nUn saludo,\nClara Montes',
          why: 'Confirma el interés, pide una cifra concreta y la apoya en trabajo que la empresa va a recibir.',
        },
        {
          kind: 'compare',
          weak: 'Necesito más porque me han subido el alquiler.',
          strong: 'Pido 33.000 porque llevaría las dos sociedades desde el primer mes.',
        },
        {
          kind: 'paragraph',
          text: 'Después de enviar la petición, espera. Rebajarla antes de que contesten es negociar contra ti.',
        },
      ],
    },
    {
      id: 'pregunta',
      title: '«¿Y ahora cuánto cobras?»',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España la empresa ya no puede preguntar por lo que ganas o ganabas. La prohibición alcanza también a consultoras y portales que intervienen en la selección. Si aun así sale el tema, basta una respuesta tranquila.',
          sourceIds: ['empleo', 'conv'],
        },
        {
          kind: 'example',
          title: 'Respuesta sin tensión',
          text: 'Prefiero hablar de este puesto. Por las funciones que hemos comentado, estoy buscando entre 32.000 y 35.000 brutos anuales. ¿Encaja con la banda que tenéis?',
          why: 'Devuelve la conversación a la banda del puesto sin acusar a nadie.',
        },
      ],
    },
    {
      id: 'no',
      title: 'Si la respuesta es no',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pregunta qué tendría que pasar para revisarlo y cuándo. Una revisión a los seis meses con dos objetivos claros vale más que un «ya veremos».',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Días de vacaciones o de libre disposición.',
            'Horario de entrada flexible.',
            'Formación pagada con el título que te falta.',
            'Fecha de incorporación que te permita descansar.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No dejes tu trabajo actual hasta tener firmado lo acordado. Un correo de la persona que decide, con cifra y fecha, es lo mínimo.',
        },
      ],
      action: {
        label: 'Preparar la negociación',
        href: '/signup',
        note: 'La ayuda para negociar el salario forma parte del plan Max. La conversación con la empresa la llevas tú.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Pueden retirar la oferta por negociar?',
      answer:
        'Puede ocurrir, aunque una petición educada y razonable rara vez lleva a eso. Para reducir el riesgo, haz una sola petición y confirma que quieres el puesto.',
    },
    {
      question: '¿Cuánto por encima pido?',
      answer:
        'Lo que aguante tu explicación. Si las ofertas comparables llegan a 34.000, pedir 34.000 se entiende. Pedir 45.000 no.',
    },
    {
      question: '¿Hablo en bruto o en neto?',
      answer:
        'En bruto anual. El neto depende de tus retenciones y la empresa no puede comprometerlo.',
    },
    {
      question: '¿Se puede negociar si me aplican un convenio?',
      answer: 'Sí. El convenio fija mínimos. Por encima, lo que pactéis se añade al contrato.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículo 31: gratificaciones extraordinarias',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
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
      id: 'ine',
      title: 'Encuesta Anual de Estructura Salarial 2024, datos definitivos',
      publisher: 'INE',
      url: 'https://www.ine.es/dyngs/Prensa/EAES2024.htm',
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
    'pretensiones-salariales-que-responder',
    'preguntas-entrevista-de-trabajo',
    'baja-voluntaria-con-preaviso',
  ],
  queries: [
    'negociar salario oferta trabajo',
    'negociar salario entrevista',
    'negociar salario bruto',
  ],
};
