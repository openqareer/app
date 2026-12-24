import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España y México. Fuentes comprobadas el 21/12/2026. */
export const ES_CARTA_PRESENTACION: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'carta-de-presentacion',
  title: 'Carta de presentación: ejemplos cortos y cuándo enviarla',
  description:
    'Carta de presentación para trabajo: cuándo merece la pena, estructura de cuatro párrafos, tres ejemplos cortos y qué cambia entre España y México.',
  h1: 'Carta de presentación: ejemplo corto y cuándo enviarla',
  crumb: 'Carta de presentación',
  eyebrow: 'Candidatura',
  lead: 'Muchas cartas de presentación repiten el currículum en prosa. La que sirve responde en doscientas palabras a la duda que tu currículum deja abierta.',
  short: {
    text: 'Envía carta si la oferta la pide, si cambias de sector o ciudad o si te diriges a una persona concreta. Cuatro párrafos: por qué escribes, un caso que demuestre que sabes hacer el trabajo, por qué esa empresa y cómo contactarte. Entre 150 y 250 palabras, en el cuerpo del correo o en PDF, según pidan.',
    table: {
      caption: '¿Carta sí o no?',
      head: ['Situación', 'Carta', 'Qué debe aportar'],
      rows: [
        ['La oferta la pide', 'Sí', 'Lo que pregunten'],
        ['Cambio de sector o de ciudad', 'Sí', 'La explicación del cambio'],
        ['Formulario con campo opcional', 'Dos frases', 'El dato más fuerte'],
        ['Inscripción de un clic sin campo', 'No', 'Dedica el tiempo al currículum'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Preparar una carta para tu oferta',
    href: '/signup',
    note: 'Parte del anuncio y de tu experiencia confirmada. La corriges antes de enviarla.',
    signedIn: true,
  },
  sections: [
    {
      id: 'estructura',
      title: 'Cuatro párrafos y nada más',
      symptom: 'Llevas una hora delante de «Muy señores míos».',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'El puesto y tu dato más relevante, en la misma frase.',
            'Un caso: qué pasaba, qué hiciste, qué cambió.',
            'Por qué esta empresa. Algo que solo se pueda decir de ella.',
            'Disponibilidad y forma de contacto.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Me dirijo a ustedes con el fin de presentar mi candidatura al puesto ofertado, ya que considero que reúno las cualidades necesarias.',
          strong:
            'Os escribo por la plaza de jefe de cocina en Gijón. Los dos últimos años he llevado una cocina de cinco personas y 90 cubiertos por servicio.',
        },
      ],
    },
    {
      id: 'ejemplos',
      title: 'Tres ejemplos para adaptar',
      blocks: [
        {
          kind: 'example',
          title: 'Mismo puesto, otra empresa',
          text: 'Hola, Lucía:\n\nOs escribo por la plaza de recepcionista de noche. Trabajo en un hotel de 60 habitaciones en Salou, con turno de noche desde 2023.\n\nEl verano pasado teníamos colas a las siete de la mañana por las salidas de grupos. Propuse preparar las facturas la noche anterior y la espera casi desapareció. Manejo Opera y hablo inglés y francés a diario.\n\nMe interesa vuestro hotel porque abre todo el año y busco estabilidad.\n\nPuedo hacer una entrevista cualquier día a partir de las 12.\n\nMarcos Vidal, 600 000 000',
          why: 'Un problema real y cómo lo arregló dicen más que tres adjetivos.',
        },
        {
          kind: 'example',
          title: 'Cambio de sector',
          text: 'Buenos días:\n\nMe presento a la vacante de atención a familias en la residencia de Alcalá. Vengo de la hostelería, y sé que no es el perfil habitual.\n\nHe pasado ocho años resolviendo quejas en persona, casi siempre con gente cansada o nerviosa. En 2025 saqué el certificado de atención sociosanitaria, con prácticas en un centro de día de Torrejón, donde me ocupaba de las llamadas con los familiares.\n\nBusco quedarme en el sector. Tengo disponibilidad inmediata y vehículo.\n\nSara Lozano',
          why: 'Nombra la duda y la resuelve con las prácticas.',
        },
        {
          kind: 'example',
          title: 'Texto para un campo opcional',
          text: 'Vivo en Sevilla y me mudo a Cádiz en febrero por motivos familiares. Llevo tres años de auxiliar de farmacia y conozco el programa que mencionáis, Farmatic.',
          why: 'Dos frases que evitan un descarte por la dirección.',
        },
      ],
    },
    {
      id: 'mexico',
      title: 'Si la envías en México',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España el tuteo es habitual en empresas jóvenes y se escribe «currículum» o «CV». En México, empieza tratando de usted, usa «Estimada licenciada Ortega» si conoces el título y habla de «vacante» y «sueldo mensual».',
        },
        {
          kind: 'example',
          title: 'Apertura para México',
          text: 'Estimado ingeniero Salgado:\n\nLe escribo por la vacante de supervisor de producción en Querétaro. Tengo cuatro años de experiencia en líneas de ensamble y actualmente coordino un turno de 25 personas.',
          why: 'El trato formal y el dato útil caben en la misma apertura.',
        },
      ],
    },
    {
      id: 'enviar',
      title: 'Antes de darle a enviar',
      blocks: [
        {
          kind: 'checklist',
          title: 'Última revisión',
          items: [
            'El nombre de la empresa es el correcto en todas partes.',
            'No repites frases enteras del currículum.',
            'No pides disculpas por lo que te falta.',
            'Cabe en una pantalla sin desplazarte.',
            'La has leído en voz alta.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Cómo usar una IA para el borrador sin que se note',
              href: '/es/blog/curriculum-con-ia',
            },
          ],
        },
      ],
      action: {
        label: 'Hacer carta y currículum para la misma oferta',
        href: '/signup',
        note: 'Los dos salen de tus datos confirmados. El plan gratuito incluye dos al mes.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Todavía se leen las cartas?',
      answer:
        'Depende de la empresa y del puesto. Se leen más cuando hay pocos candidatos o cuando el currículum deja una pregunta sin responder.',
    },
    {
      question: '¿La mando como adjunto o en el correo?',
      answer:
        'Si envías la candidatura por correo, ponla en el cuerpo del mensaje y adjunta solo el currículum. En un formulario, usa el formato que pidan.',
    },
    {
      question: '¿A quién la dirijo si no sé el nombre?',
      answer:
        '«Buenos días» es suficiente. Un minuto en LinkedIn suele bastar para encontrar a la persona de selección.',
    },
    {
      question: '¿Hablo del sueldo?',
      answer: 'Solo si la oferta lo pide. En ese caso, un rango en una frase al final.',
    },
  ],
  sources: [],
  related: ['curriculum-con-ia', 'curriculum-ats', 'buscar-trabajo-en-linkedin'],
  queries: [
    'carta de presentación para trabajo',
    'carta de presentación ejemplos cortos',
    'carta de presentacion para empleo',
    'carta de presentacion curriculum',
  ],
};
