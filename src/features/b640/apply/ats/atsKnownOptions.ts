import type { AtsForm } from './atsRun';
import type { AtsField, AtsOption } from './atsFormTypes';
import { identityFact, identityOf, type IdentityFacts } from './atsIdentity';
import { isBeyondForm } from './atsQuestions';

type ReadOptions = (key: string, query: string) => Promise<readonly AtsOption[] | null>;

const PLACES: ReadonlySet<ReturnType<typeof identityFact>> = new Set(['city', 'location']);

async function knownOptions(
  field: AtsField,
  form: AtsForm,
  facts: IdentityFacts,
  read: ReadOptions,
): Promise<AtsField> {
  if (field.kind !== 'combobox' || field.options.length > 0) return field;
  if (field.saved) {
    // Список открывается без набранного текста: на сайт ничего не уходит.
    const options = await read(field.key, '').catch(() => null);
    return options && options.length > 0 ? { ...field, options } : field;
  }
  // Набирается только место: имя, почта и телефон при чтении формы на сайт не уходят.
  if (!PLACES.has(identityFact(field, form.page))) return field;
  const query = identityOf(field, form.page, facts)?.split(',')[0]?.trim();
  if (!query) return field;
  const options = await read(field.key, query).catch(() => null);
  return options && options.length > 0 ? { ...field, options } : field;
}

/**
 * Список, который открывается только на набранный текст (город): варианты под данные профиля
 * читаются вместе с формой, и кандидат выбирает строку до отправки, а не после отказа формы.
 */
export async function withKnownOptions(
  form: AtsForm,
  facts: IdentityFacts,
  read: ReadOptions,
): Promise<AtsForm> {
  let page: readonly AtsField[] = [];
  // Меню на странице открывается одно: поля читаются по очереди.
  for (const field of form.page) {
    page = [...page, await knownOptions(field, form, facts, read)];
  }
  const next = { ...form, page };
  return isBeyondForm([...form.passed, ...page]) ? form : next;
}
