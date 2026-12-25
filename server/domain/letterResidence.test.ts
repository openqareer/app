import { describe, expect, it } from 'vitest';
import { headlineWithoutResidence, withoutResidence } from './letterResidence';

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

  describe('B946, 25.12: переезд и удалёнка уходят на всех языках кабинета', () =>
    cases([
      ['📍 Dubai-based | Available for Global Remote & Executive Relocation.', ''],
      [
        'Dubai-based | available for global remote & executive relocation. Contact me.',
        'Contact me.',
      ],
      [
        'Open to CTO roles. Dubai-based, available for global remote work and executive relocation.',
        'Open to CTO roles.',
      ],
      [
        'Базируюсь в Дубае | Готов к удалённой работе по всему миру и релокации на руководящую позицию.',
        '',
      ],
      ['Нахожусь в Дубае, доступен для удалённой работы по всему миру и переезда.', ''],
      ['I led IT. I am Dubai-based and open to relocation and remote work worldwide.', 'I led IT.'],
      ['I led IT. I would be happy to relocate to Riyadh for this role.', 'I led IT.'],
      ['I am a Dubai-based executive available for global remote work.', 'I am an executive.'],
      ['I am a COO open to relocation with 15 years of P&L.', 'I am a COO with 15 years of P&L.'],
      ['I am open to new challenges and relocation.', 'I am open to new challenges.'],
      ['I am looking for a fully remote COO role in SaaS.', 'I am looking for a COO role in SaaS.'],
      ['Опыт 15 лет. Готов к переезду.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Готов к переезду и командировкам.', 'Опыт 15 лет. Готов к командировкам.'],
      ['Готов переехать в Казань с семьёй. Опыт 15 лет.', 'Опыт 15 лет.'],
      [
        'Буду признателен. Сейчас я в Дубае, открыт к удалённой работе или релокации.',
        'Буду признателен.',
      ],
      [
        'Ищу роль в SaaS или AI-компаниях, готов к глобальному удалённому формату.',
        'Ищу роль в SaaS или AI-компаниях.',
      ],
      ['Открыт к удалённой работе и новым проектам.', 'Открыт к новым проектам.'],
      ['Ищу роль COO в удалённом формате.', 'Ищу роль COO.'],
      ['Формат работы: удалённо или гибридно.', ''],
      [
        'Ich wohne in Dubai und leite ein Team von 40 Personen.',
        'Ich leite ein Team von 40 Personen.',
      ],
      [
        '15 Jahre Erfahrung. Ich bin offen für Remote-Arbeit und einen Umzug.',
        '15 Jahre Erfahrung.',
      ],
      ['Je suis basé à Dubaï et disponible immédiatement.', 'Je suis disponible immédiatement.'],
      [
        'J’ai dirigé 250 personnes. Je suis ouvert au télétravail et à une relocalisation.',
        'J’ai dirigé 250 personnes.',
      ],
      [
        'Dirigí 250 personas. Vivo en Dubái y estoy dispuesto a reubicarme.',
        'Dirigí 250 personas.',
      ],
      [
        'Liderei 250 pessoas. Moro em Dubai e estou aberto a trabalho remoto.',
        'Liderei 250 pessoas.',
      ],
      [
        'Открыт к переезду и готов возглавить удалённую команду.',
        'Готов возглавить удалённую команду.',
      ],
      [
        'Готов к переезду, запустил удалённую поддержку клиентов.',
        'Запустил удалённую поддержку клиентов.',
      ],
      [
        'Ich bin umzugsbereit und habe das Remote-Team aufgebaut.',
        'Ich habe das Remote-Team aufgebaut.',
      ],
      ['I am open to relocation and to leading a new team.', 'I am open to leading a new team.'],
      ['I am ready to relocate and start immediately.', 'I am ready to start immediately.'],
      ['I am open to relocation and lead a team of 40.', 'I lead a team of 40.'],
      ['Je suis ouvert au télétravail et aux déplacements.', 'Je suis ouvert aux déplacements.'],
      ['Ich bin offen für Remote-Arbeit und Dienstreisen.', 'Ich bin offen für Dienstreisen.'],
      ['Estoy abierto al trabajo remoto y a nuevos retos.', 'Estoy abierto a nuevos retos.'],
      ['Estou aberto a trabalho remoto e a novos desafios.', 'Estou aberto a novos desafios.'],
      ['Готов к переезду и работе вахтой.', 'Готов к работе вахтой.'],
      ['Опыт 15 лет. Работаю удалённо из Тбилиси уже три года.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Открыт к предложениям с релокацией.', 'Опыт 15 лет.'],
      ['I led IT. Willing to relocate to Germany or the Netherlands.', 'I led IT.'],
      ['Ich bin bereit, umzuziehen.', ''],
      ['Tenho disponibilidade para mudança.', ''],
      ['Resido en México desde 2019.', ''],
      ['J’habite aux Émirats arabes unis.', ''],
    ]));

  it.each([
    'Руководил переездом офиса и релокацией 120 сотрудников.',
    'Готов обсудить релокацию вашей команды.',
    'Готов к переговорам и запуску офиса.',
    'Работал в Дубае и Куала-Лумпуре директором.',
    'I managed the relocation of 120 employees and remote onboarding.',
    'I am open to new challenges and building remote teams.',
    'Organisierte den Umzug von 40 Mitarbeitern und das Homeoffice.',
    'Ich leite ein Werk in Penang.',
    'Organicé el traslado de la fábrica y el trabajo remoto de 40 personas.',
    'Vivo en una cultura de resultados.',
    'Владимир | COO',
    'SaaS | FinTech | iGaming',
    'I am interested in remote patient monitoring systems.',
    'Ищу роль инженера в гибридном режиме работы двигателя.',
    'Vivo en primera persona cada proyecto.',
    'Ich lebe in diesem Beruf.',
    'Je vis au rythme de mes patients.',
    'HR | Relocation',
  ])('чужой переезд и удалённые команды остаются: %s', (body) =>
    expect(withoutResidence(body)).toBe(body),
  );

  it.each([
    ['COO | 250+ Team & P&L | Dubai · Remote', 'COO | 250+ Team & P&L'],
    ['COO · SaaS · Dubai', 'COO · SaaS'],
    ['CTO | Open to relocation', 'CTO'],
    ['COO, Fishance Berhad', 'COO, Fishance Berhad'],
  ])('заголовок для запроса письма: %s', (headline, cleaned) =>
    expect(headlineWithoutResidence(headline)).toBe(cleaned),
  );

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
    ['повторы «open to remote»', 'open to remote and '.repeat(600)],
    ['повторы «готов к переезду»', 'готов к переезду и '.repeat(600)],
    ['повторы «полностью»', `готов к ${'полностью '.repeat(200)}x`],
    ['повторы «ich bin»', 'ich bin offen für den '.repeat(550)],
    ['повторы «I am a»', `I am a ${'open to the '.repeat(900)}`],
    ['черта подряд', '| '.repeat(6_000)],
  ])('длинный текст не подвешивает сервер: %s', (_name, body) => {
    const started = performance.now();
    withoutResidence(body);
    expect(performance.now() - started).toBeLessThan(5_000);
  });
});
