import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: México. Fuentes comprobadas el 21/12/2026. */
export const ES_RENUNCIA_MEXICO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'carta-de-renuncia-mexico',
  title: 'Carta de renuncia voluntaria en México: formato y finiquito',
  description:
    'Formato de carta de renuncia voluntaria para México, qué te deben pagar en el finiquito, cuándo hay prima de antigüedad y qué no firmar en blanco.',
  h1: 'Carta de renuncia voluntaria en México',
  crumb: 'Renuncia en México',
  eyebrow: 'México',
  lead: 'La carta de renuncia voluntaria cabe en cinco líneas. Lo delicado es lo que firmas junto con ella y lo que te pagan después.',
  short: {
    text: 'Escribe tu nombre, tu puesto, la fecha del último día y tu firma. Entrega dos copias y quédate con una sellada. En México, aunque renuncies, te corresponden los días trabajados y la parte proporcional de aguinaldo, vacaciones y prima vacacional. La prima de antigüedad solo entra si tienes 15 años o más en la empresa. Si te presionan para renunciar, no firmes y llama a la PROFEDET.',
    table: {
      caption: 'Qué te toca al renunciar en México',
      head: ['Concepto', '¿Te corresponde?'],
      rows: [
        ['Días trabajados sin pagar', 'Sí'],
        ['Aguinaldo proporcional', 'Sí'],
        ['Vacaciones y prima vacacional pendientes', 'Sí'],
        ['Prima de antigüedad', 'Solo con 15 años o más'],
        ['Indemnización de tres meses', 'No, es para despido injustificado'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Buscar trabajo antes de renunciar',
    href: '/signup',
    note: 'Compara vacantes con tu experiencia. Ninguna candidatura sale sin que tú pulses enviar.',
    signedIn: true,
  },
  sections: [
    {
      id: 'formato',
      title: 'Formato de la carta',
      symptom: 'Tu jefe te pide «una renuncia sencilla» para hoy.',
      blocks: [
        {
          kind: 'example',
          title: 'Carta de renuncia sencilla',
          text: 'Monterrey, Nuevo León, a 11 de enero de 2027\n\nLic. Patricia Garza Treviño\nRecursos Humanos, Empaques del Norte, S.A. de C.V.\n\nPor este medio presento mi renuncia voluntaria al puesto de auxiliar contable, que ocupo desde el 3 de agosto de 2021. Mi último día de trabajo será el 29 de enero de 2027.\n\nSolicito que se prepare el pago de las prestaciones que me corresponden a esa fecha.\n\nAtentamente,\nMiguel Ángel Robles Luna\nFirma',
          why: 'Puesto, antigüedad, último día y petición de pago. No agradece de más ni renuncia a derechos.',
        },
        {
          kind: 'paragraph',
          text: 'Puedes agregar una línea de agradecimiento si te nace. No escribas que «no se me adeuda cantidad alguna»: eso se firma, si acaso, después de cobrar.',
        },
        {
          kind: 'compare',
          weak: 'Renuncio con carácter de irrevocable y sin reserva de acción alguna.',
          strong: 'Solicito el pago de las prestaciones que me corresponden.',
        },
      ],
    },
    {
      id: 'aviso',
      title: '¿Hay que avisar con 15 días?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es una costumbre extendida y ayuda a salir bien, pero la Ley Federal del Trabajo no te obliga a dar quince días para renunciar a un contrato por tiempo indeterminado. Revisa si tu contrato pactó algo y, si puedes, deja tiempo para entregar pendientes.',
          sourceIds: ['lft'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Decide la fecha y revisa cuándo te pagan bonos o vales.',
            'Habla primero con tu jefe directo.',
            'Entrega la carta por duplicado y pide sello o firma de recibido.',
            'Haz una lista de equipo, claves y pendientes que entregas.',
            'Guarda recibos de nómina y constancias antes de perder el acceso.',
          ],
        },
      ],
    },
    {
      id: 'finiquito',
      title: 'Revisar el finiquito',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El aguinaldo mínimo es de 15 días de salario al año. Las vacaciones son al menos 12 días al cumplir el primer año y suben con la antigüedad, con una prima vacacional mínima del 25 por ciento. Tu contrato puede dar más.',
          sourceIds: ['lft'],
        },
        {
          kind: 'table',
          caption: 'Ejemplo de aguinaldo proporcional',
          head: ['Dato', 'Valor'],
          rows: [
            ['Salario diario', '500 pesos'],
            ['Días trabajados en el año', '73'],
            ['Parte del año', '73 / 365 = 0.2'],
            ['Aguinaldo mínimo anual', '15 días'],
            ['Le toca', '15 × 0.2 × 500 = 1,500 pesos'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Es una cuenta de ejemplo, antes de impuestos. Haz lo mismo con las vacaciones no tomadas y su prima.',
        },
        {
          kind: 'paragraph',
          text: 'La prima de antigüedad equivale a 12 días por año trabajado. En una renuncia solo se paga a partir de los 15 años de servicio.',
          sourceIds: ['prima'],
        },
      ],
    },
    {
      id: 'presion',
      title: 'Si te piden que renuncies',
      symptom: '«Firma aquí y te damos una buena carta de recomendación».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Una renuncia firmada bajo presión le ahorra a la empresa la indemnización por despido. Si quieren que te vayas, pide que te lo comuniquen ellos por escrito. No firmes hojas en blanco, ni al entrar ni al salir.',
        },
        {
          kind: 'checklist',
          title: 'Antes de firmar cualquier papel',
          items: [
            'Léelo completo y pide copia.',
            'Comprueba que la fecha es la de hoy.',
            'No firmes que recibiste dinero que no has recibido.',
            'Toma foto de lo que te dieron, si no te dejan llevártelo.',
            'Anota quién estaba presente.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'La Procuraduría Federal de la Defensa del Trabajo, PROFEDET, asesora gratis a las personas trabajadoras. En empresas de competencia local puedes acudir a la procuraduría de tu estado.',
          sourceIds: ['profedet'],
        },
      ],
    },
    {
      id: 'reclamar',
      title: 'Plazos para reclamar',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En México, si no te pagan el finiquito, el plazo es de un año a partir del día siguiente a tu salida. Antes del juicio, casi siempre hay que pasar por el centro de conciliación laboral. En un despido injustificado el plazo baja a dos meses, así que no esperes a ver qué pasa.',
          sourceIds: ['plazos'],
        },
      ],
      action: {
        label: 'Preparar tu CV para el siguiente puesto',
        href: '/signup',
        note: 'Usa la experiencia que confirmas y lo que pide la vacante. Lo revisas antes de mandarlo.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Puede la empresa rechazar mi renuncia?',
      answer:
        'No necesita aceptarla. Lo que conviene es demostrar que la recibió, por eso la copia sellada.',
    },
    {
      question: '¿Vale por correo o WhatsApp?',
      answer:
        'Deja constancia, pero la carta firmada evita discusiones. Si trabajas a distancia, envíala escaneada y pide confirmación.',
    },
    {
      question: '¿Tengo derecho a carta de recomendación?',
      answer:
        'Puedes pedir una constancia de trabajo con tus fechas y tu puesto. La recomendación depende de la empresa.',
    },
    {
      question: '¿Sirve esta carta en España?',
      answer: 'No. Allí se habla de baja voluntaria, hay preaviso según convenio y otros plazos.',
    },
  ],
  sources: [
    {
      id: 'lft',
      title: 'Ley Federal del Trabajo, artículos 76, 80 y 87',
      publisher: 'Cámara de Diputados, México',
      url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf',
      date: '2026-12-21',
    },
    {
      id: 'prima',
      title: 'Prima de antigüedad',
      publisher: 'PROFEDET, México',
      url: 'https://www.profedet.gob.mx/micrositio/index.php/prima-de-atiguedad',
      date: '2026-12-21',
    },
    {
      id: 'profedet',
      title: 'Renuncia voluntaria: qué incluye el finiquito',
      publisher: 'PROFEDET, México',
      url: 'https://www.profedet.gob.mx/micrositio/index.php/renuncia-voluntaria',
      date: '2026-12-21',
    },
    {
      id: 'plazos',
      title: 'Conoce tus derechos en caso de renuncia o despido injustificado',
      publisher: 'PROFEDET, México',
      url: 'https://www.gob.mx/profedet/articulos/conoce-tus-derechos-en-caso-de-renuncia-o-despido',
      date: '2026-12-21',
    },
  ],
  related: ['computrabajo-como-buscar', 'trabajo-remoto-en-dolares', 'periodo-de-prueba'],
  queries: [
    'carta de renuncia voluntaria',
    'carta de renuncia sencilla',
    'carta de renuncia mexico',
    'finiquito por renuncia voluntaria mexico',
  ],
};
