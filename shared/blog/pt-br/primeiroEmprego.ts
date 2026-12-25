import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PRIMEIRO_EMPREGO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'curriculo-primeiro-emprego',
  title: 'Currículo do primeiro emprego: modelo e o que incluir',
  description:
    'Currículo do primeiro emprego sem experiência: modelo pronto, que atividades contam, objetivo em uma linha e a diferença entre aprendiz, estágio e CLT.',
  h1: 'Currículo do primeiro emprego: modelo e o que incluir',
  crumb: 'Primeiro emprego',
  eyebrow: 'Currículo',
  lead: 'No currículo do primeiro emprego, “sem experiência” raramente é verdade. Você já cuidou de dinheiro, de criança, de horário ou de um grupo. Falta escrever isso direito.',
  short: {
    text: 'Uma página. Nome, bairro, telefone e e-mail no topo. Depois, o que você procura e em que horário pode. Em seguida, estudo, cursos e duas ou três atividades em que alguém contou com você. Não invente emprego. Se tem entre 14 e 23 anos, olhe também as vagas de aprendiz.',
    table: {
      caption: 'O que vale como experiência',
      head: ['Atividade', 'Como escrever'],
      rows: [
        ['Ajudar na loja da família', 'Atendimento e caixa, sábados, 2024 e 2025'],
        ['Grêmio, igreja, time', 'Organização de evento para 80 pessoas'],
        ['Cuidar dos irmãos', 'Citar só se a vaga é com crianças'],
        ['Vender doce na escola', 'Compra, preço e venda de 40 unidades por semana'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Montar o primeiro currículo',
    href: '/signup',
    note: 'Responda a perguntas simples sobre o que já fez. O texto sai organizado e você corrige.',
    signedIn: true,
  },
  sections: [
    {
      id: 'modelo',
      title: 'Um modelo que cabe em uma página',
      blocks: [
        {
          kind: 'example',
          title: 'Currículo de Larissa, 17 anos',
          text: 'LARISSA NUNES\nIrajá, Rio de Janeiro. (21) 90000-0000. larissa.nunes@email.com\n\nProcuro vaga de aprendiz administrativo, no período da tarde.\n\nESTUDO\n3º ano do ensino médio, manhã. Conclusão em dezembro de 2027.\n\nATIVIDADES\nPapelaria da tia, sábados, desde 2025: atendimento, caixa e reposição.\nFeira de ciências de 2026: montei a escala de 24 colegas e controlei os gastos.\n\nCURSOS\nExcel básico, 20 horas, 2026.',
          why: 'Diz o horário livre, que é a primeira dúvida de quem contrata estudante.',
        },
      ],
    },
    {
      id: 'objetivo',
      title: 'O objetivo em uma linha',
      symptom: 'Você escreveu “crescer junto com a empresa”.',
      blocks: [
        {
          kind: 'compare',
          weak: 'Busco uma oportunidade para adquirir experiência e crescer profissionalmente.',
          strong:
            'Procuro vaga de atendente de loja, noite e fim de semana, na região de Santo Amaro.',
        },
        {
          kind: 'paragraph',
          text: 'Mude essa linha a cada candidatura. É o trecho mais fácil de ajustar e o que mais mostra atenção.',
        },
      ],
    },
    {
      id: 'tipos',
      title: 'Aprendiz, estágio ou CLT comum',
      blocks: [
        {
          kind: 'table',
          caption: 'Três portas de entrada',
          head: ['Tipo', 'Para quem', 'Horas por dia'],
          rows: [
            ['Aprendiz', '14 a 23 anos, com matrícula em programa de formação', 'Até 6, em regra'],
            ['Estágio', 'Estudante de médio, técnico ou superior', 'Até 6, em regra'],
            ['CLT comum', 'A partir de 16 anos, com limites até os 18', 'Até 8'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'O aprendiz tem contrato especial, com carteira anotada, por até dois anos. Precisa frequentar a escola se ainda não terminou o ensino médio.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'O estágio não cria vínculo de emprego. Quando não é obrigatório para o curso, a empresa deve pagar bolsa e auxílio-transporte. Com duração de um ano ou mais, há 30 dias de recesso; em estágios mais curtos, o recesso é proporcional.',
          sourceIds: ['estagio'],
        },
        {
          kind: 'paragraph',
          text: 'Para vagas de aprendiz e estágio, cadastre-se no CIEE e nos programas do Senac e do Senai da sua cidade. O cadastro é gratuito.',
        },
      ],
      action: {
        label: 'Comparar vagas de entrada perto de você',
        href: '/signup',
        note: 'Veja quais pedem só o que você já tem e quais dá para alcançar com um curso curto.',
        signedIn: true,
      },
    },
    {
      id: 'erros',
      title: 'O que tirar do currículo',
      symptom: 'O currículo que a escola ensinou pede RG e nome dos pais.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'RG, CPF, título de eleitor e nome dos pais.',
            'Foto de festa ou selfie. Sem pedido, melhor sem foto.',
            '“Pacote Office avançado” se você só digita no Word.',
            'E-mail com apelido.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Peça a um adulto que trabalhe em empresa para ler por um minuto e contar o que entendeu. Se ele não souber que vaga você quer, mude a segunda linha.',
        },
      ],
    },
    {
      id: 'entregar',
      title: 'Como entregar',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Em loja, vá fora do horário de movimento e pergunte pelo gerente.',
            'Leve impresso e diga em uma frase o horário em que pode trabalhar.',
            'Pelo site, envie em PDF e preencha todos os campos.',
            'Anote onde deixou e volte em dez dias.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Quem pede dinheiro para inscrever você em vaga de aprendiz está aplicando golpe.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Como responder a “fale sobre você”', href: '/pt-br/blog/fale-sobre-voce' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Preciso ter carteira de trabalho?',
      answer: 'Hoje ela é digital. Com CPF e conta gov.br você acessa pelo aplicativo.',
    },
    {
      question: 'Quem já fez 24 anos pode ser aprendiz?',
      answer:
        'O contrato é para maiores de 14 e menores de 24. O limite de idade não vale para pessoas com deficiência.',
    },
    {
      question: 'Coloco notas da escola?',
      answer: 'Só se forem muito boas e a vaga tiver relação com a matéria.',
    },
    {
      question: 'Um curso de 10 horas conta?',
      answer: 'Conta se tem a ver com a vaga. Três bons valem mais que quinze sem relação.',
    },
  ],
  sources: [
    {
      id: 'clt',
      title: 'CLT, artigos 428 e 432: aprendizagem',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
    {
      id: 'estagio',
      title: 'Lei 11.788/2008: estágio',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11788.htm',
      date: '2026-12-21',
    },
  ],
  related: ['fale-sobre-voce', 'dinamica-de-grupo', 'como-fazer-curriculo-ats'],
  queries: [
    'curriculo primeiro emprego',
    'curriculo sem experiencia',
    'objetivo curriculo primeiro emprego',
    'currículo jovem aprendiz',
  ],
};
