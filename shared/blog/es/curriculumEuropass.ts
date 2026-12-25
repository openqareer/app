import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España y resto de la UE. Fuentes comprobadas el 21/12/2026. */
export const ES_CURRICULUM_EUROPASS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'curriculum-europass',
  title: 'Currículum Europass: cuándo te conviene y cuándo no',
  description:
    'Qué es el currículum Europass, en qué trámites lo piden, por qué suele quedar largo para una empresa y cómo rellenarlo para que ocupe dos páginas.',
  h1: 'Currículum Europass: cuándo usarlo y cuándo no',
  crumb: 'Europass',
  eyebrow: 'Currículum',
  lead: 'El currículum Europass es gratuito, oficial y conocido en toda Europa. También es el motivo de muchos currículums de cinco páginas.',
  short: {
    text: 'Úsalo cuando la convocatoria lo pida: becas, prácticas europeas, instituciones, algunas bolsas públicas. Para una empresa privada suele ir mejor un documento propio, más corto y centrado en la oferta. Si lo usas, elige qué secciones mostrar y no rellenes todas. Si trabajas en ciencia, mira antes si te piden el CVN.',
    table: {
      caption: 'Qué formato para qué caso',
      head: ['Te presentas a', 'Formato'],
      rows: [
        ['Erasmus+, EURES, organismos europeos', 'Europass'],
        ['Convocatoria que lo exige', 'Europass'],
        ['Empresa privada en España', 'Currículum propio'],
        ['Proyecto o plaza de investigación', 'CVN, si lo piden'],
        ['Reino Unido o Estados Unidos', 'CV o résumé en inglés'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Preparar la versión para una empresa',
    href: '/signup',
    note: 'Sale de tu experiencia confirmada y de lo que pide la oferta, en vez de una plantilla con todo.',
    signedIn: true,
  },
  sections: [
    {
      id: 'que',
      title: 'Qué es exactamente',
      symptom: 'Te piden «currículum europeo» y no sabes si es una plantilla o una web.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es una herramienta de la Comisión Europea. Creas un perfil en su web con estudios, trabajo y competencias, y de ahí generas los currículums que quieras. Eliges qué información incluir y qué modelo usar, y puedes descargarlo o compartirlo en 31 idiomas.',
          sourceIds: ['europass'],
        },
        {
          kind: 'paragraph',
          text: 'El antiguo formulario de Word de dos columnas con el logotipo en la esquina ya no es el que ofrece la web. Si alguien te lo envía como «el oficial», entra en europass.europa.eu y genera uno nuevo.',
        },
      ],
    },
    {
      id: 'favor',
      title: 'Cuándo juega a tu favor',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'La persona que lee compara currículums de diez países y agradece que todos tengan el mismo orden.',
            'Tienes estudios de varios países y el formato te ayuda a poner el nivel de cada uno.',
            'Necesitas el mismo currículum en dos idiomas.',
            'Las bases lo exigen: en ese caso no hay debate.',
          ],
        },
      ],
    },
    {
      id: 'contra',
      title: 'Cuándo juega en contra',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En una empresa, quien lee busca en segundos si encajas. Europass invita a contarlo todo por igual: el curso de ocho horas ocupa lo mismo que tu último trabajo.',
        },
        {
          kind: 'table',
          caption: 'El mismo candidato en dos documentos',
          head: ['Parte', 'Europass relleno entero', 'Currículum para la oferta'],
          rows: [
            ['Extensión', '4 páginas', '1 o 2'],
            ['Primera información', 'Datos personales', 'Puesto y tres logros'],
            ['Cursos', 'Los once', 'Los dos que pide el anuncio'],
            ['Idiomas', 'Tabla con cinco niveles por idioma', '«Francés B2, uso diario»'],
          ],
        },
      ],
    },
    {
      id: 'dos',
      title: 'Dejarlo en dos páginas',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Rellena el perfil completo una vez. Es tu archivo, no lo que envías.',
            'Al crear el currículum, desmarca lo que tenga más de diez años y no venga a cuento.',
            'Limita cada trabajo a tres líneas con resultado.',
            'Quita la foto si no te la piden: el campo es opcional.',
            'Usa el apartado de presentación para el puesto concreto.',
            'Descárgalo y ábrelo en el móvil. Si te aburre a ti, sigue recortando.',
          ],
        },
        {
          kind: 'example',
          title: 'Presentación para unas prácticas en Lisboa',
          text: 'Estudiante de último curso de Turismo en Granada, con portugués B1. El verano pasado atendí la recepción de un albergue de 80 plazas y preparé la guía de barrio que se entrega a los huéspedes. Busco prácticas de seis meses desde septiembre.',
          why: 'Dice quién es, qué ha hecho y qué quiere. Cabe en el apartado «Así soy yo».',
        },
        {
          kind: 'compare',
          weak: 'Persona dinámica con gran capacidad de trabajo en equipo.',
          strong: 'Atendí la recepción de un albergue de 80 plazas.',
        },
      ],
    },
    {
      id: 'cvn',
      title: 'Si te piden CVN',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El Currículum Vítae Normalizado es otra cosa. Lo gestiona la FECYT y sirve para que universidades y agencias españolas lean los méritos de investigación en un mismo formato. Se genera desde la web de tu universidad o desde su editor, y el PDF lleva los datos dentro.',
          sourceIds: ['cvn'],
        },
        {
          kind: 'paragraph',
          text: 'No lo mandes a una empresa. Treinta páginas de congresos no ayudan a quien contrata a un técnico.',
        },
      ],
    },
    {
      id: 'copia',
      title: 'Llevar tus datos de uno a otro',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Lo que escribas en Europass te sirve como base. Copia fechas, cargos y títulos tal cual, porque ya los has comprobado, y reescribe las descripciones según el anuncio.',
        },
        {
          kind: 'paragraph',
          text: 'Comprueba que las fechas coinciden en Europass, LinkedIn y tu currículum. Una diferencia de un año en el mismo empleo provoca preguntas incómodas.',
        },
      ],
      action: {
        label: 'Pasar de tu Europass a una oferta concreta',
        href: '/signup',
        note: 'Subes el documento, confirmas los datos y trabajas sobre la vacante que te interesa.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Es obligatorio en la administración española?',
      answer:
        'Solo si lo dicen las bases. Muchas convocatorias tienen su propio modelo de méritos.',
    },
    {
      question: '¿Cuesta dinero?',
      answer: 'No. Si una web te cobra por «hacer tu Europass», no es la oficial.',
    },
    {
      question: '¿Lo leen bien los programas de selección?',
      answer:
        'En general el texto se extrae. Prueba a copiarlo en un documento vacío y mira si el orden se mantiene.',
    },
    {
      question: '¿Puedo borrar mi perfil?',
      answer: 'Sí, desde tu cuenta. Descarga antes una copia si vas a necesitarla.',
    },
  ],
  sources: [
    {
      id: 'europass',
      title: 'Crear tu CV Europass',
      publisher: 'Comisión Europea',
      url: 'https://europass.europa.eu/es/create-europass-cv',
      date: '2026-12-21',
    },
    {
      id: 'cvn',
      title: 'Currículum Vítae Normalizado',
      publisher: 'FECYT',
      url: 'https://cvn.fecyt.es/',
      date: '2026-12-21',
    },
  ],
  related: ['curriculum-en-ingles', 'curriculum-con-foto', 'trabajar-en-suiza-o-alemania'],
  queries: [
    'curriculum vitae europass',
    'curriculum vitae europeo',
    'curriculum vitae normalizado',
    'curriculum europass',
  ],
};
