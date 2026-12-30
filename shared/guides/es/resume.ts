import type { LocalizedGuide } from '../localized';

export const ES_GUIDE_CURRICULUM: LocalizedGuide = {
  language: 'es',
  kind: 'guides',
  slug: 'como-hacer-un-curriculum',
  title: 'Cómo hacer un currículum: estructura, logros y revisión',
  description:
    'Cómo hacer un currículum que se lea rápido: orden de los apartados, perfil, logros en lugar de tareas, adaptación a la oferta y revisión final.',
  h1: 'Cómo hacer un currículum: estructura, logros y adaptación',
  crumb: 'Cómo hacer un currículum',
  eyebrow: 'Currículum',
  lead: 'Un buen currículum contesta pronto a una pregunta: qué sabes hacer para este puesto. Aquí tienes cómo ordenarlo, qué escribir en cada empleo y cómo ajustarlo a la oferta.',
  short: {
    text: 'Pon arriba el puesto que buscas, tus datos de contacto y un perfil de tres líneas. Sigue con la experiencia, de lo más reciente a lo más antiguo, contando logros y no solo tareas. Añade competencias, idiomas y formación. Antes de enviarlo, usa las palabras de la oferta que describan de verdad tu trabajo.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Preparar tu currículum',
    href: '/es/tools/resume',
    note: 'Sin registro, el editor comprueba la estructura, las fechas y el formato para ATS y compara tu currículum con la vacante.',
    signedIn: false,
  },
  sections: [
    {
      id: 'estructura',
      title: 'Los apartados, en orden',
      symptom: 'Lo tienes todo escrito, pero lo importante queda al final.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Titular: el puesto que buscas, como lo llaman las ofertas.',
            'Contacto: teléfono, correo, ciudad y perfil profesional.',
            'Perfil: tu oficio, tu alcance y lo que buscas.',
            'Experiencia: puesto, empresa, fechas y de tres a cinco logros.',
            'Competencias e idiomas, con el nivel escrito.',
            'Formación y certificaciones útiles para el puesto.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Al empezar suele bastar una página. Con una trayectoria larga, dos páginas se leen bien si la primera dice lo esencial. La foto depende del país y del sector.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Currículum con foto', href: '/es/blog/curriculum-con-foto' },
            { label: 'Currículum sin experiencia', href: '/es/blog/curriculum-sin-experiencia' },
          ],
        },
      ],
    },
    {
      id: 'logros',
      title: 'Escribe logros, no solo funciones',
      symptom: 'Tus líneas empiezan por «encargado de» o «apoyo en».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Una buena línea une una acción, un alcance y lo que cambió. Si no tienes una cifra segura, describe la escala: el equipo, las sedes, la frecuencia o el tipo de cliente.',
        },
        {
          kind: 'compare',
          weak: 'Encargado del almacén.',
          strong:
            'Reorganicé las ubicaciones del almacén y el recuento semanal para que los errores se detectaran antes de la expedición.',
        },
        {
          kind: 'paragraph',
          text: 'Escribe solo lo que puedas explicar en una entrevista. Cada línea puede convertirse en una pregunta.',
        },
      ],
      action: {
        label: 'Dar forma a tus logros',
        href: '/signup',
        note: 'Trabaja con la experiencia que tú confirmas. Repasa cada frase antes de usarla.',
        signedIn: true,
      },
    },
    {
      id: 'adaptar',
      title: 'Adapta el currículum a la oferta',
      symptom: 'Envías el mismo archivo a todas partes.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Marca en el anuncio las tareas, herramientas y títulos que piden.',
            'Usa esos términos donde describan tu trabajo.',
            'Sube los logros más cercanos al puesto.',
            'Ajusta el titular y el perfil.',
          ],
        },
      ],
      action: {
        label: 'Comparar tu currículum con una oferta',
        href: '/es/tools/resume',
        note: 'Ves qué requisitos cubres y cuáles no aparecen antes de reescribir.',
        signedIn: false,
      },
    },
    {
      id: 'revision',
      title: 'Revisión antes de enviar',
      blocks: [
        {
          kind: 'checklist',
          title: 'Antes de adjuntar el archivo',
          items: [
            'Una sola columna y títulos de apartado habituales.',
            'Fechas en el mismo formato.',
            'Texto que se puede seleccionar y copiar.',
            'Nombre del archivo con tu nombre y el puesto.',
            'Una segunda persona lo ha leído.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Comprobar el currículum frente a un ATS', href: '/es/blog/curriculum-ats' },
            { label: 'Currículum en inglés', href: '/es/blog/curriculum-en-ingles' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Currículum o currículum vitae?',
      answer: 'Es lo mismo. En el día a día se dice currículum o CV.',
    },
    {
      question: '¿Debo poner la edad, el DNI o la dirección completa?',
      answer: 'No hacen falta para valorar tu experiencia. Con la ciudad y el contacto basta.',
    },
    {
      question: '¿PDF o Word?',
      answer: 'El formato que pida la oferta. Si no dice nada, un PDF con texto seleccionable.',
    },
    {
      question: '¿Cuánta experiencia antigua incluyo?',
      answer:
        'Detalla los puestos recientes y cercanos al que buscas y resume los demás en una línea.',
    },
  ],
  sources: [],
  related: ['curriculum-ats', 'curriculum-con-foto', 'carta-de-presentacion'],
  queries: ['como hacer un curriculum', 'curriculum vitae', 'ejemplo de curriculum'],
};
