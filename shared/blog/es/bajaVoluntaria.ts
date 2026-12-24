import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_BAJA_VOLUNTARIA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'baja-voluntaria-con-preaviso',
  title: 'Baja voluntaria en España: carta, preaviso y paro',
  description:
    'Cómo pedir la baja voluntaria en España: carta para copiar, cuántos días de preaviso, qué te deben pagar y por qué no da derecho a paro.',
  h1: 'Baja voluntaria: carta, preaviso y qué pasa con el paro',
  crumb: 'Baja voluntaria',
  eyebrow: 'Dejar el trabajo',
  lead: 'Irte es tu derecho y no tienes que explicar por qué. Lo que sí importa es la fecha, la firma y no perder dinero por el camino.',
  short: {
    text: 'En España, mira en tu convenio cuántos días de preaviso te tocan y entrega una carta breve con la fecha de tu último día. Quédate con una copia sellada o firmada. Te tienen que pagar los días trabajados, la parte de las pagas extra y las vacaciones que no hayas disfrutado. Una baja voluntaria no da derecho a paro, así que firma antes el siguiente contrato.',
    table: {
      caption: 'El calendario, paso a paso',
      head: ['Cuándo', 'Qué hacer'],
      rows: [
        ['Antes de avisar', 'Tener firmado el nuevo contrato o la oferta'],
        ['Día del aviso', 'Entregar la carta y pedir copia con fecha'],
        ['Durante el preaviso', 'Trabajar con normalidad y dejar el traspaso escrito'],
        ['Último día', 'Revisar el finiquito y recoger tus cosas'],
        ['Después', 'Guardar certificado, nóminas y contrato'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Buscar el siguiente puesto antes de irte',
    href: '/signup',
    note: 'Compara ofertas con tu experiencia mientras sigues trabajando. Solo se envía algo cuando lo envías tú.',
    signedIn: true,
  },
  sections: [
    {
      id: 'preaviso',
      title: 'Cuántos días hay que avisar',
      symptom: 'En internet todos dicen quince, y tu convenio quizá diga otra cosa.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El Estatuto de los Trabajadores no da un número. Dice que hay que respetar el preaviso que fije el convenio colectivo o, si no lo fija, la costumbre del lugar. Quince días es frecuente, pero en puestos técnicos o de dirección puede ser un mes o más.',
          sourceIds: ['et'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Busca el nombre del convenio en tu contrato o en una nómina.',
            'Ábrelo en la web del BOE o del boletín de tu provincia y busca «preaviso» o «cese voluntario».',
            'Comprueba si cuenta días naturales o laborables y tu grupo profesional.',
            'Mira si tu contrato pactó algo distinto.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si avisas con menos días, muchos convenios permiten descontar del finiquito el salario de los días que faltan.',
        },
      ],
    },
    {
      id: 'carta',
      title: 'La carta',
      blocks: [
        {
          kind: 'example',
          title: 'Carta de baja voluntaria',
          text: 'Logroño, 8 de enero de 2027\n\nA la atención de Recursos Humanos de Bodegas Arrieta:\n\nComunico mi decisión de causar baja voluntaria en la empresa, donde trabajo como técnica de laboratorio desde el 4 de mayo de 2022. Mi último día de trabajo será el 23 de enero de 2027, con lo que respeto el preaviso de quince días del convenio.\n\nSolicito que en esa fecha tengan preparada la liquidación.\n\nAtentamente,\nElena Pascual Ruiz',
          why: 'Fecha, puesto, último día y nada más. Los motivos no hacen falta.',
        },
        {
          kind: 'paragraph',
          text: 'Llévala por duplicado y pide que te firmen una copia con la fecha. Si se niegan, envía un burofax o un correo desde una cuenta a la que sigas teniendo acceso cuando te vayas.',
        },
      ],
    },
    {
      id: 'dinero',
      title: 'Lo que te llevas',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'El salario de los días trabajados del mes.',
            'La parte de las pagas extra que hayas generado, si no las cobras prorrateadas.',
            'Las vacaciones generadas y no disfrutadas.',
            'Horas extra, comisiones o variable pendientes, si los hay.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No hay indemnización por irte. Al firmar el finiquito puedes pedir que esté presente un representante de los trabajadores. Si no estás de acuerdo con la cantidad, escribe «no conforme» junto a la firma y la fecha.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'Para reclamar cantidades tienes un año, contado desde el día en que pudiste exigirlas.',
          sourceIds: ['et'],
        },
      ],
    },
    {
      id: 'paro',
      title: 'Por qué no hay paro y la trampa de los tres meses',
      symptom: 'Piensas empezar en otro sitio y, si no va bien, pedir la prestación.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España, quien deja el trabajo por voluntad propia no está en situación legal de desempleo. Hay excepciones contadas, como un traslado forzoso, ciertos cambios sustanciales de condiciones o un incumplimiento grave de la empresa.',
          sourceIds: ['lgss'],
        },
        {
          kind: 'paragraph',
          text: 'Hay un caso que pilla a mucha gente. Te vas, empiezas en otra empresa y allí te despiden en el periodo de prueba. Si no han pasado tres meses desde tu baja voluntaria, ese cese tampoco te da acceso a la prestación.',
          sourceIds: ['lgss'],
        },
        {
          kind: 'table',
          caption: 'Dos finales para la misma historia',
          head: ['Tras la baja voluntaria', 'Te cesan en prueba', 'Situación legal de desempleo'],
          rows: [
            ['Empiezas a la semana', 'A las seis semanas', 'No'],
            ['Empiezas a la semana', 'A los cuatro meses de la baja', 'Sí'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Además hace falta tener cotización suficiente. Lo que cotizaste antes de la baja no se borra: sigue contando para una prestación futura.',
        },
      ],
    },
    {
      id: 'firme',
      title: 'Que no te falte el contrato nuevo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un «estás dentro» por teléfono no protege. Pide la oferta con puesto, salario, fecha de inicio y periodo de prueba antes de entregar la carta.',
        },
        {
          kind: 'paragraph',
          text: 'Este texto explica las reglas generales de España. Si te vas por impagos, acoso o un cambio de condiciones, habla antes con un sindicato o un abogado laboralista, porque puede que no te convenga una baja voluntaria.',
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Puedo arrepentirme después de entregar la carta?',
      answer:
        'Mientras dura el preaviso puedes pedir que la empresa la deje sin efecto. Hazlo cuanto antes y por escrito. No des por hecho que la empresa aceptará si ya ha buscado sustituto.',
    },
    {
      question: '¿Puedo gastar las vacaciones durante el preaviso?',
      answer:
        'Sí, si la empresa está de acuerdo con las fechas. Si no, te las pagan en la liquidación.',
    },
    {
      question: '¿Tengo que decir a dónde me voy?',
      answer:
        'No. Si tienes un pacto de no competencia firmado, léelo antes de cambiar a una empresa del mismo sector.',
    },
    {
      question: '¿Pueden despedirme por avisar?',
      answer:
        'Pueden pedirte que no vayas durante el preaviso. Si te entregan una carta de despido, no es lo mismo que tu baja: busca asesoramiento enseguida, porque los plazos son cortos.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 49 y 59',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
    {
      id: 'lgss',
      title: 'Ley General de la Seguridad Social, artículo 267: situación legal de desempleo',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
      date: '2026-12-21',
    },
  ],
  related: [
    'negociar-salario-oferta',
    'cambiar-de-trabajo-a-los-50',
    'pretensiones-salariales-que-responder',
  ],
  queries: [
    'baja voluntaria trabajo',
    'carta baja voluntaria',
    'preaviso baja voluntaria',
    'baja voluntaria sin preaviso',
  ],
};
