import { describe, expect, it } from 'vitest';
import { withoutResidence } from './letterResidence';

const cases = (rows: readonly (readonly [string, string])[]) =>
  it.each(rows)('%s', (before, after) => expect(withoutResidence(before)).toBe(after));

describe('B946: письмо не говорит, где кандидат живёт и как работает', () => {
  describe('фраза целиком уходит', () =>
    cases([
      [
        'Управлял P&L 920 млн ₽. Живу в Дубае, работаю удалённо. Готов обсудить детали.',
        'Управлял P&L 920 млн ₽. Готов обсудить детали.',
      ],
      ['Опыт 15 лет. Нахожусь в г. Дубай.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю удалённо, в офисе или гибридно.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю из дома и офиса.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Готов работать удалённо.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Рассматриваю удалённый формат.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю в Дубае.', 'Опыт 15 лет.'],
      ['I led IT. I live in Dubai and work remotely. Happy to talk.', 'I led IT. Happy to talk.'],
      ['I led IT. I am currently based in Dubai, UAE. Happy to talk.', 'I led IT. Happy to talk.'],
      ["I led IT. I'm open to remote or hybrid work.", 'I led IT.'],
      ['I led IT. I have the right to work in the UAE.', 'I led IT.'],
      ['I led IT. I do not require visa sponsorship.', 'I led IT.'],
      ['I led IT. I live and work in Dubai.', 'I led IT.'],
      ['I led IT. I work remotely from Dubai.', 'I led IT.'],
      ['I led IT. Based in Moscow, open to relocation.', 'I led IT.'],
      ['I led IT. Location: Dubai, UAE.', 'I led IT.'],
      ['Опыт 15 лет. Мой город: Дубай.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Сейчас я в Дубае и работаю удалённо.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Базируюсь в Дубае, часовой пояс UTC+4.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю удалённо из Дубая, часовой пояс GMT+4.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Живу в Дубае, часовой пояс — UTC+4.', 'Опыт 15 лет.'],
      ['I led IT. I am based in Dubai, time zone GMT+4.', 'I led IT.'],
      ['I led IT. I am based in Dubai and near the sea.', 'I led IT.'],
      ['Опыт 15 лет. Живу и работаю в Дубае.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Сам живу в Санкт-Петербурге.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. На данный момент проживаю в Казани.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Виза мне не нужна.', 'Опыт 15 лет.'],
      ['I led IT. I am comfortable working remotely.', 'I led IT.'],
      ['I led IT. I can work remotely or on-site.', 'I led IT.'],
      ['I led IT. I hold a UAE Golden Visa.', 'I led IT.'],
      ['I led IT. No visa sponsorship required.', 'I led IT.'],
      ['Опыт 15 лет. Живу с семьёй в Дубае с 2020 года.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. У меня есть рабочая виза и вид на жительство в ОАЭ.', 'Опыт 15 лет.'],
    ]));

  describe('остальная часть фразы остаётся', () =>
    cases([
      ['Живу в Дубае и руковожу командой из 250 человек.', 'Руковожу командой из 250 человек.'],
      [
        'Я операционный директор, живу в Дубае, 15 лет управляю P&L.',
        'Я операционный директор, 15 лет управляю P&L.',
      ],
      ['Я из Дубая, 15 лет в ИТ.', '15 лет в ИТ.'],
      ['Живу в Дубае, поэтому легко работаю с Азией.', 'Легко работаю с Азией.'],
      ['Живу в Дубае, где руковожу командой.', 'Руковожу командой.'],
      ['I live in Dubai, working with teams in Asia.', 'I work with teams in Asia.'],
      ['I am based in Dubai with 15 years of P&L.', 'I have 15 years of P&L.'],
      [
        'I am a team lead based in Dubai with 15 years in IT.',
        'I am a team lead with 15 years in IT.',
      ],
      ['15 лет руковожу ИТ и живу в Дубае.', '15 лет руковожу ИТ.'],
      ['I am based in Dubai and lead a team of 250.', 'I lead a team of 250.'],
      ['I am located in Dubai and available immediately.', 'I am available immediately.'],
      ["I'm based in Dubai and ready to start in January.", 'I am ready to start in January.'],
      ['I am living in Dubai and a certified PMP.', 'I am a certified PMP.'],
      ['I am based in Dubai and experienced in P&L.', 'I am experienced in P&L.'],
      ['I am based in Dubai and managed 40 people.', 'I managed 40 people.'],
      ['I am based in Dubai and looking for a COO role.', 'I am looking for a COO role.'],
      ['I am based in Dubai, a COO with 15 years of P&L.', 'I am a COO with 15 years of P&L.'],
      ['Based in Dubai, I lead IT teams.', 'I lead IT teams.'],
      [
        'I am a Dubai-based executive with 15 years of P&L.',
        'I am an executive with 15 years of P&L.',
      ],
      ['I am a COO based in Dubai with 15 years of P&L.', 'I am a COO with 15 years of P&L.'],
      ['I am a COO, based in Dubai, with 15 years of P&L.', 'I am a COO, with 15 years of P&L.'],
    ]));

  it.each([
    'В Fishance в Малайзии управлял выручкой $50M.',
    'Работаю в Fishance операционным директором.',
    'Работаю в Малайзии директором Fishance.',
    'Перевёл 200 сотрудников на удалённую работу.',
    'Готов возглавить удалённую команду.',
    'Нахожусь в поиске новой роли.',
    'Открыл офис в Дубае и руковожу им.',
    'I managed a factory located in Penang.',
    'I led a team based in Kuala Lumpur.',
    'I am COO of a Dubai-based company with 250 people.',
    'I built a cloud-based platform and an AI-based assistant.',
    'I am ready to lead your remote team.',
    'I led teams working remotely across Asia.',
    'I worked in Malaysia for Fishance.',
    // Замечание оркестратора 24.12: эти фразы очистка стирала.
    'Оформляла разрешения на работу для 120 иностранных сотрудников.',
    'Организовал рабочие визиты в 12 стран.',
    'Направляла на работу 300 кандидатов в год.',
    'Отвечала за рабочие визы и вид на жительство сотрудников.',
    'I handled visa sponsorship for 80 engineers.',
    'I processed work permits for 200 hires.',
    'I was able to manage 40 people remotely.',
    'I am able to lead teams working remotely.',
    'Работаю в офисе продаж Сбера руководителем группы.',
    'Работаю из Excel и Python каждый день.',
    'Мой город: проект для 40 тыс. жителей.',
    'Живу спортом и руковожу клубом из 200 человек.',
    // Кадровик.
    'Закрыла 60 вакансий за год, из них 20 на удалённую работу.',
    'Проверяю право на работу у иностранных кандидатов и веду кадровый учёт.',
    'Имею опыт оформления рабочих виз и приглашений.',
    'I verified the right to work of 300 new hires and ran onboarding.',
    'I built a hybrid work policy for 1,200 employees.',
    'Работаю с клиентами в 5 часовых поясах.',
    // Продавец.
    'Работаю в продажах 8 лет, живу результатом и веду 40 клиентов.',
    'Открыл продажи в Казани и Самаре, выручка выросла на 30 %.',
    'Работаю в Россети Москва руководителем проектов.',
    'I sell to clients based in Dubai and Riyadh.',
    'I am ready to work with remote customers and run on-site demos.',
    // Логист.
    'Живу и дышу логистикой: 200 рейсов в месяц из Китая.',
    'Работаю с портами Санкт-Петербурга и Владивостока, есть разрешение на работу с опасными грузами.',
    'I moved a warehouse located in Moscow to a new site in 6 weeks.',
    'I work with carriers from China and the UAE.',
    // Врач.
    'Работаю в стационаре, веду дистанционные консультации 30 пациентов в неделю.',
    'Нахожусь на связи с пациентами после операции.',
    'I work in a hospital and see 25 patients a day, including remote consultations.',
    'I am eligible to perform surgery and hold a medical licence.',
    // Разработчик.
    'Работаю из Linux, пишу на Go и Python, настроил удалённый доступ для 300 сотрудников.',
    'Предпочитаю работать с короткими релизами.',
    'I am a developer of tools for remote teams.',
    'Based in Penang, the plant produced 40 million units a year.',
    'I live by clean code and ship weekly.',
    // Проверка на новых фразах после исправления.
    'Готовлю документы на вид на жительство для семей сотрудников.',
    'Получила разрешение на работу для 40 водителей из Узбекистана.',
    'Имею разрешение на работу на высоте.',
    'Работаю в Казань Экспо координатором.',
    'Работаю в Дубае с 12 застройщиками и продаю квартиры.',
    'Готова работать в офисах продаж по всей области.',
    'Я из тех, кто доводит проекты до конца.',
    'Сейчас я в декрете, выхожу в марте.',
    'Сейчас работаю в Сбере и веду 12 проектов.',
    'Работаю дистанционно с 40 пациентами в неделю.',
    'Рассматриваю удалённые команды как норму: собрал две.',
    'Пишу из опыта: 12 лет в рознице.',
    'Место жительства клиентов проверяла по базе.',
    'Живу в режиме дедлайнов и закрываю кварталы.',
    'Нахожусь в Сбере на позиции архитектора 5 лет.',
    'I live for hard problems and have shipped 12 products.',
    'I work in Dubai Holding as a project manager.',
    'I am working with a Dubai-based client on a new store.',
    'As a recruiter I hired 40 engineers based in Berlin.',
    'I led the opening of a clinic in Dubai, based in the city centre.',
    'I have work permit experience across 5 countries.',
    'I am open to feedback and ready to lead a hybrid team of 20.',
    'I am available to visit on-site clients in Riyadh.',
    'I work remotely with 40 patients a week.',
    'Our office location: a new hub for 300 people.',
    'I am from an engineering family and have built 3 factories.',
    'I am a manager of nurses based in Moscow.',
    'I work from data, not opinions.',
    'Здравствуйте!\n\nОткликаюсь на вакансию «Руководитель, удалённо».\n\n\nАлексей',
  ])('опыт не трогаем: %s', (body) => expect(withoutResidence(body)).toBe(body));

  it('пустой абзац не остаётся', () => {
    expect(
      withoutResidence(
        'Здравствуйте!\n\nЖиву в Дубае, работаю удалённо.\n\nРезюме приложил.\n\nАлексей',
      ),
    ).toBe('Здравствуйте!\n\nРезюме приложил.\n\nАлексей');
  });

  it('повторная очистка ничего не меняет', () => {
    const once = withoutResidence('Я операционный директор, живу в Дубае, 15 лет управляю P&L.');
    expect(withoutResidence(once)).toBe(once);
  });

  it.each([
    ['заглавные подряд', `Живу в Дубае, ${'A'.repeat(12_000)}1`],
    ['слова с заглавной', `Живу в Дубае, ${'Ab '.repeat(4_000)}1`],
    ['заглавные и город в конце', `Работаю в ${'Аб '.repeat(3_900)}Москве.`],
    ['повторы «Ab-based»', 'Ab-based '.repeat(1_300)],
    ['повторы «open»', 'open '.repeat(2_400)],
  ])('длинный текст не подвешивает сервер: %s', (_name, body) => {
    const started = performance.now();
    withoutResidence(body);
    expect(performance.now() - started).toBeLessThan(5_000);
  });
});
