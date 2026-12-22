import { isRussianInterface } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';

const IRREGULAR: Readonly<Record<string, string>> = {
  павел: 'Павлу',
  лев: 'Льву',
  пётр: 'Петру',
  петр: 'Петру',
};
const CONSONANT = /[бвгджзклмнпрстфхцчшщ]$/i;

/** Имя в дательном падеже; нет уверенной формы — undefined. Склонение — только русское. */
function dative(first: string): string | undefined {
  const irregular = IRREGULAR[first.toLocaleLowerCase('ru-RU')];
  if (irregular) return irregular;
  if (/ия$/i.test(first)) return `${first.slice(0, -1)}и`;
  if (/[ая]$/i.test(first)) return `${first.slice(0, -1)}е`;
  if (/й$/i.test(first)) return `${first.slice(0, -1)}ю`;
  return CONSONANT.test(first) ? `${first}у` : undefined;
}

/** Имя получателя в той форме, которой пользуется язык кабинета; нет уверенной формы — undefined. */
function addressee(fullName: string): string | undefined {
  const first = fullName.trim().split(/\s+/)[0] ?? '';
  if (!isRussianInterface()) return first || undefined;
  if (/^[A-Za-z][A-Za-z'-]*$/.test(first)) return first;
  return /^[А-ЯЁа-яё-]+$/.test(first) ? dative(first) : undefined;
}

/** «Написать Роману» — главное действие шапки карточки; латиницу не склоняем; без уверенного падежа — «знакомому». */
export function writeToLabel(fullName: string): string {
  const name = addressee(fullName);
  return name ? t('Написать {name}', { name }) : t('Написать знакомому');
}

/** «письмо Денису»: имя в той же форме; без уверенной формы — undefined. */
export function recipientDative(fullName: string): string | undefined {
  return addressee(fullName);
}

/** «Я написал Денису»: та же форма, что у «Написать …». */
export function writtenLabel(fullName: string): string {
  const name = addressee(fullName);
  // Без уверенного падежа не гадаем, кому: «Я написал».
  return name ? t('Я написал {name}', { name }) : t('Я написал');
}
