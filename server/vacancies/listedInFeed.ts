/**
 * B891: есть ли вакансия в официальной ленте площадки. Работодатель выключает страницу
 * вакансий на площадке и показывает их на своём сайте: ссылка отвечает 404, а вакансия открыта.
 */

/** Лента не прочлась — о вакансии ничего не известно. */
export type FeedAnswer = 'listed' | 'absent' | 'unread';

interface Feed {
  readonly url: string;
  readonly answer: (body: string) => FeedAnswer;
}

const found = (listed: boolean): FeedAnswer => (listed ? 'listed' : 'absent');

const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const PERSONIO = /^https:\/\/([a-z0-9-]+\.jobs\.personio\.(?:de|com))\/job\/(\d+)/iu;
const ASHBY = new RegExp(`^https://jobs\\.ashbyhq\\.com/([^/?#]+)/(${UUID})`, 'iu');
const LEVER = new RegExp(`^https://jobs\\.(eu\\.)?lever\\.co/([^/?#]+)/(${UUID})`, 'iu');

function ashbyAnswer(body: string, id: string): FeedAnswer {
  try {
    const { jobs } = JSON.parse(body) as { jobs?: { id?: string; isListed?: boolean }[] };
    if (!Array.isArray(jobs)) return 'unread';
    const wanted = id.toLowerCase();
    return found(jobs.some((job) => job.id?.toLowerCase() === wanted && job.isListed !== false));
  } catch {
    return 'unread';
  }
}

function feedOf(url: string): Feed | undefined {
  const [, host, number] = PERSONIO.exec(url) ?? [];
  if (host) {
    return {
      url: `https://${host}/xml`,
      answer: (body) =>
        body.includes('<workzag-jobs') ? found(body.includes(`<id>${number}</id>`)) : 'unread',
    };
  }
  const [, board, jobId] = ASHBY.exec(url) ?? [];
  if (board) {
    return {
      url: `https://api.ashbyhq.com/posting-api/job-board/${board}`,
      answer: (body) => ashbyAnswer(body, jobId!),
    };
  }
  const [, region = '', company, posting] = LEVER.exec(url) ?? [];
  // Lever отдаёт одно объявление по номеру: сам ответ 200 и есть «в ленте».
  return company
    ? {
        url: `https://api.${region}lever.co/v0/postings/${company}/${posting}`,
        answer: () => 'listed',
      }
    : undefined;
}

/** Мёртвые ссылки одной доски идут подряд: ленту на них читаем один раз. */
const FEED_MEMO_MS = 60_000;
/** Ленты бывают в мегабайты: держим только последние. */
const FEED_MEMO_SIZE = 8;

interface Reply {
  readonly status: number;
  readonly body: string;
}

async function read(response: Response): Promise<Reply> {
  if (response.ok) return { status: response.status, body: await response.text() };
  await response.body?.cancel().catch(() => {});
  return { status: response.status, body: '' };
}

/** `undefined` — у адреса нет официальной ленты, которую можно спросить. */
export function officialFeedAsker(get: (feedUrl: string) => Promise<Response>) {
  const memo = new Map<string, { readonly at: number; readonly reply: Promise<Reply> }>();

  function fetched(feedUrl: string): Promise<Reply> {
    const known = memo.get(feedUrl);
    if (known && Date.now() - known.at < FEED_MEMO_MS) return known.reply;
    const reply = get(feedUrl).then(read);
    memo.delete(feedUrl);
    memo.set(feedUrl, { at: Date.now(), reply });
    if (memo.size > FEED_MEMO_SIZE) memo.delete(memo.keys().next().value!);
    return reply;
  }

  return async (url: string): Promise<FeedAnswer | undefined> => {
    const feed = feedOf(url);
    if (!feed) return undefined;
    try {
      const { status, body } = await fetched(feed.url);
      if (status >= 200 && status < 300) return feed.answer(body);
      return status === 404 || status === 410 ? 'absent' : 'unread';
    } catch {
      return 'unread';
    }
  };
}
