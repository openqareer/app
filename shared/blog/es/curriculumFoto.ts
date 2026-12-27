import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España; se compara con Reino Unido y Estados Unidos. Fuentes comprobadas el 21/12/2026. */
export const ES_CURRICULUM_FOTO: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'curriculum-con-foto',
  title: 'Currículum con foto: cuándo sí y cuándo es mejor quitarla',
  description:
    'Si poner foto en el currículum en España, cuándo te puede perjudicar, qué se hace en Reino Unido y Estados Unidos y qué pasa con las fotos hechas con IA.',
  h1: 'Currículum con foto: cuándo sí y cuándo no',
  crumb: 'Foto en el currículum',
  eyebrow: 'Currículum',
  lead: 'En España mucha gente la pone por costumbre. No es obligatoria, y hay procesos en los que solo ocupa sitio.',
  short: {
    text: 'Si dudas, quítala. En España nadie te la puede exigir como regla general y tu experiencia se entiende igual sin ella. Ponla si el sector la usa y te sientes cómodo. No la envíes a Reino Unido ni a Estados Unidos. Si la pones, que sea reciente, sencilla y realmente tuya.',
    table: {
      caption: 'Decidir en medio minuto',
      head: ['Situación', '¿Foto?'],
      rows: [
        ['El anuncio pide currículum ciego o anónimo', 'No'],
        ['Empresa de Reino Unido o Estados Unidos', 'No'],
        ['Formulario con lectura automática', 'No hace falta'],
        ['Atención al público en una empresa local', 'Opcional'],
        ['Casting, modelo, actor', 'Sí, la que pidan'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Mirar lo que sí decide: los requisitos',
    href: '/signup',
    note: 'Compara tu currículum con el anuncio y te enseña qué falta. La foto no cuenta.',
    signedIn: true,
  },
  sections: [
    {
      id: 'espana',
      title: 'Qué dice la norma en España',
      symptom: 'Un anuncio pide «currículum con foto reciente».',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En España no hay ninguna ley que te obligue a ponerla. El Estatuto de los Trabajadores protege el derecho a no ser discriminado para el empleo por edad, sexo, origen, discapacidad y otros motivos, y una foto enseña varios de golpe.',
          sourceIds: ['et'],
        },
        {
          kind: 'paragraph',
          text: 'La Ley 15/2022 aplica la misma idea a los criterios de selección: no pueden discriminar, ni siquiera de forma indirecta. La misma ley pide a los servicios de empleo y a las agencias de colocación que favorezcan medidas como el currículum anónimo.',
          sourceIds: ['igualdad'],
        },
        {
          kind: 'paragraph',
          text: 'Si el anuncio la exige y el puesto no tiene nada que ver con la imagen, puedes enviar el currículum sin ella y ver qué ocurre. Una respuesta posible, si insisten:',
        },
        {
          kind: 'example',
          title: 'Mensaje breve',
          text: 'Hola, Rocío. Os he enviado el currículum sin fotografía porque prefiero que valoréis mi experiencia en laboratorio. Si es necesaria para la acreditación de acceso, la llevo el primer día.',
          why: 'Explica el motivo en una frase y resuelve el único uso razonable.',
        },
      ],
    },
    {
      id: 'contra',
      title: 'Lo que pierdes al ponerla',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Tres o cuatro líneas de la parte más leída de la página.',
            'Orden en los programas que leen el archivo, sobre todo si la foto va dentro de una tabla o una columna.',
            'Control: cada persona ve algo distinto en una cara.',
          ],
        },
        {
          kind: 'table',
          caption: 'El mismo espacio, dos usos',
          head: ['Arriba a la derecha pones', 'Qué aporta'],
          rows: [
            ['Foto de 3 × 4 cm', 'Tu aspecto'],
            [
              '«Carné C y CAP en vigor, disponible para rutas nacionales»',
              'Dos requisitos resueltos',
            ],
          ],
        },
      ],
    },
    {
      id: 'favor',
      title: 'Si decides ponerla',
      symptom: 'Trabajas de cara al público y en tu sector la lleva todo el mundo.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Una foto correcta',
          items: [
            'De los dos últimos años.',
            'Cara y hombros, fondo liso y luz de frente.',
            'Ropa que llevarías a trabajar allí.',
            'Sin recortes de boda, gafas de sol ni filtros.',
            'Pequeña, a un lado, sin tapar texto.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No hace falta un estudio. Una ventana de día, una pared clara y otra persona que dispare con el móvil dan un resultado suficiente.',
        },
      ],
    },
    {
      id: 'ia',
      title: 'Fotos hechas con IA',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Las aplicaciones que generan retratos cambian más de lo que parece: la piel, la mandíbula, a veces la edad. Si en la entrevista no te reconocen, la conversación empieza mal.',
        },
        {
          kind: 'compare',
          weak: 'Retrato generado con traje que no tienes.',
          strong: 'Foto del móvil, con la luz y el fondo corregidos.',
        },
        {
          kind: 'paragraph',
          text: 'Mira también dónde la subes. Tu cara es un dato personal. Comprueba quién es la empresa, cuánto tiempo guarda las imágenes y si puedes borrarlas.',
        },
      ],
    },
    {
      id: 'fuera',
      title: 'Fuera de España',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En Inglaterra el servicio público de orientación dice que no incluyas edad, fecha de nacimiento, estado civil ni nacionalidad, y una foto deja ver parte de eso.',
          sourceIds: ['ncs'],
        },
        {
          kind: 'paragraph',
          text: 'En Estados Unidos la EEOC recomienda que la empresa no pida fotos a los candidatos. Si necesita una para identificación, puede pedirla después de que aceptes la oferta.',
          sourceIds: ['eeoc'],
        },
        {
          kind: 'paragraph',
          text: 'En Alemania, Austria y Suiza todavía es habitual, aunque tampoco es obligatoria. Mira dos o tres ofertas del mismo sector y haz lo que pidan.',
        },
      ],
    },
    {
      id: 'linkedin',
      title: '¿Y en LinkedIn?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Es otra cosa. Allí la foto ayuda a que un antiguo compañero sepa que eres tú. Puedes tener foto en el perfil y ninguna en el currículum. Si pones el enlace, quien quiera la verá.',
        },
      ],
      action: {
        label: 'Rehacer el encabezado sin foto',
        href: '/signup',
        note: 'Con tus datos confirmados, coloca arriba lo que la oferta pide. Tú decides la versión final.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Me descartarán por no ponerla?',
      answer:
        'En la mayoría de los puestos no debería importar. Si una empresa descarta por eso, ya te ha contado algo sobre ella.',
    },
    {
      question: '¿Quito también la edad?',
      answer:
        'Sí, puedes. El año en que terminaste los estudios también es opcional si tienes experiencia.',
    },
    {
      question: '¿Color o blanco y negro?',
      answer: 'Color, con luz natural. El blanco y negro no molesta, pero no mejora una foto mala.',
    },
    {
      question: '¿Europass obliga a poner foto?',
      answer: 'No. El campo es opcional y puedes dejarlo vacío.',
    },
  ],
  sources: [
    {
      id: 'et',
      title: 'Estatuto de los Trabajadores, artículos 4 y 17',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430',
      date: '2026-12-21',
    },
    {
      id: 'igualdad',
      title: 'Ley 15/2022 para la igualdad de trato y la no discriminación, artículo 9',
      publisher: 'BOE',
      url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-11589',
      date: '2026-12-21',
    },
    {
      id: 'ncs',
      title: 'How to write a CV',
      publisher: 'National Careers Service, Reino Unido',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
    {
      id: 'eeoc',
      title: 'Prohibited Employment Policies/Practices',
      publisher: 'EEOC, Estados Unidos',
      url: 'https://www.eeoc.gov/prohibited-employment-policiespractices',
      date: '2026-12-21',
    },
  ],
  related: ['curriculum-ats', 'curriculum-en-ingles', 'cambiar-de-trabajo-a-los-50'],
  queries: [
    'curriculum foto si o no',
    'foto curriculum',
    'curriculum foto ia',
    'foto curriculum vitae',
  ],
};
