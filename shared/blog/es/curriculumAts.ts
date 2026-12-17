import type { LocalizedGuide } from '../../guides/localized';

export const ES_CURRICULUM_ATS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  translationOf: 'resume-for-ats',
  slug: 'curriculum-ats',
  title: 'Currículum ATS: cómo hacerlo y comprobarlo tú mismo',
  description:
    'Cómo preparar un currículum que un sistema de selección pueda leer: prueba en texto plano, formato sencillo, palabras de la oferta y mitos.',
  h1: 'Currículum ATS: cómo hacerlo y comprobarlo antes de enviarlo',
  crumb: 'Currículum ATS',
  eyebrow: 'Currículum',
  lead: 'El sistema de selección guarda y ordena las candidaturas. Tu parte es que pueda leer tu currículum y que quien busca en él encuentre lo que necesita. Las dos cosas se pueden comprobar en casa.',
  short: {
    text: 'Copia todo el texto del archivo en un editor sencillo. Si el nombre, las fechas, los títulos y las viñetas salen en orden, lo más probable es que un sistema también lo lea. Luego compara tus palabras con las de la oferta y usa sus términos cuando sean ciertos en tu caso. Una columna, títulos habituales y texto real en lugar de imágenes.',
    table: {
      caption: 'Cinco comprobaciones antes de enviar',
      head: ['Comprobación', 'Bien', 'Si falla'],
      rows: [
        ['Copia en texto plano', 'Se mantiene el orden', 'Quita columnas y cuadros de texto'],
        ['Contacto', 'En el cuerpo de la página', 'Sácalo del encabezado'],
        ['Títulos', 'Experiencia, Formación, Competencias', 'Cambia los títulos creativos'],
        ['Palabras de la oferta', 'Las que dominas', 'Cita dónde usaste cada una'],
        ['Archivo', 'El formato que piden', 'Vuelve a exportar'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Preparar una versión del currículum para una oferta',
    href: '/signup',
    note: 'El servicio parte de los datos de tu currículum. No promete que un sistema o una persona te elijan.',
    signedIn: true,
  },
  sections: [
    {
      id: 'lectura',
      title: 'Comprueba si el texto se puede leer',
      symptom: 'El diseño queda bien y no sabes qué ve el sistema.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Abre el archivo exportado, selecciona todo y cópialo.',
            'Pégalo en un editor de texto sin formato.',
            'Revisa nombre, contacto, puestos y fechas, en orden.',
            'Busca palabras pegadas, símbolos raros y apartados que faltan.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Cada sistema funciona a su manera, así que la prueba no garantiza el resultado. Sí detecta los fallos habituales: texto convertido en imagen, columnas mezcladas y datos de contacto que desaparecen con el encabezado.',
        },
      ],
    },
    {
      id: 'formato',
      title: 'Un formato que reduce problemas',
      symptom: 'Tu plantilla tiene barra lateral, iconos y barras de nivel.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Una sola columna.',
            'Títulos de apartado habituales.',
            'Idiomas y competencias escritos con palabras, sin estrellas.',
            'Fechas con el mismo formato en todo el documento.',
          ],
        },
      ],
    },
    {
      id: 'palabras',
      title: 'Las palabras de la oferta, sin inventar',
      symptom: 'Cuentas el trabajo correcto con un vocabulario propio.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Marca las herramientas, competencias y certificaciones que la oferta repite. Si las tienes, usa esos mismos términos dentro de un logro. No añadas lo que no puedas explicar en la entrevista.',
        },
        {
          kind: 'compare',
          weak: 'Encargada de datos de clientes e informes.',
          strong:
            'Creé informes semanales en Power BI a partir de consultas SQL para el equipo comercial.',
        },
      ],
      action: {
        label: 'Comparar tu experiencia con una oferta',
        href: '/signup',
        note: 'El servicio calcula cuánto encaja la oferta con tu currículum y señala lo que falta.',
        signedIn: true,
      },
    },
    {
      id: 'mitos',
      title: 'Mitos que puedes ignorar',
      symptom: 'Has leído que un robot descarta casi todos los currículums.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Desconfía de los porcentajes exactos que publican quienes venden plantillas: rara vez citan un estudio. Cada empresa configura su sistema. El texto blanco escondido con palabras clave tampoco ayuda, porque al procesarlo puede volverse visible.',
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿PDF o Word?',
      answer:
        'Lo que pida la oferta. Si no dice nada, un PDF exportado desde un procesador de texto, con texto seleccionable, suele servir.',
    },
    {
      question: '¿Necesito un currículum distinto para cada oferta?',
      answer:
        'Ten una versión completa y ajusta el titular, el resumen y el orden de los logros en las ofertas que más te importan.',
    },
    {
      question: '¿Sirve la puntuación ATS de una web?',
      answer:
        'Es la estimación de esa web. La empresa no la ve y ninguna herramienta externa sabe cómo ha configurado su sistema.',
    },
  ],
  sources: [],
  related: ['pretensiones-salariales-que-responder', 'no-me-llaman-para-entrevistas'],
  queries: ['currículum ats', 'curriculum ats friendly', 'curriculum ats plantilla'],
};
