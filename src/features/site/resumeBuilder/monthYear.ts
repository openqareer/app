const MONTHS: Record<string, string> = {
  янв: '01',
  фев: '02',
  мар: '03',
  апр: '04',
  ма: '05',
  июн: '06',
  июл: '07',
  авг: '08',
  сен: '09',
  окт: '10',
  ноя: '11',
  дек: '12',
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

/** «2021-03», «03.2021», «март 2021», «Mar 2021» → «03.2021»; anything vaguer stays empty. */
export function monthYear(value?: string): string {
  const text = (value ?? '').trim().toLowerCase();
  const iso = /^((?:19|20)\d{2})-(\d{1,2})/u.exec(text);
  if (iso) return `${iso[2].padStart(2, '0')}.${iso[1]}`;
  const dotted = /^(\d{1,2})[./]((?:19|20)\d{2})$/u.exec(text);
  if (dotted) return `${dotted[1].padStart(2, '0')}.${dotted[2]}`;
  const named = /^([a-zа-яё]+)\.?\s+((?:19|20)\d{2})$/u.exec(text);
  if (named) {
    const key = Object.keys(MONTHS).find((prefix) => named[1].startsWith(prefix));
    if (key) return `${MONTHS[key]}.${named[2]}`;
  }
  return '';
}
