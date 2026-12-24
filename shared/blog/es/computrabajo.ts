import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: México, Colombia, Perú y Argentina. Fuentes comprobadas el 21/12/2026. */
export const ES_COMPUTRABAJO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'computrabajo-como-buscar',
  title: 'Computrabajo: cómo buscar mejor y evitar ofertas dudosas',
  description:
    'Cómo buscar en Computrabajo desde México, Colombia, Perú o Argentina: filtros, alertas, qué significa cada estado de tu postulación y señales de fraude.',
  h1: 'Computrabajo: cómo buscar y filtrar ofertas dudosas',
  crumb: 'Computrabajo',
  eyebrow: 'Buscar trabajo',
  lead: 'Hay cientos de miles de vacantes y muchas se repiten. Con dos búsquedas guardadas y cinco minutos de revisión antes de postular se avanza más que con cien clics.',
  short: {
    text: 'Entra en el sitio de tu país, busca por puesto y ciudad y ordena por fecha. Guarda dos alertas. Antes de postular revisa que la empresa exista, que el sueldo sea creíble y que no pidan dinero. Después mira «Mis postulaciones» una vez por semana y sigue buscando aunque alguna diga «En proceso».',
    table: {
      caption: 'Lo que ves y lo que haces',
      head: ['Estado', 'Qué significa para ti'],
      rows: [
        ['Postulado', 'Llegó. Nadie la ha abierto aún'],
        ['CV visto', 'La abrieron. No es una respuesta'],
        ['En proceso', 'Siguen evaluándote'],
        ['Finalista', 'Quedan pocas personas'],
        ['Proceso finalizado', 'La cerraron sin ti'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Sumar vacantes de otras fuentes',
    href: '/signup',
    note: 'Junta ofertas de varios sitios, quita repetidas y señala los requisitos que te faltan.',
    signedIn: true,
  },
  sections: [
    {
      id: 'pais',
      title: 'Empezar por el país correcto',
      symptom: 'Buscas en el sitio de México y vives en Lima.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Computrabajo tiene un sitio por país, desde México hasta Argentina, y cada uno muestra sus propias vacantes. Elige el tuyo en la portada. Si buscas remoto para otro país, mira también el sitio de ese país.',
          sourceIds: ['portada'],
        },
        {
          kind: 'table',
          caption: 'Cómo cambia el nombre del mismo puesto',
          head: ['México', 'Colombia', 'Argentina'],
          rows: [
            ['Chofer', 'Conductor', 'Chofer'],
            ['Cajero de tienda', 'Cajero', 'Cajero de local'],
            ['Auxiliar administrativo', 'Auxiliar administrativo', 'Empleado administrativo'],
            ['Ejecutivo de ventas', 'Asesor comercial', 'Vendedor'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Prueba las dos o tres palabras que usan en tu ciudad. Cada una saca vacantes distintas.',
        },
      ],
    },
    {
      id: 'filtros',
      title: 'Filtros que ahorran tiempo',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Puesto y ciudad, sin nada más, para ver cuánto hay.',
            'Fecha: última semana. Las viejas suelen estar resueltas.',
            'Sueldo, solo después. Muchas vacantes no lo publican y desaparecen del filtro.',
            'Tipo de contrato y jornada, si no puedes con turnos rotativos.',
            'Guarda la búsqueda como alerta.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Dos alertas bastan: tu puesto exacto y uno cercano. Con diez dejarás de abrir los correos.',
        },
      ],
    },
    {
      id: 'postular',
      title: 'Postular con el perfil completo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El perfil del sitio y el archivo que subes tienen que contar lo mismo. Actualiza las fechas en los dos. Si la empresa hace preguntas, contéstalas con datos: años, herramienta, zona.',
        },
        {
          kind: 'compare',
          weak: 'Sí, tengo experiencia.',
          strong: 'Sí, tres años en caja con cierre diario en una farmacia de Arequipa.',
        },
      ],
    },
    {
      id: 'estados',
      title: 'Qué hacer con cada estado',
      symptom: 'Dice «En proceso» desde hace un mes.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Según la ayuda de Computrabajo, las etapas las marca la empresa, y no todas las actualizan. Por eso un estado quieto no dice mucho.',
          sourceIds: ['estados'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            '«CV visto» sin más durante diez días: cuenta con que no y sigue.',
            '«En proceso»: ten el teléfono a mano y prepara la entrevista.',
            '«Finalista»: escribe a la empresa si tienes contacto y pregunta por fechas.',
            '«Finalizado»: anota la vacante por si la publican otra vez.',
          ],
        },
      ],
    },
    {
      id: 'fraude',
      title: 'Cinco minutos contra el fraude',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El portal publica lo que envían las empresas, y entre ellas se cuelan anuncios falsos. Revisa esto antes de dar tus datos.',
        },
        {
          kind: 'checklist',
          title: 'Una vacante para dejar pasar',
          items: [
            'Piden dinero por curso, uniforme, examen médico o trámite.',
            'El sueldo dobla lo normal y no piden experiencia.',
            'Te citan en un hotel, una cafetería o un domicilio.',
            'Escriben desde un correo gratuito en nombre de una empresa grande.',
            'Quieren foto de tu identificación o de tu tarjeta antes de la entrevista.',
          ],
        },
        {
          kind: 'example',
          title: 'Mensaje para comprobar',
          text: 'Buenas tardes. Recibí su mensaje sobre la vacante de almacenista. ¿Me puede dar la razón social de la empresa, la dirección de la oficina y el nombre de quien me va a entrevistar? Con eso confirmo mi asistencia.',
          why: 'Una empresa real contesta en un minuto. Una falsa se enoja o insiste en la prisa.',
        },
        {
          kind: 'paragraph',
          text: 'Busca la razón social en el registro de tu país: RUES en Colombia, SUNAT en Perú, ARCA en Argentina. En México, llama a la empresa por el número de su sitio oficial. Si ya enviaste dinero o documentos, denuncia y avisa a tu banco el mismo día.',
        },
      ],
    },
    {
      id: 'combinar',
      title: 'No quedarse en un solo sitio',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Reparte el tiempo. Un día para el portal, otro para las páginas de empresas de tu zona y otro para escribir a gente conocida del oficio. Si la misma vacante aparece en varios lugares, postula en el sitio de la empresa.',
        },
      ],
      action: {
        label: 'Ajustar tu CV a la vacante',
        href: '/signup',
        note: 'Pega el anuncio y ordena tu experiencia según lo que pide. Tú revisas y tú postulas.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Computrabajo es confiable?',
      answer:
        'Es un portal conocido y con vacantes reales. Eso no garantiza cada anuncio, así que revisa la empresa siempre.',
    },
    {
      question: '¿Hay que pagar por postular?',
      answer:
        'No hace falta pagar para buscar ni para postular. Los servicios adicionales no aseguran una entrevista.',
    },
    {
      question: '¿Cuántas postulaciones hago al día?',
      answer:
        'Tres bien elegidas rinden más que treinta iguales. Si nadie abre tu CV, cambia el título del perfil.',
    },
    {
      question: '¿Puedo ocultar mi CV a mi empresa actual?',
      answer:
        'Revisa la privacidad de tu cuenta antes de publicar y evita poner el nombre de tu empresa en el titular.',
    },
  ],
  sources: [
    {
      id: 'portada',
      title: 'Computrabajo: sitios por país',
      publisher: 'Computrabajo',
      url: 'https://www.computrabajo.com/',
      date: '2026-12-21',
    },
    {
      id: 'estados',
      title: 'Qué significa cada estado de tu postulación',
      publisher: 'Computrabajo México',
      url: 'https://mx.computrabajo.com/desarrollo-profesional/computrabajo-te-ayuda/conocer-estado-postulacion',
      date: '2026-12-21',
    },
  ],
  related: ['ofertas-de-empleo-falsas', 'carta-de-renuncia-mexico', 'trabajo-remoto-en-dolares'],
  queries: [
    'computrabajo',
    'computrabajo mexico',
    'computrabajo colombia',
    'computrabajo es confiable',
  ],
};
