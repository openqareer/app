import type { LocalizedGuide } from '../../guides/localized';

export const ES_NO_ME_LLAMAN: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  translationOf: 'no-replies-to-applications',
  slug: 'no-me-llaman-para-entrevistas',
  title: 'No me llaman para entrevistas: cómo saber por qué',
  description:
    'Envías candidaturas y nadie llama: cómo localizar la fase en la que se pierden, qué corregir primero y cuándo apuntar a otro puesto.',
  h1: 'No me llaman para entrevistas: encuentra dónde se pierde',
  crumb: 'No me llaman',
  eyebrow: 'Búsqueda de empleo',
  lead: 'El silencio desanima, pero tiene causas, y cada una está en una fase distinta. Mientras no sepas cuál falla, cada cambio es a ciegas.',
  short: {
    text: 'Las candidaturas suelen quedarse sin respuesta porque el currículum no supera el primer filtro, el puesto no encaja con tu experiencia, el mensaje es flojo, llegas tarde o la empresa no contesta a todos. Revisa primero el currículum y la elección de ofertas, que son lo más fácil de comprobar. Si nada cambia, cuestiona el puesto al que apuntas.',
    table: {
      caption: 'Dónde se pierde una candidatura',
      head: ['Fase', 'Señal', 'Qué cambiar'],
      rows: [
        [
          'Filtro del currículum',
          'Rechazo rápido o nada',
          'Título del puesto y competencias clave',
        ],
        [
          'Elección de oferta',
          'Silencio fuera de tu experiencia',
          'Ofertas donde cumples lo principal',
        ],
        ['Mensaje', 'Encajas y casi no responden', 'Nota breve con un dato relevante'],
        ['Momento', 'La vacante ya está cerrada', 'Inscribirte en los primeros días'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Ver para qué puestos te avala tu experiencia',
    href: '/signup',
    note: 'El servicio lee tu currículum y compara con ofertas. No promete entrevistas.',
    signedIn: true,
  },
  sections: [
    {
      id: 'registro',
      title: 'Primero, localiza la fase',
      symptom: 'Has enviado muchas candidaturas y no sabes qué falla.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Apunta en cada candidatura',
          items: [
            'fecha de envío y de publicación;',
            'puesto, empresa y enlace;',
            'versión del currículum;',
            'respuesta, rechazo o silencio.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Con unas diez anotaciones puedes empezar a ver si el silencio se concentra en un tipo de oferta o se repite en todas.',
        },
      ],
    },
    {
      id: 'filtro',
      title: 'El currículum no supera el primer filtro',
      symptom: 'Llegan rechazos en pocas horas o no llega nada.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'El titular usa otro nombre de puesto que la oferta.',
            'Las competencias aparecen con otras palabras.',
            'Tablas o imágenes esconden el texto.',
            'Describes funciones y ningún resultado.',
          ],
        },
      ],
      action: {
        label: 'Convertir tu currículum en una base de hechos sobre tu experiencia',
        href: '/signup',
        note: 'El servicio prepara versiones solo con hechos confirmados, sin experiencia inventada.',
        signedIn: true,
      },
    },
    {
      id: 'encaje',
      title: 'Te inscribes en ofertas que no son para ti',
      symptom: 'Te rechazan en puestos que piden lo que no tienes.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Divide las ofertas en tres grupos: cumples lo principal, te falta algo secundario o te falta lo esencial. Dedica el esfuerzo a las dos primeras y explica en el mensaje cómo compensas lo que falta.',
        },
      ],
      action: {
        label: 'Ver ofertas con porcentaje de encaje',
        href: '/signup',
        note: 'El servicio reúne ofertas, une duplicados y señala los requisitos que te faltan.',
        signedIn: true,
      },
    },
    {
      id: 'seguimiento',
      title: 'Mensaje, momento y seguimiento',
      symptom: 'El perfil encaja y aun así apenas responden.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Envía una nota corta si tienes algo que explicar: cambio de sector, pausa laboral o mudanza.',
            'Espera una o dos semanas y pregunta si el proceso sigue abierto.',
            'No reenvíes la misma candidatura.',
            'Anota el silencio y sigue con otras.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Por qué no me llaman si mi currículum está bien?',
      answer:
        'Puede estar bien y no encajar con esa oferta: el puesto, los términos o el requisito principal. Compáralos línea por línea.',
    },
    {
      question: '¿Cuándo hago seguimiento?',
      answer:
        'Si la oferta indica un plazo, respétalo. Si no, una o dos semanas es razonable para un mensaje breve.',
    },
    {
      question: '¿Cuándo conviene cambiar de puesto objetivo?',
      answer:
        'Cuando casi todas las ofertas piden algo que no tienes o el rechazo se repite en la misma fase.',
    },
  ],
  sources: [],
  related: ['curriculum-ats', 'pretensiones-salariales-que-responder'],
  queries: ['no me llaman para entrevistas', 'enviar curriculum sin respuesta'],
};
