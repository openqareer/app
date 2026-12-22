/** Тексты досок-близнецов (один хост, два сайта) нужны недолго: хватает на соседний такт. */
const MAX = 500;

/** B891: текст по адресу карточки: один запрос, даже если карточка лежит на двух досках. */
export class TextByUrl {
  private readonly texts = new Map<string, string>();

  get(url: string): string | undefined {
    return this.texts.get(url);
  }

  remember(url: string, text: string): void {
    this.texts.set(url, text);
    if (this.texts.size > MAX) this.texts.delete(this.texts.keys().next().value as string);
  }
}
