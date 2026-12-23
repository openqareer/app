/* B568: interview questions. Hub search, question filters and the 5-question quiz.
 * Nothing leaves the page: the quiz score is counted locally and leads to sign-up. */
export function scoreQuiz(items, answers) {
  return items.reduce((score, item, index) => score + (answers[index] === item.correct ? 1 : 0), 0);
}

function text(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

/* B920: подписи приходят со страницы на её языке; сам скрипт слов не знает. */
const fill = (template, values) =>
  template.replace(/\[(\w+)\]/g, (mark, key) => (key in values ? values[key] : mark));

/* B574: on phones the list shows five professions until «Показать все профессии». */
function bindMore(root) {
  const button = root.querySelector('[data-iq-more]');
  const list = root.querySelector('#iq-list');
  if (!button || !list) return;
  const more = button.textContent;
  button.addEventListener('click', () => {
    const open = list.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? button.dataset.iqLess : more;
  });
}

function bindSearch(root) {
  const input = root.querySelector('[data-iq-search]');
  const list = root.querySelector('#iq-list');
  const empty = root.querySelector('[data-iq-empty]');
  if (!input || !list) return;
  const locale = root.documentElement.lang || 'ru';
  input.addEventListener('input', () => {
    const query = input.value.trim().toLocaleLowerCase(locale);
    list.classList.toggle('is-searching', Boolean(query));
    let visible = 0;
    for (const item of list.querySelectorAll('li')) {
      const match = !query || item.textContent.toLocaleLowerCase(locale).includes(query);
      item.hidden = !match;
      if (match) visible += 1;
    }
    if (empty) empty.hidden = visible > 0;
  });
}

function bindFilters(root) {
  const buttons = [...root.querySelectorAll('[data-iq-filter]')];
  const questions = [...root.querySelectorAll('.iq-q[data-kind]')];
  for (const button of buttons)
    button.addEventListener('click', () => {
      const kinds = button.dataset.iqFilter.split(' ');
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      for (const question of questions)
        question.hidden = !(kinds.includes('all') || kinds.includes(question.dataset.kind));
    });
}

function renderResult(box, data, score) {
  const words = data.text;
  box.replaceChildren(text('b', fill(words.score, { score, n: data.items.length })));
  box.append(
    text(
      'p',
      data.locked > 0 ? fill(words.locked, { questions: data.lockedLabel }) : words.unlocked,
      'ps-soft',
    ),
  );
  const link = text('a', data.locked > 0 ? words.openRest : words.toTrainer, 'ps-btn is-primary');
  link.href = data.signup;
  box.append(link);
}

function bindQuiz(root) {
  const quiz = root.querySelector('[data-iq-quiz]');
  const raw = quiz?.querySelector('[data-iq-quiz-data]');
  if (!quiz || !raw) return;
  let data;
  try {
    data = JSON.parse(raw.textContent);
  } catch {
    quiz.hidden = true;
    return;
  }
  const box = quiz.querySelector('[data-iq-box]');
  const next = quiz.querySelector('[data-iq-next]');
  const step = quiz.querySelector('[data-iq-step]');
  const bar = quiz.querySelector('[data-iq-bar]');
  const answers = [];
  let index = 0;

  function show() {
    const item = data.items[index];
    step.textContent = fill(data.text.step, { i: index + 1, n: data.items.length });
    bar.style.width = `${(index / data.items.length) * 100}%`;
    next.disabled = true;
    next.textContent = index === data.items.length - 1 ? data.text.finish : data.text.next;
    box.replaceChildren(text('b', item.question));
    item.options.forEach((option, k) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'iq-opt';
      button.dataset.k = String(k);
      button.setAttribute('aria-pressed', 'false');
      button.append(text('span', '', 'iq-mk'), text('span', option));
      box.append(button);
    });
    box.append(Object.assign(text('p', '', 'iq-expl'), { hidden: true }));
    bindOptions();
  }

  function bindOptions() {
    const item = data.items[index];
    const options = [...box.querySelectorAll('.iq-opt')];
    const explain = box.querySelector('.iq-expl');
    for (const option of options)
      option.addEventListener('click', () => {
        if (answers[index] !== undefined) return;
        const chosen = Number(option.dataset.k);
        answers[index] = chosen;
        const right = chosen === item.correct;
        for (const other of options) other.setAttribute('aria-pressed', String(other === option));
        option.classList.add(right ? 'is-right' : 'is-wrong');
        explain.replaceChildren(
          text(
            'b',
            `${right ? data.text.right : fill(data.text.stronger, { k: item.correct + 1 })} `,
          ),
          document.createTextNode(item.explain),
        );
        explain.hidden = false;
        next.disabled = false;
        bar.style.width = `${((index + 1) / data.items.length) * 100}%`;
      });
  }

  next.addEventListener('click', () => {
    if (index < data.items.length - 1) {
      index += 1;
      show();
      return;
    }
    step.textContent = data.text.finish;
    next.hidden = true;
    renderResult(box, data, scoreQuiz(data.items, answers));
  });
  bindOptions();
}

if (typeof document !== 'undefined') {
  bindSearch(document);
  bindMore(document);
  bindFilters(document);
  bindQuiz(document);
}
