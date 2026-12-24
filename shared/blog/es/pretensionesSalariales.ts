import type { LocalizedGuide } from '../../guides/localized';

export const ES_PRETENSIONES_SALARIALES: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  translationOf: 'salary-expectations',
  slug: 'pretensiones-salariales-que-responder',
  title: 'Pretensiones salariales: qué responder, con ejemplos',
  description:
    'Cómo calcular tu rango, qué escribir en el formulario y qué decir en la entrevista cuando preguntan por tus pretensiones salariales, con ejemplos.',
  h1: 'Pretensiones salariales: qué responder sin perjudicarte',
  crumb: 'Pretensiones salariales',
  eyebrow: 'Salario',
  lead: 'La pregunta por las pretensiones salariales impone porque parece que una cifra equivocada te deja fuera. Con un rango preparado de antemano, la respuesta cabe en una frase.',
  short: {
    text: 'Busca cuánto se paga por ese puesto, zona y nivel, fija el mínimo que aceptarías y responde con un rango. Aclara si hablas de bruto o neto, anual o mensual, porque en España lo habitual es el bruto anual y en México el bruto o neto mensual. Añade que puedes ajustarlo según el paquete completo.',
    table: {
      caption: 'Qué responder en cada momento',
      head: ['Momento', 'Respuesta', 'Cuidado'],
      rows: [
        [
          'Formulario obligatorio',
          'Una cifra dentro de tu rango',
          'No pongas cero ni una cifra al azar',
        ],
        ['Primera llamada', 'Rango y periodo (anual o mensual)', 'Pregunta por los beneficios'],
        ['Final del proceso', 'Contraoferta con argumentos', 'Valora la oferta completa'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver qué ofertas encajan con tu perfil',
    href: '/signup',
    note: 'El servicio compara tu currículum con ofertas y muestra lo que falta.',
    signedIn: true,
  },
  sections: [
    {
      id: 'rango',
      title: 'Prepara tu rango antes de hablar',
      symptom: 'Decides la cifra en el momento y con nervios.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Reúne ofertas y estudios salariales del mismo puesto, zona y nivel, y apunta la fecha de cada fuente.',
            'Calcula cuánto necesitas para que el cambio merezca la pena.',
            'Fija tres cifras: mínima, esperada y buena.',
            'Anota qué más cuenta: beneficios sociales (en México, prestaciones), variable, teletrabajo.',
          ],
        },
      ],
    },
    {
      id: 'pais',
      title: 'España y México: aclara de qué hablas',
      symptom: 'Comparas cifras que no miden lo mismo.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España suele hablarse del salario bruto anual, que puede repartirse en doce o catorce pagas. En México es frecuente la cifra mensual, bruta o neta, además de aguinaldo y prestaciones. Di siempre qué periodo y qué concepto usas.',
        },
      ],
    },
    {
      id: 'frases',
      title: 'Frases para adaptar',
      symptom: 'Sabes la cifra, pero no cómo decirla.',
      blocks: [
        {
          kind: 'example',
          title: 'En el formulario o la primera llamada',
          text: 'Mi expectativa está entre [cifra] y [cifra] brutos anuales (en México: mensuales, brutos o netos). Puedo ajustarla según las funciones y las condiciones.',
          why: 'Da un rango, aclara el periodo y deja margen.',
        },
        {
          kind: 'example',
          title: 'Si prefieres oír antes su presupuesto',
          text: 'Me gustaría entender mejor el puesto. ¿Tenéis ya definida una banda salarial?',
          why: 'Devuelve la pregunta con cortesía. Si insisten, da tu rango.',
        },
      ],
      action: {
        label: 'Preparar el currículum para la oferta',
        href: '/signup',
        note: 'El servicio adapta currículum y carta con datos confirmados. Tú revisas y envías.',
        signedIn: true,
      },
    },
    {
      id: 'errores',
      title: 'Lo que suele jugar en contra',
      symptom: 'Contestas «según convenio» o «negociable» y nada más.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'No dar ninguna cifra cuando la piden.',
            'Usar tu sueldo actual como único argumento.',
            'Hablar de gastos personales.',
            'Aceptar antes de tener la oferta por escrito.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Qué pongo si el campo es obligatorio?',
      answer:
        'Una cifra realista de tu rango. Si hay espacio para comentarios, indica que es negociable según el paquete.',
    },
    {
      question: '¿Debo incluirlo en el currículum?',
      answer: 'Solo si la oferta lo pide.',
    },
    {
      question: '¿Y si mi rango supera el de la empresa?',
      answer:
        'Pregunta qué incluye el paquete y di tu mínimo. Si no hay acuerdo, es mejor saberlo pronto.',
    },
  ],
  sources: [],
  related: ['curriculum-ats', 'no-me-llaman-para-entrevistas'],
  queries: [
    'pretensiones salariales que responder',
    'pretensiones salariales ejemplos',
    'pretensiones salariales en bruto',
  ],
};
