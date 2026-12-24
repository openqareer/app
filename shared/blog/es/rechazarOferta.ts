import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_RECHAZAR_OFERTA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'rechazar-oferta-de-trabajo',
  title: 'Rechazar una oferta de trabajo: correos y qué pasa con el paro',
  description:
    'Cómo rechazar una oferta de trabajo sin quedar mal: tres correos para copiar, qué hacer si ya habías dicho que sí y cuándo decir no afecta a tu paro.',
  h1: 'Rechazar una oferta de trabajo sin cerrar la puerta',
  crumb: 'Rechazar una oferta',
  eyebrow: 'Oferta',
  lead: 'Rechazar una oferta de trabajo a tiempo es un favor para la empresa. Lo que molesta es el silencio, o un no el día que tenías que empezar.',
  short: {
    text: 'Avisa en cuanto lo tengas decidido, por teléfono si hablaste mucho con esa persona y después por correo. Da las gracias, di que no sigues y ofrece un motivo breve si quieres. No hace falta justificarse. Si cobras el paro en España y la oferta te la envió el servicio público, comprueba primero si es adecuada: rechazarla puede costarte tres meses.',
    table: {
      caption: 'Cuánto explicar',
      head: ['Motivo', 'Qué decir'],
      rows: [
        ['Has aceptado otra', '«He aceptado otra propuesta»'],
        ['El sueldo', 'La cifra con la que habrías aceptado'],
        ['El horario o el lugar', 'El dato concreto, sin reproches'],
        ['Mala impresión', '«No es lo que busco ahora»'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Comparar antes de decir que no',
    href: '/signup',
    note: 'Mira qué otras vacantes abiertas encajan contigo. Decides mejor con alternativas delante.',
    signedIn: true,
  },
  sections: [
    {
      id: 'antes',
      title: 'Antes de cerrar la puerta',
      symptom: 'Te gusta el equipo, pero algo no cuadra.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Separa lo que se puede arreglar de lo que no. Un sueldo bajo o un día más de teletrabajo se negocian. Un turno de noche que no puedes hacer, no.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escribe qué tendría que cambiar para que dijeras que sí.',
            'Si es una sola cosa, pídela antes de rechazar.',
            'Si son tres o más, no negocies: rechaza.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Pide el tiempo que necesites, con fecha. «Te contesto el miércoles antes de las dos» es mejor que «lo voy pensando».',
        },
      ],
    },
    {
      id: 'correos',
      title: 'Tres correos para copiar',
      blocks: [
        {
          kind: 'example',
          title: 'Has elegido otra empresa',
          text: 'Hola, Begoña:\n\nGracias por la oferta y por el rato que me dedicasteis en la fábrica. He decidido aceptar otra propuesta que se acerca más a lo que quiero hacer ahora.\n\nMe llevo una buena impresión del equipo de calidad. Si en el futuro volvemos a coincidir, me alegrará.\n\nUn saludo,\nÓscar Peña',
          why: 'Decisión en la segunda frase. Un detalle real demuestra que no es una plantilla.',
        },
        {
          kind: 'example',
          title: 'El sueldo no llega',
          text: 'Hola, Martín:\n\nOs agradezco la propuesta. Con 23.500 euros no puedo aceptarla, porque el desplazamiento diario se llevaría la diferencia con mi puesto actual. A partir de 26.000 lo habría hecho encantada.\n\nSi eso cambia, escribidme.\n\nGracias,\nLidia Cano',
          why: 'Deja una cifra. Si aparece presupuesto, saben a quién llamar.',
        },
        {
          kind: 'example',
          title: 'Te retiras a mitad del proceso',
          text: 'Buenas tardes, Aitor:\n\nPrefiero retirar mi candidatura antes de la segunda entrevista. Al conocer mejor el puesto he visto que tiene más viajes de los que puedo asumir.\n\nGracias por explicármelo con tanta claridad.\n\nSaludos,\nEva Marín',
          why: 'Ahorra tiempo a los dos y no critica nada.',
        },
        {
          kind: 'compare',
          weak: 'Tras una profunda reflexión, lamento comunicarle que me veo en la obligación de declinar.',
          strong: 'He decidido no aceptar la oferta.',
        },
      ],
    },
    {
      id: 'contraoferta',
      title: 'Si tu empresa contraataca',
      symptom: 'Avisas de que te vas y te suben el sueldo.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Antes de quedarte, recuerda por qué empezaste a buscar. Si era solo dinero, una subida por escrito puede resolverlo. Si era tu jefe, el horario o la falta de trabajo interesante, dentro de tres meses seguirán ahí.',
        },
        {
          kind: 'table',
          caption: 'Preguntas para no decidir en caliente',
          head: ['Pregunta', 'Si la respuesta es no'],
          rows: [
            ['¿La subida está firmada y tiene fecha?', 'Todavía no hay contraoferta'],
            ['¿Cambia lo que te hizo buscar?', 'Vas a volver a buscar'],
            [
              '¿Podrías contarle a la otra empresa que te quedas?',
              'Hazlo hoy, no la semana que viene',
            ],
          ],
        },
      ],
    },
    {
      id: 'aceptada',
      title: 'Ya habías dicho que sí',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ocurre. Llama ese mismo día, discúlpate una vez y no te inventes una enfermedad. Si solo hubo un sí de palabra o por correo, lo normal es que la empresa siga con otra persona.',
        },
        {
          kind: 'paragraph',
          text: 'Si firmaste contrato, léelo antes de llamar. Puede haber una fecha de inicio, un preaviso o una penalización pactada, y en ese caso merece la pena consultar con un abogado laboralista.',
        },
      ],
    },
    {
      id: 'paro',
      title: 'Si cobras el paro',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España, una oferta que encuentras tú en un portal puedes rechazarla sin más. La sanción se refiere a ofertas de empleo adecuadas que te hacen el servicio público de empleo o una agencia que colabora con él.',
          sourceIds: ['lisos'],
        },
        {
          kind: 'paragraph',
          text: 'La ley española considera adecuada la colocación en la profesión que pediste, en la habitual o en otra que se ajuste a tus aptitudes. Tiene que ser indefinida y no bajar del salario mínimo. En los dos últimos casos, además, el sueldo debe equivaler al del sector. Fuera de tu localidad, o con contrato temporal o parcial, solo si entra en el acuerdo de actividad que firmaste.',
          sourceIds: ['empleo'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Primera vez: pierdes tres meses de prestación.',
            'Segunda: seis meses.',
            'Tercera: se extingue.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'La sanción sube si entre una infracción y la anterior, sea del tipo que sea, no han pasado más de 365 días. Si tienes una causa justificada, como un problema de salud o de cuidados, explícala por escrito y adjunta el documento.',
          sourceIds: ['lisos'],
        },
        {
          kind: 'paragraph',
          text: 'Si llega una carta de sanción, el plazo para alegar es corto y viene indicado en ella. Llévala a tu sindicato o a un abogado el mismo día.',
        },
      ],
      action: {
        label: 'Seguir buscando con criterios más claros',
        href: '/signup',
        note: 'Lo que te hizo decir que no sirve para filtrar. El coach de IA te ayuda a ponerlo por escrito.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Teléfono o correo?',
      answer:
        'Las dos cosas si llegaste al final del proceso. En una primera fase, el correo es suficiente.',
    },
    {
      question: '¿Puedo volver a presentarme a esa empresa?',
      answer:
        'Sí. Menciona que ya hablasteis y qué ha cambiado. Para eso sirve haber contestado bien.',
    },
    {
      question: '¿Tengo que decir qué empresa he elegido?',
      answer: 'No. Puedes contestar que prefieres reservártelo.',
    },
    {
      question: '¿Y si no contestan a mi rechazo?',
      answer: 'Es habitual. Guarda el correo enviado y sigue adelante.',
    },
  ],
  sources: [
    {
      id: 'lisos',
      title: 'Ley sobre Infracciones y Sanciones en el Orden Social, artículos 25 y 47',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2000-15060',
      date: '2026-12-21',
    },
    {
      id: 'empleo',
      title: 'Ley 3/2023 de Empleo, artículo 3 g): colocación adecuada',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-5365',
      date: '2026-12-21',
    },
  ],
  related: ['negociar-salario-oferta', 'baja-voluntaria-con-preaviso', 'sepe-ofertas-de-empleo'],
  queries: [
    'rechazar oferta de trabajo',
    'rechazar oferta de trabajo ejemplo',
    'rechazar oferta de trabajo por contraoferta',
    'rechazar oferta de trabajo cobrando el paro',
  ],
};
