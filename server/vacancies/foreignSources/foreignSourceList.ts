/**
 * B907: источники, читавшие сайт другого работодателя. Список просмотрен поимённо: вакансии
 * настоящие, но их хозяин указан справа. Доски и сайты хозяев остаются включены.
 */
export interface ForeignSource {
  readonly companyKey: string;
  /** Под этим именем источник записывал чужие вакансии. */
  readonly wrongName: string;
  readonly sourceId: string;
  readonly owner: SiteOwner;
}

export interface SiteOwner {
  readonly name: string;
  readonly sources: readonly string[];
}

const WAVE: SiteOwner = {
  name: 'Wave',
  sources: ['src-company-site-wave', 'ats-greenhouse-wavemm1'],
};
const SPEAK: SiteOwner = { name: 'Speak', sources: ['ats-ashby-speak', 'src-company-site-speak'] };
const ASCEND: SiteOwner = {
  name: 'Ascend',
  sources: ['ats-greenhouse-ascend21', 'src-company-site-ascend'],
};

const siteOf = (companyKey: string, wrongName: string, owner: SiteOwner): ForeignSource => ({
  companyKey,
  wrongName,
  sourceId: `src-company-site-${companyKey}`,
  owner,
});

/** Первая порция: 11 источников. Остальные только после её сверки. */
export const FOREIGN_SOURCES: readonly ForeignSource[] = [
  siteOf('wave-logistic', 'Wave Logistic', WAVE),
  siteOf('wave-auto', 'Wave auto', WAVE),
  siteOf(
    'wave-visas-immigration-consultants-in-delhi',
    'Wave Visas Immigration Consultants in Delhi',
    WAVE,
  ),
  siteOf('speak-today-yazykovaya-studiya', 'Speak-Today языковая студия', SPEAK),
  siteOf('speak-ngo-semenova-o-d', 'Speak nGo (Семенова О. Д.)', SPEAK),
  siteOf('speak-english-school-ip-pishnenko-e', 'Speak English School (Ип Пишненко Е)', SPEAK),
  siteOf('ascend-public-charter-schools', 'Ascend Public Charter Schools', ASCEND),
  siteOf('ascend-real-estate', 'Ascend Real Estate', ASCEND),
  siteOf('ascend-advanced-therapies-fl', 'Ascend Advanced Therapies FL, Inc.', ASCEND),
  siteOf('ascend-wellness', 'Ascend Wellness Holdings', ASCEND),
  siteOf(
    'ascend-wellness-cse-aawh-u-otcqxaawh',
    'Ascend Wellness Holdings (CSE: AAWH.U / OTCQX:AAWH)',
    ASCEND,
  ),
];
