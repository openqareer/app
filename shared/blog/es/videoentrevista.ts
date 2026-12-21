import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_VIDEOENTREVISTA: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'videoentrevista',
  title: 'Videoentrevista: cómo prepararla y qué pasa con la grabación',
  description:
    'Cómo preparar una videoentrevista en directo o grabada, qué probar la tarde anterior, qué hacer si falla y qué puedes preguntar sobre tus datos en España.',
  h1: 'Videoentrevista: cómo prepararla y qué graban',
  crumb: 'Videoentrevista',
  eyebrow: 'Entrevista',
  lead: 'Hay dos tipos y se preparan distinto. En una te escucha una persona. En la otra hablas con un contador que baja de sesenta a cero.',
  short: {
    text: 'Pregunta si es en directo o grabada, cuánto dura y con qué programa. Haz una prueba la tarde anterior en el mismo sitio y a la misma hora. Pon la cámara a la altura de los ojos y la luz de frente. Si te van a grabar, en España y en la UE tienes derecho a saber quién guarda el vídeo, para qué y durante cuánto tiempo.',
    table: {
      caption: 'En directo o grabada',
      head: ['Aspecto', 'En directo', 'Grabada'],
      rows: [
        ['Quién escucha', 'Una o varias personas', 'Nadie en ese momento'],
        ['Repetir una respuesta', 'Puedes aclararla', 'Según el programa'],
        ['Tiempo por pregunta', 'Flexible', 'Fijo, a menudo uno o dos minutos'],
        ['Preguntas tuyas', 'Sí', 'No, escríbelas después'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Ensayar en voz alta antes de la real',
    href: '/signup',
    note: 'Puedes practicar con una entrevista simulada por IA si tienes un plan de pago. No adivina el resultado.',
    signedIn: true,
  },
  sections: [
    {
      id: 'tarde',
      title: 'La tarde anterior',
      symptom: 'El programa pide una actualización a dos minutos de empezar.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Prueba de diez minutos',
          items: [
            'Abre el enlace en el mismo ordenador que vas a usar.',
            'Comprueba cámara, micrófono y permisos del navegador.',
            'Mira qué se ve detrás de ti.',
            'Graba treinta segundos y escúchate.',
            'Deja el cargador y el teléfono a mano, en silencio.',
            'Avisa en casa de la hora.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si no tienes un sitio tranquilo, pregunta en la biblioteca del barrio. Muchas tienen salas pequeñas que se reservan.',
        },
      ],
    },
    {
      id: 'imagen',
      title: 'Cámara, luz y mirada',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sube el portátil con unos libros hasta que la cámara quede a la altura de los ojos. Siéntate mirando a la ventana, no de espaldas a ella. Un micrófono de auriculares normales suena mejor que el del portátil.',
        },
        {
          kind: 'paragraph',
          text: 'Mirar a la cámara todo el rato es agotador y no hace falta. Mírala al empezar y al terminar cada respuesta. El resto del tiempo mira a la persona.',
        },
      ],
    },
    {
      id: 'grabada',
      title: 'La entrevista grabada',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La dificultad es que nadie asiente. Prepara el principio de cada respuesta y deja el resto a tu manera.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Usa el tiempo de lectura para elegir un caso, no para escribir.',
            'Empieza por el resultado: «Conseguimos abrir la tienda en nueve días».',
            'Cuenta qué hiciste tú, en dos frases.',
            'Cierra y calla. No rellenes los segundos que sobran.',
          ],
        },
        {
          kind: 'example',
          title: 'Respuesta de un minuto',
          text: 'Pregunta: háblanos de un problema que resolvieras.\n\nAbrimos la tienda de Gijón en nueve días en lugar de quince. El mobiliario llegó tarde, así que cambié el orden: primero almacén y cajas, después escaparate. Llamé cada tarde al transportista y monté con dos compañeras las estanterías que ya teníamos. El día de la apertura faltaba un expositor, y nadie lo notó.',
          why: 'El resultado va delante. Si el contador corta el final, lo importante ya está dicho.',
        },
        {
          kind: 'compare',
          weak: 'Bueno, pues, a ver, yo creo que soy una persona que resuelve.',
          strong: 'Abrimos la tienda en nueve días en lugar de quince.',
        },
        {
          kind: 'paragraph',
          text: 'No leas de la pantalla. Se nota en los ojos y en el tono. Una hoja con tres palabras pegada junto a la cámara es suficiente.',
        },
      ],
    },
    {
      id: 'fallo',
      title: 'Cuando algo falla',
      symptom: 'Se congela la imagen en mitad de tu mejor respuesta.',
      blocks: [
        {
          kind: 'example',
          title: 'Mensaje en ese momento',
          text: 'Hola, Teo. Se me ha cortado la conexión. Vuelvo a entrar por el mismo enlace en un minuto. Si no funciona, estoy en el 600 000 000.',
          why: 'Lo tienes escrito desde antes y solo pulsas enviar.',
        },
        {
          kind: 'paragraph',
          text: 'Pide el teléfono de contacto cuando te confirmen la cita. En una grabada, haz una captura del error con la hora y escribe a la empresa ese mismo día para pedir otro intento.',
        },
      ],
    },
    {
      id: 'datos',
      title: 'Qué pasa con tu imagen',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tu cara y tu voz son datos personales. La Agencia Española de Protección de Datos explica que la selección no necesita tu consentimiento general, pero la empresa debe informarte del tratamiento y pedir solo lo pertinente.',
          sourceIds: ['aepd'],
        },
        {
          kind: 'paragraph',
          text: 'En España, si no te contratan, conservar tus datos para otras vacantes necesita tu consentimiento o un interés legítimo que puedan justificar. Si no, deben suprimirlos.',
          sourceIds: ['aepd'],
        },
        {
          kind: 'example',
          title: 'Pregunta antes de grabar',
          text: 'Buenos días. Antes de hacer la entrevista grabada, ¿me podéis indicar quién verá el vídeo, cuánto tiempo se conserva y si lo analiza algún sistema automático? Gracias, Irene.',
          why: 'Tres preguntas que la empresa debería poder contestar sin buscar mucho.',
        },
        {
          kind: 'paragraph',
          text: 'El Reglamento europeo te da derecho a acceder a tus datos y a pedir su supresión, y pone límites a las decisiones basadas solo en un tratamiento automático. Si no responden, puedes reclamar ante la Agencia.',
          sourceIds: ['rgpd'],
        },
        {
          kind: 'paragraph',
          text: 'Grabar tú a la otra persona sin avisar tampoco es buena idea. Toma notas, como en cualquier reunión.',
        },
      ],
      action: {
        label: 'Preparar los casos que vas a contar',
        href: '/signup',
        note: 'El asesor con IA te pregunta por situaciones de tu trabajo y ordena los hechos contigo.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Puedo pedir que sea presencial o en directo?',
      answer:
        'Puedes preguntarlo, sobre todo si tienes una dificultad auditiva, de habla o de conexión. Explica qué necesitas.',
    },
    {
      question: '¿Qué ropa me pongo?',
      answer: 'La misma que llevarías en persona, entera. Evita rayas finas, que vibran en cámara.',
    },
    {
      question: '¿Uso fondo virtual?',
      answer: 'Mejor una pared lisa. Los fondos recortan las manos y el pelo.',
    },
    {
      question: '¿Puedo tener el currículum delante?',
      answer: 'Sí, al lado de la pantalla. Míralo para una fecha, no para leer.',
    },
  ],
  sources: [
    {
      id: 'aepd',
      title: 'La protección de datos en las relaciones laborales',
      publisher: 'Agencia Española de Protección de Datos',
      url: 'https://www.aepd.es/guias/la-proteccion-de-datos-en-las-relaciones-laborales.pdf',
      date: '2026-12-21',
    },
    {
      id: 'rgpd',
      title: 'Reglamento (UE) 2016/679, artículos 13, 15, 17 y 22',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807',
      date: '2026-12-21',
    },
  ],
  related: [
    'preguntas-entrevista-de-trabajo',
    'puntos-fuertes-y-debiles',
    'seguimiento-entrevista',
  ],
  queries: [
    'video entrevista de trabajo',
    'video entrevista de trabajo preguntas y respuestas',
    'video entrevista de trabajo ejemplo',
    'entrevista de trabajo online',
  ],
};
