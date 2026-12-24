import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España y países de habla hispana; se comparan las normas de Reino Unido y Estados Unidos. Fuentes comprobadas el 21/12/2026. */
export const ES_CURRICULUM_INGLES: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'curriculum-en-ingles',
  title: 'Currículum en inglés: qué cambia además del idioma',
  description:
    'Cómo hacer un currículum en inglés para Reino Unido, Estados Unidos o una empresa internacional: qué quitar, cómo nombrar tus títulos y frases ya adaptadas.',
  h1: 'Currículum en inglés: adaptar, no traducir',
  crumb: 'Currículum en inglés',
  eyebrow: 'Currículum',
  lead: 'Un currículum en inglés traducido palabra por palabra se entiende, pero deja dudas: qué título es ese, qué hacía la empresa, cuánto inglés hablas de verdad.',
  short: {
    text: 'Averigua si te piden un CV británico o un résumé de Estados Unidos. Quita foto, edad, estado civil y DNI. Explica tus títulos con una línea en inglés y añade qué hacía cada empresa. Empieza cada logro con un verbo en pasado y pon tu nivel de inglés real, porque la entrevista lo va a comprobar.',
    table: {
      caption: 'CV y résumé no son lo mismo',
      head: ['Aspecto', 'Reino Unido', 'Estados Unidos'],
      rows: [
        ['Nombre', 'CV', 'Résumé'],
        ['Extensión', 'Hasta dos páginas', 'Una página si llevas pocos años'],
        ['Papel', 'A4', 'Letter'],
        ['Fecha', '14 March 2026', 'March 14, 2026'],
        ['Ortografía', 'organised, centre', 'organized, center'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver qué pide una oferta en inglés',
    href: '/signup',
    note: 'Compara tu currículum con el anuncio y te enseña los requisitos que no aparecen.',
    signedIn: true,
  },
  sections: [
    {
      id: 'quitar',
      title: 'Lo que se queda fuera',
      symptom: 'Tu currículum español empieza con foto, fecha de nacimiento y DNI.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El servicio público de orientación de Inglaterra pide no incluir edad, fecha de nacimiento, estado civil ni nacionalidad. Basta con nombre, teléfono, correo y, si lo tienes, un perfil profesional.',
          sourceIds: ['ncs'],
        },
        {
          kind: 'paragraph',
          text: 'En Estados Unidos la agencia de igualdad en el empleo dice que la empresa no debería pedir fotografía a los candidatos. Si la envías tú, pones al reclutador en un aprieto.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'paragraph',
          text: 'Tampoco hace falta escribir «References available on request». Si las quieren, las pedirán.',
        },
      ],
    },
    {
      id: 'titulos',
      title: 'Traducir títulos y empresas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El lector no conoce tu instituto ni el grado superior. Deja el nombre original y añade una explicación corta.',
        },
        {
          kind: 'table',
          caption: 'Títulos que se entienden fuera',
          head: ['En España', 'En tu CV en inglés'],
          rows: [
            ['Grado en ADE', 'BSc-level degree in Business Administration (4 years)'],
            [
              'Técnico superior en Administración de Sistemas',
              'Higher vocational diploma in Systems Administration (2 years)',
            ],
            ['ESO', 'Lower secondary education, solo si no tienes nada posterior'],
            ['Prácticas curriculares', 'Internship as part of degree'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'No escribas que tienes un título británico o estadounidense equivalente si nadie lo ha reconocido. «Four-year degree» describe lo que hiciste y no promete nada.',
        },
        {
          kind: 'paragraph',
          text: 'Con las empresas haz lo mismo. «Suministros Peñalver» no dice nada en Dublín. «Suministros Peñalver, plumbing wholesaler, 40 staff» sí.',
        },
      ],
    },
    {
      id: 'frases',
      title: 'De la tarea al resultado',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El inglés de currículum es directo. Sin «I», sin gerundios largos y con el verbo delante.',
        },
        {
          kind: 'compare',
          weak: 'Responsible of the management of the warehouse.',
          strong: 'Ran a 1,200 m² warehouse with a team of six.',
        },
        {
          kind: 'compare',
          weak: 'I have realised trainings for the clients.',
          strong: 'Trained 30 client users on the new booking tool.',
        },
        {
          kind: 'example',
          title: 'Una experiencia completa',
          text: 'Customer Service Agent, Hotel Miramar (120 rooms), Málaga\nApril 2022 to present\n- Handle bookings and complaints in English and French, about 40 cases a day.\n- Wrote the reply templates the night team now uses.\n- Cut the average reply time from two days to one.',
          why: 'Verbo, dato y contexto. Se entiende sin haber estado nunca en Málaga.',
        },
        {
          kind: 'paragraph',
          text: 'Cuidado con los falsos amigos: «actually» no es actualmente, «assist» no es asistir a una reunión y «career» no es la carrera universitaria.',
        },
      ],
    },
    {
      id: 'nivel',
      title: 'Tu nivel de inglés, sin adornos',
      symptom: 'Pones «medium level» y nadie sabe qué significa.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Usa el Marco Común Europeo: de A1 a C2. Si tienes un certificado, di cuál y de qué año. Si no lo tienes, separa hablar de escribir. La tabla de autoevaluación del Consejo de Europa describe qué sabes hacer en cada nivel.',
          sourceIds: ['mcer'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            '«English: C1 (Cambridge Advanced, 2024)».',
            '«English: B2 spoken, C1 reading. Daily calls with suppliers since 2023».',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Lo segundo convence más que el certificado solo, porque enseña uso.',
        },
      ],
    },
    {
      id: 'revisar',
      title: 'La última lectura',
      blocks: [
        {
          kind: 'checklist',
          title: 'Antes de enviarlo',
          items: [
            'Misma ortografía en todo el documento, británica o americana.',
            'Teléfono con prefijo internacional.',
            'Meses escritos con letras, para que 04/03 no se lea al revés.',
            'Permiso de trabajo indicado si el anuncio lo pide.',
            'Archivo con tu nombre, sin tildes ni espacios.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si puedes, pásaselo a alguien que trabaje en ese país. Pídele una sola cosa: que marque lo que no entienda.',
        },
      ],
      action: {
        label: 'Preparar una versión para la vacante',
        href: '/signup',
        note: 'Trabaja con la experiencia que tú confirmas. Repasa cada frase, porque en la entrevista te preguntarán por ella.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Sirve el modelo Europass en inglés?',
      answer:
        'Sí en trámites y convocatorias europeas. Para una empresa privada de Londres o Nueva York suele quedar largo y poco adaptado.',
    },
    {
      question: '¿Mando también carta en inglés?',
      answer: 'Si el anuncio la pide o tiene campo para ella, sí. Media página es suficiente.',
    },
    {
      question: '¿Puedo traducirlo con IA?',
      answer:
        'Sí, como borrador. Revisa títulos, fechas y cargos uno a uno, que es donde más se equivoca.',
    },
    {
      question: '¿Un solo CV para los dos países?',
      answer: 'No si buscas en serio. Cambian la ortografía, el papel y la extensión, y se nota.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a CV',
      publisher: 'National Careers Service, Reino Unido',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Prohibited Employment Policies/Practices',
      publisher: 'EEOC, Estados Unidos',
      url: 'https://www.eeoc.gov/prohibited-employment-policiespractices',
      date: '2026-12-21',
    },
    {
      id: 'mcer',
      title: 'Marco Común Europeo de Referencia: cuadro de autoevaluación',
      publisher: 'Consejo de Europa',
      url: 'https://www.coe.int/en/web/common-european-framework-reference-languages/table-2-cefr-3.3-common-reference-levels-self-assessment-grid',
      date: '2026-12-21',
    },
  ],
  related: ['trabajo-remoto-en-dolares', 'curriculum-con-foto', 'curriculum-ats'],
  queries: [
    'curriculum en ingles',
    'curriculum en ingles plantilla',
    'entrevista de trabajo en ingles',
    'carta de presentacion en ingles',
  ],
};
