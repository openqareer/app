// B845: что не так со словарём относительно кода.
import { compileMessage } from '@lingui/message-utils/compileMessage';

/** Имена подстановок сообщения, вместе с вложенными в формы числа. */
export function placeholders(message) {
  const names = new Set();
  const visit = (tokens) => {
    if (!Array.isArray(tokens)) return;
    for (const token of tokens) {
      if (!Array.isArray(token)) continue;
      const [name, , forms] = token;
      names.add(name);
      if (forms && typeof forms === 'object') Object.values(forms).forEach(visit);
    }
  };
  visit(compileMessage(message));
  return [...names].sort();
}

/** Формы числа перевода, которых у языка нет или не хватает: «few» в немецком никогда не покажут. */
export function pluralProblems(message, language) {
  const known = new Set(new Intl.PluralRules(language).resolvedOptions().pluralCategories);
  // «many» испанского, французского и португальского — только миллионы: для них хватает «other».
  const needed = [...known].filter((form) => form !== 'many' || known.has('few'));
  const problems = [];
  const visit = (tokens) => {
    if (!Array.isArray(tokens)) return;
    for (const token of tokens) {
      if (!Array.isArray(token)) continue;
      const [name, type, forms] = token;
      if (!forms || typeof forms !== 'object') continue;
      if (type === 'plural') {
        const given = Object.keys(forms).filter(
          (form) => form !== 'offset' && !/^\d+$/u.test(form),
        );
        const extra = given.filter((form) => !known.has(form));
        const missing = needed.filter((form) => !given.includes(form));
        if (extra.length) problems.push(`{${name}}: лишние формы ${extra.join(', ')}`);
        if (missing.length) problems.push(`{${name}}: нет форм ${missing.join(', ')}`);
      }
      Object.values(forms).forEach(visit);
    }
  };
  visit(compileMessage(message));
  return problems;
}

const place = ({ file, line }) => `${file}:${line}`;

function codeProblems(messages) {
  const texts = new Map();
  return messages.flatMap((item) => {
    const problems = [];
    const known = texts.get(item.id);
    if (known !== undefined && known !== item.message) {
      problems.push(`${place(item)}: у ключа «${item.id}» два разных русских текста`);
    }
    texts.set(item.id, item.message);
    // На сервере язык известен только внутри запроса: модуль вычислится один раз и по-русски.
    if (item.moduleLevel && /^(?:server|shared)\//u.test(item.file)) {
      problems.push(`${place(item)}: t() на уровне модуля — перенесите вызов в функцию`);
    }
    return problems;
  });
}

function translationProblem(item, entry, language) {
  if (!entry || entry.obsolete) return `${place(item)}: «${item.id}» нет в словаре`;
  if (!entry.translation) return `${place(item)}: «${item.id}» без перевода`;
  const wanted = placeholders(item.message).join(', ');
  const given = placeholders(entry.translation).join(', ');
  if (wanted !== given) {
    return `${place(item)}: в переводе «${item.id}» подстановки [${given}] вместо [${wanted}]`;
  }
  const forms = pluralProblems(entry.translation, language);
  return forms.length ? `${place(item)}: в переводе «${item.id}» ${forms.join('; ')}` : null;
}

/** Пустой список — словарь полон и лишнего в нём нет. */
export function catalogProblems(messages, catalog, language) {
  const used = new Set(messages.map((item) => item.id));
  const orphans = Object.keys(catalog)
    .filter((id) => !used.has(id))
    .map((id) => `«${id}» есть в словаре, но не в коде`);
  const translations = messages.map((item) => translationProblem(item, catalog[item.id], language));
  return [...codeProblems(messages), ...translations.filter(Boolean), ...orphans];
}
