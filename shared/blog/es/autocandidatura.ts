import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_AUTOCANDIDATURA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'autocandidatura',
  title: 'Autocandidatura: a quién escribir y qué decir, con ejemplos',
  description:
    'Cómo hacer una autocandidatura por correo a una empresa sin vacante abierta: a quién escribir, qué contar en seis líneas y dos ejemplos para adaptar.',
  h1: 'Autocandidatura: escribir a una empresa que no ha publicado nada',
  crumb: 'Autocandidatura',
  eyebrow: 'Buscar trabajo',
  lead: 'Una empresa puede necesitar a alguien y no haberlo anunciado todavía. Tu correo funciona si se nota que la conoces y si pide algo fácil de contestar.',
  short: {
    text: 'Elige pocas empresas, diez mejor que cien. Busca a la persona que dirige el equipo donde trabajarías. Escribe un correo de seis líneas: por qué ellos, qué haces, una prueba y una pregunta. Adjunta el currículum en PDF. Si no contestan, insiste una sola vez a los siete u ocho días.',
    table: {
      caption: 'Dónde enviarla',
      head: ['Vía', 'Cuándo usarla'],
      rows: [
        ['Correo al responsable del equipo', 'Empresa pequeña o mediana'],
        ['Formulario «trabaja con nosotros»', 'Grupo grande con portal propio'],
        ['Mensaje por LinkedIn', 'No encuentras un correo profesional'],
        ['En persona, con currículum', 'Comercio, hostelería, talleres'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Encontrar empresas donde encajas',
    href: '/signup',
    note: 'Las vacantes abiertas de tu perfil muestran qué empresas contratan gente como tú, aunque hoy busquen otro puesto.',
    signedIn: true,
  },
  sections: [
    {
      id: 'elegir',
      title: 'Diez empresas con motivo',
      symptom: 'Envías el mismo correo a toda la guía del polígono.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Un motivo es un hecho reciente que da trabajo a alguien como tú. Con eso el correo se escribe casi solo.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Abren un local, una nave o una línea nueva.',
            'Han ganado un contrato público.',
            'Contratan para puestos vecinos: si buscan tres comerciales, alguien tendrá que hacer los pedidos.',
            'Usan la misma máquina, el mismo programa o la misma norma que tú dominas.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Las adjudicaciones públicas se consultan en la Plataforma de Contratación del Sector Público, por empresa y por provincia.',
          sourceIds: ['pcsp'],
        },
        {
          kind: 'paragraph',
          text: 'Apunta cada empresa con su motivo en una línea. Si no te sale el motivo, pasa a la siguiente.',
        },
      ],
    },
    {
      id: 'persona',
      title: 'Encontrar a la persona',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Mira la página de equipo o de contacto de la empresa.',
            'Busca en LinkedIn el nombre de la empresa junto a «jefa de», «responsable de» o «director de» tu área.',
            'Llama a centralita y pregunta quién lleva el equipo y a qué correo puedes escribir.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Usa direcciones de trabajo, las que la empresa publica o te da. No escribas a correos personales ni a teléfonos que hayas encontrado por otro camino. Y si solo hay un info@, pon el nombre de la persona en el asunto.',
        },
      ],
    },
    {
      id: 'correo',
      title: 'El correo, dos versiones',
      blocks: [
        {
          kind: 'example',
          title: 'Técnica de mantenimiento a una fábrica',
          text: 'Asunto: Mantenimiento de envasadoras, para Jordi Riba\n\nHola, Jordi:\n\nHe leído que montáis una segunda línea de envasado en Lleida para primavera. Soy técnica de mantenimiento y llevo cinco años con envasadoras de la misma marca en una planta de zumos.\n\nEn el último año bajamos las paradas no previstas de once a cuatro al mes, sobre todo por cambiar el calendario de revisiones.\n\n¿Habéis pensado ya quién llevará la línea nueva? Puedo acercarme cualquier tarde.\n\nAdjunto mi currículum.\n\nUn saludo,\nNoelia Prats\n600 000 000',
          why: 'El motivo es de la empresa, la prueba es del mismo tipo de máquina y la pregunta se contesta con una frase.',
        },
        {
          kind: 'example',
          title: 'Administrativo a una clínica pequeña',
          text: 'Asunto: Recepción por las tardes\n\nBuenos días, Amaya:\n\nSoy paciente de la clínica y he visto que ahora abrís también hasta las nueve. Trabajo de administrativo en una consulta dental, con agenda, cobros y mutuas.\n\nSi necesitáis cubrir las tardes, me interesa. Puedo empezar con quince días de aviso.\n\n¿Te va bien que hablemos diez minutos esta semana?\n\nGracias,\nIván Soto',
          why: 'No hace falta un gran logro. Basta con conocer el horario nuevo y ofrecer cubrirlo.',
        },
        {
          kind: 'compare',
          weak: 'Me dirijo a ustedes por si tuvieran alguna vacante acorde a mi perfil.',
          strong: '¿Habéis pensado ya quién llevará la línea nueva?',
        },
      ],
    },
    {
      id: 'portal',
      title: 'Cuando la empresa tiene portal propio',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Los grupos grandes suelen pedir que te registres. Hazlo, porque sin ese registro a veces no pueden moverte por dentro. Rellena las alertas de puesto y provincia, y después escribe a la persona contándole que ya estás dado de alta.',
        },
        {
          kind: 'paragraph',
          text: 'El registro caduca o se olvida. Pon un aviso en tu calendario cada tres meses para actualizar disponibilidad y último puesto.',
        },
      ],
    },
    {
      id: 'seguir',
      title: 'Qué pasa después',
      blocks: [
        {
          kind: 'table',
          caption: 'Respuestas típicas y tu siguiente paso',
          head: ['Te dicen', 'Haz esto'],
          rows: [
            [
              '«Ahora no, pero guardo tu currículum»',
              'Da las gracias y pregunta en qué meses contratan',
            ],
            ['«Habla con mi compañera»', 'Escríbele hoy y menciona quién te envía'],
            ['Nada en ocho días', 'Reenvía el mismo correo con dos líneas arriba'],
            ['Nada tras el segundo', 'Cierra esa empresa y pasa a otra'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Guarda la fecha de cada envío. Contestarán menos empresas de las que quisieras, y no sabrás cuál. Por eso conviene mantener a la vez las ofertas publicadas.',
        },
      ],
      action: {
        label: 'Escribir la carta para esa empresa',
        href: '/signup',
        note: 'Sale de tu experiencia confirmada. El plan gratuito incluye dos al mes, y las envías tú.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Autocandidatura o candidatura espontánea?',
      answer:
        'Es lo mismo. En algunos portales verás «candidatura espontánea» o «envíanos tu currículum».',
    },
    {
      question: '¿Qué día conviene enviarla?',
      answer: 'Un día laborable por la mañana. Importa más el motivo que la hora.',
    },
    {
      question: '¿Digo cuánto quiero cobrar?',
      answer: 'No en el primer correo. Si te piden una cifra, da un rango en bruto anual.',
    },
    {
      question: '¿Puedo escribir a dos personas de la misma empresa?',
      answer: 'Sí, si llevan áreas distintas. Dilo en el correo para que no se crucen.',
    },
  ],
  sources: [
    {
      id: 'pcsp',
      title: 'Plataforma de Contratación del Sector Público: licitaciones y adjudicaciones',
      publisher: 'Ministerio de Hacienda',
      url: 'https://contrataciondelestado.es/',
      date: '2026-12-21',
    },
  ],
  related: ['carta-de-presentacion', 'buscar-trabajo-en-linkedin', 'no-me-llaman-para-entrevistas'],
  queries: [
    'autocandidatura',
    'autocandidatura ejemplos',
    'autocandidatura por email ejemplo',
    'autocandidatura empleo',
  ],
};
