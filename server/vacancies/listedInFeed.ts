/**
 * B891: есть ли вакансия в официальной ленте площадки. Работодатель выключает страницу
 * вакансий на площадке и показывает их на своём сайте: ссылка отвечает 404, а вакансия открыта.
 */
import { readBoundedText } from '../connectors/readBoundedJson';

/** Лента не прочлась — о вакансии ничего не известно. */
export type FeedAnswer = 'listed' | 'absent' | 'unread';

/** Номера объявлений из ленты; `undefined` — это не лента. */
type FeedIds = ReadonlySet<string> | undefined;

interface Feed {
  readonly url: string;
  readonly id: string;
  readonly ids: (body: string) => FeedIds;
}

/** Тот же предел, что у чтения досок. */
const MAX_FEED_BYTES = 5_000_000;

const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const PERSONIO = /^https:\/\/([a-z0-9-]+\.jobs\.personio\.(?:de|com))\/job\/(\d+)/iu;
const ASHBY = new RegExp(`^https://jobs\\.ashbyhq\\.com/([^/?#]+)/(${UUID})`, 'iu');
const LEVER = new RegExp(`^https://jobs\\.(eu\\.)?lever\\.co/([^/?#]+)/(${UUID})`, 'iu');

function personioIds(body: string): FeedIds {
  if (!body.includes('<workzag-jobs')) return undefined;
  return new Set(Array.from(body.matchAll(/<id>(\d+)<\/id>/gu), (match) => match[1]!));
}

function ashbyIds(body: string): FeedIds {
  try {
    const { jobs } = JSON.parse(body) as { jobs?: { id?: string; isListed?: boolean }[] };
    if (!Array.isArray(jobs)) return undefined;
    return new Set(
      jobs.filter((job) => job.isListed !== false).map((job) => String(job.id).toLowerCase()),
    );
  } catch {
    return undefined;
  }
}

function feedOf(url: string): Feed | undefined {
  const [, host, number] = PERSONIO.exec(url) ?? [];
  if (host) return { url: `https://${host}/xml`, id: number!, ids: personioIds };
  const [, board, jobId] = ASHBY.exec(url) ?? [];
  if (board) {
    return {
      url: `https://api.ashbyhq.com/posting-api/job-board/${board}`,
      id: jobId!.toLowerCase(),
      ids: ashbyIds,
    };
  }
  const [, region = '', company, posting] = LEVER.exec(url) ?? [];
  // Lever отдаёт одно объявление по номеру: сам ответ 200 и есть «в ленте».
  return company
    ? {
        url: `https://api.${region}lever.co/v0/postings/${company}/${posting}`,
        id: posting!,
        ids: () => new Set([posting!]),
      }
    : undefined;
}

/** Мёртвые ссылки одной доски идут подряд: ленту на них читаем один раз. */
const FEED_MEMO_MS = 60_000;
const FEED_MEMO_SIZE = 8;

interface Reply {
  readonly status: number;
  readonly ids?: FeedIds;
}

async function read(response: Response, feed: Feed): Promise<Reply> {
  if (response.ok) {
    return {
      status: response.status,
      ids: feed.ids(await readBoundedText(response, MAX_FEED_BYTES)),
    };
  }
  await response.body?.cancel().catch(() => {});
  return { status: response.status };
}

/** `undefined` — у адреса нет официальной ленты, которую можно спросить. */
export function officialFeedAsker(get: (feedUrl: string) => Promise<Response>) {
  const memo = new Map<string, { readonly at: number; readonly reply: Promise<Reply> }>();

  function fetched(feed: Feed): Promise<Reply> {
    const known = memo.get(feed.url);
    if (known && Date.now() - known.at < FEED_MEMO_MS) return known.reply;
    const reply = get(feed.url).then((response) => read(response, feed));
    memo.delete(feed.url);
    memo.set(feed.url, { at: Date.now(), reply });
    if (memo.size > FEED_MEMO_SIZE) memo.delete(memo.keys().next().value!);
    return reply;
  }

  return async (url: string): Promise<FeedAnswer | undefined> => {
    const feed = feedOf(url);
    if (!feed) return undefined;
    try {
      const { status, ids } = await fetched(feed);
      if (status === 404 || status === 410) return 'absent';
      if (!ids) return 'unread';
      return ids.has(feed.id) ? 'listed' : 'absent';
    } catch {
      return 'unread';
    }
  };
}
