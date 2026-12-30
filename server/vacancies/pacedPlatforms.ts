/**
 * B761: площадки с темпом один запрос в секунду. Общая на всех очередь и полоса
 * без учёта этого темпа давали ~300 опросов, которые ждали друг друга часами.
 * Очередь теперь своя у каждой площадки, а в работе опросов не больше, чем она
 * успевает.
 */
import { inStage } from './syncStages';

/** Поддомены клиентов ведут на одну площадку, поэтому считаются вместе. */
const PACED_PLATFORMS = [
  'pandape.infojobs.com.br',
  'pandape.computrabajo.com',
  'workstream.us',
  'gohire.io',
  // B910: у каждого клиента UKG свой поддомен; так в работе не больше 12 их досок сразу.
  'rec.pro.ukg.net',
  // B910: 5,5 тысяч досок isolved, у каждой свой поддомен.
  'applicantpro.com',
  'isolvedhire.com',
] as const;

const INTERVAL_MS = 1_000;

/**
 * Волна начинается раз в 5 минут, очередь за это время пропускает 300 запросов;
 * доска стоит в среднем 1–15. Двенадцать досок ждут свой запрос не дольше 12 с.
 */
export const PACED_IN_FLIGHT_LIMIT = 12;
/** B911: GoHire пропускает запрос в 3 с — двенадцать досок делили бы его по карточке на доску. */
const OWN_IN_FLIGHT_LIMITS: Readonly<Record<string, number>> = { 'gohire.io': 2 };

export function pacedPlatformOf(url: string): string | undefined {
  // Разбор адреса дорогой, а площадок с темпом единицы: чужие отсеиваются по подстроке.
  const lower = url.toLowerCase();
  if (!PACED_PLATFORMS.some((platform) => lower.includes(platform))) return undefined;
  if (!URL.canParse(url)) return undefined;
  const host = new URL(url).hostname.toLowerCase();
  return PACED_PLATFORMS.find((platform) => host === platform || host.endsWith(`.${platform}`));
}

/** Незнакомый адрес (свой домен, переезд) получает очередь на хост, а не на ссылку. */
function hostOf(url: string): string {
  return URL.canParse(url) ? new URL(url).hostname.toLowerCase() : 'unknown';
}

export interface PacerClock {
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
}

export type PlatformPacer = (url: string, clock: PacerClock) => Promise<void>;

export function createPlatformPacer(): PlatformPacer {
  const tails = new Map<string, Promise<void>>();
  const nextAt = new Map<string, number>();
  return async (url, clock) => {
    const platform = pacedPlatformOf(url) ?? hostOf(url);
    const now = clock.now ?? Date.now;
    const sleep =
      clock.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
    await inStage('queue_paced', () => {
      const turn = (tails.get(platform) ?? Promise.resolve()).then(async () => {
        const delay = Math.max(0, (nextAt.get(platform) ?? 0) - now());
        if (delay > 0) await sleep(delay);
        nextAt.set(platform, now() + INTERVAL_MS);
      });
      tails.set(
        platform,
        turn.catch(() => undefined),
      );
      return turn;
    });
  };
}

/**
 * Пропускает готовых, спрошенных по порядку, пока им есть место в очереди площадки. Каждого
 * спрашивать один раз: ответ «да» место занимает.
 */
export function pacedAdmission<T>(
  running: readonly T[],
  urlOf: (item: T) => string,
): (item: T) => boolean {
  const used = new Map<string, number>();
  const take = (item: T): boolean => {
    const platform = pacedPlatformOf(urlOf(item));
    if (!platform) return true;
    const count = used.get(platform) ?? 0;
    used.set(platform, count + 1);
    return count < (OWN_IN_FLIGHT_LIMITS[platform] ?? PACED_IN_FLIGHT_LIMIT);
  };
  running.forEach(take);
  return take;
}
