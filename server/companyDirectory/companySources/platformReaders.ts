import { PLACEMENT_ROLLOUT_PROVIDERS } from '../../vacancies/placementBoardRollout';

/**
 * B910: which FreeHire labels we already read as one source of many companies. `whole` compares our
 * open vacancies with what FreeHire counted under the label on 24.12: from 80 % up the site is read
 * whole. A new connector adds its line here, and every company with that label changes its state.
 */
export interface PlatformReader {
  readonly label: string;
  /** Source id; a trailing `*` stands for every source with this prefix. */
  readonly sourceId: string;
  readonly whole: boolean;
}

const reader = (label: string, sourceId: string, whole: boolean): PlatformReader => ({
  label,
  sourceId,
  whole,
});

export const PLATFORM_READERS: readonly PlatformReader[] = [
  reader('hh', 'src-hh-search', false),
  reader('linkedin', 'src-linkedin-guest', false),
  reader('trudvsem', 'src-trudvsem', false),
  reader('indeed', 'src-indeed', false),
  reader('telegram', 'src-tg-*', false),
  reader('arbeitnow', 'src-arbeitnow', false),
  reader('remoteok', 'src-remoteok', false),
  reader('weworkremotely', 'src-weworkremotely', false),
  reader('geekjob', 'src-rss-geekjob', false),
  reader('habr_career', 'src-fh-habr-career', false),
  reader('himalayas', 'src-himalayas-api', true),
  reader('mycareersfuture', 'src-fh-mycareersfuture', true),
  reader('energyjobline', 'src-fh-energyjobline', true),
  reader('jobindex', 'src-fh-jobindex', true),
  reader('workwise', 'src-company-site-workwise', true),
  reader('getonbrd', 'src-getonbrd', true),
  reader('getmatch', 'src-fh-getmatch', true),
  reader('hackernews', 'src-hn-whoishiring', true),
  reader('amazon', 'src-amazon-jobs', true),
  reader('apple', 'src-apple-jobs', true),
  reader('sber', 'src-fh-sber', true),
  reader('mts', 'src-fh-mts', true),
  reader('megafon', 'src-fh-megafon', true),
  reader('x5', 'src-fh-x5', true),
  reader('rwb', 'src-fh-rwb', true),
  reader('vk', 'src-fh-vk', true),
  reader('yandex', 'src-fh-yandex', true),
  reader('lamoda', 'src-fh-lamoda', true),
  reader('rostelecom', 'src-fh-rostelecom', true),
];

/**
 * Sites without a reader whose vacancy page answered 403 or a bot check on 24.12 (one request each).
 * Never bypassed: only an official API or a permitted feed opens them.
 */
export const CLOSED_PLATFORMS: readonly string[] = [
  'adzuna',
  'bayt',
  'cadremploi',
  'devglobaljobs',
  'engage',
  'foundit',
  'hellowork',
  'infojobsbr',
  'jobgether',
  'jobleads',
  'jobstreet',
  'kariyernet',
  'occ',
  'seek',
  'startupjobs',
  'whatjobs-au',
  'whatjobs-br',
  'whatjobs-ca',
  'whatjobs-es',
  'whatjobs-fr',
  'whatjobs-sg',
  'whatjobs-uk',
];

/** Platforms of employer boards we may poll: a company only needs the address of its board. */
export const BOARD_PLATFORMS: readonly string[] = PLACEMENT_ROLLOUT_PROVIDERS;
