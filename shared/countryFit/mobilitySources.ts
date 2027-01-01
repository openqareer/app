import { t } from '../i18n/t';
import type { TaxDataSource } from '../taxData/types';
import { BLUE_CARD_GENERAL, OPPORTUNITY_CARD_FUNDS } from './annualAmounts';

/** Название источника переводится вместе со страницей, поэтому читается при показе. */
const source = (
  title: string | (() => string),
  url: string,
  dataYear: number,
  retrievedAt: string,
): TaxDataSource => ({
  get title() {
    return typeof title === 'function' ? title() : title;
  },
  url,
  dataYear,
  retrievedAt,
});

/** First pass of official pages. */
const first = '2026-10-10';
/** Second pass: every pair checked against its official page for 2026. */
const second = '2026-10-26';
/** Third pass: amounts checked again for 2027. */
const third = '2027-01-01';

/** The official Russian legal portal serves only plain http; it is still the primary source. */
const OFFICIAL_HTTP_ONLY_HOSTS: ReadonlySet<string> = new Set(['pravo.gov.ru']);

export function isVerifiableSource(evidence: TaxDataSource | undefined): evidence is TaxDataSource {
  if (
    !evidence ||
    !evidence.title ||
    !Number.isInteger(evidence.dataYear) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(evidence.retrievedAt)
  ) {
    return false;
  }
  try {
    const url = new URL(evidence.url);
    return (
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && OFFICIAL_HTTP_ONLY_HOSTS.has(url.hostname))
    );
  } catch {
    return false;
  }
}

