import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_SIN_EXPERIENCIA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'curriculum-sin-experiencia',
  title: 'Currículum sin experiencia laboral: qué poner y un ejemplo',
  description:
    'Cómo hacer un currículum sin experiencia laboral en España: qué cuenta como experiencia, un ejemplo completo y cuándo encaja un contrato formativo.',
  h1: 'Currículum sin experiencia laboral: qué poner en su lugar',
  crumb: 'Sin experiencia',
  eyebrow: 'Currículum',
  lead: 'Todo el mundo empieza con esa hoja en blanco. No hay que inventar nada: hay que contar bien lo que ya has hecho, aunque nadie te pagara.',
  short: {
    text: 'Una página. Arriba, el puesto que buscas y cuándo puedes empezar. Después, estudios con uno o dos trabajos concretos, prácticas, y cualquier cosa en la que alguien dependiera de ti: un equipo, un negocio familiar, un voluntariado. Cierra con idiomas, carnés y disponibilidad. Quita las aficiones que no digan nada del puesto.',
    table: {
      caption: 'Qué puede ocupar el lugar de la experiencia',
      head: ['Has hecho', 'Lo que demuestra'],
      rows: [
        ['Prácticas de FP o de carrera', 'Conoces un centro de trabajo'],
        ['Ayudar en el negocio familiar', 'Trato con clientes, caja, horarios'],
        ['Entrenar a un equipo infantil', 'Responsabilidad y puntualidad'],
        ['Un proyecto de clase terminado', 'Manejas la herramienta'],
        ['Cuidar a un familiar', 'Organización, si el puesto es de cuidados'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Encontrar vacantes para empezar',
    href: '/signup',
    note: 'Compara lo que sabes con las ofertas abiertas y mira cuáles admiten a alguien sin experiencia.',
    signedIn: true,
  },
  sections: [
    {
      id: 'orden',
      title: 'El orden de la página',
      symptom: 'Pones «Experiencia» y debajo no hay nada.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No dejes el apartado vacío. Cámbiale el nombre: «Prácticas y proyectos» o «Prácticas y otras actividades».',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Nombre, teléfono, correo serio y municipio.',
            'Una frase: qué puesto buscas y desde cuándo.',
            'Prácticas y proyectos, con tres líneas cada uno.',
            'Estudios, el último primero.',
            'Idiomas, programas y carnés.',
            'Disponibilidad: turnos, fines de semana, vehículo.',
          ],
        },
      ],
    },
    {
      id: 'ejemplo',
      title: 'Un ejemplo completo',
      blocks: [
        {
          kind: 'example',
          title: 'Lucas, 19 años, busca su primer empleo en una cocina',
          text: 'Lucas Marín Ferrer\nCastellón. 600 000 000. lucas.marin@example.com\n\nAyudante de cocina. Disponible desde el 1 de marzo, también noches y fines de semana.\n\nPRÁCTICAS Y OTRAS ACTIVIDADES\nPrácticas de cocina, Restaurante La Marjal, abril a junio de 2026\n- Partida de fríos para 70 cubiertos los sábados.\n- Etiquetado y control de fechas en cámara.\nComida de fiestas del barrio, 2024 y 2025\n- Paella para 200 personas con un equipo de seis.\n\nESTUDIOS\nTécnico en Cocina y Gastronomía, IES Costa de Azahar, 2026\n\nOTROS DATOS\nFormación en manipulación de alimentos, 2025. Valenciano nativo, inglés A2. Bicicleta propia.',
          why: 'Ninguna línea habla de actitud. Todas cuentan algo que se puede preguntar en la entrevista.',
        },
        {
          kind: 'paragraph',
          text: 'El correo usa un dominio de ejemplo. El tuyo, con nombre y apellido.',
        },
      ],
    },
    {
      id: 'frases',
      title: 'Convertir lo de clase en trabajo',
      blocks: [
        {
          kind: 'compare',
          weak: 'Trabajo de fin de grado sobre contabilidad.',
          strong:
            'Preparé las cuentas de una pyme ficticia de principio a fin, con 340 asientos en Contasol.',
        },
        {
          kind: 'compare',
          weak: 'Voluntario en un refugio de animales.',
          strong: 'Dos tardes por semana durante un año: turnos, medicación y adopciones.',
        },
        {
          kind: 'paragraph',
          text: 'Haz siempre las mismas tres preguntas: ¿qué hice con mis manos?, ¿para cuántas personas o con qué cantidad?, ¿qué quedó hecho al terminar?',
        },
        {
          kind: 'table',
          caption: 'Lo que conviene quitar',
          head: ['Quita', 'Pon'],
          rows: [
            ['«Ganas de aprender»', 'Lo último que aprendiste por tu cuenta'],
            ['«Office»', '«Excel: tablas y fórmulas para el inventario de clase»'],
            ['Estudios de primaria y ESO, si tienes algo posterior', 'El título más alto'],
            ['Aficiones genéricas', 'Nada, o una que venga al caso'],
          ],
        },
      ],
    },
    {
      id: 'contrato',
      title: 'Contratos pensados para empezar',
      symptom: 'Has terminado un grado superior y todas las ofertas piden dos años.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España existe el contrato formativo para obtener práctica profesional. Se firma dentro de los tres años siguientes a terminar los estudios, o cinco si tienes una discapacidad reconocida. Dura entre seis meses y un año, con plan formativo y tutor.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'También está el de formación en alternancia, para trabajar mientras estudias. Buscar «contrato formativo», «prácticas» o «junior» junto a tu título saca ofertas donde la falta de experiencia es lo normal.',
        },
        {
          kind: 'paragraph',
          text: 'Si la oferta pide un año y cumples lo demás, preséntate. Si pide cinco, busca otra: el esfuerzo rinde más donde encajas.',
        },
      ],
    },
    {
      id: 'enviar',
      title: 'Dónde llevarlo',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Comercios y hostelería de tu zona, en mano y fuera de hora punta.',
            'La empresa donde hiciste las prácticas, aunque digan que no tienen hueco.',
            'La bolsa de empleo de tu centro de estudios.',
            'Tu servicio de empleo autonómico y el programa de Garantía Juvenil, si cumples los requisitos.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Pide a un profesor o a tu tutora de prácticas si puede hablar de ti. Un nombre y un teléfono pesan más que una frase sobre tu carácter. Avísale antes de darlos.',
        },
      ],
      action: {
        label: 'Encontrar tu experiencia escondida',
        href: '/signup',
        note: 'El asesor con IA te pregunta por prácticas, estudios y actividades. Lo que confirmes pasa a tu currículum.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Una página o dos?',
      answer: 'Una. Con espacio y letra legible. Si sobra papel, no lo rellenes.',
    },
    {
      question: '¿Pongo trabajos sin contrato?',
      answer:
        'Puedes contar lo que hiciste, por ejemplo «Ayuda en frutería familiar, veranos 2023 a 2025», sin llamarlo empleo contratado.',
    },
    {
      question: '¿Digo mi edad?',
      answer:
        'No hace falta. Las fechas de estudios ya orientan, y la edad no es un requisito en la mayoría de los puestos.',
    },
    {
      question: '¿Necesito carta de presentación?',
      answer:
        'Para un primer empleo ayuda, porque explica por qué ese sitio. Con seis líneas es suficiente.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículo 11: contrato formativo',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
  ],
  related: ['carta-de-presentacion', 'curriculum-ats', 'autocandidatura'],
  queries: [
    'curriculum sin experiencia laboral',
    'curriculum sin experiencia laboral ejemplo',
    'como hacer un curriculum sin experiencia laboral',
  ],
};
