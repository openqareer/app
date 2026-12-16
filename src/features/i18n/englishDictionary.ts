import { messages } from '../../../shared/i18n/catalogs/en';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';

/** Отдельный кусок сборки: русскому интерфейсу он не грузится. */
export function activateEnglish(): void {
  const translator = createTranslator('en', messages);
  setTranslatorSource(() => translator);
}
