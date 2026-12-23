/**
 * B919: образец на странице конструктора — не перевод русского, а резюме человека из страны
 * языка: свой формат телефона, свои вузы, свои правила учёта. Люди и компании вымышлены.
 */
import { SAMPLE_BUILDER_RESUME, type BuilderResume, type ResumeLanguage } from './model';

const EN: BuilderResume = {
  fullName: 'Jessica Miller',
  title: 'Accounting Manager',
  city: 'Chicago, IL',
  phone: '+1 (312) 555-0100',
  email: 'jessica@example.com',
  results: [
    'Cut month-end close from 10 to 6 business days',
    'Cleared 3 tax audits with no adjustments',
  ],
  jobs: [
    {
      company: 'Northgate Logistics, Inc.',
      city: 'Chicago, IL',
      role: 'Accounting Manager',
      start: '03/2021',
      end: '',
      current: true,
      bullets: [
        'Lead a team of 6 under US GAAP and IFRS',
        'Moved the books of 4 entities to NetSuite in 7 months',
        'Lowered penalties and interest by $90,000 a year',
      ],
    },
    {
      company: 'Lakeview Construction Group',
      city: 'Chicago, IL',
      role: 'Senior Accountant',
      start: '09/2017',
      end: '02/2021',
      current: false,
      bullets: ['Handled sales and income tax filings for 3 companies'],
    },
  ],
  education: [{ school: 'University of Illinois', degree: 'B.S. in Accountancy', year: '2017' }],
  skills: 'NetSuite, QuickBooks, US GAAP, IFRS, tax accounting, consolidation, Excel (Power Query)',
};

const DE: BuilderResume = {
  fullName: 'Julia Becker',
  title: 'Leiterin Finanzbuchhaltung',
  city: 'Hamburg',
  phone: '+49 151 00000000',
  email: 'julia@example.com',
  results: [
    'Monatsabschluss von 10 auf 6 Arbeitstage verkürzt',
    '3 Betriebsprüfungen ohne Nachzahlungen abgeschlossen',
  ],
  jobs: [
    {
      company: 'Nordhafen Logistik GmbH',
      city: 'Hamburg',
      role: 'Leiterin Finanzbuchhaltung',
      start: '03.2021',
      end: '',
      current: true,
      bullets: [
        'Führung eines Teams von 6 Personen, Abschlüsse nach HGB und IFRS',
        'Buchhaltung von 4 Gesellschaften in 7 Monaten auf SAP S/4HANA umgestellt',
        'Säumniszuschläge um 80.000 € pro Jahr gesenkt',
      ],
    },
    {
      company: 'Alsterbau AG',
      city: 'Hamburg',
      role: 'Bilanzbuchhalterin',
      start: '09.2017',
      end: '02.2021',
      current: false,
      bullets: ['Umsatz- und Körperschaftsteuer für 3 Gesellschaften verantwortet'],
    },
  ],
  education: [
    {
      school: 'Universität Hamburg',
      degree: 'B. Sc. Betriebswirtschaftslehre, Rechnungswesen',
      year: '2017',
    },
  ],
  skills: 'SAP S/4HANA, DATEV, HGB, IFRS, Steuerrecht, Konsolidierung, Excel (Power Query)',
};

const ES: BuilderResume = {
  fullName: 'Lucía García',
  title: 'Jefa de contabilidad',
  city: 'Madrid',
  phone: '+34 600 000 000',
  email: 'lucia@example.com',
  results: [
    'Reducción del cierre mensual de 10 a 6 días hábiles',
    '3 inspecciones fiscales cerradas sin sanciones',
  ],
  jobs: [
    {
      company: 'Puerto Norte Logística, S.L.',
      city: 'Madrid',
      role: 'Jefa de contabilidad',
      start: '03/2021',
      end: '',
      current: true,
      bullets: [
        'Dirijo un equipo de 6 personas; contabilidad según PGC y NIIF',
        'Migré la contabilidad de 4 sociedades a SAP en 7 meses',
        'Reduje recargos e intereses en 80.000 € al año',
      ],
    },
    {
      company: 'Construcciones Ribera, S.A.',
      city: 'Madrid',
      role: 'Contable sénior',
      start: '09/2017',
      end: '02/2021',
      current: false,
      bullets: ['IVA e impuesto de sociedades de un grupo de 3 empresas'],
    },
  ],
  education: [
    {
      school: 'Universidad Complutense de Madrid',
      degree: 'Grado en Administración y Dirección de Empresas',
      year: '2017',
    },
  ],
  skills: 'SAP, Sage, PGC, NIIF, fiscalidad, consolidación, Excel (Power Query)',
};

