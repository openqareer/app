const NBSP = '\u00a0';

/** «28 %», «8 месяцев», «1,2 млн»: число не отрывается от знака и единицы при переносе. */
export const keepUnits = (text: string): string =>
  text.replace(/(\d)[ \u202f]+(?=[\p{L}\p{Sc}%‰\d])/gu, `$1${NBSP}`);
