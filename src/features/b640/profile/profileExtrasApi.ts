import { withoutThousands } from '../../i18n/amountInput';
import { withCurrencyUnit } from '../../i18n/currencyUnit';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { apiFetch, readData } from '../../coach/apiClient';

const PROFILE_API = '/api/v1/candidate/profile';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** Потолок файла фото; тот же, что проверяет сервер. */
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const INCOME_MAX_RUBLES = 100_000_000;

export interface PhotoResult {
  readonly photoMediaId: string | null;
}

export interface ProfileIncome {
  /** Доход сейчас, в месяц на руки. */
  readonly current: number | null;
  readonly expected: number | null;
  /** B935: валюта суммы; нет поля — рубли. */
  readonly currentCurrency?: string;
  readonly expectedCurrency?: string;
}

/** Причина не отправлять файл; формат проверяет сервер по содержимому. */
export function photoFileError(file: { readonly size: number }): string | null {
  if (file.size === 0) return t('Подойдёт фото в JPEG или PNG.');
  return file.size > PHOTO_MAX_BYTES ? t('Фото больше 5 МБ.') : null;
}

/** До такой длинной стороны экран уменьшает снимок перед отправкой. */
const PHOTO_SEND_SIDE = 1280;
const PHOTO_SEND_QUALITY = 0.9;

/**
 * Уменьшает снимок в браузере и собирает его заново как JPEG: серверу не
 * приходится разбирать кадр с телефона на десятки мегапикселей, а метаданные
 * снимка (место, устройство) не покидают устройство кандидата.
 * Файл, который не открылся как картинка, отклоняется сразу.
 */
export async function preparePhoto(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(UNREADABLE_PHOTO);
  }
  try {
    const scale = Math.min(1, PHOTO_SEND_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error(UNREADABLE_PHOTO);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', PHOTO_SEND_QUALITY),
    );
    if (!blob) throw new Error(UNREADABLE_PHOTO);
    return blob;
  } finally {
    bitmap.close();
  }
}

export const UNREADABLE_PHOTO = t('Файл не открылся как фото.');

async function base64Of(file: Blob): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunk) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

/** Загружает своё фото. Уходит только содержимое: имя и тип файла сервер не принимает. */
export async function uploadPhoto(file: Blob): Promise<PhotoResult> {
  const response = await apiFetch(`${PROFILE_API}/photo`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ contentBase64: await base64Of(file) }),
  });
  return readData<PhotoResult>(response);
}

export async function removePhoto(): Promise<PhotoResult> {
  const response = await apiFetch(`${PROFILE_API}/photo`, { method: 'DELETE' });
  return readData<PhotoResult>(response);
}

/** p08 «Взять из LinkedIn»: снова ставит фото из последнего импорта LinkedIn. */
export async function takeLinkedinPhoto(): Promise<PhotoResult> {
  const response = await apiFetch(`${PROFILE_API}/photo/linkedin`, { method: 'POST' });
  return readData<PhotoResult>(response);
}

export interface ResumePhoto {
  /** «Фото в резюме»; по умолчанию включено. */
  readonly inResume: boolean;
}

export async function getResumePhoto(signal?: AbortSignal): Promise<ResumePhoto> {
  const response = await apiFetch(`${PROFILE_API}/photo/resume`, { signal });
  return readData<ResumePhoto>(response);
}

export async function saveResumePhoto(inResume: boolean): Promise<ResumePhoto> {
  const response = await apiFetch(`${PROFILE_API}/photo/resume`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ inResume }),
  });
  return readData<ResumePhoto>(response);
}

export async function getIncome(signal?: AbortSignal): Promise<ProfileIncome> {
  const response = await apiFetch(`${PROFILE_API}/income`, { signal });
  return readData<ProfileIncome>(response);
}

export async function saveIncome(income: ProfileIncome): Promise<ProfileIncome> {
  const response = await apiFetch(`${PROFILE_API}/income`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(income),
  });
  return readData<ProfileIncome>(response);
}

/** «Вернуть» у отменённой правки: применить её снова. */
export async function reapplyChange(changeId: string): Promise<void> {
  const response = await apiFetch(
    `${PROFILE_API}/history/${encodeURIComponent(changeId)}/reapply`,
    { method: 'POST' },
  );
  await readData<{ readonly reapplied: boolean }>(response);
}

/** Обозначения валюты поля: чужое в нём — ошибка, а не сумма в другой валюте. */
const CURRENCY_MARKS: Readonly<Record<string, RegExp>> = {
  RUB: /₽|\bRUB\b/gu,
  USD: /\$|\bUSD\b/gu,
  EUR: /€|\bEUR\b/gu,
  AED: /\bAED\b/gu,
};

/** Сумма из поля ввода в валюте `currency`: число, `null` для пустого поля или `'invalid'`. */
export function incomeAmount(text: string, currency: string): number | null | 'invalid' {
  const mark = CURRENCY_MARKS[currency];
  const digits = withoutThousands(mark ? text.replace(mark, '') : text);
  if (digits === '') return null;
  if (!/^\d+$/u.test(digits)) return 'invalid';
  const value = Number(digits);
  return value >= 1 && value <= INCOME_MAX_RUBLES ? value : 'invalid';
}

const RUBLES = new Intl.NumberFormat(interfaceLocale());

export function incomeLabel(value: number | null, currency = 'RUB'): string | null {
  if (value === null) return null;
  const amount = RUBLES.format(value);
  return currency === 'RUB'
    ? t('{value} ₽ на руки', { value: amount })
    : t('{salary} на руки', { salary: withCurrencyUnit(amount, currency) });
}

/** Валюта записанного «Дохода сейчас»; у пустого поля своей нет. */
export function incomeCurrency(income: ProfileIncome | null): string | undefined {
  return income?.current != null ? (income.currentCurrency ?? 'RUB') : undefined;
}

/** Новая «сумма сейчас»; ожидания и их валюта уходят на сервер как были. */
export function withCurrentIncome(
  income: ProfileIncome,
  current: number | null,
  currency: string,
): ProfileIncome {
  return {
    current,
    expected: income.expected,
    ...(current === null ? {} : { currentCurrency: currency }),
    ...(income.expectedCurrency ? { expectedCurrency: income.expectedCurrency } : {}),
  };
}
