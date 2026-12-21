import type { SiteContent } from './types';

/** B874: preguntas para lectores de España y Latinoamérica: sin referencias rusas. */
export const ES_FAQ_TOPICS: SiteContent['faq']['topics'] = [
  {
    title: 'Elegir el puesto',
    items: [
      {
        question: '¿Qué trabajo elijo si no sé por dónde seguir?',
        answer:
          'Parte de lo que ya has hecho. Sube tu currículum o describe tu trabajo y compara los puestos que encajan con él, en vez de mirar todo el mercado.',
      },
      {
        question: '¿Qué empleos encajan con mi experiencia?',
        answer:
          'Anota las tareas que resolviste y los resultados de los últimos tres a cinco años, no solo los nombres de los puestos. El mismo trabajo se llama distinto según la empresa, así que busca también por tareas.',
      },
      {
        question: '¿Cómo sé a qué nivel postularme?',
        answer:
          'Compara tus resultados con los requisitos de varios niveles. Si cumples la mayoría, ese es tu nivel. Si los cumples todos, quizá estés apuntando por debajo.',
      },
      {
        question: '¿Por qué no recibo ofertas de trabajo?',
        answer:
          'Revisa tres cosas, en este orden: si tu currículum usa las palabras de la oferta, si el nivel encaja y si tu expectativa salarial está por encima del rango.',
      },
    ],
  },
  {
    title: 'Currículum',
    items: [
      {
        question: '¿Cómo escribo un currículum?',
        answer:
          'Indica el puesto que buscas, luego tus tres a cinco mejores resultados con cifras, la experiencia en orden inverso y las competencias con las palabras de las ofertas. Una o dos páginas.',
      },
      {
        question: '¿Qué es un ATS y cómo lo supero?',
        answer:
          'Un sistema de seguimiento de candidatos (ATS) reúne las candidaturas y pasa los currículums a campos. Lo que más pesa es un diseño sencillo de una columna y las palabras de los requisitos.',
      },
      {
        question: '¿Pongo foto en el currículum?',
        answer:
          'Depende del país. En España y en buena parte de Latinoamérica es habitual pero opcional. En Estados Unidos y el Reino Unido no la incluyas.',
      },
      {
        question: '¿Puedo enviar el mismo currículum a todas partes?',
        answer:
          'Puedes, pero recibirás menos respuestas. Para cada oferta, sube arriba los resultados que responden a sus requisitos.',
      },
    ],
  },
  {
    title: 'Candidaturas',
    items: [
      {
        question: '¿Necesito carta de presentación?',
        answer:
          'Si la empresa la pide, sí. Si no, una breve igual ayuda: por qué este puesto, uno o dos resultados que encajan y que quieres hablar.',
      },
      {
        question: '¿Por qué nadie contesta mis candidaturas?',
        answer:
          'Los reclutadores leen deprisa. Si la primera pantalla no tiene las palabras de la oferta ni cifras, es poco probable que respondan. Además, algunas ofertas ya están cubiertas.',
      },
      {
        question: '¿Cuándo hago seguimiento?',
        answer: 'De cinco a siete días hábiles después de postularte, en pocas líneas y al grano.',
      },
    ],
  },
  {
    title: 'Entrevista y oferta',
    items: [
      {
        question: '¿Qué es el método STAR?',
        answer:
          'Una forma de responder preguntas sobre situaciones pasadas: situación, tarea, lo que hiciste y el resultado, mejor con una cifra.',
      },
      {
        question: '¿Cómo respondo a «háblame de ti»?',
        answer:
          'En un minuto más o menos: qué haces ahora, dos o tres resultados que importan para este puesto y por qué estás aquí.',
      },
      {
        question: '¿Se puede negociar una oferta?',
        answer:
          'Normalmente sí. Apóyate en los rangos del mercado y, si la tienes, en una segunda oferta. También se pueden hablar el bono, la fecha de inicio y los días en remoto.',
      },
    ],
  },
  {
    title: 'Sobre OpenQareer',
    items: [
      {
        question: '¿Qué incluye el plan gratuito?',
        answer:
          'Free no tiene límite de tiempo ni pide tarjeta: recomendaciones de puestos, compatibilidad para un puesto y 2 candidaturas al mes con currículum y carta adaptados.',
      },
      {
        question: '¿Quién envía las candidaturas?',
        answer:
          'Tú. OpenQareer prepara el currículum y la carta, y tú los revisas y los envías. La candidatura automática está prevista para Max y todavía no está disponible.',
      },
      {
        question: '¿Sabrá mi empresa que estoy buscando?',
        answer:
          'Tu perfil solo lo ves tú. Las empresas reciben únicamente las candidaturas que envías.',
      },
      {
        question: '¿La IA inventa experiencia?',
        answer:
          'No. Los currículums y las cartas se crean solo con datos de tu perfil, y puedes editar el texto antes de enviarlo.',
      },
      {
        question: '¿Pueden devolverme el dinero?',
        answer: 'Sí. Escribe a support@openqareer.com.',
      },
    ],
  },
];
