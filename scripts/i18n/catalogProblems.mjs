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

function translationProblem(item, entry) {
  if (!entry || entry.obsolete) return `${place(item)}: «${item.id}» нет в словаре`;
  if (!entry.translation) return `${place(item)}: «${item.id}» без перевода`;
  const wanted = placeholders(item.message).join(', ');
  const given = placeholders(entry.translation).join(', ');
  return wanted === given
    ? null
    : `${place(item)}: в переводе «${item.id}» подстановки [${given}] вместо [${wanted}]`;
}

/** Пустой список — словарь полон и лишнего в нём нет. */
export function catalogProblems(messages, catalog) {
  const used = new Set(messages.map((item) => item.id));
  const orphans = Object.keys(catalog)
    .filter((id) => !used.has(id))
    .map((id) => `«${id}» есть в словаре, но не в коде`);
  const translations = messages.map((item) => translationProblem(item, catalog[item.id]));
  return [...codeProblems(messages), ...translations.filter(Boolean), ...orphans];
}
