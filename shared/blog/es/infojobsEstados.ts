import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_INFOJOBS_ESTADOS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'infojobs-como-funciona',
  title: 'InfoJobs: qué significan los estados de tu candidatura',
  description:
    'Qué quiere decir «CV leído», «Sigues en el proceso» o «CV no preseleccionado» en InfoJobs, qué puedes hacer en cada caso y cuándo pasar página.',
  h1: 'InfoJobs: qué significa cada estado de tu candidatura',
  crumb: 'Estados de InfoJobs',
  eyebrow: 'Búsqueda de empleo',
  lead: 'Te inscribes, a los dos días aparece «CV leído» y luego nada. Los estados dicen menos de lo que parece, pero sirven para decidir en qué ofertas insistir.',
  short: {
    text: '«CV leído» significa que la empresa ha abierto tu currículum, nada más. «Sigues en el proceso» sí es buena señal: te han dejado entre los candidatos que continúan. «CV no preseleccionado» indica que algún dato tuyo no coincide con un requisito, aunque no siempre equivale a un descarte. Si pasan dos semanas sin cambios, sigue con otras ofertas.',
    table: {
      caption: 'Los estados y qué hacer',
      head: ['Estado', 'Qué ha pasado', 'Tu siguiente paso'],
      rows: [
        ['Inscrito', 'La inscripción ha llegado', 'Guardar el texto de la oferta'],
        ['CV leído', 'Han abierto tu currículum', 'Esperar y preparar la llamada'],
        [
          'Sigues en el proceso',
          'Continúas entre los candidatos',
          'Repasar la empresa y tus ejemplos',
        ],
        [
          'CV no preseleccionado',
          'Un dato no cumple un requisito',
          'Revisar provincia, estudios y respuestas',
        ],
        ['Descartado', 'La empresa no ve encaje', 'Pasar a otra oferta'],
        ['Proceso cerrado', 'Ya no aceptan inscripciones', 'Darla por terminada'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver en qué se aleja tu currículum de una oferta',
    href: '/signup',
    note: 'Pega la oferta y verás qué requisitos cumples y cuáles no aparecen en tu currículum.',
    signedIn: true,
  },
  sections: [
    {
      id: 'estados',
      title: 'Qué te está diciendo cada estado',
      symptom: 'Miras la aplicación varias veces al día buscando una pista.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'InfoJobs explica en su ayuda que «CV leído» solo indica que la empresa ha leído tu currículum. «Sigues en el proceso» quiere decir que te ha incluido entre los candidatos que continúan, y «Descartado», que no ve encaje con lo que busca. También existe «Has vuelto al proceso», para cuando la empresa te recupera.',
          sourceIds: ['estados'],
        },
        {
          kind: 'paragraph',
          text: '«La empresa ha gestionado CVs» despista bastante. Avisa de que ha habido movimiento en la oferta, pero si en tu cronología no aparece un estado nuevo, ese cambio no te afecta.',
          sourceIds: ['estados'],
        },
      ],
    },
    {
      id: 'preseleccion',
      title: '«CV no preseleccionado» no siempre es un no',
      symptom: 'Encajas en la oferta y el estado aparece casi al momento.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Este estado sale cuando un dato de tu currículum no coincide con un requisito que ha marcado la empresa, por ejemplo la provincia. InfoJobs aclara que no significa necesariamente que estés descartado.',
          sourceIds: ['preseleccion'],
        },
        {
          kind: 'checklist',
          title: 'Datos que conviene revisar',
          items: [
            'Provincia de residencia, sobre todo si estás dispuesto a mudarte.',
            'Nivel de estudios y años de experiencia en los campos del perfil, no solo en el archivo adjunto.',
            'Respuestas a las preguntas de la oferta.',
            'Permiso de trabajo, carné de conducir y vehículo, si los piden.',
          ],
        },
        {
          kind: 'example',
          title: 'Si te mudas a la provincia de la oferta',
          text: 'Resido en Zaragoza y me traslado a Valencia el 1 de febrero, con vivienda ya resuelta. Disponible para entrevistas presenciales con dos días de aviso.',
          why: 'Responde a la duda antes de que alguien la use para descartarte.',
        },
      ],
    },
    {
      id: 'silencio',
      title: 'Leído hace días y sin noticias',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Una persona puede abrir decenas de currículums en una mañana y decidir una semana después. Por eso el tiempo dice poco los primeros días. Ponte un límite, por ejemplo dos semanas, y después deja de contar con esa oferta.',
        },
        {
          kind: 'paragraph',
          text: 'Si conoces el nombre de la empresa, busca también la vacante en su web. A veces sigue abierta allí con más detalles, y puedes localizar a la persona de selección para escribirle dos líneas.',
        },
        {
          kind: 'compare',
          weak: 'Buenos días, quería saber si habéis visto mi CV.',
          strong:
            'Buenos días, Nuria. Me inscribí el día 3 en la vacante de técnico de mantenimiento en Paterna. Llevo seis años con líneas de envasado y tengo el carné de carretilla en vigor. ¿El proceso sigue abierto?',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Qué revisar si no te llaman de ninguna oferta',
              href: '/es/blog/no-me-llaman-para-entrevistas',
            },
          ],
        },
      ],
    },
    {
      id: 'patron',
      title: 'Lo que cuentan veinte candidaturas juntas',
      symptom: 'Cada rechazo parece una casualidad.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un estado suelto no enseña nada. Apunta veinte candidaturas en una hoja y busca qué se repite.',
        },
        {
          kind: 'table',
          caption: 'Qué cambiar según el resultado más frecuente',
          head: ['Lo que más se repite', 'Dónde suele estar el problema'],
          rows: [
            ['No preseleccionado', 'Datos del perfil o requisitos que no cumples'],
            ['Leído y sin avance', 'El titular y las tres primeras líneas del currículum'],
            ['Inscrito, nunca leído', 'Te inscribes tarde o en ofertas con muchos candidatos'],
            ['En proceso y luego descartado', 'La entrevista o las condiciones'],
          ],
        },
      ],
      action: {
        label: 'Preparar el currículum para esa oferta',
        href: '/signup',
        note: 'Ordena tu experiencia según lo que pide el anuncio, con los datos que tú confirmas.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Puedo borrar una candidatura en InfoJobs?',
      answer:
        'Una vez inscrito no se puede eliminar, según su ayuda. Puedes ocultarla para que no aparezca en tu lista. Si ya no te interesa el puesto, avisa a la empresa cuando te contacte.',
    },
    {
      question: '¿La empresa sabe que he retocado el currículum?',
      answer:
        'No des por hecho que verá la versión nueva a tiempo. Actualiza el perfil antes de inscribirte: así te aseguras de que cuenta.',
    },
    {
      question: '¿Es mejor inscribirse el primer día?',
      answer:
        'Ayuda, porque quien selecciona suele empezar a leer pronto. Aun así, media hora adaptando el currículum vale más que llegar el primero con uno genérico.',
    },
    {
      question: '¿Debo mentir en las preguntas de filtrado para pasar?',
      answer:
        'No. Lo que respondas se comprueba en la primera llamada, y una respuesta falsa cierra esa puerta y las siguientes de la misma empresa.',
    },
  ],
  sources: [
    {
      id: 'estados',
      title: '¿Cuántos estados de la candidatura existen y qué significan?',
      publisher: 'Ayuda de InfoJobs',
      url: 'https://ayuda.infojobs.net/hc/es/articles/40722389638033',
      date: '2026-12-21',
    },
    {
      id: 'preseleccion',
      title: '«CV no preseleccionado», ¿me ha descartado la empresa?',
      publisher: 'Ayuda de InfoJobs',
      url: 'https://ayuda.infojobs.net/hc/es/articles/40722368843921',
      date: '2026-12-21',
    },
  ],
  related: ['no-me-llaman-para-entrevistas', 'curriculum-ats', 'buscar-trabajo-en-linkedin'],
  queries: [
    'infojobs curriculum leido',
    'infojobs curriculum no preseleccionado',
    'infojobs estados candidatura',
  ],
};
