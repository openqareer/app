import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: México, Colombia y Argentina. Las reglas de cobro cambian por país y cada una lleva su nombre. Fuentes comprobadas el 21/12/2026. */
export const ES_REMOTO_DOLARES: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'trabajo-remoto-en-dolares',
  title: 'Trabajo remoto en dólares desde México, Colombia o Argentina',
  description:
    'Cómo buscar trabajo remoto en dólares desde Latinoamérica: qué ofertas te admiten, qué contrato firmas, cómo comparar el pago y qué revisar antes de aceptar.',
  h1: 'Trabajo remoto en dólares desde Latinoamérica',
  crumb: 'Remoto en dólares',
  eyebrow: 'Trabajo remoto',
  lead: '«Remote» en el título no significa que te puedan contratar desde Medellín o Guadalajara. Antes de postular hay que mirar tres cosas: país, horario y tipo de contrato.',
  short: {
    text: 'Filtra las ofertas que nombran tu país, LATAM o tu huso horario, y descarta las que piden permiso de trabajo en Estados Unidos. Pregunta pronto si te contratan como empleado o por servicios. Si es por servicios, el pago en dólares tiene que cubrir también tus impuestos, tu salud y tus vacaciones. Confirma las reglas de tu país con un contador antes de emitir la primera factura.',
    table: {
      caption: 'Qué quiere decir cada frase del anuncio',
      head: ['Dice', 'Suele significar'],
      rows: [
        ['Remote (US only)', 'Tienes que vivir y poder trabajar en Estados Unidos'],
        ['Remote, LATAM', 'Contratan en la región, casi siempre por servicios'],
        ['Overlap with EST, 4 hours', 'Cuatro horas comunes con la costa este'],
        ['Contractor, W-8BEN', 'No eres empleado y facturas tú'],
        ['EOR', 'Te emplea una empresa intermediaria en tu país'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Encontrar vacantes remotas para tu perfil',
    href: '/signup',
    note: 'Junta ofertas de varias fuentes, quita las repetidas y muestra qué requisitos te faltan.',
    signedIn: true,
  },
  sections: [
    {
      id: 'filtro',
      title: 'Leer el anuncio antes que el sueldo',
      symptom: 'Postulas a cincuenta vacantes remotas y nadie contesta.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Muchas de esas cincuenta no podían contratarte. Busca en el texto «authorized to work», «based in» y el nombre de un estado o país. Si aparecen, no es para ti aunque encajes en todo lo demás.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Prueba con el puesto en inglés más «LATAM», «Latin America» o el nombre de tu país.',
            'Repite con el puesto en español y «remoto»: hay empresas de la región que también pagan en dólares.',
            'Abre la web de la empresa y mira si ya tiene gente en tu país.',
            'Anota la fecha del anuncio y si exige inglés escrito, hablado o los dos.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'El huso cuenta más de lo que parece. Ciudad de México y Bogotá comparten la jornada con casi todo Estados Unidos. Desde Buenos Aires, una reunión a las cinco de la tarde en Los Ángeles cae de noche.',
        },
      ],
    },
    {
      id: 'contrato',
      title: 'Empleado o proveedor de servicios',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La mayoría de estas vacantes se firma como contrato de servicios. Eso cambia quién paga qué.',
        },
        {
          kind: 'table',
          caption: 'Qué cambia según el contrato',
          head: ['Asunto', 'Empleado en tu país', 'Proveedor de servicios'],
          rows: [
            ['Impuestos', 'Los retiene la empresa', 'Los declaras y pagas tú'],
            ['Salud y pensión', 'Aportan los dos según la ley local', 'Corren por tu cuenta'],
            ['Vacaciones y aguinaldo o prima', 'Los fija la ley', 'Solo si los negocias'],
            ['Fin de la relación', 'Reglas laborales de tu país', 'Lo que diga el contrato'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Pide el contrato antes de renunciar a nada. Busca el plazo de aviso para terminarlo, la fecha de pago, la moneda, quién paga la comisión de la transferencia y de quién es el trabajo que entregas.',
        },
        {
          kind: 'paragraph',
          text: 'Si te marcan horario fijo, te supervisan a diario y no puedes trabajar para nadie más, puede haber una relación laboral aunque el papel diga otra cosa. Eso lo valora un abogado de tu país.',
        },
      ],
    },
    {
      id: 'cuenta',
      title: '¿Conviene ese pago en dólares?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No compares el pago bruto por servicios con el neto de tu sueldo actual. Primero réstale lo que hoy paga tu empresa.',
        },
        {
          kind: 'example',
          title: 'La cuenta de Mariana, diseñadora en Guadalajara',
          text: 'Pago ofrecido: 2400 USD al mes.\nMenos un mes sin facturar al año, repartido: 200 USD.\nMenos seguro médico, contadora y equipo: 230 USD.\nQueda antes de impuestos: 1970 USD.\nCon esa cifra, y no con 2400, comparo mi sueldo actual con aguinaldo incluido.',
          why: 'Los importes son de ejemplo. El orden de la cuenta sirve en cualquier país.',
        },
        {
          kind: 'paragraph',
          text: 'Pacta en dólares y calcula tus gastos en moneda local con un tipo de cambio prudente. Si el peso se aprecia un diez por ciento, tu ingreso en pesos baja casi en la misma proporción.',
        },
      ],
    },
    {
      id: 'paises',
      title: 'Cobrar desde fuera, país por país',
      symptom: 'Aceptaste y ahora no sabes cómo emitir la factura.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En Colombia, los servicios prestados en el país y usados solo en el exterior pueden quedar exentos de IVA. La DIAN pide, entre otras cosas, figurar como exportador de servicios en el RUT y conservar facturas y documentos que prueben la exportación.',
          sourceIds: ['dian'],
        },
        {
          kind: 'paragraph',
          text: 'En Argentina, el Banco Central eliminó el tope anual de 36.000 dólares: las personas humanas que cobran servicios del exterior ya no tienen que liquidar esos cobros en el mercado de cambios, sea cual sea el importe. El dinero sí debe entrar en una cuenta local dentro de plazo.',
          sourceIds: ['bcra'],
        },
        {
          kind: 'paragraph',
          text: 'En México, el IVA de los servicios exportados puede ir a tasa cero, pero depende del tipo de servicio y de quién lo aprovecha. La ley enumera los casos, así que no lo des por hecho solo porque el cliente sea extranjero.',
          sourceIds: ['liva'],
        },
        {
          kind: 'paragraph',
          text: 'Son reglas generales vistas en diciembre de 2026. Los límites de cada régimen se mueven, y una consulta con un contador cuesta menos que corregir un año de facturas.',
        },
      ],
    },
    {
      id: 'cautela',
      title: 'Señales para no seguir',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Te piden pagar un curso, un equipo o una «verificación».',
            'Solo hablan por mensajería y no hay videollamada con nadie del equipo.',
            'El contrato llega sin nombre legal de la empresa ni domicilio.',
            'La prueba técnica es un proyecto entero y sin pagar.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Para la primera factura, pide un periodo corto: dos semanas de trabajo y pago. Si cumplen, sigues.',
        },
      ],
      action: {
        label: 'Adaptar tu currículum a una vacante en inglés',
        href: '/signup',
        note: 'Parte de tu experiencia confirmada y de lo que pide el anuncio. La versión la revisas y la envías tú.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: '¿Necesito inglés avanzado?',
      answer:
        'Depende del equipo. Si las reuniones son en inglés, sí. En equipos regionales a veces basta con leer documentación y escribir con claridad.',
    },
    {
      question: '¿Qué es el W-8BEN?',
      answer:
        'Un formulario de la administración fiscal de Estados Unidos con el que declaras que no eres residente fiscal allí. Te lo pide el cliente y no implica ningún pago.',
    },
    {
      question: '¿Es mejor cobrar por hora o por mes?',
      answer:
        'Por mes si el trabajo es estable y tiene aviso de salida. Por hora si el alcance no está claro.',
    },
    {
      question: '¿Puedo conservar mi empleo local?',
      answer:
        'Solo si tu contrato no lo prohíbe y los horarios no chocan. Revisa las cláusulas de exclusividad de los dos.',
    },
  ],
  sources: [
    {
      id: 'dian',
      title:
        'Concepto 5846 de 2024: exportación de servicios, artículo 481 c) del Estatuto Tributario',
      publisher: 'DIAN, Colombia',
      url: 'https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_5846_2024.htm',
      date: '2026-12-21',
    },
    {
      id: 'bcra',
      title: 'Comunicación «A» 8330: cobros de exportaciones de servicios de personas humanas',
      publisher: 'Banco Central de la República Argentina',
      url: 'https://www.bcra.gob.ar/archivos/Pdfs/comytexord/A8330.pdf',
      date: '2026-12-21',
    },
    {
      id: 'liva',
      title: 'Ley del Impuesto al Valor Agregado, artículo 29',
      publisher: 'Cámara de Diputados, México',
      url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['curriculum-en-ingles', 'ofertas-de-empleo-falsas', 'buscar-trabajo-en-linkedin'],
  queries: [
    'trabajo remoto en dolares',
    'trabajo remoto para latinoamerica',
    'trabajo remoto en español',
    'empresas que contratan remoto en latinoamérica',
  ],
};
