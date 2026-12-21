import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_OFERTAS_FALSAS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'ofertas-de-empleo-falsas',
  title: 'Ofertas de empleo falsas: cómo comprobarlas en minutos',
  description:
    'Señales de una oferta de empleo falsa, cómo comprobar la empresa antes de responder y qué hacer si ya has enviado el DNI o dinero. Teléfono 017.',
  h1: 'Ofertas de empleo falsas: cómo comprobarlas antes de responder',
  crumb: 'Ofertas falsas',
  eyebrow: 'Seguridad',
  lead: 'Las estafas de empleo copian logotipos reales y escriben sin faltas. Lo que las delata es lo que piden y en qué momento lo piden.',
  short: {
    text: 'No pagues nada por conseguir un trabajo y no mandes el DNI ni la cuenta bancaria antes de tener un contrato que puedas leer. Busca la vacante en la web oficial de la empresa y llama a un teléfono que hayas encontrado tú, no al que viene en el mensaje. Si dudas, el 017 de INCIBE atiende gratis en toda España.',
    table: {
      caption: 'Lo que piden y lo que significa',
      head: ['Te piden', 'Por qué es mala señal', 'Qué hacer'],
      rows: [
        [
          'Dinero por material, curso o trámites',
          'Un empleo no se paga por adelantado',
          'No pagar y cortar',
        ],
        [
          'Foto del DNI antes de la entrevista',
          'Sirve para suplantarte',
          'Enseñarlo solo al firmar',
        ],
        [
          'Recibir y reenviar dinero',
          'Puede ser blanqueo, y el titular eres tú',
          'Rechazar siempre',
        ],
        [
          'Tareas por Telegram con recargas',
          'Acabas pagando para cobrar',
          'Salir y guardar capturas',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Buscar ofertas que encajen con tu experiencia',
    href: '/signup',
    note: 'Cada vacante muestra la empresa y la fuente. Eso ayuda a comprobarla, pero no es una garantía.',
    signedIn: true,
  },
  sections: [
    {
      id: 'senales',
      title: 'Las señales que casi nunca fallan',
      symptom: 'Llega una oferta por WhatsApp de una empresa a la que no escribiste.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'INCIBE describe un patrón repetido: la oferta llega sin proceso de selección previo, con un mensaje poco personalizado, y pronto pide datos bancarios o personales. Otras veces dicen que ya estás contratado y reclaman un adelanto por materiales o por el alta en la Seguridad Social.',
          sourceIds: ['falsas'],
        },
        {
          kind: 'paragraph',
          text: 'Del alta en la Seguridad Social se encarga la empresa y no te cuesta nada. Si alguien te pide dinero para tramitarla, ya tienes la respuesta.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Sueldo muy por encima de lo que pagan otros por un trabajo sin requisitos.',
            'Prisa: hay que decidir hoy porque quedan dos plazas.',
            'Correo gratuito para una empresa que tiene web propia.',
            'Entrevista solo por chat, sin voz ni vídeo.',
          ],
        },
      ],
    },
    {
      id: 'comprobar',
      title: 'Cinco minutos de comprobación',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escribe tú el nombre de la empresa en el buscador y entra en su web. No uses el enlace del mensaje.',
            'Mira si la vacante está en su página de empleo.',
            'Llama al teléfono de esa web y pregunta por la persona que te ha escrito.',
            'Compara el dominio del correo letra por letra con el de la web.',
            'Busca el nombre de la empresa junto a la palabra «estafa».',
          ],
        },
        {
          kind: 'example',
          title: 'Mensaje para pedir pruebas',
          text: 'Hola, gracias por escribirme. Antes de enviar documentación necesito el nombre completo de la empresa, su CIF y el enlace a la vacante en la web corporativa. En cuanto lo compruebe, os contesto.',
          why: 'Una empresa real lo manda en un minuto. Quien estafa se enfada, insiste o desaparece.',
        },
        {
          kind: 'paragraph',
          text: 'Que la empresa exista no basta. En mayo de 2026 INCIBE contó un caso en el que usaban el nombre de una sociedad inactiva para publicar vacantes y pedir pagos.',
          sourceIds: ['inactiva'],
        },
      ],
    },
    {
      id: 'victima',
      title: 'Si ya has pagado o enviado documentos',
      symptom: 'Te das cuenta tarde y te da vergüenza contarlo.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Actúa el mismo día. INCIBE recomienda este orden:',
          sourceIds: ['inactiva'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Corta la comunicación y no hagas ningún pago más.',
            'Guarda conversaciones, anuncios, perfiles y justificantes.',
            'Denuncia ante la Policía Nacional o la Guardia Civil.',
            'Llama al banco con la copia de la denuncia y revisa los movimientos.',
            'Avisa a la web donde viste el anuncio para que lo retiren.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si enviaste el DNI, el riesgo es que pidan un crédito a tu nombre. Puedes consultar los préstamos que figuran a tu nombre en la CIRBE, el registro del Banco de España. INCIBE lo aconseja cuando ha habido entrega de documentos.',
          sourceIds: ['falsas'],
        },
        {
          kind: 'paragraph',
          text: 'Para hablar con alguien, marca el 017. Es gratuito y confidencial, y también responde por WhatsApp en el 900 116 117.',
          sourceIds: ['falsas'],
        },
      ],
    },
    {
      id: 'limpia',
      title: 'Qué datos sí puedes compartir y cuándo',
      blocks: [
        {
          kind: 'table',
          caption: 'Cada dato, a su tiempo',
          head: ['Momento', 'Normal', 'Todavía no'],
          rows: [
            [
              'Candidatura',
              'Nombre, teléfono, correo, ciudad',
              'DNI, dirección completa, fecha de nacimiento',
            ],
            ['Entrevista', 'Referencias, títulos', 'Número de cuenta'],
            [
              'Firma del contrato',
              'DNI, número de la Seguridad Social, cuenta',
              'Claves o códigos que llegan por SMS',
            ],
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Es normal que pidan el número de la Seguridad Social?',
      answer:
        'Sí, cuando ya hay contrato, porque la empresa lo necesita para darte de alta. Antes de eso no hace falta.',
    },
    {
      question: '¿Una oferta publicada en un portal conocido es segura?',
      answer:
        'Es más probable, pero no seguro. Los portales retiran anuncios falsos cuando los detectan, y mientras tanto siguen visibles. Haz la misma comprobación.',
    },
    {
      question: '¿Me pueden cobrar por un curso obligatorio previo?',
      answer:
        'Desconfía. Si la formación es necesaria para el puesto, pregunta por qué no la paga la empresa y pide el programa y el contrato por escrito antes de decidir.',
    },
    {
      question: '¿Y si vivo en México, Colombia o Argentina?',
      answer:
        'Las señales son las mismas, pero el 017 solo sirve en España. Denuncia ante la policía o la fiscalía de tu país y avisa a tu banco.',
    },
  ],
  sources: [
    {
      id: 'falsas',
      title: 'Falsas ofertas de empleo',
      publisher: 'INCIBE',
      url: 'https://www.incibe.es/ciudadania/falsas-ofertas-empleo',
      date: '2026-12-21',
    },
    {
      id: 'inactiva',
      title: 'Suplantan una empresa inactiva para difundir ofertas de empleo fraudulentas',
      publisher: 'INCIBE',
      url: 'https://www.incibe.es/linea-de-ayuda-en-ciberseguridad/casos-reales/suplantan-una-empresa-inactiva-para-difundir-ofertas-de-empleo-fraudulentas',
      date: '2026-12-21',
    },
  ],
  related: [
    'infojobs-como-funciona',
    'buscar-trabajo-en-linkedin',
    'no-me-llaman-para-entrevistas',
  ],
  queries: [
    'ofertas de empleo falsas',
    'ofertas de empleo falsas en linkedin',
    'como detectar ofertas de empleo falsas',
    'falsas ofertas de empleo incibe',
  ],
};
