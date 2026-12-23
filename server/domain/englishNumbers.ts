/** Цифры через пробел целиком: «1 340», «1 900–2 600», но и «8 800 555 35 35». */
const DIGIT_RUN = /\d+(?:[ \u00a0\u202f]\d+)+(?:\s?[-–—]\s?\d+(?:[ \u00a0\u202f]\d+)+)?/gu;
const AMOUNT = String.raw`[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+`;
const THOUSANDS = new RegExp(`^${AMOUNT}(?:\\s?[-–—]\\s?${AMOUNT})?$`, 'u');
/** Что стоит перед числом у телефона, номера и даты. */
const NOT_AMOUNT =
  /(?:[+\-–/.,\d]|\d\)\s*|(?:^|[^\p{L}])(?:phone|tel|telephone|mobile|cell|call|fax|whatsapp|id|no|iso|jan\p{L}*|feb\p{L}*|mar|march|apr\p{L}*|may|jun\p{L}*|jul\p{L}*|aug\p{L}*|sep\p{L}*|oct\p{L}*|nov\p{L}*|dec\p{L}*)[.:]?\s*)$/iu;
/** Продолжение того же номера: «800 555-35-35», «800 555 (12)». */
const GOES_ON = /^(?:[-–/]\d|\s?\(\d|[.,]\d)/u;

/** В английском тексте тысячи делит запятая: «1 340 changes» → «1,340 changes». */
export function withEnglishThousands(text: string): string {
  return text.replace(DIGIT_RUN, (run, at: number) => {
    const known =
      !THOUSANDS.test(run) ||
      NOT_AMOUNT.test(text.slice(0, at)) ||
      GOES_ON.test(text.slice(at + run.length));
    return known ? run : run.replace(/(?<=\d)\s(?=\d)/gu, ',');
  });
}
