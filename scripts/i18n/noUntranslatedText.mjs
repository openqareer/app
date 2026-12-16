// B845: в переведённых разделах русский текст стоит только внутри `t()`.
const CYRILLIC = /[а-яё]/iu;

function insideTranslator(node) {
  for (let current = node; current.parent; current = current.parent) {
    const { parent } = current;
    if (
      parent.type === 'CallExpression' &&
      parent.callee.type === 'Identifier' &&
      parent.callee.name === 't' &&
      parent.arguments[0] === current
    ) {
      return true;
    }
  }
  return false;
}

export const noUntranslatedText = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { untranslated: 'Русский текст вне t(): на другом языке он останется русским.' },
  },
  create(context) {
    const check = (node, text) => {
      if (CYRILLIC.test(text) && !insideTranslator(node)) {
        context.report({ node, messageId: 'untranslated' });
      }
    };
    return {
      Literal: (node) => typeof node.value === 'string' && check(node, node.value),
      TemplateElement: (node) => check(node, node.value.cooked ?? node.value.raw),
      JSXText: (node) => check(node, node.value),
    };
  },
};

/**
 * Разделы, переведённые целиком. Пока пусто: экраны переводятся после чистки интерфейса
 * и приёмки владельцем. Раздел добавляется сюда в том же PR, что и его перевод.
 */
export const TRANSLATED_FILES = [];
