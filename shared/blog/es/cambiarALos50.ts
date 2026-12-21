import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 21/12/2026. */
export const ES_CAMBIAR_A_LOS_50: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'cambiar-de-trabajo-a-los-50',
  title: 'Cambiar de trabajo a los 50: por dónde empezar en España',
  description:
    'Cómo cambiar de trabajo a los 50 en España: qué puestos mirar, cómo recortar el currículum, qué ayudas existen y qué hacer antes de dejar el actual.',
  h1: 'Cambiar de trabajo a los 50: por dónde empezar',
  crumb: 'Cambiar a los 50',
  eyebrow: 'Cambio de trabajo',
  lead: 'A los 50 te quedan por delante bastantes años de cotización y tienes algo que un candidato de 30 no puede enseñar. Lo difícil es que se vea en medio minuto.',
  short: {
    text: 'Empieza por los puestos que ya sabes hacer en otro sector, porque ahí la experiencia cuenta desde el primer día. Reduce el currículum a los últimos quince años y pon resultados arriba. Avisa a antiguos compañeros antes de lanzarte a los portales. Y no dejes el puesto actual sin tener el siguiente firmado: una baja voluntaria no da derecho a paro.',
    table: {
      caption: 'Tres formas de cambiar',
      head: ['Camino', 'Cuándo encaja', 'Primer paso'],
      rows: [
        ['Mismo puesto, otro sector', 'Dominas el oficio', 'Listar diez empresas parecidas'],
        [
          'Mismo sector, otro puesto',
          'Conoces clientes y normativa',
          'Hablar con quien ya lo hace',
        ],
        [
          'Oficio nuevo',
          'Hay tiempo y ahorro para formarte',
          'Probarlo antes de pagar un curso largo',
        ],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Ver qué puestos admite tu experiencia',
    href: '/signup',
    note: 'A partir de tu currículum propone puestos cercanos y te enseña qué piden las ofertas abiertas.',
    signedIn: true,
  },
  sections: [
    {
      id: 'puestos',
      title: 'Elige el puesto antes de tocar el currículum',
      symptom: 'Buscas «lo que salga» y te inscribes en ofertas muy distintas.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Haz una lista de problemas que has resuelto, no de cargos que has tenido. Una jefa de tienda con veinte años ha cuadrado turnos, ha bajado roturas de stock y ha formado a gente nueva. Eso se pide también en logística, en residencias y en franquicias que abren zona.',
        },
        {
          kind: 'checklist',
          title: 'Para cada puesto que te interese',
          items: [
            '¿Qué parte ya la hago hoy?',
            '¿Qué me falta y cuánto tardo en aprenderlo?',
            '¿Cuántas ofertas hay ahora a una distancia razonable?',
            '¿El salario de entrada me sirve?',
          ],
        },
      ],
    },
    {
      id: 'curriculum',
      title: 'Un currículum de dos páginas, no una biografía',
      symptom: 'Tienes doce empleos y no sabes qué quitar.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Desarrolla los últimos quince años. Lo anterior cabe en una línea por empresa, sin fechas si no aportan. La edad y la foto no hacen falta, tampoco el año en que terminaste los estudios.',
        },
        {
          kind: 'compare',
          weak: 'Más de 28 años de experiencia en el sector. Persona responsable, seria y trabajadora.',
          strong:
            'Responsable de almacén. En los tres últimos años reduje los errores de preparación del 2,1 % al 0,8 % con un equipo de 14 personas y dos turnos.',
        },
        {
          kind: 'paragraph',
          text: 'Añade una herramienta actual que uses de verdad. Quita la duda de si te manejas con lo digital mejor que cualquier adjetivo.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Cómo comprobar que un sistema puede leer tu currículum',
              href: '/es/blog/curriculum-ats',
            },
          ],
        },
      ],
    },
    {
      id: 'contactos',
      title: 'Los conocidos antes que los portales',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Has trabajado con decenas de personas que hoy están en otras empresas. Escribe a diez y pide información, no un favor.',
        },
        {
          kind: 'example',
          title: 'Mensaje a un antiguo compañero',
          text: 'Hola, Ramón. Estoy mirando puestos de jefe de taller en la zona de Vigo, a partir de marzo. ¿Cómo está la cosa en tu empresa? Si me dedicas diez minutos por teléfono esta semana, te lo agradezco.',
          why: 'Dice qué busca, dónde y desde cuándo. Ramón puede ayudar aunque en su empresa no haya vacante.',
        },
      ],
    },
    {
      id: 'edad',
      title: 'Cuando la edad sale en la conversación',
      symptom: 'Te dicen que buscan «un perfil más junior».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La ley española prohíbe excluir a alguien del acceso al empleo por su edad, también en los criterios de selección. Demostrarlo es difícil, así que lo práctico es responder a la duda que hay detrás.',
          sourceIds: ['ley15'],
        },
        {
          kind: 'table',
          caption: 'Lo que preguntan y lo que quieren saber',
          head: ['Pregunta', 'Duda real', 'Una respuesta que funciona'],
          rows: [
            ['¿No te aburrirás?', 'Si te irás pronto', 'Qué parte del trabajo te gusta y por qué'],
            [
              '¿Llevas bien tener una jefa joven?',
              'Si aceptas órdenes',
              'Un ejemplo real con alguien más joven',
            ],
            ['¿Cuánto cobrabas?', 'Si pedirás demasiado', 'Tu rango para este puesto'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'La tercera pregunta ya no pueden hacértela: desde el 19 de noviembre de 2026 la empresa no puede preguntar en España por tu historial salarial.',
          sourceIds: ['empleo', 'conv'],
        },
      ],
    },
    {
      id: 'ayudas',
      title: 'Ayudas que conviene conocer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si llevas al menos doce meses en paro e inscrito dentro de los últimos dieciocho, la empresa que te haga un contrato indefinido puede tener una bonificación de 128 euros al mes durante tres años cuando tienes 45 o más. No la pides tú, pero puedes mencionarla.',
          sourceIds: ['rdl1'],
        },
        {
          kind: 'paragraph',
          text: 'A partir de los 52 existe un subsidio propio. Exige, entre otras cosas, cumplir todos los requisitos de la jubilación salvo la edad, haber cotizado por desempleo al menos seis años y no superar un límite de rentas. Su cuantía es el 80 % del IPREM. Confirma tu caso con el SEPE antes de contar con él.',
          sourceIds: ['lgss'],
        },
        {
          kind: 'paragraph',
          text: 'Si trabajas ahora, busca desde el empleo. Quien se va por voluntad propia no está en situación legal de desempleo, salvo en unos pocos supuestos que marca la ley.',
          sourceIds: ['lgss'],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Quito los empleos antiguos del currículum?',
      answer:
        'Resúmelos. Una línea del tipo «Antes: comercial en dos empresas de alimentación» explica la trayectoria sin ocupar media página.',
    },
    {
      question: '¿Digo mi edad si me la preguntan?',
      answer:
        'No estás obligado a hablar de ella. Puedes volver al puesto: qué te atrae y qué has hecho que se parezca.',
    },
    {
      question: '¿Merece la pena estudiar algo largo?',
      answer:
        'Solo si has visto ofertas que piden justo ese título. Antes prueba con un curso corto y habla con dos personas que ya trabajen en ello.',
    },
    {
      question: '¿Aceptar menos sueldo es mala idea?',
      answer:
        'Depende de lo que ganes a cambio. Pon la cifra mínima por escrito antes de la primera entrevista y no la decidas con la oferta delante.',
    },
  ],
  sources: [
    {
      id: 'ley15',
      title: 'Ley 15/2022, artículo 9: igualdad de trato en el empleo por cuenta ajena',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-11589',
      date: '2026-12-21',
    },
    {
      id: 'empleo',
      title: 'Ley 3/2023 de Empleo, artículo 5 g), en la redacción del Real Decreto-ley 39/2026',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-5365',
      date: '2026-12-21',
    },
    {
      id: 'rdl1',
      title:
        'Real Decreto-ley 1/2023, artículo 21: contratación indefinida de desempleados de larga duración',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2023-625',
      date: '2026-12-21',
    },
    {
      id: 'lgss',
      title: 'Ley General de la Seguridad Social, artículos 267 y 280',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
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
  related: ['baja-voluntaria-con-preaviso', 'curriculum-ats', 'negociar-salario-oferta'],
  queries: [
    'cambiar de trabajo a los 50',
    'cambiar de trabajo a los 45',
    'buscar trabajo mayores de 50 años',
    'trabajo mayores de 45 años',
  ],
};
