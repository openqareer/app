import { BlockList, isIP } from 'node:net';

/**
 * B906: опубликованные диапазоны адресов роботов, которым вендор их публикует.
 * Нужны только чтобы отличить настоящего робота от подписавшегося его именем: адрес запроса сравнивается
 * на лету и нигде не сохраняется. Если диапазонов нет (Anthropic, Яндекс, Bing, OpenAI и Perplexity в этом
 * снимке не загружены), робот остаётся «по заголовку, без проверки адреса».
 * Обновление: взять список у вендора и заменить массив, дату поправить.
 */
export const SEO_BOT_RANGES_SOURCES = {
  Googlebot: 'deploy/Caddyfile.openqareer, снимок googlebot.json от 04.11.2026',
  Applebot: 'https://search.developer.apple.com/applebot.json, creationTime 2026-09-15',
} as const;

const GOOGLEBOT = [
  '34.22.85.0/27',
  '34.64.82.64/28',
  '34.65.242.112/28',
  '34.80.50.80/28',
  '34.88.194.0/28',
  '34.89.10.80/28',
  '34.89.198.80/28',
  '34.96.162.48/28',
  '34.100.182.96/28',
  '34.101.50.144/28',
  '34.118.66.0/28',
  '34.118.254.0/28',
  '34.126.178.96/28',
  '34.146.150.144/28',
  '34.147.110.144/28',
  '34.151.74.144/28',
  '34.152.50.64/28',
  '34.154.114.144/28',
  '34.155.98.32/28',
  '34.165.18.176/28',
  '34.175.160.64/28',
  '34.176.130.16/28',
  '35.247.243.240/28',
  '66.249.64.0/23',
  '66.249.66.0/24',
  '66.249.67.0/26',
  '66.249.67.64/27',
  '66.249.68.0/22',
  '66.249.72.0/22',
  '66.249.76.0/23',
  '66.249.78.0/24',
  '66.249.79.0/26',
  '66.249.79.64/27',
  '66.249.79.128/25',
  '192.178.4.0/24',
  '192.178.5.0/27',
  '192.178.6.0/23',
  '2001:4860:4801::/48',
] as const;

const APPLEBOT = [
  '17.241.208.160/27',
  '17.241.193.160/27',
  '17.241.200.160/27',
  '17.166.192.48/28',
  '17.166.240.48/28',
  '17.166.248.48/28',
  '17.166.20.0/24',
  '17.166.21.0/24',
  '17.166.22.0/24',
  '17.166.23.0/24',
  '17.166.24.0/24',
  '17.166.25.0/24',
  '17.166.232.0/24',
  '17.166.233.0/24',
  '17.166.234.0/24',
  '17.166.235.0/24',
  '17.166.236.0/24',
  '17.166.237.0/24',
  '17.166.150.0/24',
  '17.166.151.0/24',
  '17.166.152.0/24',
  '17.166.153.0/24',
  '17.166.154.0/24',
  '17.166.155.0/24',
] as const;

export const SEO_BOT_RANGES: Readonly<Record<string, readonly string[]>> = {
  Googlebot: GOOGLEBOT,
  Applebot: APPLEBOT,
};

const lists = new Map<string, BlockList>();
function listFor(bot: string): BlockList | null {
  const ranges = SEO_BOT_RANGES[bot];
  if (!ranges) return null;
  let list = lists.get(bot);
  if (!list) {
    list = new BlockList();
    for (const cidr of ranges) {
      const [address, prefix] = cidr.split('/');
      list.addSubnet(address, Number(prefix), address.includes(':') ? 'ipv6' : 'ipv4');
    }
    lists.set(bot, list);
  }
  return list;
}

export type AddressVerdict = 'yes' | 'no' | 'na';

/** 'na' — у вендора нет загруженных диапазонов; адрес не сохраняется. */
export function verifyBotAddress(bot: string, address: string | undefined): AddressVerdict {
  const list = listFor(bot);
  if (!list) return 'na';
  if (!address) return 'no';
  const clean = address.startsWith('::ffff:') ? address.slice(7) : address;
  const family = isIP(clean);
  if (family === 0) return 'no';
  return list.check(clean, family === 6 ? 'ipv6' : 'ipv4') ? 'yes' : 'no';
}
