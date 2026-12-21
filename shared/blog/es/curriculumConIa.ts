import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_CURRICULUM_CON_IA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'curriculum-con-ia',
  title: 'Currículum con IA: qué delegar y qué escribir tú mismo',
  description:
    'Cómo hacer un currículum con IA sin que suene a plantilla: qué tareas delegar, instrucciones para copiar, qué datos no subir y cómo revisar el texto.',
  h1: 'Currículum con IA: qué delegar y qué escribir tú',
  crumb: 'Currículum con IA',
  eyebrow: 'Currículum',
  lead: 'Una IA ordena, acorta y detecta huecos muy bien. Lo que no puede saber es qué hiciste, y si no se lo cuentas, lo rellena.',
  short: {
    text: 'Úsala para comparar tu currículum con la oferta, acortar frases y encontrar lo que falta. Los hechos, las cifras y las fechas ponlos tú. Antes de pegar el texto, quita teléfono, dirección y DNI. Al terminar, léelo en voz alta: si una frase no podrías defenderla en una entrevista, bórrala.',
    table: {
      caption: 'Qué dejarle y qué no',
      head: ['Tarea', 'Quién', 'Por qué'],
      rows: [
        ['Comparar con la oferta', 'IA', 'Encuentra rápido lo que falta'],
        ['Acortar y ordenar', 'IA', 'Es edición, no información'],
        ['Cifras y resultados', 'Tú', 'Si faltan, tiende a inventarlos'],
        ['Nivel de idiomas y programas', 'Tú', 'Te lo comprobarán'],
        ['Última lectura', 'Tú', 'Reconoces lo que no dirías así'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Hacer una versión para una oferta concreta',
    href: '/signup',
    note: 'Trabaja con datos de tu currículum que tú confirmas, y revisas cada cambio antes de usarlo.',
    signedIn: true,
  },
  sections: [
    {
      id: 'datos',
      title: 'Primero, los hechos en bruto',
      symptom: 'Le pides «hazme un currículum de administrativo» y sale el de cualquiera.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escribe una lista desordenada de lo que hiciste en cada puesto. Con números si los recuerdas, y con un «no lo sé» si no.',
        },
        {
          kind: 'example',
          title: 'Notas de partida',
          text: 'Gestoría en Murcia, 2021 a 2025. Unas 60 empresas. Nóminas con A3. Cambié el archivo de papel a carpetas compartidas. Formé a dos personas en prácticas. Los cierres de mes pasaron de cuatro días a dos y medio.',
          why: 'Con esto la IA solo tiene que redactar. No le queda hueco que rellenar.',
        },
      ],
    },
    {
      id: 'instrucciones',
      title: 'Tres instrucciones que puedes copiar',
      blocks: [
        {
          kind: 'example',
          title: 'Para comparar',
          text: 'Te paso una oferta y mi currículum. Haz una tabla con cada requisito, si aparece en mi currículum y en qué frase. Si no aparece, escribe «no consta». No propongas texto todavía.',
          why: 'Separar el análisis de la redacción evita que añada experiencia para quedar bien.',
        },
        {
          kind: 'example',
          title: 'Para redactar',
          text: 'Reescribe estas notas en cuatro viñetas de una línea. Empieza por un verbo en pasado. Usa solo los datos que te doy y marca con [¿?] lo que necesites saber.',
          why: 'Los corchetes te obligan a contestar en vez de aceptar una invención.',
        },
        {
          kind: 'example',
          title: 'Para recortar',
          text: 'Quita adjetivos, repeticiones y cualquier frase que valdría para otra persona del mismo sector.',
          why: 'Lo que queda es lo que te distingue.',
        },
      ],
    },
    {
      id: 'suena',
      title: 'Cómo quitar el tono de plantilla',
      symptom: 'El texto es correcto y podría ser de otro.',
      blocks: [
        {
          kind: 'compare',
          weak: 'Profesional altamente motivado con sólida experiencia en gestión administrativa y orientación a resultados.',
          strong:
            'Administrativa contable. Llevo nóminas e impuestos de 60 pymes con A3 y cierro el mes en dos días y medio.',
        },
        {
          kind: 'checklist',
          title: 'Repasa antes de guardar',
          items: [
            '¿Cada cifra es tuya y sabes de dónde sale?',
            '¿Los nombres de puestos y fechas coinciden con tu vida laboral?',
            '¿Hay palabras que nunca usarías hablando?',
            '¿Se entiende sin conocer la empresa?',
          ],
        },
      ],
    },
    {
      id: 'privacidad',
      title: 'Qué no deberías pegar en el chat',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La Agencia Española de Protección de Datos aconseja no compartir con estas herramientas datos como nombre completo, dirección, teléfono o DNI. Para mejorar un currículum no hacen falta: pon «Nombre» y completa los datos en el archivo final.',
          sourceIds: ['aepd'],
        },
        {
          kind: 'paragraph',
          text: 'En las cuentas personales de ChatGPT el uso de tus conversaciones para mejorar el modelo viene activado. Se apaga en Configuración, Controles de datos, «Mejorar el modelo para todos». Los chats temporales no se usan para eso, aunque pueden conservarse hasta 30 días por seguridad.',
          sourceIds: ['openai'],
        },
        {
          kind: 'paragraph',
          text: 'Tampoco subas documentos de tu empresa, nombres de clientes ni sueldos de otros. Eso no es tuyo.',
        },
      ],
    },
    {
      id: 'diseno',
      title: 'El diseño, después',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Las herramientas que generan plantillas dan resultados bonitos con columnas, iconos y barras de nivel. Un sistema de selección puede leerlas mal. Haz primero el texto, compruébalo en un documento sencillo y decide el aspecto al final.',
        },
        {
          kind: 'links',
          items: [{ label: 'Prueba si tu archivo se puede leer', href: '/es/blog/curriculum-ats' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Se nota que un currículum está hecho con IA?',
      answer:
        'Se nota cuando es genérico. Si cada línea lleva un dato tuyo, da igual qué herramienta te ayudó a ordenarla.',
    },
    {
      question: '¿Tengo que avisar de que he usado IA?',
      answer:
        'Salvo que la oferta lo pregunte, no es habitual. Lo importante es que todo sea cierto y que puedas explicarlo.',
    },
    {
      question: '¿Puede traducirlo a otro idioma?',
      answer:
        'Sirve como borrador. Haz que lo revise alguien que trabaje en ese idioma, sobre todo los nombres de puestos y títulos.',
    },
    {
      question: '¿Es mejor una herramienta de pago?',
      answer:
        'Para comparar y acortar, una gratuita basta. Lo que mejora el resultado es la lista de hechos que le das.',
    },
  ],
  sources: [
    {
      id: 'aepd',
      title:
        'La AEPD publica un decálogo con recomendaciones para proteger la privacidad al usar herramientas de IA',
      publisher: 'Agencia Española de Protección de Datos',
      url: 'https://www.aepd.es/prensa-y-comunicacion/notas-de-prensa/aepd-publica-decalogo-recomendaciones-proteger-privacidad-al-usar-ia',
      date: '2026-12-21',
    },
    {
      id: 'openai',
      title: 'Controles de datos en ChatGPT',
      publisher: 'OpenAI',
      url: 'https://help.openai.com/es-es/articles/7730893-data-controls-in-chatgpt',
      date: '2026-12-21',
    },
  ],
  related: ['curriculum-ats', 'carta-de-presentacion', 'no-me-llaman-para-entrevistas'],
  queries: [
    'curriculum con ia',
    'mejorar curriculum con ia',
    'chatgpt curriculum prompt',
    'crear curriculum con ia',
  ],
};
