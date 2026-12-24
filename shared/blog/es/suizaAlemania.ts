import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España; destinos Suiza y Alemania. Reglas para nacionales de la UE. Fuentes comprobadas el 21/12/2026. */
export const ES_SUIZA_ALEMANIA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'trabajar-en-suiza-o-alemania',
  title: 'Trabajar en Suiza o Alemania desde España: por dónde empezar',
  description:
    'Cómo buscar trabajo en Suiza o Alemania desde España: permisos para ciudadanos de la UE, idioma, títulos, portales oficiales y qué calcular antes de irte.',
  h1: 'Trabajar en Suiza o Alemania desde España',
  crumb: 'Suiza o Alemania',
  eyebrow: 'Trabajar fuera',
  lead: 'Antes de irte a trabajar a Suiza o Alemania, haz las cuentas en casa. El sueldo suizo impresiona hasta que ves el alquiler, y Alemania parece accesible hasta que la oferta pide B2.',
  short: {
    text: 'Con nacionalidad de la UE puedes trabajar en Alemania sin permiso. En Suiza necesitas inscribirte y un permiso de residencia si trabajas más de tres meses. Empieza por el idioma y por saber si tu profesión está regulada. Busca en EURES, en Job-Room para Suiza y en la agencia de empleo alemana. No te mudes sin contrato o sin dinero para varios meses.',
    table: {
      caption: 'Suiza y Alemania, lado a lado',
      head: ['Tema', 'Suiza', 'Alemania'],
      rows: [
        ['Permiso con pasaporte UE', 'Sí, a partir de tres meses', 'No'],
        ['Buscar trabajo allí', 'Tres meses sin permiso, hasta seis en total', 'Sin permiso'],
        ['Registro de domicilio', 'En el municipio, antes de empezar', 'En el Einwohnermeldeamt'],
        ['Moneda', 'Franco suizo', 'Euro'],
        ['Idioma según zona', 'Alemán, francés o italiano', 'Alemán'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver qué puestos encajan con tu experiencia',
    href: '/signup',
    note: 'Empieza por saber qué se te da bien y qué piden las ofertas. El idioma se compara igual que otro requisito.',
    signedIn: true,
  },
  sections: [
    {
      id: 'suiza',
      title: 'Suiza, paso a paso',
      symptom: 'Te ofrecen un contrato de temporada en un hotel de Zermatt.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El portal oficial suizo lo resume así. Hasta tres meses de trabajo no necesitas permiso, pero la empresa tiene que notificarlo como mínimo un día antes de que empieces. Para más tiempo, solicitas el permiso en el municipio donde vives antes de empezar, con documento de identidad y contrato.',
          sourceIds: ['chch'],
        },
        {
          kind: 'paragraph',
          text: 'Si vas a buscar, los tres primeros meses no necesitas permiso. Después puedes pedir uno corto si demuestras que tienes dinero para mantenerte, hasta seis meses en total.',
          sourceIds: ['chch'],
        },
        {
          kind: 'paragraph',
          text: 'Reserva dinero para el seguro médico. Es obligatorio, lo contratas tú y no sale de tu nómina como en España.',
        },
      ],
    },
    {
      id: 'alemania',
      title: 'Alemania, paso a paso',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Al poco de mudarte tienes que inscribir tu domicilio en la oficina de registro del municipio. EURES explica que la cita suele poder pedirse en línea, incluso antes de viajar. Sin ese registro se complican el banco, el número fiscal y el contrato de móvil.',
          sourceIds: ['eures'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Contrato o plan de búsqueda con fechas.',
            'Alojamiento donde te permitan registrarte. No todos los pisos temporales lo hacen.',
            'Cita en el registro municipal.',
            'Seguro de enfermedad, que gestionas con la empresa.',
            'Cuenta bancaria y número de identificación fiscal.',
          ],
        },
      ],
    },
    {
      id: 'titulo',
      title: '¿Te sirve el título?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En Alemania necesitas el reconocimiento oficial si tu profesión es regulada: enfermería, medicina, magisterio y otras. En las demás no es obligatorio, aunque puede ayudar. El portal oficial tiene un buscador que te dice qué oficina te corresponde.',
          sourceIds: ['recon'],
        },
        {
          kind: 'table',
          caption: 'Tres casos',
          head: ['Profesión', 'Qué hacer antes de enviar nada'],
          rows: [
            ['Enfermera', 'Reconocimiento y nivel de alemán que pida el estado federado'],
            ['Programador', 'Currículum en inglés o alemán, sin reconocimiento'],
            ['Electricista', 'Buscar el oficio equivalente y preguntar en la cámara de oficios'],
          ],
        },
      ],
    },
    {
      id: 'idioma',
      title: 'El idioma, sin engañarse',
      symptom: '«Alemán no imprescindible» en una oferta de cocina.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Significa que el equipo se entiende sin alemán, no que vayas a poder hablar con el casero. En la Suiza de habla alemana, además, en la calle se habla dialecto, y los correos llegan en alemán estándar.',
        },
        {
          kind: 'paragraph',
          text: 'Pregunta en la entrevista en qué idioma son los turnos, las normas de seguridad y las reuniones. Con eso sabrás qué nivel necesitas de verdad.',
        },
        {
          kind: 'example',
          title: 'Pregunta a la empresa',
          text: 'Hallo Herr Brunner, ich spreche Deutsch auf A2-Niveau und lerne weiter. In welcher Sprache arbeitet das Team im Alltag?\n\nTraducción: Hola, señor Brunner. Hablo alemán de nivel A2 y sigo aprendiendo. ¿En qué idioma trabaja el equipo a diario?',
          why: 'Dices tu nivel real en alemán correcto y preguntas lo importante.',
        },
      ],
    },
    {
      id: 'donde',
      title: 'Dónde buscar',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'EURES, el portal europeo, con consejeros en España que atienden gratis. Suiza también participa.',
            'Job-Room, en arbeit.swiss, el portal público suizo.',
            'La Bundesagentur für Arbeit y Make it in Germany.',
            'Las webs de hoteles, hospitales y constructoras de la región que te interesa.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Job-Room rondaba las 52.000 vacantes en diciembre de 2026 y se puede consultar en inglés.',
          sourceIds: ['job'],
        },
        {
          kind: 'paragraph',
          text: 'Ni EURES ni una agencia seria te cobra por presentarte a una oferta. Desconfía de quien pide un anticipo por el contrato, el alojamiento o «los papeles».',
        },
      ],
    },
    {
      id: 'cuentas',
      title: 'Las cuentas antes de irte',
      blocks: [
        {
          kind: 'checklist',
          title: 'Lo que tienes que saber en euros',
          items: [
            'Sueldo neto, no bruto, con impuestos y seguro.',
            'Alquiler real de tres anuncios de la zona.',
            'Fianza, que puede ser de varios meses.',
            'Viaje, mudanza y dos meses sin cobrar.',
            'Qué pasa con tu prestación si cobras el paro: pregunta en el SEPE antes de salir.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si el contrato incluye alojamiento, pide el precio por escrito y qué ocurre con la habitación si te vas o te despiden.',
        },
      ],
      action: {
        label: 'Preparar tu currículum para fuera',
        href: '/signup',
        note: 'Parte de tu experiencia confirmada y de la oferta. Repasa la versión con alguien que hable el idioma.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Y si no tengo nacionalidad de la UE?',
      answer:
        'Las reglas son otras. Tener residencia en España no te da por sí solo derecho a trabajar en Alemania o Suiza. Consulta la embajada.',
    },
    {
      question: '¿Pongo foto en el currículum?',
      answer: 'Es habitual en los dos países, no obligatoria. Mira lo que pide la oferta.',
    },
    {
      question: '¿Puedo ser trabajador fronterizo?',
      answer:
        'Existe esa figura en Suiza, pero viviendo en España no es práctica. Se usa desde Francia, Alemania, Italia y Austria.',
    },
    {
      question: '¿Cuentan mis años cotizados en España?',
      answer:
        'La UE y Suiza coordinan la Seguridad Social, así que no se pierden. Pregunta en el INSS cómo afecta a tu caso.',
    },
  ],
  sources: [
    {
      id: 'chch',
      title: 'Working in Switzerland as a foreign national',
      publisher: 'ch.ch, Confederación Suiza',
      url: 'https://www.ch.ch/en/foreign-nationals-in-switzerland/working-in-switzerland/',
      date: '2026-12-21',
    },
    {
      id: 'eures',
      title: 'Living and working conditions: Germany',
      publisher: 'EURES, Unión Europea',
      url: 'https://eures.europa.eu/living-and-working/living-and-working-conditions-europe/living-and-working-conditions-germany_en',
      date: '2026-12-21',
    },
    {
      id: 'recon',
      title: 'What is professional recognition?',
      publisher: 'Anerkennung in Deutschland',
      url: 'https://www.anerkennung-in-deutschland.de/html/en/what-is-recognition.php',
      date: '2026-12-21',
    },
    {
      id: 'job',
      title: 'Servicio público de empleo suizo y Job-Room',
      publisher: 'arbeit.swiss',
      url: 'https://www.arbeit.swiss/en',
      date: '2026-12-21',
    },
  ],
  related: ['curriculum-europass', 'curriculum-en-ingles', 'ofertas-de-empleo-falsas'],
  queries: [
    'trabajar en suiza',
    'buscar trabajo en suiza',
    'trabajar en alemania siendo español',
    'trabajar en el extranjero',
  ],
};
