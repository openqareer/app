import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Normas en vigor desde el 19 de noviembre de 2026. Fuentes comprobadas el 21/12/2026. */
export const ES_TRANSPARENCIA_SALARIAL: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'transparencia-salarial',
  title: 'Transparencia salarial en España: qué puedes preguntar ya',
  description:
    'Qué cambió en España el 19 de noviembre de 2026 con la transparencia salarial: sueldo en las ofertas, preguntas prohibidas y cómo pedir los datos de tu empresa.',
  h1: 'Transparencia salarial: qué puedes preguntar sobre el sueldo',
  crumb: 'Transparencia salarial',
  eyebrow: 'Salario',
  lead: 'Desde noviembre de 2026 el sueldo ya no es un secreto que descubres en la tercera entrevista. Si trabajas, también puedes pedir por escrito lo que cobran de media quienes hacen tu mismo trabajo.',
  short: {
    text: 'En España, el Real Decreto-ley 39/2026 está en vigor desde el 19 de noviembre de 2026. Las ofertas deben incluir la retribución inicial y el convenio. No pueden preguntarte cuánto cobras o cobrabas. Dentro de la empresa puedes solicitar, una vez al año, tu retribución y la media de tu grupo separada por sexo, y tienen dos meses para contestar.',
    table: {
      caption: 'Lo que cambia según tu situación',
      head: ['Situación', 'Tu derecho'],
      rows: [
        ['Lees una oferta', 'Ver la retribución inicial y el convenio'],
        ['Estás en una entrevista', 'No contestar cuánto ganas'],
        ['Trabajas en la empresa', 'Pedir medias de tu grupo por sexo'],
        ['Ya te has ido', 'Pedirlas durante un año desde el cese'],
        ['Quieres contar tu sueldo', 'Nadie puede prohibírtelo'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver ofertas de tu perfil y comparar',
    href: '/signup',
    note: 'Las vacantes se ordenan por encaje con tu experiencia. Si el sueldo aparece en el anuncio, lo ves en la ficha.',
    signedIn: true,
  },
  sections: [
    {
      id: 'ofertas',
      title: 'Antes de entrar',
      symptom: 'El anuncio dice «salario según valía».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La Ley de Empleo española exige ahora que la oferta incluya la retribución inicial del puesto, basada en criterios objetivos, y el convenio que se aplica. «Según valía» no cumple con eso.',
          sourceIds: ['empleo'],
        },
        {
          kind: 'example',
          title: 'Mensaje para pedir la cifra',
          text: 'Buenos días, Marcos:\n\nMe interesa la vacante de técnico de prevención. En el anuncio no aparecen la retribución inicial ni el convenio. ¿Me los podéis indicar antes de fijar la entrevista?\n\nGracias,\nSonia Vidal',
          why: 'Pregunta por los dos datos que la ley obliga a dar. No hace falta citar el artículo.',
        },
        {
          kind: 'paragraph',
          text: 'No facilitar esa información antes del contrato figura como infracción en la ley de sanciones laborales. Aun así, en un proceso que te interesa suele ser más útil preguntar primero y denunciar solo si se niegan.',
          sourceIds: ['rdl'],
        },
      ],
    },
    {
      id: 'historial',
      title: 'La pregunta que ya no toca',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ni la empresa ni una consultora o portal que intervenga puede preguntarte por tu historial retributivo, en el trabajo actual o en los anteriores. Sí pueden preguntar qué esperas cobrar. Son dos preguntas distintas, y conviene tener lista la respuesta a la segunda.',
          sourceIds: ['empleo'],
        },
        {
          kind: 'compare',
          weak: 'Ahora cobro 24.000, pero me gustaría algo más.',
          strong: 'Para este puesto busco entre 28.000 y 30.000 brutos al año.',
        },
        {
          kind: 'paragraph',
          text: 'La norma prohíbe preguntar, no contar. Si dar tu sueldo te favorece, puedes hacerlo.',
        },
      ],
    },
    {
      id: 'empresa',
      title: 'Pedir los datos en tu empresa',
      symptom: 'Sospechas que tu compañero cobra más por lo mismo.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Puedes solicitar información sobre tu retribución y sobre la media de quienes hacen el mismo trabajo o uno de igual valor. Te la dan por escrito, separada por sexo, en términos anuales y por hora, con el salario base y cada complemento aparte. Son medias, no el sueldo de una persona concreta.',
          sourceIds: ['rdl'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escribe a Recursos Humanos o pide a tu representación legal que lo haga.',
            'Guarda la fecha de recepción. Desde ahí tienen dos meses como máximo.',
            'Si falta algo o no cuadra, pide aclaraciones. Deben responder de forma motivada en quince días.',
            'Repite al año siguiente, o antes si hay un cambio que lo justifique.',
          ],
        },
        {
          kind: 'example',
          title: 'Solicitud a Recursos Humanos',
          text: 'Asunto: Solicitud de información retributiva\n\nSolicito por escrito mi retribución individual y la retribución media, por sexo, de las personas de mi grupo que realizan el mismo trabajo o uno de igual valor, en términos anuales y por hora, con el desglose de salario base y complementos.\n\nPuesto: analista de laboratorio. Grupo profesional: 3.\n\nRuego confirmación de la fecha de recepción.\n\nPilar Otero',
          why: 'Nombra puesto, grupo y desglose. Con eso no pueden contestar con una cifra suelta.',
        },
        {
          kind: 'paragraph',
          text: 'La empresa puede pedirte que uses los datos de otras personas solo para defender la igualdad de retribución. No los publiques. Tu propio sueldo sí puedes contarlo: una cláusula que lo prohíba es nula.',
          sourceIds: ['et'],
        },
      ],
    },
    {
      id: 'leer',
      title: 'Cómo leer la respuesta',
      blocks: [
        {
          kind: 'table',
          caption: 'Ejemplo con cifras inventadas',
          head: ['Concepto', 'Mujeres, media anual', 'Hombres, media anual'],
          rows: [
            ['Salario base', '23.100 €', '23.100 €'],
            ['Complemento de puesto', '1.200 €', '2.050 €'],
            ['Total', '24.300 €', '25.150 €'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Aquí el salario base coincide y la diferencia está en el complemento. La pregunta útil es quién lo cobra y con qué criterio. Una diferencia puede tener una razón objetiva, como la antigüedad o los turnos, y la empresa debe poder explicarla.',
        },
        {
          kind: 'paragraph',
          text: 'Para reclamar por discriminación retributiva el plazo es de tres años. Antes de dar ese paso habla con tu sindicato o con un abogado laboralista.',
          sourceIds: ['et'],
        },
      ],
    },
    {
      id: 'calendario',
      title: 'Qué está en vigor y qué queda',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La directiva europea 2023/970 daba a los Estados hasta el 7 de junio de 2026. España la aplicó con retraso, mediante el real decreto-ley publicado en noviembre.',
          sourceIds: ['dir'],
        },
        {
          kind: 'paragraph',
          text: 'Un real decreto-ley necesita el visto bueno del Congreso para seguir en vigor. Lo tiene: la Diputación Permanente lo convalidó el 26 de noviembre de 2026.',
          sourceIds: ['conv'],
        },
        {
          kind: 'paragraph',
          text: 'Las empresas de 50 o más personas tienen además que informar de su brecha: cada año si llegan a 250 y cada tres años si están por debajo. La primera vez es antes del 8 de junio de 2027 para las de 150 o más y antes del 8 de junio de 2031 para las de 50 a 149.',
          sourceIds: ['rdl'],
        },
        {
          kind: 'paragraph',
          text: 'Este resumen recoge el texto del BOE consultado en diciembre de 2026. Puede haber cambios posteriores, así que mira la versión consolidada antes de citar un artículo.',
        },
      ],
      action: {
        label: 'Preparar la cifra que vas a pedir',
        href: '/signup',
        note: 'La ayuda para negociar la oferta está incluida en los planes Pro y Max. Tú decides qué dices y cuándo.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Se aplica a empresas pequeñas?',
      answer:
        'Las reglas sobre ofertas y preguntas no distinguen tamaño. El informe de brecha a la Administración empieza en 50 personas.',
    },
    {
      question: '¿Puede la oferta dar una horquilla?',
      answer:
        'La ley habla de retribución inicial basada en criterios objetivos. Si te dan un rango muy ancho, pregunta en qué punto entraría alguien con tu experiencia.',
    },
    {
      question: '¿Pueden castigarme por preguntar?',
      answer:
        'Un trato desfavorable como reacción a una reclamación en la empresa figura como infracción muy grave. Guarda tus correos.',
    },
    {
      question: '¿Vale para funcionarios?',
      answer:
        'El Estatuto de los Trabajadores regula a personal laboral. En la función pública las retribuciones se publican en las tablas de cada administración.',
    },
  ],
  sources: [
    {
      id: 'rdl',
      title: 'Real Decreto-ley 39/2026, de 17 de noviembre',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-24121',
      date: '2026-12-21',
    },
    {
      id: 'empleo',
      title: 'Ley 3/2023 de Empleo, artículo 5 g)',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-5365',
      date: '2026-12-21',
    },
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 28 y 59',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
    {
      id: 'dir',
      title: 'Directiva (UE) 2023/970 sobre transparencia retributiva',
      publisher: 'EUR-Lex',
      url: 'https://eur-lex.europa.eu/eli/dir/2023/970/oj?locale=es',
      date: '2026-12-21',
    },
    {
      id: 'conv',
      title: 'Resolución de 26 de noviembre de 2026: convalidación del Real Decreto-ley 39/2026',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-25022',
      date: '2026-12-21',
    },
  ],
  related: [
    'negociar-salario-oferta',
    'pretensiones-salariales-que-responder',
    'preguntas-al-entrevistador',
  ],
  queries: [
    'transparencia salarial 2026',
    'transparencia salarial españa',
    'transparencia salarial ley',
    'transparencia salarial cuando entra en vigor',
  ],
};