export const sources = {
  eaeu: source(
    () => t('Договор о Евразийском экономическом союзе, статья 97'),
    'https://old.adilet.zan.kz/eng/docs/Z1400000240',
    2015,
    first,
  ),
  euFreeMovement: source(
    () => t('Европейский союз: право граждан ЕС работать в другой стране ЕС'),
    'https://europa.eu/youreurope/citizens/work/work-abroad/index_en.htm',
    2026,
    first,
  ),
  germanBlueCard: source(
    () => t('Правительство Германии: требования EU Blue Card'),
    'https://www.make-it-in-germany.com/en/visa-residence/types/eu-blue-card',
    2026,
    first,
  ),
  germanBlueCardSalary: source(
    () =>
      t('МВД Германии: пороги зарплаты EU Blue Card на {year} год', {
        year: String(BLUE_CARD_GENERAL.year),
      }),
    BLUE_CARD_GENERAL.source,
    BLUE_CARD_GENERAL.year,
    BLUE_CARD_GENERAL.checkedAt,
  ),
  germanOpportunityCard: source(
    () => t('Правительство Германии: Chancenkarte, условия и баллы'),
    'https://www.make-it-in-germany.com/en/visa-residence/opportunity-card/job-search',
    2026,
    first,
  ),
  germanOpportunityCardFunds: source(
    () => t('Посольство Германии: средства на проживание для Chancenkarte'),
    OPPORTUNITY_CARD_FUNDS.source,
    OPPORTUNITY_CARD_FUNDS.year,
    OPPORTUNITY_CARD_FUNDS.checkedAt,
  ),
  germanFreelance: source(
    () => t('Закон Германии о пребывании (AufenthG), § 21: разрешение для свободных профессий'),
    'https://www.gesetze-im-internet.de/aufenthg_2004/__21.html',
    2026,
    second,
  ),
  ukSkilledWorker: source(
    () => t('GOV.UK: требования Skilled Worker, минимальная зарплата и ставка профессии'),
    'https://www.gov.uk/skilled-worker-visa/your-job',
    2026,
    first,
  ),
  ukHighPotential: source(
    () => t('GOV.UK: High Potential Individual — диплом университета из списка за последние 5 лет'),
    'https://www.gov.uk/high-potential-individual-visa/eligibility',
    2026,
    second,
  ),
  ukHighPotentialFunds: source(
    () => t('GOV.UK: High Potential Individual — £1 270 на счёте 28 дней подряд'),
    'https://www.gov.uk/high-potential-individual-visa/how-much-it-costs',
    2026,
    second,
  ),
  ukHighPotentialEnglish: source(
    () => t('GOV.UK: High Potential Individual — английский не ниже B2'),
    'https://www.gov.uk/high-potential-individual-visa/knowledge-of-english',
    2026,
    second,
  ),
  ukGraduate: source(
    () => t('GOV.UK: Graduate visa — после британской программы по студенческой визе'),
    'https://www.gov.uk/graduate-visa',
    2026,
    second,
  ),
  ukGlobalTalent: source(
    () => t('GOV.UK: Global Talent — лидеры науки, искусства и цифровых технологий'),
    'https://www.gov.uk/global-talent',
    2026,
    second,
  ),
  ukVisitor: source(
    () =>
      t(
        'GOV.UK: гостевая виза — разрешённые деловые действия, для другой работы нужна рабочая виза',
      ),
    'https://www.gov.uk/standard-visitor/visit-on-business',
    2026,
    second,
  ),
  ukCommonTravelArea: source(
    () =>
      t(
        'GOV.UK: Common Travel Area — граждане Ирландии живут и работают без разрешения (ред. 01.01.2026)',
      ),
    'https://www.gov.uk/government/publications/common-travel-area-guidance/common-travel-area-guidance',
    2026,
    second,
  ),
  uaeEmployment: source(
    () => t('Официальный портал ОАЭ: оффер, договор, разрешение на работу и рабочая виза'),
    'https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/expatriates-employment-in-private-sector',
    2026,
    second,
  ),
  uaeWorkOnVisit: source(
    () => t('Официальный портал ОАЭ: работа по гостевой или туристической визе запрещена'),
    'https://u.ae/en/information-and-services/jobs/Sector-of-employment/employment-in-the-private-sector/preparing-to-work',
    2026,
    second,
  ),
  uaeVisaFree: source(
    () => t('МИД ОАЭ: перечень стран с безвизовым въездом'),
    'https://www.mofa.gov.ae/en/visa-exemptions-for-non-citizen',
    2026,
    second,
  ),
  uaeJobSeeker: source(
    () => t('Официальный портал ОАЭ: виза для поиска работы и критерии образования/квалификации'),
    'https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/Visit-visa/jobseeker-visit-visa',
    2026,
    second,
  ),
  uaeRemoteWork: source(
    () =>
      t(
        'GDRFA Dubai: виртуальная рабочая резиденция — работа на компанию вне ОАЭ, доход от $3 500 в месяц',
      ),
    'https://www.gdrfad.gov.ae/en/services/64154a31-ec6d-11ec-140b-0050569629e8',
    2026,
    third,
  ),
  serbiaWork: source(
    () => t('Правительство Сербии: единый ВНЖ и разрешение на работу для иностранцев'),
    'https://welcometoserbia.gov.rs/residence-and-work-permit',
    2026,
    second,
  ),
  serbiaFindJob: source(
    () => t('Правительство Сербии: виза D выдаётся под найденную работу'),
    'https://welcometoserbia.gov.rs/find-a-job',
    2026,
    second,
  ),
  serbiaDigitalNomads: source(
    () => t('Правительство Сербии: цифровые кочевники — налоговые льготы без отдельного ВНЖ'),
    'https://welcometoserbia.gov.rs/digital-nomads-in-serbia',
    2026,
    second,
  ),
  cyprusDigitalNomad: source(
    () => t('Migration Department of Cyprus: Digital Nomad Visa — кто может подать'),
    'https://www.gov.cy/mip-md/en/documents/digital-nomads-and-family-members/',
    2025,
    second,
  ),
  cyprusDigitalNomadDocuments: source(
    () =>
      t(
        'Migration Department of Cyprus: документы Digital Nomad — доход, надбавки за семью, страховка (v.19.03.2025)',
      ),
    'https://www.gov.cy/app/uploads/sites/174/2025/12/Accompanying-Documents_VIS-Digital-Nomad_19032025.pdf',
    2025,
    second,
  ),
  cyprusForeignInterest: source(
    () =>
      t(
        'Migration Department of Cyprus: компании иностранного капитала — от €2 500 в месяц, контракт от 2 лет',
      ),
    'https://www.gov.cy/mip-md/en/documents/legislation-and-policy/',
    2025,
    second,
  ),
  cyprusWork: source(
    () => t('Migration Department of Cyprus: основания для работы иностранцев'),
    'https://www.gov.cy/mip-md/en/documents/temporary-residence/work/',
    2025,
    second,
  ),
  georgiaLabourMigration: source(
    () =>
      t(
        'Закон Грузии «О трудовой миграции» (ред. от 25.06.2026): право на работу с 1 марта 2026 года',
      ),
    'https://matsne.gov.ge/en/document/view/2806732',
    2026,
    second,
  ),
  georgiaAliens: source(
    () =>
      t(
        'Закон Грузии «О правовом статусе иностранцев и лиц без гражданства» (ред. от 25.06.2026): виды виз и ВНЖ',
      ),
    'https://matsne.gov.ge/en/document/view/2278806',
    2026,
    second,
  ),
  georgiaVisaFree: source(
    () =>
      t('МИД Грузии: граждане России въезжают без визы и пребывают 1 год (постановление № 255)'),
    'https://geoconsul.gov.ge/en/entering-georgia-visa',
    2026,
    second,
  ),
  russiaForeignWork: source(
    () =>
      t(
        'Федеральный закон № 115-ФЗ (ред. от 26.07.2026), статьи 13 и 13.2: разрешение на работу, патент, ВКС',
      ),
    'http://pravo.gov.ru/proxy/ips/?docbody=&nd=102078147',
    2026,
    second,
  ),
  russiaVisaTypes: source(
    () => t('Федеральный закон № 114-ФЗ (ред. от 26.06.2026), статья 25.6: виды обыкновенных виз'),
    'http://pravo.gov.ru/proxy/ips/?docbody=&nd=102043016',
    2026,
    second,
  ),
  // Wave 1 of the expansion, read on 2026-10-26.
  armeniaWorkPermit: source(
    () =>
      t(
        'Служба миграции и гражданства Армении, workpermit.am: ВНЖ по работе оформляет работодатель, граждане ЕАЭС освобождены',
      ),
    'https://workpermit.am/en/about',
    2026,
    second,
  ),
  armeniaResidenceGrounds: source(
    () => t('Служба миграции и гражданства Армении: основания временного вида на жительство'),
    'https://migration.mia.gov.am/en/acquiring-temporary-residence-status',
    2026,
    second,
  ),
  armeniaVisaFreeList: source(
    () => t('МИД Армении: граждане России въезжают без визы по всем видам паспортов'),
    'https://www.mfa.am/en/whoneedvisa/',
    2024,
    second,
  ),
  armeniaVisaFreeStay: source(
    () => t('МИД Армении: при безвизовом режиме — не более 180 дней в году'),
    'https://www.mfa.am/en/visa/',
    2026,
    second,
  ),
  kazakhstanMigration: source(
    () =>
      t(
        'Закон РК «О миграции населения», ст. 1, 35–37: разрешение работодателю и справка для самостоятельного трудоустройства',
      ),
    'https://adilet.zan.kz/rus/docs/Z1100000477',
    2026,
    second,
  ),
  kazakhstanNeoNomad: source(
    () => t('МИД Казахстана: виза Neo Nomad (B12-1) для удалённой работы, доход от $3 000 в месяц'),
    'https://www.gov.kz/memleket/entities/mfa-london/press/article/details/188964?directionId=5279&lang=en',
    2025,
    second,
  ),
  turkeyLabour: source(
    () =>
      t('Закон Турции № 6735 о международной рабочей силе, ст. 6–7: работа только по разрешению'),
    'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6735&MevzuatTur=1&MevzuatTertip=5',
    2026,
    second,
  ),
  turkeyResidence: source(
    () => t('Закон Турции № 6458 об иностранцах, ст. 30–31: виды вида на жительство'),
    'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6458&MevzuatTur=1&MevzuatTertip=5',
    2026,
    second,
  ),
  turkeyNomadNationalities: source(
    () =>
      t(
        'Генконсульство Турции в Хьюстоне: виза цифрового кочевника, список гражданств и документы (2026)',
      ),
    'https://houston-cg.mfa.gov.tr/Content/assets/consulate/images/localCache/1/ebc34ad1-dd9f-4248-9dc5-e52f24355a7c.pdf',
    2026,
    second,
  ),
  turkeyNomadDiploma: source(
    () => t('Генконсульство Турции в Нью-Йорке: виза цифрового кочевника, диплом вуза (2026)'),
    'https://newyork-cg.mfa.gov.tr/Content/assets/consulate/images/localCache/1/935ef080-0224-43f0-874a-646c248c7c8e.pdf',
    2026,
    second,
  ),
  uzbekistanEmployment: source(
    () =>
      t(
        'Закон Узбекистана «О занятости населения», ст. 107 и 111: подтверждение права на трудовую деятельность',
      ),
    'https://lex.uz/ru/docs/5055696',
    2026,
    second,
  ),
  belarusLabourMigration: source(
    () =>
      t(
        'Закон Беларуси «О внешней трудовой миграции» в редакции Закона № 233-З, ст. 25 и 28: специальное разрешение нанимателю',
      ),
    'https://pravo.by/upload/docs/op/H12200233_1672779600.pdf',
    2023,
    second,
  ),
  belarusVisaRules: source(
    () =>
      t(
        'Визовые правила Беларуси (постановление Совмина № 464 от 14.09.2026), п. 12: категории въездных виз',
      ),
    'https://pravo.by/upload/docs/op/C22600464_1789592400.pdf',
    2026,
    second,
  ),
  montenegroForeigners: source(
    () =>
      t(
        'Закон Черногории об иностранцах (Sl. list CG 12/2018), ст. 38: цели временного проживания и ВНЖ на 9 месяцев для поиска работы после учёбы или исследований',
      ),
    'https://www.sluzbenilist.me/propisi/334183',
    2018,
    second,
  ),
  montenegroForeigners2026: source(
    () =>
      t(
        'Изменения Закона Черногории об иностранцах (Sl. list CG 3/2026), ст. 18 и 60a: виза D и ВНЖ цифрового кочевника',
      ),
    'https://www.sluzbenilist.me/propisi/389913',
    2026,
    second,
  ),
  uzbekistanVisaCategories: source(
    () =>
      t(
        'Постановление Кабмина Узбекистана № 408, приложения 4 и 5: категории виз, IT-виза и безвизовый режим',
      ),
    'https://lex.uz/ru/docs/513096',
    2026,
    second,
  ),
  montenegroWorkPermit: source(
    () => t('Единая контактная точка Черногории: разрешение на временное проживание и работу'),
    'https://psc.gov.me/me/sektorske-informacije/ministarstvo-unutrasnjih-poslova/privremeni-boravak-i-rad-radna-dozvola',
    2026,
    second,
  ),
} as const;