const PT_BR: BuilderResume = {
  fullName: 'Mariana Souza',
  title: 'Gerente de Contabilidade',
  city: 'São Paulo, SP',
  phone: '+55 (11) 90000-0000',
  email: 'mariana@example.com',
  results: [
    'Fechamento mensal reduzido de 10 para 6 dias úteis',
    '3 fiscalizações tributárias sem autuações',
  ],
  jobs: [
    {
      company: 'Porto Norte Logística Ltda.',
      city: 'São Paulo, SP',
      role: 'Gerente de Contabilidade',
      start: '03/2021',
      end: '',
      current: true,
      bullets: [
        'Lidero uma equipe de 6 pessoas, com CPC e IFRS',
        'Migrei a contabilidade de 4 empresas para o SAP em 7 meses',
        'Reduzi multas e juros em R$ 400 mil por ano',
      ],
    },
    {
      company: 'Construtora Horizonte S.A.',
      city: 'São Paulo, SP',
      role: 'Contadora sênior',
      start: '09/2017',
      end: '02/2021',
      current: false,
      bullets: ['Apuração de ICMS, PIS/Cofins e IRPJ de um grupo com 3 empresas'],
    },
  ],
  education: [
    {
      school: 'Universidade de São Paulo',
      degree: 'Bacharelado em Ciências Contábeis',
      year: '2017',
    },
  ],
  skills: 'SAP, TOTVS Protheus, CPC/IFRS, SPED, fiscal, consolidação, Excel (Power Query)',
};

const FR: BuilderResume = {
  fullName: 'Camille Martin',
  title: 'Cheffe comptable',
  city: 'Lyon',
  phone: '+33 6 00 00 00 00',
  email: 'camille@example.com',
  results: [
    'Clôture mensuelle ramenée de 10 à 6 jours ouvrés',
    '3 contrôles fiscaux sans redressement',
  ],
  jobs: [
    {
      company: 'Terminal Nord SAS',
      city: 'Lyon',
      role: 'Cheffe comptable',
      start: '03/2021',
      end: '',
      current: true,
      bullets: [
        'Encadrement d’une équipe de 6 personnes, comptabilité PCG et IFRS',
        'Migration de la comptabilité de 4 sociétés vers SAP en 7 mois',
        'Pénalités et intérêts réduits de 80 000 € par an',
      ],
    },
    {
      company: 'Bâtisseurs du Rhône SA',
      city: 'Lyon',
      role: 'Comptable senior',
      start: '09/2017',
      end: '02/2021',
      current: false,
      bullets: ['TVA et impôt sur les sociétés d’un groupe de 3 entreprises'],
    },
  ],
  education: [
    { school: 'Université Lyon 2', degree: 'Master Comptabilité, Contrôle, Audit', year: '2017' },
  ],
  skills: 'SAP, Sage, PCG, IFRS, fiscalité, consolidation, Excel (Power Query)',
};

const SAMPLES: Readonly<Record<ResumeLanguage, BuilderResume>> = {
  ru: SAMPLE_BUILDER_RESUME,
  en: EN,
  de: DE,
  es: ES,
  'pt-BR': PT_BR,
  fr: FR,
};

/** Язык и лист файла для страны языка: для США Letter; русское резюме полей не получает. */
export function resumeFormatFor(lang: ResumeLanguage): Pick<BuilderResume, 'lang' | 'paper'> {
  if (lang === 'ru') return { lang: undefined, paper: undefined };
  return lang === 'en' ? { lang, paper: 'letter' } : { lang };
}

/** Образец на языке страницы. */
export function sampleBuilderResume(lang: ResumeLanguage): BuilderResume {
  return lang === 'ru' ? SAMPLE_BUILDER_RESUME : { ...SAMPLES[lang], ...resumeFormatFor(lang) };
}
