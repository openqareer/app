import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España; una sección aparte sobre México. Fuentes comprobadas el 21/12/2026. */
export const ES_PERIODO_PRUEBA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'periodo-de-prueba',
  title: 'Periodo de prueba en 2026: duración, derechos y despido',
  description:
    'Cuánto puede durar el periodo de prueba en España tras el cambio de noviembre de 2026, qué cobras si te cesan, cuándo es nulo y qué dice la ley en México.',
  h1: 'Periodo de prueba: cuánto dura y qué pasa si no lo superas',
  crumb: 'Periodo de prueba',
  eyebrow: 'Contrato',
  lead: 'Durante la prueba los dos podéis marcharos sin dar motivos. Eso no significa que valga todo: hay topes, y cambiaron en noviembre de 2026.',
  short: {
    text: 'En España el tope es de seis meses para técnicos titulados y de dos para el resto, o tres en empresas de menos de 25 personas. En contratos temporales de seis meses o más, el máximo es un mes. Solo existe si está por escrito. Cobras y cotizas igual que los demás, y si te cesan te deben los días trabajados y las vacaciones, sin indemnización.',
    table: {
      caption: 'Topes en España desde el 19 de noviembre de 2026',
      head: ['Contrato', 'Máximo'],
      rows: [
        ['Indefinido, técnico titulado', '6 meses'],
        ['Indefinido, resto de puestos', '2 meses'],
        ['Indefinido, no titulado, empresa de menos de 25', '3 meses'],
        ['Temporal de 6 meses o más', '1 mes'],
        ['Temporal de 3 meses', '15 días, en proporción'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Mantener la búsqueda abierta durante la prueba',
    href: '/signup',
    note: 'Las vacantes nuevas de tu perfil siguen llegando. Si todo va bien, las ignoras.',
    signedIn: true,
  },
  sections: [
    {
      id: 'donde',
      title: 'Dónde mirar el tuyo',
      symptom: 'Llevas una semana y nadie te ha hablado de la prueba.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España tiene que estar en el contrato, por escrito. Si no aparece, no hay periodo de prueba, aunque te lo dijeran de palabra. El convenio puede fijar un plazo más corto. Uno más largo que el tope legal solo vale si el propio convenio lo justifica.',
          sourceIds: ['et'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Busca «periodo de prueba» en el contrato y anota la duración.',
            'Mira tu grupo profesional: decide qué tope te toca.',
            'Compáralo con el convenio.',
            'Calcula el último día y apúntalo.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Los topes nuevos vienen del Real Decreto-ley 39/2026, que la Diputación Permanente del Congreso convalidó el 26 de noviembre de 2026. Si firmaste antes del 19 de noviembre, pregunta en tu sindicato qué versión se te aplica.',
          sourceIds: ['rdl', 'conv'],
        },
      ],
    },
    {
      id: 'nulo',
      title: 'Cuándo la prueba no vale',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España es nula si ya hiciste las mismas funciones en esa empresa, con cualquier tipo de contrato. Ocurre a menudo: seis meses de temporal, después indefinido, y en el papel nuevo aparece otra prueba.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'También es nulo el cese de una trabajadora embarazada durante la prueba, desde el inicio del embarazo, salvo que la empresa demuestre motivos que no tengan relación. Y un cese que esconde una discriminación se puede impugnar como cualquier otro.',
          sourceIds: ['et'],
        },
      ],
    },
    {
      id: 'derechos',
      title: 'Lo que tienes en España desde el primer día',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'El salario del convenio o el pactado, entero.',
            'Alta en la Seguridad Social antes de empezar.',
            'Vacaciones, que se generan desde el primer día.',
            'Las mismas herramientas y formación en riesgos que la plantilla.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si coges una baja médica, el tiempo de prueba solo se para si lo acordáis los dos. Si no hay acuerdo, sigue corriendo. Cuando termina la prueba sin que nadie diga nada, ese tiempo cuenta como antigüedad.',
          sourceIds: ['et'],
        },
      ],
    },
    {
      id: 'cese',
      title: 'Si te dicen que no sigues',
      symptom: 'Te citan un viernes a las cinco.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España no hace falta que expliquen el motivo ni que avisen con días, salvo que el convenio o el contrato digan otra cosa. Tú tampoco tienes que avisar si te vas, pero hazlo si puedes.',
        },
        {
          kind: 'checklist',
          title: 'Antes de salir por la puerta',
          items: [
            'Pide la comunicación por escrito, con fecha.',
            'Comprueba que la fecha está dentro del plazo de prueba.',
            'Revisa la liquidación: salario, pagas y vacaciones.',
            'Firma con «no conforme» si algo no cuadra.',
            'Solicita el certificado de empresa para el SEPE.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si crees que la prueba era nula o que el motivo es discriminatorio, tienes 20 días hábiles para reclamar. Es poco tiempo, así que pide cita con un sindicato o un abogado esa misma semana.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'El cese por decisión de la empresa da acceso al paro si has cotizado lo suficiente. La excepción: si dejaste tu trabajo anterior por voluntad propia hace menos de tres meses, no.',
          sourceIds: ['lgss'],
        },
      ],
    },
    {
      id: 'aprovechar',
      title: 'Usar la prueba a tu favor',
      blocks: [
        {
          kind: 'example',
          title: 'Conversación a mitad de la prueba',
          text: 'Llevo un mes y quería saber cómo lo ves. He cerrado las dos rutas de reparto que me pasaste y la tercera se me está resistiendo por los horarios de carga. ¿Qué esperas que esté resuelto antes del 15 de marzo?',
          why: 'Pregunta a tiempo de corregir, no el último día.',
        },
        {
          kind: 'paragraph',
          text: 'Evalúa tú también. Si el horario, las tareas o el sueldo no son los que hablasteis, es el momento de decirlo y, si no cambia, de irte.',
        },
      ],
    },
    {
      id: 'mexico',
      title: 'Periodo de prueba en México',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En México la Ley Federal del Trabajo usa otros plazos. Solo cabe en contratos por tiempo indeterminado o de más de 180 días. El máximo general es de 30 días y llega a 180 para puestos de dirección, gerencia o labores técnicas o profesionales especializadas.',
          sourceIds: ['lft'],
        },
        {
          kind: 'paragraph',
          text: 'En México también tiene que constar por escrito, y con seguridad social. Si no, se entiende que la relación es por tiempo indeterminado. No se puede prorrogar ni repetir con el mismo patrón, aunque cambies de puesto. Para dudas, la PROFEDET da asesoría gratuita.',
          sourceIds: ['lft'],
        },
      ],
      action: {
        label: 'Preparar el currículum con lo aprendido',
        href: '/signup',
        note: 'Un puesto corto también se puede contar. Tú confirmas los datos y decides si lo incluyes.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Pongo en el currículum un trabajo que no pasó de la prueba?',
      answer:
        'Si duró pocas semanas, puedes omitirlo. Si te lo preguntan en una entrevista, di la verdad en una frase.',
    },
    {
      question: '¿Me pueden ampliar la prueba?',
      answer:
        'No por encima de lo pactado ni del tope. Un papel nuevo que la alargue es motivo para consultar.',
    },
    {
      question: '¿Cobro menos durante la prueba?',
      answer:
        'No por estar en prueba. Tienes los mismos derechos salariales que la plantilla en tu puesto.',
    },
    {
      question: '¿Puedo irme yo sin preaviso?',
      answer:
        'En España, en principio sí, salvo que tu contrato o convenio pidan otra cosa. Avisar por escrito evita discusiones con la liquidación.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 14 y 59',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
    {
      id: 'rdl',
      title: 'Real Decreto-ley 39/2026, de 17 de noviembre',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-24121',
      date: '2026-12-21',
    },
    {
      id: 'lgss',
      title: 'Ley General de la Seguridad Social, artículo 267',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
      date: '2026-12-21',
    },
    {
      id: 'lft',
      title: 'Ley Federal del Trabajo, artículos 39-A a 39-E',
      publisher: 'Cámara de Diputados, México',
      url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf',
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
  related: ['baja-voluntaria-con-preaviso', 'preguntas-al-entrevistador', 'sepe-ofertas-de-empleo'],
  queries: [
    'periodo de prueba contrato indefinido',
    'periodo de prueba estatuto de los trabajadores',
    'preaviso en periodo de prueba',
    'periodo de prueba contrato',
  ],
};
