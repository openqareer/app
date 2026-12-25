import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. El RD 1074/2026 sustituye al RD 889/2022 desde el 17 de enero de 2027. Fuentes comprobadas el 21/12/2026. */
export const ES_HOMOLOGAR_TITULO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'homologar-titulo-en-espana',
  title: 'Homologar un título en España: qué cambia en enero de 2027',
  description:
    'Homologación o equivalencia, documentos, plazo de seis meses y el decreto que rige desde el 17 de enero de 2027. Y en qué trabajar en España mientras esperas.',
  h1: 'Homologar un título en España y buscar trabajo mientras tanto',
  crumb: 'Homologar un título',
  eyebrow: 'Trabajar en España',
  lead: 'Mucha gente espera un papel que su profesión no exige. Otra empieza a trabajar sin el que sí necesita. Antes de homologar tu título en España, averigua en qué grupo estás.',
  short: {
    text: 'Si tu profesión está regulada en España, como medicina, enfermería o arquitectura, necesitas la homologación para ejercer. Si no lo está, puedes trabajar con tu título extranjero, y la equivalencia es una ayuda. El Real Decreto 1074/2026 cambia el procedimiento desde el 17 de enero de 2027 y mantiene un plazo máximo de seis meses. Sin respuesta en ese tiempo, la solicitud se puede entender desestimada.',
    table: {
      caption: 'Homologación o equivalencia',
      head: ['Pregunta', 'Homologación', 'Equivalencia'],
      rows: [
        ['¿Para qué?', 'Ejercer una profesión regulada', 'Acreditar nivel de Grado o Máster'],
        ['¿Permite ejercer?', 'Sí', 'No, si la profesión es regulada'],
        ['¿Ejemplos?', 'Enfermería, arquitectura', 'Administración, marketing'],
        ['¿La pide una empresa privada?', 'Es obligatoria por ley', 'Pocas veces'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver qué puestos admiten tu título hoy',
    href: '/signup',
    note: 'Compara tu experiencia con vacantes y mira cuáles no exigen homologación.',
    signedIn: true,
  },
  sections: [
    {
      id: 'regulada',
      title: '¿Está regulada tu profesión?',
      symptom: 'Eres psicóloga en Bogotá y te dicen que «todo hay que homologarlo».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No todo. El decreto habla de 36 profesiones reguladas que exigen un título concreto. Las recoge en su anexo, junto con la norma de cada una. Si la tuya no aparece, no necesitas homologar un título universitario para ejercerla.',
          sourceIds: ['rd'],
        },
        {
          kind: 'paragraph',
          text: 'Ojo con las profesiones que tienen una parte regulada y otra no. Trabajar en recursos humanos con un título de Psicología es libre. Ejercer como psicóloga sanitaria no lo es. Fíjate en las funciones del puesto, no en el nombre de tu carrera.',
        },
      ],
    },
    {
      id: 'calendario',
      title: 'Dos normas en dos meses',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Hasta el 16 de enero de 2027 se aplica el Real Decreto 889/2022. El 1074/2026 rige para las solicitudes que se presenten después de su entrada en vigor, a los cincuenta días de publicarse en el BOE.',
          sourceIds: ['rd'],
        },
        {
          kind: 'table',
          caption: 'En qué situación estás',
          head: ['Tu caso', 'Qué hacer'],
          rows: [
            [
              'Ya presentaste la solicitud',
              'Tienes 30 días naturales desde la entrada en vigor para pedir que se te aplique el nuevo régimen',
            ],
            ['Aún no la has presentado', 'Reúne documentos y mira en la sede qué norma te toca'],
            ['Tienes precontrato de alta cualificación', 'Pregunta por la tramitación preferente'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'El Ministerio también ha cambiado de sede electrónica en diciembre de 2026 y ha publicado avisos sobre las solicitudes nuevas. Entra en la sede el mismo día en que vayas a presentar, porque una guía de hace un mes puede estar desfasada.',
          sourceIds: ['sede'],
        },
      ],
    },
    {
      id: 'papeles',
      title: 'Los documentos que más tardan',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Título, o certificación de que se ha expedido.',
            'Certificado académico con asignaturas, duración y carga horaria. Para homologar se pide además la carga de cada materia y las horas de prácticas.',
            'Apostilla de La Haya o legalización diplomática. No se exige a documentos de la UE, el Espacio Económico Europeo ni Suiza.',
            'Traducción oficial al castellano, si hace falta.',
            'Prueba de nivel B2 de español. Si tienes la nacionalidad de un país donde el español es oficial, para homologar no te la piden.',
            'Pago de la tasa, con el modelo 790, código 107.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Todo se presenta por la sede electrónica, así que necesitas certificado digital o un representante. Pide el certificado académico primero: hay universidades que tardan meses.',
          sourceIds: ['rd'],
        },
      ],
    },
    {
      id: 'plazo',
      title: 'Qué significa el silencio',
      symptom: 'Han pasado siete meses y no sabes nada.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El plazo máximo es de seis meses desde que la solicitud entra en el registro. Si nadie contesta, puedes entenderla desestimada y recurrir, aunque la Administración sigue obligada a resolver. Antes de recurrir, consulta con un abogado, porque el paso tiene sus propios plazos.',
          sourceIds: ['rd'],
        },
        {
          kind: 'paragraph',
          text: 'El resultado también puede ser favorable con condiciones, como una prueba o formación complementaria. Cuenta con ese tiempo en tus planes.',
        },
      ],
    },
    {
      id: 'trabajo',
      title: 'Trabajar mientras esperas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La homologación no es un permiso de trabajo. Si tu nacionalidad no es de la UE, el Espacio Económico Europeo o Suiza, necesitas la autorización de residencia y trabajo por separado.',
        },
        {
          kind: 'table',
          caption: 'Puestos cercanos que no exigen el título homologado',
          head: ['Tu carrera', 'Mientras tanto'],
          rows: [
            ['Medicina o Enfermería', 'Investigación clínica, seguros de salud, formación'],
            ['Arquitectura', 'Delineación, modelado BIM, visualización'],
            ['Derecho', 'Cumplimiento normativo, contratos, atención legal en empresa'],
            ['Magisterio', 'Academias, extraescolares, contenidos educativos'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Comprueba en cada oferta que las funciones no incluyen actos reservados a la profesión.',
        },
        {
          kind: 'example',
          title: 'Cómo ponerlo en el currículum',
          text: 'Licenciatura en Enfermería, Universidad de Antioquia (Colombia), 2019.\nHomologación solicitada en España en febrero de 2027, en trámite.',
          why: 'Dice la verdad y evita la pregunta. No escribas «homologada» hasta tener la credencial.',
        },
        {
          kind: 'compare',
          weak: 'Enfermera (título en proceso, se puede empezar ya).',
          strong: 'Homologación en trámite. Disponible para investigación clínica.',
        },
      ],
      action: {
        label: 'Adaptar tu currículum al mercado español',
        href: '/signup',
        note: 'Ordena tu experiencia según la oferta con los datos que confirmas.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Cuánto cuesta?',
      answer:
        'La tasa se paga con el modelo 790 y su importe aparece en la sede. Suma apostillas y traducciones, que a veces cuestan más.',
    },
    {
      question: '¿Sirve para títulos de FP o bachillerato?',
      answer:
        'No es el mismo trámite. Los estudios no universitarios van por el Ministerio de Educación, Formación Profesional y Deportes.',
    },
    {
      question: '¿Y si mi título es de la UE?',
      answer:
        'Para profesiones reguladas existe el reconocimiento profesional europeo, con otra norma. Mira cuál te conviene antes de pagar.',
    },
    {
      question: '¿Necesito gestor?',
      answer:
        'No. Puedes hacerlo tú. Si contratas a alguien, desconfía de quien garantice el resultado o la fecha.',
    },
  ],
  sources: [
    {
      id: 'rd',
      title:
        'Real Decreto 1074/2026, de 26 de noviembre, de reconocimiento de titulaciones universitarias extranjeras',
      publisher: 'BOE',
      url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-25029',
      date: '2026-12-21',
    },
    {
      id: 'sede',
      title: 'Sede electrónica: homologación y equivalencia de títulos extranjeros',
      publisher: 'Ministerio de Ciencia, Innovación y Universidades',
      url: 'https://universidades.sede.gob.es/procedimientos/choose-ambit/idp/1029',
      date: '2026-12-21',
    },
  ],
  related: ['curriculum-europass', 'sepe-ofertas-de-empleo', 'trabajar-en-suiza-o-alemania'],
  queries: [
    'homologar titulo en españa',
    'homologar titulo universitario extranjero en españa',
    'trabajar en españa siendo extranjero',
  ],
};
