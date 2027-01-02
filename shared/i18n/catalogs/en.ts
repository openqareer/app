/*eslint-disable*/import type{Messages}from"@lingui/core";export const messages=JSON.parse('{\
"{time} по Москве":[["time"]," Moscow time"],\
"Вход в приложение OpenQareer":["Sign-in to the OpenQareer app"],\
"Вход и безопасность":["Sign-in and security"],\
"Выполнен вход в ваш аккаунт OpenQareer: «{device}», {when}.":["Someone signed in to your OpenQareer account: “",["device"],"”, ",["when"],"."],\
"Если это были не вы, завершите эту сессию в «Вход и безопасность» и смените пароль.":["If this wasn’t you, end this session under Sign-in and security and change your password."],\
"Здравствуйте, {name}!":["Hello ",["name"],","],\
"Здравствуйте!":["Hello,"],\
"Адрес уже подтверждён. Войдите в кабинет.":["This address is already confirmed. Sign in to your workspace."],\
"Временные и одноразовые почтовые ящики не поддерживаются. Пожалуйста, укажите постоянный рабочий или личный email.":["Temporary and disposable email addresses are not supported. Please use a permanent work or personal email."],\
"Для смены email потребуется отдельное подтверждение нового адреса.":["Changing your email requires confirming the new address."],\
"Код не подходит. Проверьте письмо и попробуйте ещё раз.":["That code doesn\'t match. Check the email and try again."],\
"Лимит отправки кода исчерпан. Попробуйте позже.":["You have reached the limit for code requests. Try again later."],\
"Не удалось отправить письмо с кодом. Попробуйте ещё раз.":["Couldn\'t send the email with the code. Try again."],\
"Повторно отправить код можно через {seconds} с.":["You can request another code in ",["seconds"]," s."],\
"Попытки закончились. Отправьте новый код.":["No attempts left. Request a new code."],\
"Срок действия кода закончился. Отправьте новый код.":["This code has expired. Request a new one."],\
"У этого адреса почта не принимается. Проверьте домен после @.":["This address doesn\'t accept email. Check the part after the @."],\
"Введите email адрес.":["Enter an email address."],\
"Некорректный формат email адреса.":["This email address isn’t valid."],\
"Политика обработки персональных данных":["Privacy policy"],\
"Ваш код подтверждения: {code}. Он действует 15 минут. Если это были не вы, проигнорируйте письмо.":["Your verification code is ",["code"],". It is valid for 15 minutes. If you did not request it, ignore this email."],\
"Код подтверждения email — OpenQareer":["Your OpenQareer verification code"],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID на устройстве «{device}».":["Touch ID / Face ID sign-in was added to your OpenQareer account on “",["device"],"”."],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID.":["Touch ID / Face ID sign-in was added to your OpenQareer account."],\
"Добавлен вход по Touch ID / Face ID — OpenQareer":["Touch ID / Face ID sign-in added to OpenQareer"],\
"Если это были не вы, смените пароль: при сбросе пароля все ключи входа удаляются.":["If this wasn’t you, change your password. Resetting the password removes all passkeys."],\
"Если вы не запрашивали сброс, ничего делать не нужно.":["If you did not request a reset, you can ignore this email."],\
"Задать новый пароль":["Set a new password"],\
"Мы получили запрос на сброс пароля. Ссылка действует один час и сработает только один раз.":["We received a request to reset your password. The link works once and expires in one hour."],\
"Сброс пароля":["Reset your password"],\
"Сброс пароля — OpenQareer":["Reset your OpenQareer password"],\
"Автопродление можно отключить в OpenQareer в разделе «Подписка и оплата». При отмене доступ останется до конца оплаченного периода.":["You can turn off auto-renewal in OpenQareer under “Subscription and billing.” If you cancel, you keep access until the end of the paid period."],\
"Здравствуйте.":["Hello,"],\
"Списание за тариф {plan} {chargeAt}":[["plan"]," plan payment on ",["chargeAt"]],\
"Списание за тариф {plan} запланировано на {chargeAt}. Сумма — {amount}.":["Your ",["plan"]," plan payment is scheduled for ",["chargeAt"],". The amount is ",["amount"],"."],\
"Автопродление пока недоступно. Оплатите тариф на месяц.":["Auto-renewal isn’t available yet. Pay for one month instead."],\
"Активная подписка не найдена.":["No active subscription found."],\
"Вы уже используете этот тариф или выше.":["You’re already on this plan or a higher one."],\
"Выберите доступный платный тариф.":["Choose an available paid plan."],\
"Дождитесь подтверждения текущего платежа.":["Wait until the current payment is confirmed."],\
"Заказ не найден.":["Order not found."],\
"История платежей временно недоступна.":["Payment history is temporarily unavailable."],\
"Не удалось создать ссылку на оплату.":["Couldn’t create a payment link."],\
"Нужна действующая сессия кандидата.":["Sign in to your account to continue."],\
"Оплата временно недоступна.":["Payment is temporarily unavailable."],\
"Оплата не началась. Создайте новый заказ.":["The payment didn’t start. Create a new order."],\
"Передайте корректный Idempotency-Key.":["Provide a valid Idempotency-Key."],\
"Подтвердите email перед оплатой.":["Confirm your email before paying."],\
"Пробный Pro временно недоступен. Попробуйте позже.":["The Pro trial is temporarily unavailable. Try again later."],\
"Пробный период больше не предоставляется":["The trial is no longer available"],\
"Проверьте номер заказа.":["Check the order number."],\
"Проверьте параметры списка чеков.":["Check the receipt list parameters."],\
"Создание ссылки на оплату ещё выполняется.":["The payment link is still being created."],\
"Состояние оплаты временно недоступно.":["Payment status is temporarily unavailable."],\
"Управление подпиской временно недоступно.":["Subscription settings are temporarily unavailable."],\
"Управление тарифом временно недоступно.":["Plan settings are temporarily unavailable."],\
"Цена изменилась. Проверьте новую и нажмите ещё раз.":["The price has changed. Check the new price and press again."],\
"Этот ключ уже использован для другого тарифа.":["This key has already been used for another plan."],\
"Оплата тарифа {plan}":["Payment for the ",["plan"]," plan"],\
"{feature}: доступно на тарифе {plan} и выше.":[["feature"],": available on ",["plan"]," and higher."],\
"Адаптация на новом месте":["Onboarding in a new job"],\
"Ведение аккаунта и оптимизация профиля LinkedIn":["LinkedIn profile and account management"],\
"Вопросы к собеседованиям":["Interview questions"],\
"Помощь в торге по офферу":["Offer negotiation help"],\
"Проверка навыков":["Skill checks"],\
"Разбор прохождения интервью":["Interview review"],\
"Хочу в компанию: поиск связей для рекомендаций":["Finding people who can refer you to target companies"],\
"Цели и KPI в карьерном дневнике":["Goals and KPIs in your career journal"],\
"{label} не входят в ваш тариф.":[["label"],": not included in your plan."],\
"{label}: без лимита.":[["label"],": unlimited."],\
"{label}: квота месяца исчерпана ({limit}).":[["label"],": monthly limit reached (",["limit"],")."],\
"Автоотклики":["Auto-apply"],\
"Больше — на тарифе {plan}.":["Get more on ",["plan"],"."],\
"Диалоги консультанта":["AI coach conversations"],\
"Отклики с резюме и письмом":["Applications with a resume and letter"],\
"Тренировки интервью":["Interview practice"],\
"Черновики LinkedIn":["LinkedIn drafts"],\
"Действия требуют обязательного подтверждения кандидатом":["Actions require your explicit confirmation."],\
"Исполнитель действий не подключён к сессии на этом устройстве. Действия не запускались.":["The action runner isn’t connected to the session on this device. No actions were run."],\
"Подключите свою сессию {platform} в приложении для компьютера.":["Connect your ",["platform"]," session in the desktop app."],\
"Сессия площадки не совпадает с аккаунтом кандидата.":["The job site session doesn’t match your account."],\
"Ссылка действия должна вести на выбранную площадку по защищённому соединению.":["The action link must lead to the chosen job site over a secure connection."],\
"Суточный лимит действий исчерпан или сейчас действуют тихие часы.":["The daily action limit has been reached, or quiet hours are in effect."],\
"Требуется согласие кандидата на действия от его имени (actions_on_behalf)":["Your consent to actions on your behalf is required (actions_on_behalf)."],\
"Вернуть прежний статус можно до конца дня, в который вы его сменили.":["You can undo a status change until the end of the day you made it."],\
"Этот статус уже выбран.":["This status is already selected."],\
"Навыки: {skills}":["Skills: ",["skills"]],\
"по настоящее время":["present"],\
"Целевая роль: {role}":["Target role: ",["role"]],\
"Сначала добавьте в профиль опыт.":["Add some experience to your profile first."],\
"Фото из LinkedIn нет.":["There’s no photo on LinkedIn."],\
"Отменить ответ можно до конца дня, в который вы ответили.":["You can undo an answer until the end of the day you gave it."],\
"Этот вопрос уже неактуален.":["This question is no longer relevant."],\
"{sender} (через OpenQareer)":[["sender"]," (via OpenQareer)"],\
"Вам пришло письмо":["You have a new email"],\
"Код для доступа к письмам":["Your code to open your emails"],\
"Код: {code}. Он действует 15 минут. Если вы его не запрашивали, никому его не сообщайте.":["Code: ",["code"],". It is valid for 15 minutes. If you did not request it, do not share it with anyone."],\
"На ваш адрес {address} пришло письмо. Прочитайте его в кабинете: {url}":["An email arrived at your address ",["address"],". Read it in your account: ",["url"]],\
"Письмо от {sender} пришло на ваш адрес {address}.":["This email from ",["sender"]," was sent to your address ",["address"],"."],\
"Письмо от работодателя":["Email from an employer"],\
"Эти вложения не пересланы, в них могут быть программы: {names}.":["These attachments were not forwarded because they may contain programs: ",["names"],"."],\
"Войти снова":["Sign in again"],\
"Вход в hh.ru истёк":["Your hh.ru session expired"],\
"Есть находки для проверки":["Findings to review"],\
"Есть ответ работодателя":["An employer replied"],\
"ИИ-консультант предложил правки":["Your AI coach suggested edits"],\
"Импорт профиля завершён":["Profile import finished"],\
"Как прошло интервью?":["How did the interview go?"],\
"Напомнить за день":["Remind me a day before"],\
"Напомнить рекрутеру":["Follow up with the recruiter"],\
"Новые вакансии по вашей роли":["New jobs for your role"],\
"Ответить":["Reply"],\
"Отклик не доставлен":["Application not delivered"],\
"Открыть комментарий":["Open the comment"],\
"Открыть отклик":["Open application"],\
"Открыть письмо":["Open the letter"],\
"Открыть подписку":["Open subscription"],\
"Открыть пост":["Open the post"],\
"Открыть профиль":["Open profile"],\
"Письмо ждёт одобрения":["A cover letter needs your approval"],\
"Подписка {plan} подключена":[["plan"]," subscription is active"],\
"Подписка подключена":["Subscription is active"],\
"Подтвердить находки":["Confirm findings"],\
"Пора опубликовать пост":["Time to publish your post"],\
"Пора оставить комментарий":["Time to leave a comment"],\
"Посмотреть правки":["View edits"],\
"Пост ждёт одобрения":["A post needs your approval"],\
"Работодатель задал вопрос":["The employer asked a question"],\
"Работодатель открыл письмо":["An employer opened your letter"],\
"Разобрать":["Review"],\
"Скоро интервью":["Interview coming up"],\
"Смотреть вакансии":["View jobs"],\
"Аудит условий и ожиданий":["Review terms and expectations"],\
"Банк":["Bank"],\
"Внедрение долгосрочных практик":["Put long-term practices in place"],\
"Вопросы к первой встрече с руководителем":["Questions for the first meeting with your manager"],\
"Встреча: {who}":["Meeting: ",["who"]],\
"Встречи один на один":["One-on-ones"],\
"Встречи один на один: первые 4":["One-on-ones: the first 4"],\
"Дата и время выхода, куда прийти":["Start date and time, where to go"],\
"Диагностика процессов и метрик":["Review processes and metrics"],\
"Документы":["Documents"],\
"Доступы":["Access"],\
"Есть ли согласованный штат и бюджет найма?":["Are headcount and the hiring budget approved?"],\
"Жильё и дорога до работы":["Housing and commute"],\
"Жильё и налоговое резидентство":["Housing and tax residency"],\
"Завершить осязаемое улучшение процесса или продукта для подтверждения доверия.":["Finish one visible improvement to a process or product to build trust."],\
"Закрепить утверждённые регламенты разработки, грейдирования или релизов.":["Document the approved rules for development, job levels, or releases."],\
"Закрыть дела на старой работе":["Wrap up your old job"],\
"Зарплатная карта":["Bank account for your salary"],\
"Зафиксировать критические уязвимости и узкие места в инфраструктуре или продукте.":["List critical vulnerabilities and bottlenecks in the infrastructure or product."],\
"Защита дорожной карты":["Present the roadmap"],\
"Заявление и отработка: дата последнего дня":["Resignation and notice period: your last day"],\
"Заявление на вычеты по НДФЛ":["Income tax deduction request"],\
"Знакомство с командой":["Meet the team"],\
"Знакомство с командой и порядок работы":["Meet the team and learn how it works"],\
"Изучить открытые архитектурные решения, релизные циклы и продукты компании.":["Study the company’s public architecture decisions, release cycles, and products."],\
"Испытательный срок: что в нём оценивают":["Probation: what is evaluated"],\
"Итоги испытательного срока":["Probation results"],\
"Как сейчас идёт основной процесс: по шагам":["How the main process works today, step by step"],\
"Какие решения принимаю я, а какие нужно согласовать?":["Which decisions are mine, and which need approval?"],\
"Карта ключевых лиц":["Map of key people"],\
"Карта рисков и технического долга":["Map of risks and technical debt"],\
"Когда выдадут пропуск, ноутбук и доступы":["When you get your badge, laptop, and access"],\
"Кто и по каким критериям принимает решение по испытательному сроку, записаны ли критерии?":["Who makes the probation decision, by what criteria, and are they in writing?"],\
"Налоговое резидентство: не изменилось ли":["Tax residency: check if it has changed"],\
"Обсудить прогресс со стейкхолдерами и скорректировать курс при необходимости.":["Discuss progress with stakeholders and adjust if needed."],\
"Общая встреча: кто чем занят":["Team meeting: who does what"],\
"Определить кадровые дефициты, перегруженные роли и потребности в найме.":["Identify staffing gaps, overloaded roles, and hiring needs."],\
"Ответить другим работодателям с благодарностью":["Thank and reply to other employers"],\
"Оценить текущий Time-to-Market, частоту релизов и уровень инцидентов.":["Assess current time to market, release frequency, and incident rate."],\
"Оценка команды и компетенций":["Assess the team and its skills"],\
"Первый замер главного показателя":["First measurement of your main metric"],\
"Перевести автоплатежи со старой карты":["Move automatic payments from your old card"],\
"План первой недели":["First-week plan"],\
"Повторять раз в 2 недели":["Repeat every 2 weeks"],\
"Подготовить драфт дорожной карты развития подразделения на 6–12 месяцев.":["Draft a 6–12 month roadmap for your department."],\
"Почему ушёл предшественник?":["Why did the previous person leave?"],\
"Почта, мессенджер, календарь":["Email, chat, calendar"],\
"Презентовать стратегию и OKR на следующий год руководству компании.":["Present next year’s strategy and OKRs to company leadership."],\
"Провести вводные беседы со всеми прямыми подчинёнными: боли, ожидания, сильные стороны.":["Hold first conversations with all direct reports: pain points, expectations, strengths."],\
"Провести формальный обзор результатов 30-60-90 и зафиксировать прохождение.":["Hold a formal 30-60-90 review and confirm you passed."],\
"Промежуточный синк 60 дней":["60-day check-in"],\
"Пропуск и доступ в помещения":["Badge and building access"],\
"Рабочие системы команды":["The team’s work systems"],\
"Реализация первой быстрой победы":["Deliver the first quick win"],\
"С каждым по 45 минут: что мешает, чего ждут от меня":["45 minutes with each person: what gets in the way, what they expect from me"],\
"Сверка ожиданий с руководителем":["Align expectations with your manager"],\
"Серия встреч 1:1 с командой":["One-on-ones with the team"],\
"Скрыть резюме на hh.ru":["Hide your resume on hh.ru"],\
"Согласовать с нанимающим менеджером критерии успешности испытательного срока.":["Agree on probation success criteria with the hiring manager."],\
"Составить предварительный список руководителей и стейкхолдеров для вводных встреч.":["List the managers and stakeholders to meet first."],\
"Технический и продуктовый экспресс-анализ":["Quick look at the technology and product"],\
"Трудовой договор и испытательный срок":["Employment contract and probation"],\
"Уточнить приоритеты первых 30 дней и согласовать первые быстрые победы (quick wins).":["Clarify priorities for the first 30 days and agree on the first quick wins."],\
"Уточнить у HR":["Ask HR"],\
"Формирование проекта стратегии":["Draft the strategy"],\
"Что в команде нельзя ломать в первый месяц?":["What shouldn’t I change in the team in the first month?"],\
"Что для вас успех к 90-му дню и как он измеряется?":["What does success by day 90 look like to you, and how is it measured?"],\
"Нет данных о вилке для этой роли — укажите свою":["We have no pay range for this role. Enter your own."],\
"Ожидания из вашего профиля":["Salary expectations from your profile"],\
"от {amount} {sign}":["from ",["amount"]," ",["sign"]],\
"общий знакомый: {via}":["mutual connection: ",["via"]],\
"работали вместе в «{company}»":["worked together at “",["company"],"”"],\
"работали вместе в «{company}», {when}":["worked together at “",["company"],"”, ",["when"]],\
"с {year}":["since ",["year"]],\
"{company} задаёт вопрос":[["company"]," has a question"],\
"{company} ответил на отклик":[["company"]," replied to your application"],\
"{company} приглашает на интервью":[["company"]," invites you to an interview"],\
"{company} прислал оффер":[["company"]," sent an offer"],\
"{company} просит заполнить анкету":[["company"]," asks you to fill out a form"],\
"{company} прочитал отклик":[["company"]," read your application"],\
"{company}: письмо ждёт одобрения":[["company"],": cover letter needs your approval"],\
"{role} и ещё {count}":[["role"]," and ",["count"]," more"],\
"Вас приглашают на интервью":["You’re invited to an interview"],\
"Как прошло интервью с {company}?":["How did the interview with ",["company"]," go?"],\
"Отклик не доставлен · {company}":["Application not delivered · ",["company"]],\
"Пришёл оффер":["You got an offer"],\
"Просят заполнить анкету":["You’re asked to fill out a form"],\
"Скоро интервью · {company}":["Interview coming up · ",["company"]],\
"Цифровой след: {count, plural, one {# новая находка} few {# новые находки} many {# новых находок} other {# новой находки}}":["Online presence: ",["count","plural",{"one":["#"," new finding"],"other":["#"," new findings"]}]],\
"Цифровой след: новые находки":["Online presence: new findings"],\
"{lead} — на «Сегодня»":[["lead"]," on Today"],\
"Ближайшая встреча":["Next meeting"],\
"В профиль: результат":["To your profile: a result"],\
"Вакансии новой профессии":["Jobs in the new field"],\
"Вакансии новой профессии: {profession}":["Jobs in the new field: ",["profession"]],\
"Вакансии по этой роли":["Jobs for this role"],\
"Ваши отклики":["Your applications"],\
"Ваши отклики и сохранённые вакансии":["Your applications and saved jobs"],\
"Меню и все разделы":["The menu and all sections"],\
"Новое за неделю":["New this week"],\
"Новые вакансии за неделю":["New jobs this week"],\
"Один вопрос о профиле":["One question about your profile"],\
"План 30-60-90 и цели":["30-60-90 day plan and goals"],\
"План на первые 90 дней":["Plan for your first 90 days"],\
"Поставить автоотклики на паузу":["Pause auto-apply"],\
"Почему вы меняете профессию":["Why you’re changing careers"],\
"Присылать подборку в своей роли раз в неделю":["Send me matches for my role once a week"],\
"Профиль, проверки навыков и история изменений":["Your profile, skill checks and change history"],\
"Путь в профессию в «Карьере»":["Your path into the field, in Career"],\
"Роли по вашему опыту":["Roles from your experience"],\
"Роль поиска и соседние роли — в «Карьере»":["Your target role and similar roles, in Career"],\
"Рост в роли в «Карьере»":["Growth in your role, in Career"],\
"С первого места на «Сегодня» уйдёт: {lead}":["No longer first on Today: ",["lead"]],\
"Следующее действие":["Next step"],\
"Следующее действие по откликам и интервью":["Your next step on applications and interviews"],\
"Сравнение ролей и проверка навыков — в «Карьере»":["Compare roles and check your skills, in Career"],\
"Цена вашей роли на рынке — в «Карьере»":["What your role pays on the market, in Career"],\
"Что подходит и чего не хватает":["What fits and what’s missing"],\
"{count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," person"],"other":["#"," people"]}]],\
"{line}, цель — {target}":[["line"],", goal: ",["target"]],\
"{title} отстаёт от плана":[["title"]," is behind plan"],\
"{title}: за первые 90 дней — {results}.":[["title"],". In my first 90 days: ",["results"],"."],\
"30 минут на этой неделе?":["Do you have 30 minutes this week?"],\
"Без встречи — {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," person"],"other":["#"," people"]}]," not met yet"],\
"Встречи с {met} из {total, plural, one {# человека} few {# человек} many {# человек} other {# человека}}":["Met with ",["met"]," of ",["total","plural",{"one":["#"," person"],"other":["#"," people"]}]],\
"За 90 дней {done} из {total} целей достигнуто, {behind} в работе.":["In 90 days, ",["done"]," of ",["total"]," goals are met and ",["behind"]," are in progress."],\
"За 90 дней {done} из {total} целей достигнуто.":["In 90 days, ",["done"]," of ",["total"]," goals are met."],\
"Задачи первого месяца: {done} из {total}":["First-month tasks: ",["done"]," of ",["total"]],\
"задачи: {done} из {total}":["tasks: ",["done"]," of ",["total"]],\
"замеров нет":["no measurements"],\
"Как вы оцениваете мой старт?":["How do you think my start is going?"],\
"Команда":["Team"],\
"Не закрыто задач первого месяца — {count}":[["count"]," first-month tasks still open"],\
"Нужен ваш совет: {signal}.":["I’d like your advice on this: ",["signal"],"."],\
"План":["Plan"],\
"Подвожу итоги первого месяца: {facts}.":["Here is where I am after my first month: ",["facts"],"."],\
"Прошу зафиксировать критерии итоговой оценки и обсудить ожидания на следующий квартал.":["I’d like to agree on the criteria for my final review and discuss expectations for next quarter."],\
"Результат":["Result"],\
"с {from} до {to}":["from ",["from"]," to ",["to"]],\
"Внести замер":["Add a measurement"],\
"Разобрать, что мешает":["Work out what’s in the way"],\
"Сделать следующий шаг":["Take the next step"],\
"Правка готова ниже: в профиль она встанет после «Применить».":["The edit is ready below: it will go into your profile after you tap “Apply”."],\
"Сам профиль я не меняю: поправьте запись в «Профиле».":["I don’t change your profile myself: edit the entry in “Profile”."],\
"YouTube не ответил, проверьте снова позже":["YouTube didn’t respond. Check again later"],\
"В последнюю проверку не входил":["Wasn’t part of the last check"],\
"Нет ника или ссылки на канал":["No username or channel link"],\
"{field}: «{value}»":[["field"],": ",["value"]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["total","plural",{"one":["#"," result"],"other":["#"," results"]}]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, {toRemove} стоит убрать":[["total","plural",{"one":["#"," result"],"other":["#"," results"]}],", ",["toRemove"]," worth removing"],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, ничего рискового":[["total","plural",{"one":["#"," result"],"other":["#"," results"]}],", nothing risky"],\
"база контактов показывает вашу почту или телефон":["a contact database shows your email or phone number"],\
"в открытом коде виден ключ доступа":["an access key is visible in public code"],\
"В профиль":["Add to profile"],\
"в файле остались служебные данные":["the file still contains hidden data"],\
"Ваша почта":["Your email"],\
"заброшенный профиль ещё открыт":["an abandoned profile is still public"],\
"Закрыть аккаунты":["Close accounts"],\
"Ключ доступа в открытом коде":["Access key in public code"],\
"Находка":["Finding"],\
"Ничего рискового":["Nothing risky"],\
"подтверждает ваш опыт":["backs up your experience"],\
"Попросить исправить":["Ask for a correction"],\
"Почта и телефон в базе контактов":["Email and phone number in a contact database"],\
"Почта или телефон":["Email or phone number"],\
"Проверить":["Check"],\
"расходится с резюме":["doesn’t match your resume"],\
"Расхождение с резюме":["Doesn’t match your resume"],\
"Скрыть":["Hide"],\
"Служебные данные файла":["Hidden file data"],\
"совпадение по имени не подтверждено":["the name matches, but it may not be you"],\
"старая копия страницы ещё открыта":["an old copy of the page is still public"],\
"старые аккаунты на эту почту ещё открыты":["old accounts with this email are still open"],\
"страницу находят по нику, чья она — неизвестно":["found by username, owner unknown"],\
"Это не моё":["Not mine"],\
"Адрес найден в записи об утечке; пароль не передавался.":["This email appears in a data breach. The password wasn’t shared."],\
"Архивная копия профиля":["Archived copy of a profile"],\
"В архиве найден снимок от {date}.":["The archive has a copy from ",["date"],"."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}), дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["The document has comments from reviewer ",["name"]," (initials: ",["initials"],"), date: ",["date"],". They reveal who took part in an internal review. Risk: medium."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}). Это раскрывает участников внутренней рецензии. Риск: средний.":["The document has comments from reviewer ",["name"]," (initials: ",["initials"],"). They reveal who took part in an internal review. Risk: medium."],\
"В документе найдены комментарии рецензента «{name}», дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["The document has comments from reviewer ",["name"],", date: ",["date"],". They reveal who took part in an internal review. Risk: medium."],\
"В документе найдены комментарии рецензента «{name}». Это раскрывает участников внутренней рецензии. Риск: средний.":["The document has comments from reviewer ",["name"],". They reveal who took part in an internal review. Risk: medium."],\
"В корне репозитория «{repo}» обнаружен файл окружения: {file}. Публикация .env файлов создаёт прямую угрозу компрометации конфигурации. Риск: критический.":["The root of the ",["repo"]," repository has an environment file: ",["file"],". Publishing .env files puts your configuration at risk. Risk: critical."],\
"В репозитории «{repo}» найден {what} в {file}, строка {line}. Риск: {risk}.":["In the ",["repo"]," repository: ",["what"]," in ",["file"],", line ",["line"],". Risk: ",["risk"],"."],\
"В файле найден внутренний путь к файловой системе: «{path}». Это раскрывает структуру каталогов и имя пользователя. Риск: средний.":["The file contains an internal file path: ",["path"],". It reveals the folder structure and username. Risk: medium."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}, высота {altitude}м. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["The file contains exact GPS coordinates: latitude ",["latitude"],", longitude ",["longitude"],", altitude ",["altitude"]," m. They reveal where the photo was taken (home, office). Risk: high."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["The file contains exact GPS coordinates: latitude ",["latitude"],", longitude ",["longitude"],". They reveal where the photo was taken (home, office). Risk: high."],\
"В файле содержится история правок ({parts}). Рекрутёр сможет проследить процесс подготовки документа. Риск: средний.":["The file contains its edit history (",["parts"],"). A recruiter can trace how the document was prepared. Risk: medium."],\
"В файле указан автор: «{author}». Рекрутёр увидит реальное имя создателя в свойствах файла. Риск: средний.":["The file names its author: ",["author"],". A recruiter will see who created it in the file properties. Risk: medium."],\
"В файле указана компания: «{company}». Рекрутёр увидит корпоративную принадлежность или лицензиата. Риск: высокий.":["The file names a company: ",["company"],". A recruiter will see which company it or its license belongs to. Risk: high."],\
"В файле указана программа создания: «{app}». Риск: низкий.":["The file names the app it was made in: ",["app"],". Risk: low."],\
"внутренний корпоративный домен":["internal company domain"],\
"высокий":["high"],\
"Дата окончания: {company}":["End date: ",["company"]],\
"Добавить пояснение о перерыве в работе (обучение, саббатикал, пет-проекты)":["Explain the career break (study, sabbatical, personal projects)"],\
"Должность и грейд: {company}":["Job title and level: ",["company"]],\
"изменён: {date}":["modified: ",["date"]],\
"История правок: редакция документа":["Edit history: document revision"],\
"История правок: рецензент":["Edit history: reviewer"],\
"Канал YouTube":["YouTube channel"],\
"Канал YouTube {name}":["YouTube channel ",["name"]],\
"Канал по вашей ссылке существует.":["The channel at your link exists."],\
"Канал с вашим ником существует.":["A channel with your username exists."],\
"ключ AWS":["AWS key"],\
"критический":["critical"],\
"Метаданные документа: автор":["Document metadata: author"],\
"Метаданные документа: локальный путь к файлу":["Document metadata: local file path"],\
"Метаданные документа: организация/компания":["Document metadata: organization or company"],\
"Метаданные документа: программное обеспечение":["Document metadata: software"],\
"Метаданные изображения: геолокация (GPS)":["Image metadata: location (GPS)"],\
"Наложение с {start} по {end}":["Overlap from ",["start"]," to ",["end"]],\
"Обнаружен секрет в публичном коде: {what}":["Secret found in public code: ",["what"]],\
"Обнаружен файл переменных окружения: .env":["Environment file found: .env"],\
"Открытая страница найдена по нику.":["Public page found by username."],\
"Параллельная занятость: {before} и {after}":["Overlapping jobs: ",["before"]," and ",["after"]],\
"Параллельные роли":["Overlapping roles"],\
"Перерыв более 6 месяцев":["Break of more than 6 months"],\
"приватный криптографический ключ":["private cryptographic key"],\
"Разрыв в стаже: {before} -> {after}":["Career break: ",["before"]," -> ",["after"]],\
"ревизия: {number}":["revision: ",["number"]],\
"ревизия: {number}, {rest}":["revision: ",["number"],", ",["rest"]],\
"редактор: «{first}», {rest}":["editor: ",["first"],", ",["rest"]],\
"редактор: «{name}»":["editor: ",["name"]],\
"секретный ключ API (sk-*)":["secret API key (sk-*)"],\
"Синхронизировать дату окончания работы в {platform} с основным резюме":["Match the end date on ",["platform"]," to your main resume"],\
"Совпадение по имени не подтверждено; проверьте открытую страницу.":["The name matches, but it may not be you. Check the public page."],\
"создан: {date}":["created: ",["date"]],\
"создан: {date}, {rest}":["created: ",["date"],", ",["rest"]],\
"Страница с вашим ником существует.":["A page with your username exists."],\
"токен GitHub":["GitHub token"],\
"токен Slack":["Slack token"],\
"Указать формат занятости (совместительство, парт-тайм, консультации)":["State the type of employment (second job, part-time, consulting)"],\
"Уточнить формулировку должности и грейда в профиле {platform}":["Clarify the job title and level on your ",["platform"]," profile"],\
"выполнено {done} из {total, plural, one {# задачи} other {# задач}}":[["done"]," of ",["total","plural",{"one":["#"," task"],"other":["#"," tasks"]}]," done"],\
"Дневник, {day}":["Journal, ",["day"]],\
"до {day}":["by ",["day"]],\
"из плана 30-60-90":["from your 30-60-90 plan"],\
"План 90 дней":["90-day plan"],\
"План 90 дней закрыт":["90-day plan completed"],\
"срок прошёл {day}":["was due ",["day"]],\
"цель в дневнике от {day}":["journal goal from ",["day"]],\
"В истории «{title}» опишите ситуацию, задачу, личные действия и проверяемый результат.":["For your story “",["title"],"”, describe the situation, the task, what you did yourself and a result that can be checked."],\
"Выбор и компромисс объяснены.":["The choice and the trade-off are explained."],\
"Для вакансии «{vacancy}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["For the “",["vacancy"],"” job, design a notification service using ",["skill"],", with delivery retries and protection against duplicates."],\
"Для вакансии «{vacancy}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["For the “",["vacancy"],"” job, design a notification service with delivery retries and protection against duplicates."],\
"Для роли «{role}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["For the “",["role"],"” role, design a notification service using ",["skill"],", with delivery retries and protection against duplicates."],\
"Для роли «{role}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["For the “",["role"],"” role, design a notification service with delivery retries and protection against duplicates."],\
"Добавьте наблюдаемый результат.":["Add a result others could see."],\
"Добавьте отказоустойчивость и мониторинг.":["Add fault tolerance and monitoring."],\
"Добавьте показатели и риски.":["Add metrics and risks."],\
"Задача и критерий успеха обозначены.":["The task and the success criterion are stated."],\
"Компоненты решения обозначены.":["The components are named."],\
"Контекст ситуации описан.":["The situation is described."],\
"Контроль результата учтён.":["Checking the result is covered."],\
"Личные действия описаны конкретно.":["Your own actions are described in detail."],\
"Назовите границы компонентов и потоки данных.":["Name the component boundaries and the data flows."],\
"Назовите этапы и ответственных.":["Name the stages and who is responsible."],\
"Начните с требований и ограничений.":["Start with the requirements and constraints."],\
"Не выделены ваши действия.":["Your own actions don’t stand out."],\
"Не обозначена задача.":["The task isn’t stated."],\
"Не объяснён выбор.":["The choice isn’t explained."],\
"Не описан контекст ситуации.":["The situation isn’t described."],\
"Не описано решение.":["The solution isn’t described."],\
"Не описаны компоненты решения.":["The components aren’t described."],\
"Не рассмотрена эксплуатация.":["Operations aren’t covered."],\
"Не сказано, как проверить результат.":["The answer doesn’t say how to check the result."],\
"Не указан результат.":["The result isn’t stated."],\
"Не уточнены требования.":["The requirements aren’t clarified."],\
"Не уточнены цели.":["The goals aren’t clarified."],\
"Расскажите о профессиональной ситуации, где вы решили сложную задачу. Опишите ситуацию, цель, свои действия и результат из собственного опыта.":["Tell me about a time you solved a hard problem at work. Describe the situation, the goal, what you did and the result, from your own experience."],\
"Результат описан.":["The result is described."],\
"Решение описано по шагам.":["The solution is described step by step."],\
"Сравните выбранный вариант с альтернативой.":["Compare your choice with an alternative."],\
"Требования и ограничения названы.":["The requirements and constraints are named."],\
"Указан числовой результат.":["The result has a number."],\
"Уточните ваш личный вклад.":["Be more specific about your own contribution."],\
"Уточните контекст и ограничения.":["Be more specific about the context and constraints."],\
"Уточните объём и ограничения.":["Clarify the volume and constraints."],\
"Уточните ограничения и обоснуйте выбранный подход.":["Clarify the constraints and explain why you chose this approach."],\
"Уточните сроки и ограничения.":["Clarify the deadlines and constraints."],\
"Уточните цель и критерий успеха.":["Clarify the goal and the success criterion."],\
"Цели и ограничения названы.":["The goals and constraints are named."],\
"Эксплуатация учтена.":["Operations are covered."],\
"Из раздела «Языки» вашего профиля":["From the Languages section of your profile"],\
"дата проверки":["test date"],\
"источник":["source"],\
"Навык {name}":["Skill: ",["name"]],\
"Навык {name} — {details}":["Skill: ",["name"],", ",["details"]],\
"начало":["start"],\
"окончание":["end"],\
"проверкой":["by test"],\
"статус":["status"],\
"уровень":["level"],\
"уровень {level}":["level ",["level"]],\
"{amounts} ₽":["₽",["amounts"]],\
"без фото":["no photo"],\
"Возврат прежнего статуса":["Previous status restored"],\
"Доход сейчас":["Current income"],\
"Не подтверждено вами":["Not confirmed by you"],\
"новое фото":["new photo"],\
"Ожидания по доходу":["Expected income"],\
"подтверждён":["confirmed"],\
"Подтверждено вами":["Confirmed by you"],\
"прежнее фото":["previous photo"],\
"Пример из опыта":["Example from your experience"],\
"Профиль":["Profile"],\
"Статус":["Status"],\
"фото":["photo"],\
"фото из LinkedIn":["photo from LinkedIn"],\
"Фото профиля":["Profile photo"],\
"Подойдёт фото в JPEG или PNG.":["Use a JPEG or PNG photo."],\
"Файл не открылся как фото.":["This file couldn’t be opened as a photo."],\
"Фото больше 5 МБ.":["The photo is larger than 5 MB."],\
"Фото меньше 64 пикселей по стороне.":["The photo is smaller than 64 pixels on one side."],\
"Фото слишком большое: уменьшите его до 1400 пикселей по стороне.":["The photo is too large. Reduce it to 1400 pixels on the longer side."],\
"Из контактов вашего профиля":["From the contact details in your profile"],\
"Из условий поиска в вашем профиле":["From the job preferences in your profile"],\
"Если предложенный текст не подходит, рядом есть «Другой вариант».":["If the suggested text doesn’t fit, there’s “Another version” next to it."],\
"Она встанет в резюме после «Применить».":["It will go into your resume after you tap “Apply”."],\
"{amounts} тыс. {code}":[["amounts"],"K ",["code"]],\
"{amounts} тыс. ₽":["₽",["amounts"],"K"],\
"{count} выше {sum}":[["count"]," above ",["sum"]],\
"{sign}{amounts} тыс.":[["sign"],["amounts"],"K"],\
"выше {sum}":["above ",["sum"]],\
"Вакансия «{vacancy}» не относится к вашим ролям; кейсы по вакансиям выбранной роли «{selected}».":[["vacancy"]," isn’t one of your roles, so the cases come from jobs for your selected role, ",["selected"],"."],\
"Какие ограничения, команда или решение повлияли на этот результат?":["What constraints, team or decision shaped that result?"],\
"Какой результат вашей работы можно подтвердить наблюдаемым фактом или показателем?":["Which result of your work can you back up with a fact or a number?"],\
"Какую часть работы в этой роли вы брали на себя?":["What part of the work did you take on in this role?"],\
"Кейс пропущен. Навык остался непроверенным; это не означает отсутствия опыта.":["You skipped this case, so the skill isn’t checked yet. It doesn’t mean you lack the experience."],\
"Кейсы по вакансиям роли «{role}» из ваших гипотез; результат относится к выбранной роли «{selected}».":["The cases come from jobs for ",["role"],", another role on your list. The result counts toward your selected role, ",["selected"],"."],\
"Мало данных по {skill}: навык есть в {count} из нужных {needed} вакансий роли.":["Not enough data on ",["skill"],": ",["count"]," jobs for this role mention it, and we need ",["needed"],"."],\
"Навык ещё не проверен.":["This skill hasn’t been checked yet."],\
"Расскажите о практической ситуации, в которой вы применяли «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Describe a real situation where you used this skill: ",["skill"],". How did you decide what to do, handle the risks and check the result?"],\
"Расскажите о практической ситуации, в которой вы применяли требование «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Describe a real situation where you met this requirement: ",["skill"],". How did you decide what to do, handle the risks and check the result?"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} {role}":[["count","plural",{"one":["#"," new job"],"other":["#"," new jobs"]}]," for ",["role"]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашей роли":[["count","plural",{"one":["#"," new job"],"other":["#"," new jobs"]}]," for your role"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашим ролям":[["count","plural",{"one":["#"," new job"],"other":["#"," new jobs"]}]," for your roles"],\
"{source}, курс ЦБ на {date}":[["source"],", exchange rate on ",["date"]],\
"в год":["per year"],\
"в месяц":["a month"],\
"в час":["per hour"],\
"Вилка вакансии {range}, {source}, {date}":["Job pay range ",["range"],", ",["source"],", ",["date"]],\
"до {amount}":["up to ",["amount"]],\
"от {amount}":["from ",["amount"]],\
". Верно?":[". Is that right?"],\
". Хотите сменить профессию?":[". Do you want to change careers?"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} за неделю, раньше {earlier}":[["count","plural",{"one":["#"," application"],"other":["#"," applications"]}]," this week, ",["earlier"]," before that"],\
"За 3 недели сохранили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} этого направления":["You saved ",["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]," in this field in 3 weeks"],\
"начали искать работу":["started looking for a job"],\
"Откликнулись на {count} из них":["Applied to ",["count"]," of them"],\
"Отправили сами, не автооткликами":["You sent them yourself, without auto-apply"],\
"Похоже, вы ":["It looks like you’ve "],\
"Пропустили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} с причиной «не та роль»":["You skipped ",["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]," as “wrong role”"],\
"Смотрите вакансии по направлению ":["You’re looking at jobs in "],\
"База данных":["Database"],\
"Балансировщик":["Load balancer"],\
"Воркер":["Worker"],\
"Клиент":["Client"],\
"Кэш":["Cache"],\
"Мониторинг":["Monitoring"],\
"Очередь":["Queue"],\
"Поисковый индекс":["Search index"],\
"Сервис":["Service"],\
"Сервис {name}":[["name"]," service"],\
"Хранилище":["Storage"],\
"Шлюз API":["API gateway"],\
"Используйте стек из вакансии: {stack}.":["Use the stack from the job: ",["stack"],"."],\
"Компоненты: {components}.":["Components: ",["components"],"."],\
"Компромисс: {tradeoff}.":["Trade-off: ",["tradeoff"],"."],\
"Контроль: показатели и риски; {operations}.":["Control: metrics and risks; ",["operations"],"."],\
"Начните с вопросов о нагрузке: {requirements}.":["Start with questions about load: ",["requirements"],"."],\
"Начните с вопросов: {requirements}.":["Start with questions: ",["requirements"],"."],\
"Начните с целей и ограничений.":["Start with the goals and constraints."],\
"Предложите {service} для «{vacancy}» в «{company}»: {scope}.":["Propose ",["service"]," for the “",["vacancy"],"” role at ",["company"],": ",["scope"],"."],\
"Предложите {service} для «{vacancy}»: {scope}.":["Propose ",["service"]," for the “",["vacancy"],"” role: ",["scope"],"."],\
"Решение по этапам: {components}.":["Solution by stage: ",["components"],"."],\
"Спроектируйте {service} для «{vacancy}» в «{company}»: {scope}.":["Design ",["service"]," for the “",["vacancy"],"” role at ",["company"],": ",["scope"],"."],\
"Спроектируйте {service} для «{vacancy}»: {scope}.":["Design ",["service"]," for the “",["vacancy"],"” role: ",["scope"],"."],\
"Требования: {requirements}; нагрузка и SLO по задержке фиксирую до выбора решения.":["Requirements: ",["requirements"],"; I set the load and the latency SLO before choosing a solution."],\
"Цели и ограничения: {requirements}.":["Goals and constraints: ",["requirements"],"."],\
"Эксплуатация: мониторинг, метрики и алерты на ошибки; {operations}.":["Operations: monitoring, metrics and error alerts; ",["operations"],"."],\
"API заказов, база с журналом статусов, очередь событий для оплаты и склада":["an orders API, a database with a status log, an event queue for payment and warehouse"],\
"API приёма платежа, журнал операций в базе, очередь событий для банка и сверки":["a payment API, a transaction log in the database, an event queue for the bank and reconciliation"],\
"API приёма, очередь по каналам, воркеры отправки, таблица статусов доставки":["an intake API, a queue per channel, sending workers, a delivery status table"],\
"CI-конвейер, реестр образов, кластер Kubernetes, сбор метрик и логов":["a CI pipeline, an image registry, a Kubernetes cluster, metrics and log collection"],\
"автоматический откат по алертам, резервный кластер, учёт ресурсов по командам":["automatic rollback on alerts, a backup cluster, resource usage tracked by team"],\
"Авторизация и версии API":["Authorization and API versions"],\
"Ассистент на LLM по базе знаний компании":["LLM assistant over the company knowledge base"],\
"ассистента на LLM по базе знаний компании":["an LLM assistant over the company knowledge base"],\
"большая модель точнее, но дороже и медленнее; простые вопросы отдаю малой модели":["a large model is more accurate but slower and more expensive, so simple questions go to a small one"],\
"Быстрая витрина в пики распродаж":["A fast storefront during sales peaks"],\
"Быстрый откат неудачной версии":["Quick rollback of a bad release"],\
"Быстрый первый экран на слабой сети":["A fast first screen on a weak network"],\
"быстрый первый экран, работа без сети и синхронизация изменений":["a fast first screen, offline work and syncing of changes"],\
"витрина читает из кэша и может показать старый остаток; при заказе остаток проверяется в базе":["the storefront reads from the cache and may show old stock, so stock is checked in the database when an order is placed"],\
"Возвраты и сверка с банком":["Refunds and bank reconciliation"],\
"Выбор решения при нехватке данных и времени":["Choosing a solution when data and time are short"],\
"выбрал сначала то, без чего результата не будет; альтернатива полнее, но не успеть к сроку":["I chose to start with what the result depends on; the alternative is more complete but would miss the deadline"],\
"Выкат без простоя для десятков сервисов":["Zero-downtime releases for dozens of services"],\
"выкат десятков сервисов без простоя, наблюдаемость и откат":["zero-downtime releases for dozens of services, observability and rollback"],\
"Выкат обновлений и мониторинг ошибок у клиентов":["Rolling out updates and monitoring client errors"],\
"Главная задача роли: план на первый месяц":["The role’s main task: a plan for the first month"],\
"диагностика, приоритеты, роли и зоны ответственности, план по этапам":["an assessment, priorities, roles and responsibilities, a plan by stage"],\
"Допустимая задержка доставки":["Acceptable delivery delay"],\
"Допустимая задержка отчётов":["Acceptable report delay"],\
"доставка «хотя бы один раз» плюс ключ дедупликации вместо дорогой «ровно один раз»":["at-least-once delivery plus a deduplication key instead of costly exactly-once delivery"],\
"Доставка push, email и SMS":["Push, email and SMS delivery"],\
"доставка push, email и SMS с повторной отправкой и защитой от дублей":["push, email and SMS delivery with retries and protection against duplicates"],\
"Доставка сообщений в реальном времени":["Real-time message delivery"],\
"ежечасная пакетная загрузка дешевле потоковой; поток только для витрин, где важны минуты":["hourly batch loading is cheaper than streaming, so I stream only to data marts where minutes matter"],\
"загрузка и разбиение документов, векторный индекс, сервис ответов с моделью, журнал оценок":["document loading and chunking, a vector index, an answering service with the model, a log of ratings"],\
"Загрузка из десятков источников":["Loading from dozens of sources"],\
"загрузка из источников, витрины для аналитиков и данные для моделей":["loading from sources, data marts for analysts and data for models"],\
"Загрузка фидов продавцов с повторами":["Loading seller feeds with retries"],\
"Задержка и стоимость вызовов модели":["Latency and cost of model calls"],\
"заказов в секунду в пике, допустимая задержка, какие сервисы рядом":["peak orders per second, acceptable latency, neighboring services"],\
"заказов в час, число курьеров, как часто обновляются координаты":["orders per hour, number of couriers, how often coordinates update"],\
"Защита от дублей при повторной отправке":["Protection against duplicates on resend"],\
"Изоляция команд и стоимость ресурсов":["Team isolation and resource cost"],\
"индекс отстаёт от базы на секунды, зато запросы не нагружают основную базу":["the index lags the database by seconds, but queries put no load on the main database"],\
"индексатор из очереди изменений, поисковый индекс, API запросов с кэшем популярных":["an indexer fed by a change queue, a search index, a query API with a cache of popular queries"],\
"История и доставка после переподключения":["History and delivery after reconnecting"],\
"Как быстро изменения видны в поиске":["How soon changes show up in search"],\
"Как проверить качество и что делать при сбое":["How to check quality and what to do in a failure"],\
"карточки товаров, цены и остатки продавцов, быстрый показ покупателям":["product pages, sellers’ prices and stock, fast display to shoppers"],\
"Карточки, цены и остатки продавцов":["Product pages, sellers’ prices and stock"],\
"каталог товаров маркетплейса":["a marketplace product catalog"],\
"Каталог товаров маркетплейса":["Marketplace product catalog"],\
"Качество и полнота данных":["Data quality and completeness"],\
"Качество ответов: оценка и защита от выдумок":["Answer quality: evaluation and protection against made-up answers"],\
"клиент с локальным хранилищем, API синхронизации, CDN для статики, сбор ошибок":["a client with local storage, a sync API, a CDN for static files, error collection"],\
"клиентское приложение с офлайн-режимом":["a client app with an offline mode"],\
"Клиентское приложение с офлайн-режимом":["Client app with an offline mode"],\
"конвейер аналитических данных":["an analytics data pipeline"],\
"Конвейер аналитических данных":["Analytics data pipeline"],\
"коннекторы к источникам, сырой слой, преобразования, витрины и каталог данных":["source connectors, a raw layer, transformations, data marts and a data catalog"],\
"Конфликты правок с разных устройств":["Edit conflicts between devices"],\
"Кто клиенты и какие операции самые частые":["Who the clients are and which operations are most frequent"],\
"кто клиенты, какие операции чаще всего, объём данных":["who the clients are, which operations are most frequent, data volume"],\
"Кэш для частых чтений без устаревших данных":["A cache for frequent reads without stale data"],\
"кэш ускоряет чтение, но данные в нём могут отставать; для изменений читаю из базы":["the cache speeds up reads but its data may lag, so for changes I read from the database"],\
"личные и групповые чаты, доставка в реальном времени и история":["direct and group chats, real-time delivery and history"],\
"масштабирование чтения репликами, повтор загрузки фидов продавцов":["read scaling with replicas, retries for seller feed loads"],\
"Метрики успеха для бизнеса":["Success metrics that matter to the business"],\
"Миллионы постоянных соединений":["Millions of persistent connections"],\
"Наблюдаемость: метрики, логи, алерты":["Observability: metrics, logs, alerts"],\
"набор контрольных вопросов для регресса, лимиты расходов, запасная модель при отказе":["a set of regression questions, spending limits, a backup model for failures"],\
"Нагрузка запросов без давления на основную базу":["Query load without pressure on the main database"],\
"назначение «почти лучшего» курьера за секунды вместо точной оптимизации за минуты":["assigning a near-best courier in seconds instead of exact optimization in minutes"],\
"Назначение курьера за секунды":["Courier assignment in seconds"],\
"назначение курьера, статусы заказа и время прибытия для клиента":["courier assignment, order statuses and arrival time for the customer"],\
"новые сервисы рядом со старой системой, шлюз для переключения трафика, общая очередь событий":["new services next to the old system, a gateway for switching traffic, a shared event queue"],\
"нужен результат к сроку, а данных, времени и помощи смежных коллег мало":["a result is due by a deadline, with little data, time or help from other teams"],\
"объём данных в сутки, число источников, допустимая задержка витрин":["data volume per day, number of sources, acceptable data mart delay"],\
"объём индекса, запросов в секунду, как быстро изменения видны в поиске":["index size, queries per second, how soon changes show up in search"],\
"одновременных подключений, сообщений в секунду, срок хранения истории":["concurrent connections, messages per second, how long history is kept"],\
"основной API продукта":["the product’s main API"],\
"Основной API продукта":["The product’s main API"],\
"Остаток при заказе без продажи лишнего":["Stock checks at order time without overselling"],\
"ответы сотрудникам по внутренним документам со ссылками на источники":["answers for employees from internal documents, with links to sources"],\
"Отказ канала и очередь ошибок":["Channel failure and the error queue"],\
"Отказоустойчивость в пиковые часы":["Fault tolerance at peak hours"],\
"пакетная загрузка дешевле потоковой, но отчёты отстают; выбор по допустимой задержке":["batch loading is cheaper than streaming but reports lag, so the acceptable delay decides"],\
"Переиндексация без простоя":["Reindexing without downtime"],\
"переиндексация без простоя через второй индекс, резервная реплика":["reindexing without downtime through a second index, a backup replica"],\
"переключение трафика по долям, мониторинг ошибок на каждом шаге, план отката":["switching traffic in portions, error monitoring at each step, a rollback plan"],\
"перенос ключевой системы на новую архитектуру":["the move of a key system to a new architecture"],\
"Перенос ключевой системы на новую архитектуру":["Moving a key system to a new architecture"],\
"перенос по частям дольше, чем замена целиком, но каждый шаг можно откатить":["moving in parts takes longer than replacing everything at once, but each step can be rolled back"],\
"Перестроить работу направления за 90 дней":["Reorganize a department’s work in 90 days"],\
"Переход без остановки продукта":["Migration without stopping the product"],\
"переход без остановки продукта силами нескольких команд":["a migration by several teams without stopping the product"],\
"план перестройки работы направления на 90 дней":["a 90-day plan to reorganize the department’s work"],\
"план работы по главной задаче роли на первый месяц":["a first-month plan for the role’s main task"],\
"Платформа выката сервисов для команд":["Service deployment platform for teams"],\
"Платформа данных для отчётов и моделей":["Data platform for reports and models"],\
"платформу выката сервисов для команд разработки":["a service deployment platform for engineering teams"],\
"платформу данных для отчётов и моделей":["a data platform for reports and models"],\
"повтор вызова банка с идемпотентным ключом, ежедневная сверка, резерв базы":["bank call retries with an idempotency key, daily reconciliation, a database backup"],\
"повтор доставки после переподключения, резервные копии истории":["delivery retries after reconnecting, history backups"],\
"повтор загрузки по партициям, контроль полноты данных, резерв хранилища":["load retries by partition, data completeness checks, a storage backup"],\
"повтор запросов с идемпотентным ключом, резервная копия базы":["request retries with an idempotency key, a database backup"],\
"повтор назначения при отказе курьера, резервный ручной режим диспетчера":["reassignment when a courier declines, a manual dispatcher mode as backup"],\
"повтор с паузой при отказе канала, отдельная очередь для ошибок":["retries with a pause when a channel fails, a separate queue for errors"],\
"повтор событий с идемпотентным ключом, мониторинг очереди, резерв базы":["event retries with an idempotency key, queue monitoring, a database backup"],\
"Повторы запросов и резервная копия базы":["Request retries and a database backup"],\
"Повторы запросов к банку и идемпотентность":["Bank request retries and idempotency"],\
"Повторы и отказ соседнего сервиса":["Retries and neighboring service failures"],\
"Поиск по документам (RAG) и свежесть индекса":["Document search (RAG) and index freshness"],\
"показатели раз в неделю, риски с владельцами, запасной план и точки пересмотра":["weekly metrics, risks with owners, a backup plan and review points"],\
"Показатели, риски и что делать, если план не сработал":["Metrics, risks and what to do if the plan fails"],\
"Полнота данных и повторная загрузка":["Data completeness and reloading"],\
"Полнотекстовый поиск с фильтрами":["Full-text search with filters"],\
"полнотекстовый поиск с фильтрами и свежими данными":["full-text search with filters and fresh data"],\
"Порядок переноса и точки отката":["Migration order and rollback points"],\
"Порядок сообщений внутри чата":["Message order within a chat"],\
"порядок сообщений гарантирую внутри чата, а не глобально, — так проще масштабировать":["I guarantee message order within a chat, not globally, because that is easier to scale"],\
"постепенный выкат версий, сбор ошибок и метрик скорости у клиентов":["gradual release rollout, error and speed metrics collected from clients"],\
"постепенный выкат на часть трафика медленнее, зато ошибка затрагивает немногих":["a gradual rollout to part of the traffic is slower, but a bug affects few people"],\
"Поток координат курьеров":["The stream of courier coordinates"],\
"Права доступа и стоимость хранения":["Access rights and storage cost"],\
"Права доступа к документам и защита данных":["Document access rights and data protection"],\
"правки пишу локально и отправляю позже — интерфейс быстрый, но нужна обработка конфликтов":["I save edits locally and send them later; the interface stays fast, but conflicts need handling"],\
"Приём оплаты без двойного списания":["Taking payments without double charges"],\
"приём оплаты, возвраты и сверка с банком без двойного списания":["payments, refunds and bank reconciliation without double charges"],\
"приём событий в очередь, потоковая обработка, колоночное хранилище, слой отчётов":["event intake into a queue, stream processing, columnar storage, a reporting layer"],\
"Приоритеты при ограниченном бюджете":["Priorities on a limited budget"],\
"проверка показателей на каждом этапе, риски и запасной план":["metric checks at each stage, risks and a backup plan"],\
"проверки качества на каждом шаге, повтор загрузки партиций, резерв хранилища":["quality checks at each step, partition reloads, a storage backup"],\
"Работа без сети и синхронизация":["Offline work and syncing"],\
"Работа нескольких команд над общими сервисами":["Several teams working on shared services"],\
"Роли, ответственность и работа со смежными командами":["Roles, responsibility and work with neighboring teams"],\
"Ручной режим диспетчера при сбое":["Manual dispatcher mode during a failure"],\
"Сбор событий из всех продуктов":["Collecting events from all products"],\
"сбор событий из продуктов, обработка и отчёты для бизнеса":["collecting product events, processing them and reporting to the business"],\
"Свежесть витрин для бизнеса":["Data mart freshness for the business"],\
"Связь с оплатой и складом через события":["Event links to payment and warehouse"],\
"сервис доставки заказов":["an order delivery service"],\
"Сервис доставки заказов":["Order delivery service"],\
"сервис заказов под высокой нагрузкой":["a high-load order service"],\
"Сервис заказов под высокой нагрузкой":["High-load order service"],\
"сервис заказов, сервис назначения, приём координат через очередь, кэш позиций":["an order service, an assignment service, coordinate intake through a queue, a location cache"],\
"сервис карточек, сервис цен и остатков, очередь изменений, кэш для витрины":["a product page service, a price and stock service, a change queue, a storefront cache"],\
"сервис платежей":["a payment service"],\
"Сервис платежей":["Payment service"],\
"сервис поиска":["a search service"],\
"Сервис поиска":["Search service"],\
"сервис уведомлений":["a notification service"],\
"Сервис уведомлений":["Notification service"],\
"сервис чатов":["a chat service"],\
"Сервис чатов":["Chat service"],\
"склад и оплата получают события асинхронно — быстрее ответ, но нужна сверка":["warehouse and payment receive events asynchronously; responses are faster, but reconciliation is needed"],\
"сколько документов и пользователей, допустимая задержка ответа, бюджет на вызовы модели":["how many documents and users, acceptable answer latency, the budget for model calls"],\
"сколько команд и сервисов, нагрузка, сроки и допустимый риск простоя":["how many teams and services, load, deadlines and acceptable downtime risk"],\
"сколько команд и сервисов, частота выкатов, допустимое время простоя":["how many teams and services, release frequency, acceptable downtime"],\
"сколько пользователей и устройств, какая сеть, допустимое время первого экрана":["how many users and devices, what network, acceptable time to first screen"],\
"сколько сообщений в сутки, допустимая задержка доставки, каналы":["messages per day, acceptable delivery delay, channels"],\
"сначала одно-два изменения с быстрым результатом, остальное позже — почему: команда одна":["I chose one or two changes with a quick result first and the rest later, because there is only one team"],\
"событий в сутки, допустимая задержка отчётов, срок хранения":["events per day, acceptable report delay, retention period"],\
"создание и статусы заказов, оплата и уведомления без потерь":["order creation and statuses, payment and notifications without losses"],\
"сроки срываются, показатели ниже плана, а бюджет и состав команды ограничены":["deadlines slip, results are below plan, and budget and headcount are limited"],\
"Статусы заказа без потерь и дублей":["Order statuses without losses or duplicates"],\
"Статусы заказа и время прибытия":["Order statuses and arrival time"],\
"Стоимость хранения и срок хранения":["Storage cost and retention period"],\
"строгая согласованность журнала важнее скорости; уведомления клиенту идут асинхронно":["strict log consistency matters more than speed; customer notifications go out asynchronously"],\
"Тысячи заказов в секунду в пиках":["Thousands of orders per second at peak"],\
"цели собственника, сроки, бюджет, состав команды и ограничения":["the owner’s goals, deadlines, budget, team and constraints"],\
"цель, срок, ограничения и признак готового результата":["the goal, the deadline, the constraints and what a finished result looks like"],\
"число платежей в секунду, пиковые часы, срок сверки с банком":["payments per second, peak hours, the bank reconciliation deadline"],\
"число товаров и продавцов, частота смены цен, пики распродаж":["number of products and sellers, how often prices change, sales peaks"],\
"чтение и запись данных клиентами, авторизация и версии API":["client reads and writes, authorization and API versions"],\
"Что выяснить в первые недели и у кого":["What to find out in the first weeks, and from whom"],\
"Что уточнить до начала работы":["What to clarify before starting"],\
"шлюз постоянных соединений, сервис сообщений, очередь доставки, хранилище истории":["a gateway for persistent connections, a message service, a delivery queue, history storage"],\
"шлюз с авторизацией, сервис бизнес-логики, база данных и кэш для частых чтений":["a gateway with authorization, a business logic service, a database and a cache for frequent reads"],\
"Этапы и порядок действий":["Stages and order of work"],\
"этапы работы, ответственность участников, порядок согласований":["work stages, who is responsible for what, the order of approvals"],\
"{company} — {days, plural, one {# день} few {# дня} many {# дней} other {# дня}} тишины":[["company"],": ",["days","plural",{"one":["#"," day"],"other":["#"," days"]}]," without a reply"],\
"{count, plural, one {# вакансия закрылась} few {# вакансии закрылись} many {# вакансий закрылись} other {# вакансии закрылись}} без ответа":[["count","plural",{"one":["#"," job closed"],"other":["#"," jobs closed"]}]," without a reply"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}}":[["count","plural",{"one":["#"," new job"],"other":["#"," new jobs"]}]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по роли {role}":[["count","plural",{"one":["#"," new job"],"other":["#"," new jobs"]}]," for ",["role"]],\
"{count, plural, one {# событие от компаний} few {# события от компаний} many {# событий от компаний} other {# события от компаний}}":[["count","plural",{"one":["#"," update"],"other":["#"," updates"]}]," from companies"],\
"Вакансия":["Job"],\
"ответа нет {days, plural, one {# день} few {# дня} many {# дней} other {# дня}}":["no reply for ",["days","plural",{"one":["#"," day"],"other":["#"," days"]}]],\
"Письмо одобрено, ничего не отправлено":["Cover letter approved, nothing sent yet"],\
"сам не опубликуется":["won’t publish itself"],\
"черновик":["draft"],\
"Рабочая задача":["Work task"],\
"Управленческий кейс":["Management case"],\
"География поиска кампании":["Search area of the campaign"],\
"Местоположение: {location}":["Location: ",["location"]],\
"работа на месте: {cities}":["on-site work: ",["cities"]],\
"работа только из страны {country} («{phrase}»)":["remote only from ",["country"]," (“",["phrase"],"”)"],\
"{left} или {right}":[["left"]," or ",["right"]],\
"Высшее образование":["Higher education"],\
"Гибридный формат":["Hybrid"],\
"Лицензия или допуск":["License or clearance"],\
"Опыт от {years, plural, =1 {# года} other {# лет}}":[["years","plural",{"one":["Experience from ","#"," year"],"other":["Experience from ","#"," years"]}]],\
"Право на работу":["Work authorization"],\
"Работа в офисе":["On-site work"],\
"Удалённая работа":["Remote work"],\
"ещё {rest}":[["rest"]," more"],\
"родной":["native"],\
"Все уведомления":["All notifications"],\
"Откройте уведомление в аккаунте":["Open the notification in your account"],\
"Отписаться от необязательных писем":["Unsubscribe from optional emails"],\
"Уведомление в OpenQareer":["New notification in OpenQareer"],\
"Уведомления OpenQareer за день":["Your OpenQareer notifications today"],\
"Уведомления OpenQareer за неделю":["Your OpenQareer notifications this week"],\
"«{role}»":[["role"]],\
"добавил в профиль найденное о вас в сети":["added what we found about you online to your profile"],\
"отправил отклик на вакансию {name}":["sent your application for ",["name"]],\
"подготовил письмо на вакансию {name}":["prepared a cover letter for ",["name"]],\
"прочитал ваше резюме":["read your resume"],\
"прочитал профиль LinkedIn":["read your LinkedIn profile"],\
"собрал резюме под вакансию {name}":["tailored your resume for ",["name"]],\
"Для этой команды нет правки профиля.":["There’s no profile change for this command."],\
"Правка уже откатана.":["This change has already been undone."],\
"Профиль изменился после подготовки. Обновите предложение перед повтором.":["Your profile changed after this suggestion was prepared. Refresh the suggestion before trying again."],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["count","plural",{"one":["#"," edit"],"other":["#"," edits"]}]],\
"Изменение не найдено.":["Change not found."],\
"Рассказ об опыте":["Your experience story"],\
"С тех пор это место изменилось. Вернуть прежнее значение нельзя.":["This entry has changed since then, so the earlier value can’t be restored."],\
"Эта правка сейчас действует: возвращать нечего.":["This edit is already in effect. There’s nothing to restore."],\
"Это изменение уже возвращено.":["This change has already been undone."],\
"Искать имя и город «{city}»":["Search by name and city: ",["city"]],\
"Искать имя и работодателя «{employer}»":["Search by name and employer: ",["employer"]],\
"Искать открытые профили по имени «{fullName}»":["Search public profiles by name: ",["fullName"]],\
"Проверить архив публичной страницы {link}":["Check the archive of the public page ",["link"]],\
"Проверить открытые профили под ником «{username}»":["Check public profiles with the username ",["username"]],\
"Проверить утечки по почте (нужно согласие)":["Check for email leaks (needs your consent)"],\
"Проверить утечки по почте {email} (нужно согласие)":["Check for leaks of ",["email"]," (needs your consent)"],\
"Выберите хотя бы один пункт плана проверки.":["Choose at least one item to check."],\
"Для запуска цифрового следа требуется утверждённое согласие кандидата.":["We need your consent to check your online presence."],\
"План проверки изменился. Обновите страницу.":["The list of checks has changed. Refresh the page."],\
"Запроса на удаление нет.":["There’s no deletion request."],\
"Нужны права администратора.":["Administrator rights are required."],\
"Удаление данных запрашивает только сам владелец аккаунта.":["Only the account owner can request data deletion."],\
"Запись дневника не найдена.":["We couldn’t find this journal entry."],\
"Войдите на сайте.":["Sign in on the website."],\
"Начните вход в приложении заново.":["Start signing in from the app again."],\
"Не удалось войти. Попробуйте ещё раз.":["Couldn\'t sign in. Try again."],\
"Переписка не прочиталась.":["Couldn’t read the messages."],\
"Отклик не найден.":["Application not found."],\
"Отправленный отклик не удаляется. Его можно убрать в архив.":["A sent application can\'t be deleted. You can move it to the archive."],\
"Интервью не найдено.":["Interview not found."],\
"Заметка не найдена.":["Note not found."],\
"Для следующего шага нужен текст":["Enter text for the next step"],\
"Для смены статуса нужен статус":["Choose a status"],\
"Количество записей изменилось после предпросмотра":["The number of items changed after the preview"],\
"Метка не найдена.":["Label not found."],\
"Период задан в обратном порядке":["The end date is before the start date"],\
"Список компаний временно недоступен.":["The company list is temporarily unavailable."],\
"Очередь изменилась. Обновите экран и попробуйте ещё раз.":["Your list has changed. Refresh the page and try again."],\
"Для отклика от вашего имени нужно ваше согласие.":["We need your consent to apply on your behalf."],\
"Некорректный запрос.":["Something is wrong with this request."],\
"Отклик уже отправлен.":["This application has already been sent."],\
"Результат отклика не записался.":["We couldn’t save the result of this application."],\
"Согласие по отклику не записалось.":["We couldn’t save your consent for this application."],\
"Такая запись уже есть.":["This record already exists."],\
"Такой записи нет.":["We couldn’t find this record."],\
"К отклику приложено другое резюме. Откройте шаг «Резюме» ещё раз.":["This application has a different resume attached. Open the “Resume” step again."],\
"Не удалось собрать файл. Попробуйте ещё раз.":["Couldn’t create the file. Try again."],\
"Профиль изменился, проверьте новое резюме":["Your profile changed, check the new resume"],\
"Сначала одобрите резюме":["Approve the resume first"],\
"Данные аккаунта изменились. Запросите новый код.":["Your account details changed. Request a new code."],\
"Код не подошёл.":["That code didn’t work."],\
"Неверный логин или пароль.":["Wrong email, username or password."],\
"Некорректный идентификатор сессии.":["Invalid session ID."],\
"Нельзя завершить сессию, с которой вы сейчас работаете.":["You can’t end the session you’re using right now."],\
"Нет ожидающей проверки смены адреса.":["No email change is waiting for confirmation."],\
"Нужна действующая сессия.":["Sign in to continue."],\
"Проверьте заполненные поля.":["Check the highlighted fields."],\
"Сессия не найдена.":["Session not found."],\
"Слишком много запросов. Повторите действие через {seconds} с.":["Too many requests. Try again in ",["seconds"]," s."],\
"Слишком много попыток. Попробуйте через 15 минут.":["Too many attempts. Try again in 15 minutes."],\
"Слишком много регистраций из вашей сети. Пожалуйста, подождите или обратитесь в поддержку.":["Too many sign-ups from your network. Please wait or contact support."],\
"Слишком много регистраций из вашей сети. Попробуйте через {seconds} с.":["Too many sign-ups from your network. Try again in ",["seconds"]," s."],\
"Смена адреса временно недоступна.":["Changing your email address is temporarily unavailable."],\
"Ссылка недействительна. Запросите новую.":["This link is no longer valid. Request a new one."],\
"Текущий пароль указан неверно.":["The current password is incorrect."],\
"Этот email уже связан с другим аккаунтом.":["This email is already linked to another account."],\
"Проверьте роли, совпадение и площадки.":["Check the roles, match and job sites."],\
"Исход отклика не записался.":["The application result wasn’t recorded."],\
"Исход отклика уже записан.":["The result of this application is already saved."],\
"Неверный запрос.":["Invalid request."],\
"Отклик на эту вакансию уже отправляется.":["An application for this job is already being sent."],\
"Отклик не подтверждён":["Application not confirmed"],\
"Отклик отправлен":["Application sent"],\
"Настройка не сохранилась.":["The setting wasn’t saved."],\
"реестр компаний":["company registry"],\
"добавлено вами":["added by you"],\
"Знаком с участником платформы — тот согласен представлять кандидатов":["Knows a platform member who agrees to put candidates forward"],\
"импорт контактов LinkedIn":["LinkedIn contacts import"],\
"импорт контактов LinkedIn, {date}":["LinkedIn contacts import, ",["date"]],\
"Компания не найдена в текущей подборке.":["This company isn’t in your current job matches."],\
"Проверьте параметры списка людей.":["Check the people list settings."],\
"Рекрутер вакансии «{title}»":["Recruiter for “",["title"],"”"],\
"Проверьте параметры списка компаний.":["Check the company list settings."],\
"Неверные параметры списка связей.":["The connection list request is invalid."],\
"Неверные параметры сообщения.":["Something is wrong with this message request."],\
"Нужен контакт.":["Choose a contact."],\
"Нужна вакансия.":["Choose a job."],\
"Отметку уже нельзя отменить.":["It’s too late to undo this."],\
"Получатель не найден.":["We couldn’t find this recipient."],\
"Сначала одобрите сообщение.":["Approve the message first."],\
"Сообщение не найдено.":["We couldn’t find this message."],\
"Сообщение уже отмечено отправленным.":["This message is already marked as sent."],\
"Текст сообщения пуст или слишком длинный.":["The message is empty or too long."],\
"Вариант уже собирается.":["A new version is already being written."],\
"Проверьте пожелание.":["Check your request."],\
"Контакт не найден.":["Contact not found."],\
"Неверные параметры списка контактов.":["The contact list settings aren’t valid."],\
"Неверный статус контакта.":["That contact status isn’t valid."],\
"Настройка временно недоступна.":["This setting is temporarily unavailable."],\
"Проверьте настройку уведомлений.":["Check the notification setting."],\
"Выберите от 1 до {max} разных черновиков.":["Choose from 1 to ",["max"]," different drafts."],\
"Не получилось сохранить черновик. Попробуйте позже.":["Couldn’t save the draft. Try again later."],\
"Нужна ссылка на пост linkedin.com или текст поста до 3000 знаков.":["Add a linkedin.com post link or the post text (up to 3,000 characters)."],\
"Проверьте параметры списка.":["Check the list settings."],\
"Проверьте черновик.":["Check the draft."],\
"Черновик не найден.":["Draft not found."],\
"Черновик уже готовится. Дождитесь результата.":["A draft is already being prepared. Wait for the result."],\
"Этот комментарий уже в очереди или опубликован.":["This comment is already queued or published."],\
"hh.ru не подключён.":["hh.ru isn’t connected."],\
"Войдите в hh.ru заново.":["Sign in to hh.ru again."],\
"Запрос заполнен неверно.":["The request isn’t filled in correctly."],\
"Исход не записался.":["The outcome wasn’t saved."],\
"Повторять нечего.":["There’s nothing to retry."],\
"Поднятие приостановлено.":["Raising is paused."],\
"Резюме можно поднимать раз в 4 часа.":["You can raise your resume once every 4 hours."],\
"Такого резюме нет.":["There’s no such resume."],\
"Это задание закрыто или чужое.":["This task is closed or belongs to someone else."],\
"В схеме слишком много связей.":["The diagram has too many connections."],\
"Вопрос не найден.":["Question not found."],\
"Правка не подходит к схеме.":["This change doesn’t fit the diagram."],\
"Проверьте запрос разбора.":["Check the review request."],\
"Проверьте правку схемы.":["Check your change to the diagram."],\
"Сначала ответьте на вопрос.":["Answer the question first."],\
"Схема есть только у задачи System Design.":["Only System Design tasks have a diagram."],\
"Схемы по ответу нет: ответ слишком короткий.":["The answer is too short to draw a diagram from."],\
"Тренировка не найдена.":["Practice session not found."],\
"Укажите, помог ли разбор.":["Tell us whether the review helped."],\
"Черновики LinkedIn доступны на тарифе Max.":["LinkedIn drafts are available on the Max plan."],\
"Проверьте параметры журнала.":["Check the journal settings."],\
"Других вариантов больше не будет.":["No more alternatives are available."],\
"Другой вариант уже готовится.":["Another option is already being prepared."],\
"Не получилось предложить другой вариант. Попробуйте ещё раз.":["Couldn’t suggest another option. Try again."],\
"Не получилось предложить другой вариант. Попробуйте позже.":["Couldn’t suggest another option. Try again later."],\
"Не те предложения для отметки.":["These suggestions can’t be marked."],\
"Нет такого предложения.":["This suggestion doesn’t exist."],\
"В ближайшие месяцы нет свободного слота ритма.":["There’s no free slot in your schedule for the coming months."],\
"В очередь ставится только одобренный и ещё не опубликованный черновик.":["Only an approved draft that isn’t published yet can be queued."],\
"Запись очереди не найдена.":["Queue item not found."],\
"Запись очереди сейчас в другом состоянии.":["This queue item is in a different state right now."],\
"Проверьте время или ссылку на публикацию.":["Check the time or the link to the post."],\
"Проверьте параметры очереди.":["Check the queue settings."],\
"Проверьте ритм: посты в неделю, дни, время и пояс.":["Check your schedule: posts per week, days, time and time zone."],\
"Проверьте черновик и время: оно должно быть в будущем.":["Check the draft and the time: it must be in the future."],\
"Черновик уже в очереди или опубликован.":["The draft is already queued or published."],\
"Проверьте настройку приглашений.":["Check the invitation setting."],\
"Проверьте параметры ленты уведомлений.":["Check the notification feed parameters."],\
"Уведомления временно недоступны.":["Notifications are temporarily unavailable."],\
"Оффер по этому отклику не найден.":["We couldn’t find an offer for this application."],\
"Проверьте введённые значения.":["Check the values you entered."],\
"Вакансия не найдена.":["Job not found."],\
"Вставьте ссылку или текст вакансии.":["Paste a link to the job or its text."],\
"Проверка вакансии сейчас недоступна.":["You can’t check a job right now."],\
"Слишком много проверок подряд. Попробуйте через несколько минут.":["Too many checks in a row. Try again in a few minutes."],\
"Языки не сохранились.":["The languages weren’t saved."],\
"Проверьте запрос.":["Check the request."],\
"роль отклика":["the role you applied for"],\
"Вакансия снята с площадки.":["This job is no longer on the job site."],\
"Неверные параметры запроса вакансий.":["Invalid job request settings."],\
"Неверные фильтры подборки для разбора.":["The filters for this review aren’t valid."],\
"Неверный список вакансий для разбора.":["The list of jobs to review isn’t valid."],\
"В подборе уже десять ролей. Уберите одну, чтобы добавить новую.":["Your matches already cover ten roles. Remove one to add a new one."],\
"Для действий от вашего имени требуется действующее согласие.":["Actions on your behalf need your current consent."],\
"Не удалось выполнить действия. Попробуйте позже.":["Couldn’t carry out the actions. Try again later."],\
"Некорректные параметры kill-switch.":["The kill-switch settings are invalid."],\
"Некорректный формат пакета действий.":["The action batch format is invalid."],\
"Подтвердите, что вы проверили действия и тексты писем.":["Confirm that you’ve reviewed the actions and the email texts."],\
"Автоматическая отправка доступна только на тарифе Max.":["Automatic sending is available only on the Max plan."],\
"Автоматическая отправка требует согласия и тарифа Max.":["Automatic sending needs your consent and the Max plan."],\
"Выберите режим с одобрением перед отправкой.":["Choose the mode that asks for your approval before sending."],\
"Для автоматической отправки нужно отдельное согласие.":["Automatic sending needs a separate consent."],\
"Для включения нужны три согласия из окна.":["To turn this on, give all three consents."],\
"Для отправки нужно действующее согласие.":["Sending needs your current consent."],\
"Запись очереди уже изменилась.":["This queue item has already changed."],\
"Не удалось обновить очередь. Попробуйте позже.":["Couldn’t update the queue. Try again later."],\
"Неизвестное согласие.":["Unknown consent."],\
"Некорректная запись очереди.":["Invalid queue item."],\
"Очередь на паузе. Снимите паузу, чтобы продолжить.":["The queue is paused. Resume it to continue."],\
"Пауза должна быть от 1 до 365 дней.":["The pause must be 1 to 365 days."],\
"Передайте до 100 своих карточек с отказом.":["Send up to 100 of your rejected applications."],\
"Проверьте действие очереди.":["Check the queue action."],\
"Проверьте режим и обязательные согласия.":["Check the mode and the required consents."],\
"Проверьте список вакансий и материалы.":["Check the job list and materials."],\
"Проверьте текст письма.":["Check the letter text."],\
"Проверьте фильтр и массовое действие.":["Check the filter and the bulk action."],\
"Проверьте фильтр очереди.":["Check the queue filter."],\
"Публикацию в LinkedIn подтверждает и запускает кандидат (PRB-003).":["You confirm and start LinkedIn publishing yourself."],\
"Сначала включите режим и сохраните согласия.":["Turn on the mode and save your consents first."],\
"Сузьте фильтр очереди до 500 записей.":["Narrow the queue filter to 500 items."],\
"Укажите название компании.":["Enter the company name."],\
"Это письмо уже нельзя изменить из очереди.":["This letter can no longer be edited in the queue."],\
"LinkedIn не подключён":["LinkedIn isn’t connected"],\
"Время,Компания,Канал,Результат,Квитанция,Код ошибки":["Time,Company,Channel,Result,Receipt,Error code"],\
"Доставлено":["Delivered"],\
"Исполнитель доступен только на устройстве кандидата.":["Automatic sending runs only on your own device."],\
"Лимит дня достигнут":["Daily limit reached"],\
"Не удалось обработать расписание.":["Couldn’t process the schedule."],\
"Ошибка":["Error"],\
"Ошибка отправки":["Sending error"],\
"Пауза":["Paused"],\
"По расписанию":["On schedule"],\
"Подготовлено":["Prepared"],\
"Проверьте лимиты, паузы и окна отправки.":["Check the limits, pauses and sending hours."],\
"Проверьте фильтры журнала.":["Check the log filters."],\
"Сайт работодателя":["Employer site"],\
"Снято вами":["Removed by you"],\
"Требуется новое одобрение":["New approval needed"],\
"Требуется согласие на автоотклики":["Auto-apply consent needed"],\
"Требуется согласие на действия от вашего имени":["Consent to act on your behalf needed"],\
"В списке есть компания не из текущей подборки.":["The list includes a company that isn’t in your current job matches."],\
"В текущей подборке нет вакансии компании, по которой можно искать рекрутёра.":["Your current job matches have no job at this company to search for a recruiter."],\
"Название компании не указано.":["The company name is missing."],\
"Нужен список от 1 до {limit} компаний.":["Provide a list of 1 to ",["limit"]," companies."],\
"Нужно включить режим «Вы в поиске», чтобы искать контакты рекрутёров.":["Turn on Open to work to search for recruiter contacts."],\
"Объявление вакансии":["Job posting"],\
"Поиск рекрутёра временно недоступен.":["Recruiter search is temporarily unavailable."],\
"Проверьте параметры вакансий компании.":["Check the company jobs settings."],\
"Публичный профиль":["Public profile"],\
"Публичный профиль LinkedIn":["Public LinkedIn profile"],\
"Сначала добавьте компанию в «Хочу».":["First add the company to Target companies."],\
"Укажите следующий шаг и проверьте дату.":["Enter the next step and check the date."],\
"Вакансия не найдена в текущей подборке.":["This job isn’t in your current matches."],\
"Достигнут предел сохранённых контактов.":["You’ve reached the limit of saved contacts."],\
"Импорт превысит предел сохранённых контактов.":["This import would exceed the limit of saved contacts."],\
"Импортированный контакт нельзя редактировать отдельно.":["An imported contact can’t be edited separately."],\
"Импортированный контакт удаляется повторным импортом списка.":["To remove an imported contact, import the list again."],\
"Кандидат":["Candidate"],\
"Список контактов временно недоступен.":["The contact list is temporarily unavailable."],\
"Беседа не найдена.":["Conversation not found."],\
"Не удалось прочитать эту страницу истории.":["Couldn’t load this page of the history."],\
"Проверьте идентификатор беседы.":["Check the conversation ID."],\
"Проверьте параметры истории.":["Check the history settings."],\
"Продолжить беседу из истории нельзя.":["A conversation from the history can’t be continued."],\
"Документ не найден.":["Document not found."],\
"Загрузка не собрана: часть файла не дошла. Повторите отправку.":["Upload incomplete: part of the file didn’t arrive. Send it again."],\
"Предыдущая версия документа недоступна.":["The previous version of the document isn’t available."],\
"Срок хранения должен быть в будущем и не дальше десяти лет.":["The retention date must be in the future and no more than ten years away."],\
"Файл не прошёл проверку формата или размера.":["The file didn’t pass the format or size check."],\
"Часть файла не принята.":["Part of the file wasn’t accepted."],\
"Количество черновиков — от 1 до 50.":["The number of drafts must be from 1 to 50."],\
"Комментарий не может быть длиннее 600 символов.":["A comment can’t be longer than 600 characters."],\
"На сегодня черновиков больше нет: лимит {limit} в день":["No more drafts today: the limit is ",["limit"]," per day."],\
"Не получилось подготовить черновик. Попробуйте позже.":["Couldn’t prepare the draft. Try again later."],\
"Не удалось обновить темы. Попробуйте позже.":["Couldn’t update the topics. Try again later."],\
"Не удалось обновить черновик. Попробуйте позже.":["Couldn’t update the draft. Try again later."],\
"Опубликованный черновик нельзя изменить.":["A published draft can’t be edited."],\
"Подтверждённый факт профиля":["Confirmed profile fact"],\
"Проверьте количество тем.":["Check the number of topics."],\
"Проверьте статус или текст черновика.":["Check the draft status or text."],\
"Проверьте тему и текст поста.":["Check the topic and the post text."],\
"Проверьте тему.":["Check the topic."],\
"Профиль удалён. Черновик не сохранён.":["The profile was deleted. The draft wasn’t saved."],\
"Резюме":["Resume"],\
"Следующий пост можно отметить опубликованным не раньше {date}.":["The next post can be marked as published no earlier than ",["date"],"."],\
"Сначала одобрите черновик.":["Approve the draft first."],\
"Тема не найдена.":["Topic not found."],\
"Черновик уже отмечен опубликованным.":["The draft is already marked as published."],\
"Эта тема уже использована или скрыта.":["This topic has already been used or hidden."],\
"Место работы изменилось. Обновите профиль и повторите.":["This job has changed. Refresh your profile and try again."],\
"Позиция опыта изменилась. Обновите профиль и повторите.":["This experience entry has changed. Refresh your profile and try again."],\
"В профиль переносятся только ваши доклады, код и публикации.":["Only your talks, code and publications can be added to your profile."],\
"Выберите отметку для пункта.":["Choose a mark for this item."],\
"Находка больше недоступна.":["This result is no longer available."],\
"Эта находка не в профиле.":["This result isn’t in your profile."],\
"Эта находка уже в профиле.":["This result is already in your profile."],\
"Эта отметка не подходит к находке.":["This mark doesn’t apply to this result."],\
"Выберите одно из действий для находки.":["Choose one of the actions for this result."],\
"Находки можно отметить после проверки.":["You can mark results once the check is finished."],\
"Нужна сессия кандидата.":["Sign in to continue."],\
"Один из выбранных источников не подключён.":["One of the sources you chose isn’t connected."],\
"Подтвердите, что выбранные данные ваши, и выберите запросы.":["Confirm that the data you selected is yours and choose what to search for."],\
"Скоро: ждёт утверждения текста согласия.":["Coming soon: the consent text is awaiting approval."],\
"Сначала выдайте согласие на цифровой след.":["Give your consent to check your online presence first."],\
"Согласие было отозвано. Обновите страницу.":["Your consent was withdrawn. Refresh the page."],\
"Сохранение результата временно недоступно.":["The result can’t be saved right now."],\
"Удаление результатов временно недоступно.":["Results can’t be deleted right now."],\
"Код не подошёл. Запросите новый.":["That code didn’t work. Request a new one."],\
"Код уже отправлен. Новый можно запросить позже.":["A code has already been sent. You can request a new one later."],\
"Обновите согласие, чтобы создавать аккаунты на сайтах.":["Update your consent to create accounts on websites."],\
"Откройте приложение OpenQareer на Mac.":["Open the OpenQareer app on your Mac."],\
"Письма видит только владелец аккаунта.":["Only the account owner can see these emails."],\
"Письмо или аккаунт не найдены.":["Email or account not found."],\
"Подтвердите доступ к письмам кодом с личной почты.":["Confirm access to your emails with the code sent to your personal email."],\
"Подтвердите почту в аккаунте.":["Confirm your email address in your account."],\
"Файл не найден.":["File not found."],\
"Версия изменилась. Обновите её и повторите действие.":["This version has changed. Refresh it and try again."],\
"Версия резюме не найдена.":["Resume version not found."],\
"Ключ запроса уже использован для другой версии резюме.":["This request key is already used for another resume version."],\
"Мастер-резюме изменилось. Обновите список версий и повторите действие.":["Your main resume has changed. Refresh the list of versions and try again."],\
"Некорректный курсор.":["Invalid cursor."],\
"Нужен заголовок Idempotency-Key с UUID запроса.":["An Idempotency-Key header with a request UUID is required."],\
"Передайте либо версию резюме, либо требования для проверки.":["Send either a resume version or requirements to check."],\
"Проверьте введённые данные.":["Check the information you entered."],\
"Снимок в этом статусе нельзя изменить.":["A snapshot with this status can’t be changed."],\
"Сохранённая вакансия":["Saved job"],\
"Требования, указанные кандидатом":["Requirements entered by the candidate"],\
"В документе не нашлось ни одного факта для профиля. Проверьте файл или добавьте опыт вручную.":["We couldn’t find any facts for your profile in this document. Check the file or add your experience manually."],\
"Обновите приложение, чтобы сохранить резюме.":["Update the app to save your resume."],\
"Один из фактов не найден — обновите страницу и повторите.":["One of the facts wasn’t found. Refresh the page and try again."],\
"Элемент памяти не найден.":["Memory item not found."],\
"Выберите один из пяти статусов.":["Choose one of the five statuses."],\
"Версия согласия устарела или не существует.":["This consent version is outdated or doesn’t exist."],\
"Неизвестная возможность профиля.":["Unknown profile feature."],\
"Отзыв согласия временно недоступен.":["You can’t withdraw consent right now."],\
"Поле versionId обязательно.":["The versionId field is required."],\
"Согласие не сохранилось":["Consent wasn’t saved"],\
"Сохранение согласия временно недоступно.":["Consent can’t be saved right now."],\
"Текст согласия находится на согласовании и пока не может быть принят.":["This consent text is under review and can’t be accepted yet."],\
"В предложении нет проверяемого раздела профиля и новой формулировки.":["The suggestion has no verifiable profile section or new wording."],\
"Диспетчер карьерных команд недоступен.":["The career command dispatcher is unavailable."],\
"Команда не найдена.":["Command not found."],\
"Предложение было отклонено.":["The suggestion was declined."],\
"Профиль изменился после подготовки. Обновите предложение перед применением.":["Your profile changed after this was prepared. Refresh the suggestion before applying it."],\
"Раздел профиля изменился. Обновите предложение ИИ-консультанта.":["The profile section has changed. Refresh the AI coach’s suggestion."],\
"Такого предложения нет в сохранённом карьерном ходе.":["That suggestion isn’t in the saved career turn."],\
"Для создания записи передайте Idempotency-Key в формате UUID.":["Send an Idempotency-Key in UUID format to create an entry."],\
"Ключ идемпотентности уже использован с другими данными.":["This idempotency key was already used with different data."],\
"Проверьте данные карьерного дневника.":["Check the journal details."],\
"Такой задачи в плане нет.":["This task isn’t in the plan."],\
"Такой цели нет.":["We couldn’t find this goal."],\
"В дневнике слишком много записей.":["The journal has too many entries."],\
"Запись не из этой недели.":["This entry isn’t from this week."],\
"Проверьте дату.":["Check the date."],\
"Проверьте поле.":["Check the field."],\
"Место работы в профиле изменилось. Обновите страницу и выберите его снова.":["This job changed in your profile. Refresh the page and choose it again."],\
"Проверьте строку для профиля.":["Check the line for your profile."],\
"Уберите из строки внутренние цифры работодателя.":["Remove your employer’s internal figures from the line."],\
"Цель ещё не достигнута.":["The goal hasn’t been achieved yet."],\
"Цель не найдена.":["Goal not found."],\
"Вес в сумме — {sum} %, нужно 100 %.":["The weights add up to ",["sum"],"%. They need to total 100%."],\
"Загрузка не найдена.":["Upload not found."],\
"На сегодня разборов достаточно, продолжите завтра.":["You’ve reached today’s upload limit. Continue tomorrow."],\
"Не нашли показатели.":["We didn’t find any metrics."],\
"Не получилось прочитать файл.":["We couldn’t read the file."],\
"Не получилось разобрать KPI.":["We couldn’t process the KPIs."],\
"Показатели уже принимаются.":["The metrics are already being added."],\
"Проверьте загруженные данные.":["Check the uploaded data."],\
"Архивное место работы доступно только для чтения.":["This job is archived, so you can only view it."],\
"В плане уже 100 задач.":["The plan already has 100 tasks."],\
"На карте уже 100 строк.":["The map already has 100 entries."],\
"План адаптации закрыт.":["This onboarding plan is closed."],\
"Повторите действие.":["Try again."],\
"Место работы в профиле изменилось. Обновите страницу.":["This job changed in your profile. Refresh the page."],\
"Место работы не найдено.":["Job entry not found."],\
"Напишите результат.":["Enter the result."],\
"Название роли не прочиталось.":["Couldn’t read the role title."],\
"Неизвестный исход.":["Unknown outcome."],\
"Переписка изменилась.":["The conversation has changed."],\
"Проверьте ответ.":["Check the reply."],\
"Прошлый ответ ещё не ушёл.":["Your previous reply hasn’t gone out yet."],\
"Запросите ответ заново.":["Request the answer again."],\
"Не удалось завершить ответ. Повторите действие.":["Couldn’t finish the answer. Try the action again."],\
"Ответ не найден.":["Answer not found."],\
"Объект не найден.":["Item not found."],\
"Откройте обсуждение из карьерного дневника.":["Open the discussion from your career journal."],\
"Сократите вопрос до 7000 символов.":["Shorten your question to 7000 characters."],\
"Компания не найдена в реестре":["Company not found in the registry"],\
"Источник неизвестен":["Source unknown"],\
"Публичный источник":["Public source"],\
"Защищённый маршрут LinkedIn сейчас не настроен.":["The secure LinkedIn route isn’t set up right now."],\
"Неверная настройка.":["Invalid setting."],\
"Неверное состояние обхода.":["Invalid walk state."],\
"Площадка не подключена.":["This job site isn’t connected."],\
"Запись не найдена.":["Recording not found."],\
"По этой записи уже есть решение.":["A decision has already been made on this entry."],\
"Проверьте запись.":["Check the recording."],\
"Проверьте раздел.":["Check the section."],\
"Диалог стал слишком длинным. Начните новый.":["This chat has become too long. Start a new one."],\
"Диалоги этого месяца закончились.":["You’ve used up this month’s chats."],\
"Слишком много запросов. Попробуйте позже.":["Too many requests. Try again later."],\
"Тариф сейчас не удалось проверить. Попробуйте ещё раз через минуту.":["We couldn’t check your plan right now. Try again in a minute."],\
"Профиль ограничений заполнен неверно":["The constraints profile is filled in incorrectly"],\
"Отклик ещё не отправлен.":["The application hasn’t been sent yet."],\
"ИИ-консультант не успел подготовить формулировки. Попробуйте ещё раз.":["The AI coach didn’t manage to prepare the wording in time. Try again."],\
"ИИ-консультант сейчас недоступен.":["The AI coach is unavailable right now."],\
"Пункт пустой или слишком длинный, либо все пункты убраны. Поправьте и примите снова.":["An item is empty or too long, or all items were removed. Fix it and accept again."],\
"Факты или места работы изменились. Обновите профиль, и ИИ-консультант предложит заново.":["Your facts or workplaces have changed. Refresh your profile and the AI coach will suggest again."],\
"Эта правка уже отменена.":["This edit has already been undone."],\
"Запись изменилась. Откройте её снова.":["This entry has changed. Open it again."],\
"Исправить не получилось, запись прежняя.":["The correction didn’t work. The entry is unchanged."],\
"Правка не прошла проверку.":["The edit didn’t pass validation."],\
"Не получилось подготовить правку. Попробуйте ещё раз.":["We couldn’t prepare the edit. Try again."],\
"Проверьте место работы.":["Check the job."],\
"Проценты этого месяца посчитаны. Обновление — в начале следующего месяца.":["You’ve used this month’s match scores. They renew at the start of next month."],\
"Проценты этого периода посчитаны. Обновление — в начале следующего периода.":["You’ve used this period’s match scores. They renew at the start of the next period."],\
"Сейчас не получилось начать расчёт. Попробуйте ещё раз через минуту.":["Couldn’t start the calculation. Try again in a minute."],\
"Это не адрес страницы.":["This isn’t a web page address."],\
"Впишите ответ сайта.":["Enter the site’s reply."],\
"У этой находки нет адреса для проверки.":["This result has no address to check."],\
"Не удалось подготовить резюме. Подготовьте его, чтобы одобрить письмо.":["We couldn’t prepare your resume. Prepare it to approve the letter."],\
"Выберите одну из целей.":["Choose one of the goals."],\
"Сначала добавьте место работы.":["Add your workplace first."],\
"Запрос отклонён: источник страницы не подтверждён.":["Request rejected: the page’s origin isn’t confirmed."],\
"Подтвердите email, чтобы открыть кабинет.":["Confirm your email to open your account."],\
"Анкета не найдена.":["We couldn’t find this application form."],\
"Вопросы анкеты не прочитались.":["We couldn’t read the form questions."],\
"Проверьте ответы.":["Check your answers."],\
"Выберите резюме hh.ru.":["Choose an hh.ru resume."],\
"Резюме hh.ru не прочитались. Повторите.":["Couldn’t read your hh.ru resumes. Try again."],\
"Выберите резюме hh.ru ещё раз: его разделы не прочитаны.":["Choose your hh.ru resume again. We couldn’t read its sections."],\
"Другой вариант не собрался. Попробуйте позже.":["We couldn’t write another version. Try again later."],\
"Проверьте правку.":["Check your edit."],\
"Такой правки больше нет. Откройте разбор заново.":["This edit is no longer available. Open the review again."],\
"hh.ru не подтвердил отклик. Проверьте его на hh.ru.":["hh.ru didn’t confirm your application. Check it on hh.ru."],\
"hh.ru просил проверку. Следующий отклик через hh.ru — через час.":["hh.ru asked for a check. You can apply through hh.ru again in an hour."],\
"Вы уже откликнулись на эту вакансию через hh.ru.":["You’ve already applied to this job through hh.ru."],\
"Исход этого отклика уже записан.":["This application’s result is already recorded."],\
"На hh.ru по этому адресу другая вакансия. Отклик не отправлен.":["This hh.ru link leads to a different job. Your application wasn’t sent."],\
"На сегодня отклики через hh.ru закончились. Завтра можно продолжить.":["You’ve used today’s hh.ru applications. You can continue tomorrow."],\
"Не указана вакансия.":["No job specified."],\
"Отправить отклик":["Send application"],\
"Подтвердите отклик и выберите резюме.":["Confirm the application and choose a resume."],\
"Резюме под вакансию ещё не готово. Повторите его создание.":["The tailored resume isn’t ready yet. Try creating it again."],\
"Резюме под вакансию не создано. Повторите.":["The tailored resume wasn’t created. Try again."],\
"Сначала выберите резюме hh.ru.":["Choose an hh.ru resume first."],\
"Такого отклика нет.":["We couldn’t find this application."],\
"Этого резюме нет среди ваших резюме на hh.ru. Выберите его заново.":["This resume isn’t among your hh.ru resumes. Choose it again."],\
"Такого API-маршрута нет.":["There is no such API route."],\
"Голоса ещё не разделены.":["The voices haven’t been separated yet."],\
"Неверные данные разбора.":["The review data is invalid."],\
"Обновите список записей.":["Refresh the list of recordings."],\
"Проверьте тренировку.":["Check the practice session."],\
"OpenQareer: вопросы на собеседовании с разбором ответов":["OpenQareer: interview questions with answer breakdowns"],\
"Вопросы на собеседовании":["Interview questions"],\
"Вопросы на собеседовании по профессиям":["Interview questions by profession"],\
"Главная":["Home"],\
"Неверные данные завершения записи.":["The recording couldn’t be finished: some of the data is invalid."],\
"Неверный источник записи.":["The recording source is invalid."],\
"Ключ записи недействителен.":["The recording key isn’t valid."],\
"Расшифровка занята, повторите.":["Transcription is busy. Try again."],\
"Сегмент больше 25 МБ.":["The segment is larger than 25 MB."],\
"Сегмент записи не принят: проверьте поля и файл.":["The recording segment wasn’t accepted. Check the fields and the file."],\
"Выберите роль для тренировки.":["Choose a role to practice for."],\
"Для мок-интервью нужен платный тариф.":["Mock interviews need a paid plan."],\
"Обновите состояние тренировки и повторите действие.":["Refresh the practice session and try again."],\
"Ответ уже записан. Выберите «Ответить ещё раз», чтобы заменить его.":["This question already has an answer. Choose “Answer again” to replace it."],\
"Откройте текущий вопрос.":["Open the current question."],\
"Подтвердите начало новой тренировки.":["Confirm that you want to start a new practice session."],\
"Проверьте действие тренировки.":["Check the practice action."],\
"Проверьте идентификатор тренировки.":["Check the practice session ID."],\
"Проверьте ответ и номер вопроса.":["Check the answer and the question number."],\
"Проверьте параметры тренировки.":["Check the practice settings."],\
"Продолжите или остановите текущую тренировку.":["Continue or stop the current practice session."],\
"Тренировка уже изменилась. Обновите экран.":["The practice session has changed. Refresh the screen."],\
"Это действие недоступно для текущего вопроса.":["This action isn’t available for the current question."],\
"Не удалось сохранить стратегию. Попробуйте позже.":["Couldn’t save the strategy. Try again later."],\
"Проверьте стратегию: от 3 до 5 тем, частота — раз в неделю или раз в 2 недели.":["Check the strategy: 3 to 5 topics, posting once a week or every 2 weeks."],\
"Хлебные крошки":["Breadcrumbs"],\
"Отклик уже отправляется через hh.ru.":["This application is already being sent through hh.ru."],\
"Проверьте вакансию.":["Check the job."],\
"Сначала отправьте отклики из очереди.":["Send the applications in your queue first."],\
"Неизвестное значение фильтра вакансий":["Unknown job filter value"],\
"Участник OpenQareer":["OpenQareer member"],\
"Готово — OpenQareer":["Done — OpenQareer"],\
"Запрос не принят.":["The request wasn’t accepted."],\
"Настройки писем — OpenQareer":["Email settings — OpenQareer"],\
"Настройки писем обновлены":["Email settings updated"],\
"Не удалось продолжить этот список. Обновите страницу.":["Couldn’t load more of this list. Refresh the page."],\
"Необязательные письма отключены. Обязательные сообщения останутся включены.":["Optional emails are off. You’ll still get essential messages."],\
"Обязательные сообщения о безопасности и платежах останутся включены.":["You’ll still get essential messages about security and payments."],\
"Отписаться":["Unsubscribe"],\
"Отписаться от необязательных писем?":["Unsubscribe from optional emails?"],\
"Подключение Telegram пока недоступно.":["Connecting Telegram isn’t available yet."],\
"Проверьте настройки события.":["Check the event settings."],\
"Проверьте параметры списка уведомлений.":["Check the notification list parameters."],\
"Проверьте уведомление.":["Check the notification."],\
"Ссылка недействительна или устарела.":["This link is invalid or has expired."],\
"Уведомление не найдено.":["Notification not found."],\
"Уведомления OpenQareer подключены. Управлять ими можно в настройках аккаунта.":["OpenQareer notifications are connected. You can manage them in your account settings."],\
"Резюме прочиталось не полностью, профиль не менялся. Повторите.":["The resume wasn’t read in full, so your profile wasn’t changed. Try again."],\
"Не удалось войти. Войдите по паролю.":["Couldn’t sign in. Sign in with your password."],\
"Введите код из приложения.":["Enter the code from your app."],\
"Введите пароль.":["Enter your password."],\
"Пароль указан неверно.":["The password is incorrect."],\
"Ключ не найден.":["Key not found."],\
"Начните добавление заново.":["Start adding the device again."],\
"Не удалось добавить устройство. Попробуйте ещё раз.":["Couldn’t add the device. Try again."],\
"Это устройство уже добавлено.":["This device is already added."],\
"Выберите тариф для заявки.":["Choose a plan for your request."],\
"Заявки временно не принимаются.":["Requests are temporarily unavailable."],\
"Выберите один из ответов.":["Choose one of the answers."],\
"Сначала выберите профессию.":["Choose a field first."],\
"Не удалось сохранить.":["Couldn’t save."],\
"С тех пор это место изменилось. Вернуть правку нельзя.":["This entry has changed since then, so the edit can’t be restored."],\
"Слишком много загрузок фото. Попробуйте через час.":["Too many photo uploads. Try again in an hour."],\
"Укажите сумму в рублях целым числом.":["Enter the amount in rubles as a whole number."],\
"Правки не найдены.":["Edits not found."],\
"Проверьте текст правок.":["Check the text of the edits."],\
"Эти правки уже изменились. Обновите беседу.":["These edits have already changed. Refresh the conversation."],\
"Для этой записи действие недоступно.":["This action isn’t available for this item."],\
"Сначала подготовьте письмо.":["Prepare the letter first."],\
"Слишком много запросов. Повторите действие позже.":["Too many requests. Try again later."],\
"Слишком много запросов. Повторите действие через {minutes, plural, one {# минуту} few {# минуты} many {# минут} other {# минут}}.":["Too many requests. Try again in ",["minutes","plural",{"one":["#"," minute"],"other":["#"," minutes"]}],"."],\
"Вакансия не найдена в серверном пуле.":["Job not found in the server pool."],\
"Вакансия снята или обновилась — обновите список.":["This job was removed or updated. Refresh the list."],\
"Данные вакансии должны поступать из серверного пула.":["Job data must come from the server pool."],\
"Нужно согласие «Вы в поиске» в Профиле, чтобы искать контакт нанимающего.":["To look for a hiring contact, turn on the “Open to work” consent in Profile."],\
"Поиск контактов временно недоступен. Попробуйте ещё раз позже.":["Contact search is temporarily unavailable. Try again later."],\
"Контакт нельзя менять после отправки запроса":["You can’t change the contact after sending the request"],\
"Недопустимый переход":["This step isn’t available right now"],\
"Отклик не найден":["We couldn’t find this application"],\
"Питч содержит давление или выдаёт знакомство за личную работу вместе":["The message is too pushy, or says you worked together when you only know each other"],\
"Сначала выберите контакт":["Choose a contact first"],\
"Выберите причину из списка.":["Choose a reason from the list."],\
"Ответьте «да» или «нет».":["Answer yes or no."],\
"Отметка не распознана.":["Unknown mark."],\
"Причину отмечают у отказа.":["You can add a reason only to a rejection."],\
"По этой стране расчёта нет.":["There’s no calculation for this country."],\
"Укажите страну или город.":["Enter a country or city."],\
"Города не прочитались.":["The cities couldn’t be loaded."],\
"Подтвердите согласие на данные о переезде перед сохранением.":["Confirm your consent to relocation data before saving."],\
"Проверьте список мест.":["Check the list of places."],\
"Анкета изменилась. Загрузите актуальную версию.":["The questionnaire has changed. Load the latest version."],\
"В импортированном профиле нет распознанных языков.":["No languages were recognized in the imported profile."],\
"Версия анкеты имеет неверный формат.":["The questionnaire version has an invalid format."],\
"Версия согласия устарела.":["This consent version is out of date."],\
"Не удалось прочитать анкету.":["We couldn’t load the questionnaire."],\
"Не удалось прочитать запрос импорта.":["We couldn’t read the import request."],\
"Не удалось сохранить анкету.":["We couldn’t save the questionnaire."],\
"Обновите анкету перед сохранением.":["Refresh the questionnaire before saving."],\
"Проверьте версию согласия.":["Check the consent version."],\
"Проверьте поля шага анкеты.":["Check the fields in this questionnaire step."],\
"Проверьте текущий шаг анкеты.":["Check the current questionnaire step."],\
"Сначала импортируйте профиль LinkedIn с языками.":["First import a LinkedIn profile that lists languages."],\
"Сначала предоставьте отдельное согласие на анкету релокации.":["First give your separate consent to the relocation questionnaire."],\
"Такого шага анкеты нет.":["This questionnaire step doesn’t exist."],\
"Текст согласия ожидает проверки и пока не может быть принят.":["The consent text is awaiting review and cannot be accepted yet."],\
"Включите раздел «Страны и релокация» и подтвердите согласие перед сохранением.":["Turn on the Countries and relocation section and confirm your consent before saving."],\
"Не удалось сохранить расчёт. Повторите запрос.":["We couldn’t save the calculation. Try again."],\
"Проверьте параметры страницы.":["Check the page parameters."],\
"Проверьте поля расчёта и повторите сохранение.":["Check the calculation fields and save again."],\
"Расчёт не найден.":["We couldn’t find this calculation."],\
"Сохранено 50 расчётов. Удалите ненужный перед добавлением.":["You’ve saved 50 calculations. Delete one you don’t need before adding another."],\
"Этот запрос уже сохранил другой расчёт. Создайте новую версию.":["This request has already saved a different calculation. Create a new version."],\
"Перед запуском проверьте план запросов цифрового следа.":["Before you start, review the plan of queries for your online presence."],\
"Вставьте ссылку на вакансию или её текст.":["Paste a link to the job or its text."],\
"Не удалось посчитать страницы.":["Couldn’t count the pages."],\
"Резюме не прошло проверку полей.":["Some resume fields are invalid."],\
"Не помещается на две страницы. Сначала уберите другой пункт.":["This doesn\'t fit on two pages. Remove another item first."],\
"Перевод не собрался. Повторите.":["The translation didn’t work. Try again."],\
"Резюме изменилось. Откройте его снова.":["Your resume has changed. Open it again."],\
"Этого числа нет в профиле.":["This number isn’t in your profile."],\
"Ожидается hidden: true или false.":["Expected hidden: true or false."],\
"Резюме ещё не загружено.":["No resume uploaded yet."],\
"Кейс не найден.":["We couldn’t find this case."],\
"Проверка не найдена.":["We couldn’t find this check."],\
"Сначала завершите оценку кейса.":["Finish evaluating the case first."],\
"«{skill}» нет среди требований этой вакансии.":[["skill"]," isn’t among this job’s requirements."],\
"Требования этой вакансии ещё не разобраны.":["We haven’t read this job’s requirements yet."],\
"Не удалось получить оценку. Ваш ответ сохранён; повторите попытку.":["Couldn’t evaluate your answer. It’s saved, so you can try again."],\
"Проверка изменилась. Обновите экран и повторите действие.":["The check has changed. Refresh the page and try again."],\
"Нет активных принятых предложений для отмены.":["There are no accepted suggestions to undo."],\
"Список предложений изменился. Обновите экран.":["The suggestions have changed. Refresh the page."],\
"Список фактов изменился.":["The list of facts has changed."],\
"Фактов для добавления нет.":["There are no facts to add."],\
"Вы запросили удаление данных: вход закрыт, {day} они сотрутся. Чтобы вернуть аккаунт, напишите на privacy@openqareer.com.":["You asked us to delete your data: sign-in is closed, and the data will be erased on ",["day"],". To get your account back, write to privacy@openqareer.com."],\
"Проверьте формат и длину переданных данных.":["Check the format and length of what you entered."],\
"Сервис не завершил запрос. Повторите попытку позже.":["We couldn’t complete your request. Try again later."],\
"Хранилище занято обновлением вакансий. Повторите через несколько секунд.":["We’re updating job listings right now. Try again in a few seconds."],\
"Список вакансий не распознан.":["Couldn’t read the list of jobs."],\
"Введите 6 цифр из письма.":["Enter the 6 digits from the email."],\
"Документы обновились, пока была открыта страница. Обновите страницу и примите действующую редакцию.":["The documents were updated while this page was open. Reload the page and accept the current version."],\
"Неверный часовой пояс IANA":["Invalid IANA time zone"],\
"Нужен либо файл целиком, либо идентификатор собранной загрузки.":["Send either the whole file or the ID of an assembled upload."],\
"Примите пользовательское соглашение, политику обработки персональных данных и согласие — без этого регистрация невозможна.":["Accept the Terms of Use, the Privacy Policy and the consent. Registration isn’t possible without them."],\
"Поле granted должно быть true или false.":["The granted field must be true or false."],\
"Сохранение согласия временно недоступно. Попробуйте ещё раз позже.":["Consent can’t be saved right now. Try again later."],\
"Такого раздела нет.":["This section doesn’t exist."],\
"Не получилось":["That didn’t work"],\
"Навык уже подтверждён, неудачная попытка его не меняет.":["This skill is already confirmed, and a failed attempt doesn’t change that."],\
"не подтверждено":["not confirmed"],\
"Попытка не найдена.":["We couldn’t find this attempt."],\
"Результат этой попытки уже записан или ещё не получен.":["The result of this attempt is already recorded or not ready yet."],\
"Такого навыка нет в профиле.":["This skill isn’t in your profile."],\
"Тест сейчас не собрать. Попробуйте позже.":["We can’t build the test right now. Try again later."],\
"Тест уже собирается. Подождите несколько секунд.":["The test is already being built. Wait a few seconds."],\
"Эта попытка уже сдана.":["This attempt has already been submitted."],\
"Этот навык тестом не проверить. Разберите его в беседе с ИИ-консультантом.":["A test can’t check this skill. Go through it in a chat with your AI coach."],\
"Квиз не найден.":["We couldn’t find this quiz."],\
"Абзац этого поля уже есть в вопросе":["This question already has a paragraph for this field"],\
"У абзаца нет факта-источника":["This paragraph has no source fact"],\
"STAR-история не найдена.":["We couldn’t find this STAR story."],\
"Выберите подтверждённый факт из своего профиля.":["Choose a confirmed fact from your profile."],\
"Достигнут предел в {count} STAR-историй. Измените уже сохранённую историю.":["You’ve reached the limit of ",["count"]," STAR stories. Edit one you’ve already saved."],\
"История уже изменилась. Обновите список.":["This story has already changed. Refresh the list."],\
"Числа в результате должны совпадать с выбранным подтверждённым фактом.":["The numbers in the result must match the confirmed fact you chose."],\
"Выберите один из ответов: «Верно», «Нет» или «Не сейчас».":["Choose one of the answers: Yes, No or Not now."],\
"Не получилось сохранить. Попробуйте ещё раз через несколько минут.":["We couldn’t save that. Please try again in a few minutes."],\
"В профиле не нашлось ни одного факта для резюме.":["We found nothing in the profile to use in a resume."],\
"Слишком много откликов за сутки. Попробуйте завтра.":["Too many applications in one day. Try again tomorrow."],\
"Не удалось подготовить другой вариант. Попробуйте ещё раз.":["We couldn’t prepare another version. Try again."],\
"Проверьте текст.":["Check the text."],\
"У этого текста уже {count} других варианта.":["This text already has ",["count"]," other versions."],\
"Задача уже изменилась. Обновите очередь дня.":["This task has changed. Refresh today’s list."],\
"Войдите заново.":["Sign in again."],\
"Двухфакторная защита выключена.":["Two-factor authentication is off."],\
"Двухфакторная защита уже включена.":["Two-factor authentication is already on."],\
"Начните подключение заново.":["Start the setup again."],\
"Это может сделать только сам кандидат.":["Only the candidate can do this."],\
"Вакансии в городах: {cities}. С сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Jobs in these places: ",["cities"],". From employer websites and public job sites, each with its source, date and link to apply."],\
"С релокацией":["With relocation"],\
"У каждой вакансии работодатель, источник и дата публикации. Отклик подаётся на сайте работодателя.":["Each job shows the employer, source and publication date. You apply on the employer’s website."],\
"Расчёт пока недоступен.":["The match score isn’t available yet."],\
"Не удалось подготовить письмо. Попробуйте ещё раз.":["We couldn’t write the letter. Try again."],\
"Проверьте текст письма и повторите одобрение.":["Check the letter and approve it again."],\
"Резюме в профиле изменилось. Письмо подготовлено заново: проверьте его и одобрите.":["The resume in your profile has changed. We rewrote the letter. Check it and approve it."],\
"Убрали из письма, где вы живёте и как работаете. Проверьте текст и одобрите его.":["We removed where you live and how you work from the letter. Check the text and approve it."],\
"Факты письма изменились. Подготовьте письмо ещё раз.":["The facts in the letter have changed. Write the letter again."],\
"Факты профиля изменились. Письмо подготовлено заново: проверьте его и одобрите.":["The facts in your profile have changed. We rewrote the letter. Check it and approve it."],\
"hh.ru закрыл поиск вакансий без авторизации. Пока официальный доступ не получен, выборку с hh.ru продукт не показывает.":["hh.ru has closed job search to signed-out users. Until we get official access, we don’t show hh.ru results."],\
"hh.ru не вернул выборку. Попробуйте позже или добавьте вакансию вручную.":["hh.ru didn’t return any results. Try again later or add the job manually."],\
"Поисковое направление не найдено.":["We couldn’t find this search direction."],\
"Пока профиль не подтверждён, выбирать роль не из чего.":["Until your profile is confirmed, there are no roles to choose from."],\
"Смена роли обнуляет накопленную воронку — назовите причину, чтобы она осталась в истории.":["Changing the role resets your funnel. Give a reason so it stays in your history."],\
"Завершение настройки временно недоступно.":["Finishing setup is temporarily unavailable."],\
"{count, plural, one {{shown} вакансия} few {{shown} вакансии} many {{shown} вакансий} other {{shown} вакансии}}":[["count","plural",{"one":[["shown"]," job"],"other":[["shown"]," jobs"]}]],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["count","plural",{"one":["job"],"other":["jobs"]}]],\
"Гибрид":["Hybrid"],\
"Место не указано":["Location not listed"],\
"На месте":["On-site"],\
"Не указан":["Not specified"],\
"Работодатель не указан":["Employer not listed"],\
"Удалённо":["Remote"],\
"Удалённо · {place}":["Remote · ",["place"]],\
"Частный работодатель":["Private employer"],\
"{count, plural, one {{shown} вакансия в городах из списка: с открытых площадок и сайтов работодателей.} few {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.} many {{shown} вакансий в городах из списка: с открытых площадок и сайтов работодателей.} other {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," job in the listed cities, from public job sites and employer websites."],"other":[["shown"]," jobs in the listed cities, from public job sites and employer websites."]}]],\
"{count, plural, one {{shown} вакансия с открытых площадок и сайтов работодателей.} few {{shown} вакансии с открытых площадок и сайтов работодателей.} many {{shown} вакансий с открытых площадок и сайтов работодателей.} other {{shown} вакансии с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," job from public job sites and employer websites."],"other":[["shown"]," jobs from public job sites and employer websites."]}]],\
"{count, plural, one {# вопрос на собеседовании {role}} few {# вопроса на собеседовании {role}} many {# вопросов на собеседовании {role}} other {# вопроса на собеседовании {role}}}":[["count","plural",{"one":["#"," interview question for ",["role"]],"other":["#"," interview questions for ",["role"]]}]],\
"Вопросы":["Questions"],\
"Зарплата указана в {count} вакансиях.":["Salary is listed in ",["count"]," jobs."],\
"Как откликнуться?":["How do I apply?"],\
"Какие вопросы зададут на собеседовании?":["What will they ask in the interview?"],\
"Медиана вилок — {median} {period}, по {sample} вакансиям.":["The median salary range is ",["median"]," ",["period"],", based on ",["sample"]," jobs."],\
"Медиана вилок — {median} ₽ в месяц, по {sample} вакансиям.":["Median pay range: ₽",["median"]," a month, based on ",["sample"]," jobs."],\
"О вакансиях {role} в {place}":["About ",["role"]," jobs in ",["place"]],\
"О вакансиях этого раздела":["About the jobs in this section"],\
"Отклик подаётся на сайте работодателя по ссылке из вакансии. В OpenQareer ИИ собирает резюме, письмо и ответы на анкету под вакансию, а приложение для Mac и Windows отправляет отклик в одно нажатие.":["You apply on the employer’s website through the link in the job. In OpenQareer, AI puts together a resume, a cover letter and answers to the application form for the job, and the app for Mac and Windows sends the application in one click."],\
"Подробнее по городам":["More by city"],\
"с разбором сильного ответа и тем, что проверяет работодатель.":["with a strong sample answer and what the employer is checking."],\
"Сколько вакансий {role} сейчас в {place}?":["How many ",["role"]," jobs are in ",["place"]," now?"],\
"Сколько вакансий сейчас в этом разделе?":["How many jobs are in this section now?"],\
"Сколько платят {role} в {place}?":["How much do ",["role"]," jobs pay in ",["place"],"?"],\
"Сколько платят в этих вакансиях?":["How much do these jobs pay?"],\
"Вакансии {place} в цифрах":[["place"]," jobs in numbers"],\
"Вакансии в цифрах":["Jobs in numbers"],\
"Зарплаты по городам":["Salaries by city"],\
"Как работают":["How they work"],\
"Кто больше нанимает":["Who hires the most"],\
"Медиана зарплат":["Median salary"],\
"У половины вакансий":["Half of the jobs pay"],\
"{count, plural, one {вакансия в городах из списка} few {вакансии в городах из списка} many {вакансий в городах из списка} other {вакансии в городах из списка}}":[["count","plural",{"one":["job in the listed cities"],"other":["jobs in the listed cities"]}]],\
"{role} в других городах":[["role"]," in other cities"],\
"OpenQareer соберёт свежие вакансии {role} и подготовит резюме под каждую.":["OpenQareer will collect fresh ",["role"]," jobs and prepare a resume for each."],\
"OpenQareer соберёт свежие вакансии и подготовит резюме под каждую.":["OpenQareer will collect fresh jobs and prepare a resume for each."],\
"В этом разделе сейчас нет вакансий":["There are no jobs in this section right now"],\
"Вакансии":["Jobs"],\
"Вакансии {role} в {place}":[["role"]," jobs in ",["place"]],\
"Вопросы на собеседовании {role}":["Interview questions for ",["role"]],\
"Все":["All"],\
"Другие вакансии в {place}":["Other jobs in ",["place"]],\
"Загрузить резюме":["Upload resume"],\
"Зарплаты {role} по городам":[["role"]," salaries by city"],\
"Зарплаты по профессиям":["Salaries by profession"],\
"Здесь пока мало вакансий":["Not many jobs here yet"],\
"из них {count} с вилкой «от — до»":[["count"]," with a “from–to” range"],\
"медиана вилок":["median range"],\
"Новые вакансии каждый день":["New jobs every day"],\
"Подготовьтесь к отклику":["Prepare to apply"],\
"Подписка на вакансии":["Job alerts"],\
"Подпишитесь, и мы пришлём новые. А пока посмотрите свежие вакансии из других разделов.":["Subscribe and we will send new ones. Meanwhile, look at fresh jobs from other sections."],\
"Получать новые вакансии":["Get new jobs"],\
"Резюме {role} по шаблону":[["role"]," resume template"],\
"Резюме по шаблону":["Resume template"],\
"с зарплатой":["with salary"],\
"Свежие вакансии":["Fresh jobs"],\
"Сейчас в этом списке {count}. Он пополняется, когда площадки публикуют новые; ниже — списки рядом, где выбор больше.":["This list has ",["count"]," right now. It grows as job sites publish new ones; below are nearby lists with more to choose from."],\
"Эта роль":["This role"],\
"Загружаем…":["Loading…"],\
"Зарплата":["Salary"],\
"и ещё {count}":["and ",["count"]," more"],\
"Компания":["Company"],\
"Насколько вам подходит эта вакансия?":["How well does this job fit you?"],\
"Не удалось загрузить вакансии":["Could not load jobs"],\
"Не указана":["Not listed"],\
"Повторить":["Try again"],\
"Показать ещё":["Show more"],\
"Проверьте интернет и попробуйте ещё раз.":["Check your connection and try again."],\
"Регион":["Region"],\
"Совпадение":["Match"],\
"Среди свежих вакансий таких не нашлось":["None among the latest jobs"],\
"Узнать совпадение":["See my match"],\
"Формат":["Format"],\
"Формат работы":["Work format"],\
"Город":["City"],\
"Города":["Cities"],\
"Должности":["Roles"],\
"Должность":["Job title"],\
"Зарплата от":["Minimum pay"],\
"Любой":["Any"],\
"Найти":["Search"],\
"Например, {sum}":["For example, ",["sum"]],\
"Например, 100 000":["For example, 100,000"],\
"Например, бухгалтер":["For example, accountant"],\
"Например, Москва":["For example, London"],\
"от":["from"],\
"Показать все":["Show all"],\
"Свернуть":["Close"],\
"Такого города нет в каталоге":["No such city in the catalog"],\
"Фильтры":["Filters"],\
"в день":["a day"],\
"в неделю":["a week"],\
"{title} — {employer}, вакансия в архиве · OpenQareer":[["title"]," — ",["employer"],", archived job · OpenQareer"],\
"OpenQareer не кадровое агентство: вакансия из открытого источника, отклик у работодателя.":["OpenQareer is not a staffing agency: this job comes from a public source, and you apply with the employer."],\
"В архиве":["Archived"],\
"В архиве с":["Archived since"],\
"Вакансии по этому городу или роли закрылись или ещё не появились. Откройте вакансии из каталога ниже или загрузите резюме: подберём похожие.":["Jobs for this city or role have closed or have not appeared yet. Open the jobs below or upload your resume and we will find similar ones."],\
"Вакансии с процентом совпадения":["Jobs with your match score"],\
"Вакансий по этому городу или роли сейчас нет. Откройте актуальные вакансии каталога и откликайтесь на сайте работодателя.":["There are no jobs for this city or role right now. See the current jobs and apply on the employer’s website."],\
"Вакансия в архиве: {title}, {employer}, {place}.":["Archived job: ",["title"],", ",["employer"],", ",["place"],"."],\
"Вакансия снята · OpenQareer":["Job removed · OpenQareer"],\
"весь каталог":["the whole job list"],\
"вопросы интервью":["interview questions"],\
"Все вакансии открыты бесплатно. После регистрации OpenQareer покажет процент совпадения с вашим резюме, проверит резюме на ATS и подготовит отклик, который вы одобрите.":["All jobs are open for free. Once you sign up, OpenQareer shows how well each one matches your resume, checks your resume for ATS and prepares an application for you to approve."],\
"Все открытые вакансии этой роли и города":["All open jobs for this role and city"],\
"Где":["Where"],\
"Загрузить резюме бесплатно":["Upload your resume for free"],\
"зарплаты":["salaries"],\
"Источник":["Source"],\
"Источник не передал полный текст. Условия и требования — на сайте работодателя, кнопка «Открыть у работодателя».":["The source did not provide the full text. Terms and requirements are on the employer’s website: use the “Open on employer site” button."],\
"К содержимому":["Skip to content"],\
"Каталог пока пуст: ни одной вакансии с публичным адресом в пуле сейчас нет. Это состояние данных, а не ошибка страницы.":["The job list is empty right now. Please check back later."],\
"Навигационная цепочка":["Breadcrumbs"],\
"Ниже открытые вакансии в том же городе.":["Open jobs in the same city are below."],\
"Ниже открытые вакансии той же роли в том же городе.":["Open jobs for the same role in the same city are below."],\
"О вакансии":["About this job"],\
"Описание вакансии":["Job description"],\
"Опубликована":["Posted"],\
"Отклик закрыт":["Applications closed"],\
"Откликнуться уже нельзя, рядом открытые вакансии той же роли.":["You can no longer apply; open jobs for the same role are nearby."],\
"Открытые вакансии в этом городе":["Open jobs in this city"],\
"Открыть у работодателя":["Open on employer site"],\
"Площадка сняла вакансию, а карточку без подтверждения источником мы не показываем. Откройте актуальные вакансии из каталога ниже или загрузите резюме: подберём похожие.":["The job site removed this job. Open the current jobs below or upload your resume and we will find similar ones."],\
"Площадок с этой вакансией":["Job sites listing it"],\
"Похожие открытые вакансии":["Similar open jobs"],\
"Похожих открытых вакансий сейчас нет. Откройте {link}.":["There are no similar open jobs right now. See ",["link"],"."],\
"Проверена":["Checked"],\
"Проверить резюме на ATS":["Check your resume for ATS"],\
"Работодатель":["Employer"],\
"Работодатель закрыл вакансию {date}, откликнуться на неё уже нельзя.":["The employer closed this job on ",["date"],"; you can no longer apply."],\
"Раздел каталога пуст · OpenQareer":["Empty section · OpenQareer"],\
"Этой вакансии больше нет":["This job is no longer available"],\
"Эту вакансию сняли с площадки, и в каталоге её больше нет. Откройте актуальные вакансии и откликайтесь на сайте работодателя.":["This job was removed from the job site and is no longer listed. See the current jobs and apply on the employer’s website."],\
"catalog.filters.roles":["Roles"],\
"Другие места":["Other locations"],\
"Другие роли":["Other roles"],\
"Другие роли — {place}":["Other roles — ",["place"]],\
"Места":["Locations"],\
"Роли — {place}":["Roles — ",["place"]],\
"Та же роль в других местах":["Same role elsewhere"],\
"{heading} — страница {page} · OpenQareer":[["heading"]," — page ",["page"]," · OpenQareer"],\
"{role} — вакансии, {place}":[["role"]," jobs in ",["place"]],\
"{role} — удалённые вакансии":["Remote ",["role"]," jobs"],\
"Вакансии — {place}":["Jobs in ",["place"]],\
"Вакансии — страница {page} · OpenQareer":["Jobs — page ",["page"]," · OpenQareer"],\
"Вакансии в OpenQareer":["Jobs on OpenQareer"],\
"Вакансии с релокацией":["Jobs with relocation"],\
"Каталог вакансий OpenQareer: сейчас в нём нет ни одной записи с публичным адресом.":["OpenQareer job catalog: there are no jobs in it right now."],\
"Работа с релокацией. {count}, где работодатель пишет о помощи с переездом.":["Jobs with relocation. ",["count"]," where the employer mentions moving support."],\
"Свежие вакансии и удалённая работа · OpenQareer":["Fresh jobs and remote work · OpenQareer"],\
"Свежие вакансии и удалённая работа. {count} с сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Fresh jobs and remote work. ",["count"]," from employer websites and public job sites, each with its source, date and a link to apply."],\
"Удалённая работа и вакансии":["Remote work and jobs"],\
"Удалённая работа: {count} на удалёнку. Отбор по должности и зарплате, отдельно вакансии без опыта. У каждой источник, дата и ссылка на отклик.":["Remote work: ",["count"]," you can do from anywhere. Filter by job title and salary, each with its source, date and a link to apply."],\
"Email не должен содержать символ «+»":["Email must not contain the \\"+\\" character"],\
"Email слишком длинный":["Email is too long"],\
"Введите email":["Enter your email"],\
"Введите имя":["Enter your name"],\
"Введите корректный email":["Enter a valid email"],\
"Введите пароль":["Enter your password"],\
"Имя может содержать только буквы, пробелы, дефисы, апострофы и точки":["A name can contain only letters, spaces, hyphens, apostrophes and periods"],\
"Имя слишком длинное (максимум {max} символов)":["Name is too long (",["max"]," characters maximum)"],\
"Пароль должен быть не короче {min} символов":["Password must be at least ",["min"]," characters"],\
"Пароль из одного повторяющегося символа слишком простой":["A password made of one repeated character is too simple"],\
"Пароль слишком длинный":["Password is too long"],\
"В своей роли, активно":["Actively, in my field"],\
"Ищу работу":["Looking for a job"],\
"Ищу, кем работать":["Figuring out what to do"],\
"Меняю профессию":["Changing careers"],\
"Не знаю, какая роль мне подходит, или ищу первую работу":["I don’t know which role suits me, or I’m looking for my first job"],\
"Осваиваюсь на новом месте, расту, меняю роль внутри компании":["Settling into a new job, growing or changing roles inside the company"],\
"Присматриваюсь":["Open to offers"],\
"Работаю":["Working"],\
"Работаю, смотрю предложения без спешки":["Working, looking at offers without a rush"],\
"Хочу перейти в другую профессию":["I want to move into another field"],\
"Chancenkarte: балльная система":["Chancenkarte: points system"],\
"Chancenkarte: признанная квалификация":["Chancenkarte: recognised qualification"],\
"EU Blue Card для IT-специалиста без диплома":["EU Blue Card for an IT specialist without a degree"],\
"EU Blue Card: общий порог":["EU Blue Card: general threshold"],\
"EU Blue Card: сниженный порог по предусмотренному основанию":["EU Blue Card: reduced threshold on a qualifying ground"],\
"Skilled Worker: общий маршрут":["Skilled Worker: general route"],\
"Армения":["Armenia"],\
"Безвизовый въезд не равен общему праву на работу":["Visa-free entry is not a general right to work"],\
"Беларусь":["Belarus"],\
"Великобритания":["United Kingdom"],\
"Виза для поиска работы: квалифицированный специалист":["Job seeker visa: skilled professional"],\
"Виза для поиска работы: недавний выпускник рейтингового университета":["Job seeker visa: recent graduate of a top-ranked university"],\
"Выпуск не более двух лет назад из университета из утверждённого списка 500 лучших.":["Graduated no more than two years ago from a university on the approved top 500 list."],\
"Германия":["Germany"],\
"Годовая виртуальная резиденция для удалённой работы":["One-year virtual residency for remote work"],\
"Грузия":["Georgia"],\
"Для балльного маршрута нужен немецкий A1 или английский B2.":["The points route requires German at A1 or English at B2."],\
"Для местной работы иностранцу требуется оформленный единый ВНЖ и разрешение на работу.":["To work locally, a foreign national needs a single residence and work permit."],\
"Единый ВНЖ и разрешение на работу":["Single residence and work permit"],\
"Зарплата должна также достигать going rate по коду профессии.":["The salary must also meet the going rate for the occupation code."],\
"Испания":["Spain"],\
"Казахстан":["Kazakhstan"],\
"Канада":["Canada"],\
"Кипр":["Cyprus"],\
"Код профессии должен подходить для Skilled Worker.":["The occupation code must be eligible for Skilled Worker."],\
"Кыргызстан":["Kyrgyzstan"],\
"Маршрут действует для IT-профессии, требующей навыков уровня высшего образования.":["The route applies to IT occupations that require degree-level skills."],\
"Минимум средств на проживание за месяц в {year} году.":["Minimum living funds per month in ",["year"],"."],\
"Минимум шесть баллов по официальной системе.":["At least six points under the official system."],\
"Нужна полностью признанная профессиональная или академическая квалификация.":["A fully recognised professional or academic qualification is required."],\
"Нужна сопоставимая квалификация; работа должна соответствовать квалификации.":["A comparable qualification is required; the job must match it."],\
"Нужно выполнить установленное требование к финансовой гарантии.":["You must meet the set financial guarantee requirement."],\
"Нужно завершённое профессиональное или академическое обучение.":["Completed professional or academic training is required."],\
"Нужно не менее трёх лет релевантного IT-опыта за последние семь лет.":["At least three years of relevant IT experience in the past seven years is required."],\
"Нужно подтвердить доход не ниже $3 500 в месяц.":["You must show an income of at least $3,500 a month."],\
"Нужно предложение квалифицированной работы не менее чем на шесть месяцев.":["You need a skilled job offer of at least six months."],\
"Нужно предложение работы в IT не менее чем на шесть месяцев.":["You need an IT job offer of at least six months."],\
"Нужно предложение работы от одобренного работодателя.":["You need a job offer from an approved employer."],\
"Нужно соответствовать профессиональному уровню 1–3 по классификации MOHRE.":["You must be in professional skill level 1–3 under the MOHRE classification."],\
"ОАЭ":["UAE"],\
"Общий порог валовой годовой зарплаты на {year} год.":["General gross annual salary threshold for ",["year"],"."],\
"Обычно нужна зарплата не ниже £41 700 и ставки для конкретной профессии — применяется большая из них.":["A salary of at least £41,700 and the going rate for the occupation is usually required — whichever is higher."],\
"Португалия":["Portugal"],\
"После подписания договора работодатель оформляет разрешение на работу, затем рабочую визу.":["Once the contract is signed, the employer arranges the work permit, then the work visa."],\
"Работа для граждан государств ЕАЭС":["Work for citizens of EAEU states"],\
"Работа должна выполняться для компании за пределами ОАЭ.":["The work must be done for a company outside the UAE."],\
"Работодатель должен иметь разрешение Home Office на спонсорство.":["The employer must hold a Home Office sponsor licence."],\
"Работодатель подаёт заявление на разрешение на работу после оформленного предложения.":["The employer applies for a work permit after making a formal offer."],\
"Рабочее разрешение по предложению работодателя":["Work permit based on a job offer"],\
"Россия":["Russia"],\
"Свободное передвижение граждан ЕС":["Free movement of EU citizens"],\
"Сербия":["Serbia"],\
"Сербия не входит в ЕАЭС. Для местной работы нужно подтвердить единый ВНЖ/разрешение или конкретное краткосрочное исключение по виду работы и сроку пребывания.":["Serbia is not in the EAEU. To work locally you need to confirm a single residence/work permit, or a specific short-term exemption for the type of work and length of stay."],\
"Сингапур":["Singapore"],\
"Сниженный валовой годовой порог Blue Card на {year} год.":["Reduced gross annual Blue Card threshold for ",["year"],"."],\
"Сниженный порог применяется только к предусмотренным категориям.":["The reduced threshold applies only to the specified categories."],\
"США":["United States"],\
"Требуется медицинская страховка.":["Health insurance is required."],\
"Требуется степень бакалавра или эквивалент.":["A bachelor’s degree or equivalent is required."],\
"Турция":["Turkey"],\
"Узбекистан":["Uzbekistan"],\
"Черногория":["Montenegro"],\
"Global Talent: лидер в науке, искусстве или цифровых технологиях":["Global Talent: leader in science, the arts or digital technology"],\
"Graduate visa: после учёбы в Великобритании":["Graduate visa: after studying in the UK"],\
"High Potential Individual: выпускник университета из списка":["High Potential Individual: graduate of a listed university"],\
"Английский не ниже B2.":["English at B2 or higher."],\
"Безвизовое пребывание и удалённая работа на зарубежную компанию":["Visa-free stay and remote work for a foreign company"],\
"Безвизовый въезд не даёт права работать в Грузии":["Visa-free entry gives no right to work in Georgia"],\
"Безвизовый въезд не даёт права работать в ОАЭ":["Visa-free entry gives no right to work in the UAE"],\
"Безвизовый въезд позволяет жить в Грузии, но с 1 марта 2026 года для работы на грузинского работодателя или своего дела там нужно право на работу.":["You can live in Georgia on visa-free entry, but from 1 March 2026 you need the right to work to take a job with a Georgian employer or run your own business there."],\
"Вместо диплома подходит опыт на похожей должности не меньше 2 лет.":["At least 2 years’ experience in a similar role can replace a degree."],\
"Высококвалифицированный специалист в аккредитованной ИТ-компании":["Highly qualified specialist at an accredited IT company"],\
"Высококвалифицированный специалист: общий порог":["Highly qualified specialist: general threshold"],\
"Граждане России въезжают без визы и могут находиться в Грузии 1 год.":["Russian citizens enter Georgia without a visa and can stay for 1 year."],\
"Граждане России въезжают в ОАЭ без визы, но работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Russian citizens enter the UAE without a visa, but working on a visit or tourist visa is prohibited: you need a work permit and a work visa."],\
"Диплом университета из официального списка, полученный не более 5 лет назад; британские вузы не подходят.":["A degree from a university on the official list, awarded no more than 5 years ago; UK universities don\'t count."],\
"Диплом уровня британского бакалавра, магистра или доктора.":["A degree equivalent to a UK bachelor’s, master’s or doctorate."],\
"Для удалённых сотрудников зарубежных компаний отдельного разрешения нет. Фрилансеру свободной профессии выдают ВНЖ до 3 лет; если для профессии нужен допуск, он должен быть получен; после 45 лет нужна достаточная пенсионная обеспеченность.":["There is no separate permit for remote employees of foreign companies. Freelancers in a liberal profession can get a residence permit for up to 3 years; any licence the profession requires must already be held; over the age of 45, adequate pension provision is needed."],\
"Закон о трудовой миграции не применяется к услугам для нерезидента, связанным с его деятельностью за пределами Грузии; работа на грузинские компании требует права на работу.":["The labour migration law doesn\'t apply to services for a non-resident connected with its activities outside Georgia; working for Georgian companies requires the right to work."],\
"Зарплата не ниже €2 500 в месяц до налогов.":["Salary of at least €2,500 a month before tax."],\
"Зарплата не ниже 750 000 ₽ за квартал.":["Salary of at least ₽750,000 per quarter."],\
"Зарплата не ниже 83 500 ₽ в месяц.":["Salary of at least ₽83,500 a month."],\
"Компания должна быть внесена в реестр компаний иностранного капитала.":["The company must be on the register of companies of foreign interests."],\
"Компания должна иметь государственную аккредитацию в области информационных технологий.":["The company must hold state accreditation in information technology."],\
"Компания иностранного капитала: опыт от 2 лет":["Company of foreign interests: 2+ years’ experience"],\
"Компания иностранного капитала: профильное образование":["Company of foreign interests: relevant degree"],\
"Минимум €3 500 чистого дохода в месяц; +20% для партнёра и +15% на каждого ребёнка.":["At least €3,500 net income a month; +20% for a partner and +15% for each child."],\
"Не меньше £1 270 на счёте 28 дней подряд перед подачей.":["At least £1,270 in the bank for 28 consecutive days before applying."],\
"Нужен оффер от ИТ-компании.":["You need a job offer from an IT company."],\
"Нужен работодатель в России, который приглашает специалиста.":["You need an employer in Russia who invites you as a specialist."],\
"Нужен трудовой договор с компанией иностранного капитала не менее чем на 2 года.":["You need an employment contract of at least 2 years with a company of foreign interests."],\
"Нужна медицинская страховка с амбулаторным и стационарным лечением.":["You need health insurance covering outpatient and inpatient care."],\
"Нужна рекомендация уполномоченной организации или признанная премия.":["You need an endorsement from an approved body or a recognised prize."],\
"Нужно высшее образование, подходящее к должности.":["You need a higher education degree relevant to the role."],\
"Нужно разрешение на работу или патент; граждан ЕАЭС это не касается.":["A work permit or patent is required; this doesn\'t apply to EAEU citizens."],\
"Общая зона передвижения для граждан Ирландии":["Common Travel Area for Irish citizens"],\
"Подать можно, находясь в Великобритании по студенческой визе и окончив британскую программу; виза на 2 года при подаче до 31.12.2026, на 18 месяцев — с 01.01.2027.":["You can apply if you\'re in the UK on a Student visa and have completed a UK course; the visa lasts 2 years if you apply by 31 December 2026, or 18 months from 1 January 2027."],\
"Право на работу через грузинского работодателя":["Right to work through a Georgian employer"],\
"Работа на компанию, зарегистрированную за рубежом, или на зарубежных клиентов.":["Work for a company registered abroad, or for foreign clients."],\
"Работать можно у работодателя, получившего разрешение на привлечение иностранных работников.":["You can work for an employer with a permit to hire foreign workers."],\
"Работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Working on a visit or tourist visa is prohibited: you need a work permit and a work visa."],\
"Разрешение для свободной профессии (фриланс)":["Permit for a liberal profession (freelance)"],\
"Разрешение на работу или патент":["Work permit or patent"],\
"С 1 марта 2026 года иностранцу для работы в Грузии нужно право на работу. Его оформляет местный работодатель, затем выдаётся рабочая виза D1 или рабочий ВНЖ.":["From 1 March 2026, foreign nationals need the right to work in Georgia. A local employer arranges it, then a D1 work visa or work residence permit is issued."],\
"IT-виза для специалистов в сфере ИТ":["IT visa for IT specialists"],\
"IT-виза до трёх лет выдаётся специалистам в сфере ИТ, инвесторам и учредителям резидентов IT-парка.":["An IT visa of up to three years is issued to IT specialists, and to investors and founders of IT Park residents."],\
"Без визы можно находиться не более 180 дней в году. Отдельной визы или ВНЖ для удалённой работы нет: для более долгого пребывания нужен ВНЖ по другому основанию.":["You can stay visa-free for no more than 180 days a year. There is no separate visa or residence permit for remote work: a longer stay needs a residence permit on other grounds."],\
"Безвизовый въезд не даёт права работать":["Visa-free entry gives no right to work"],\
"Безвизовый въезд не даёт права работать: работать в Турции можно только по разрешению на работу.":["Visa-free entry gives no right to work: you can only work in Turkey with a work permit."],\
"Безвизовый въезд не даёт права работать: работать в Черногории можно только на должности, на которую выдано разрешение.":["Visa-free entry gives no right to work: you can only work in Montenegro in the position the permit was issued for."],\
"Виза Neo Nomad для удалённой работы":["Neo Nomad visa for remote work"],\
"Виза для удалённой работы; работать по найму в Казахстане по ней нельзя.":["A visa for remote work; it doesn\'t allow you to be employed in Kazakhstan."],\
"Виза и временное проживание выдаются на срок разрешения, полученного работодателем.":["The visa and temporary residence last as long as the permit obtained by the employer."],\
"Виза цифрового кочевника":["Digital nomad visa"],\
"ВНЖ на 9 месяцев для поиска работы после учёбы или исследований в Черногории":["9-month residence permit to look for work after study or research in Montenegro"],\
"ВНЖ по работе через армянского работодателя":["Work-based residence permit through an Armenian employer"],\
"ВНЖ цифрового кочевника на срок до двух лет":["Digital nomad residence permit for up to two years"],\
"Граждане России въезжают в Армению без визы.":["Russian citizens enter Armenia without a visa."],\
"Запрос на ВНЖ по работе подаёт работодатель через систему workpermit.am.":["The employer applies for the work-based residence permit through the workpermit.am system."],\
"Заявление оценивается по государственной политике в отношении иностранной рабочей силы.":["The application is assessed against state policy on foreign labour."],\
"Иностранец может работать по найму только при подтверждении права на трудовую деятельность, полученном работодателем.":["A foreign national can only be employed once the employer has obtained confirmation of their right to work."],\
"Медицинская страховка на весь срок с покрытием не меньше 30 000 €.":["Health insurance for the whole period with cover of at least €30,000."],\
"Найм иностранца на вакансию подтверждает Министерство труда и социальных дел.":["The Ministry of Labour and Social Affairs approves hiring a foreign national for the vacancy."],\
"Нужен диплом о высшем образовании.":["A higher education degree is required."],\
"Нужен договор или документ о работе в электронном виде на зарубежную компанию или свою компанию, зарегистрированную в другой стране.":["You need a contract or an electronic proof of work with a foreign company, or with your own company registered in another country."],\
"Нужен договор с компанией или письмо о проекте, если вы работаете на себя.":["You need a contract with a company, or a project letter if you\'re self-employed."],\
"Нужна медицинская страховка.":["Health insurance is required."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет; граждане России въезжают без визы без ограничения срока.":["You need a recommendation from the IT Park directorate. There is no separate remote-work visa; Russian citizens enter without a visa with no time limit."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет.":["You need a recommendation from the IT Park directorate. There is no separate remote-work visa."],\
"Нужно письменное предложение работодателя на конкретную должность.":["You need a written offer from an employer for a specific position."],\
"Нужны документы об образовании и квалификации.":["Proof of education and qualifications is required."],\
"Нужны образование, квалификация и опыт для предстоящей работы, справка о несудимости и медстраховка.":["You need education, qualifications and experience for the job, a police clearance certificate and health insurance."],\
"Общего ВНЖ для поиска работы нет. После окончания учёбы или исследований в Черногории можно получить ВНЖ на 9 месяцев для поиска работы.":["There is no general job seeker permit. After finishing study or research in Montenegro, you can get a 9-month residence permit to look for work."],\
"Подтверждение для иностранного работника получает работодатель в Агентстве миграции.":["The employer obtains confirmation for a foreign worker from the Migration Agency."],\
"Подтверждение права на трудовую деятельность через работодателя":["Confirmation of the right to work through an employer"],\
"Постоянный доход из зарубежных источников не меньше $3 000 в месяц.":["Regular income from foreign sources of at least $3,000 a month."],\
"Работать без разрешения нельзя; заявление подают в министерство или через консульство.":["You can\'t work without a permit; you apply to the ministry or through a consulate."],\
"Работать можно только по трудовому договору и специальному разрешению, которое получает наниматель.":["You can only work under an employment contract and with a special permit obtained by the employer."],\
"Разрешение выдают с учётом заключения областного комитета по труду, если вакансию не могут занять граждане и постоянно проживающие.":["The permit is issued with regard to the regional labour committee’s opinion, if citizens and permanent residents can\'t fill the vacancy."],\
"Разрешение на временное проживание и работу":["Temporary residence and work permit"],\
"Разрешение на работу по предложению работодателя":["Work permit based on a job offer"],\
"Разрешение работодателю на привлечение иностранного работника":["Employer’s permit to hire a foreign worker"],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка, Россия в нём есть.":["First you need a certificate from the Ministry of Culture and Tourism at digitalnomads.goturkiye.com; the visa is open to listed nationalities, and Russia is on the list."],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка.":["First you need a certificate from the Ministry of Culture and Tourism at digitalnomads.goturkiye.com; the visa is open to listed nationalities."],\
"Специальное разрешение нанимателю":["Special permit for the employer"],\
"Справка выдаётся по профессиям из перечня востребованных в приоритетных отраслях; с ней можно искать работу самому.":["The certificate is issued for in-demand occupations in priority sectors; with it you can look for work yourself."],\
"Справка для самостоятельного трудоустройства":["Certificate for independent employment"],\
"Также проверяются средства на проживание и жильё; размер средств закон не называет. ВНЖ выдаётся до двух лет и продлевается ещё на два.":["Living funds and housing are also checked; the law doesn\'t specify an amount. The residence permit is issued for up to two years and can be extended for another two."],\
"Также проверяются средства на проживание и жильё.":["Living funds and housing are also checked."],\
"Безвизовый въезд и региональные права на работу":["Visa-free entry and regional work rights"],\
"Гражданство или право на работу в стране":["Citizenship or right to work in the country"],\
"Домашний рынок":["Home market"],\
"Международная удалёнка":["International remote work"],\
"Переезд под оффер компании":["Moving with a job offer"],\
"Право на работу проверяется по гражданству и стране назначения.":["The right to work is checked by citizenship and destination country."],\
"Самостоятельный поиск работы":["Searching for work yourself"],\
"GDRFA Dubai: виртуальная рабочая резиденция — работа на компанию вне ОАЭ, доход от $3 500 в месяц":["GDRFA Dubai: virtual work residency — working for a company outside the UAE, income from $3,500 a month"],\
"GOV.UK: Common Travel Area — граждане Ирландии живут и работают без разрешения (ред. 01.01.2026)":["GOV.UK: Common Travel Area — Irish citizens live and work without permission (version of 1 January 2026)"],\
"GOV.UK: Global Talent — лидеры науки, искусства и цифровых технологий":["GOV.UK: Global Talent — leaders in science, the arts and digital technology"],\
"GOV.UK: Graduate visa — после британской программы по студенческой визе":["GOV.UK: Graduate visa — after a UK course on a Student visa"],\
"GOV.UK: High Potential Individual — £1 270 на счёте 28 дней подряд":["GOV.UK: High Potential Individual — £1,270 in the bank for 28 consecutive days"],\
"GOV.UK: High Potential Individual — английский не ниже B2":["GOV.UK: High Potential Individual — English at B2 or higher"],\
"GOV.UK: High Potential Individual — диплом университета из списка за последние 5 лет":["GOV.UK: High Potential Individual — degree from a listed university in the last 5 years"],\
"GOV.UK: гостевая виза — разрешённые деловые действия, для другой работы нужна рабочая виза":["GOV.UK: visitor visa — permitted business activities; other work needs a work visa"],\
"GOV.UK: требования Skilled Worker, минимальная зарплата и ставка профессии":["GOV.UK: Skilled Worker requirements, minimum salary and going rate"],\
"Migration Department of Cyprus: Digital Nomad Visa — кто может подать":["Migration Department of Cyprus: Digital Nomad Visa — who can apply"],\
"Migration Department of Cyprus: документы Digital Nomad — доход, надбавки за семью, страховка (v.19.03.2025)":["Migration Department of Cyprus: Digital Nomad documents — income, family supplements, insurance (v. 19 March 2025)"],\
"Migration Department of Cyprus: компании иностранного капитала — от €2 500 в месяц, контракт от 2 лет":["Migration Department of Cyprus: companies of foreign interests — from €2,500 a month, contract of 2 years or more"],\
"Migration Department of Cyprus: основания для работы иностранцев":["Migration Department of Cyprus: grounds for employing foreign nationals"],\
"Визовые правила Беларуси (постановление Совмина № 464 от 14.09.2026), п. 12: категории въездных виз":["Belarus visa rules (Council of Ministers Resolution No. 464 of 14 September 2026), para. 12: entry visa categories"],\
"Генконсульство Турции в Нью-Йорке: виза цифрового кочевника, диплом вуза (2026)":["Turkish Consulate General in New York: digital nomad visa, university degree (2026)"],\
"Генконсульство Турции в Хьюстоне: виза цифрового кочевника, список гражданств и документы (2026)":["Turkish Consulate General in Houston: digital nomad visa, eligible citizenships and documents (2026)"],\
"Договор о Евразийском экономическом союзе, статья 97":["Treaty on the Eurasian Economic Union, Article 97"],\
"Европейский союз: право граждан ЕС работать в другой стране ЕС":["European Union: right of EU citizens to work in another EU country"],\
"Единая контактная точка Черногории: разрешение на временное проживание и работу":["Montenegro single point of contact: temporary residence and work permit"],\
"Закон Беларуси «О внешней трудовой миграции» в редакции Закона № 233-З, ст. 25 и 28: специальное разрешение нанимателю":["Belarus Law on External Labour Migration as amended by Law No. 233-Z, Art. 25 and 28: special permit for the employer"],\
"Закон Германии о пребывании (AufenthG), § 21: разрешение для свободных профессий":["German Residence Act (AufenthG), § 21: residence permit for freelance professions"],\
"Закон Грузии «О правовом статусе иностранцев и лиц без гражданства» (ред. от 25.06.2026): виды виз и ВНЖ":["Georgian Law on the Legal Status of Aliens and Stateless Persons (as amended 25 June 2026): visa and residence permit types"],\
"Закон Грузии «О трудовой миграции» (ред. от 25.06.2026): право на работу с 1 марта 2026 года":["Georgian Law on Labour Migration (as amended 25 June 2026): right to work from 1 March 2026"],\
"Закон РК «О миграции населения», ст. 1, 35–37: разрешение работодателю и справка для самостоятельного трудоустройства":["Kazakhstan Law on Population Migration, Art. 1, 35–37: employer permit and certificate for independent employment"],\
"Закон Турции № 6458 об иностранцах, ст. 30–31: виды вида на жительство":["Turkish Law No. 6458 on Foreigners, Art. 30–31: types of residence permit"],\
"Закон Турции № 6735 о международной рабочей силе, ст. 6–7: работа только по разрешению":["Turkish Law No. 6735 on International Labour Force, Art. 6–7: work only with a permit"],\
"Закон Узбекистана «О занятости населения», ст. 107 и 111: подтверждение права на трудовую деятельность":["Uzbekistan Law on Employment of the Population, Art. 107 and 111: confirmation of the right to work"],\
"Закон Черногории об иностранцах (Sl. list CG 12/2018), ст. 38: цели временного проживания и ВНЖ на 9 месяцев для поиска работы после учёбы или исследований":["Montenegro Law on Foreigners (Sl. list CG 12/2018), Art. 38: purposes of temporary residence and 9-month permit to look for work after study or research"],\
"Изменения Закона Черногории об иностранцах (Sl. list CG 3/2026), ст. 18 и 60a: виза D и ВНЖ цифрового кочевника":["Amendments to Montenegro’s Law on Foreigners (Sl. list CG 3/2026), Art. 18 and 60a: D visa and digital nomad residence permit"],\
"МВД Германии: пороги зарплаты EU Blue Card на {year} год":["German Interior Ministry: EU Blue Card salary thresholds for ",["year"]],\
"МИД Армении: граждане России въезжают без визы по всем видам паспортов":["Armenian Ministry of Foreign Affairs: Russian citizens enter without a visa on any type of passport"],\
"МИД Армении: при безвизовом режиме — не более 180 дней в году":["Armenian Foreign Ministry: under visa-free entry — no more than 180 days a year"],\
"МИД Грузии: граждане России въезжают без визы и пребывают 1 год (постановление № 255)":["Georgian Ministry of Foreign Affairs: Russian citizens enter without a visa and stay 1 year (decree No. 255)"],\
"МИД Казахстана: виза Neo Nomad (B12-1) для удалённой работы, доход от $3 000 в месяц":["Kazakhstan Foreign Ministry: Neo Nomad visa (B12-1) for remote work, income from $3,000 a month"],\
"МИД ОАЭ: перечень стран с безвизовым въездом":["UAE Ministry of Foreign Affairs: list of visa-free countries"],\
"Официальный портал ОАЭ: виза для поиска работы и критерии образования/квалификации":["UAE official portal: job seeker visa and education/qualification criteria"],\
"Официальный портал ОАЭ: оффер, договор, разрешение на работу и рабочая виза":["UAE official portal: job offer, contract, work permit and work visa"],\
"Официальный портал ОАЭ: работа по гостевой или туристической визе запрещена":["UAE official portal: working on a visitor or tourist visa is prohibited"],\
"Посольство Германии: средства на проживание для Chancenkarte":["German Embassy: living funds for the Chancenkarte"],\
"Постановление Кабмина Узбекистана № 408, приложения 4 и 5: категории виз, IT-виза и безвизовый режим":["Uzbekistan Cabinet of Ministers Resolution No. 408, Annexes 4 and 5: visa categories, IT visa and visa-free entry"],\
"Правительство Германии: Chancenkarte, условия и баллы":["German Federal Government: Chancenkarte, requirements and points"],\
"Правительство Германии: требования EU Blue Card":["German Federal Government: EU Blue Card requirements"],\
"Правительство Сербии: виза D выдаётся под найденную работу":["Government of Serbia: D visa is issued for a job already found"],\
"Правительство Сербии: единый ВНЖ и разрешение на работу для иностранцев":["Government of Serbia: single residence and work permit for foreign nationals"],\
"Правительство Сербии: цифровые кочевники — налоговые льготы без отдельного ВНЖ":["Government of Serbia: digital nomads — tax relief with no separate residence permit"],\
"Служба миграции и гражданства Армении, workpermit.am: ВНЖ по работе оформляет работодатель, граждане ЕАЭС освобождены":["Armenian Migration and Citizenship Service, workpermit.am: the employer arranges the work-based residence permit; EAEU citizens are exempt"],\
"Служба миграции и гражданства Армении: основания временного вида на жительство":["Armenian Migration and Citizenship Service: grounds for temporary residence"],\
"Федеральный закон № 114-ФЗ (ред. от 26.06.2026), статья 25.6: виды обыкновенных виз":["Federal Law No. 114-FZ (as amended 26 June 2026), Article 25.6: types of ordinary visa"],\
"Федеральный закон № 115-ФЗ (ред. от 26.07.2026), статьи 13 и 13.2: разрешение на работу, патент, ВКС":["Federal Law No. 115-FZ (as amended 26 July 2026), Articles 13 and 13.2: work permit, patent, highly qualified specialists"],\
"Безвизовый въезд для вашего гражданства не проверен: уточните на официальном сайте страны.":["Visa-free entry for your citizenship has not been checked: see the country’s official website."],\
"Вы гражданин страны: разрешение на работу не нужно.":["You\'re a citizen of this country: no work permit needed."],\
"Для вашего гражданства проверенного пути на работу нет: правила по остальным путям мы ещё не сверили с официальными источниками.":["There\'s no verified route to work for your citizenship: we haven\'t yet checked the rules for the other routes against official sources."],\
"Официальные правила не дают иностранцу пути на работу в этой стране по вашим ответам.":["Based on your answers, the official rules give foreign nationals no route to work in this country."],\
"По вашим ответам есть препятствие.":["Your answers show an obstacle."],\
"Порог: {amount} в год.":["Threshold: ",["amount"]," a year."],\
"Порог: {amount} в месяц.":["Threshold: ",["amount"]," a month."],\
"Порог: {amount} на счёте.":["Threshold: ",["amount"]," in the bank."],\
"приложение OpenQareer":["OpenQareer app"],\
"Приложение OpenQareer":["OpenQareer app"],\
"Яндекс Браузер":["Yandex Browser"],\
"важно":["important"],\
"высокий риск":["high risk"],\
"Личные данные открыты":["Personal data is public"],\
"низкий риск":["low risk"],\
"Нужно проверить сейчас":["Check now"],\
"полезно":["useful"],\
"Полезные доказательства":["Useful evidence"],\
"Расхождения с резюме":["Doesn’t match your resume"],\
"Устаревшие профили":["Outdated profiles"],\
"{count, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["count","plural",{"one":["#"," company"],"other":["#"," companies"]}]],\
"{source} Города: {cities}.":[["source"]," Cities: ",["cities"],"."],\
"Бразилия":["Brazil"],\
"Вакансии, открытые сейчас в крупных городах: сколько их и сколько из них удалённых.":["Jobs open right now in major cities: how many there are and how many of them are remote."],\
"Вакансии, открытые сейчас в крупных городах: сколько их, где они и на какие роли.":["Jobs open right now in major cities: how many there are, where they are and which roles they are for."],\
"Зарплаты в вакансиях":["Salaries in job postings"],\
"Источник: открытый каталог OpenQareer. Выборка: {sample} с вилкой «от — до», {date}.":["Source: the OpenQareer open job catalog. Sample: ",["sample"]," with a salary range, ",["date"],"."],\
"Источник: открытый каталог OpenQareer. Выборка: {sample}, {date}.":["Source: the OpenQareer open job catalog. Sample: ",["sample"],", ",["date"],"."],\
"Медиана вилок {per} до налогов. Половина вилок лежит между {low} и {high}.":["Median of salary ranges, before tax, ",["per"],". Half of the ranges fall between ",["low"]," and ",["high"],"."],\
"Обновлено {date}":["Updated ",["date"]],\
"открыто в крупных городах на {date}":["open in major cities as of ",["date"]],\
"Отчёты о рынке":["Market reports"],\
"Посчитать зарплату на руки":["Calculate take-home pay"],\
"Рынок труда в Бразилии в {year} году":["Job market in Brazil in ",["year"]],\
"Рынок труда в Германии в {year} году":["Job market in Germany in ",["year"]],\
"Рынок труда в Испании в {year} году":["Job market in Spain in ",["year"]],\
"Рынок труда в США и Великобритании в {year} году":["US and UK job market in ",["year"]],\
"Рынок труда во Франции в {year} году":["Job market in France in ",["year"]],\
"Составить резюме под вакансию":["Tailor your resume to a job"],\
"Франция":["France"],\
"Цифры обновляются, загляните через пару минут.":["The figures are updating. Check back in a couple of minutes."],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"{lower} – {upper} в год":[["lower"]," – ",["upper"]," a year"],\
"{role}: зарплата в США в {year} году":[["role"],": salary in the US in ",["year"]],\
"Берём вакансии с вилкой за год в долларах. Отдельно считаем медиану нижней и верхней границы. Уровень, где вакансий с вилкой меньше {minimum}, не показываем. Пересчёт каждый день.":["We take job postings with an annual pay range in US dollars. We calculate the median of the lower and upper bounds separately. Levels with fewer than ",["minimum"]," jobs with a pay range aren’t shown. Recalculated daily."],\
"Вакансий с вилкой «от — до» пока меньше {minimum}, поэтому медиану не публикуем.":["So far fewer than ",["minimum"]," jobs list a from–to pay range, so we don’t publish a median."],\
"Вилки из открытых вакансий: у каждой цифры есть выборка, валюта и дата.":["Pay ranges from open jobs: every figure comes with its sample size, currency, and date."],\
"Вопросы на собеседовании по профессии":["Interview questions for this role"],\
"Все зарплаты по профессиям и странам":["All salaries by role and country"],\
"Все уровни":["All levels"],\
"Выборка: {sample} с вилкой за 90 дней":["Sample: ",["sample"]," with a pay range in the last 90 days"],\
"Где больше всего вакансий в Великобритании?":["Where are the most jobs in the UK?"],\
"Где больше всего вакансий в Германии?":["Where are the most jobs in Germany?"],\
"Где больше всего вакансий в Испании?":["Where are the most jobs in Spain?"],\
"Где больше всего вакансий в США?":["Where are the most jobs in the US?"],\
"Где больше всего вакансий во Франции?":["Where are the most jobs in France?"],\
"Где искать: города с вакансиями":["Where to look: cities with jobs"],\
"Дата: {date}":["Date: ",["date"]],\
"до налогов. Половина вакансий платит":["before taxes. Half of the jobs pay"],\
"Зарплаты":["Salaries"],\
"Зарплаты · обновлено {date}":["Salaries · updated ",["date"]],\
"Зарплаты в Великобритании в вакансиях":["Salaries in UK job postings"],\
"Зарплаты в Германии в вакансиях":["Salaries in Germany job postings"],\
"Зарплаты в Испании в вакансиях":["Salaries in Spain job postings"],\
"Зарплаты в США в вакансиях":["Salaries in US job postings"],\
"Зарплаты во Франции в вакансиях":["Salaries in France job postings"],\
"Зарплаты по профессиям и странам":["Salaries by role and country"],\
"Зарплаты по странам · по вакансиям":["Salaries by country · from job postings"],\
"Источник: {source}. Выборка: {sample} с вилкой «от — до». Данные на {date}.":["Source: ",["source"],". Sample: ",["sample"]," with a from–to pay range. Data as of ",["date"],"."],\
"Источник: вакансии открытого каталога OpenQareer, в которых названы США":["Source: jobs in the open OpenQareer catalog that name the US"],\
"Как считаются эти цифры?":["How are these figures calculated?"],\
"Какую зарплату предлагают вакансии в Великобритании?":["What pay do UK job postings offer?"],\
"Какую зарплату предлагают вакансии в Германии?":["What pay do German job postings offer?"],\
"Какую зарплату предлагают вакансии в Испании?":["What pay do Spanish job postings offer?"],\
"Какую зарплату предлагают вакансии в США?":["What pay do US job postings offer?"],\
"Какую зарплату предлагают вакансии во Франции?":["What pay do French job postings offer?"],\
"Коротко:":["In short:"],\
"Медиана вилок":["Median of posted pay ranges"],\
"Медиана вилок в вакансиях — {median} {per} до налогов, половина вакансий платит {range}. Выборка: {sample} с вилкой «от — до», {source}, {date}.":["The median of posted pay ranges is ",["median"]," ",["per"]," before taxes; half of the jobs pay ",["range"],". Sample: ",["sample"]," with a from–to pay range, ",["source"],", ",["date"],"."],\
"Налоги в вакансиях не указаны.":["Job postings don’t say whether this is before or after taxes."],\
"Открытый каталог OpenQareer, {date}.":["Open OpenQareer catalog, ",["date"],"."],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}":["open OpenQareer job catalog, major cities: ",["cities"]],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}; доски: {boards}":["open OpenQareer job catalog, major cities: ",["cities"],"; job boards: ",["boards"]],\
"Сколько зарабатывают в Великобритании по вакансиям в {year} году":["What people earn in the UK, based on job postings in ",["year"]],\
"Сколько зарабатывают в Германии по вакансиям в {year} году":["What people earn in Germany, based on job postings in ",["year"]],\
"Сколько зарабатывают в Испании по вакансиям в {year} году":["What people earn in Spain, based on job postings in ",["year"]],\
"Сколько зарабатывают в США по вакансиям в {year} году":["What people earn in the US, based on job postings in ",["year"]],\
"Сколько зарабатывают во Франции по вакансиям в {year} году":["What people earn in France, based on job postings in ",["year"]],\
"Сколько платят по профессии {role} в США?":["How much do US job postings pay for ",["role"],"?"],\
"Суммы в долларах США за год":["Annual amounts in US dollars"],\
"Типичная вилка в вакансиях США по профессии {role}: от {lower} до {upper} в год. {taxes} Выборка: {sample} с вилкой, {date}.":["Typical pay range in US job postings for ",["role"],": ",["lower"]," to ",["upper"]," a year. ",["taxes"]," Sample: ",["sample"]," with a pay range, ",["date"],"."],\
"Уровень не указан":["Level not listed"],\
"Частые вопросы о зарплате в Великобритании":["Common questions about salaries in the UK"],\
"Частые вопросы о зарплате в Германии":["Common questions about salaries in Germany"],\
"Частые вопросы о зарплате в Испании":["Common questions about salaries in Spain"],\
"Частые вопросы о зарплате в США":["Common questions about salaries in the US"],\
"Частые вопросы о зарплате во Франции":["Common questions about salaries in France"],\
"Это суммы до налогов.":["These are pre-tax amounts."],\
"Это суммы на руки.":["These are take-home amounts."],\
"В задачах роли — «{quote}». Какой результат здесь ждут в первые месяцы?":["The role includes “",["quote"],"”. What result do you expect here in the first months?"],\
"В задачах роли — «{quote}». Расскажите о похожей задаче: что сделали вы и чем она закончилась?":["The role includes “",["quote"],"”. Tell me about a similar task. What did you do, and how did it end?"],\
"В описании вакансии — «{quote}». Какой ваш опыт ближе всего к этому?":["The job description says “",["quote"],"”. Which part of your experience is closest to this?"],\
"В описании вакансии — «{quote}». Что в этом сейчас главное для команды?":["The job description says “",["quote"],"”. What matters most to the team here right now?"],\
"В требованиях — «{quote}». В каких задачах это понадобится в первую очередь?":["The requirements mention “",["quote"],"”. Which tasks will need it first?"],\
"В требованиях — «{quote}». На каком примере вы покажете этот опыт?":["The requirements mention “",["quote"],"”. What example shows this experience?"],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} в каталоге":[["count","plural",{"one":["job"],"other":["jobs"]}]," in the catalog"],\
"{count, plural, one {источник} few {источника} many {источников} other {источника}}":[["count","plural",{"one":["source"],"other":["sources"]}]],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}}":[["count","plural",{"one":["company"],"other":["companies"]}]],\
"{count, plural, one {новая вакансия за сутки} few {новые вакансии за сутки} many {новых вакансий за сутки} other {новой вакансии за сутки}}":[["count","plural",{"one":["new job in the last 24 hours"],"other":["new jobs in the last 24 hours"]}]],\
"активных вакансий":["active jobs"],\
"за сутки":["in the past 24 hours"],\
"млн":["M"],\
"Новые вакансии":["New jobs"],\
"с сайтов работодателей":["from employer websites"],\
"тыс.":["K"],\
"комментарий":["comment"],\
"письмо":["letter"],\
"пост":["post"],\
"Раз в 2 недели":["Every 2 weeks"],\
"Раз в неделю":["Once a week"],\
"Нужен аккаунт на {host}":["You need an account on ",["host"]],\
"Нужен вход в hh.ru":["Sign in to hh.ru needed"],\
"Нужен вход на {host}":["Sign in to ",["host"]," needed"],\
"Отправить в LinkedIn":["Send on LinkedIn"],\
"Отправить в Telegram":["Send in Telegram"],\
"Отправить на сайте":["Apply on the site"],\
"Отправить письмом":["Send by email"],\
"Проверка на сайте":["Verification on the site"],\
"Оценка OpenQareer":["OpenQareer estimate"],\
"Оценка OpenQareer, {date}":["OpenQareer estimate, ",["date"]],\
"до {money}":["up to ",["money"]],\
"от {money}":["from ",["money"]],\
"Free навсегда":["Free forever"],\
"OpenQareer — на главную":["OpenQareer home"],\
"site.faq":["FAQ"],\
"site.legal":["Legal"],\
"site.pricing":["Pricing"],\
"Telegram-бот":["Telegram bot"],\
"Администрирование":["Administration"],\
"Блог":["Blog"],\
"В какую страну переехать":["Which country to move to"],\
"Вакансии с прямых досок компаний без дублей, резюме под каждую вакансию по вашим фактам, отклики и подготовка к офферу.":["Vacancies from company career boards in one list, a resume for each job built from your facts, applications and interview practice."],\
"Войти":["Sign in"],\
"Вопросы и ответы":["Questions and answers"],\
"Все вакансии":["All jobs"],\
"Дисклеймер":["Disclaimer"],\
"Для Mac":["For Mac"],\
"Для Windows":["For Windows"],\
"Инструменты":["Tools"],\
"Как это работает":["How it works"],\
"Калькулятор зарплаты на руки":["Take-home pay calculator"],\
"Каталог вакансий":["Job listings"],\
"Конструктор резюме":["Resume builder"],\
"Материалы для кандидата":["Guides for job seekers"],\
"Меню разделов":["Menu"],\
"Настройки cookie":["Cookie settings"],\
"О проекте":["About"],\
"Открыть кабинет":["Open workspace"],\
"Персональные данные":["Privacy policy"],\
"Поддержка":["Support"],\
"Помощь":["Help"],\
"Приложение для Mac":["Mac app"],\
"Приложение для Windows":["Windows app"],\
"Разделы":["Sections"],\
"резюме, должности и вакансии со всего рынка":["resume, roles and jobs from across the market"],\
"Скачать":["Download"],\
"Согласие":["Consent"],\
"Соглашение":["Terms"],\
"Список инструментов":["List of tools"],\
"Ссылки для скачивания":["Download links"],\
"Тарифы и что в них входит →":["Plans and what they include →"],\
"до {value}":["up to ",["value"]],\
"от {value}":["from ",["value"]],\
"Число":["Number"],\
"шаг {value}":["step ",["value"]],\
"Деньги":["Salary"],\
"Другое":["Other"],\
"Не ответили":["No reply"],\
"Опыт":["Experience"],\
"Уровень":["Level"],\
"Азия и Океания":["Asia and Oceania"],\
"Америка":["Americas"],\
"Ближний Восток":["Middle East"],\
"Европа":["Europe"],\
"Евросоюз":["European Union"],\
"Латинская Америка":["Latin America"],\
"Северная Америка":["North America"],\
"СНГ":["CIS"],\
"Удалённо из любой страны":["Remote from any country"],\
"Удалённо, {place}":["Remote, ",["place"]],\
"Удалённо, только {place}":["Remote, ",["place"]," only"],\
"Удалённо: {shown}":["Remote: ",["shown"]],\
"Удалённо: {shown} и ещё {hidden}":["Remote: ",["shown"]," and ",["hidden"]," more"],\
"Все {count} слов из требований есть в резюме.":["All ",["count"]," words from the requirements are in your resume."],\
"Вставьте ссылку или текст вакансии — покажем, каких слов из требований нет в резюме.":["Paste a job link or its text and we will show which words from the requirements your resume lacks."],\
"Даты":["Dates"],\
"Добавьте опыт с месяцем и годом начала и окончания.":["Add experience with the start and end month and year."],\
"Есть {present} из {total}. Нет: {list}.":[["present"]," of ",["total"]," present. Missing: ",["list"],"."],\
"заголовок":["job title"],\
"Ключевые слова":["Keywords"],\
"место работы":["job"],\
"навыки":["skills"],\
"Не хватает разделов: {list}.":["Missing sections: ",["list"],"."],\
"Нет месяца и года (ММ.ГГГГ): {list}.":["Month and year missing (MM/YYYY): ",["list"],"."],\
"образование":["education"],\
"Одна колонка, без таблиц и картинок с текстом.":["One column, no tables or images with text."],\
"опыт":["experience"],\
"Разделы читаются системой: заголовок, опыт, образование, навыки.":["The sections are readable by the system: header, experience, education, skills."],\
"Структура":["Structure"],\
"У каждого места работы есть месяц и год начала и окончания.":["Every job has the start and end month and year."],\
"Компактный":["Compact"],\
"Современный":["Modern"],\
"Строгий":["Classic"],\
"I налоговый класс, без церковного налога, медстраховка со средней надбавкой 2,9 %, без детей.":["Tax class I, no church tax, health insurance with the average 2.9% surcharge, no children."],\
"Август":["August"],\
"Англия, Уэльс и Северная Ирландия (2026–27), National Insurance категории A.":["England, Wales and Northern Ireland (2026–27), National Insurance category A."],\
"Апрель":["April"],\
"Без вычетов на детей, ФСЗН 1 % в пределах лимита по Белстату.":["No child deductions, 1% to the Social Protection Fund within the Belstat limit."],\
"Без накопительной пенсии.":["No funded pension."],\
"Без статуса cadre и дополнительной медстраховки, один налоговый пай. Налог на высокие доходы (CEHR) не учтён.":["Non-cadre employee, no supplementary health insurance, one tax share. The high-income surtax (CEHR) is not included."],\
"ВНЖ по работе: подоходный налог, накопительная пенсия и военный взнос.":["Work residence permit: income tax, funded pension and military levy."],\
"Декабрь":["December"],\
"Иностранный работник: подоходного налога и обязательных взносов нет.":["Foreign employee: no income tax or compulsory contributions."],\
"Июль":["July"],\
"Июнь":["June"],\
"Май":["May"],\
"Март":["March"],\
"Наёмный работник: SGK, страхование от безработицы и гербовый сбор.":["Employee: SGK, unemployment insurance and stamp duty."],\
"Налоговый резидент РФ, без вычетов.":["Russian tax resident, no deductions."],\
"Налоговый резидент: ОПВ, ОСМС и базовый вычет 30 МРП в месяц.":["Tax resident: pension and health contributions and the basic deduction of 30 monthly calculation indices."],\
"Налоговый резидент: ставка 12 %, пенсионный взнос включён в налог.":["Tax resident: 12% rate, pension contribution included in the tax."],\
"Ноябрь":["November"],\
"Октябрь":["October"],\
"Подгорица, надбавка к налогу 15 %, предел пенсионного взноса за 2025 г.":["Podgorica, 15% tax surcharge, 2025 pension contribution cap"],\
"Постоянный договор, без детей, 12 выплат в год; региональная часть налога взята по одной условной шкале.":["Permanent contract, no children, 12 payments a year; the regional part of the tax uses one assumed scale."],\
"Сентябрь":["September"],\
"Соцстрахование вычтено из базы, GeSY не вычитается, без индивидуальных вычетов.":["Social insurance is deducted from the base; GeSY is not; no individual deductions."],\
"Только федеральный налог и FICA, налог штата не учтён. Одинокий работник, стандартный вычет.":["Federal tax and FICA only, state tax not included. Single employee, standard deduction."],\
"Трудовой договор (CLT), без иждивенцев и тринадцатой зарплаты.":["Employment contract (CLT), no dependants, 13th salary not included."],\
"Февраль":["February"],\
"Штатный работник, без годового налога на высокий доход.":["Full-time employee, without the annual high-income tax."],\
"Январь":["January"],\
"Чтобы найти, кто ведёт вакансию, включите режим «Вы в поиске»: мы будем искать контакты нанимающих по вашим вакансиям.":["To find out who is handling a job opening, turn on “Open to work”: we’ll look for hiring contacts for your jobs."],\
"Bundesgesundheitsministerium: средняя дополнительная ставка и предел 2026":["Bundesgesundheitsministerium: average additional contribution and 2026 ceiling"],\
"Bundesregierung: страховые пределы 2026; Arbeitnehmeranteil по ставке 2,6%":["Bundesregierung: social insurance ceilings 2026; employee share at 2.6%"],\
"Deutsche Rentenversicherung: взносы в социальное страхование 2026":["Deutsche Rentenversicherung: social insurance contributions 2026"],\
"Deutsche Rentenversicherung: значения пенсионного страхования 2026":["Deutsche Rentenversicherung: pension insurance values 2026"],\
"Deutsche Rentenversicherung: надбавка для бездетных работников":["Deutsche Rentenversicherung: surcharge for childless employees"],\
"Einkommensteuergesetz, § 32a: тариф налога на доходы за 2026 год":["Einkommensteuergesetz, § 32a: 2026 income tax schedule"],\
"Pension and Disability Insurance Fund: максимальная база взноса 2026 года":["Pension and Disability Insurance Fund: maximum 2026 contribution base"],\
"Pension Fund of Georgia: размер взноса участника":["Pension Fund of Georgia: participant contribution rate"],\
"Social Insurance Services: максимум страхуемого заработка за 2026 год":["Social Insurance Services: maximum insurable earnings for 2026"],\
"Tax Administration: необлагаемая часть зарплаты с 1 января 2026 года":["Tax Administration: tax-free part of salary from 1 January 2026"],\
"Tax Administration: ставки взносов и минимальная база за 2026 год":["Tax Administration: contribution rates and minimum base for 2026"],\
"Tax Department: взносы GeSY и максимальный доход €180 000":["Tax Department: GeSY contributions and the €180,000 income cap"],\
"Tax Department: налоговые шкалы физических лиц с 2026 года":["Tax Department: personal income tax bands from 2026"],\
"Закон о взносах на обязательное социальное страхование, статья 44":["Law on compulsory social insurance contributions, article 44"],\
"Налоговый кодекс Грузии, статья 81: ставка подоходного налога":["Tax Code of Georgia, article 81: income tax rate"],\
"Официальный портал ОАЭ: подоходный налог с физических лиц не взимается":["UAE official portal: no personal income tax is levied"],\
"ФНС России: ставки НДФЛ по основной налоговой базе в 2026 году":["Federal Tax Service of Russia: income tax rates for the main tax base in 2026"],\
"GİB: тариф подоходного налога 2026, шкала для зарплаты":["GİB: 2026 income tax rates, wage scale"],\
"GOV.UK: пороги и ставки National Insurance для работодателей 2026–27":["GOV.UK: employer National Insurance thresholds and rates 2026–27"],\
"GOV.UK: ставки и необлагаемый минимум подоходного налога 2026–27":["GOV.UK: income tax rates and personal allowance 2026–27"],\
"SGK: минимальная и максимальная база взносов на 2026 год":["SGK: minimum and maximum contribution base for 2026"],\
"БелТА со ссылкой на Белстат: средняя зарплата в августе 2026 года 3 135,9 рубля (потолок взноса — пять средних зарплат)":["BelTA citing Belstat: average salary in August 2026 was 3,135.9 rubles (the contribution cap is five average salaries)"],\
"Главный город Подгорица: решение о надбавке к подоходному налогу, ставка 15% (Sl. list CG — opštinski propisi 31/2019)":["Capital city Podgorica: decision on the income tax surcharge, 15% rate (Sl. list CG — opštinski propisi 31/2019)"],\
"Закон Армении о возмещении вреда военнослужащим, ст. 11–12: дрошманишаин вчар":["Law of Armenia on compensation for servicemen, art. 11–12: military levy"],\
"Закон Армении о накопительных пенсиях, ст. 5–6: социальный платёж":["Law of Armenia on funded pensions, art. 5–6: social payment"],\
"Закон Беларуси о взносах в ФСЗН, ст. 5: 1% работающего гражданина":["Law of Belarus on contributions to the Social Protection Fund, art. 5: 1% from the employee"],\
"Закон РК об обязательном социальном медицинском страховании, ст. 28: взнос работника и предел дохода":["Law of Kazakhstan on compulsory social health insurance, art. 28: employee contribution and income cap"],\
"Закон Турции о гербовом сборе № 488: ставка 7,59‰ на зарплату и освобождение минимальной зарплаты":["Turkish stamp duty law No. 488: 7.59‰ on salary, minimum wage exempt"],\
"Закон Черногории о взносах, ст. 18: взнос работника на страхование от безработицы 0,5%":["Montenegro contributions law, art. 18: 0.5% employee unemployment insurance"],\
"Министерство финансов Черногории: наибольшая годовая база пенсионного взноса 75 453 € (за 2025 год, за 2026 год ещё не опубликована)":["Ministry of Finance of Montenegro: maximum annual pension contribution base €75,453 (for 2025; not yet published for 2026)"],\
"Налоговый кодекс Армении, ст. 150: ставка подоходного налога":["Tax Code of Armenia, art. 150: income tax rate"],\
"Налоговый кодекс Беларуси (Особенная часть), ст. 209 и 214: вычет и ставки подоходного налога":["Tax Code of Belarus (Special Part), art. 209 and 214: deduction and income tax rates"],\
"Налоговый кодекс РК, ст. 363, 402, 403: ставки ИПН и вычеты":["Tax Code of Kazakhstan, art. 363, 402, 403: income tax rates and deductions"],\
"Налоговый кодекс Узбекистана, ст. 381 и 385: ставка 12% и пенсионный взнос из налога":["Tax Code of Uzbekistan, art. 381 and 385: 12% rate and pension contribution out of the tax"],\
"Службени лист Черногории 160/2025: ставки налога на доход с 1 января 2026 года":["Official Gazette of Montenegro 160/2025: income tax rates from 1 January 2026"],\
"Службени лист Черногории 94/2024: пенсионный взнос работника 10%":["Official Gazette of Montenegro 94/2024: 10% employee pension contribution"],\
"Социальный кодекс РК, ст. 249: ставка и предел обязательных пенсионных взносов":["Social Code of Kazakhstan, art. 249: mandatory pension contribution rate and cap"],\
"BOE, Ley 35/2006: налог на доходы физических лиц (IRPF)":["BOE, Ley 35/2006: personal income tax (IRPF)"],\
"BOE, Orden PJC/297/2026: взносы в социальное страхование 2026 года":["BOE, Orden PJC/297/2026: 2026 social security contributions"],\
"BOE, Real Decreto-ley 5/2026: вычет при низкой зарплате в 2026 году":["BOE, Real Decreto-ley 5/2026: low-pay tax credit for 2026"],\
"INSS: таблица взносов работника 2026 года":["INSS: 2026 employee contribution table"],\
"IRS, Publication 505: ставки и стандартный вычет 2026 года":["IRS, Publication 505: 2026 tax rates and standard deduction"],\
"IRS, Tax Topic 560: дополнительный взнос Medicare":["IRS, Tax Topic 560: Additional Medicare Tax"],\
"IRS, Tax Topic 751: взносы Social Security и Medicare":["IRS, Tax Topic 751: Social Security and Medicare taxes"],\
"Planalto, Lei 15.270/2025: уменьшение налога на доходы":["Planalto, Lei 15.270/2025: income tax reduction"],\
"Receita Federal: таблицы налога на доходы 2026 года":["Receita Federal: 2026 income tax tables"],\
"Service-public.fr: décote и порог взимания налога":["Service-public.fr: décote and the tax collection threshold"],\
"Service-public.fr: взносы из зарплаты в частном секторе":["Service-public.fr: payroll contributions in the private sector"],\
"Service-public.fr: вычет 10 % профессиональных расходов":["Service-public.fr: 10% deduction for work expenses"],\
"Service-public.fr: шкала налога на доходы 2026 года за 2025 год":["Service-public.fr: 2026 income tax scale on 2025 income"],\
"Больше цифр":["More numbers"],\
"Короче":["Shorter"],\
"Официальнее":["More formal"],\
"Теплее":["Warmer"],\
"Алматы":["Almaty"],\
"Амстердам":["Amsterdam"],\
"Бангкок":["Bangkok"],\
"Берлин":["Berlin"],\
"Владивосток":["Vladivostok"],\
"Дубай":["Dubai"],\
"Екатеринбург":["Yekaterinburg"],\
"Ереван":["Yerevan"],\
"Иркутск":["Irkutsk"],\
"Каир":["Cairo"],\
"Калининград":["Kaliningrad"],\
"Киев":["Kyiv"],\
"Красноярск":["Krasnoyarsk"],\
"Лиссабон":["Lisbon"],\
"Лондон":["London"],\
"Лос-Анджелес":["Los Angeles"],\
"Минск":["Minsk"],\
"Москва":["Moscow"],\
"Новосибирск":["Novosibirsk"],\
"Нью-Йорк":["New York"],\
"Самара":["Samara"],\
"Стамбул":["Istanbul"],\
"Ташкент":["Tashkent"],\
"Тбилиси":["Tbilisi"],\
"RSS-лента":["RSS feed"],\
"Telegram-каналы":["Telegram channels"],\
"Открытый API":["Open API"],\
"Страница вакансий":["Careers page"],\
"ТрудВсем":["TrudVsem"],\
"гибрид":["hybrid"],\
"на месте":["on-site"],\
"удалённо":["remote"],\
"Подпись обновления не прошла проверку. Установка отменена.":["The update’s signature couldn’t be verified. Installation was canceled."],\
"Есть несохранённый текст":["You have unsaved text"],\
"Загрузка прервалась. Работа продолжается на текущей версии, ничего не потеряно.":["The download was interrupted. You can keep working on the current version, and nothing is lost."],\
"Новое":["New"],\
"Перезапустить не получилось":["Couldn’t restart"],\
"Сервис вернул ответ неожиданной формы. Повторите запрос.":["We got an unexpected response. Try again."],\
"Напомнить компании {company} про ответ":["Ask ",["company"]," about a reply"],\
"Напомнить компании про ответ":["Ask the company about a reply"],\
"К содержанию":["Skip to content"],\
"Автоотклики и публикации по расписанию остановятся сразу.":["Auto-apply and scheduled posts will stop right away."],\
"Аккаунт":["Account"],\
"Аккаунт не удалён":["Account wasn’t deleted"],\
"Аккаунт удалится {deadline}":["Your account will be deleted on ",["deadline"]],\
"Вернуть аккаунт до конца срока: {address}.":["To restore your account before then, write to ",["address"],"."],\
"Вход закроется сразу, на всех устройствах.":["You’ll be signed out right away on all devices."],\
"Вход закрыт. Вернуть: {address}":["Sign-in is closed. To restore: ",["address"]],\
"Выйти":["Sign out"],\
"Данные сотрутся через 30 дней":["Your data will be erased in 30 days"],\
"Оставить":["Keep"],\
"Профиль, отклики и дневник сотрутся через 30 дней.":["Your profile, applications and journal will be erased in 30 days."],\
"Удаление аккаунта":["Account deletion"],\
"Удалить аккаунт":["Delete account"],\
"Удалить аккаунт?":["Delete account?"],\
"Выйти из аккаунта":["Sign out"],\
"Выйти не получилось":["Couldn’t sign out"],\
"Подключения":["Connected accounts"],\
"Подписка и оплата":["Subscription and billing"],\
"Приложение":["App"],\
"Разделы аккаунта":["Account sections"],\
"Согласия и данные":["Consent and data"],\
"Уведомления":["Notifications"],\
"app.theme":["Theme"],\
"Валюта зарплат":["Salary currency"],\
"Другой часовой пояс":["Another time zone"],\
"Интерфейс":["Interface"],\
"Как в системе":["Match system"],\
"Не загрузилось":["Didn’t load"],\
"Не сохранилось":["Not saved"],\
"Русский":["Russian"],\
"Светлая":["Light"],\
"Тёмная":["Dark"],\
"Часовой пояс":["Time zone"],\
"Язык":["Language"],\
"Версия {next} установится при перезапуске":["Version ",["next"]," will install when you restart"],\
"Версия {version}":["Version ",["version"]],\
"Есть версия {next}":["Version ",["next"]," is available"],\
"Загружаем версию {next} · {percent} %":["Downloading version ",["next"]," · ",["percent"],"%"],\
"Не удалось проверить обновления":["Couldn’t check for updates"],\
"Обновить":["Update"],\
"Обновление не установилось":["The update didn’t install"],\
"Перезапустить":["Restart"],\
"Проверить обновления":["Check for updates"],\
"У вас последняя версия":["You have the latest version"],\
"{line}. Включить снова можно только новой оплатой.":[["line"],". To turn it back on, you’ll need to make a new payment."],\
"Автопродление":["Auto-renewal"],\
"Выбрать тариф":["Choose a plan"],\
"Живой консультант":["Human coach"],\
"Не отключилось":["Couldn’t disconnect"],\
"Отключить":["Turn off"],\
"Отключить автопродление":["Turn off auto-renewal"],\
"Отключить автопродление?":["Turn off auto-renewal?"],\
"Платежей нет":["No payments"],\
"Платежи и чеки":["Payments and receipts"],\
"Платежи не загрузились":["Payments didn’t load"],\
"Подписка":["Subscription"],\
"Продлить":["Renew"],\
"Раздел не загрузился":["This section didn’t load"],\
"Сменить тариф":["Change plan"],\
"Чек":["Receipt"],\
"Чек: {line}":["Receipt: ",["line"]],\
"plan.activated":[["name"]," is active"],\
"Банк отклонил платёж":["The bank declined the payment"],\
"Деньги не списаны.":["You weren’t charged."],\
"Оплата ещё не пришла":["The payment hasn’t arrived yet"],\
"Оплачивая, вы принимаете <a>пользовательское соглашение</a>":["By paying, you accept the <a>terms of use</a>"],\
"Остаться на {name}":["Stay on ",["name"]],\
"Открыть":["Open"],\
"Открыть страницу оплаты":["Open the payment page"],\
"Перейти к оплате":["Continue to payment"],\
"Перейти к оплате {name}":["Continue to payment for ",["name"]],\
"Переход к оплате":["Payment"],\
"Проверить оплату":["Check payment"],\
"Проверить оплату не получилось":["Couldn’t check the payment"],\
"Сначала подтвердите почту":["Confirm your email first"],\
"Согласен на автоматическое списание {price} раз в месяц. Отключить можно в любой момент в разделе «Подписка и оплата».":["I agree to be charged ",["price"]," automatically once a month. I can turn this off at any time in “Subscription and billing”."],\
"Сумма":["Amount"],\
"Счёт не создался":["The invoice wasn’t created"],\
"Импортировать данные из профиля":["Import profile data"],\
"Импортировать данные из резюме":["Import resume data"],\
"connection.disconnect":["Disconnect"],\
"вход истёк":["sign-in expired"],\
"данные загружены":["data imported"],\
"не подключено":["not connected"],\
"не подтверждена":["not confirmed"],\
"Обновить сейчас":["Update now"],\
"Отключить {name}":["Disconnect ",["name"]],\
"Отключить {name}?":["Disconnect ",["name"],"?"],\
"подключён":["connected"],\
"подключено":["connected"],\
"Подключить":["Connect"],\
"подтверждена":["confirmed"],\
"Почта":["Email"],\
"Сменить резюме":["Change resume"],\
"{name}: отключено":[["name"],": disconnected"],\
"вход выполнен":["signed in"],\
"Ещё действия: {name}":["More actions: ",["name"]],\
"На hh.ru у вас нет резюме":["You don’t have a resume on hh.ru"],\
"Подключения не загрузились":["Connected accounts didn’t load"],\
"Подключено {connected} из {total}":[["connected"]," of ",["total"]," connected"],\
"Подключить {name}":["Connect ",["name"]],\
"Подключить Telegram":["Connect Telegram"],\
"Автоотклики и публикации в LinkedIn":["Auto-apply and LinkedIn posts"],\
"Ваши данные":["Your data"],\
"Возобновить":["Resume"],\
"Выгрузка готовится":["Preparing your export"],\
"Выгрузка данных":["Data export"],\
"Выгрузка не получилась":["Export failed"],\
"Действия от вашего имени":["Actions on your behalf"],\
"На что вы дали согласие":["What you’ve agreed to"],\
"Настроить":["Set up"],\
"Настроить автоотклики":["Set up auto-apply"],\
"Остановить всё":["Stop all"],\
"Остановить всё?":["Stop all?"],\
"Остановить не получилось":["Couldn’t stop"],\
"Остановятся автоотклики на hh.ru и публикации в LinkedIn.":["This stops auto-apply on hh.ru and posting on LinkedIn."],\
"Остановятся публикации в LinkedIn.":["This stops posting on LinkedIn."],\
"Отмена":["Cancel"],\
"Отозвать":["Withdraw"],\
"Скачать ещё раз":["Download again"],\
"Скачать мои данные":["Download my data"],\
"Согласие не отозвано":["Consent wasn’t withdrawn"],\
"Файл JSON":["JSON file"],\
"Файл JSON со всеми данными профиля, откликов и дневника":["A JSON file with all your profile, application and journal data"],\
"Файл сохранён":["File saved"],\
"Файл сохранён: {file}":["File saved: ",["file"]],\
"Как присылать":["Delivery"],\
"Как часто":["How often"],\
"На заблокированном экране и в письме будет «Ответ работодателя».":["The lock screen and the email will say “Employer reply”."],\
"Настройка не сохранилась":["Setting wasn’t saved"],\
"Настройки не загрузились":["Settings didn’t load"],\
"Не показывать название компании":["Hide company name"],\
"Раз в день":["Once a day"],\
"Сразу":["Right away"],\
"Что увидят вместо названия":["What’s shown instead of the name"],\
"Запуск при входе в систему":["Open at login"],\
"Значок в области уведомлений":["Icon in the notification area"],\
"Значок в строке меню":["Menu bar icon"],\
"Обновления":["Updates"],\
"Обновлять автоматически":["Update automatically"],\
"Работа приложения":["App behavior"],\
"Не сейчас":["Not now"],\
"Поручаю":["I authorise it"],\
"Поручение":["Authorisation"],\
"Само ответит о контактах, опыте и языках. О деньгах, переезде и остальном спросит вас":["It answers about contacts, experience and languages on its own. It asks you about money, relocation and everything else"],\
"Изменилось, подтвердите заново":["Changed, confirm again"],\
"Не подтверждено для автооткликов":["Not confirmed for auto-apply"],\
"Подтвердить для автооткликов":["Confirm for auto-apply"],\
"Подтверждено для автооткликов":["Confirmed for auto-apply"],\
"Показать текст":["Show text"],\
"Резюме не прочиталось":["Couldn’t read the resume"],\
"Резюме не сохранилось":["Resume wasn’t saved"],\
"Скрыть текст":["Hide text"],\
"Снять подтверждение":["Withdraw confirmation"],\
"Читаем резюме на hh.ru…":["Reading your hh.ru resume…"],\
"Подключить hh.ru":["Connect hh.ru"],\
"hh.ru не открывается из вашей сети. Смените сеть или загрузите PDF-резюме.":["hh.ru won’t open from your network. Switch networks or upload your resume as a PDF."],\
"Войдите в hh.ru в отдельном окне. Веб-версия не может прочитать страницу и не обновит резюме.":["Sign in to hh.ru in a separate window. The web version can’t read that page, so your resume won’t be updated."],\
"Вход в hh.ru":["hh.ru sign-in"],\
"Окно входа не найдено. Нажмите «Отмена» и подключитесь снова.":["Couldn’t find the sign-in window. Select “Cancel” and connect again."],\
"Показать окно":["Show window"],\
"hh.ru просит пройти проверку":["hh.ru is asking you to complete a check"],\
"Войти в hh.ru":["Sign in to hh.ru"],\
"Выбрать резюме":["Choose resume"],\
"Какое резюме hh.ru взять":["Which hh.ru resume to use"],\
"Нужен вход в LinkedIn":["Sign in to LinkedIn first"],\
"Открыть окно":["Open window"],\
"Открыть окно hh.ru":["Open the hh.ru window"],\
"Профиль из hh.ru не обновился":["The hh.ru profile wasn’t updated"],\
"Профиль из LinkedIn не обновился":["The LinkedIn profile wasn’t updated"],\
"Профиль обновлён из hh.ru":["Profile updated from hh.ru"],\
"Резюме hh.ru не прочитались":["Couldn’t read your hh.ru resumes"],\
"Резюме для откликов: {title}":["Resume for applications: ",["title"]],\
"Резюме на hh.ru":["Resumes on hh.ru"],\
"Скрыто на hh.ru":["Hidden on hh.ru"],\
"Читаем профиль в LinkedIn…":["Reading your LinkedIn profile…"],\
"Заявка не отправилась":["We couldn’t send your request"],\
"Заявка отправлена":["Request sent"],\
"Оставить заявку":["Send a request"],\
"{label}: Telegram — подключить Telegram":[["label"],": connect Telegram"],\
"Telegram не ответил":["Telegram didn’t respond"],\
"Telegram подключён":["Telegram connected"],\
"Ждём подтверждения в Telegram":["Waiting for confirmation in Telegram"],\
"Настройки уведомлений":["Notification settings"],\
"Отвязать":["Unlink"],\
"Открыть бота":["Open the bot"],\
"Получить новую":["Get a new one"],\
"Ссылка устарела":["The link has expired"],\
"Что и куда присылать":["What to send and where"],\
"включено на этом {device}":["on for this ",["device"]],\
"включено на этом устройстве":["on for this device"],\
"Вход по Touch ID / Face ID":["Touch ID / Face ID sign-in"],\
"выключено":["off"],\
"Добавить":["Add"],\
"Добавить устройство":["Add a device"],\
"ключей: {count}":["keys: ",["count"]],\
"Код из приложения-аутентификатора":["Code from your authenticator app"],\
"Не удалось добавить устройство":["Couldn’t add the device"],\
"Текущий пароль":["Current password"],\
"Платёж не прошёл":["Payment failed"],\
"Дать согласие":["Give consent"],\
"Согласия, выгрузка, удаление":["Consents, export, deletion"],\
"Тема, язык, часовой пояс, валюта":["Theme, language, time zone, currency"],\
"Вход":["Sign-in"],\
"Выйти на других устройствах":["Sign out on other devices"],\
"ждёт кода: {email}":["waiting for a code: ",["email"]],\
"Завершить":["Sign out"],\
"Завершить сеанс: {device}, {line}":["Sign out: ",["device"],", ",["line"]],\
"Изменить":["Edit"],\
"Имя":["Name"],\
"Имя сохранено":["Name saved"],\
"Пароль":["Password"],\
"Пароль изменён":["Password changed"],\
"Пароль изменён. Ключи входа удалены — добавьте Touch ID заново":["Password changed. Your sign-in keys were removed, so add Touch ID again"],\
"Почта для входа":["Sign-in email"],\
"Почта и имя":["Email and name"],\
"Почта изменена":["Email changed"],\
"Сеанс не завершился":["Couldn’t sign out that device"],\
"сейчас · этот сеанс":["now · this session"],\
"Сменить пароль":["Change password"],\
"Устройства":["Devices"],\
"{note} Отключить в <a>Аккаунте</a>":[["note"]," Turn it off in <a>Account</a>"],\
"{price} в месяц":[["price"]," a month"],\
"ваш":["yours"],\
"Входит в любой тариф":["Included in every plan"],\
"Перейти на {name}":["Switch to ",["name"]],\
"Сравнение тарифов":["Compare plans"],\
"Ваш тариф":["Your plan"],\
"Тарифы не загрузились":["Plans didn’t load"],\
"Включить":["Turn on"],\
"Готово":["Done"],\
"Защита не включилась":["Couldn’t turn it on"],\
"Ключ для ввода вручную":["Key for manual entry"],\
"Коды скопированы":["Codes copied"],\
"Резервные коды · {count}":["Backup codes · ",["count"]],\
"Скопировать ключ":["Copy key"],\
"Скопировать коды":["Copy codes"],\
"QR-код для приложения-аутентификатора":["QR code for your authenticator app"],\
"включена":["on"],\
"выключена":["off"],\
"Двухфакторная защита":["Two-factor authentication"],\
"Двухфакторная защита · включена":["Two-factor authentication · on"],\
"Для входа останется только пароль.":["You’ll sign in with your password only."],\
"Защита не отключилась":["Couldn’t turn it off"],\
"Коды не обновились":["Codes weren’t updated"],\
"Новые коды":["New codes"],\
"Отключить двухфакторную защиту?":["Turn off two-factor authentication?"],\
"Отключить защиту":["Turn off authentication"],\
"Подключение не началось":["Couldn’t start connecting"],\
"Показать новые коды":["Show new codes"],\
"Резервные коды: осталось {count}":["Backup codes left: ",["count"]],\
"сборка {sha}":["build ",["sha"]],\
"{applicationsLine} · подключён без оплаты":[["applicationsLine"]," · active without payment"],\
"{limit, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} в месяц":[["limit","plural",{"one":["#"," application"],"other":["#"," applications"]}]," a month"],\
"{name} действует до {until}":[["name"]," is active until ",["until"]],\
"{price} в месяц · до {until}":[["price"]," a month · until ",["until"]],\
"без лимита":["unlimited"],\
"Больше писем под вакансии и пробные интервью":["More tailored letters and mock interviews"],\
"Вопросы к интервью":["Interview questions"],\
"Для активного поиска сразу в нескольких ролях":["For an active search across several roles"],\
"Месяц с даты оплаты":["One month from the payment date"],\
"Начало поиска без оплаты":["Start your search for free"],\
"Отклики без лимита":["Unlimited applications"],\
"Период":["Period"],\
"Подготовка ответов":["Answer prep"],\
"Процент совпадения":["Match percentage"],\
"Работает по всем ролям, больше откликов и тренировок":["Covers all roles, with more applications and practice"],\
"Резюме под вакансию":["Resume for the job"],\
"Следующее списание {next}":["Next charge ",["next"]],\
"Тариф":["Plan"],\
"{title}: текст согласия":[["title"],": consent text"],\
"Обновить согласие":["Update consent"],\
"Текст согласия":["Consent text"],\
"«Вы в поиске»":["Open to work"],\
"автоотклики ждут обновления согласия":["auto-apply is waiting for your updated consent"],\
"выключены":["off"],\
"идут":["running"],\
"Каждую просьбу о знакомстве вы подтверждаете сами":["You approve every intro request yourself"],\
"остановлены":["stopped"],\
"Отклики":["Applications"],\
"Отозвать согласие на цифровой след?":["Withdraw consent for online presence?"],\
"Отправлять отклики от вашего имени":["Send applications on your behalf"],\
"Подключённый профиль":["Connected profile"],\
"Показывать знакомого у вакансии и в «Хочу в компанию»":["Show your contacts on jobs and in Target companies"],\
"Посредник для других кандидатов":["Intros for other candidates"],\
"Проверять, что данные профиля на площадке не устарели":["Check that your profile data on the site is up to date"],\
"Проверять, что о вас видно в открытом доступе":["Check what is publicly visible about you"],\
"публикации идут, автоотклики ждут обновления согласия":["posts are running, auto-apply is waiting for your updated consent"],\
"Разрешает искать рекрутеров и тёплые пути":["Lets us look for recruiters and warm intros"],\
"Связи для рекомендаций":["Contacts for referrals"],\
"Сохранённые проверки и находки удалятся.":["Saved checks and findings will be deleted."],\
"Цифровой след":["Online presence"],\
"Тарифы":["Plans"],\
"{account} · подключено":[["account"]," · connected"],\
"{first} и {last} подключены":[["first"]," and ",["last"]," connected"],\
"{join} и {last}":[["join"]," and ",["last"]],\
"{name} подключён":[["name"]," connected"],\
"notify.replies":["Replies"],\
"в Telegram":["in Telegram"],\
"в приложении":["in the app"],\
"Вакансии нужных компаний":["Jobs at target companies"],\
"вчера, {time}":["yesterday, ",["time"]],\
"Выключены":["Off"],\
"давно":["a while ago"],\
"данные загружены, вход не выполнен":["data imported, not signed in"],\
"Другое устройство":["Another device"],\
"Итоги недели":["Weekly summary"],\
"на почту":["by email"],\
"Напоминания":["Reminders"],\
"Обновлено {when}":["Updated ",["when"]],\
"Пароль, двухфакторная защита, {devices, plural, one {# устройство} few {# устройства} many {# устройств} other {# устройства}}":["Password, two-factor authentication, ",["devices","plural",{"one":["#"," device"],"other":["#"," devices"]}]],\
"Письмо на одобрение":["Letter to approve"],\
"Площадки не подключены":["No accounts connected"],\
"Приглашения":["Invitations"],\
"Сбой отклика":["Application failed"],\
"сегодня, {time}":["today, ",["time"]],\
"сейчас · эта сессия":["now · this session"],\
"Устройства · {devices}":["Devices · ",["devices"]],\
"Это устройство":["This device"],\
"Имя не сохранилось":["Name wasn’t saved"],\
"Код из письма на {email}":["Code from the email sent to ",["email"]],\
"Код не подошёл":["That code didn’t work"],\
"Новая почта":["New email"],\
"Новый пароль":["New password"],\
"Пароли не совпадают":["Passwords don’t match"],\
"Пароль не сохранился":["Password wasn’t saved"],\
"Повторите новый пароль":["Repeat the new password"],\
"Подтвердить почту":["Confirm email"],\
"Получить код":["Get a code"],\
"Почта не сохранилась":["Email wasn’t saved"],\
"Сохранить имя":["Save name"],\
"Сохранить пароль":["Save password"],\
"10 диалогов":["10 chats"],\
"15 в месяц":["15 a month"],\
"150 в месяц":["150 a month"],\
"2 в месяц":["2 a month"],\
"3 в месяц":["3 a month"],\
"3 диалога в месяц":["3 chats a month"],\
"30 в месяц":["30 a month"],\
"40 диалогов":["40 chats"],\
"plan.included":["included"],\
"plan.notIncluded":["no"],\
"Без лимитов на отклики и тренировки":["No limits on applications or practice interviews"],\
"без ограничений":["unlimited"],\
"Действует до {until}.":["Active until ",["until"],"."],\
"Диалогом считается один разговор с консультантом. Он идёт, пока вы не начнёте новый, не смените раздел или не замолчите на полчаса.":["A chat is one conversation with the AI coach. It lasts until you start a new one, switch sections or stay silent for half an hour."],\
"Консультант":["AI coach"],\
"Находит вакансии по одной роли":["Finds jobs for one role"],\
"Отклик в одно нажатие в приложении для Mac и Windows":["One-click apply in the Mac and Windows app"],\
"Оценка переезда":["Relocation assessment"],\
"Подбирает по трём ролям, готовит отклики, тренирует интервью":["Matches jobs for three roles, prepares applications and runs interview practice"],\
"Подготовка отклика на сайтах работодателей и ATS":["Application prep on employer sites and ATS"],\
"Подключение к LinkedIn и hh.ru":["LinkedIn import"],\
"Продлится {next}, {price}.":["Renews ",["next"],", ",["price"],"."],\
"Рекомендации по должностям":["Role recommendations"],\
"Сколько откликов на подходящие роли OpenQareer берёт на себя":["How many applications to matching roles OpenQareer takes on"],\
"Тренировки":["Practice"],\
"Усиление резюме и проверка на ATS":["Resume improvements and ATS check"],\
"Загружаем план адаптации":["Loading your onboarding plan"],\
"План адаптации не загрузился":["Your onboarding plan didn’t load"],\
"Задача":["Task"],\
"Задача не добавилась, попробуйте ещё раз":["We couldn’t add the task. Try again."],\
"Напишите задачу":["Enter a task"],\
"Например: встреча с командой эксплуатации":["For example: meet the operations team"],\
"Новая задача":["New task"],\
"Срок":["Due date"],\
"Укажите срок":["Enter a due date"],\
"Компании из откликов":["Companies you applied to"],\
"Не скопировалось — выделите текст вручную":["Couldn’t copy. Select the text manually."],\
"Скопировано":["Copied"],\
"Скопировать":["Copy"],\
"Добавьте замеры целей и людей на новом месте":["Add goal measurements and people from your new job"],\
"Не скопировалось. Выделите текст письма вручную":["Couldn’t copy. Select the email text manually."],\
"Отменить":["Undo"],\
"Отметить, что отправили":["Mark as sent"],\
"Отметка не сохранилась":["We couldn’t save this"],\
"Первый месяц":["First month"],\
"Письмо отправлено {day}":["Email sent ",["day"]],\
"Письмо скопировано":["Letter copied"],\
"Попросить встречу":["Ask for a meeting"],\
"Проверка ИИ-консультанта":["AI coach check"],\
"Проверка на 30‑й день":["Day 30 check"],\
"Проверка на 30‑й день: всё по плану":["Day 30 check: everything is on track"],\
"Проверка на 30‑й день: один сигнал":["Day 30 check: one warning sign"],\
"Проверка не загрузилась":["The check didn’t load"],\
"Собираем проверку":["Preparing the check"],\
"Сохраняем отметку":["Saving"],\
"Черновик письма руководителю":["Draft email to your manager"],\
"Встречи":["Meetings"],\
"День встречи":["Meeting date"],\
"Изменить итоги":["Edit notes"],\
"Итоги встречи":["Meeting notes"],\
"Итоги встречи · {day}":["Meeting notes · ",["day"]],\
"Итоги не сохранились, попробуйте ещё раз":["We couldn’t save your notes. Try again."],\
"Как измеряем":["How it’s measured"],\
"Карта людей":["People map"],\
"Например: Ирина Лаврова, директор по технологиям":["For example: Irene Lavrov, CTO"],\
"Ожидания":["Expectations"],\
"Первая встреча с руководителем":["First meeting with your manager"],\
"Подготовка":["Preparation"],\
"Руководитель":["Manager"],\
"Сделать цели и KPI":["Set goals and KPIs"],\
"Сохранить итоги":["Save notes"],\
"Успех к 90-му дню":["Success by day 90"],\
"Что менять только с согласования":["What needs approval"],\
"Что решаю сам":["What I decide myself"],\
"Время":["Time"],\
"Встреча не сохранилась, попробуйте ещё раз":["We couldn’t save the meeting. Try again."],\
"День":["Day"],\
"Добавить встречу":["Add a meeting"],\
"Новая встреча":["New meeting"],\
"Следующие встречи":["Upcoming meetings"],\
"Убрать":["Remove"],\
"Что":["What"],\
"Встреча не назначилась, попробуйте ещё раз":["We couldn’t schedule the meeting. Try again."],\
"Группа":["Group"],\
"Ещё {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," more person"],"other":["#"," more people"]}]],\
"Как часто встречаться":["How often to meet"],\
"Когда":["When"],\
"Назначить":["Schedule"],\
"Назначить встречу":["Schedule a meeting"],\
"Напишите имя или роль":["Enter a name or role"],\
"Например: ведущий разработчик":["For example: lead developer"],\
"Например: Илья":["For example: Alex"],\
"Например: цели года":["For example: goals for the year"],\
"Не сохранилось, попробуйте ещё раз":["We couldn’t save this. Try again."],\
"Новый человек":["New person"],\
"по запросу":["as needed"],\
"Последняя встреча":["Last meeting"],\
"раз в 2 недели":["every 2 weeks"],\
"раз в месяц":["monthly"],\
"раз в неделю":["weekly"],\
"Роль":["Role"],\
"С кем":["With"],\
"Сколько человек":["How many people"],\
"Соседние команды":["Other teams"],\
"Сохранить":["Save"],\
"Тема":["Topic"],\
"Удалить":["Delete"],\
"Удалить с карты? Назначенная встреча уйдёт из плана.":["Remove from the map? The scheduled meeting will be removed from your plan."],\
"Укажите день":["Enter a date"],\
"Человек на карте":["Person on the map"],\
"{count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}":[["count","plural",{"one":["#"," role"],"other":["#"," roles"]}]],\
"без встречи":["not met yet"],\
"Встреча {day} · Перенести":["Meeting ",["day"]," · Reschedule"],\
"Встреча: {nextName} · {day}":["Meeting: ",["nextName"]," · ",["day"]],\
"Добавить человека":["Add a person"],\
"Изменить: {personName}":["Edit: ",["personName"]],\
"Карта людей: с кем и как часто":["People map: who to meet and how often"],\
"На карте пока никого":["No one on the map yet"],\
"не встречались":["not met yet"],\
"Перенести":["Reschedule"],\
"Перенести встречу {day}":["Reschedule the ",["day"]," meeting"],\
"последняя {day}":["last met ",["day"]],\
"Адаптация по шагам":["Onboarding steps"],\
"Готово: {title}":["Done: ",["title"]],\
"Добавить задачу":["Add a task"],\
"Задачи: {title}":["Tasks: ",["title"]],\
"Запись: {day}":["Entry: ",["day"]],\
"с {day}":["since ",["day"]],\
"Без переезда":["No relocation"],\
"Был переезд":["Relocated"],\
"Ответ не сохранился":["The answer wasn’t saved"],\
"Открыть релокацию":["Open Relocation"],\
"Переезд ради этой работы":["Relocation for this job"],\
"В профиль: {title}":["Add to profile: ",["title"]],\
"Задать цели":["Set goals"],\
"отстаёт":["behind"],\
"Перенесено":["Rescheduled"],\
"Целей с замерами за 90 дней нет":["No goals measured in these 90 days"],\
"Для разговора об итоговой оценке":["For your final review"],\
"Для резюме":["For your resume"],\
"Итоги 90 дней":["90-day results"],\
"Итоги не загрузились":["The results didn’t load"],\
"Подготовить разговор":["Prepare for the conversation"],\
"Собираем итоги":["Putting your results together"],\
"Цели на год вперёд":["Goals for the year ahead"],\
"Что дальше":["What’s next"],\
"Что дальше в роли":["What’s next in this role"],\
"Добавить в профиль":["Add to profile"],\
"Добавить в профиль все подтверждённые":["Add all confirmed to profile"],\
"Перед добавлением записи проверяются на внутренние данные работодателя; в профиль идёт только то, что вы записали.":["We check entries for confidential employer data before adding them. Only what you wrote goes into your profile."],\
"Проверка записей":["Review imported details"],\
"День выхода":["Start date"],\
"Куда вы выходите?":["Where are you starting?"],\
"Начать план":["Start the plan"],\
"План не создался, попробуйте ещё раз":["We couldn’t create the plan. Try again."],\
"План первых 90 дней на новом месте":["Your first 90 days in the new job"],\
"Собрать план":["Build the plan"],\
"Укажите день выхода":["Enter your start date"],\
"Укажите должность":["Enter the job title"],\
"Укажите компанию":["Enter the company"],\
"Что от вас ждут":["What’s expected of you"],\
"Чтобы собрать план, укажите, куда вы выходите":["To build the plan, tell us where you’re starting"],\
"Запись {day}":["Entry from ",["day"]],\
"Из записей":["From your entries"],\
"Встреча с руководителем":["Meeting with your manager"],\
"Выход {day}":["Starts ",["day"]],\
"Ещё {count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} к HR о роли и испытательном сроке":[["count","plural",{"one":["#"," more question"],"other":["#"," more questions"]}]," for HR about the role and probation"],\
"Ещё {count}":[["count"]," more"],\
"Задач в этом шаге нет":["No tasks in this step"],\
"План адаптации":["Onboarding plan"],\
"{withoutMeeting} без встречи":[["withoutMeeting"]," not met yet"],\
"1 сигнал":["1 warning sign"],\
"был переезд":["relocated"],\
"в работе":["in progress"],\
"вопросы HR и руководителю, план первой недели":["questions for HR and your manager, first-week plan"],\
"впереди":["upcoming"],\
"Выход завтра":["You start tomorrow"],\
"готово":["done"],\
"День {day} из 90":["Day ",["day"]," of 90"],\
"День {day} из 90. Цель: {title}":["Day ",["day"]," of 90. Goal: ",["title"]],\
"До выхода":["Before you start"],\
"До выхода {days} дн.":[["days"]," days until you start"],\
"До выхода: что уточнить и с чем прийти":["Before you start: what to ask and what to bring"],\
"документы и банк":["paperwork and bank"],\
"доступы, знакомство, встречи один на один":["access, introductions, one-on-ones"],\
"есть сигнал":["warning sign"],\
"Задачи · {tasksDone} из {tasksTotal}":["Tasks · ",["tasksDone"]," of ",["tasksTotal"]],\
"идёт":["in progress"],\
"К 30-му дню":["By day 30"],\
"К 60-му дню":["By day 60"],\
"К 90-му дню":["By day 90"],\
"Обустройство":["Settling in"],\
"Обустройство: документы и банк":["Settling in: paperwork and bank"],\
"ожидания и критерии 90 дней":["expectations and criteria for your 90 days"],\
"Первые две недели":["First two weeks"],\
"Первые две недели: доступы, команда, встречи":["First two weeks: access, team, meetings"],\
"переезда не было":["no relocation"],\
"Проверка на 30-й день":["30-day check-in"],\
"пройдено":["completed"],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}; оценивает {reviewer}.":["Probation decision (",["months","plural",{"one":["#"," month"],"other":["#"," months"]}],"): ",["day"],", reviewed by ",["reviewer"],"."],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}.":["Probation decision (",["months","plural",{"one":["#"," month"],"other":["#"," months"]}],"): ",["day"],"."],\
"Решение по испытательному сроку: {day}; оценивает {reviewer}.":["Probation decision: ",["day"],", reviewed by ",["reviewer"],"."],\
"Решение по испытательному сроку: {day}.":["Probation decision: ",["day"],"."],\
"с кем и как часто встречаться":["who to meet and how often"],\
"Дневник":["Journal"],\
"отклик {day}":["applied ",["day"]],\
"оффер":["offer"],\
"Отклик":["Application"],\
"Отклик в {company}":["Application to ",["company"]],\
"Текст вакансии":["Job description"],\
"Загружаем отклик":["Loading your application"],\
"Загружаем отклик…":["Loading application…"],\
"Закончились отклики":["No applications left"],\
"К откликам":["Back to applications"],\
"Отклик не загрузился.":["Your application didn’t load."],\
"Открыть: отклик":["Open application"],\
"Резюме не собралось.":["We couldn’t build the resume."],\
"У этого отклика нет вакансии из подбора: письмо собрать не из чего":["This application isn’t linked to a job, so there’s nothing to write a letter from"],\
"Если работодатель спросит что-то ещё, отклик подождёт вас":["If the employer asks anything else, the application will wait for you"],\
"Контакты":["Contact details"],\
"Контакты не загрузились":["Contact details didn’t load"],\
"Сайт":["Website"],\
"Согласие на обработку данных":["Consent to data processing"],\
"Телефон":["Phone"],\
"Электронная почта":["Email"],\
"<b>{answered} из {total}</b> {answered, plural, one {готов} few {готовы} many {готово} other {готовы}}":["<b>",["answered"]," of ",["total"],"</b> ready"],\
"Анкета":["Questions"],\
"Анкета отправлена в чат hh.ru":["Answers sent to the hh.ru chat"],\
"В чате hh.ru нет анкеты":["There are no questions in the hh.ru chat"],\
"Ваш ответ":["Your answer"],\
"Готовность анкеты":["Form progress"],\
"Загружаем анкету":["Loading the form"],\
"Ответ не отправлен":["Reply not sent"],\
"Ответ отправлен":["Reply sent"],\
"Ответ работодателю":["Reply to the employer"],\
"Ответьте работодателю":["Reply to the employer"],\
"Отправить":["Send"],\
"Отправить анкету":["Send answers"],\
"Отправка":["Send"],\
"отправляется":["sending"],\
"Письмо":["Cover letter"],\
"Работодатель прислал анкету в чат hh.ru":["The employer sent questions in the hh.ru chat"],\
"Ваш ответ: {text}":["Your answer: ",["text"]],\
"Найти вариант":["Find an option"],\
"Найти вариант: {text}":["Find an option: ",["text"]],\
"Ничего не нашлось":["Nothing found"],\
"{host} не принял ответ":[["host"]," didn’t accept this answer"],\
"<b>{answered} из {total}</b> готовы":["<b>",["answered"]," of ",["total"],"</b> ready"],\
"Анкета на сайте ↗":["Form on the site ↗"],\
"Анкета отмечена как отправленная":["Form marked as sent"],\
"Анкета отправлена":["Form sent"],\
"Вернулись с hh.ru?":["Back from hh.ru?"],\
"Вернулись с сайта компании?":["Back from the company site?"],\
"на обязательные":["required questions"],\
"Не получилось скопировать":["Couldn’t copy"],\
"необязательный":["optional"],\
"нужно ответить":["answer needed"],\
"Ответы не сохранились. Повторите.":["Your answers weren’t saved. Try again."],\
"Ответы скопированы":["Answers copied"],\
"Ответьте":["Answer"],\
"Откуда ответ":["Where this answer comes from"],\
"Отметка не сохранилась.":["The update wasn’t saved."],\
"Отправить отклик с анкетой":["Send application with answers"],\
"Скопировать ответы":["Copy answers"],\
"{number} из {total}":[["number"]," of ",["total"]],\
"Варианты правки":["Edit versions"],\
"Другой вариант":["Another version"],\
"Предыдущий вариант":["Previous version"],\
"Следующий вариант":["Next version"],\
"Выбрать другое":["Choose another"],\
"На основе резюме":["Based on resume"],\
"Не выбрано":["Not selected"],\
"Резюме hh.ru":["hh.ru resume"],\
"Резюме hh.ru не выбралось. Повторите.":["We couldn’t select the hh.ru resume. Try again."],\
"Читаем резюме в hh.ru":["Reading your hh.ru resumes"],\
"Вернуть прежний":["Undo"],\
"Одобрить письмо":["Approve letter"],\
"Скопировать письмо":["Copy letter"],\
"Что поменять":["Request changes"],\
"* обязательные":["* required"],\
"Вопросы работодателя":["Employer questions"],\
"Ещё {rest}":[["rest"]," more"],\
"Изменить ответ: {text}":["Edit answer: ",["text"]],\
"Письмо одобрено":["Cover letter approved"],\
"Прежнее письмо не вернулось":["We couldn’t restore the previous letter"],\
"Уйдёт в этом виде":["It will be sent as is"],\
"верно":["correct"],\
"Верно":["Yes"],\
"Исправить":["Fix"],\
"Исправленный факт":["Corrected fact"],\
"Не получилось сохранить. Повторите.":["Couldn’t save. Try again."],\
"Пересобрать письмо":["Rewrite letter"],\
"Проверьте факты":["Check the facts"],\
"Факты не загрузились.":["The facts didn’t load."],\
"«{text}»":["“",["text"],"”"],\
"В письме есть факт, которого нет в профиле:":["Your cover letter states something your profile doesn’t:"],\
"В письме есть факты, которых нет в профиле:":["Your cover letter states things your profile doesn’t:"],\
"Оставить как есть":["Leave as is"],\
"английский":["English"],\
"Деловой":["Formal"],\
"Изменить письмо":["Edit letter"],\
"К отправке":["Review and send"],\
"Кому":["To"],\
"Одобрить":["Approve"],\
"Определить по вакансии":["Match the job post"],\
"Пересобираем письмо…":["Rewriting the letter…"],\
"Письмо не собралось":["The cover letter wasn’t created"],\
"Письмо не собралось.":["We couldn’t write the letter."],\
"по вакансии":["same as job post"],\
"Подготовить письмо":["Prepare a cover letter"],\
"Правка не сохранилась":["The edit wasn’t saved"],\
"Приложить общее резюме":["Attach general resume"],\
"Проверьте письмо":["Review the letter"],\
"Резюме под эту вакансию не собралось":["We couldn’t build a resume for this job"],\
"Резюме под эту вакансию не собралось.":["We couldn’t build a resume for this job."],\
"русский":["Russian"],\
"Собираем письмо…":["Writing the letter…"],\
"Сообщения":["Messages"],\
"Текст письма":["Letter text"],\
"Тёплый":["Warm"],\
"Технический":["Technical"],\
"Тон":["Tone"],\
"Факты профиля изменились":["Your profile facts have changed"],\
"PDF или DOCX":["PDF or DOCX"],\
"Готовим письмо…":["Preparing the letter…"],\
"Готовим резюме…":["Preparing the resume…"],\
"К отклику":["Go to application"],\
"К письму":["Go to letter"],\
"Куда отправить":["Where to send"],\
"Написать":["Message"],\
"Не откликаюсь":["Not applying"],\
"Отклик отмечен как отправленный":["Application marked as sent"],\
"Открыть вакансию":["Open job"],\
"Отметка не сохранилась. Повторите.":["The mark wasn’t saved. Try again."],\
"Отправил":["I sent it"],\
"Отправлено":["Sent"],\
"Резюме, письмо и ответы":["Resume, letter, and answers"],\
"Сопроводительное письмо":["Cover letter"],\
"На основе резюме: {baseResume}":["Based on resume: ",["baseResume"]],\
"Не подготовлено":["Not prepared yet"],\
"Одобрено":["Approved"],\
"Осталось одобрить письмо":["Approve the letter to continue"],\
"Осталось одобрить письмо и резюме":["Approve the letter and resume to continue"],\
"Откликнуться":["Apply"],\
"Письмо и резюме":["Cover letter and resume"],\
"Резюме и письмо вставьте в форму на сайте":["Add your resume and letter to the form on the site"],\
"Резюме под эту вакансию":["Resume for this job"],\
"Сначала подготовим письмо":["First we’ll prepare the letter"],\
"Закрыть":["Close"],\
"{answered, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":[["answered","plural",{"one":["#"," reply"],"other":["#"," replies"]}]],\
"{interview, plural, other {# интервью}}":[["interview","plural",{"one":["#"," interview"],"other":["#"," interviews"]}]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["sent","plural",{"one":["#"," application"],"other":["#"," applications"]}]],\
"Ваши итоги":["Your results"],\
"Выбрать тариф с откликами":["Choose a plan with applications"],\
"Отклики закончились":["No applications left"],\
"Отложить":["Do it later"],\
"Перейти на {plan}":["Upgrade to ",["plan"]],\
"Посмотреть тарифы":["See plans"],\
"Что остаётся бесплатно":["What stays free"],\
"Вы → {name}":["You → ",["name"]],\
"Где пересеклись":["Where you met"],\
"Не отправлять":["Don’t send"],\
"Цепочка знакомств":["Contact chain"],\
"Параметры файла":["File options"],\
"Скачать PDF или DOCX":["Download PDF or DOCX"],\
"Шаблон":["Template"],\
"Шаблон резюме":["Resume template"],\
"Шаблон: {name}":["Template: ",["name"]],\
"Язык резюме":["Resume language"],\
"Вернуть":["Restore"],\
"Вернуть как было":["Undo all changes"],\
"Курсы":["Courses"],\
"Навыки":["Skills"],\
"Не вошло · {count}":["Left out · ",["count"]],\
"Правка не сохранилась. Повторите.":["The edit wasn’t saved. Try again."],\
"Проекты":["Projects"],\
"Сертификаты":["Certificates"],\
"Состав резюме":["Resume contents"],\
"Убрано, чтобы хватило места":["Removed to make room"],\
"Даты в «{name}»":["Dates at ",["name"]],\
"Уточнить даты":["Fix dates"],\
"Правки под вакансию":["Edits for this job"],\
"Текст правки":["Edit text"],\
"Что изменено · {count}":["What changed · ",["count"]],\
"Страница резюме":["Resume page"],\
"В профиле нет мест работы.":["Your profile has no work experience."],\
"Ваше общее резюме":["Your general resume"],\
"Не удалось сохранить. Повторите.":["Couldn’t save. Try again."],\
"Одобрить резюме":["Approve resume"],\
"Пояснение":["Details"],\
"Проверить факты":["Review details"],\
"Резюме не из чего собрать":["There’s nothing to build a resume from"],\
"Резюме не одобрилось. Повторите.":["We couldn’t approve the resume. Try again."],\
"Резюме одобрено":["Resume approved"],\
"Резюме переводится":["Translating the resume"],\
"Резюме собирается":["Building the resume"],\
"Файл резюме, который вы загрузили.":["The resume file you uploaded."],\
"К резюме":["Go to resume"],\
"одобрено":["approved"],\
"одобрено {day}":["approved ",["day"]],\
"Ответы анкеты":["Form answers"],\
"Открыть вакансию на сайте":["Open the job on the site"],\
"Отправлен {via}":["Sent ",["via"]],\
"Отправлять из приложения":["Send from the app"],\
"Отправьте отклик":["Send your application"],\
"Отправьте отклик {from}":["Send your application ",["from"]],\
"Отправьте отклик на сайте":["Send your application on the site"],\
"Письмо для отклика":["Application letter"],\
"Письмо скопировано. {next} и отметьте здесь":["Letter copied. ",["next"],", then mark it here"],\
"Сначала одобрите письмо":["Approve the letter first"],\
"Текст скопирован":["Text copied"],\
"Я откликнулся":["I’ve applied"],\
"Отправлено {date}, {time}":["Sent ",["date"],", ",["time"]],\
"Вакансия скрыта":["Job hidden"],\
"Не удалось вернуть вакансию":["Couldn’t restore the job"],\
"Не удалось скрыть вакансию":["Couldn’t hide the job"],\
"Почему не подходит?":["Why isn’t it a fit?"],\
"Причина":["Reason"],\
"Загружаем текст вакансии…":["Loading the job post…"],\
"Текст вакансии не загрузился":["The job post didn’t load"],\
"{count} из {VARIANT_WISH_MAX_LENGTH}":[["count"]," of ",["VARIANT_WISH_MAX_LENGTH"]],\
"{done} из {total}":[["done"]," of ",["total"]],\
"Варианты письма":["Letter versions"],\
"Например, начать с результата":["For example, start with the result"],\
"Например, упомянуть 1С:ERP":["For example, mention SAP"],\
"Переписать с ИИ":["Rewrite with AI"],\
"Своё пожелание":["Your own request"],\
"Сделать вариант":["Create a version"],\
"{host} не подтвердил отклик. Проверьте его на {host}.":[["host"]," didn’t confirm your application. Check it on ",["host"],"."],\
"Не получилось. Повторите.":["That didn’t work. Try again."],\
"Не ушёл":["It wasn’t sent"],\
"Отклик точно не ушёл?":["Are you sure it wasn’t sent?"],\
"Отправить снова":["Send again"],\
"Код":["Code"],\
"Код из письма на почте":["Code from the email"],\
"Код не отправлен. Повторите.":["The code wasn’t sent. Try again."],\
"Неверный код":["Wrong code"],\
"Подтвердить":["Confirm"],\
"{host} не принял отклик.":[["host"]," didn’t accept your application."],\
"{host} не принял письмо. Повторите.":[["host"]," didn’t accept the letter. Try again."],\
"{host} не принял резюме. Повторите.":[["host"]," didn’t accept the resume. Try again."],\
"Анкета не загрузилась":["The form didn’t load"],\
"Вакансию сняли, отправлять некуда":["The job was taken down, so there is nowhere to apply"],\
"Вакансия закрыта":["This job is closed"],\
"Вакансия на сайте":["Job on the site"],\
"Всё одобрено — можно отправлять":["Everything is approved and ready to send"],\
"Ждём ответа {host}":["Waiting for ",["host"]],\
"Ждём ответа {host} · {time}":["Waiting for ",["host"]," · ",["time"]],\
"Загружаем анкету…":["Loading the form…"],\
"На {host} нет поля для письма, отклик уйдёт без него":[["host"]," has no field for a letter, your application will go without it"],\
"На {host} нет поля для резюме, отклик уйдёт без него":[["host"]," has no field for a resume, your application will go without it"],\
"На почту пришёл код":["We need the code from your email"],\
"Ответы":["Answers"],\
"Ответы · {count}":["Answers · ",["count"]],\
"Отклик не отправлен: кнопка отправки на {host} не сработала. Повторите.":["Your application wasn’t sent: the submit button on ",["host"]," didn’t work. Try again."],\
"Отклик не отправлен. Повторите.":["Your application wasn’t sent. Try again."],\
"Открыть форму":["Open the form"],\
"Отправлено · {host}":["Sent · ",["host"]],\
"Отправлено {day}, {time} · {host}":["Sent ",["day"],", ",["time"]," · ",["host"]],\
"Письмо · {approvedLabel}":["Letter · ",["approvedLabel"]],\
"Письмо не приложилось, отклик не отправлен. Повторите.":["The letter wasn’t attached, so your application wasn’t sent. Try again."],\
"Попробовать снова":["Try again"],\
"Проверка на {host}":["Check on ",["host"]],\
"Пройдите проверку":["Complete the check"],\
"Сайт работодателя не открылся из вашей сети. Отклик не отправлен.":["The employer’s site didn’t open from your network. Your application wasn’t sent."],\
"Форма заполнена. Откройте её, пройдите проверку и отправьте отклик.":["The form is filled in. Open it, pass the check and submit your application."],\
"Что уйдёт в отклике":["What will be sent"],\
"Я уже откликнулся":["I’ve already applied"],\
"Да":["Yes"],\
"Нет":["No"],\
"Не удалось открыть ваше резюме на hh.ru":["Couldn\'t open your resume on hh.ru"],\
"Правки к резюме hh.ru готовит приложение OpenQareer":["The OpenQareer app prepares edits to your hh.ru resume"],\
"Скачать приложение":["Download the app"],\
"Выбрано":["Selected"],\
"Выбрать":["Choose"],\
"Оптимизировать":["Tailor it"],\
"Рекомендуем":["Recommended"],\
"Вакансия в другой стране. Всё равно откликнуться":["The job is in another country. Apply anyway"],\
"Вместе с откликом, {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":["With your application, ",["answers","plural",{"one":["#"," answer"],"other":["#"," answers"]}]],\
"Второй отклик hh.ru не примет":["hh.ru won’t accept a second application"],\
"Вы уже откликнулись":["You’ve already applied"],\
"Вы уже откликнулись {date}":["You already applied on ",["date"]],\
"Не отправлен: hh.ru спрашивает перед откликом":["Not sent: hh.ru has a question first"],\
"Показать резюме работодателям из другой страны":["Show my resume to employers in another country"],\
"Согласен на обработку персональных данных работодателем":["I agree to the employer processing my personal data"],\
"Чтобы отправить отклик, войдите в hh.ru в окне приложения":["To send your application, sign in to hh.ru in the app window"],\
"О себе":["About"],\
"Опыт по местам":["Work experience"],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}} под эту вакансию":[["count","plural",{"one":["#"," edit"],"other":["#"," edits"]}]," for this job"],\
"Без правок":["No edits"],\
"Изменено на hh.ru":["Updated on hh.ru"],\
"Предложение: ":["Suggestion: "],\
"Применить":["Apply"],\
"Применить все на hh.ru":["Apply all on hh.ru"],\
"Применить все на hh.ru?":["Apply all edits on hh.ru?"],\
"Резюме «{resumeTitle}»":["Resume “",["resumeTitle"],"”"],\
"Резюме «{resumeTitle}» · {edits}":["Resume “",["resumeTitle"],"” · ",["edits"]],\
"Резюме «{resumeTitle}» изменится на hh.ru для всех работодателей.":["The resume “",["resumeTitle"],"” will change on hh.ru for all employers."],\
"Сейчас: ":["Now: "],\
"Есть в резюме: {matched}.":["In your resume: ",["matched"],"."],\
"Каким резюме откликаться":["Choose a resume to apply with"],\
"не хватает: {missing}":["missing: ",["missing"]],\
"Нет в резюме: {missing}.":["Not in your resume: ",["missing"],"."],\
"подходит":["good match"],\
"Продолжить":["Continue"],\
"Прочитать снова":["Read again"],\
"Сверка с вакансией":["Compared with the job"],\
"Создать резюме под вакансию":["Create a resume for this job"],\
"Требований вакансии в резюме нет.":["None of the job requirements are in this resume."],\
"Вакансия закрыта на hh.ru":["This job is closed on hh.ru"],\
"Выбрать резюме hh.ru":["Choose an hh.ru resume"],\
"Готовим правки":["Preparing edits"],\
"Изменить основное резюме вместо нового":["Edit my main resume instead of creating a new one"],\
"К подборке":["Back to matches"],\
"Копия под вакансию":["Copy for this job"],\
"Куда внести правки":["Where to make the edits"],\
"Не хватает: {missing}":["Missing: ",["missing"]],\
"Правки в текущее":["Edit the current one"],\
"Правки под вакансию не подготовились.":["We couldn’t prepare edits for this job."],\
"Продолжить создание":["Continue creating"],\
"Резюме hh.ru не загрузились.":["Your hh.ru resumes didn’t load."],\
"Резюме hh.ru не прочиталось":["We couldn’t read the hh.ru resume"],\
"Создано под вакансию, на hh.ru не видно никому":["Created for this job, hidden from everyone on hh.ru"],\
"Читаем резюме hh.ru":["Reading your hh.ru resume"],\
"Вакансия на hh.ru":["Job on hh.ru"],\
"Вы уже откликнулись на hh.ru":["You’ve already applied on hh.ru"],\
"Ждём ответа hh.ru · {seconds} с":["Waiting for hh.ru · ",["seconds"]," s"],\
"Не отправлен · {text}":["Not sent · ",["text"]],\
"Не отправлен · нужен вход в hh.ru":["Not sent · sign in to hh.ru"],\
"Не отправлен · работодатель просит анкету":["Not sent · the employer has questions"],\
"Отклик на «{title}» уйдёт от вашего имени из вашего входа в hh.ru.":["Your application for “",["title"],"” will be sent in your name from your hh.ru account."],\
"Отклик отправлен · работодатель просит заполнить анкету на hh.ru":["Application sent · the employer asks you to fill out a form on hh.ru"],\
"Отклик отправлен на hh.ru":["Application sent on hh.ru"],\
"Отправить отклик на hh.ru?":["Send your application on hh.ru?"],\
"Резюме hh.ru «{title}»":["hh.ru resume “",["title"],"”"],\
"hh.ru не загрузился, отклик не отправлен. Повторите.":["hh.ru didn’t load, so your application wasn’t sent. Try again."],\
"hh.ru не открыл окно отклика. Повторите.":["hh.ru didn’t open the application window. Try again."],\
"hh.ru не принял отклик.":["hh.ru didn’t accept your application."],\
"hh.ru не сохранил ответы анкеты, отклик не отправлен. Повторите.":["hh.ru didn’t save your answers, so your application wasn’t sent. Try again."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить и откликнуться?":["hh.ru will show your resume to employers in another country. Allow this and apply?"],\
"hh.ru просит пройти проверку. Пройдите её в окне hh.ru и отправьте снова.":["hh.ru asks you to pass a check. Complete it in the hh.ru window and send again."],\
"Вакансия в другой стране или городе. Всё равно откликнуться?":["This job is in another country or city. Apply anyway?"],\
"Вакансия снята с hh.ru, отклик не отправлен.":["The job was removed from hh.ru, so your application wasn’t sent."],\
"Другой отклик через hh.ru ещё отправляется.":["Another application is still being sent through hh.ru."],\
"Окно hh.ru закрылось, отклик не отправлен. Повторите.":["The hh.ru window closed, so your application wasn’t sent. Try again."],\
"Окно hh.ru не открылось, отклик не отправлен. Повторите.":["The hh.ru window didn’t open, so your application wasn’t sent. Try again."],\
"Работодатель просит согласие на обработку персональных данных. Согласиться и откликнуться?":["The employer asks for consent to process your personal data. Agree and apply?"],\
"Разрешить":["Allow"],\
"Согласиться":["Agree"],\
"Страница вакансии на hh.ru не догрузилась, отклик не отправлен. Повторите.":["The job page on hh.ru didn’t finish loading, so your application wasn’t sent. Try again."],\
"Этого резюме нет в отклике на hh.ru. Выберите другое.":["hh.ru doesn’t offer this resume for the application. Choose another."],\
"Анкета не загрузилась.":["The form didn’t load."],\
"Ответ не отправлен. Текст сохранён.":["Your reply wasn’t sent. The text is saved."],\
"Ответы не отправились. Повторите.":["Your answers weren’t sent. Try again."],\
"hh.ru не даёт менять резюме под вакансию.":["hh.ru won’t let you edit the resume for this job."],\
"hh.ru не ответил, создано ли резюме.":["hh.ru didn’t confirm whether the resume was created."],\
"hh.ru не открыл меню резюме. Нажмите «Повторить».":["hh.ru didn’t open the resume menu. Select “Try again”."],\
"hh.ru не принял текст правки.":["hh.ru didn’t accept the edited text."],\
"hh.ru просит подтвердить, что вы не робот. Копия может быть видна работодателям.":["hh.ru wants you to confirm you’re not a robot. Employers may be able to see the copy."],\
"Заполняем резюме: {done} из {total}":["Filling in the resume: ",["done"]," of ",["total"]],\
"Копию не удалось скрыть, она удалена с hh.ru.":["We couldn’t hide the copy, so it was deleted from hh.ru."],\
"Копия на hh.ru может быть видна работодателям. Скройте или удалите её на hh.ru.":["Employers may be able to see the copy on hh.ru. Hide or delete it on hh.ru."],\
"На hh.ru появились новые резюме, копия среди них не определилась. Удалите лишнее на hh.ru и повторите.":["New resumes appeared on hh.ru and we couldn’t tell which one is the copy. Delete the extra ones on hh.ru and try again."],\
"На hh.ru уже 20 резюме. Удалите ненужное на hh.ru и повторите.":["You already have 20 resumes on hh.ru. Delete one there and try again."],\
"Резюме под вакансию на hh.ru — неопубликованный черновик без должности.":["The resume for this job on hh.ru is an unpublished draft with no job title."],\
"Резюме под вакансию на hh.ru не опубликовано. Нужна публикация скрытого резюме.":["The resume for this job isn’t published on hh.ru. Publish it there as a hidden resume."],\
"Резюме под вакансию не готово: hh.ru не принял изменения.":["The resume for this job isn’t ready: hh.ru didn’t accept the changes."],\
"Резюме под вакансию не нашлось в списке hh.ru.":["We couldn’t find the resume for this job in your hh.ru list."],\
"Резюме под вакансию не прочиталось на hh.ru.":["We couldn’t read the resume for this job on hh.ru."],\
"Резюме под вакансию не создано: выбранное резюме — исходное, его не правим.":["The resume for this job wasn’t created. You selected the original, and we don’t edit that one."],\
"Скрываем резюме на hh.ru":["Hiding the resume on hh.ru"],\
"Создаём резюме на hh.ru":["Creating the resume on hh.ru"],\
"Этого резюме нет на hh.ru. Выберите другое.":["This resume isn’t on hh.ru. Choose another."],\
"hh.ru не даёт менять этот раздел сейчас. Скопируйте текст и вставьте на hh.ru.":["hh.ru won’t let you edit this section right now. Copy the text and paste it on hh.ru."],\
"hh.ru не даёт убрать прежнее место из этого резюме. Скопируйте текст и вставьте на hh.ru.":["hh.ru won’t let us remove the old position from this resume. Copy the text and paste it on hh.ru."],\
"hh.ru не загрузился. Нажмите ещё раз.":["hh.ru didn’t load. Try again."],\
"hh.ru не принял текст. Скопируйте его и поправьте на hh.ru.":["hh.ru didn’t accept the text. Copy it and edit it on hh.ru."],\
"hh.ru просит подтвердить, что вы не робот: откройте окно hh.ru, подтвердите и нажмите ещё раз.":["hh.ru wants you to confirm you’re not a robot. Open the hh.ru window, confirm, and try again."],\
"hh.ru сохранил правку, но проверить её не получилось. Откройте резюме на hh.ru и посмотрите раздел.":["hh.ru saved the edit, but we couldn’t verify it. Open the resume on hh.ru and check the section."],\
"В этом резюме на hh.ru уже две версии этого места. Оставьте отмеченной одну и нажмите ещё раз.":["This hh.ru resume already has two versions of this position. Leave one ticked and press again."],\
"Войдите в hh.ru в окне приложения и нажмите ещё раз.":["Sign in to hh.ru in the app window and try again."],\
"На hh.ru это место работы отмечено и другими резюме: изменение задело бы их. Скопируйте текст и вставьте на hh.ru.":["Other resumes on hh.ru use this position too, so the edit would change them as well. Copy the text and paste it on hh.ru."],\
"Не получилось изменить резюме на hh.ru. Скопируйте текст и вставьте на hh.ru.":["We couldn’t edit the resume on hh.ru. Copy the text and paste it there."],\
"Новое место добавилось в резюме, а прежнее место осталось. Откройте резюме на hh.ru и снимите у прежнего места галочку этого резюме.":["The new position was added, but the old one is still there. Open the resume on hh.ru and clear this resume’s checkbox on the old position."],\
"Окно hh.ru закрылось. Нажмите ещё раз.":["The hh.ru window closed. Try again."],\
"Окно hh.ru занято другим действием. Нажмите ещё раз через минуту.":["The hh.ru window is busy. Try again in a minute."],\
"Окно hh.ru не открылось. Нажмите ещё раз.":["The hh.ru window didn’t open. Try again."],\
"У этого места на hh.ru свой текст, приложение его не заменяет. Скопируйте новый текст и вставьте на hh.ru.":["This position has your own text on hh.ru, so the app will not replace it. Copy the new text and paste it on hh.ru."],\
"Резюме не прочиталось. Выберите его ещё раз.":["We couldn’t read the resume. Select it again."],\
"Список резюме hh.ru не прочитался. Повторите.":["We couldn’t read your hh.ru resumes. Try again."],\
"LinkedIn приложит «{file}», а не одобренное вами резюме":["LinkedIn will attach “",["file"],"”, not the resume you approved"],\
"Какой файл резюме уйдёт, проверьте в окне LinkedIn":["Check in the LinkedIn window which resume file will be sent"],\
"Ответить в LinkedIn":["Answer on LinkedIn"],\
"Ответы в форме LinkedIn. {resume}. Проверьте всё в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Your answers are in the LinkedIn form. ",["resume"],". Check everything in the LinkedIn window and select “Send on LinkedIn”"],\
"Ответы в форме LinkedIn. Осталось {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} — ответьте в окне LinkedIn и отправьте":["Your answers are in the LinkedIn form. ",["missing","plural",{"one":["#"," question"],"other":["#"," questions"]}]," left: answer in the LinkedIn window and send"],\
"Ответы в форме LinkedIn. Проверьте их в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Your answers are in the LinkedIn form. Check them in the LinkedIn window and select “Send on LinkedIn”"],\
"Отклик отправлен в LinkedIn":["Application sent on LinkedIn"],\
"Открыть LinkedIn":["Open LinkedIn"],\
"Резюме в форме — «{file}», одобренное вами":["The form has “",["file"],"”, the resume you approved"],\
"Резюме под вакансию не одобрено: LinkedIn приложит «{file}»":["You haven’t approved a resume for this job, so LinkedIn will attach “",["file"],"”"],\
"LinkedIn не открылся. Проверьте интернет и нажмите «Ответить в LinkedIn» ещё раз":["LinkedIn didn’t open. Check your internet connection and press “Answer on LinkedIn” again"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Ответить в LinkedIn» ещё раз":["LinkedIn is asking for a security check. Complete it and press “Answer on LinkedIn” again"],\
"Вакансия в LinkedIn закрыта и больше не принимает отклики":["This LinkedIn job is closed and no longer accepts applications"],\
"Войдите в LinkedIn и нажмите «Ответить в LinkedIn» ещё раз":["Sign in to LinkedIn and press “Answer on LinkedIn” again"],\
"Войдите в OpenQareer заново и повторите":["Sign in to OpenQareer again and retry"],\
"Выберите в LinkedIn английский язык и нажмите «Ответить в LinkedIn» ещё раз":["Set LinkedIn’s language to English and press “Answer on LinkedIn” again"],\
"На эту вакансию откликаются на сайте компании. Откройте вакансию и отправьте отклик там":["This job takes applications on the company’s website. Open the job and apply there"],\
"Не удалось собрать резюме. Попробуйте ещё раз.":["Couldn’t create the resume. Try again."],\
"Не удалось убедиться, что отклик отправлен. Проверьте в окне LinkedIn":["We couldn’t confirm that your application was sent. Check the LinkedIn window"],\
"Отклик не отправился. Откройте вакансию и отправьте в ней":["Your application wasn’t sent. Open the job and apply there"],\
"Отклик не отправлен: в форме другое резюме. Выберите своё и отправьте в окне LinkedIn":["Not sent: the form has a different resume. Choose yours and submit in the LinkedIn window"],\
"Предыдущий отклик в LinkedIn ещё заполняется. Подождите минуту":["Your previous LinkedIn application is still being filled in. Wait a minute"],\
"Сегодня уже открыто много страниц LinkedIn. Откройте вакансию и отправьте отклик в ней":["You’ve opened a lot of LinkedIn pages today. Open the job and apply there"],\
"Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней":["We couldn’t fill out the LinkedIn form. Open the job and answer there"],\
"Форма заполнена не до конца. Проверьте ответы в окне LinkedIn и отправьте там":["The form isn’t complete. Check your answers in the LinkedIn window and submit there"],\
"Контакт в Telegram":["Telegram contact"],\
"Почта для отклика":["Application email"],\
"{name} · знакомый":[["name"]," · contact"],\
"{whom} — попросить познакомить: {target}":[["whom"],": ask for an intro to ",["target"]],\
"Работодателю":["Employer"],\
"Работодателю · через {source}":["Employer · via ",["source"]],\
"анкета в чате hh.ru {received}":["questions in the hh.ru chat ",["received"]],\
"Ответьте на {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Answer ",["missing","plural",{"one":["#"," question"],"other":["#"," questions"]}]],\
"отклик {applied}":["applied ",["applied"]],\
"отклик {applied}, {where}":["applied ",["applied"],", ",["where"]],\
"{answered, plural, one {# ответ из {total} готов} few {# ответа из {total} готовы} many {# ответов из {total} готовы} other {# ответа из {total} готовы}}":[["answered","plural",{"one":["#"," of ",["total"]," answers ready"],"other":["#"," of ",["total"]," answers ready"]}]],\
"{answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":[["answers","plural",{"one":["#"," form answer"],"other":["#"," form answers"]}]],\
"{edits, plural, one {# правка готова} few {# правки готовы} many {# правок готово} other {# правки готовы}} для hh.ru":[["edits","plural",{"one":["#"," edit"],"other":["#"," edits"]}]," ready for hh.ru"],\
"{questions, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}, ответы готовы":[["questions","plural",{"one":["#"," question"],"other":["#"," questions"]}],", answers ready"],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":[["sent","plural",{"one":["#"," application"],"other":["#"," applications"]}],", ",["invited","plural",{"one":["#"," invitation"],"other":["#"," invitations"]}],"."],\
"Есть пропуски: нет {missing}":["Missing: ",["missing"]],\
"Ответить · {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Answer · ",["missing","plural",{"one":["#"," question"],"other":["#"," questions"]}]],\
"Ответьте на обязательные: {questions}":["Answer the required questions: ",["questions"]],\
"Письмо и резюме «{resumeTitle}»":["Letter and resume “",["resumeTitle"],"”"],\
"Письмо, резюме «{resumeTitle}» и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Letter, resume “",["resumeTitle"],"”, and ",["answers","plural",{"one":["#"," form answer"],"other":["#"," form answers"]}]],\
"Письмо, резюме и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Letter, resume, and ",["answers","plural",{"one":["#"," form answer"],"other":["#"," form answers"]}]],\
"Подходит: {matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требования}}":["Meets ",["matched"]," of ",["total","plural",{"one":["#"," requirement"],"other":["#"," requirements"]}]],\
"За месяц: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["This month: ",["sent","plural",{"one":["#"," application"],"other":["#"," applications"]}],", ",["invited","plural",{"one":["#"," invitation"],"other":["#"," invitations"]}],"."],\
"За период: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["This period: ",["sent","plural",{"one":["#"," application"],"other":["#"," applications"]}],", ",["invited","plural",{"one":["#"," invitation"],"other":["#"," invitations"]}],"."],\
"Отклики на {month} закончились":["No applications left for ",["month"]],\
"Отклики на этот период закончились":["No applications left for this period"],\
"{whom} — попросить познакомить с {target}":[["whom"],": ask for an intro to ",["target"]],\
"{whom} — рекомендовать вас":[["whom"],": ask for a referral"],\
"{whom} — рекомендовать вас {target}":[["whom"],": ask to recommend you to ",["target"]],\
"Вы":["You"],\
"Есть право на работу в стране вакансии?":["Authorized to work in the job’s country?"],\
"Есть право на работу: {country}?":["Authorized to work in ",["country"],"?"],\
"Когда можете выйти на работу?":["When can you start?"],\
"Нужна рабочая виза в стране вакансии?":["Need a work visa for the job’s country?"],\
"Нужна рабочая виза: {country}?":["Need a work visa for ",["country"],"?"],\
"Ожидаемая зарплата":["Expected salary"],\
"Полное имя":["Full name"],\
"Сколько лет опыта: {skill}?":["How many years of experience with ",["skill"],"?"],\
"Через hh.ru":["Via hh.ru"],\
"Другой вариант не собрался. Повторите.":["We couldn’t create another version. Try again."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить?":["hh.ru will show your resume to employers in another country. Allow this?"],\
"Отметить отправленным":["Mark as sent"],\
"Где ваша роль нужна и как переехать":["Where your role is needed and how to move there"],\
"Другой город или страна":["Another city or country"],\
"Загружаем условия":["Loading preferences"],\
"Изменить условия":["Edit job preferences"],\
"по желанию":["optional"],\
"Подтверждённые навыки работодатель увидит в вашем резюме.":["Employers will see your verified skills on your resume."],\
"Проверить навыки":["Check skills"],\
"Проверку навыков больше не предлагаем":["We won’t suggest the skill check again"],\
"Релокация":["Relocation"],\
"Скрыть предложение":["Hide suggestion"],\
"Условия поиска":["Job preferences"],\
"Искать":["Search"],\
"Искать в роли «{label}»":["Search for ",["label"]],\
"Назвать свою":["Name your own"],\
"Назовите её, посчитаем так же":["Name it and we’ll run the same numbers"],\
"Не можете выбрать?":["Can’t decide?"],\
"Нет вашей роли?":["Don’t see your role?"],\
"Поможет выбрать роль за пару вопросов":["A few questions to help you choose a role"],\
"Спросить":["Ask"],\
"Искать в этой роли: {label}":["Search for this role: ",["label"]],\
"Кем вы можете работать":["What you could work as"],\
"нет данных о зарплатах":["no salary data"],\
"Ничего важного":["Nothing important"],\
"Почему подходит":["Why it fits"],\
"Проверить вторую роль":["Check a second role"],\
"Раскрыть: {label}":["Expand: ",["label"]],\
"Роли":["Target roles"],\
"Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.":["These roles fit your experience best. Select the ones you like and see jobs for them."],\
"Чего может не хватать":["What may be missing"],\
"Ближе всего к вашему опыту":["Closest to your experience"],\
"Вилка и число вакансий — по открытым вакансиям; вилка — по вакансиям с указанной зарплатой.":["The range and the number of jobs cover open jobs. The range uses jobs with a listed salary."],\
"Искать в этой роли":["Search for this role"],\
"Как посчитано":["How it’s calculated"],\
"Роль по опыту":["Role from your experience"],\
"В офисе":["On-site"],\
"Деньги от, {currency} в месяц на руки":["Minimum pay, ",["currency"]," a month after tax"],\
"Карьера":["Career"],\
"Не сохранилось.":["Couldn’t save."],\
"Не указано":["Not added"],\
"Показывать вакансии без зарплаты":["Show jobs without a salary"],\
"Сохранить условия":["Save preferences"],\
"Увидите только вакансии, которые подходят вам по деньгам, городу и формату.":["You’ll only see jobs that match your pay, city and work format."],\
"Не удалось загрузить условия поиска.":["Couldn’t load your job preferences."],\
"Вернуть прежнее":["Undo"],\
"Загружаем условия поиска":["Loading job preferences"],\
"Сохранено. Подборка обновится":["Saved. Your job matches will update"],\
"Компании":["Companies"],\
"Например, Ладога Банк":["For example, Acme Bank"],\
"Стоп-лист":["Blocked companies"],\
"В России":["In Russia"],\
"Где работать":["Where to work"],\
"За рубежом":["Abroad"],\
"Из любой страны":["From any country"],\
"Из России":["From Russia"],\
"Найденные места":["Places found"],\
"Найти: {what}":["Find a ",["what"]],\
"Список городов и стран не загрузился.":["Couldn’t load the list of cities and countries."],\
"Страна":["Country"],\
"Страны":["Countries"],\
"Только где помогают с переездом":["Only with relocation help"],\
"Удалённо, откуда работаете":["Remote: where you work from"],\
"Не сохранилось. Значение осталось в поле — попробуйте ещё раз.":["Couldn’t save. Your value is still in the field. Try again."],\
"Редактирование: {label}":["Editing: ",["label"]],\
"География":["Location"],\
"Город, страна или удалённо":["City, country or remote"],\
"Например, Казань":["For example, Berlin"],\
"Справочник мест не загрузился. Обновите страницу.":["Couldn’t load the list of places. Refresh the page."],\
"Цель на следующий шаг":["Goal for the next step"],\
"Цель не сохранилась. Попробуйте ещё раз.":["Couldn’t save the goal. Try again."],\
"{count, plural, one {# запись о результатах из итогов недели.} few {# записи о результатах из итогов недели.} many {# записей о результатах из итогов недели.} other {# записи о результатах из итогов недели.}} Из них соберём аргументы, когда выберете цель.":[["count","plural",{"one":["#"," entry about results from your weekly reviews."],"other":["#"," entries about results from your weekly reviews."]}]," We’ll turn them into talking points once you pick a goal."],\
"{role} в «{company}»":[["role"]," at ",["company"]],\
"В дневнике пока нет записанных результатов.":["There are no results in your journal yet."],\
"Ваши результаты за год":["Your results this year"],\
"Где вы работаете сейчас?":["Where do you work now?"],\
"Дневник за год":["Your year in the journal"],\
"Другая роль":["Another role"],\
"Изменить роль":["Change role"],\
"Кем хотите стать":["What role do you want?"],\
"Мало данных, вакансий с зарплатой <b>{count}</b>":["Not enough data. Jobs with a salary: <b>",["count"],"</b>"],\
"Назвать роль":["Name a role"],\
"Например, Операционный директор":["For example, Chief Operating Officer"],\
"Не удалось загрузить цель роста.":["Couldn’t load your growth goal."],\
"Остаюсь":["Staying"],\
"Открыть дневник":["Open journal"],\
"Открыть запись":["Open entry"],\
"Открыть план":["Open the plan"],\
"Повышение":["Promotion"],\
"Прибавка":["Raise"],\
"Проверить навык":["Check skill"],\
"Роль не сохранилась. Попробуйте ещё раз.":["Couldn’t save the role. Try again."],\
"Сейчас {amount}":["Now ",["amount"]],\
"Собираем шаги к цели":["Collecting steps to your goal"],\
"Цель":["Goal"],\
"цель выбрана {day}":["goal set on ",["day"]],\
"Цель роста ставится для нынешнего места работы из дневника.":["A growth goal is for your current job in the journal."],\
"Чего хотите через год":["What do you want in a year?"],\
"Что для вас дальше в компании «{company}»?":["What’s next for you at ",["company"],"?"],\
"Шаги к цели":["Steps to your goal"],\
"Шагов к цели нет. Они берутся из плана на 90 дней и целей дневника.":["No steps yet. They come from your 90-day plan and journal goals."],\
"Добавить роль":["Add role"],\
"Добавление роли":["Adding a role"],\
"Назвать свою роль":["Name your own role"],\
"Например, руководитель проектного офиса":["For example, head of PMO"],\
"Роль «{title}» добавлена в поиск":[["title"]," added to your search"],\
"Роль не добавилась. Название осталось в поле.":["Couldn’t add the role. The name is still in the field."],\
"Роль не убралась из поиска. Попробуйте ещё раз.":["Couldn’t remove the role from your search. Try again."],\
"Своя роль":["Add a role"],\
"{count, plural, one {# вакансия профессии за 30 дней} few {# вакансии профессии за 30 дней} many {# вакансий профессии за 30 дней} other {# вакансии профессии за 30 дней}}":[["count","plural",{"one":["#"," job in this field in the last 30 days"],"other":["#"," jobs in this field in the last 30 days"]}]],\
"{owned} из {total} требований уже есть в вашем опыте.":["Your experience already covers ",["owned"]," of ",["total"]," requirements."],\
"Вакансии промежуточной роли":["Jobs for the stepping-stone role"],\
"Все {count}":["All ",["count"]],\
"Есть в {count} из {total} вакансий":["In ",["count"]," of ",["total"]," jobs"],\
"Новая роль":["New role"],\
"Одна история для письма и интервью":["One story for your cover letter and interview"],\
"Пример из вашего опыта":["An example from your experience"],\
"Рассказать":["Tell us"],\
"Сменить роль":["Change role"],\
"Сначала: {role}":["First step: ",["role"]],\
"Чего не хватает":["What’s missing"],\
"Готовы на время перехода к доходу на {range} % ниже?":["Would you accept ",["range"],"% less pay while you make the switch?"],\
"Доход при переходе":["Pay while you switch"],\
"Мало данных: вакансий с зарплатой {count}":["Not enough data. Jobs with a salary: ",["count"]],\
"Промежуточная роль":["Stepping-stone role"],\
"Сейчас":["Now"],\
"{count, plural, one {# вакансия за месяц} few {# вакансии за месяц} many {# вакансий за месяц} other {# вакансии за месяц}}":[["count","plural",{"one":["#"," job this month"],"other":["#"," jobs this month"]}]],\
"{owned} из {total} требований уже есть.":["You already meet ",["owned"]," of ",["total"]," requirements."],\
"{total, plural, one {Есть в {count} из # вакансии{whose}} other {Есть в {count} из # вакансий{whose}}}":[["total","plural",{"one":["In ",["count"]," of ","#"," job",["whose"]],"other":["In ",["count"]," of ","#"," jobs",["whose"]]}]],\
"Проверить навык: {name}":["Check skill: ",["name"]],\
"Зависит":["It depends"],\
"Ответ":["Answer"],\
"Ответ не сохранился. Попробуйте ещё раз.":["Couldn’t save your answer. Try again."],\
"Отклики в новой роли":["Applications for the new role"],\
"Открыть отклики":["Open applications"],\
"Отправлено <b>{sent}</b>, приглашений <b>{invited}</b>":["<b>",["sent"],"</b> sent, <b>",["invited"],"</b> invited to interview"],\
"Отправлено <b>{sent}</b>, приглашений пока нет":["<b>",["sent"],"</b> sent, no interview invitations yet"],\
"Вакансии профессии не прочитались.":["Couldn’t load jobs in this field."],\
"Выбрать похожую роль":["Choose a similar role"],\
"Выбрать профессию":["Choose a field"],\
"Какую профессию вы осваиваете?":["What field are you moving into?"],\
"Мало вакансий для разбора":["Too few jobs to analyze"],\
"Мало вакансий, чтобы назвать требования. Посмотрите похожую роль.":["There are too few jobs to list the requirements. Try a similar role."],\
"Назовите роль иначе, например «продакт-менеджер», а не «продакт».":["Name the role differently, such as “product manager” instead of “product”."],\
"Не удалось загрузить путь в профессию.":["Couldn’t load your path to the new field."],\
"По этой роли мало данных":["Not enough data for this role"],\
"Сменить профессию":["Change field"],\
"Собираем путь в профессию":["Building your path to the new field"],\
"{label}, {currency} в месяц":[["label"],", ",["currency"]," per month"],\
"{label}, {currency} разово":[["label"],", ",["currency"]," one-time"],\
"Не про меня":["Not for me"],\
"Раздел":["Category"],\
"Сумма не сохранилась. Попробуйте ещё раз.":["The amount was not saved. Try again."],\
"{amount} в месяц":[["amount"]," per month"],\
"Добавить расходы · <n>{missing}</n>":["Add expenses · <n>",["missing"],"</n>"],\
"Итог трат":["Spending total"],\
"Кто едет: {who}":["Who is going: ",["who"]],\
"Нужно на старте":["Needed at the start"],\
"Остаётся на жизнь":["Left to live on"],\
"Расходы":["Expenses"],\
"Траты: {countryName}":["Spending: ",["countryName"]],\
"Города России":["Cities in Russia"],\
"Другие страны":["Other countries"],\
"Куда смотреть":["Where to look"],\
"Места не сохранились. Попробуйте ещё раз.":["The places were not saved. Try again."],\
"Доход до налогов — середина вилок {sampleSize} вакансий города.{rate}":["Pay before tax is the midpoint of the pay ranges in ",["sampleSize"]," jobs in the city.",["rate"]],\
"Доход до налогов — середина вилок {sampleSize} вакансий страны.{rate}":["Pay before tax is the midpoint of the pay ranges in ",["sampleSize"]," jobs in the country.",["rate"]],\
"Зарплаты не прочитались":["Pay data did not load"],\
"Зарплаты: мало данных":["Pay: not enough data"],\
"Курс ЦБ на {date}.":["Exchange rate as of ",["date"],"."],\
"На руки":["Take-home pay"],\
"на руки {net}":["take-home ",["net"]],\
"Налоги и взносы":["Taxes and contributions"],\
"Расчёт: {name}":["Calculation: ",["name"]],\
"В другие страны":["To other countries"],\
"Внутри страны":["Within the country"],\
"Доход до налогов — середина вилок вакансий страны или города, число вакансий — у строки «Доход до налогов». Налог и взносы — по шкалам страны на текущий год. Траты по разделам вводите вы; раздел «Не про меня» в остаток не входит. Это не юридическая консультация.":["Pay before tax is the midpoint of the pay ranges in jobs in the country or city; the number of jobs is shown on the “Pay before tax” line. Tax and contributions follow the country’s scales for the current year. You enter spending by category; a category marked “Not for me” is left out of what remains. This is not legal advice."],\
"Загрузка":["Loading"],\
"Изменить места":["Change places"],\
"Компании, которые оплачивают релокацию":["Companies that pay for relocation"],\
"Не удалось посчитать страны.":["Could not calculate the countries."],\
"Смотреть компании · <n>{count}</n>":["View companies · <n>",["count"],"</n>"],\
"Считаем страну…":["Calculating the country…"],\
"Уточнить: кто едет и бюджет":["Refine: who is going and budget"],\
"Даю согласие на обработку данных о мобильности для раздела «Релокация»: видите только вы, отзыв согласия удаляет данные.":["I consent to the processing of my mobility data for the Relocation section: only you can see it, and withdrawing consent deletes the data."],\
"Детей":["Children"],\
"Кто едет":["Who is going"],\
"Не сохранилось. Попробуйте ещё раз.":["That didn’t save. Try again."],\
"Только я":["Just me"],\
"Я и партнёр":["Me and my partner"],\
"вакансий":["jobs"],\
"Не удалось загрузить роли.":["Couldn’t load roles."],\
"Отметьте роли":["Select roles"],\
"Подбираем роли":["Finding roles"],\
"Роли поиска":["Target roles"],\
"Сравнить роли":["Compare roles"],\
"Заменить роль":["Replace role"],\
"Вакансии по роли «{label}»":["Jobs for ",["label"]],\
"Вилка — по открытым вакансиям с указанной зарплатой; число вакансий с зарплатой — у каждой роли. Где таких вакансий нет, вилку не показываем.":["The range comes from open jobs with a listed salary. Each role shows how many of them have a salary. Where there are none, we don’t show a range."],\
"Ролей пока нет — добавьте опыт в профиль":["No roles yet. Add your experience to your profile"],\
"Роли по вашему опыту · {count}":["Roles from your experience · ",["count"]],\
"Роли по вашему профилю":["Roles that fit your profile"],\
"Город, деньги, формат":["City, pay, work format"],\
"Добавить опыт":["Add experience"],\
"По резюме покажем три роли с зарплатой. Если роль уже знаете, назовите её.":["Your resume gives us three roles with pay. If you already know the role, name it."],\
"Работа в другом городе или стране":["Work in another city or country"],\
"Роли появятся после опыта":["Roles appear once you add your experience"],\
"Уже открыто":["Already available"],\
"Вы ещё не подтвердили, что мы прочитали ваш опыт верно.":["You haven’t confirmed yet that we read your experience correctly."],\
"По вашему опыту роли не нашлись.":["We didn’t find roles that match your experience."],\
"Проверить профиль":["Check your profile"],\
"Ролей пока нет":["No roles yet"],\
"Ваши роли":["Your roles"],\
"Выбрать роли":["Choose roles"],\
"Подбираем роли по вашему опыту":["Finding roles that fit your experience"],\
"Роли не загрузились.":["Couldn’t load roles."],\
"Роль не выбрана":["No role selected"],\
"Роль поиска не выбрана":["No target role selected"],\
"Сменить роли":["Change roles"],\
"Запись · {time}":["Recording · ",["time"]],\
"Надиктовать":["Dictate"],\
"Нет доступа к микрофону":["No microphone access"],\
"Нет доступа к микрофону. Разрешите его или напишите ответ.":["Microphone access is off. Allow it or type your answer."],\
"Остановить запись":["Stop recording"],\
"Расшифровываем…":["Transcribing…"],\
"Добавить в профиль · {count}":["Add to profile · ",["count"]],\
"Пропустить":["Skip"],\
"Что добавить в профиль":["What to add to your profile"],\
"Добавлено в профиль · {count}":["Added to profile · ",["count"]],\
"Загружаем кейс":["Loading the case"],\
"Загружаем проверку":["Loading the skill check"],\
"Не удалось загрузить проверку навыков.":["Couldn’t load the skill check."],\
"Не удалось перейти к кейсам.":["Couldn’t move on to the cases."],\
"Вопрос {number} из {total}":["Question ",["number"]," of ",["total"]],\
"Завершить и посмотреть итог":["Finish and see results"],\
"К ролям":["Back to roles"],\
"Навыки видны работодателям в резюме.":["Employers see these skills in your resume."],\
"Навыки роли · {count}":["Skills for this role · ",["count"]],\
"Не отправилось. Попробуйте ещё раз.":["Couldn’t send. Try again."],\
"Ответ видите только вы. В опыт попадёт только итог проверки.":["Only you can see your answer. Your profile gets only the result of the check."],\
"Оцениваем ответ":["Evaluating your answer"],\
"Оценим ответ по пунктам:":["What we look at in your answer:"],\
"Оценим ответ по трём пунктам:":["We look at three things in your answer:"],\
"Подтвердить «{skill}»":["Confirm ",["skill"]],\
"подтверждено":["confirmed"],\
"Проверить «{name}»":["Check ",["name"]],\
"Проверить ответ":["Check my answer"],\
"Проверка по желанию. Вакансии и отклики открыты и без неё.":["The check is optional. You can see jobs and apply without it."],\
"Проверка роли пройдена":["Skill check for the role complete"],\
"Продолжить позже":["Continue later"],\
"Пройти ещё раз":["Try again"],\
"Следующий вопрос":["Next question"],\
"Ещё":["More"],\
"Оценка не получилась.":["Couldn’t evaluate your answer."],\
"Оценка не получилась":["Couldn’t evaluate your answer"],\
"Исправить оценку":["Correct the evaluation"],\
"Не согласны с оценкой?":["Disagree with the evaluation?"],\
"Ответ отправлен на пересмотр. Итог придёт сюда":["Your answer was sent for review. The result will appear here"],\
"Отправить на пересмотр":["Send for review"],\
"Оценка верна?":["Is the evaluation right?"],\
"Результат по критериям":["Results by criterion"],\
"Что оценка упустила":["What the evaluation missed"],\
"Выбрать другую роль":["Choose another role"],\
"Выбрать роль":["Choose a role"],\
"Готовим первый вопрос":["Preparing the first question"],\
"Для этой роли нет проверки":["There’s no skill check for this role"],\
"Начать проверку":["Start the check"],\
"По роли «{label}» в вакансиях мало требований для проверки.":["Jobs for ",["label"]," list too few requirements for a check."],\
"Проверка навыков роли «{title}»":["Skill check for ",["title"]],\
"Проверка не началась. Попробуйте ещё раз.":["The check didn’t start. Try again."],\
"Сначала выберите роль поиска":["Choose a target role first"],\
"Сначала выберите роль поиска.":["Choose a target role first."],\
"Считаем вакансии роли…":["Counting jobs for the role…"],\
"Требования роли «{label}» ещё собираются из вакансий.":["We’re still collecting requirements for ",["label"]," from job ads."],\
"Требования роли ещё собираются":["We’re still collecting requirements for the role"],\
"Дальше без изменений":["Continue without changes"],\
"Не сохранилось. Отметки остались — попробуйте ещё раз.":["Couldn’t save. Your selection is still here. Try again."],\
"Не удалось собрать факты из ответов":["Couldn’t collect facts from your answers"],\
"Перейти к кейсам":["Go to the cases"],\
"Факты из ответов":["Facts from your answers"],\
"Где у вас есть право на работу":["Where you have the right to work"],\
"Больше вакансий":["More jobs"],\
"Выше зарплата":["Higher pay"],\
"{salary} на руки":[["salary"]," after tax"],\
"Введите сумму цифрами":["Enter the amount in digits"],\
"Введите сумму цифрами, например 250 000":["Enter the amount in digits, such as 250,000"],\
"офис":["on-site"],\
"Слишком большая сумма":["The amount is too large"],\
"Слишком большая сумма. Проверьте число нулей":["The amount is too large. Check the number of zeros"],\
"Сохранено · подборка обновится":["Saved · your job matches will update"],\
"Указать":["Add"],\
"Условия не заданы":["No preferences set"],\
"{count, plural, one {# вакансия с указанной зарплатой.} few {# вакансии с указанной зарплатой.} many {# вакансий с указанной зарплатой.} other {# вакансии с указанной зарплатой.}}":[["count","plural",{"one":["#"," job with a listed salary."],"other":["#"," jobs with a listed salary."]}]],\
"Аргументы к разговору о переходе":["What to say about changing roles"],\
"Аргументы к разговору о повышении":["What to say about a promotion"],\
"Аргументы к разговору о прибавке":["What to say about a raise"],\
"Другая роль в компании «{company}»":["A different role at ",["company"]],\
"Другая роль внутри компании":["A different role at the same company"],\
"не начато":["not started"],\
"Остаюсь в компании «{company}»":["Staying at ",["company"]],\
"Повышение в должности":["A promotion"],\
"Повышение в компании «{company}»":["Promotion at ",["company"]],\
"Пока остаюсь как есть":["I’m staying put for now"],\
"Прибавка в компании «{company}»":["Raise at ",["company"]],\
"Прибавка в той же роли":["A raise in the same role"],\
"сделано":["done"],\
"Цель выбрана {day}.":["Goal set on ",["day"],"."],\
"{min}–{max} тыс. ₽":["₽",["min"],"–",["max"],"K"],\
"{missing, plural, one {Не хватает # навыка и одной истории.} other {Не хватает # навыков и одной истории.}}":[["missing","plural",{"one":["You’re missing ","#"," skill and one story."],"other":["You’re missing ","#"," skills and one story."]}]],\
"{owned} из {total, plural, one {# требования} other {# требований}}":[["owned"]," of ",["total","plural",{"one":["#"," requirement"],"other":["#"," requirements"]}]],\
"Не хватает одной истории.":["You’re missing one story."],\
"от {low} % до {high} % больше, чем сейчас":[["low"],"% to ",["high"],"% more than now"],\
"от {low} % до {high} % меньше, чем сейчас":[["low"],"% to ",["high"],"% less than now"],\
"от {low} % меньше до {high} % больше, чем сейчас":["from ",["low"],"% less to ",["high"],"% more than now"],\
"Проверка навыков {genitive}":["Skill check for ",["genitive"]],\
"Проверка навыков профессии":["Skill check for the new field"],\
"Путь в {toBecome}":["Your path to ",["toBecome"]],\
"Путь в профессию «{target}»":["Your path to ",["target"]],\
"Что уже есть для {genitive}":["What you already have for ",["genitive"]],\
"Что уже есть для новой профессии":["What you already have for the new field"],\
"{children, plural, one {# ребёнок} few {# ребёнка} many {# детей} other {# ребёнка}}":[["children","plural",{"one":["#"," child"],"other":["#"," children"]}]],\
"вы и {kids}":["you and ",["kids"]],\
"вы и партнёр":["you and your partner"],\
"вы, партнёр и {kids}":["you, your partner and ",["kids"]],\
"Дети и учёба":["Children and education"],\
"Еда и быт":["Food and household"],\
"Жильё":["Housing"],\
"Залог за жильё":["Housing deposit"],\
"Здоровье":["Health"],\
"Коммунальные":["Utilities"],\
"Переезд, разово":["Moving, one-time"],\
"Прочее":["Other"],\
"только вы":["just you"],\
"Транспорт":["Transport"],\
"{cities}, куда можно уехать":[["cities"]," you can move to"],\
"{count, plural, one {# город России} few {# города России} many {# городов России} other {# города России}}":[["count","plural",{"one":["#"," city in Russia"],"other":["#"," cities in Russia"]}]],\
"{count, plural, one {# место} few {# места} many {# мест} other {# места}}":[["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"{count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["count","plural",{"one":["#"," country"],"other":["#"," countries"]}]],\
"{countries}, куда можно уехать":[["countries"]," you can move to"],\
"{places}, куда можно уехать: {countries} и {cities}":[["places"]," you can move to: ",["countries"]," and ",["cities"]],\
"{total} {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["total"]," ",["count","plural",{"one":["job"],"other":["jobs"]}]],\
"без визы":["no visa needed"],\
"виза для поиска работы":["job-seeker visa"],\
"Вилка в городе: {low}–{high} тыс. ₽":["Pay range in the city: ₽",["low"],"k–",["high"],"k"],\
"въезд без визы":["visa-free entry"],\
"Доход до налогов":["Pay before tax"],\
"Налог на доход":["Income tax"],\
"Права работать нет":["No right to work"],\
"Право работать: есть · {mode}":["Right to work: yes · ",["mode"]],\
"Право работать: есть · без визы":["Right to work: yes · no visa needed"],\
"Право работать: неизвестно · виза не проверена":["Right to work: unknown · visa not checked"],\
"Право работать: с условиями · {mode}":["Right to work: with conditions · ",["mode"]],\
"работа по найму на месте":["local employment"],\
"релокация от работодателя":["employer relocation"],\
"удалённая работа из страны":["remote work from the country"],\
"National Insurance: 2% свыше £50 270":["National Insurance: 2% above £50,270"],\
"National Insurance: 8% от £12 570 до £50 270":["National Insurance: 8% from £12,570 to £50,270"],\
"Взнос в систему здравоохранения GeSY":["GeSY healthcare contribution"],\
"Взнос в фонд страхования военнослужащих":["Contribution to the servicemen’s insurance fund"],\
"Взносы на медицинское страхование":["Health insurance contributions"],\
"Гербовый сбор":["Stamp duty"],\
"Медицинское страхование":["Health insurance"],\
"Надбавка по уходу для бездетных":["Care insurance surcharge for childless employees"],\
"Накопительная пенсионная схема работника":["Employee funded pension scheme"],\
"Накопительная пенсия: 10% сверх 500 000 ֏":["Funded pension: 10% above 500 000 ֏"],\
"Накопительная пенсия: 5% до 500 000 ֏":["Funded pension: 5% up to 500 000 ֏"],\
"Обязательные пенсионные взносы":["Mandatory pension contributions"],\
"Пенсионное и инвалидное страхование":["Pension and disability insurance"],\
"Пенсионное страхование":["Pension insurance"],\
"Социальное страхование":["Social insurance"],\
"Социальное страхование (SGK)":["Social insurance (SGK)"],\
"Страхование от безработицы":["Unemployment insurance"],\
"Страхование по уходу":["Long-term care insurance"],\
"{count, plural, one {Выбрано # роль} few {Выбрано # роли} many {Выбрано # ролей} other {Выбрано # роли}}":[["count","plural",{"one":["#"," role selected"],"other":["#"," roles selected"]}]],\
"{count, plural, one {Ещё # роль по вашему профилю} few {Ещё # роли по вашему профилю} many {Ещё # ролей по вашему профилю} other {Ещё # роли по вашему профилю}}":[["count","plural",{"one":["#"," more role that fits your profile"],"other":["#"," more roles that fit your profile"]}]],\
"{count, plural, one {Ещё # роль} few {Ещё # роли} many {Ещё # ролей} other {Ещё # роли}}":[["count","plural",{"one":["#"," more role"],"other":["#"," more roles"]}]],\
"Все роли на Pro":["All roles with Pro"],\
"Другие роли на Standard":["More roles with Standard"],\
"Роли не сохранились. Отметки остались — попробуйте ещё раз.":["Couldn’t save the roles. Your selection is still here. Try again."],\
"Роли не сохранились. Отметки остались.":["Couldn’t save the roles. Your selection is still here."],\
"{count, plural, one {# вопрос по роли.} few {# вопроса по роли.} many {# вопросов по роли.} other {# вопроса по роли.}}":[["count","plural",{"one":["#"," question about the role."],"other":["#"," questions about the role."]}]],\
"{first} и ещё {more}":[["first"]," and ",["more"]," more"],\
"Вопросы по роли.":["Questions about the role."],\
"вы добавили":["added by you"],\
"не начата":["not started"],\
"по вашему опыту":["from your experience"],\
"пройдена":["completed"],\
"пройдена · {confirmed} из {total}":["completed · ",["confirmed"]," of ",["total"]],\
"роль поиска":["target role"],\
"{done, plural, =1 {Раскрыт # пункт из {total}} one {Раскрыто # пункт из {total}} few {Раскрыто # пункта из {total}} many {Раскрыто # пунктов из {total}} other {Раскрыто # пункта из {total}}}":[["done","plural",{"one":["#"," of ",["total"]," points covered"],"other":["#"," of ",["total"]," points covered"]}]],\
"{total, plural, one {Раскрыты все # пункт} few {Раскрыты все # пункта} many {Раскрыты все # пунктов} other {Раскрыты все # пункта}}":[["total","plural",{"one":["The point is covered"],"other":["All ","#"," points covered"]}]],\
"Не подтверждено":["Not confirmed"],\
"Не подтверждено: {reason}":["Not confirmed: ",["reason"]],\
"Не проверяли":["Not checked yet"],\
"Не хватило: {head} и {last}.":["Missing: ",["head"]," and ",["last"],"."],\
"Не хватило: {last}.":["Missing: ",["last"],"."],\
"О вашем опыте":["About your experience"],\
"Ответ засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Answer accepted: ",["done"]," of ",["total","plural",{"one":["#"," point"],"other":["#"," points"]}]],\
"Ответ не засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Answer not accepted: ",["done"]," of ",["total","plural",{"one":["#"," point"],"other":["#"," points"]}]],\
"Подтверждено {confirmed, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}} из {total}":[["confirmed"]," of ",["total","plural",{"one":["#"," skill"],"other":["#"," skills"]}]," confirmed"],\
"Пункты не раскрыты":["No points covered"],\
"Искать в {count} ролях":["Search ",["count"]," roles"],\
"Искать в роли {role}":["Search for ",["role"]],\
"Все компании":["All companies"],\
"Хочу в компанию":["Target companies"],\
"Без имени":["No name"],\
"Знакомых в компании не нашли":["No contacts found at the company"],\
"имя скрыто":["name hidden"],\
"Ищем знакомых в компании…":["Looking for contacts at the company…"],\
"круг {circle}":["degree ",["circle"]],\
"Круг 1 — вы знакомы, круг 2 — вас может представить общий контакт, круг 3 — холодный отклик.":["1st degree: you know each other. 2nd degree: someone you know can introduce you. 3rd degree: a cold message."],\
"Люди компании из вашей сети":["People at the company from your network"],\
"Найти рекрутера":["Find a recruiter"],\
"Написать знакомому":["Message someone you know"],\
"Не удалось загрузить людей компании":["Could not load the company’s people"],\
"Откликнуться на вакансию":["Apply to a job"],\
"Попросить представить":["Ask for an introduction"],\
"Участник платформы":["Platform member"],\
"Холодный отклик":["Cold application"],\
"Что значат круги":["What the degrees mean"],\
"В списке «Хочу»":["In your target companies"],\
"Загружаем компанию":["Loading the company"],\
"К списку компаний":["Back to companies"],\
"Компания не загрузилась.":["The company did not load."],\
"Не удалось сохранить отметку":["Could not save the mark"],\
"О компании":["About the company"],\
"Подходящих вакансий в этой компании нет":["No matching jobs at this company"],\
"У неё нет вакансий по вашим ролям и условиям.":["It has no jobs matching your roles and preferences."],\
"Вакансии по вашим ролям · <n>{total}</n>":["Jobs for your roles · <n>",["total"],"</n>"],\
"Другие вакансии компании · {total}":["Other jobs at the company · ",["total"]],\
"Не удалось загрузить. Нажмите ещё раз.":["Couldn\'t load. Try again."],\
"Подходящих вакансий сейчас нет":["No matching jobs right now"],\
"Показать ещё {step}":["Show ",["step"]," more"],\
"Совпадение требований вакансии с подтверждённым опытом профиля.":["How well the job’s requirements match the confirmed experience in your profile."],\
"Отметку не удалось отменить.":["Could not undo the mark."],\
"Отмечено: письмо {to} отправлено":["Marked: message to ",["to"]," sent"],\
"Отмечено: письмо отправлено":["Marked: message sent"],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}} в подборке":[["count","plural",{"one":["company"],"other":["companies"]}]," in your matches"],\
"Город: {location}":["City: ",["location"]],\
"Интервью":["Interviews"],\
"Ответили":["Replied"],\
"Отказ":["Rejected"],\
"Отрасль: {industry}":["Industry: ",["industry"]],\
"Оффер":["Offer"],\
"Сохранена":["Saved"],\
"Быстрые фильтры":["Quick filters"],\
"В подборке пока нет компаний":["No companies in your matches yet"],\
"В этом городе компаний с релокацией не нашли":["No companies with relocation help found in this city"],\
"Вакансий по вашим ролям":["Jobs for your roles"],\
"ещё {count} в этой порции":[["count"]," more in this batch"],\
"Загружаем компании…":["Loading companies…"],\
"Знакомые":["Contacts"],\
"Компании в подборке":["Companies in your matches"],\
"Компании подборки":["Companies in your matches"],\
"Компании с релокацией":["Companies with relocation help"],\
"Компаний с релокацией в подборке не нашли":["No companies with relocation help found in your matches"],\
"Не удалось загрузить компании":["Could not load companies"],\
"Не удалось сохранить отметку: {name}":["Could not save the mark: ",["name"]],\
"Поиск среди {all}":["Search ",["all"]],\
"Поиск среди {all} компаний":["Search ",["all"]," companies"],\
"Поиск среди компаний":["Search companies"],\
"Показать ещё {step} · осталось <n>{left}</n>":["Show ",["step"]," more · <n>",["left"],"</n> left"],\
"Посмотреть удалённую работу":["See remote jobs"],\
"Сортировка":["Sort"],\
"Таких компаний в подборке нет":["No such companies in your matches"],\
"в сети":["in your network"],\
"нет знакомых":["no contacts"],\
"Хочу":["Target"],\
"Хочу в компанию: {name}":["Add to target companies: ",["name"]],\
"Выбранные фильтры":["Selected filters"],\
"Любой город":["Any city"],\
"Показать компании":["Show companies"],\
"Помогают с релокацией":["Help with relocation"],\
"Сбросить":["Reset"],\
"Сбросить всё":["Reset all"],\
"Убрать: {label}":["Remove: ",["label"]],\
"Фильтры · {count}":["Filters · ",["count"]],\
"Есть контакты в сети":["Has contacts in your network"],\
"По алфавиту":["Alphabetical"],\
"По вакансиям":["By jobs"],\
"По контактам в сети":["By contacts in your network"],\
"Рекрутер известен":["Recruiter known"],\
"{name} в списке «Хочу»":[["name"]," added to target companies"],\
"{name} убрана из «Хочу»":[["name"]," removed from target companies"],\
"Не удалось сохранить отметку «Хочу».":["Could not save the target company mark."],\
"Новые вакансии по вашим ролям появятся здесь.":["New jobs for your roles will appear here."],\
"{count} в связях":[["count"]," in connections"],\
"В этом городе компаний с переездом не нашли":["No companies that help with moving found in this city"],\
"где больше вакансий":["most jobs"],\
"где больше связей":["most connections"],\
"Есть мои связи":["I have connections"],\
"Загружаем компании":["Loading companies"],\
"Загрузить ещё {step}":["Load ",["step"]," more"],\
"Изменить роли":["Change roles"],\
"Компании появятся вместе с вакансиями по вашим ролям":["Companies will appear along with jobs for your roles"],\
"Компаний, которые помогают с переездом, не нашли":["No companies that help with moving found"],\
"Не удалось загрузить компании.":["Could not load companies."],\
"Не удалось загрузить следующие {step}.":["Could not load the next ",["step"],"."],\
"нет связей":["no connections"],\
"Открыть: {name}":["Open: ",["name"]],\
"по алфавиту":["alphabetical"],\
"поиск":["search"],\
"Показано {shown} из {total}":["Showing ",["shown"]," of ",["total"]],\
"Помогают с переездом":["Help with moving"],\
"Порядок":["Sort order"],\
"с вакансиями по вашим ролям":["with jobs for your roles"],\
"Сначала":["Sort by"],\
"Снять все фильтры":["Clear all filters"],\
"Снять: {label}":["Remove: ",["label"]],\
"Фильтры компаний":["Company filters"],\
"Показать {count} {companyWord}":["Show ",["count"]," ",["companyWord"]],\
"Показывать":["Show"],\
"{circle} круг":[["circle","selectordinal",{"one":["#","st"],"two":["#","nd"],"few":["#","rd"],"other":["#","th"]}]," degree"],\
"1 круг — вы знакомы; 2 круг — знакомый вашего знакомого; 3 круг — знакомый через двоих":["1st degree: you know them; 2nd: a friend of a contact; 3rd: through two people"],\
"Имя скрыто":["Name hidden"],\
"Ищем знакомых в компании":["Looking for contacts at the company"],\
"круги знакомства":["degrees of connection"],\
"Люди не загрузились.":["People did not load."],\
"Можно откликнуться напрямую.":["You can apply directly."],\
"Мои связи в компании":["My connections at the company"],\
"Написать рекрутеру":["Message the recruiter"],\
"Что значат круги: {circles}":["What the degrees mean: ",["circles"]],\
"Написать {name}":["Message ",["name"]],\
"Я написал":["I messaged"],\
"Я написал {name}":["I messaged ",["name"]],\
"Все разговоры":["All chats"],\
"Записи на проверку":["Entries to review"],\
"ИИ-консультант · Резюме":["AI coach · Resume"],\
"К разговору":["Back to chat"],\
"Новый разговор":["New chat"],\
"Новый разговор не начался":["The new chat didn’t start"],\
"Ваш вопрос ИИ-консультанту":["Your question for the AI coach"],\
"Диалог заполнен":["This chat is full"],\
"до <num>{date}</num>":["until <num>",["date"],"</num>"],\
"Лимит диалогов исчерпан":["Chat limit reached"],\
"Начать новый":["Start a new one"],\
"обновится <num>{date}</num>":["resets <num>",["date"],"</num>"],\
"Ответ не пришёл":["No reply came"],\
"Разговор не загрузился":["The chat didn’t load"],\
"Спросите своими словами":["Ask in your own words"],\
"Записано в профиль: {statement}":["Added to your profile: ",["statement"]],\
"Записать в профиль: {statement}":["Add to your profile: ",["statement"]],\
"Запись в профиль":["Profile entry"],\
"Запись в профиль, нужно ваше решение":["Profile entry, needs your decision"],\
"Не нужно":["Not needed"],\
"Открыть в профиле":["Open in profile"],\
"Было":["Before"],\
"Отклонить":["Reject"],\
"Показать, что было":["Show the original"],\
"Правка не применилась":["The edit wasn’t applied"],\
"Правка резюме: {place}":["Resume edit: ",["place"]],\
"Применено":["Applied"],\
"Станет":["After"],\
"Начать":["Start"],\
"Продолжить разговор":["Continue chat"],\
"Разговор не продолжился":["The chat didn’t resume"],\
"Разговоров пока нет":["No chats yet"],\
"Разговоры не загрузились":["The chats didn’t load"],\
"Разговоры, последние сверху":["Chats, newest first"],\
"consultant.package.toProfile":["View profile"],\
"Внесено: {count}":["Added: ",["count"]],\
"Внести в профиль":["Add to profile"],\
"Готовлю правки профиля":["Preparing profile edits"],\
"Не внеслось":["Not added"],\
"Не удалось подготовить правки":["Could not prepare the edits"],\
"Правка профиля":["Profile edit"],\
"Правки отменены":["Edits cancelled"],\
"Правки профиля · {count}":["Profile edits · ",["count"]],\
"Исправить: {text}":["Edit: ",["text"]],\
"«{statement}» — из беседы {day}, запись вы подтвердили: «Верно».":["“",["statement"],"” — from the chat on ",["day"],"; you confirmed the entry: “Yes”."],\
"«{statement}» — из беседы {day}.":["“",["statement"],"” — from the chat on ",["day"],"."],\
"«{statement}» — из беседы, запись вы подтвердили: «Верно».":["“",["statement"],"” — from the chat; you confirmed the entry: “Yes”."],\
"«{statement}» — из беседы.":["“",["statement"],"” — from the chat."],\
"«{statement}».":["“",["statement"],"”."],\
"{place} · первая строка":[["place"]," · first line"],\
"Не получилось подготовить правку":["Couldn’t prepare the edit"],\
"Новая строка: «{place}».":["New line: “",["place"],"”."],\
"Новая строка.":["New line."],\
"Попробовать ещё раз":["Try again"],\
"Причина правки":["Why this edit"],\
"Готовлю другой вариант…":["Preparing another version…"],\
"{shown} из {total}":[["shown"]," of ",["total"]],\
"Все записи проверены":["All entries reviewed"],\
"Записи не загрузились":["Entries didn’t load"],\
"Показать ещё {count}":["Show ",["count"]," more"],\
"ИИ-консультант":["AI coach"],\
"{count, plural, one {# запись ждёт проверки} few {# записи ждут проверки} many {# записей ждут проверки} other {# записи ждут проверки}}":[["count","plural",{"one":["#"," entry is waiting for review"],"other":["#"," entries are waiting for review"]}]],\
"{left, plural, one {Остался # диалог} few {Осталось # диалога} many {Осталось # диалогов} other {Осталось # диалога}}":[["left","plural",{"one":["#"," chat left"],"other":["#"," chats left"]}]],\
"Вчера, {time}":["Yesterday, ",["time"]],\
"ИИ-консультант · {stage}":["AI coach · ",["stage"]],\
"Разговор без темы":["Chat without a topic"],\
"Сегодня":["Today"],\
"Сегодня, {time}":["Today, ",["time"]],\
"{group} · инструменты":[["group"]," · tools"],\
"{group} · команда":[["group"]," · team"],\
"{group} · новое место":[["group"]," · new job"],\
"{group} · результаты":[["group"]," · results"],\
"{group} · убрать":[["group"]," · remove"],\
"{named} и ещё {count}":[["named"]," and ",["count"]," more"],\
"В «О себе» больше нет места, туда не вошло: {left}. Сократите раздел и напишите мне об этом ещё раз.":["Your About section is full, so this didn’t fit: ",["left"],". Shorten the section and tell me about it again."],\
"В карточке больше нет места, в неё не вошло: {left}. Внесите эти правки и напишите мне об остальном ещё раз.":["This card is full, so this didn’t fit: ",["left"],". Add these edits to your profile and tell me about the rest again."],\
"В описании проекта «{group}» больше нет места, туда не вошло: {left}. Сократите описание и напишите мне об этом ещё раз.":["The description of “",["group"],"” is full, so this didn’t fit: ",["left"],". Shorten it and tell me about it again."],\
"Не внесено: «{asked}». Должность, название и даты места работы исправьте в «Профиле», в разделе «Опыт».":["Not applied: “",["asked"],"”. Edit the job title, company name and dates in “Profile” under “Experience”."],\
"Не внесено: «{asked}». Исправьте это в «Профиле».":["Not applied: “",["asked"],"”. Edit this in “Profile”."],\
"Пожелания":["Preferences"],\
"ИИ-консультант печатает":["The AI coach is typing"],\
"Открыть «Карьеру»":["Open Career"],\
"Открыть вакансии":["Open jobs"],\
"{now} — из ваших записей":[["now"],", from your entries"],\
"Из записи {longDate}: «{quote}».":["From your entry on ",["longDate"],": “",["quote"],"”."],\
"Откуда {now}":["Where ",["now"]," comes from"],\
"Подставить {now} в «Сейчас»?":["Use ",["now"]," as the current value?"],\
"{date} · срок цели «{title}»":[["date"]," · “",["title"],"” is due"],\
"Ближайшее":["Next up"],\
"Загружаем записи":["Loading entries"],\
"Записей такого типа пока нет.":["No entries of this type yet."],\
"Не удалось загрузить":["Couldn’t load"],\
"Подготовить цели":["Prepare goals"],\
"Фильтр по типу записи":["Filter by entry type"],\
"Адаптация":["Onboarding"],\
"день {number}":["day ",["number"]],\
"Добавить план":["Add a plan"],\
"Задать цель":["Set a goal"],\
"Начать с плана адаптации":["Start with an onboarding plan"],\
"Первая запись":["First entry"],\
"Первый рабочий день. С чего начнём дневник?":["It’s your first day. How do you want to start the journal?"],\
"С чего начнём дневник?":["How do you want to start the journal?"],\
"Цели":["Goals"],\
"Без цели":["No goal"],\
"Запись":["Entry"],\
"Запись не сохранилась":["The entry wasn’t saved"],\
"Изменить запись":["Edit entry"],\
"Тип":["Type"],\
"Тип записи":["Entry type"],\
"Запись не удалилась":["The entry wasn’t deleted"],\
"{who} · до {date}":[["who"]," · by ",["date"]],\
"Загружаем цель":["Loading the goal"],\
"Как считается":["How this is calculated"],\
"не внесено":["not entered"],\
"Показатели рядом":["Related metrics"],\
"Почему отстаёт":["Why it’s behind"],\
"Такой цели нет: возможно, её удалили.":["We can’t find this goal. It may have been deleted."],\
"Цели и показатели":["Goals and metrics"],\
"Цель не загрузилась":["The goal didn’t load"],\
"Записи по цели · {count}":["Entries for this goal · ",["count"]],\
"Горизонт":["Period"],\
"Изменить цель":["Edit goal"],\
"Коротко, для заголовка":["Short name for the heading"],\
"Кто поставил":["Set by"],\
"Название":["Name"],\
"Например: найм":["For example: hiring"],\
"Например: сократить простой судна":["For example: cut vessel idle time"],\
"Новая цель":["New goal"],\
"Сохранить цель":["Save goal"],\
"Цель добавлена":["Goal added"],\
"Цель не сохранилась":["The goal wasn’t saved"],\
"Цель сохранена":["Goal saved"],\
"Дата":["Date"],\
"Загружаем замеры":["Loading measurements"],\
"Замеры · {count}":["History · ",["count"]],\
"Замеры не загрузились":["Measurements didn’t load"],\
"Значение":["Value"],\
"История замеров":["Measurement history"],\
"Комментарий":["Comment"],\
"diary.moveToResults":["Move"],\
"Внести":["Add"],\
"Достигнута, перенесём в Итоги и профиль":["Achieved. Move it to Results and your profile"],\
"В архив":["Archive"],\
"Вернуть из архива":["Restore from archive"],\
"Ещё действия: цель":["More actions: goal"],\
"Например: отменена директором, банк меняет платформу":["For example: canceled by the director, the bank is changing platforms"],\
"Почему":["Reason"],\
"Убрать цель в архив?":["Archive this goal?"],\
"Цель в архиве":["Goal archived"],\
"Цель не вернулась":["The goal wasn’t restored"],\
"Задача не добавилась, повторите":["The task wasn’t added. Try again"],\
"Задач по цели нет.":["This goal has no tasks."],\
"Задачи":["Tasks"],\
"Задачи не загрузились":["Tasks didn’t load"],\
"Отметка не сохранилась, повторите":["Your change wasn’t saved. Try again"],\
"Выберите место работы":["Choose a job"],\
"Напишите строку для профиля":["Enter a line for your profile"],\
"Строка в «Моём опыте»: {title}":["Line in “My experience”: ",["title"]],\
"Строка в профиль":["Add a line to your profile"],\
"Строка не добавилась. Повторите.":["The line wasn’t added. Try again."],\
"Добавить цель":["Add a goal"],\
"Ещё действия: цели":["More actions: goals"],\
"Загрузить KPI":["Upload KPIs"],\
"встреча":["meeting"],\
"встреча: {personName}":["meeting: ",["personName"]],\
"Подготовить встречу":["Prepare for the meeting"],\
"% от плана":["% of plan"],\
"Архив · {count}":["Archive · ",["count"]],\
"Выполнить план квартала":["Meet the quarterly plan"],\
"Горизонт целей":["Goal period"],\
"дней от начала до результата":["days from start to result"],\
"Загружаем примеры":["Loading examples"],\
"Загружаем цели":["Loading goals"],\
"закрыто по плану найма":["filled under the hiring plan"],\
"Закрыть вакансии в команду":["Fill the open jobs on the team"],\
"Значения вносите вы: в итоге недели или в карточке цели; рядом — дата замера. «Отстаёт» — если по последнему замеру цель не успевает к сроку при равномерном темпе.":["You enter the values in the weekly summary or on the goal’s page, and the date is shown next to each one. A goal is “behind” when, at a steady pace, it won’t reach the target by the due date."],\
"Какие у вас цели на этот квартал?":["What are your goals for this quarter?"],\
"Какие цели в роли «{label}» в первом квартале?":["What are your first-quarter goals as ",["label"],"?"],\
"На этот срок целей нет.":["No goals for this period."],\
"Откуда цифры":["Where the numbers come from"],\
"Почему в архиве":["Why it’s archived"],\
"Пример":["Example"],\
"Пример для роли «{label}»":["Example for ",["label"]],\
"Пример целей":["Example goals"],\
"Пример целей для роли":["Example goals for the role"],\
"Разобрать {name}":["Review ",["name"]],\
"Сократить срок ключевого процесса":["Shorten a key process"],\
"Цели не загрузились":["Goals didn’t load"],\
"Цели обычно ставит руководитель. Спросите на первой встрече, как будет измеряться успех к 90-му дню.":["Your manager usually sets the goals. At your first meeting, ask how success will be measured by day 90."],\
"diary.target":["Target"],\
"Например: оборот, часов":["For example: turnaround, hours"],\
"Показатели · {count} из {max}":["Metrics · ",["count"]," of ",["max"]],\
"Показатель":["Metric"],\
"diary.period":["Period"],\
"Важность, %":["Weight, %"],\
"Верно: {name}":["Correct: ",["name"]],\
"Загрузить заново":["Upload again"],\
"Откуда показатели":["Where the metrics come from"],\
"показатель":["metric"],\
"Проверьте, как мы поняли":["Check what we understood"],\
"Добавлено целей: {count}":["Goals added: ",["count"]],\
"Загружаем показатели":["Loading metrics"],\
"Показателей: {count}.":["Metrics: ",["count"],"."],\
"Показатели не загрузились":["Metrics didn’t load"],\
"Принять {chosen}":["Accept ",["chosen"]],\
"Цели не добавились":["The goals weren’t added"],\
"Загруженный {what} удалён":["Uploaded ",["what"]," deleted"],\
"Не удалилось":["It wasn’t deleted"],\
"Строки на проверке и принятые цели останутся.":["Rows under review and accepted goals will stay."],\
"текст":["text"],\
"Удалить загруженный {what}":["Delete the uploaded ",["what"]],\
"Удалить загруженный {what}?":["Delete the uploaded ",["what"],"?"],\
"файл":["file"],\
"diary.correct":["Correct"],\
"diary.nextQuarterLower":["next quarter"],\
"diary.review":["Review"],\
"Важность":["Weight"],\
"Важность, %: {name}":["Weight, %: ",["name"]],\
"вы":["you"],\
"год":["year"],\
"квартал":["quarter"],\
"команда":["team"],\
"Кто поставил: {name}":["Set by: ",["name"]],\
"Показатели из KPI":["Metrics from your KPIs"],\
"Показатель: {name}":["Metric: ",["name"]],\
"руководитель":["manager"],\
"Срок: {name}":["Period: ",["name"]],\
"Цель: {name}":["Target: ",["name"]],\
"diary.readKpi":["Turn into goals"],\
"Берём только то, что написано: показатель, цель, срок, вес и кто поставил. Файл хранится зашифрованным, удалить его можно на проверке.":["We take only what’s written: the metric, target, due date, weight and who set it. The file is stored encrypted, and you can delete it on the review screen."],\
"Ввести вручную":["Enter manually"],\
"Вставьте текст KPI или выберите файл":["Paste your KPI text or choose a file"],\
"Загрузите KPI":["Upload your KPIs"],\
"Загрузите KPI, разберём на цели":["Upload your KPIs and we’ll turn them into goals"],\
"Загрузить другой файл":["Upload another file"],\
"Например: релиз — не дольше недели к концу января, вес 30 %":["For example: release in a week or less by the end of January, 30% weight"],\
"Не нашли показатели":["We didn’t find any metrics"],\
"Не получилось прочитать файл":["We couldn’t read the file"],\
"Не получилось разобрать":["We couldn’t process it"],\
"Разбираем KPI":["Processing your KPIs"],\
"Текст":["Text"],\
"Файл больше 4 МБ":["The file is larger than 4 MB"],\
"Файл таблицы":["Spreadsheet file"],\
"Фото слайда":["Photo of a slide"],\
"Введите число":["Enter a number"],\
"да или нет":["yes or no"],\
"День замера":["Date measured"],\
"Замер не сохранился. Повторите.":["The measurement wasn’t saved. Try again."],\
"Например: 12 откликов, 3 интервью":["For example: 12 applications, 3 interviews"],\
"Сохранить замер":["Save measurement"],\
"Быстрая запись":["Quick entry"],\
"Записать":["Add entry"],\
"Новая запись":["New entry"],\
"Остановить диктовку":["Stop dictation"],\
"Что произошло?":["What happened?"],\
"В профиле нет мест работы":["Your profile has no jobs yet"],\
"Загружаем места работы":["Loading your jobs"],\
"Места работы не загрузились":["Your jobs didn’t load"],\
"Место работы":["Work experience"],\
"Например: убрали очередь":["For example: we cleared the queue"],\
"Убрать из итога":["Remove from the summary"],\
"Что ещё получилось":["What else went well"],\
"Что получилось":["What went well"],\
"Итог не сохранился":["The summary wasn’t saved"],\
"Итог недели":["Weekly summary"],\
"Итог недели сохранён":["Weekly summary saved"],\
"Неделя":["Week"],\
"Неделя {number}":["Week ",["number"]],\
"Неделя не загрузилась":["The week didn’t load"],\
"Собираем неделю":["Putting the week together"],\
"Сохранить итог":["Save summary"],\
"Изменить итог":["Edit summary"],\
"Подвести итог":["Sum up the week"],\
"Замеры":["Measurements"],\
"Откуда план":["Where the plan comes from"],\
"План на неделю":["Plan for the week"],\
"Что мешает":["What’s in the way"],\
"Дневник виден только вам: работодатель его не видит.":["Only you can see your journal. Employers can’t."],\
"answer.no":["no"],\
"да":["yes"],\
"Назовите цель":["Name the goal"],\
"Не больше трёх слов":["Three words at most"],\
"У показателя нужны название и цель":["A metric needs a name and a target"],\
"до {shortDate}":["by ",["shortDate"]],\
"{count, plural, =1 {{names} отстаёт, {first} идёт по плану} other {{names} отстают, {first} идёт по плану}}":[["count","plural",{"one":[["names"]," is behind, ",["first"]," is on track"],"other":[["names"]," are behind, ",["first"]," is on track"]}]],\
"{count, plural, =1 {{names} отстаёт} other {{names} отстают}}":[["count","plural",{"one":[["names"]," is behind"],"other":[["names"]," are behind"]}]],\
"{count, plural, one {# показатель} few {# показателя} many {# показателей} other {# показателя}}":[["count","plural",{"one":["#"," metric"],"other":["#"," metrics"]}]],\
"{count, plural, one {Отстают # цель} few {Отстают # цели} many {Отстают # целей} other {Отстают # цели}}":[["count","plural",{"one":["#"," goal is behind"],"other":["#"," goals are behind"]}]],\
"{quarter} — {value}":[["quarter"],": ",["value"]],\
"{quarter} квартал {year}":[["quarter"]," ",["year"]],\
"{shown} из {target}":[["shown"]," of ",["target"]],\
"{shown} из {target} и меньше":[["shown"]," (target ≤ ",["target"],")"],\
"diary.nextQuarter":["Next quarter"],\
"было {was}":["was ",["was"]],\
"Вклад кварталов: {list}":["By quarter: ",["list"]],\
"внесите в итоге недели":["add it in the weekly summary"],\
"Внесите первые замеры":["Add your first measurements"],\
"Год":["Year"],\
"до {date}":["by ",["date"]],\
"договорились {date}":["agreed on ",["date"]],\
"достигнута":["achieved"],\
"из {target}":["of ",["target"]],\
"из {target} в {quarter} кв.":["of ",["target"]," in ",["quarter"]],\
"из {target} и меньше":["(target ≤ ",["target"],")"],\
"Квартал":["Quarter"],\
"не сделано":["not done"],\
"нет замера":["no measurement"],\
"Отстаёт «{title}»":["“",["title"],"” is behind"],\
"по плану":["on track"],\
"Последний замер {weeks, plural, one {# неделю} few {# недели} many {# недель} other {# недели}} назад":["Last measured ",["weeks","plural",{"one":["#"," week"],"other":["#"," weeks"]}]," ago"],\
"Убрана в архив {day}. Причина: {cause}":["Archived ",["day"],". Reason: ",["cause"]],\
"Убрана в архив. Причина: {cause}":["Archived. Reason: ",["cause"]],\
"Цели идут по плану":["Your goals are on track"],\
"{source}, загружено {day}.":[["source"],", uploaded ",["day"],"."],\
"вес {weight} %":[["weight"],"% weight"],\
"Вес в сумме — {sum} %":["Total weight: ",["sum"],"%"],\
"Вес в сумме — {sum} %, нужно 100 %":["The weights add up to ",["sum"],"%. They need to total 100%"],\
"Замеры вносятся в карточке цели; вес в сумме — {sum} %.":["Add measurements on the goal’s page. Total weight: ",["sum"],"%."],\
"Замеры вносятся в карточке цели.":["Add measurements on the goal’s page."],\
"Из таблицы":["From a spreadsheet"],\
"Из текста":["From text"],\
"Из фото":["From a photo"],\
"Укажите показатель":["Enter the metric"],\
"Укажите цель":["Enter the target"],\
"Укажите цель и срок":["Enter the target and period"],\
"Укажите, кто ставит цель":["Choose who sets the goal"],\
"Встреча":["Meeting"],\
"заметка":["note"],\
"Заметка":["Note"],\
"Итог недели подведён":["Weekly summary done"],\
"Итог недели: {first}":["Week in review: ",["first"]],\
"Мешает: {text}":["In the way: ",["text"]],\
"Помогло: {text}":["What helped: ",["text"]],\
"проблема":["problem"],\
"Проблема":["Problem"],\
"результат":["result"],\
"{title}: с {from} до {to}":[["title"],": from ",["from"]," to ",["to"]],\
"Запись не вернулась":["The entry wasn’t restored"],\
"Запись удалена":["Entry deleted"],\
"Невыполненное обещание прошлой недели перенесено в план.":["An unfinished item from last week was moved into the plan."],\
"Предложено по вашим целям: сначала отстающие и те, где давно не было замера.":["Suggested from your goals: first the ones that are behind or haven’t been measured in a while."],\
"В профиле уже 20 ссылок":["Your profile already has 20 links"],\
"Добавить ссылку":["Add a link"],\
"Ссылка":["Link"],\
"Ссылка не сохранилась":["The link wasn’t saved"],\
"Это не адрес страницы":["This isn’t a web page address"],\
"Другие способы":["Other options"],\
"Открыть находку {position}":["Open result ",["position"]],\
"Открыть страницу":["Open page"],\
"Отметьте здесь, что письмо ушло":["Mark here that you sent the letter"],\
"Отправьте его со своей почты.":["Send it from your own email."],\
"Отправьте письмо сайту":["Email the site"],\
"Письмо сайту об удалении":["Removal request to the site"],\
"Следующая находка":["Next result"],\
"Через 30 дней проверьте здесь, исчезла ли страница":["In 30 days, check here whether the page is gone"],\
"Не удалось отметить письмо.":["Couldn’t mark the letter."],\
"Не удалось проверить находку.":["Couldn’t check the result."],\
"Не удалось сохранить ответ сайта.":["Couldn’t save the site’s reply."],\
"Ответ сайта":["Site’s reply"],\
"Письмо отправлено":["Letter sent"],\
"Проверено <n>{checked}</n>":["Checked <n>",["checked"],"</n>"],\
"Проверить находку":["Check the result"],\
"Проверить снова":["Check again"],\
"Сайт отказал":["The site refused"],\
"Удалено · проверено <n>{done}</n>":["Removed · checked <n>",["done"],"</n>"],\
"в пользу вас":["works in your favor"],\
"Добавить в опыт":["Add to experience"],\
"Добавлено в профиль":["Added to profile"],\
"жалоба отправлена {asked}":["request sent ",["asked"]],\
"Находка убрана из сводки":["Result removed from the summary"],\
"не совпадает с резюме":["doesn’t match your resume"],\
"Не удалось добавить. Повторите.":["Couldn’t add it. Try again."],\
"Отмечено: не проблема":["Marked as not a problem"],\
"Отмечено: это не ваша страница":["Marked as not your page"],\
"разобрано":["reviewed"],\
"Уже в профиле":["Already in your profile"],\
"Это не проблема":["Not a problem"],\
"{field}: «{foundValue}», в профиле — «{profileValue}»":[["field"],": “",["foundValue"],"”, your profile says “",["profileValue"],"”"],\
"{title} · отказ":[["title"]," · refused"],\
"Google: «Результаты с вашими данными», откроется в новой вкладке":["Google: “Results about you”, opens in a new tab"],\
"К сводке":["Back to summary"],\
"Находка {number} из {total}":["Result ",["number"]," of ",["total"]],\
"Находки больше нет":["This result is gone"],\
"Не удалось скопировать. Выделите текст вручную.":["Couldn’t copy. Select the text manually."],\
"Ответ сайта <n>{date}</n>":["Site’s reply <n>",["date"],"</n>"],\
"Открыть страницу {title}, откроется в новой вкладке":["Open ",["title"],", opens in a new tab"],\
"Отмечено: это ваша страница":["Marked as your page"],\
"Письмо сайту":["Email to the site"],\
"Риск":["Risk"],\
"Форма Google":["Google form"],\
"Форма Яндекса":["Yandex form"],\
"Что видно":["What’s visible"],\
"Это моё":["This is mine"],\
"Яндекс: удаление по запросам с именем, откроется в новой вкладке":["Yandex: removal from searches by name, opens in a new tab"],\
"В проверенных источниках ничего не нашли":["We found nothing in the sources we checked"],\
"Искать со ссылками":["Search with links"],\
"Полезное · {count}":["Useful · ",["count"]],\
"Проверено {checked}.":["Checked ",["checked"],"."],\
"Рискового не нашли: {checked, plural, one {# категория} few {# категории} many {# категорий} other {# категории}}":["Nothing risky found: ",["checked","plural",{"one":["#"," category"],"other":["#"," categories"]}]],\
"Что увидит работодатель":["What employers will see"],\
"Не удалось загрузить цифровой след.":["Couldn’t load your online presence."],\
"Найдено":["Found"],\
"Не найдено":["Not found"],\
"Не проверено":["Not checked"],\
"Открыть {site}, откроется в новой вкладке":["Open ",["site"],", opens in a new tab"],\
"Проверьте сами":["Check it yourself"],\
"Ссылка {link} убрана":["Link ",["link"]," removed"],\
"Ссылка не вернулась":["The link wasn’t restored"],\
"Ссылка не убрана":["The link wasn’t removed"],\
"Ссылка убрана":["Link removed"],\
"Убрать {link}":["Remove ",["link"]],\
"Данные для поиска":["Search data"],\
"Данные для поиска не отмечены":["No search data selected"],\
"Ищем по: {line}":["Searching by: ",["line"]],\
"Ищем только по данным, которые вы отметили. Не пишем от вашего имени.":["We search only by the data you select. We never write on your behalf."],\
"Начать поиск":["Start search"],\
"Проверено категорий":["Categories checked"],\
"Разрешаю проверить, что обо мне видно в открытом доступе":["I allow OpenQareer to check what’s public about me"],\
"Что ищем и что не делаем":["What we look for and what we don’t do"],\
"{title} — сайту {date}":[["title"],": to the site ",["date"]],\
"Жалоба отправлена":["Request sent"],\
"Ищем только с вашего согласия":["We search only with your consent"],\
"Находки":["Results"],\
"Не удалось отозвать. Повторите.":["Couldn’t withdraw. Try again."],\
"Отозвать согласие?":["Withdraw consent?"],\
"Отозвать согласие? Проверки и находки удалятся.":["Withdraw consent? Checks and results will be deleted."],\
"Последняя проверка":["Last check"],\
"Проверки и запросы":["Checks and requests"],\
"Разобрать {count}":["Review ",["count"]],\
"Согласие дано":["Consent given"],\
"Согласие дано {since}":["Consent given ",["since"]],\
"{count, plural, =1 {имя} one {# имя} few {# имени} many {# имён} other {# имени}}":[["count","plural",{"1":["name"],"one":["#"," name"],"other":["#"," names"]}]],\
"{count, plural, =1 {место работы} one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"1":["employer"],"one":["#"," employer"],"other":["#"," employers"]}]],\
"{count, plural, =1 {ник} one {# ник} few {# ника} many {# ников} other {# ника}}":[["count","plural",{"1":["username"],"one":["#"," username"],"other":["#"," usernames"]}]],\
"{count, plural, =1 {почта} one {# почта} few {# почты} many {# почт} other {# почты}}":[["count","plural",{"1":["email"],"one":["#"," email"],"other":["#"," emails"]}]],\
"{count, plural, =1 {ссылка} one {# ссылка} few {# ссылки} many {# ссылок} other {# ссылки}}":[["count","plural",{"1":["link"],"one":["#"," link"],"other":["#"," links"]}]],\
"{count, plural, one {# категория не проверена} few {# категории не проверены} many {# категорий не проверены} other {# категории не проверены}}":[["count","plural",{"one":["#"," category not checked"],"other":["#"," categories not checked"]}]],\
"{count, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["count","plural",{"one":["#"," result"],"other":["#"," results"]}]],\
"город":["city"],\
"ждёт вашего решения":["needs your decision"],\
"Здравствуйте! Прошу удалить мою учётную запись и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["Hello! Please delete my account and all data associated with it. I no longer use the service and withdraw my consent to the processing of my personal data."],\
"Здравствуйте! Прошу удалить мою учётную запись на странице {url} и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["Hello! Please delete my account at ",["url"]," and all data associated with it. I no longer use the service and withdraw my consent to the processing of my personal data."],\
"Здравствуйте. На вашем сайте опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Hello. Your site shows my personal data",["what"],". Please remove it and reply to this email."],\
"Здравствуйте. На вашем сайте указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Hello. Your site says: ",["field"]," “",["foundValue"],"”. This is incorrect. The correct value is “",["profileValue"],"”. Please correct it and reply to this email."],\
"Здравствуйте. На странице {url} опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Hello. The page ",["url"]," shows my personal data",["what"],". Please remove it and reply to this email."],\
"Здравствуйте. На странице {url} указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Hello. The page ",["url"]," says: ",["field"]," “",["foundValue"],"”. This is incorrect. The correct value is “",["profileValue"],"”. Please correct it and reply to this email."],\
"Прошу исправить данные":["Request to correct my data"],\
"Прошу удалить мои данные":["Request to delete my data"],\
"стоит убрать":["worth removing"],\
"{result} · проверено {checked}":[["result"]," · checked ",["checked"]],\
"Ещё на месте":["Still there"],\
"Письмо отправлено {requested}":["Letter sent ",["requested"]],\
"Сайт не ответил":["The site didn’t respond"],\
"Удалено":["Removed"],\
"Не удалось начать поиск.":["Couldn’t start the search."],\
"Отметьте хотя бы одни данные для поиска.":["Select at least one thing to search by."],\
"{count}, разобрано {resolved}":[["count"],", ",["resolved"]," reviewed"],\
"Вернуть {title}":["Restore ",["title"]],\
"дано {since}":["given ",["since"]],\
"Жалоба отправлена {date}":["Request sent ",["date"]],\
"на рассмотрении":["under review"],\
"Не удалось вернуть. Повторите.":["Couldn’t restore it. Try again."],\
"Отозвать согласие":["Withdraw consent"],\
"Проверки и находки удалятся.":["Checks and results will be deleted."],\
"Прошлая проверка":["Previous check"],\
"скрыт":["hidden"],\
"удалено":["removed"],\
"{limit, plural, one {{count} из # ссылки} few {{count} из # ссылок} many {{count} из # ссылок} other {{count} из # ссылок}}":[["limit","plural",{"one":[["count"]," of ","#"," link"],"other":[["count"]," of ","#"," links"]}]],\
"Где ещё искать":["Where else to search"],\
"нет находок":["no results"],\
"Проверено источников":["Sources checked"],\
"Проверка":["What we checked"],\
"Соцсети":["Social networks"],\
"Ссылка на страницу о вас":["Link to a page about you"],\
"Увидите то же, что найдёт работодатель по вашему имени ":["You’ll see what an employer finds when they search for your name "],\
"{found}. {toRemove} стоит убрать до откликов":[["found"],". ",["toRemove"]," worth removing before you apply"],\
"Нашли {total, plural, one {# упоминание} few {# упоминания} many {# упоминаний} other {# упоминания}}":["Found ",["total","plural",{"one":["#"," mention"],"other":["#"," mentions"]}]],\
"{size, plural, one {# ссылке} few {# ссылкам} many {# ссылкам} other {# ссылкам}}":[["size","plural",{"one":["#"," link"],"other":["#"," links"]}]],\
"имени":["name"],\
"нику":["username"],\
"По {head} и {last}":["By ",["head"]," and ",["last"]],\
"По {last}":["By ",["last"]],\
"почте":["email"],\
"Далее":["Next"],\
"Шаг {step} из {total}":["Step ",["step"]," of ",["total"]],\
"В подборке останутся вакансии, куда вы готовы идти.":["You\'ll only see jobs you\'d actually take."],\
"Вакансии подберутся под них, число видно сразу.":["Your job matches will follow them, and you\'ll see how many there are right away."],\
"Возвращайтесь сюда за ответами":["Check back here for replies"],\
"Выберите роль для поиска":["Choose a target role"],\
"Добавьте место работы":["Add a job to your profile"],\
"Добавьте опыт в профиль":["Add your work experience"],\
"Задайте город, формат и деньги":["Set your city, work setup, and salary"],\
"Закройте дела из списка":["Work through your list"],\
"Нажмите «Вакансии» у роли и увидите, что на неё есть сейчас.":["Select Jobs next to a role to see what\'s open now."],\
"Нажмите «Изменить»: результаты и деньги попадут в резюме и письма.":["Select Edit to add results and numbers. They\'ll go into your resume and cover letters."],\
"Нажмите на процент":["Select the match percentage"],\
"Опыт добавится оттуда, и вы увидите, что в профиле LinkedIn поправить.":["We\'ll add your experience from there and show you what to fix in your LinkedIn profile."],\
"Отклик появится здесь со статусом, и вы увидите ответ работодателя.":["You\'ll see its status and the employer\'s reply here."],\
"Отклик уйдёт работодателю, а статус обновится в строке.":["It goes to the employer, and the status updates in your list."],\
"Отклик уйдёт с готовым письмом и резюме.":["Your application goes out with a cover letter and resume."],\
"Откликнитесь из строки":["Apply from the list"],\
"Откликнитесь на вакансию":["Apply for a job"],\
"Откройте вакансии по роли":["Open jobs for a role"],\
"Откройте новую вакансию":["Open a new job"],\
"Письма и подбор вакансий станут точнее.":["Your cover letters and job matches will be more accurate."],\
"Письмо и резюме соберутся под вакансию, отклик появится в «Откликах».":["We\'ll tailor your cover letter and resume. You\'ll find the application in Applications."],\
"Подготовьтесь к интервью":["Prepare for your interview"],\
"Подключите LinkedIn":["Connect LinkedIn"],\
"Позвали на интервью? Откройте подготовку":["Got an interview? Open your prep"],\
"Получите вопросы и пробное интервью.":["You\'ll get questions and a mock interview."],\
"Получите подборку вакансий с деньгами и совпадением.":["You\'ll get job matches with salary and match percentage."],\
"Получите подборку с деньгами и процентом совпадения.":["You\'ll get job matches with salary and match percentage."],\
"Поправьте место работы":["Edit your work experience"],\
"Проверьте письмо и откликнитесь":["Review your cover letter and apply"],\
"Проверьте письмо и отправьте":["Review your cover letter and send it"],\
"Проверьте роли и город":["Check your target roles and city"],\
"Пройдите проверку навыков":["Take a skill check"],\
"Результаты и деньги попадут в резюме и письма.":["Your results and numbers will go into your resume and cover letters."],\
"Сравните деньги по ролям":["Compare salaries by role"],\
"Статус каждого отклика обновится в его строке.":["Each application\'s status updates in the list."],\
"У каждой строки готовое действие: откликнуться или открыть пост.":["Each item is ready to act on: apply for a job or open a post."],\
"Увидите деньги и совпадение с профилем и откликнетесь из строки.":["You\'ll see the salary and how well it matches your profile, and you can apply from the list."],\
"Увидите, что совпало с вашим опытом и чего не хватает.":["You\'ll see what matches your experience and what\'s missing."],\
"Взять пример":["Use an example"],\
"Написать свой ответ":["Write my own answer"],\
"Напишите ответ":["Write your answer"],\
"Сохранить ответ":["Save answer"],\
"Верно — в отклик":["Correct, add to application"],\
"Верно, в отклик":["Correct, add to application"],\
"Договорённость":["What was agreed"],\
"Записано в отклик":["Saved to application"],\
"Из записи":["From the recording"],\
"К следующей встрече":["For the next meeting"],\
"Не записалось. Попробуйте ещё раз.":["That didn’t save. Try again."],\
"О чём договорились":["What you agreed on"],\
"Повторить разбор":["Review again"],\
"Подготовить ответ":["Prepare an answer"],\
"Поправить":["Edit"],\
"Разбор вопросов не получился.":["We couldn’t review the questions."],\
"Что договорились":["What you agreed on"],\
"Ваши заметки":["Your notes"],\
"Внести оффер":["Add offer"],\
"Разбор не сохранился. Попробуйте ещё раз.":["We couldn’t save the review. Try again."],\
"Разбор сохранён":["Review saved"],\
"Сохранить разбор":["Save review"],\
"Интервью по этому отклику ещё не записано.":["No interview is saved for this application yet."],\
"Как прошло интервью":["How the interview went"],\
"Как прошло интервью, своими словами":["How the interview went, in your own words"],\
"Разбор не загрузился.":["The review didn’t load."],\
"был готов":["prepared"],\
"было готово":["prepared"],\
"Ваша доля речи":["Your speaking time"],\
"Ваша доля речи {candidate, plural, one {# процент} few {# процента} many {# процентов} other {# процента}}":["Your speaking time: ",["candidate"]," percent"],\
"Ваша доля речи <strong>{candidate} %</strong> · интервьюер <b>{interviewer} %</b>":["You spoke <strong>",["candidate"],"%</strong> · interviewer <b>",["interviewer"],"%</b>"],\
"интервьюер <b>{percent} %</b>":["interviewer <b>",["percent"],"%</b>"],\
"нужен ответ":["answer needed"],\
"Открыть расшифровку на {at}":["Open transcript at ",["at"]],\
"Пауз дольше 3 с":["Pauses over 3 s"],\
"Расшифровка · {duration}":["Transcript · ",["duration"]],\
"слов в минуту":["words per minute"],\
"Темп":["Pace"],\
"темп <b>{tempo}</b> слов в минуту · пауз дольше 3 с: <b>{pauses}</b>":["pace <b>",["tempo"],"</b> words per minute · pauses over 3 s: <b>",["pauses"],"</b>"],\
"Что поправить: {fix}":["What to improve: ",["fix"]],\
"Загружаем разбор…":["Loading review…"],\
"Загрузить файл":["Upload a file"],\
"Записать интервью":["Record interview"],\
"Записи этого интервью ещё нет.":["No recording of this interview yet."],\
"запись {durationText}":["recording ",["durationText"]],\
"Запись не расшифровалась.":["We couldn’t transcribe the recording."],\
"Идёт запись…":["Recording…"],\
"интервью {when}":["interview ",["when"]],\
"Когда интервью?":["When is the interview?"],\
"Открыть: интервью":["Open interview"],\
"Разбираем вопросы…":["Reviewing the questions…"],\
"Расшифровываем запись…":["Transcribing the recording…"],\
"Что спросили и как прошло":["What they asked and how it went"],\
"Голоса":["Voices"],\
"Запись или файл":["Record or upload"],\
"Разбор":["Review"],\
"Шаги разбора записи":["Recording review steps"],\
"Загрузить запись":["Upload a recording"],\
"Записать в приложении":["Record in the app"],\
"Как разобрать интервью":["How to review the interview"],\
"Разобрать запись":["Review the recording"],\
"Рассказать своими словами":["Tell it in your own words"],\
"Своими словами":["In your own words"],\
"Добавить отзыв":["Add feedback"],\
"Отзыв не сохранился. Попробуйте ещё раз.":["We couldn’t save the feedback. Try again."],\
"Отзыв работодателя":["Employer feedback"],\
"Интервью: {title}. Выбрать другое":["Interview: ",["title"],". Choose another"],\
"Список интервью не загрузился.":["Your interviews didn’t load."],\
"Напишите ответ своими словами":["Write the answer in your own words"],\
"Не расслышали. Скажите ещё раз или ответьте текстом.":["We didn’t catch that. Say it again or type your answer."],\
"Нет доступа к микрофону. Разрешите его в настройках или ответьте текстом.":["No microphone access. Allow it in settings or type your answer."],\
"interview.answer":["Submit answer"],\
"Вопрос {value} из {total}":["Question ",["value"]," of ",["total"]],\
"Закончить":["Finish"],\
"Не получилось. Попробуйте ещё раз.":["That didn’t work. Try again."],\
"Ответить ещё раз":["Answer again"],\
"Разбираем ответ…":["Reviewing your answer…"],\
"Готовим вопросы…":["Preparing questions…"],\
"Закончить его и начать это":["End that one and start this one"],\
"Интервью пока не назначено ни по одному отклику.":["No interviews scheduled yet."],\
"К подготовке":["Go to prep"],\
"Не закончено пробное интервью «{value}».":["You have an unfinished mock interview: “",["value"],"”."],\
"Не получилось закончить прошлое интервью. Попробуйте ещё раз.":["We couldn’t end the previous interview. Try again."],\
"Пробное интервью — на платном тарифе.":["Mock interviews are part of paid plans."],\
"Пробное интервью закончено.":["Mock interview finished."],\
"Пробное интервью на платном тарифе.":["Mock interviews are part of paid plans."],\
"Пробное интервью не открылось.":["The mock interview didn’t open."],\
"Закончить и разобрать":["Finish and review"],\
"Критерии":["Criteria"],\
"Не получилось сохранить ответ. Попробуйте ещё раз.":["We couldn’t save your answer. Try again."],\
"Подсказка":["Tip"],\
" Расшифровываем…":[" Transcribing…"],\
"Ваш ответ, расшифровка по мере речи":["Your answer, transcribed as you speak"],\
"Не получилось сохранить схему. Попробуйте ещё раз.":["We couldn’t save the diagram. Try again."],\
"Открыть памятку":["Open cheat sheet"],\
"Пример сильного ответа":["Example of a strong answer"],\
"Разбор не открылся.":["The review didn’t open."],\
"Разбор помог?":["Was this review helpful?"],\
"Сохранить схему в подготовку":["Save diagram to prep"],\
"Схема из вашего ответа":["Diagram from your answer"],\
"Схема сохранена в подготовку.":["Diagram saved to prep."],\
"Вернуться к ответу":["Back to answer"],\
"Готовим задачу…":["Preparing your task…"],\
"Пробные интервью на этом тарифе закончились.":["You’ve used all mock interviews on this plan."],\
"Тренировка не началась. Попробуйте ещё раз.":["Practice didn’t start. Try again."],\
"Тренировка не открылась.":["Practice didn’t open."],\
"Шаги тренировки":["Practice steps"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}} на ответ":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["minute"],"other":["minutes"]}]," to answer"],\
"Голосом":["By voice"],\
"Как отвечать":["How to answer"],\
"По должности из отклика.":["Based on the job title in your application."],\
"По должности: в сохранённом описании вакансии нет деталей о системе.":["Based on the job title: the saved description has no details about the system."],\
"Пробные интервью: без лимита":["Mock interviews: unlimited"],\
"Пробные интервью: осталось {remaining} из {limit}":["Mock interviews: ",["remaining"]," of ",["limit"]," left"],\
"Текстом":["By typing"],\
"Что важно в задаче":["What matters in this task"],\
"Данных о компании нет.":["No company information."],\
"Не удалось скопировать":["Couldn’t copy"],\
"Памятка к интервью":["Interview cheat sheet"],\
"Памятка скопирована":["Cheat sheet copied"],\
"Что известно о компании":["About the company"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}}":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["minute"],"other":["minutes"]}]],\
"Вопросы общие, по должности.":["These are general questions for this job title."],\
"Ещё к интервью":["More for the interview"],\
"Запись интервью для разбора":["Interview recording for review"],\
"Интервью пока не назначено":["No interview scheduled yet"],\
"Интервью пока не назначено ни по одному отклику":["No interviews scheduled yet"],\
"Как записать":["How to record"],\
"Ожидания по зарплате":["Salary expectations"],\
"от {amount} {sign}":["from ",["sign"],["amount"]],\
"Подготовка не загрузилась.":["Interview prep didn’t load."],\
"Пробное интервью":["Mock interview"],\
"Пробное интервью · тема {label}":["Mock interview · topic: ",["label"]],\
"Спросите сами":["Ask them"],\
"Тренировка":["Practice"],\
"Дата не указана":["No date set"],\
"Шаги":["Steps"],\
"Записать интервью для разбора":["Record the interview for review"],\
"Запись интервью":["Interview recording"],\
"Начать запись":["Start recording"],\
"Отметьте обе галочки, чтобы начать запись.":["Check both boxes to start recording."],\
"Скопировать фразу":["Copy phrase"],\
"Собеседник предупреждён":["I told the interviewer"],\
"Фраза скопирована":["Phrase copied"],\
"Я записываю разговор для себя, чтобы потом разобрать ответы":["I’m recording this conversation for myself so I can review my answers later"],\
"Во время звонка":["During the call"],\
"Запись звонка есть в приложении для macOS 15 и новее.":["Call recording is available in the app for macOS 15 or later."],\
"Запись звонка есть в приложении для macOS 15 и новее. Здесь можно загрузить файл записи.":["Call recording is available in the app for macOS 15 or later. Here you can upload a recording."],\
"Запись не открылась.":["The recording didn’t open."],\
"Запись остановилась · сохранено {duration}":["Recording stopped · ",["duration"]," saved"],\
"Запись остановилась, сохранено {duration}":["Recording stopped, ",["duration"]," saved"],\
"Идёт запись · <b>{time}</b>":["Recording · <b>",["time"],"</b>"],\
"Окно звонка остаётся у вас на экране":["The call window stays on your screen"],\
"Остановить":["Stop"],\
"После звонка":["After the call"],\
"Продолжить запись":["Resume recording"],\
"Что будет в разборе":["What the review includes"],\
"Другой файл":["Choose another file"],\
"Расшифровка":["Transcript"],\
"Расшифровываем":["Transcribing"],\
"Расшифровываем · {percent} %":["Transcribing · ",["percent"],"%"],\
"Блоки появятся, когда вы назовёте части системы.":["Blocks appear when you name parts of the system."],\
"Выше":["Move up"],\
"Добавить блок":["Add block"],\
"Название блока":["Block name"],\
"Ниже":["Move down"],\
"Новый блок":["New block"],\
"Переименовать":["Rename"],\
"Схема по вашему ответу":["Diagram based on your answer"],\
"Схема по вашему ответу, блоки по порядку":["Diagram based on your answer, blocks in order"],\
"Пробные интервью":["Mock interviews"],\
"Пробные интервью — с {plan} · <b>{count}</b> в месяц":["Mock interviews start with ",["plan"]," · <b>",["count"],"</b> per month"],\
"Пробные интервью с {plan} · <b>{count}</b> в месяц":["Mock interviews from ",["plan"]," · <b>",["count"],"</b> per month"],\
"interview.upload.sending":["Uploading"],\
"Загружаем":["Uploading"],\
"Выбрать файл":["Choose a file"],\
"Голоса не разделились.":["We couldn’t tell the voices apart."],\
"Загружаем запись…":["Uploading the recording…"],\
"Загрузите запись интервью":["Upload an interview recording"],\
"Загрузка не открылась.":["Upload didn’t open."],\
"Запись загружена":["Recording uploaded"],\
"Запись загружена. Отметьте, кто говорит":["Recording uploaded. Mark who is speaking"],\
"Имя не сохранилось. Попробуйте ещё раз.":["We couldn’t save the name. Try again."],\
"Имя собеседника":["Interviewer’s name"],\
"К разбору":["Back to review"],\
"Отметьте, кто говорит":["Mark who is speaking"],\
"Собеседник":["Interviewer"],\
"«{quote}»":["“",["quote"],"”"],\
"<b>{percent} %</b> речи":["<b>",["percent"],"%</b> of speaking time"],\
"Голос 1 — это вы?":["Is voice 1 you?"],\
"Голос 1: это вы?":["Is voice 1 you?"],\
"Голос 2":["Voice 2"],\
"Голос 2 — интервьюер":["Voice 2 is the interviewer"],\
"Голос 2 — это вы":["Voice 2 is you"],\
"Голос 2: интервьюер":["Voice 2: interviewer"],\
"Голос 2: это вы":["Voice 2: you"],\
"Голоса не сохранились. Попробуйте ещё раз.":["We couldn’t save the voices. Try again."],\
"Да, это я":["Yes, that’s me"],\
"Подтвердить голоса":["Confirm voices"],\
"Чей голос":["Whose voice is it"],\
"· необязательно":["· optional"],\
"Готовиться":["Prepare"],\
"Дата и время":["Date and time"],\
"Интервью не записалось. Попробуйте ещё раз.":["We couldn’t save the interview. Try again."],\
"Интервью уже было":["The interview already took place"],\
"Например, {example}":["For example, ",["example"]],\
"Например, видеозвонок":["For example, video call"],\
"Например, видеозвонок с техническим директором":["For example, video call with the CTO"],\
"Запись длиннее трёх часов. Загрузите файл одного интервью.":["The recording is longer than three hours. Upload a file with one interview."],\
"Запись не загрузилась. Проверьте связь и загрузите файл ещё раз.":["The recording didn’t upload. Check your connection and upload the file again."],\
"Файл не открылся. Подойдёт запись в m4a, mp3, wav или ogg.":["We couldn’t open the file. Use an m4a, mp3, wav, or ogg recording."],\
"Запись звонка работает на macOS 15 и новее.":["Call recording needs macOS 15 or later."],\
"Запись не началась. Попробуйте ещё раз.":["Recording didn’t start. Try again."],\
"Разрешите приложению доступ к микрофону.":["Allow the app to use your microphone."],\
"Разрешите приложению запись звука с экрана.":["Allow the app to record screen audio."],\
"В вакансии":["In the job post"],\
"Кто ведёт":["Recruiter"],\
"Чем занята":["What it does"],\
"{max} КБ":[["max"]," KB"],\
"{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}":[["minutes","plural",{"one":["#"," minute"],"other":["#"," minutes"]}]],\
"{minutes} мин":[["minutes"]," min"],\
"{minutes} мин {rest} с":[["minutes"]," min ",["rest"]," s"],\
"{round} МБ":[["round"]," MB"],\
"{seconds} с":[["seconds"]," s"],\
"интервью {day}":["interview ",["day"]],\
"Интервьюер":["Interviewer"],\
"собеседник: {name}":["with ",["name"]],\
"Считаем по расшифровке записи от {day}: {duration}, голоса не разделены. Только слова, паузы и темп":["Based on the transcript of the ",["day"]," recording: ",["duration"],", voices not separated. We count only words, pauses, and pace"],\
"Считаем по расшифровке записи от {day}: {duration}, два голоса. Только слова, паузы и темп":["Based on the transcript of the ",["day"]," recording: ",["duration"],", two voices. We count only words, pauses, and pace"],\
"Ответа пока нет":["No answer yet"],\
"вопрос {value} из {total}":["question ",["value"]," of ",["total"]],\
"Выбор объяснён":["Choice explained"],\
"добавить":["add"],\
"есть":["covered"],\
"Работа под нагрузкой и сбои":["Load and failures"],\
"Результат назван":["Result stated"],\
"Ситуация и ваша роль":["Situation and your role"],\
"Требования уточнены":["Requirements clarified"],\
"уточнить":["clarify"],\
"Части системы":["Parts of the system"],\
"Что сделали вы":["What you did"],\
"{count, plural, =1 {Один блок} =2 {Два блока} =3 {Три блока} =4 {Четыре блока} =5 {Пять блоков} =6 {Шесть блоков} =7 {Семь блоков} =8 {Восемь блоков} =9 {Девять блоков} =10 {Десять блоков} one {# блок} few {# блока} many {# блоков} other {# блока}}":[["count","plural",{"one":["#"," block"],"other":["#"," blocks"]}]],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: {closed, plural, =1 {один закрыт} =2 {два закрыты} =3 {три закрыты} other {# закрыты}}, {open, plural, =1 {один} =2 {два} =3 {три} other {#}} — не полностью":[["total","plural",{"one":["#"," criterion"],"other":["#"," criteria"]}],": ",["closed"]," met, ",["open"]," not fully"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все — не полностью":[["total","plural",{"one":["#"," criterion"],"other":["#"," criteria"]}],": none fully met"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все закрыты":[["total","plural",{"one":["#"," criterion"],"other":["#"," criteria"]}],": all met"],\
"Архитектура":["Architecture"],\
"Из ответа: «{shortQuote}»":["From your answer: “",["shortQuote"],"”"],\
"Компромиссы":["Trade-offs"],\
"Контроль":["Checks"],\
"не звучало":["not mentioned"],\
"не хватило":["missing"],\
"Пока не звучало":["Not mentioned yet"],\
"прозвучало":["mentioned"],\
"Решение":["Decision"],\
"Требования":["Requirements"],\
"Цели и ограничения":["Goals and constraints"],\
"частично":["partly"],\
"Эксплуатация":["Operations"],\
"{pay} на руки":[["pay"]," take-home"],\
"{pay} на руки, вилка вакансии {vacancyPay}":[["pay"]," take-home, job’s range: ",["vacancyPay"]],\
"{ready, plural, one {Готов ответ} few {Готовы ответы} many {Готовы ответы} other {Готовы ответы}} на {ready} из {total, plural, one {# вопроса} few {# вопросов} many {# вопросов} other {# вопроса}}":[["ready"]," of ",["total","plural",{"one":["#"," question"],"other":["#"," questions"]}]," answered"],\
"Вопросы из описания вакансии, на которую вы откликнулись":["Questions based on the description of the job you applied to"],\
"не указана":["not listed"],\
"Ожидания из вашего профиля. В вакансии вилка не указана. Текущий доход в ответ не входит":["Based on the expectations in your profile. The job post doesn’t list a salary range. Your current pay is not part of the answer"],\
"Ожидания из вашего профиля. Текущий доход в ответ не входит":["Based on the expectations in your profile. Your current pay is not part of the answer"],\
"Описания этой вакансии нет, поэтому вопросы общие, по должности.":["This job has no description, so these are general questions for the job title."],\
"Ответ готов":["Answer ready"],\
"Пример: {example}":["Example: ",["example"]],\
"дата не указана":["no date set"],\
"интервью {when}, прошло":["interview ",["when"],", past"],\
"Дата и время в виде {example}":["Enter the date and time like ",["example"]],\
"Укажите дату и время":["Enter the date and time"],\
"Эта дата ещё не наступила":["This date hasn’t come yet"],\
"Эта дата уже прошла":["This date has passed"],\
"Слушаю…":["Listening…"],\
"дд.мм.гггг":["mm/dd/yyyy"],\
"action.undo":["Undo"],\
"Дата в виде дд.мм.гггг":["Enter the date as mm/dd/yyyy"],\
"Не позже {date}":["No later than ",["date"]],\
"<b>Попросить передать резюме</b> в «{company}»":["<b>Ask to pass on your resume</b> to ",["company"]],\
"<b>Попросить представить</b> в «{company}»":["<b>Ask for an introduction</b> to ",["company"]],\
"Варианты сообщения":["Message versions"],\
"Поправьте письмо, отправьте в LinkedIn и нажмите «{sentLabel}».":["Edit the message, send it on LinkedIn and select “",["sentLabel"],"”."],\
"Скопировать и открыть LinkedIn":["Copy and open LinkedIn"],\
"Готовим черновик…":["Preparing a draft…"],\
"Одобрить и отправить":["Approve and send"],\
"Письмо: {recipientName}":["Message: ",["recipientName"]],\
"Черновик":["Draft"],\
"Резюме под вакансию, PDF":["Tailored resume, PDF"],\
"Адреса профиля нет.":["There’s no profile link."],\
"Не получилось подготовить сообщение: {recipientName}.":["Couldn’t prepare the message: ",["recipientName"],"."],\
"Текст не скопировался — выделите и скопируйте его.":["The text wasn’t copied. Select and copy it."],\
"Текст скопирован — отправьте в LinkedIn.":["Text copied. Send it on LinkedIn."],\
"Черновик не убран.":["The draft wasn’t removed."],\
"Валюта денег":["Salary currency"],\
"доллары":["US dollars"],\
"евро":["euros"],\
"Как в вакансии":["As posted"],\
"Курс ЦБ на {day}: 1 $ = {usd} ₽, 1 € = {eur} ₽. Нет курса: исходная сумма без «≈»":["Exchange rate for ",["day"],": $1 = ₽",["usd"],", €1 = ₽",["eur"],". Without a rate, you see the original amount with no “≈”"],\
"Курса ЦБ нет. Суммы показаны в исходной валюте, без «≈».":["The exchange rate isn’t available. Amounts are in the original currency, with no “≈”."],\
"Пересчёт по курсу ЦБ на {date}: {pairs}. Нет курса — исходная сумма без «≈».":["Converted at the exchange rate for ",["date"],": ",["pairs"],". If there is no rate, the original amount is shown without “≈”."],\
"рубли":["rubles"],\
"Оклад":["Salary"],\
"Подготовить встречное":["Prepare a counteroffer"],\
"Разобрать торг с живым консультантом":["Plan your negotiation with a human career coach"],\
"Указать налог":["Enter tax"],\
"{months} мес. по {probationPay} и {rest} мес. по {basePay}":[["months"]," mo. at ",["probationPay"]," and ",["rest"]," mo. at ",["basePay"]],\
"Бонус":["Bonus"],\
"в среднем {amount} в месяц":[["amount"]," a month on average"],\
"Год = оклад за год + бонус. Месяц = год ÷ 12. Если на испытательном другой оклад, он учтён за его месяцы. Пересчитывается, пока вы вносите числа.":["Year = annual salary + bonus. Month = year ÷ 12. If your salary is different during probation, those months use that amount. The total updates as you type."],\
"Доход за год по формуле":["Estimated annual pay"],\
"Оклад за год":["Annual salary"],\
"Считаем по формуле":["How we calculate it"],\
"offer.accepted":["Accept"],\
"Думаю":["Thinking it over"],\
"Отказываюсь":["Decline"],\
"Перейти в «Работаю»":["Switch to “Employed”"],\
"Решение записано":["Decision saved"],\
"Решение не записалось":["We couldn’t save your decision"],\
"Решение по офферу: {company}":["Decision on the offer: ",["company"]],\
"Бенефиты (через запятую)":["Benefits (separate with commas)"],\
"В год":["Per year"],\
"В месяц":["Per month"],\
"Валюта":["Currency"],\
"Годовой бонус / премия":["Annual bonus"],\
"ДМС со стоматологией, оплата спорта, техника":["Health and dental insurance, gym, equipment"],\
"Если отличается от оклада":["If different from your salary"],\
"из письма, проверьте":["from the email, please check"],\
"Испытательный срок (мес.)":["Probation (months)"],\
"Налог, %":["Tax, %"],\
"Например, 13":["For example, 13"],\
"Например, 300000":["For example, 300000"],\
"Например, 500000":["For example, 500000"],\
"Например, Вектор Банк":["For example, Vector Bank"],\
"Например, руководитель разработки":["For example, engineering manager"],\
"Оклад на испытательном":["Salary during probation"],\
"Период оклада":["Salary period"],\
"Риски и нюансы (через запятую)":["Risks and caveats (separate with commas)"],\
"Серая премия, частые переработки, обязательный офис":["Unofficial bonus, frequent overtime, mandatory office days"],\
"Срок ответа":["Reply deadline"],\
"Укажите срок от 0 до 12 месяцев":["Enter 0 to 12 months"],\
"В письме не нашли условий. Заполните поля сами.":["We found no terms in the email. Fill in the fields yourself."],\
"Вставить текст письма с оффером":["Paste the offer email"],\
"Вставьте текст письма с оффером.":["Paste the text of the offer email."],\
"Найденное в письме подставим в поля ниже. Проверьте каждое.":["We’ll fill in the fields below with what we find in the email. Check each one."],\
"Подставили из письма. Проверьте поля в рамке.":["Filled in from the email. Check the outlined fields."],\
"Проверьте каждое поле.":["Check each field."],\
"Разобрать текст":["Read the text"],\
"Текст остаётся у вас. Что нашли в письме, подставим в поля ниже — проверьте каждое.":["The text stays with you. We’ll fill in the fields below with what we find in the email. Check each one."],\
"Что будет с текстом":["What happens to the text"],\
"{text} на руки":[["text"]," take-home"],\
"Загружаем оффер…":["Loading the offer…"],\
"К офферам":["Back to offers"],\
"Новый оффер":["New offer"],\
"ответ до {due}":["reply by ",["due"]],\
"Оффер не загрузился.":["The offer didn’t load."],\
"Оффер принят?":["Accepted the offer?"],\
"Поля оффера":["Offer fields"],\
"Принял оффер, перейти в «Работаю»":["I accepted, switch to “Employed”"],\
"Решение не записалось. Попробуйте ещё раз.":["We couldn’t save your decision. Try again."],\
"Такого оффера нет":["We couldn’t find this offer"],\
"Условия":["Conditions"],\
"Условия не сохранились":["We couldn’t save the terms"],\
"Условия оффера":["Offer terms"],\
"Все 6 условий рядом":["All 6 terms side by side"],\
"Добавить оффер":["Add an offer"],\
"Загружаем офферы…":["Loading your offers…"],\
"Оклад на руки":["Take-home salary"],\
"Откуда берутся офферы":["Where offers come from"],\
"Оффер из отклика появится сам, когда вы отметите ответ работодателя. Пришёл вне откликов — добавьте вручную или вставьте текст письма: поля заполним, вы проверите.":["An offer appears here when you mark the employer’s reply in your application. If it came another way, add it yourself or paste the email. We’ll fill in the fields for you to check."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя.":["An offer appears here when you mark the employer’s reply in your application."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя. Другой оффер добавьте вручную или вставьте текст письма.":["An offer appears here when you mark the employer’s reply in your application. Add any other offer yourself or paste the email."],\
"Офферов нет":["No offers"],\
"Офферы не загрузились.":["Your offers didn’t load."],\
"Указать налог, пересчитаем на руки":["Enter your tax to see take-home pay"],\
"Условие":["Term"],\
"Условия сохранены":["Terms saved"],\
"Налог от 0 до {max} %":["Tax must be between 0 and ",["max"],"%"],\
"От 0 до 12 месяцев":["From 0 to 12 months"],\
"{amount} в год":[["amount"]," a year"],\
"{amount} до налога":[["amount"]," before tax"],\
"{company} ниже вашей планки":[["company"]," is below your minimum"],\
"{company} платит больше":[["company"]," pays more"],\
"{count, plural, one {# оклад} few {# оклада} many {# окладов} other {# оклада}} в год":[["count","plural",{"one":["#"," monthly salary"],"other":["#"," monthly salaries"]}]," a year"],\
"{day} {year}":[["day"],", ",["year"]],\
"{value} {code}":[["code"]," ",["value"]],\
"{value} {unit}":[["unit"],["value"]],\
"{value} млн {unit}":[["unit"],["value"],"M"],\
"{value} тыс. {unit}":[["unit"],["value"],"K"],\
"Все {count} выше вашей планки":["All ",["count"]," are above your minimum"],\
"Выход":["Start date"],\
"Выше вашей планки":["Above your minimum"],\
"Испытательный срок {months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}":[["months","plural",{"one":["#"," month"],"other":["#"," months"]}]," of probation"],\
"Компания не указана":["Company not listed"],\
"не указан":["not specified"],\
"нет":["none"],\
"Оба выше вашей планки":["Both are above your minimum"],\
"Ответить до":["Reply by"],\
"Оффер: {company}":["Offer: ",["company"]],\
"Риски":["Risks"],\
"Сравните офферы":["Compare your offers"],\
"Автоподнятие резюме":["Auto-boost resume"],\
"Аналитика резюме":["Resume analytics"],\
"Мои связи":["My connections"],\
"Оптимизация профиля":["Profile optimization"],\
"Посты и комментарии":["Posts and comments"],\
"Работает в приложении":["Works in the app"],\
"Скачать для macOS":["Download for macOS"],\
"Скачать для Windows":["Download for Windows"],\
"Что вас ждёт в приложении":["What you’ll get in the app"],\
"Показать {total} {count, plural, one {контакт} few {контакта} many {контактов} other {контакта}}":["Show ",["total"]," ",["count","plural",{"one":["contact"],"other":["contacts"]}]],\
"Фильтр: {kind}":["Filter: ",["kind"]],\
"Фильтры контактов":["Contact filters"],\
"Найти компанию":["Find a company"],\
"общих знакомых нет":["no mutual connections"],\
"Закрыть фильтры":["Close filters"],\
"Сортировка · {sortLabel}":["Sort · ",["sortLabel"]],\
"Имя, компания, должность":["Name, company, title"],\
"Поиск по контактам":["Search contacts"],\
"{count, plural, one {<num>#</num> человек, который нанимает} few {<num>#</num> человека, которые нанимают} many {<num>#</num> человек, которые нанимают} other {<num>#</num> человека, которые нанимают}}":[["count","plural",{"one":["<num>","#","</num> person who hires"],"other":["<num>","#","</num> people who hire"]}]],\
"Загружаем контакты…":["Loading contacts…"],\
"Никого не нашли":["No one found"],\
"Обновить из LinkedIn":["Update from LinkedIn"],\
"Связей пока нет":["No connections yet"],\
"Связи не загрузились":["Connections didn’t load"],\
"{label} · {count}":[["label"]," · ",["count"]],\
"Знакомы":["You know them"],\
"не писали":["not contacted"],\
"Не писали":["Not contacted"],\
"Нет общих":["No one in common"],\
"ответил":["replied"],\
"писали":["contacted"],\
"Писали":["Contacted"],\
"писали {value}":["contacted ",["value"]],\
"Связь":["Connection"],\
"Сначала: компании из подборки":["First: companies in your job matches"],\
"Сначала: по имени":["First: by name"],\
"Сначала: по последнему контакту":["First: by last contact"],\
"Через знакомого":["Through someone you know"],\
" не подключён":[" not connected"],\
"Площадка":["Job site"],\
"Загружаем состояние поднятия":["Loading the boost status"],\
"Не получилось, попробуйте ещё раз":["Something went wrong. Please try again"],\
"Состояние поднятия не загрузилось":["The boost status didn’t load"],\
"Аналитика":["Analytics"],\
"Данных по резюме пока нет":["No resume data yet"],\
"Загружаем hh.ru…":["Loading hh.ru…"],\
"Не удалось загрузить hh.ru":["Couldn’t load hh.ru"],\
"Откуда данные":["Where the data comes from"],\
"hh.ru, список резюме, прочитан {read}.":["hh.ru, resume list, read ",["read"],"."],\
"hh.ru, страница резюме «{title}», прочитана {read}.":["hh.ru, resume page “",["title"],"”, read ",["read"],"."],\
"Подключение hh.ru и журнал действий OpenQareer.":["hh.ru connection and the OpenQareer activity log."],\
"Поднятий сегодня":["Boosts today"],\
"Последнее поднятие":["Last boost"],\
"Профиль загружен с hh.ru":["Profile loaded from hh.ru"],\
"Резюме прочитаны":["Resumes read"],\
"Войдите в hh.ru заново":["Sign in to hh.ru again"],\
"Не поднято":["Not boosted"],\
"Не поднято: у этого резюме на hh.ru нет кнопки «Поднять в поиске»":["Not boosted: hh.ru shows no boost button for this resume"],\
"Не поднято: этого резюме нет в вашем списке на hh.ru":["Not boosted: this resume is not in your list on hh.ru"],\
"Пауза до {time}: hh.ru попросил капчу":["Paused until ",["time"],": hh.ru asked for a CAPTCHA"],\
"Резюме будет поднято":["The resume will be boosted"],\
"Резюме будет поднято · первое ≈ {time}":["The resume will be boosted · first ≈ ",["time"]],\
"Резюме будет поднято · следующее ≈ {time}":["The resume will be boosted · next ≈ ",["time"]],\
"Резюме поднято · {time}":["Resume boosted · ",["time"]],\
"Резюме поднято · {time}, следующее ≈ {next}":["Resume boosted · ",["time"],", next ≈ ",["next"]],\
"{name} ответил":[["name"]," replied"],\
"Журнал LinkedIn":["LinkedIn log"],\
"Загружаем журнал…":["Loading activity log…"],\
"Написать {recipient}":["Message ",["recipient"]],\
"Не удалось загрузить журнал":["Couldn’t load the activity log"],\
"Событий LinkedIn пока нет":["No LinkedIn activity yet"],\
"platforms.journal.month":["For the month"],\
"platforms.journal.replies":["Replies"],\
"За {name}":["For ",["name"]],\
"Комментарии":["Comments"],\
"Комментарий опубликован":["Comment published"],\
"Контакт ответил":["A contact replied"],\
"опубликован":["published"],\
"Пост опубликован":["Post published"],\
"Посты":["Posts"],\
"убран":["removed"],\
"Убрано из очереди":["Removed from the queue"],\
"Ссылка на пост, если есть":["Link to the post, if any"],\
"Текст поста":["Post text"],\
"Не удалось скопировать. Выделите текст и скопируйте вручную":["Couldn’t copy. Select the text and copy it manually"],\
"Скопировать: {label}":["Copy: ",["label"]],\
"Не удалось сохранить":["Couldn’t save"],\
"Сохранено":["Saved"],\
"Сохраняем…":["Saving…"],\
"Загружаем темы…":["Loading topics…"],\
"Из вашего профиля":["From your profile"],\
"Из ваших тем":["From your topics"],\
"Или своя тема":["Or your own topic"],\
"Например, итоги года на складе":["For example, a year in review at the warehouse"],\
"Не удалось загрузить темы":["Couldn’t load topics"],\
"О чём пост":["What the post is about"],\
"Перейти на Max":["Switch to Max"],\
"Подготовить черновик":["Prepare a draft"],\
"Темы для постов":["Post topics"],\
"Ваши посты: осталось {remaining} из {limit} в этом месяце.":["Your posts: ",["remaining"]," of ",["limit"]," left this month."],\
"О посте":["About the post"],\
"Готовим тексты для «О себе» и опыта…":["Preparing texts for About and Experience…"],\
"Загружаем LinkedIn…":["Loading LinkedIn…"],\
"Не удалось загрузить LinkedIn":["Couldn’t load LinkedIn"],\
"Ещё действия: комментарий {text}":["More actions: comment ",["text"]],\
"Не перенеслось. Попробуйте ещё раз":["Couldn’t reschedule. Try again"],\
"Не снялось с очереди. Попробуйте ещё раз":["Couldn’t remove from the queue. Try again"],\
"Перенести комментарий":["Reschedule comment"],\
"Снять с очереди":["Remove from queue"],\
"Укажите день и время в будущем":["Choose a day and time in the future"],\
"linkedin.rhythm.from":["from"],\
"linkedin.rhythm.to":["to"],\
"В день":["Per day"],\
"Выберите хотя бы один день":["Choose at least one day"],\
"Дни":["Days"],\
"До какого времени":["Until what time"],\
"Настроить ритм":["Set up schedule"],\
"Ритм не сохранился":["Schedule not saved"],\
"Ритм публикации":["Posting schedule"],\
"С какого времени":["From what time"],\
"Варианты: {label}":["Versions: ",["label"]],\
"Выполнено":["Done"],\
"Выполнено: {label}":["Done: ",["label"]],\
"Не получилось предложить другой вариант":["Couldn’t suggest another version"],\
"Ваш голос":["Your voice"],\
"Для кого пишете":["Who you write for"],\
"Добавить текст":["Add a text"],\
"Добавить тему":["Add a topic"],\
"Добавьте три своих текста":["Add three of your own texts"],\
"Добавьте три своих текста, и посты будут звучать как вы":["Add three of your own texts, and your posts will sound like you"],\
"Загружаем стратегию…":["Loading strategy…"],\
"К постам":["Back to posts"],\
"Как часто публиковать":["How often to post"],\
"Название текста":["Text title"],\
"Не удалось загрузить стратегию":["Couldn’t load the strategy"],\
"Не удалось сохранить стратегию":["Couldn’t save the strategy"],\
"Не чаще одного поста в неделю: так мы бережём ваш аккаунт":["No more than one post a week: this keeps your account safe"],\
"О чём писать":["What to write about"],\
"От 3 до 5 тем":["3 to 5 topics"],\
"Своя тема":["Your own topic"],\
"Сохранить стратегию":["Save strategy"],\
"Стратегия":["Strategy"],\
"Стратегия сохранена":["Strategy saved"],\
"Убрать тему: {topic}":["Remove topic: ",["topic"]],\
"Убрать: {title}":["Remove: ",["title"]],\
"Что это":["Type"],\
"linkedin.apply":["Apply"],\
"Вносим текст в LinkedIn, это займёт до минуты":["Adding the text to LinkedIn. This takes up to a minute"],\
"Обновить импорт":["Update import"],\
"Обновлено в LinkedIn":["Updated in LinkedIn"],\
"Применить: {label}":["Apply: ",["label"]],\
"Ещё действия: комментарии":["More actions: comments"],\
"Загружаем комментарии…":["Loading comments…"],\
"Изменить темы":["Change topics"],\
"Не удалось загрузить комментарии":["Couldn’t load comments"],\
"Новые посты":["New posts"],\
"Новых постов нет":["No new posts"],\
"Одобрить все":["Approve all"],\
"Отправленные":["Sent"],\
"Подготовить комментарий":["Prepare a comment"],\
"Сегодня осталось {left} из {total}":[["left"]," of ",["total"]," left today"],\
"Следующий: {when}":["Next: ",["when"]],\
"Варианты комментария":["Comment versions"],\
"Готовим комментарий…":["Preparing a comment…"],\
"Добавить пост":["Add a post"],\
"Комментарий к посту":["Comment on the post"],\
"Открыть в LinkedIn":["Open in LinkedIn"],\
"Черновик от ИИ":["AI draft"],\
"в очереди":["queued"],\
"Варианты поста":["Post versions"],\
"Загружаем посты…":["Loading posts…"],\
"Настроить стратегию":["Set up strategy"],\
"Не публиковать":["Don’t post"],\
"Не удалось загрузить посты":["Couldn’t load posts"],\
"Новый пост":["New post"],\
"Одобрить и поставить в план":["Approve and schedule"],\
"Поставили в план: {when}":["Scheduled: ",["when"]],\
"Постов пока нет":["No posts yet"],\
"скопирован":["copied"],\
"В импорте LinkedIn этого раздела нет":["This section isn’t in your LinkedIn import"],\
"Все предложения выполнены":["All suggestions done"],\
"Ещё {count, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"one":["#"," more job"],"other":["#"," more jobs"]}]],\
"Не удалось сохранить отметки":["Couldn’t save the marks"],\
"Отметить все выполненными":["Mark all as done"],\
"Переписать с ИИ: {label} · осталось {left}":["Rewrite with AI: ",["label"]," · ",["left"]," left"],\
"Подключите профиль, и мы предложим, что изменить в каждом разделе.":["Connect your profile and we’ll suggest what to change in each section."],\
"Подключить LinkedIn":["Connect LinkedIn"],\
"В очереди":["In queue"],\
"В очереди пусто":["The queue is empty"],\
"Загружаем очередь…":["Loading queue…"],\
"Не удалось загрузить очередь":["Couldn’t load the queue"],\
"Не удалось загрузить ещё":["Couldn’t load more"],\
"Последний: {title}":["Latest: ",["title"]],\
"Пост из ленты":["Post from your feed"],\
"Не удалось пропустить пост":["Couldn’t skip the post"],\
"Не удалось сохранить правку":["Couldn’t save the edit"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Применить» ещё раз":["LinkedIn is asking for a check. Complete it and click “Apply” again"],\
"LinkedIn сейчас занят. Нажмите «Применить» ещё раз чуть позже":["LinkedIn is busy right now. Click “Apply” again in a little while"],\
"В LinkedIn открыт другой профиль, не тот, что в вашем импорте":["LinkedIn has a different profile open from the one in your import"],\
"В LinkedIn этот раздел уже другой. Импортируйте профиль заново":["This section has changed in LinkedIn. Import your profile again"],\
"Войдите в LinkedIn и нажмите «Применить» ещё раз":["Sign in to LinkedIn and click “Apply” again"],\
"Закройте окно LinkedIn и нажмите «Применить» ещё раз":["Close the LinkedIn window and click “Apply” again"],\
"Изменений за сегодня достаточно. Продолжите позже":["That’s enough changes for today. Continue later"],\
"Не получилось внести текст. Скопируйте его и вставьте в LinkedIn":["Couldn’t enter the text. Copy it and paste it into LinkedIn"],\
"Не удалось убедиться, что текст сохранился. Проверьте раздел в LinkedIn":["Couldn’t confirm the text was saved. Check the section in LinkedIn"],\
"После проверки LinkedIn подождите до завтра или вставьте текст сами":["After LinkedIn’s check, wait until tomorrow or paste the text yourself"],\
"Текст длиннее, чем принимает LinkedIn":["The text is longer than LinkedIn accepts"],\
"{count, plural, one {# пост} few {# поста} many {# постов} other {# поста}}":[["count","plural",{"one":["#"," post"],"other":["#"," posts"]}]],\
"Не удалось завершить действие":["Couldn’t complete the action"],\
"Заголовок":["Headline"],\
"Изменить {pending, plural, one {# раздел} few {# раздела} many {# разделов} other {# раздела}} из {total}":["Change ",["pending","plural",{"one":["#"," section"],"other":["#"," sections"]}]," of ",["total"]],\
"Курсы и сертификаты":["Courses and certifications"],\
"Образование":["Education"],\
"Предложений пока нет":["No suggestions yet"],\
"Языки":["Languages"],\
"«С» должно быть раньше «до»":["“from” must be earlier than “to”"],\
"{weekday}, {date}, в {time}":[["weekday"],", ",["date"],", at ",["time"]],\
"Время — в виде 09:00":["Enter the time like 09:00"],\
"Вс":["Sun"],\
"Вт":["Tue"],\
"завтра в {time}":["tomorrow at ",["time"]],\
"Завтра, {time}":["Tomorrow, ",["time"]],\
"Пн":["Mon"],\
"Пт":["Fri"],\
"Сб":["Sat"],\
"сегодня в {time}":["today at ",["time"]],\
"Ср":["Wed"],\
"Чт":["Thu"],\
"Выберите от {min} до {max} тем":["Choose ",["min"]," to ",["max"]," topics"],\
"Не всё поставлено в очередь: {reasons}":["Not everything was queued: ",["reasons"]],\
"Не удалось одобрить. Попробуйте ещё раз":["Couldn’t approve. Try again"],\
"нет свободного слота ритма":["no free slot in your schedule"],\
"уже в очереди":["already queued"],\
"уже опубликован":["already published"],\
"черновик не найден":["draft not found"],\
"Черновик не получился":["Couldn’t create the draft"],\
"не больше {count, plural, =1 {# поста} other {# постов}} в неделю":["no more than ",["count","plural",{"one":["#"," post"],"other":["#"," posts"]}]," a week"],\
"form.cancel":["Cancel"],\
"Изменить: О себе":["Edit: About"],\
"Напишите хотя бы одну строку.":["Write at least one line."],\
"Не удалось отменить правку":["Couldn’t undo the edit"],\
"Не удалось сохранить. Нажмите ещё раз.":["Couldn’t save. Select it again."],\
"Правка отменена":["Edit undone"],\
"Правка: О себе":["Editing: About"],\
"Где вы ищете работу?":["Where are you looking for work?"],\
"Город не сохранился":["The city wasn’t saved"],\
"Изменить город":["Change city"],\
"Указать город":["Add city"],\
"{vacancies, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["vacancies","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"Связи по компаниям":["Connections by company"],\
"1 круг: вы знакомы. 2 круг: вас может представить общий знакомый":["1st degree: you know each other. 2nd degree: someone you know can introduce you"],\
"Загружаем связи":["Loading connections"],\
"Имя или компания":["Name or company"],\
"Не удалось загрузить ещё связи.":["Couldn’t load more connections."],\
"Не удалось загрузить связи.":["Couldn’t load connections."],\
"Поиск по связям":["Search connections"],\
"Показать ещё {count} · осталось":["Show ",["count"]," more · left:"],\
"Только компании из подборки":["Only companies in your job matches"],\
"Масштаб":["Zoom"],\
"Фото профиля, обрезка кругом":["Profile photo, cropped to a circle"],\
"Доход сейчас, {currency} в месяц на руки":["Current income, ",["currency"]," a month after tax"],\
"Только число":["Numbers only"],\
"Готовые резюме":["Your resumes"],\
"Ещё {more}":[["more"]," more"],\
"Открыть: {title}":["Open: ",["title"]],\
"Откуда опыт":["Where your experience comes from"],\
"перенесено":["imported"],\
"Под вакансии · {total}":["Tailored · ",["total"]],\
"Подключить: {title}":["Connect: ",["title"]],\
"прочитан":["read"],\
"Резюме под вакансии не загрузились":["Tailored resumes didn’t load"],\
"Улучшить с ИИ-консультантом":["Improve with the AI coach"],\
"Файл резюме":["Resume file"],\
"Город не указан":["No city added"],\
"Город, где живёте":["City you live in"],\
"Живу в <b>{city}</b>":["Based in <b>",["city"],"</b>"],\
"Сохранить город":["Save city"],\
"Направление":["Field of study"],\
"Образование не сохранилось.":["The education entry wasn’t saved."],\
"Правка образования":["Editing education"],\
"Сохранить образование":["Save education"],\
"Учебное заведение":["School or university"],\
"PDF или DOCX, до 10 МБ":["PDF or DOCX, up to 10 MB"],\
"Добавьте опыт, чтобы увидеть, кем вы можете работать":["Add your experience to see what you could work as"],\
"Импортировать из hh.ru":["Import from hh.ru"],\
"Импортировать из LinkedIn":["Import from LinkedIn"],\
"По опыту покажем подходящие роли, зарплаты и вакансии.":["We’ll use it to show roles that fit, with salaries and jobs."],\
"Проверить записи":["Check entries"],\
"Расскажу сам":["I’ll describe it myself"],\
"Добавить место работы":["Add a job"],\
"Изменить запись: {place}":["Edit entry: ",["place"]],\
"Не указан размер команды":["No team size added"],\
"Стек:":["Stack:"],\
"Такой записи в профиле нет":["This entry isn’t in your profile"],\
"Ваши результаты появятся в резюме и письмах: работодатель сразу увидит, чем вы сильны.":["Your results will appear in your resume and cover letters, so employers see your strengths right away."],\
"Изменить фото":["Change photo"],\
"Имя не указано":["No name added"],\
"Ищу работу как":["Looking for work as"],\
"Расскажите, чего вы добились на работе":["Tell us what you’ve achieved at work"],\
"Роли не выбраны":["No roles chosen"],\
"Сменить статус":["Change status"],\
"{current} ₽ в месяц":["₽",["current"]," a month"],\
"Видите только вы.":["Only you can see this."],\
"видно только вам":["only you can see this"],\
"Доход сейчас, {currency} в месяц":["Current income, ",["currency"]," a month"],\
"Место работы не сохранилось.":["The job wasn’t saved."],\
"Место работы сохранено":["Job saved"],\
"Новое место работы":["New job"],\
"Правка: {title}":["Editing: ",["title"]],\
"Сохранить место работы":["Save job"],\
"Добавить:":["Add:"],\
"Изменить: {title}":["Edit: ",["title"]],\
"Навык не сохранился":["The skill wasn’t saved"],\
"Награды и публикации":["Awards and publications"],\
"Например, Primavera":["For example, Primavera"],\
"Новый навык":["New skill"],\
"Организации и волонтёрство":["Organizations and volunteering"],\
"Остальное в резюме":["Everything else in your resume"],\
"Рекомендации":["Recommendations"],\
"Ещё учусь здесь":["I’m still studying here"],\
"Загружаем запись":["Loading entry"],\
"Начало":["Start"],\
"Не удалось загрузить запись.":["Couldn’t load the entry."],\
"Окончание":["End"],\
"Период учёбы":["Dates attended"],\
"Место работы возвращено":["Job restored"],\
"Место работы удалено":["Job deleted"],\
"Не удалось вернуть место работы":["Couldn’t restore the job"],\
"Не удалось удалить. Нажмите ещё раз.":["Couldn’t delete it. Select it again."],\
"Удалить место работы":["Delete job"],\
"Правка места работы":["Editing job"],\
"Добавить навык":["Add a skill"],\
"Добавить систему или инструмент":["Add a system or tool"],\
"Ещё работаю здесь":["I still work here"],\
"Офис":["On-site"],\
"Период работы":["Dates employed"],\
"Системы и инструменты":["Systems and tools"],\
"Убрать: {skill}":["Remove: ",["skill"]],\
"Например: план продаж 112 %":["For example: 112% of the sales target"],\
"Результаты":["Results"],\
"Что делали":["What you did"],\
"Вернуть: {what}, {day}":["Restore: ",["what"],", ",["day"]],\
"Загружаем историю":["Loading history"],\
"История":["History"],\
"Как ведётся история":["How history works"],\
"Не удалось загрузить ещё правки.":["Couldn’t load more edits."],\
"Не удалось загрузить историю.":["Couldn’t load the history."],\
"Отменено":["Undone"],\
"Отменить: {what}, {day}":["Undo: ",["what"],", ",["day"]],\
"Показать ещё {value}":["Show ",["value"]," more"],\
"Правок пока нет":["No edits yet"],\
"С 2 ноября. Каждая правка профиля записывается с датой. Правки ИИ-консультанта попадают в профиль только после вашего «Верно». «Отменить» возвращает прежнее значение и тоже попадает в историю.":["Since November 2. Every profile edit is saved with its date. The AI coach’s edits are added to your profile only after you select “Correct”. “Undo” brings back the earlier value and is also saved in the history."],\
"стало":["after"],\
"Например: 440 000":["For example: 440,000"],\
"Месяц":["Month"],\
"сейчас":["present"],\
"Фото в резюме":["Photo on resume"],\
"JPEG или PNG, до 5 МБ":["JPEG or PNG, up to 5 MB"],\
"Взять из LinkedIn":["Use LinkedIn photo"],\
"Готовим фото…":["Preparing the photo…"],\
"Загружаем фото":["Loading photo"],\
"Загрузить другое":["Upload another"],\
"Загрузить фото":["Upload photo"],\
"Не удалось загрузить профиль.":["Couldn’t load your profile."],\
"Передвиньте фото, чтобы лицо было в круге":["Move the photo so your face is inside the circle"],\
"Сначала добавьте в профиль опыт":["Add some experience to your profile first"],\
"Сохранить фото":["Save photo"],\
"Убрать фото":["Remove photo"],\
"«{employer}»":[["employer"]],\
"Образование · {count}":["Education · ",["count"]],\
"Например: продакт-менеджер":["For example: product manager"],\
"Новая профессия":["New profession"],\
"Ещё можно добавить:":["You can also add:"],\
"Добавьте опыт":["Add your experience"],\
"Изменить навыки":["Edit skills"],\
"Стек: {stack}":["Stack: ",["stack"]],\
"Файл резюме прочитан: как мы прочитали":["Your resume file has been read: see how we read it"],\
"Сменить статус: {title}":["Change status: ",["title"]],\
"Загружаем профиль":["Loading profile"],\
"Загружаем профиль…":["Loading profile…"],\
"Профиль не загрузился":["Your profile didn’t load"],\
"Ещё {count, plural, one {# запись} few {# записи} many {# записей} other {# записи}}":[["count","plural",{"one":["#"," more entry"],"other":["#"," more entries"]}]],\
"Править: {title}":["Edit: ",["title"]],\
"Уровень: {level}":["Level: ",["level"]],\
"Добавить проект":["Add project"],\
"Новый проект":["New project"],\
"Правка проекта":["Edit project"],\
"Сохранить проект":["Save project"],\
"Удалить проект":["Delete project"],\
"Компания или заказчик":["Company or client"],\
"Период проекта":["Project period"],\
"Проект идёт сейчас":["Project is ongoing"],\
"Что сделали":["What you did"],\
" в «{employer}»":[" at ",["employer"]],\
"question.answer":["Answer"],\
"Вопросов о профиле сейчас нет":["No questions about your profile right now"],\
"Загружаем вопрос":["Loading question"],\
"Записано: команда{place} — {team}":["Saved: team",["place"],", ",["team"]],\
"Не удалось загрузить вопрос.":["Couldn’t load the question."],\
"Не хочу указывать":["I’d rather not say"],\
"примерно, например 9":["roughly, for example 9"],\
"Уточнение профиля: один вопрос":["Profile details: one question"],\
"В профиле уже {places, plural, one {# место работы, оно останется} few {# места работы, они останутся} many {# мест работы, они останутся} other {# места работы, они останутся}}. Из конструктора добавим новое и обновим совпавшее.":["Your profile already has ",["places","plural",{"one":["#"," job, and it will stay"],"other":["#"," jobs, and they will stay"]}],". We’ll add what’s new from the builder and update what matches."],\
"В профиле уже {places, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}.":["Your profile already has ",["places","plural",{"one":["#"," job"],"other":["#"," jobs"]}],"."],\
"Данные профиля останутся. Из конструктора добавим новое и обновим совпавшее.":["Your profile data will stay. We’ll add what’s new from the builder and update what matches."],\
"Дополнить профиль":["Add to profile"],\
"Дополнить профиль?":["Add to your profile?"],\
"Заменить профиль":["Replace profile"],\
"Заменить профиль данными из файла?":["Replace your profile with the data from the file?"],\
"Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.":["We’ll take the jobs and skills from the file. Your manual edits will be replaced."],\
"Дальше":["Next"],\
"Исправить: {name}":["Fix: ",["name"]],\
"Мест работы пока нет":["No jobs yet"],\
"Не удалось загрузить записи.":["Couldn’t load the entries."],\
"Не удалось подтвердить записи.":["Couldn’t confirm the entries."],\
"Не удалось подтвердить запись.":["Couldn’t confirm the entry."],\
"не указаны":["not set"],\
"Подтверждено":["Confirmed"],\
"Так мы прочитали ваш профиль — всё верно?":["This is how we read your profile. Is everything correct?"],\
"{line}: изменить языки резюме «{title}»":[["line"],": change the languages of the resume “",["title"],"”"],\
"Языки в резюме":["Resume languages"],\
"Языки не сохранились. Повторите.":["The languages weren’t saved. Try again."],\
"Открыть резюме «{title}»":["Open the resume “",["title"],"”"],\
"Скачать резюме «{title}»":["Download the resume “",["title"],"”"],\
"{count, plural, one {# страница} few {# страницы} many {# страниц} other {# страницы}}":[["count","plural",{"one":["#"," page"],"other":["#"," pages"]}]],\
"Навык":["Skill"],\
"Например, Terraform":["For example, Terraform"],\
"Навык не удалился":["The skill wasn’t removed"],\
"Убрать навык: {name}":["Remove skill: ",["name"]],\
"Загружаем источники":["Loading sources"],\
"Заполнить":["Fill out"],\
"Заполнить вручную":["Fill in manually"],\
"Начать разговор":["Start a conversation"],\
"Обновить {title}":["Update ",["title"]],\
"Откуда взять опыт":["Import your experience"],\
"Рассказать ИИ-консультанту":["Tell the AI coach"],\
"Резюме прочитано":["We\'ve read your resume"],\
"Читаем резюме…":["Reading your resume…"],\
"Ваш статус видите только вы":["Only you can see your status"],\
"До выхода: план в «Дневнике»":["Until you start: a plan in Journal"],\
"До конца дня можно вернуть прежний статус на «Сегодня»":["You can restore your previous status in Today until the end of the day"],\
"Загружаем статус":["Loading status"],\
"История изменений":["Edit history"],\
"История статуса":["Status history"],\
"Кто видит статус: ваш статус видите только вы":["Who can see your status: only you"],\
"Можно сразу":["You can do this now"],\
"Не удалось загрузить статус.":["Couldn’t load your status."],\
"Не удалось показать, что изменится.":["Couldn’t show what will change."],\
"Останется":["Stays"],\
"Подстроим «Сегодня» и «Карьеру» под вашу задачу":["We’ll adapt Today and Career to your goal"],\
"Появится на «Сегодня»":["Appears in Today"],\
"Сменить статус и поставить паузу":["Change status and pause"],\
"Статус не сохранился":["The status wasn’t saved"],\
"Статус поиска":["Job search status"],\
"Считаем, что изменится":["Working out what will change"],\
"Текущий":["Current"],\
"Уйдёт":["Goes away"],\
"Что изменится":["What will change"],\
"resume.publications":["Publications"],\
"Водительские права":["Driver’s licenses"],\
"Волонтёрство":["Volunteering"],\
"Награды":["Awards"],\
"Организации":["Organizations"],\
"Патенты":["Patents"],\
"Публикации и выступления":["Publications and talks"],\
"{connections, plural, one {# связь} few {# связи} many {# связей} other {# связи}}":[["connections","plural",{"one":["#"," connection"],"other":["#"," connections"]}]],\
"{total} · {companies, plural, one {# в компании} few {# в компаниях} many {# в компаниях} other {# в компаниях}} из подборки":[["total"]," · ",["companies","plural",{"one":["#"," at a company"],"other":["#"," at companies"]}]," in your job matches"],\
"Знакомые есть в {companies, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компаниях}} из подборки":["You know people at ",["companies","plural",{"one":["#"," company"],"other":["#"," companies"]}]," in your job matches"],\
"Связи ещё не подключены":["No connections added yet"],\
"{years, plural, one {# год} few {# года} many {# лет} other {# года}}":[["years","plural",{"one":["#"," year"],"other":["#"," years"]}]],\
"базовый":["basic"],\
"выше среднего":["upper intermediate"],\
"Живу в {city}":["Based in ",["city"]],\
"начальный":["beginner"],\
"продвинутый":["advanced"],\
"свободный":["fluent"],\
"сегодня":["today"],\
"средний":["intermediate"],\
"Окончание раньше начала":["The end date is before the start date"],\
"Укажите учебное заведение":["Enter the school or university"],\
"Должность не указана":["No job title"],\
"Не длиннее 1000 знаков, сейчас {count}":["No more than 1,000 characters, now ",["count"]],\
"Нет в справочнике — выберите из списка":["Not in our list. Choose one from the list"],\
"Укажите начало":["Enter the start date"],\
"{total, plural, one {# правка профиля} few {# правки профиля} many {# правок профиля} other {# правки профиля}}":[["total","plural",{"one":["#"," profile edit"],"other":["#"," profile edits"]}]],\
"Дата неизвестна":["Date unknown"],\
"{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}":[["count","plural",{"one":["#"," result"],"other":["#"," results"]}]],\
"{count, plural, one {убрана # запись} few {убраны # записи} many {убрано # записей} other {убрано # записи}}":[["count","plural",{"one":["#"," entry removed"],"other":["#"," entries removed"]}]],\
"инструменты {text}":["tools: ",["text"]],\
"команда {team}":["team of ",["team"]],\
"новое место":["new job"],\
"новый текст":["new text"],\
"Сколько человек было в команде в «{employer}»?":["How many people were on your team at ",["employer"],"?"],\
"Сколько человек было в команде на месте «{title}»?":["How many people were on your team as ",["title"],"?"],\
"Сколько человек было в команде на месте «без названия»?":["How many people were on your team in the untitled job?"],\
"или":["or"],\
"от {salary} на руки":["from ",["salary"]," after tax"],\
"{value} ₽ на руки":["₽",["value"]," after tax"],\
"{names} и {last}":[["names"]," and ",["last"]],\
"{teamSize, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["teamSize","plural",{"one":["#"," person"],"other":["#"," people"]}]],\
"Команда {team}":["Team of ",["team"]],\
"Назовите проект":["Name the project"],\
"Укажите ссылку, которая начинается с https://":["Enter a link that starts with https://"],\
"Не удалось прочитать резюме.":["Couldn’t read the resume."],\
"с {from}":["since ",["from"]],\
"Не удалось взять фото из LinkedIn.":["Couldn’t get the photo from LinkedIn."],\
"Не удалось загрузить фото.":["Couldn’t load the photo."],\
"Не удалось открыть фото.":["Couldn’t open the photo."],\
"Не удалось сохранить «Фото в резюме».":["Couldn’t save “Photo on resume”."],\
"Не удалось убрать фото.":["Couldn’t remove the photo."],\
"Фото обновлено":["Photo updated"],\
"Фото убрано":["Photo removed"],\
"Проект добавлен":["Project added"],\
"Проект не сохранился.":["The project wasn’t saved."],\
"Проект удалён":["Project deleted"],\
"Не удалось вернуть правку.":["Couldn’t restore the edit."],\
"Не удалось отменить правку.":["Couldn’t undo the edit."],\
"{total, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} за месяц по этим ролям":[["total","plural",{"one":["#"," job"],"other":["#"," jobs"]}]," for these roles in the last month"],\
"не указано":["not specified"],\
"новый навык":["new skill"],\
"отменено":["undone"],\
"Всё":["All"],\
"Действий пока нет":["No activity yet"],\
"Не удалось загрузить ещё.":["Couldn’t load more."],\
"Показать ещё {pageSize}":["Show ",["pageSize"]," more"],\
"Правки профиля":["Profile edits"],\
"Что показать":["What to show"],\
"Что сделал OpenQareer":["By OpenQareer"],\
"{actions, plural, one {# действие} few {# действия} many {# действий} other {# действия}}":[["actions","plural",{"one":["#"," action"],"other":["#"," actions"]}]],\
"{edits, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["edits","plural",{"one":["#"," edit"],"other":["#"," edits"]}]],\
"Сегодня, {name}":["Today, ",["name"]],\
"autoApply.keepRunning":["Keep going"],\
"Не получилось возобновить автоотклики":["Couldn’t resume auto-apply"],\
"Не получилось поставить на паузу":["Couldn’t pause auto-apply"],\
"Подтвердите резюме на hh.ru в приложении OpenQareer":["Confirm your hh.ru resume in the OpenQareer app"],\
"Поставить на паузу":["Pause"],\
"{sent} сегодня из {limit}":[["sent"]," of ",["limit"]," today"],\
"Автоотклики не загрузились.":["Auto-apply didn’t load."],\
"Настройки автооткликов сохранены":["Auto-apply settings saved"],\
"Не получилось переключить автоотклики.":["Couldn’t switch auto-apply."],\
"Автоотклики на Max":["Auto-apply on Max"],\
"Выберите хотя бы одну площадку.":["Choose at least one job site."],\
"Дата паузы — с завтрашнего дня и не дальше года.":["The pause can end tomorrow at the earliest and a year from now at the latest."],\
"Лимит в день":["Daily limit"],\
"Лимит в день — от {min} до {max}.":["The daily limit is ",["min"]," to ",["max"],"."],\
"необязательно":["optional"],\
"Оставьте хотя бы одну роль.":["Keep at least one role."],\
"Отметьте согласие, чтобы включить автоотклики.":["Check the consent box to turn on auto-apply."],\
"Отправлять сразу":["Send right away"],\
"Пауза до":["Pause until"],\
"Площадки":["Job sites"],\
"Разрешаю готовить отклики, отправлять их после моего одобрения и присылать уведомления":["I allow openqareer to prepare applications, send them after I approve, and notify me"],\
"Разрешаю готовить отклики, отправлять подходящие без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов, и присылать уведомления":["I allow openqareer to prepare applications, send matching ones without my approval of each, within the rules I chose and my plan’s limits, and notify me"],\
"Разрешаю отправлять подходящие отклики без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов":["I allow openqareer to send matching applications without my approval of each one, within the rules I chose and my plan’s limits"],\
"Сначала мне на одобрение":["Ask me first"],\
"Вы:":["You:"],\
"Открыть сообщение":["Open message"],\
"Отправить ещё раз":["Send again"],\
"Отправленные ответы":["Sent replies"],\
"Переписка":["Messages"],\
"Переписка не загрузилась.":["Messages didn’t load."],\
"Подключите площадку этой вакансии, чтобы читать и отвечать здесь.":["Connect this job’s site to read and reply here."],\
"Пока вы не открыли сообщение, работодатель не видит, что оно прочитано.":["Until you open the message, the employer won’t see it as read."],\
"Работодатель закрыл переписку.":["The employer closed this conversation."],\
"Работодатель:":["Employer:"],\
"Сообщение не открылось.":["The message didn’t open."],\
"Сообщений пока нет.":["No messages yet."],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["all","plural",{"one":["#"," company"],"other":["#"," companies"]}]],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}, в {fresh} есть новые вакансии":[["all","plural",{"one":["#"," company"],"other":["#"," companies"]}],", ",["fresh"]," with new jobs"],\
"{count, plural, one {# знакомый} few {# знакомых} many {# знакомых} other {# знакомых}}":[["count","plural",{"one":["#"," contact"],"other":["#"," contacts"]}]],\
"{name} добавлена в список":[["name"]," added to the list"],\
"Вакансии на {date}. Новые появились за последние 7 дней":["Jobs as of ",["date"],". New ones appeared in the last 7 days"],\
"Введите название компании.":["Enter a company name."],\
"Добавить компанию":["Add company"],\
"жду вакансию":["waiting"],\
"Жду вакансию":["Waiting"],\
"знакомых нет":["no contacts"],\
"ищу связи":["networking"],\
"Ищу связи":["Networking"],\
"Компании не загрузились.":["Companies didn’t load."],\
"Компаний пока нет":["No companies yet"],\
"Найти связи":["Find contacts"],\
"Например, Северсталь":["For example, Siemens"],\
"Не получилось добавить. Повторите.":["Couldn’t add it. Try again."],\
"Не получилось загрузить ещё. Повторите.":["Couldn’t load more. Try again."],\
"нет вакансий":["no jobs"],\
"новые вакансии":["new jobs"],\
"Новые вакансии в {fresh, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компании}}":["New jobs at ",["fresh","plural",{"one":["#"," company"],"other":["#"," companies"]}]],\
"Отклики не загрузились.":["Applications didn’t load."],\
"Проверить письмо":["Check the letter"],\
"С таким статусом компаний нет":["No companies with this status"],\
"хочу":["target"],\
"Число вакансий появится, когда подборка догрузится.":["The number of jobs will appear once your job matches load."],\
"Подпись у галочки: {label}":["Checkbox label: ",["label"]],\
"Политика работодателя":["Employer’s policy"],\
"«{name}» и вся его история исчезнут навсегда.":["“",["name"],"” and its entire history will be deleted permanently."],\
"Не получилось удалить. Повторите.":["Couldn\'t delete. Try again."],\
"Удалить отклик?":["Delete application?"],\
"Вам есть 18 лет?":["Are you 18 or older?"],\
"Можно присылать вам SMS об отклике?":["Can employers text you about your application?"],\
"Можно проверить вашу биографию и запросить отзыв у прежних работодателей?":["Can employers run a background check and contact your previous employers?"],\
"Ответы для форм работодателей":["Answers for employer forms"],\
"Принимаете правила компании и неразглашение на время отбора?":["Do you accept company rules and confidentiality during the hiring process?"],\
"Согласны решать споры с работодателем в арбитраже, а не в суде?":["Do you agree to settle disputes with the employer in arbitration rather than in court?"],\
"{count, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}: что поправить":[["count","plural",{"one":["#"," rejection"],"other":["#"," rejections"]}],": what to fix"],\
"{offer, plural, one {Оффер} few {Оффера} many {Офферов} other {Оффера}}":[["offer","plural",{"one":["Offer"],"other":["Offers"]}]],\
"Автоотклики считаются отдельно: в эти числа не входят {sent, plural, one {# автоотклик} few {# автоотклика} many {# автооткликов} other {# автоотклика}} и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} на них.":["Auto-apply is counted separately. These numbers leave out ",["sent","plural",{"one":["#"," automatic application"],"other":["#"," automatic applications"]}]," and ",["answers","plural",{"one":["#"," reply"],"other":["#"," replies"]}]," to them."],\
"Инт.":["Int."],\
"Напомнить {count, plural, one {# компании} few {# компаниям} many {# компаниям} other {# компании}}":["Remind ",["count","plural",{"one":["#"," company"],"other":["#"," companies"]}]],\
"Отв.":["Repl."],\
"Отклики в цифрах":["Applications in numbers"],\
"Отклики по площадкам":["Applications by job site"],\
"Отпр.":["Sent"],\
"По площадкам":["By job site"],\
"Разобрать отказы":["Review rejections"],\
"Что не входит в числа":["What the numbers leave out"],\
"Другой способ":["Another way"],\
"Подготовиться к интервью":["Prepare for the interview"],\
"Открываем…":["Opening…"],\
"{count, plural, one {Под правило подходит # вакансия} few {Под правило подходят # вакансии} many {Под правило подходит # вакансий} other {Под правило подходит # вакансии}}":[["count","plural",{"one":["#"," job matches your rule"],"other":["#"," jobs match your rule"]}]],\
"Добавить отклик":["Add application"],\
"Добавить отклик вручную":["Add application manually"],\
"Откликов пока нет":["No applications yet"],\
"Отправленных откликов пока нет":["No applications sent yet"],\
"Подобрать вакансии":["Find jobs"],\
"{company} · отказ {date}":[["company"]," · rejected ",["date"]],\
"Выберите, чего не хватило.":["Choose what was missing."],\
"Как думаете, чего не хватило?":["What do you think was missing?"],\
"Отметить, чего не хватило":["Add what was missing"],\
"Отмечено":["Saved"],\
"Что исправить":["What to fix"],\
"Что написали":["What they wrote"],\
"Обновите согласие, без него автоотклики не отправляются":["Update your consent. Auto-apply can’t send applications without it"],\
"Ещё {count, plural, one {# событие} few {# события} many {# событий} other {# события}}":[["count","plural",{"one":["#"," more event"],"other":["#"," more events"]}]],\
"Ждём ответа «{company}».":["Waiting for a reply from “",["company"],"”."],\
"Напоминание":["Reminder"],\
"Не доставлен · {failure}":["Not delivered · ",["failure"]],\
"Отметить ответ":["Log a reply"],\
"Что было":["History"],\
"Я напомнил":["I sent it"],\
"Кто нанимает · {count}":["Who’s hiring · ",["count"]],\
"Добавить заметку":["Add note"],\
"Заметка не сохранилась.":["The note wasn’t saved."],\
"Заметка не удалилась.":["The note wasn’t deleted."],\
"Заметка сохранена":["Note saved"],\
"Заметка удалена":["Note deleted"],\
"Заметки":["Notes"],\
"Изменить заметку: {body}":["Edit note: ",["body"]],\
"после интервью":["after the interview"],\
"Удалить навсегда":["Delete for good"],\
"{total, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["total","plural",{"one":["#"," application"],"other":["#"," applications"]}]],\
"В этих стадиях откликов нет":["No applications at these stages"],\
"Загружаем отклики…":["Loading applications…"],\
"Здесь будут все ваши отклики и ответы компаний.":["All your applications and company replies will be here."],\
"Показать все отклики":["Show all applications"],\
"Стадии":["Stages"],\
"Такого отклика нет":["No such application"],\
"Такого отклика нет. Возможно, его удалили.":["No such application. It may have been deleted."],\
"{label}, сортировать":[["label"],", sort"],\
"авто":["auto"],\
"Действие":["Action"],\
"Напомнить":["Remind"],\
"Новое сообщение":["New message"],\
"Отклики: таблица с сортировкой по столбцам":["Applications: table with sortable columns"],\
"по возрастанию":["ascending"],\
"по убыванию":["descending"],\
"Свернуть: {role}, {company}":["Collapse: ",["role"],", ",["company"]],\
"Стадия":["Stage"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} из {threshold} нужных":[["count","plural",{"one":["#"," application"],"other":["#"," applications"]}]," of the ",["threshold"]," needed"],\
"Отклики {since}. Выводы делаем от {threshold} откликов.":["Applications ",["since"],". We need at least ",["threshold"]," to draw conclusions."],\
"Покажем, чего чаще всего не хватало, и что поправить в резюме.":["We’ll show what was missing most often and what to fix in your resume."],\
"Посмотреть вакансии":["See jobs"],\
"Считаем отправленные отклики {since}: сейчас {count}, для выводов нужно {threshold}":["Applications sent ",["since"],": ",["count"]," now, ",["threshold"]," needed for conclusions"],\
"Три проверки уже сейчас":["Three checks to do now"],\
"Что будет при {threshold} откликах":["What you’ll get at ",["threshold"]," applications"],\
"Без названия":["Untitled"],\
"Открыть отклик: {name}":["Open application: ",["name"]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}.":[["sent","plural",{"one":["#"," application"],"other":["#"," applications"]}],", ",["rejected","plural",{"one":["#"," rejection"],"other":["#"," rejections"]}],"."],\
"Другие рекомендации":["Other recommendations"],\
"Ответ не сохранился. Повторите.":["Your answer wasn’t saved. Try again."],\
"Спасибо, ответ записан":["Thanks, your answer is saved"],\
"Считаем отклики: {sent} отправлено, {rejected} с отказом":["Applications counted: ",["sent"]," sent, ",["rejected"]," rejected"],\
"Не получилось открыть резюме.":["Couldn\'t open the résumé."],\
"Отправлено:":["Sent:"],\
"резюме":["résumé"],\
"По дате отклика":["By application date"],\
"По компании":["By company"],\
"По сроку действия":["By due date"],\
"Не подходит":["Not a fit"],\
"Отмечено: готово":["Saved: done"],\
"Отмечено: не подходит":["Saved: not for me"],\
"Обновите согласие, чтобы откликаться и там, где сайт просит принять его условия":["Update your consent to also apply where the site asks you to accept its terms"],\
"Укажите страны, где у вас есть право на работу":["Add the countries where you have the right to work"],\
"Заметки не загрузились.":["Notes didn’t load."],\
"{company}: hh.ru не подтвердил отклик, проверьте его на hh.ru":[["company"],": hh.ru didn’t confirm your application, check it on hh.ru"],\
"{company}: hh.ru принял отклик без письма, проверьте его на hh.ru":[["company"],": hh.ru accepted the application without a letter, check it on hh.ru"],\
"{company}: LinkedIn не подтвердил отклик, проверьте его в LinkedIn":[["company"],": LinkedIn didn’t confirm your application, check it on LinkedIn"],\
"{company}: в письме есть факт, которого нет в профиле: «{fact}»":[["company"],": the cover letter states something your profile doesn’t: “",["fact"],"”"],\
"{company}: в форме нужно ваше согласие, отклик не отправлен":[["company"],": the form needs your consent, application not sent"],\
"{company}: вакансия в другом городе, отклик не отправлен":[["company"],": the job is in another city, application not sent"],\
"{company}: на сайте нужен вход, отклик не отправлен":[["company"],": the site requires signing in, application not sent"],\
"{company}: отклик не отправлен":[["company"],": application not sent"],\
"{company}: отклик не подтверждён, hh.ru просит пройти проверку":[["company"],": application not confirmed, hh.ru asks you to pass a check"],\
"{company}: отклик не подтверждён, войдите в hh.ru":[["company"],": application not confirmed, sign in to hh.ru"],\
"{company}: письмо ждёт вашего одобрения":[["company"],": cover letter is waiting for your approval"],\
"{company}: письмо ждёт вашего одобрения, всего писем: {count}":[["company"],": cover letter is waiting for your approval, ",["count"]," in total"],\
"{company}: работодатель просит ответить на вопросы, отклик не отправлен":[["company"],": the employer has questions for you, application not sent"],\
"{company}: резюме скрыто на hh.ru, отклик не отправлен":[["company"],": your resume is hidden on hh.ru, application not sent"],\
"{company}: сайт просит пройти проверку, отклик не отправлен":[["company"],": the site asks you to pass a check, application not sent"],\
"{company}: сайт работодателя не подтвердил отклик, проверьте его":[["company"],": the employer’s site didn’t confirm your application, please check it"],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} ваших ответов для форм: {topics}":[["count","plural",{"one":["#"," application needs"],"other":["#"," applications need"]}]," your answers for forms: ",["topics"]],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} отправки: откройте приложение на компьютере":[["count","plural",{"one":["#"," application is"],"other":["#"," applications are"]}]," waiting to be sent: open the app on your computer"],\
"{count, plural, one {На # последний автоотклик} few {На # последних автоотклика} many {На # последних автооткликов} other {На # последних автоотклика}} пока нет ответа":[["count","plural",{"one":["No reply yet to your last ","#"," automatic application"],"other":["No reply yet to your last ","#"," automatic applications"]}]],\
"LinkedIn просит пройти проверку":["LinkedIn asks you to pass a check"],\
"SMS об отклике":["texts about the application"],\
"Автоотклики доступны на тарифе Max":["Auto-apply is available on Max"],\
"Автоотклики ждут вашего согласия на отправку":["Auto-apply needs your consent to send applications"],\
"Автоотклики этого месяца закончились":["You’ve used all automatic applications for this month"],\
"арбитраж":["arbitration"],\
"возраст":["age"],\
"Войдите в hh.ru, чтобы автоотклики продолжились":["Sign in to hh.ru to continue auto-apply"],\
"Войдите в LinkedIn, чтобы автоотклики там продолжились":["Sign in to LinkedIn to continue auto-apply there"],\
"Выберите в LinkedIn английский язык, чтобы автоотклики там продолжились":["Switch LinkedIn to English to continue auto-apply there"],\
"Обновите приложение OpenQareer, чтобы автоотклики продолжились":["Update the OpenQareer app to continue auto-apply"],\
"Подтвердите резюме на hh.ru для автооткликов":["Confirm your hh.ru resume for auto-apply"],\
"правила компании":["company rules"],\
"проверка биографии":["background check"],\
"Сайты работодателей":["Employer sites"],\
"Подтверждение сведений":["Confirmation of accuracy"],\
"Согласие с условиями сайта":["Agreement to the site’s terms"],\
"Запись из приложения есть, {duration}.":["There’s a recording from the app, ",["duration"],"."],\
"Запись из файла есть, {duration}.":["There’s an uploaded recording, ",["duration"],"."],\
"Вакансия на {platform}":["View job on ",["platform"]],\
"Вакансия на сайте компании":["View job on the company site"],\
"на {platform}":["on ",["platform"]],\
"на сайте компании":["on the company site"],\
"с {platform}":["from ",["platform"]],\
"сайт компании":["company site"],\
"Хабр Карьера":["Habr Career"],\
"через {platform}":["via ",["platform"]],\
"через сайт компании":["via the company site"],\
"Авто":["Auto"],\
"Архив":["Archive"],\
"В работе":["Active"],\
"Доставлен":["Delivered"],\
"Интервью назначено":["Interview scheduled"],\
"Интервью прошло":["Interview done"],\
"Написали знакомому":["You messaged a contact"],\
"Написали рекрутёру":["You messaged the recruiter"],\
"Не доставлен":["Not delivered"],\
"Ответ работодателя":["Employer replied"],\
"отклик не отправлен":["application not sent"],\
"отклик отправлен":["application sent"],\
"отправка не подтверждена":["sending not confirmed"],\
"Офферы":["Offers"],\
"Подтверждено согласие на обработку данных":["Data processing consent given"],\
"Попросили представить":["You asked for an introduction"],\
"Приглашение на интервью":["Interview invitation"],\
"Сайт компании":["Company site"],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} без ответа":[["count","plural",{"one":["#"," question"],"other":["#"," questions"]}]," unanswered"],\
"автоотклик":["auto-application"],\
"анкета в чате hh.ru":["form in the hh.ru chat"],\
"без ответа":["no reply"],\
"Без ответа":["No reply"],\
"Был оффер":["Had an offer"],\
"Было интервью":["Had an interview"],\
"в архиве":["archived"],\
"в очереди с":["queued since"],\
"вакансия закрыта":["job closed"],\
"Вакансия закрыта, отклик не отправлен":["The job is closed, application not sent"],\
"Вакансия изменилась, отклик не отправлен":["The job has changed, application not sent"],\
"Вакансия не найдена, отклик не отправлен":["The job was not found, application not sent"],\
"готовим":["preparing"],\
"доставлен":["delivered"],\
"Ждём компанию":["Waiting for the company"],\
"Ждём ответа":["Waiting for a reply"],\
"закрыта":["closed"],\
"Заполнить анкету":["Fill out the form"],\
"интервью":["interview"],\
"интервью прошло":["interview done"],\
"Компания ответила":["The company replied"],\
"Компания скрыта":["Company hidden"],\
"молчат {days} дн.":["silent for ",["days","plural",{"one":["#"," day"],"other":["#"," days"]}]],\
"не доставлен":["not delivered"],\
"не отправлен":["not sent"],\
"Не отправлен":["Not sent"],\
"Не удалось определить город вакансии, отклик не отправлен":["Couldn’t determine the job’s city, application not sent"],\
"нужна анкета":["form needed"],\
"ответ":["answer"],\
"ответили":["replied"],\
"Ответить до {until}":["Reply by ",["until"]],\
"Ответить на оффер":["Reply to the offer"],\
"Ответьте компании":["Reply to the company"],\
"Ответьте на оффер":["Reply to the offer"],\
"отказ":["rejected"],\
"Отказ получен":["You were rejected"],\
"Откликнуться можно только на сайте компании":["You can apply only on the company’s website"],\
"отправлен":["sent"],\
"Отправьте анкету":["Send the form"],\
"Отправьте ещё раз":["Send it again"],\
"Отправьте на сайте компании":["Apply on the company’s site"],\
"письмо одобрено":["letter approved"],\
"Письмо-напоминание готово":["Follow-up message is ready"],\
"Подготовка готова":["Interview prep is ready"],\
"Право на работу в этой стране не указано, отклик не отправлен":["Your right to work in this country isn’t specified, so the application wasn’t sent"],\
"приглашение":["invitation"],\
"причина не указана":["reason not given"],\
"Проверьте и отправьте":["Check and send"],\
"Проверьте новое резюме":["Review your new resume"],\
"Уточните дату интервью":["Confirm the interview date"],\
"черновик сохранён":["draft saved"],\
"{count} из {total} откликов не завершены.":[["count"]," of ",["total"]," applications are still open."],\
"{count} из {total} откликов ушли позже, чем через 10 дней после публикации.":[["count"]," of ",["total"]," applications went out more than 10 days after the job was posted."],\
"В {count} из {total, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансии}} верх вилки ниже ваших {floor}.":["In ",["count"]," of ",["total","plural",{"one":["#"," job"],"other":["#"," jobs"]}],", the top of the pay range is below your ",["floor"],"."],\
"Обновить статусы":["Update statuses"],\
"Обновить статусы откликов":["Update application statuses"],\
"Откликаться на свежие вакансии":["Apply to fresh jobs"],\
"Открыть вилки":["See pay ranges"],\
"Показать свежие":["Show fresh jobs"],\
"с {date}":["since ",["date"]],\
"Сверить ожидания по деньгам с вилкой":["Check your pay expectations against the ranges"],\
"Сколько хотите получать? Зарплата от не указана.":["How much do you want to earn? You haven’t set a minimum salary."],\
"со {date}":["since ",["date"]],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, в профиле: {profileFact}.":[["count"]," of ",["total","plural",{"one":["#"," rejection"],"other":["#"," rejections"]}],": the job asks for ",["requirement"],", your profile has ",["profileFact"],"."],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, подтверждения в профиле не нашли.":[["count"]," of ",["total","plural",{"one":["#"," rejection"],"other":["#"," rejections"]}],": the job asks for ",["requirement"],", and we found no proof of it in your profile."],\
"{count} из {total, plural, one {# отклика} few {# откликов} many {# откликов} other {# отклика}} без ответа.":[["count"]," of ",["total","plural",{"one":["#"," application"],"other":["#"," applications"]}]," with no reply."],\
"{rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}} на {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["rejected","plural",{"one":["#"," rejection"],"other":["#"," rejections"]}]," out of ",["sent","plural",{"one":["#"," application"],"other":["#"," applications"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}}":[["total","plural",{"0":["No rejections"],"1":["One rejection"],"2":["Two rejections"],"3":["Three rejections"],"4":["Four rejections"],"5":["Five rejections"],"6":["Six rejections"],"7":["Seven rejections"],"8":["Eight rejections"],"9":["Nine rejections"],"10":["Ten rejections"],"one":["#"," rejection"],"other":["#"," rejections"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}} за месяц":[["total","plural",{"0":["No rejections"],"1":["One rejection"],"2":["Two rejections"],"3":["Three rejections"],"4":["Four rejections"],"5":["Five rejections"],"6":["Six rejections"],"7":["Seven rejections"],"8":["Eight rejections"],"9":["Nine rejections"],"10":["Ten rejections"],"one":["#"," rejection"],"other":["#"," rejections"]}]," in the past month"],\
"Вероятно, не хватило: {requirement} (так в вакансии); в профиле: {profileFact}":["Probably missing: ",["requirement"]," (from the job post). Your profile has: ",["profileFact"]],\
"Вероятно, не хватило: {requirement} (так в вакансии); подтверждения в профиле не нашли":["Probably missing: ",["requirement"]," (from the job post). We found no proof of it in your profile"],\
"Мало данных для вывода":["Not enough data to draw conclusions"],\
"Отказы":["Rejections"],\
"Подобрать вакансии без требования «{requirement}»":["Find jobs that don’t require “",["requirement"],"”"],\
"Показать в резюме: {requirement}":["Show in your resume: ",["requirement"]],\
"Поправить резюме":["Fix resume"],\
"Не получилось отменить. Повторите.":["Couldn’t undo. Try again."],\
"Отказали":["Rejected"],\
"Отклик в архиве":["Application archived"],\
"Отклик возвращён из архива":["Application restored from archive"],\
"Отмечено: вы напомнили о себе":["Saved: reminder sent"],\
"Отмечено: интервью":["Saved: interview"],\
"Отмечено: ответили":["Saved: they replied"],\
"Отмечено: отказ":["Saved: rejected"],\
"Отмечено: оффер":["Saved: offer"],\
"Пригласили на интервью":["Invited to interview"],\
"Прислали оффер":["Got an offer"],\
"Разделы карьеры":["Career sections"],\
"История разговоров":["Conversation history"],\
"Записи":["Entries"],\
"Итоги":["Results"],\
"План 30-60-90":["30-60-90 plan"],\
"Разделы дневника":["Journal sections"],\
"Журнал":["Activity log"],\
"Лента":["Feed"],\
"Мой опыт":["My experience"],\
"Публикации":["Published"],\
"Разделы профиля":["Profile sections"],\
"Сводка":["Summary"],\
"Уточнение профиля":["Profile questions"],\
"Фото":["Photo"],\
"Что о вас в сети":["Online presence"],\
"Воронка":["Funnel"],\
"Загрузка записи":["Upload a recording"],\
"Подготовка к интервью":["Interview prep"],\
"Разбор интервью":["Interview review"],\
"Разбор отказов":["Rejection review"],\
"Разбор откликов":["Application review"],\
"Разделы откликов":["Application sections"],\
"Компании и люди":["Companies and people"],\
"Подборка":["Matches"],\
"Разделы вакансий":["Job sections"],\
"Сохранённые":["Saved"],\
"Ещё разделы":["More sections"],\
"новых":["new"],\
"Что-то пошло не так":["Something went wrong"],\
"Путь":["Breadcrumb"],\
"{feature}: на тарифе {plan}":[["feature"],": available on ",["plan"]],\
"Эта функция открывается на тарифе {plan} и выше.":["This feature is available on ",["plan"]," and higher."],\
"Открыть «Сегодня»":["Open Today"],\
"Такой страницы нет":["Page not found"],\
"OpenQareer, Сегодня":["OpenQareer, Today"],\
"Загрузить снова":["Upload again"],\
"Итог разбора скрыт. Факты остались в профиле":["Results hidden. The details are still in your profile"],\
"Показать":["Show"],\
"account.initial":["A"],\
"Кабинет":["Workspace"],\
"Назад к «Сегодня»":["Back to Today"],\
"Общие компоненты":["Shared components"],\
"ИИ-консультант: открыть":["Open AI coach"],\
"ИИ-консультант: открыть. Есть предложение":["Open AI coach. New suggestion"],\
"ИИ-консультант: свернуть":["Close AI coach"],\
"Кто видит":["Who can see this"],\
"Уведомления, есть важное":["Notifications, including important ones"],\
"Уведомления, новых: {count}":["Notifications, ",["count"]," new"],\
"Уведомления, новых: {count}, есть важное":["Notifications, ",["count"]," new, including important ones"],\
"Загрузка обновления":["Downloading update"],\
"Обновление приложения":["App update"],\
"nav.responses":["Applied"],\
"nav.today":["Today"],\
"Карьерный дневник":["Career journal"],\
"Назад к аккаунту":["Back to Account"],\
"Назад к вакансиям":["Back to Jobs"],\
"Назад к дневнику":["Back to Journal"],\
"Назад к ИИ-консультанту":["Back to AI coach"],\
"Назад к карьере":["Back to Career"],\
"Назад к откликам":["Back to Applications"],\
"Назад к профилю":["Back to Profile"],\
"Назад к цифровому следу":["Back to Online presence"],\
"Назад: {label}":["Back to ",["label"]],\
"Открываем ИИ-консультанта…":["Opening AI coach…"],\
"Доступна новая версия":["New version available"],\
"Доступна новая версия. Нажмите, чтобы загрузить":["New version available. Click to download"],\
"Доступно обновление":["Update available"],\
"Загружаем обновление · {percent} %":["Downloading update · ",["percent"],"%"],\
"Загружается новая версия: {percent} %":["Downloading the new version: ",["percent"],"%"],\
"Загружается: {percent} %":["Downloading: ",["percent"],"%"],\
"Загрузить":["Download"],\
"Не загрузилось — нажмите, чтобы повторить":["Download failed. Click to try again"],\
"Не удалось загрузить новую версию. Нажмите, чтобы повторить":["Couldn’t download the new version. Click to try again"],\
"Не удалось загрузить обновление":["Couldn’t download the update"],\
"Новая версия готова — применится при перезапуске":["New version ready. It applies when you restart"],\
"Новая версия готова и применится при перезапуске. Нажмите, чтобы перезапустить сейчас":["New version ready. It applies when you restart. Click to restart now"],\
"Обновление готово":["Update ready"],\
"Перезапустим, когда закончится отправка":["We’ll restart once sending is finished"],\
"Перезапустить без сохранения":["Restart without saving"],\
"{who} · интервью {when}":[["who"]," · interview ",["when"]],\
"Ближайшее: {nearest}.":["Next up: ",["nearest"],"."],\
"Ещё {waiting, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} вас":[["waiting","plural",{"one":["#"," more application is"],"other":["#"," more applications are"]}]," waiting for you"],\
"Как прошло интервью по «{role}»?":["How did the interview for ",["role"]," go?"],\
"Как прошло интервью с {employer}?":["How did the interview with ",["employer"]," go?"],\
"Открыть «Отклики»":["Open Applications"],\
"Закрыть уведомление":["Dismiss notification"],\
"Подготовиться":["Prepare"],\
"Загружаем уведомления":["Loading notifications"],\
"Новое.":["New."],\
"Новых уведомлений нет":["No new notifications"],\
"Отметить всё прочитанным":["Mark all as read"],\
"Раньше":["Earlier"],\
"Важно":["Important"],\
"Важно: нужно ваше действие":["Important: needs your attention"],\
"Показать ещё 20":["Show 20 more"],\
"События откликов":["Application updates"],\
"В резюме город не указан.":["Your resume doesn’t mention a city."],\
"Другой город":["Another city"],\
"Не сохранилось. Нажмите ещё раз.":["That didn’t save. Click again."],\
"Условия поиска не загрузились.":["Couldn’t load your job preferences."],\
"{count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":[["count","plural",{"one":["#"," skill"],"other":["#"," skills"]}]],\
"{places, plural, one {# место} few {# места} many {# мест} other {# места}}":[["places","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"Ваш опыт из резюме":["Experience from your resume"],\
"Где ищете работу":["Where you’re looking"],\
"Где ищете работу: <b>{where}</b>":["Where you’re looking: <b>",["where"],"</b>"],\
"ещё {left}":[["left"]," more"],\
"Места работы":["Work history"],\
"Навыки и образование":["Skills and education"],\
"По нему найдём роли, где вы подходите лучше всего, с зарплатой и вакансиями.":["We’ll use it to find the roles you fit best, with salaries and jobs."],\
"По нему нашли {count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}, где вы подходите лучше всего, с зарплатой и вакансиями.":["We used it to find ",["count","plural",{"one":["#"," role"],"other":["#"," roles"]}]," you fit best, with salaries and jobs."],\
"Показать роли":["Show roles"],\
"Проверить опыт":["Check experience"],\
"дальше":["next"],\
"Итог появится здесь и в уведомлениях.":["The result will appear here and in notifications."],\
"Можно уйти в любой раздел.":["You can go to any section."],\
"Нашли {places}":["Found ",["places"]],\
"Разбор идёт дольше обычного. Можно подождать или загрузить файл снова.":["This is taking longer than usual. You can wait or upload the file again."],\
"Читаем":["Reading"],\
"Читаем ваше резюме":["Reading your resume"],\
"Выбрать другой файл":["Choose another file"],\
"Выбрать цель":["Choose a goal"],\
"Можно уже сейчас":["What you can do now"],\
"Начнём с того, что вам нужно сейчас. Поменять можно в любой момент.":["Let’s start with what you need now. You can change it at any time."],\
"Не удалось сохранить цель. Попробуйте ещё раз.":["Couldn’t save the goal. Try again."],\
"По нему покажем, кем вы можете работать и сколько за это платят.":["We’ll use it to show what you could work as and what it pays."],\
"Расскажите о своём опыте":["Tell us about your experience"],\
"Спросить ИИ-консультанта":["Ask the AI coach"],\
"Цель поиска":["Search goal"],\
"Что вы ищете":["What you’re looking for"],\
"Что вы сейчас ищете?":["What are you looking for right now?"],\
"Не удалось сохранить ответ. Нажмите ещё раз.":["Couldn’t save your answer. Click again."],\
"Отменить ответ":["Undo the answer"],\
"Почему мы так думаем":["Why we think so"],\
"Предложение сменить статус":["Suggestion to change your status"],\
"Хорошо, оставляем «{statusTitle}»":["OK, we’ll keep “",["statusTitle"],"”"],\
"Не удалось вернуть прежний статус.":["Couldn’t restore your previous status."],\
"Сменить":["Change"],\
"Статус возвращён: {revertedTitle}":["Status restored: ",["revertedTitle"]],\
"Статус сменён":["Status changed"],\
"Статус: <b>{title}</b>":["Status: <b>",["title"],"</b>"],\
"«Сегодня» не загрузилось.":["Today didn’t load."],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новые вакансии}}":[["count","plural",{"one":["#"," new job"],"other":["#"," new jobs"]}]],\
"Загружаем «Сегодня»":["Loading Today"],\
"Не удалось загрузить «Сегодня».":["Couldn’t load Today."],\
"{day} в {time}":[["day"]," at ",["time"]],\
"{count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}}":[["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"Ближе всего — роль «{label}»":["Closest match: ",["label"]],\
"Вилка — по {sample} с указанной зарплатой. {label}.":["Range based on ",["sample"]," with a listed salary. ",["label"],"."],\
"Отклик не дошёл":["Your application wasn’t delivered"],\
"Посмотреть находку":["View the finding"],\
"{interviews, plural, one {# интервью} few {# интервью} many {# интервью} other {# интервью}}":[["interviews","plural",{"one":["#"," interview"],"other":["#"," interviews"]}]],\
"{offers, plural, one {# оффер} few {# оффера} many {# офферов} other {# оффера}}":[["offers","plural",{"one":["#"," offer"],"other":["#"," offers"]}]],\
"С {date}: {count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":["Since ",["date"],": ",["count","plural",{"one":["#"," application"],"other":["#"," applications"]}]],\
"Завтра":["Tomorrow"],\
"{unreadCount, plural, one {# новое} few {# новых} many {# новых} other {# новых}}":[["unreadCount","plural",{"one":["#"," new"],"other":["#"," new"]}]],\
"Новых нет":["Nothing new"],\
"{count, plural, one {# подключение требует входа} few {# подключения требуют входа} many {# подключений требуют входа} other {# подключения требуют входа}}":[["count","plural",{"one":["#"," connection needs"],"other":["#"," connections need"]}]," you to sign in"],\
"другое подключение":["another connection"],\
"Ответьте на вопросы":["Answer the questions"],\
"Вилка <b>{wage}</b>":["Range <b>",["wage"],"</b>"],\
"Есть":["You have"],\
"Загружаем вакансии":["Loading jobs"],\
"Искать эту роль":["Search for this role"],\
"Не удалось загрузить вакансии.":["Couldn’t load jobs."],\
"Не удалось загрузить требования.":["Couldn’t load requirements."],\
"Не хватает":["Missing"],\
"Подтвердить ещё {factsLeft, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}":["Confirm ",["factsLeft","plural",{"one":["#"," more fact"],"other":["#"," more facts"]}]],\
"Подходящих вакансий нет":["No matching jobs"],\
"совпадение":["match"],\
"Считаем требования":["Calculating requirements"],\
"Загружаем дела на сегодня":["Loading today’s tasks"],\
"На сегодня дел нет":["Nothing to do today"],\
"Напишем, как только появятся новые вакансии по вашим ролям.":["We’ll let you know when there are new jobs for your roles."],\
"Не удалось загрузить дела на сегодня.":["Couldn’t load today’s tasks."],\
"Не удалось загрузить остальные дела.":["Couldn’t load the other tasks."],\
"Уточнить профиль":["Complete your profile"],\
"Работа, знаю кем":["A job, and I know what kind"],\
"Работа, пока не знаю кем":["A job, not sure what yet"],\
"Работаю, присматриваюсь к предложениям":["Working, open to offers"],\
"Работу, и знаю, кем хочу работать":["A job, and I know what I want to do"],\
"Работу, но пока не знаю, кем":["A job, but I don’t know what I want to do"],\
"Расту на текущей работе":["Growing in my current job"],\
"Смена профессии":["Career change"],\
"Уже работаю, хочу расти":["I have a job and want to grow"],\
"Хочу сменить профессию":["I want to change careers"],\
"{count} из {total, plural, one {# частого требования} few {# частых требований} many {# частых требований} other {# частых требований}} у вас уже есть":["You already have ",["count"]," of ",["total","plural",{"one":["#"," common requirement"],"other":["#"," common requirements"]}]],\
"{sampleSize, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["sampleSize","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"LinkedIn · черновик готов":["LinkedIn · draft ready"],\
"Ближайшее: {place}, интервью {moment}.":["Next up: ",["place"],", interview ",["moment"],"."],\
"Ваши отклики: {applied}":["Your applications: ",["applied"]],\
"Ещё {count, plural, one {# дело} few {# дела} many {# дел} other {# дела}}":[["count","plural",{"one":["#"," more task"],"other":["#"," more tasks"]}]],\
"Частые требования — из {sample} по роли «{roleTitle}».":["Common requirements from ",["sample"]," for ",["roleTitle"],"."],\
"Не удалось загрузить уведомления.":["Couldn’t load notifications."],\
"Не удалось отметить всё прочитанным.":["Couldn’t mark everything as read."],\
"Не удалось отметить уведомление прочитанным.":["Couldn’t mark the notification as read."],\
"Все отклики":["All applications"],\
"Показано {shown} из {total} дел":["Showing ",["shown"]," of ",["total"]," tasks"],\
"Что ещё сделать сегодня":["What else to do today"],\
"Скрыто":["Hidden"],\
"«{company}» прислала оффер":[["company"]," sent an offer"],\
"Ближайшее интервью {day}, «{who}»":["Next interview ",["day"],", ",["who"]],\
"Как прошло интервью с «{employer}»?":["How did the interview with ",["employer"]," go?"],\
"Отклик в «{employer}» не дошёл.":["Your application to ",["employer"]," wasn’t delivered."],\
"Отклик на «{role}» не дошёл.":["Your application for ",["role"]," wasn’t delivered."],\
"Открыть оффер":["Open the offer"],\
"Разберём ответы и подготовим письмо после встречи.":["After the interview we’ll review your answers and write a follow-up."],\
"Сравните условия с вашими ожиданиями и другими офферами.":["Compare the terms with your expectations and other offers."],\
"Выбрать новую роль":["Choose a new role"],\
"Какую должность хотите через год?":["What position do you want in a year?"],\
"Какую роль ищете?":["What role are you looking for?"],\
"Куда хотите перейти?":["What do you want to move into?"],\
"Например, операционный директор":["For example, chief operating officer"],\
"Например, продакт-менеджер":["For example, product manager"],\
"Нашли {found} по вашему опыту.":["We found ",["found"]," that fit your experience."],\
"По вашему опыту нашли {found} с зарплатой и числом вакансий.":["Based on your experience, we found ",["found"]," with salaries and job counts."],\
"По вашему опыту подберём роли с зарплатой и числом вакансий.":["We’ll find roles that fit your experience, with salaries and job counts."],\
"Покажем вакансии по ней и зарплату в вашем городе.":["We’ll show jobs for it and what they pay in your city."],\
"Покажем, что из опыта уже подходит и чего не хватает. Подберём вакансии в промежуточной роли.":["We’ll show what already fits from your experience and what’s missing, and find jobs in a role along the way."],\
"Показать {total, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":["Show ",["total","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"Показать вакансии":["Show jobs"],\
"Помочь выбрать":["Help me choose"],\
"Посмотрите, кем вы можете работать":["See what you could work as"],\
"Поставить цель":["Set a goal"],\
"Сравним с вашей ролью и соберём план на 90 дней в «Дневнике».":["We’ll compare it with your role and build a 90-day plan in your Journal."],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["count","plural",{"one":["#"," application"],"other":["#"," applications"]}]],\
"{count} без ответа дольше двух недель":[["count"]," without a reply for over two weeks"],\
"Без ответа {silent} · можно напомнить {remind}":["No reply ",["silent"]," · you can remind ",["remind"]],\
"В архив {count}":["Archive ",["count"]],\
"В архиве {count}":["Archived ",["count"]],\
"Можно напомнить о себе: {company}":["You can follow up with ",["company"]],\
"Строка скрыта":["Line hidden"],\
"Сменим статус на «{status}» и покажем подборку.":["We’ll change your status to “",["status"],"” and show your matches."],\
"Статус возвращён: «{title}»":["Status restored: ",["title"]],\
"Статус: «{title}»":["Status: ",["title"]],\
"Все {count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":["All ",["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"Напишем, когда появятся. Можно расширить условия поиска.":["We’ll write to you when they appear. You can widen your job preferences."],\
"Новые вакансии по вашим ролям":["New jobs for your roles"],\
"{subject}, с {day}":[["subject"],", from ",["day"]],\
"День {day} из {total}":["Day ",["day"]," of ",["total"]],\
"Записано в профиль":["Saved to your profile"],\
"Записать в профиль":["Save to profile"],\
"Запишем результат в профиль":["Let’s save a result to your profile"],\
"Например: запустили еженедельный релиз":["For example: launched a weekly release"],\
"Не записалось, попробуйте ещё раз":["That didn’t save. Try again"],\
"План к цели «{goal}»":["Plan for your goal: ",["goal"]],\
"Подготовить":["Prepare"],\
"{title} готов":[["title"]," is ready"],\
"{title} почти готов":[["title"]," is almost ready"],\
"Отклик в «{company}»":["Application to ",["company"]],\
"Отклик на «{role}»":["Application for ",["role"]],\
"Письмо и резюме готовы к проверке":["Cover letter and resume are ready to review"],\
"Письмо и резюме одобрены":["Cover letter and resume approved"],\
"Письмо и резюме одобрены.":["Cover letter and resume approved."],\
"Письмо и резюме собраны под вакансию. Проверьте их и откликнитесь.":["Your cover letter and resume are tailored to the job. Check them and apply."],\
"Пост «{title}»":["Post: ",["title"]],\
"Пост {title}":["Post: ",["title"]],\
"Проверить и откликнуться":["Review and apply"],\
"Черновик готов":["Draft ready"],\
"{company}, с {day}":[["company"],", from ",["day"]],\
"День <n>{day}</n> из <n>{total}</n>":["Day <n>",["day"],"</n> of <n>",["total"],"</n>"],\
"Загружаем план":["Loading the plan"],\
"Например: запустила еженедельный релиз":["For example: launched a weekly release"],\
"Не удалось загрузить план.":["Couldn’t load the plan."],\
"Все связи":["All connections"],\
"Знакомые в компании":["People you know at the company"],\
"Знакомые в компании · {count}":["People you know at the company · ",["count"]],\
"Откликнулся":["Application sent"],\
"Вакансия не найдена":["Job not found"],\
"Загружаем вакансию…":["Loading the job…"],\
"Не удалось загрузить вакансию":["Couldn’t load the job"],\
"{city} и ещё {others}":[["city"]," and ",["others"]," more"],\
"{count, plural, one {# город} few {# города} many {# городов} other {# города}}":[["count","plural",{"one":["#"," city"],"other":["#"," cities"]}]],\
"Город вакансии":["Job city"],\
"<n>{count}</n> {count, plural, one {знакомый} other {знакомых}}":["<n>",["count"],"</n> ",["count","plural",{"one":["person you know"],"other":["people you know"]}]],\
"Ещё <n>{count}</n> {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":["<n>",["count"],"</n> more ",["count","plural",{"one":["job"],"other":["jobs"]}]],\
"Карточка компании":["Company page"],\
"Откликнуться напрямую":["Apply directly"],\
"Вывод ИИ-консультанта":["AI coach’s verdict"],\
"Деньги · {big}":["Salary · ",["big"]],\
"Написать {toName}":["Message ",["toName"]],\
"О компании и люди":["About the company and people"],\
"Открыть: вакансия":["Open: job"],\
"Загрузите резюме — посчитаем совпадение.":["Upload your resume to get a match score."],\
"Мало требований для расчёта":["Too few requirements for a score"],\
"Не удалось посчитать совпадение":["Couldn’t calculate the match"],\
"Нет профиля":["No profile"],\
"Совпадение {percent} %":[["percent"],"% match"],\
"Совпадение <n>{percent} %</n>":["Match <n>",["percent"],"%</n>"],\
"Считаем совпадение…":["Calculating your match…"],\
"Текст вакансии скрыт":["The job description is hidden"],\
"Почему {percent} %":["Why ",["percent"],"%"],\
"только {area}":[["area"]," only"],\
"{circle, plural, =1 {1-й круг} other {#-й круг}}":[["circle","plural",{"1":["1st degree"],"2":["2nd degree"],"3":["3rd degree"],"one":["degree ","#"],"other":["degree ","#"]}]],\
"Вакансии и люди компании":["Jobs and people at the company"],\
"Кто нанимает":["Who’s hiring"],\
"Кто нанимает в {name}":["Who’s hiring at ",["name"]],\
" · есть пропуски":[" · some gaps"],\
" · подходит":[" · good fit"],\
"Общее резюме, PDF":["General resume, PDF"],\
"Резюме hh.ru «{hhTitle}»{value}":["hh.ru resume “",["hhTitle"],"”",["value"]],\
"Резюме hh.ru не выбрано":["No hh.ru resume selected"],\
"ваши ожидания":["your target"],\
"Ваши ожидания внутри вилки":["Your target is within the range"],\
"Ваши ожидания внутри оценки рынка":["Your target is within the market estimate"],\
"Ваши ожидания выше вилки":["Your target is above the range"],\
"Ваши ожидания выше оценки рынка":["Your target is above the market estimate"],\
"Ваши ожидания ниже вилки":["Your target is below the range"],\
"Ваши ожидания ниже оценки рынка":["Your target is below the market estimate"],\
"вилка":["salary range"],\
"Откуда это число":["Where this number comes from"],\
"рынок":["market"],\
"Загружаем вакансию":["Loading the job"],\
"Не удалось открыть вакансию":["Couldn’t open the job"],\
"Открыть на сайте":["Open on the site"],\
"Сравнение с одной вакансией — не оценка рынка":["This compares you with one job, not the market"],\
"Будет плюсом":["Nice to have"],\
"Проверить: {text}":["Check: ",["text"]],\
"Не удалось загрузить текст":["Couldn’t load the description"],\
"Читаем текст вакансии":["Reading the job description"],\
"Как откликнуться":["How to apply"],\
"Написать: {name}":["Message ",["name"]],\
"Участник сети":["Network member"],\
"{matched} из {total} требований есть в профиле":["your profile covers ",["matched"]," of ",["total"]," requirements"],\
"{opening}: {count}, включая «{text}».":[["opening"],": ",["count"],", including “",["text"],"”."],\
"{opening}: {count}, самое сильное — «{text}».":[["opening"],": ",["count"],". Your strongest match is “",["text"],"”."],\
"{opening}: {count}.":[["opening"],": ",["count"],"."],\
"Можно откликаться с оговоркой":["Worth applying, with a caveat"],\
"Скорее не стоит":["Probably not worth applying"],\
"Спросят про «{text}» — в профиле это есть частично, подготовьте пример.":["Expect a question about “",["text"],"”. Your profile covers it in part, so prepare an example."],\
"Спросят про «{text}» — в профиле этого нет, готовьте честный ответ.":["Expect a question about “",["text"],"”. It isn’t in your profile, so prepare an honest answer."],\
"Стоит откликаться":["Worth applying"],\
"Сначала проверьте страну: удалённо только из {labels}, Россия в тексте не названа.":["Check the country first: remote only from ",["labels"],", Russia isn’t mentioned."],\
"{circle, plural, =1 {1 круг} other {# круг}}":[["circle","plural",{"1":["1st degree"],"2":["2nd degree"],"3":["3rd degree"],"one":["degree ","#"],"other":["degree ","#"]}]],\
"Мои связи в компании · {named}":["My connections at the company · ",["named"]],\
"Рекрутер этой вакансии":["Recruiter for this job"],\
"Не удалось загрузить вакансию.":["Couldn’t load the job."],\
"Опубликована {date}":["Posted ",["date"]],\
"Похожие есть в подборке.":["You’ll find similar ones in your matches."],\
"Не удалось открыть вакансию.":["Couldn’t open the job."],\
"Сравнение с одной вакансией":["Compared with one job"],\
"Это не оценка рынка: процент считаем только по этому тексту.":["This isn’t a market estimate: the score is based on this text only."],\
"Загрузите резюме, и посчитаем совпадение с этой вакансией.":["Upload your resume to see how well you match this job."],\
"Можно, с оговоркой":["Possible, with a caveat"],\
"Не удалось посчитать совпадение.":["Couldn’t calculate the match."],\
"Новые расчёты появятся {day}.":["New match scores will be available on ",["day"],"."],\
"Новые расчёты появятся в следующем месяце.":["New match scores will be available next month."],\
"Появится через минуту":["Ready in a minute"],\
"Расчёты на месяц закончились":["No match scores left this month"],\
"Совет ИИ-консультанта":["AI coach’s advice"],\
"Считаем совпадение":["Calculating your match"],\
"Да, расскажу":["Yes, I’ll explain"],\
"Есть у вас такой опыт: «{text}»?":["Do you have this experience: “",["text"],"”?"],\
"Откликнулись":["Application sent"],\
"Откликнулись {date}":["Application sent ",["date"]],\
"Сохранить вакансию":["Save job"],\
"Удалённо · только из ЕС":["Remote · EU only"],\
"эта вакансия":["this job"],\
"Эта вакансия":["This job"],\
"Ещё: не подходит, скрыть, поделиться":["More: not a fit, hide, share"],\
"Не удалось скопировать ссылку":["Couldn’t copy the link"],\
"Поделиться":["Share"],\
"Скрыта из подборки":["Hidden from your matches"],\
"Ссылка скопирована":["Link copied"],\
"vacancyText.hide":["Hide"],\
"Не удалось загрузить текст.":["Couldn’t load the description."],\
"нет в опыте":["not in your experience"],\
"Работодатель показывает его только после отклика.":["The employer shows it only after you apply."],\
"{matched} из {total, plural, one {# требования} other {# требований}} есть в вашем опыте":["You have ",["matched"]," of ",["total","plural",{"one":["#"," requirement"],"other":["#"," requirements"]}]],\
"{opening}: сильнее всего совпадает «{text}».":[["opening"],". Your strongest match is “",["text"],"”."],\
"В вакансии {count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}.":["The job has ",["count","plural",{"one":["#"," requirement"],"other":["#"," requirements"]}],"."],\
"Есть: {fact}":["You have it: ",["fact"]],\
"Не всё есть в опыте: «{text}». Напишите в письме, как быстро осваивали новое.":["Your experience doesn’t cover “",["text"],"”. In your cover letter, show how fast you’ve picked up new things."],\
"Неизвестно":["Unknown"],\
"Нет в опыте":["Not in your experience"],\
"Пожелания «будет плюсом» процент не снижают.":["Nice-to-haves don’t lower your score."],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total} дают {percent} %.":["The score shows how many of the job’s requirements your experience covers: ",["matched"]," of ",["total"]," makes ",["percent"],"%."],\
"Спросят про «{text}».":["Expect a question about “",["text"],"”."],\
"Сравните текст с опытом сами.":["Compare the description with your experience yourself."],\
"Частично":["Partly"],\
"Частично: {fact}":["Partly: ",["fact"]],\
"Частичное совпадение считаем за половину.":["A partial match counts as half."],\
"{amount} {sign}":[["sign"],["amount"]],\
"{amount} ₽":["₽",["amount"]],\
"{amount} тыс. ₽":["₽",["amount"],"K"],\
"{money} в месяц по курсу ЦБ на {day}":[["money"]," a month at the exchange rate for ",["day"]],\
"{money} по курсу ЦБ на {day}":[["money"]," at the exchange rate for ",["day"]],\
"Ваши ожидания выше: здесь платят до {sum}.":["Your target is higher: this job pays up to ",["sum"],"."],\
"Ваши ожидания: от {amount}":["Your target: from ",["amount"]],\
"до вычета налога":["before tax"],\
"Можно просить от {sum}.":["You can ask for ",["sum"]," or more."],\
"на руки":["after tax"],\
"Рынок роли в {city}: {range}":["Market for the role in ",["city"],": ",["range"]],\
"Рынок роли: {range}":["Market for the role: ",["range"]],\
"Работодатель снял её {day}.":["The employer took it down on ",["day"],"."],\
"Работодатель снял её.":["The employer took it down."],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}} в этом месяце":[["left","plural",{"one":["#"," application"],"other":["#"," applications"]}]," left this month"],\
"На тарифе выше откликов больше.":["A higher plan gives you more applications."],\
"Новые появятся {day}.":["You’ll get new ones on ",["day"],"."],\
"Сначала проверьте страну: работодатель нанимает только жителей ЕС":["Check the country first: the employer hires only EU residents"],\
"Сначала проверьте страну. Работодатель нанимает только здесь: {countries}.":["Check the country first. The employer hires only here: ",["countries"],"."],\
"Письмо готово":["Cover letter is ready"],\
"резюме «{resumeTitle}»":["resume “",["resumeTitle"],"”"],\
"резюме «{resumeTitle}» подходит":["resume “",["resumeTitle"],"” is a good fit"],\
"резюме «{resumeTitle}», есть пропуски":["resume “",["resumeTitle"],"”, some gaps"],\
"резюме hh.ru не выбрано":["no hh.ru resume selected"],\
"Через ваш hh.ru":["Through your hh.ru"],\
"{count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}":[["count","plural",{"one":["#"," requirement"],"other":["#"," requirements"]}]],\
"желательно":["nice to have"],\
"неизвестно":["unknown"],\
"нет в профиле":["not in your profile"],\
"следует из опыта: {impliedRole}":["implied by your experience: ",["impliedRole"]],\
"Требования · {count}":["Requirements · ",["count"]],\
"Требования: {matched} из {total} есть в профиле":["Requirements: ",["matched"]," of ",["total"]," are in your profile"],\
"частично · {quote}":["partly · ",["quote"]],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} с зарплатой":[["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]," with a listed salary"],\
"в вакансии":["in the job post"],\
"в вакансии {money}, курс ЦБ на {day}":[["money"]," in the job post, exchange rate for ",["day"]],\
"Ваши ожидания — {value}":["You expect ",["value"]],\
"рынка по роли нет":["no market data for the role"],\
"Рынка по этой роли нет: мало вакансий с зарплатой.":["No market data for this role: too few jobs list a salary."],\
"рынок {range}":["market ",["range"]],\
"Рынок по роли {range}":["Market for this role: ",["range"]],\
"Шкала: {head}":["Scale: ",["head"]],\
"Шкала: {head}; ваши ожидания {mine} отмечены":["Scale: ",["head"],"; your target of ",["mine"]," is marked"],\
"Шкала: {head}; вилка вакансии и ваши ожидания {mine} отмечены":["Scale: ",["head"],"; the job’s range and your target of ",["mine"]," are marked"],\
"Шкала: {head}; вилка вакансии отмечена":["Scale: ",["head"],"; the job’s range is marked"],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}}":[["left","plural",{"one":["#"," application"],"other":["#"," applications"]}]," left"],\
"hh.ru — письмо и ваше резюме":["hh.ru: cover letter and your resume"],\
"Откликнуться на hh.ru":["Apply on hh.ru"],\
"Открыть вакансию на {name}":["Open the job on ",["name"]],\
"Открыть на {name}":["Open on ",["name"]],\
"Пост в Telegram":["Telegram post"],\
"Сайт компании — анкета из {count, plural, one {# вопроса} other {# вопросов}}":["Company site: form with ",["count","plural",{"one":["#"," question"],"other":["#"," questions"]}]],\
"Через знакомого — {name}":["Through someone you know: ",["name"]],\
"Через знакомого: {name}":["Through someone you know: ",["name"]],\
"{cities}, ещё {rest}":[["cities"],", ",["rest"]," more"],\
"{sum} в час":[["sum"]," per hour"],\
"В вакансии {original}; {rates}":["Listed as ",["original"],"; ",["rates"]],\
"В валюте оценки {original}; {rates}":["Estimated as ",["original"],"; ",["rates"]],\
"курс ЦБ на {date}":["exchange rate for ",["date"]],\
"курс ЦБ на {date}: {pairs}":["exchange rate for ",["date"],": ",["pairs"]],\
"сильное":["strong"],\
"слабое":["weak"],\
"Удалённо · везде":["Remote · anywhere"],\
"хорошее":["good"],\
"частичное":["partial"],\
"Вилка {caption}":["Range ",["caption"]],\
"Знакомый: {friend}":["You know: ",["friend"]],\
"Открыть полностью":["Open full job"],\
"Сводка: {canonicalTitle} · {company}":["Summary: ",["canonicalTitle"]," · ",["company"]],\
"Требования из текста вакансии сверены с опытом в профиле: есть в профиле — целиком, частично — наполовину.":["We compare the requirements in the job posting with the experience in your profile. What you have counts in full, partial matches count as half."],\
"Зарплата от — в условиях поиска":["Minimum salary is in your job preferences"],\
"локации":["locations"],\
"Найти: {label}":["Find: ",["label"]],\
"Остальные":["Others"],\
"роли":["roles"],\
"Частые":["Popular"],\
" · по возрастанию":[" · low to high"],\
" · по убыванию":[" · high to low"],\
"Дата · {date}":["Date · ",["date"]],\
"Локации · {count}":["Locations · ",["count"]],\
"Показать {shown, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":["Show ",["shown","plural",{"one":["#"," job"],"other":["#"," jobs"]}]],\
"Показать {shown}":["Show ",["shown"]],\
"Роли · {count}":["Roles · ",["count"]],\
"Сбросить фильтры":["Reset filters"],\
"Формат · {count}":["Work format · ",["count"]],\
"+ ещё {rest}":["+ ",["rest"]," more"],\
"Все фильтры":["All filters"],\
"Фильтры вакансий":["Job filters"],\
"Фильтры: {kind}":["Filters: ",["kind"]],\
"Показать скрытые":["Show hidden"],\
"Вернуть в подборку":["Return to matches"],\
"Возвращаем…":["Restoring…"],\
"Действия: {name}":["Actions: ",["name"]],\
"Скопировать ссылку":["Copy link"],\
"У вакансии нет ссылки":["This job has no link"],\
"Ещё действия":["More actions"],\
"Загружаем скрытые…":["Loading hidden jobs…"],\
"Почему скрыто: {name}":["Why it’s hidden: ",["name"]],\
"скрыто":["hidden"],\
"Скрытые вакансии":["Hidden jobs"],\
"Скрытые вакансии не загрузились":["Hidden jobs didn’t load"],\
"Скрытых вакансий нет":["No hidden jobs"],\
"Вакансии по опыту показаны без процента":["Jobs based on your experience are shown without a match score"],\
"Выберите роль, и посчитаем совпадение":["Pick a role to get a match score"],\
"Загружаем подборку…":["Loading your matches…"],\
"Опыта в профиле нет":["No experience in your profile"],\
"Отметки «сохранено» и «откликнулись» не загрузились.":["Saved and Applied marks didn’t load."],\
"Отметки «сохранено» и «откликнулся» не загрузились":["Saved and Applied marks didn’t load"],\
"По фильтрам ничего":["No jobs for these filters"],\
"Подборка не обновилась":["Your matches didn’t refresh"],\
"Подборка не отсортировалась":["Your matches weren’t sorted"],\
"Профиль пуст":["Your profile is empty"],\
"Снять условие":["Remove this filter"],\
"Напишем, когда появятся новые.":["We’ll let you know when new ones appear."],\
"нет профиля":["no profile yet"],\
"Сортируем подборку…":["Sorting your matches…"],\
"Требования из текста вакансии · {count}":["Requirements from the job description · ",["count"]],\
"Вы добавили":["Added by you"],\
"Действия: {title}":["Actions: ",["title"]],\
"Сравнение с одной вакансией, не оценка рынка":["Compared with one job, not the market"],\
"{matched} из {total}<h> требований есть в профиле</h>":[["matched"]," of ",["total"],"<h> requirements are in your profile</h>"],\
"ваша вакансия, видна только вам":["your job, visible only to you"],\
"Ваша вакансия: {title}":["Your job: ",["title"]],\
"ваша<h>, видна только вам</h>":["yours<h>, visible only to you</h>"],\
"Видна только вам":["Visible only to you"],\
"всего {total} треб.":[["total"]," reqs. total"],\
"Ещё действия: {ownName}":["More actions: ",["ownName"]],\
"мало требований":["too few requirements"],\
"по {total} треб.":["from ",["total"]," reqs."],\
"Раскрыть":["Expand"],\
"совпадение, {tier}":["match, ",["tier"]],\
"считаем":["calculating"],\
"считаем…":["calculating…"],\
"Убрать из сохранённых":["Remove from saved"],\
"Удалить: {title}":["Delete: ",["title"]],\
"Вставить текст":["Paste the text"],\
"Закрыть: своя вакансия":["Close: your own job"],\
"На странице нет текста вакансии":["The page has no job description"],\
"Проверить свою вакансию":["Check your own job"],\
"Своих вакансий уже {max} — это предел":["You’ve reached the limit of ",["max"]," jobs of your own"],\
"Своя вакансия":["Your own job"],\
"Ссылка или текст вакансии":["Job link or description"],\
"Страница не открылась":["The page didn’t open"],\
"Читаем вакансию…":["Reading the job…"],\
"Этот сайт не разрешает читать страницу":["This site doesn’t allow reading the page"],\
"новые":["newest"],\
"по столбцу «{column}»":["by “",["column"],"”"],\
"с большей зарплатой":["highest salary"],\
"с большим совпадением":["best match"],\
"В подборке одна роль":["Your matches cover one role"],\
"Все роли на {upgrade}":["All roles on ",["upgrade"]],\
"Выбрано {selected} из {max} ролей":[["selected"]," of ",["max"]," roles selected"],\
"Другие роли на {upgrade}":["Other roles on ",["upgrade"]],\
"На Free роль можно менять раз в месяц":["On Free, you can change your role once a month"],\
"Сменить роль можно {day}":["You can change the role on ",["day"]],\
"дд.мм":["dd.mm"],\
"Когда откликнулись, дд.мм":["Date applied, dd.mm"],\
"Мало денег":["Pay is too low"],\
"Назад к действиям":["Back to actions"],\
"Не та компания":["Wrong company"],\
"Не те условия":["Wrong conditions"],\
"Нет такой даты":["No such date"],\
"Отметить":["Mark"],\
"Скрываем…":["Hiding…"],\
"Скрыть вакансию":["Hide job"],\
"Уже неактуально":["No longer relevant"],\
"Уже откликнулись":["Already applied"],\
"Закрытые сохранённые вакансии":["Closed saved jobs"],\
"{count, plural, one {сохранённая вакансия} few {сохранённые вакансии} many {сохранённых вакансий} other {сохранённые вакансии}}":[["count","plural",{"one":["saved job"],"other":["saved jobs"]}]],\
"Загружаем сохранённые вакансии":["Loading saved jobs"],\
"Не удалось удалить. Попробуйте ещё раз.":["Couldn’t delete. Try again."],\
"Перейти в подборку":["Go to matches"],\
"Сохранённые вакансии":["Saved jobs"],\
"Сохранённые вакансии не загрузились":["Saved jobs didn’t load"],\
"Сохранённых вакансий нет":["No saved jobs"],\
"Сохраните вакансию закладкой в подборке, и она появится здесь":["Bookmark a job in your matches and it will show up here"],\
"Проверить {count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":["Check ",["count","plural",{"one":["#"," skill"],"other":["#"," skills"]}]],\
"Не скрыто вакансий: {failed}":["Jobs not hidden: ",["failed"]],\
"Не удалось разобрать подборку":["Couldn’t review your matches"],\
"Подборка слабо совпадает · подходит <n>{keep}</n> из <n>{total}</n>":["These jobs are a weak match · <n>",["keep"],"</n> of <n>",["total"],"</n> fit"],\
"Разбираем <n>{total}</n> {total, plural, one {вакансию} few {вакансии} many {вакансий} other {вакансии}}…":["Reviewing <n>",["total"],"</n> ",["total","plural",{"one":["job"],"other":["jobs"]}],"…"],\
"Разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Reviewed the first <n>",["total"],"</n> of <n>",["pool"],"</n> ",["pool","plural",{"one":["job"],"other":["jobs"]}]],\
"Скрывать нечего: вакансия подходит":["Nothing to hide: the job is a fit"],\
"Скрывать нечего: все <n>{total}</n> {total, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} подходят":["Nothing to hide: all <n>",["total"],"</n> ",["total","plural",{"one":["job is"],"other":["jobs are"]}]," a fit"],\
"Скрывать нечего: разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Nothing to hide: reviewed the first <n>",["total"],"</n> of <n>",["pool"],"</n> ",["pool","plural",{"one":["job"],"other":["jobs"]}]],\
"Скрыть выбранные · <n>{count}</n>":["Hide selected · <n>",["count"],"</n>"],\
"Вы откликнулись":["You applied"],\
"Выберите роль":["Choose a role"],\
"Ещё: не подходит, скрыть, поделиться. {name}":["More: not a fit, hide, share. ",["name"]],\
"Скрыть: {name}":["Hide: ",["name"]],\
"Вакансии: таблица с сортировкой по столбцам":["Jobs: table with sortable columns"],\
"Город и формат":["City and format"],\
"Действия":["Actions"],\
"Как пересчитаны деньги":["How salaries are converted"],\
"сортировать":["sort"],\
"{line}. Можно просить от {from}":[["line"],". You can ask for ",["from"]],\
"{text}, вы просите от {floor}":[["text"],", you want ",["floor"]," or more"],\
"В компании из «Мои связи»: <b>{name}</b>":["From My network at this company: <b>",["name"],"</b>"],\
"В компании из «Мои связи»: <b>{name}</b> и ещё {rest}":["From My network at this company: <b>",["name"],"</b> and ",["rest"]," more"],\
"Деньги:":["Salary:"],\
"Задачи:":["Tasks:"],\
"Не хватает: {skills}.":["Missing: ",["skills"],"."],\
"Требования:":["Requirements:"],\
"Без откликов":["Not applied"],\
"в России":["in Russia"],\
"Где: {where}":["Where: ",["where"]],\
"Дата: {dateLabel}":["Date: ",["dateLabel"]],\
"За неделю":["Past week"],\
"за рубежом":["abroad"],\
"От {thousands} тыс. {sign}":["From ",["sign"],["thousands"],"K"],\
"с переездом":["with relocation"],\
"Убрать: {drop}":["Remove: ",["drop"]],\
"удалённо из любой страны":["remote from any country"],\
"удалённо из России":["remote from Russia"],\
"Формат: {formats}":["Work format: ",["formats"]],\
"{total, plural, one {Все # вакансия} few {Все # вакансии} many {Все # вакансий} other {Все # вакансии}}":[["total","plural",{"one":["All ","#"," job"],"other":["All ","#"," jobs"]}]],\
"Все роли":["All roles"],\
"Добавьте опыт, и увидите, какие вакансии вам подходят.":["Add your experience to see which jobs fit you."],\
"Загружаем скрытые":["Loading hidden jobs"],\
"Искать по фильтрам можно уже сейчас.":["You can already search with filters."],\
"Показано {shown} из {total}{own, plural, =0 {} =1 { и ваша вакансия} other { и ваши вакансии}}":["Showing ",["shown"]," of ",["total"],["own","plural",{"0":[],"one":[" plus your own job"],"other":[" plus your own jobs"]}]],\
"Почему скрыто: {canonicalTitle}":["Why it’s hidden: ",["canonicalTitle"]],\
"Скрытые вакансии не загрузились.":["Hidden jobs didn’t load."],\
"Скрытые вами":["Hidden by you"],\
"Скрытые вами · {total}":["Hidden by you · ",["total"]],\
"помогают с переездом":["relocation support"],\
"Где уже откликнулись":["Already applied"],\
"Деньги от, в месяц":["Monthly salary from"],\
"За месяц":["Past month"],\
"Найти город":["Find a city"],\
"Найти роль":["Find a role"],\
"Новые":["Newest"],\
"Открыть условия поиска":["Open job preferences"],\
"С большей зарплатой":["Highest salary"],\
"С большим совпадением":["Best match"],\
"С переездом":["With relocation"],\
"Скрытые мной":["Hidden by me"],\
"{verdict, select, below {ожидания ниже вилки} inside {ожидания внутри вилки} other {ожидания выше вилки}}":[["verdict","select",{"below":["you expect less than the range"],"inside":["your expectations are in the range"],"other":["you expect more than the range"]}]],\
"{verdict, select, below {ожидания ниже оценки} inside {ожидания внутри оценки} other {ожидания выше оценки}}":[["verdict","select",{"below":["you expect less than the estimate"],"inside":["your expectations match the estimate"],"other":["you expect more than the estimate"]}]],\
"{one} «{value}»":[["one"]," “",["value"],"”"],\
"30 дней":["30 days"],\
"7 дней":["7 days"],\
"90 дней":["90 days"],\
"дату":["date"],\
"деньги":["salary"],\
"Деньги от {thousands} тыс. {sign}":["Salary from ",["sign"],["thousands"],"K"],\
"дирхамы":["dirhams"],\
"Локации":["Locations"],\
"Локация":["Location"],\
"Любая":["Any time"],\
"от {thousands} тыс. {sign}":["from ",["sign"],["thousands"],"K"],\
"Роли: выбрано {count}":["Roles: ",["count"]," selected"],\
"формат":["work format"],\
"Формат «{formats}»":["Work format “",["formats"],"”"],\
"Скрыто {day}":["Hidden on ",["day"]],\
"Вакансия требует права на работу, которого нет в профиле":["The job requires work authorization that isn’t in your profile"],\
"Регион вакансии не входит в ваши условия поиска":["The job’s region is outside your job preferences"],\
"Роль вакансии не входит в ваши условия поиска":["The job’s role is outside your job preferences"],\
"Требования в тексте не нашлись":["No requirements found in the description"],\
"Уровень вакансии не входит в ваши условия поиска":["The job’s level is outside your job preferences"],\
"Формат работы не входит в ваши условия поиска":["The work format is outside your job preferences"],\
"Не удалось снять условие. Попробуйте ещё раз.":["Couldn’t remove the filter. Try again."],\
"С условием «{label}» вакансий нет":["No jobs match “",["label"],"”"],\
"Не удалось вернуть вакансий: {failed}":["Jobs that couldn’t be restored: ",["failed"]],\
"Не удалось добавить":["Couldn’t add the job"],\
"Не удалось изменить сохранённые. Попробуйте ещё раз.":["Couldn’t update your saved jobs. Try again."],\
"Убрано из сохранённых":["Removed from saved"],\
"{head} и {last}":[["head"]," and ",["last"]],\
"{matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требований}} есть в вашем опыте":["You have ",["matched"]," of ",["total","plural",{"one":["#"," requirement"],"other":["#"," requirements"]}]," in your experience"],\
"добавьте опыт":["add your experience"],\
"откройте вакансию":["open the job"],\
"посчитаем совпадение":["we’ll calculate your match"],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total}{partial, plural, =0 {} other { и ещё # частично}} дают {percent} %. Пожелания «будет плюсом» процент не снижают.":["The percentage shows how many of the job’s requirements you have in your experience: ",["matched"]," of ",["total"],["partial","plural",{"0":[],"one":[" plus ","#"," partly"],"other":[" plus ","#"," partly"]}]," gives ",["percent"],"%. Nice-to-haves don’t lower it."],\
"текст скрыт":["text hidden"],\
"Подборка ещё собирается. Обновите экран через минуту.":["Your matches are still being put together. Refresh the page in a minute."],\
"1 {sign} = {rate} ₽":[["sign"],"1 = ₽",["rate"]],\
"Зарплата ниже ожиданий":["Salary below expectations"],\
"Не подходят условия":["Conditions don’t suit me"],\
"Не та компания или отрасль":["Wrong company or industry"],\
"Не та роль":["Wrong role"],\
"Неактуально или дубль":["Outdated or duplicate"],\
"Открыть на сайте работодателя":["Open on the company’s site"],\
"Открыть пост в Telegram":["Open the Telegram post"],\
"По этой вакансии уже есть отклик":["You already have an application for this job"],\
"Запись не началась":["Recording didn’t start"],\
"Не удалось распознать запись":["Couldn’t recognize the recording"],\
"Зарплата от, {currency} в месяц":["Minimum pay, ",["currency"]," a month"],\
"Сервер не подтвердил решение. Попробуйте ещё раз.":["Couldn’t confirm that the change was saved. Try again."],\
"вилка не считается":["no range yet"],\
"до {max} тыс. ₽":["up to ₽",["max"],"K"],\
"от {min} тыс. ₽":["from ₽",["min"],"K"],\
"вилка по {count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}} с зарплатой":["range based on ",["count","plural",{"one":["#"," job"],"other":["#"," jobs"]}]," with a listed salary"],\
"Гипотеза консультанта: {reason}. Это вывод из профиля, пока не проверенный.":["Suggested by your AI coach: ",["reason"],". This is inferred from your profile and not confirmed yet."],\
"Гипотеза по рынку: {vacancies} с этим названием в функциях вашего опыта{basis}. Подходит ли она вам, пока не проверено.":["Suggested by the market: ",["vacancies"]," with this title in the functions you’ve worked in",["basis"],". Whether it suits you isn’t confirmed yet."],\
"Дозаполнить":["Fill in"],\
"Мало данных":["Not enough data"],\
"Профиль, Навыки":["Profile, Skills"],\
"Роль перейдёт в «Навыки проверены», а подтверждённые навыки войдут в сопоставление с вакансиями.":["The role will move to “Skills checked”, and the confirmed skills will be used to match you with jobs."],\
"сайты компаний":["company sites"],\
"Сверка с требованиями {vacancies}, {date}.":["Checked against the requirements of ",["vacancies"],", ",["date"],"."],\
"Сверка с требованиями {vacancies}.":["Checked against the requirements of ",["vacancies"],"."],\
"Требования не сверены: вакансий роли пока не найдено.":["Requirements not checked: no jobs found for this role yet."],\
"Требования не сверены: найдено только {vacancies}, нужно от {needed}.":["Requirements not checked: only ",["vacancies"]," found, at least ",["needed"]," needed."],\
"Ответ сервиса не разобран.":["Couldn’t read the service’s reply."],\
"{label} подключён. Профиль не изменился.":[["label"]," is connected. Your profile hasn’t changed."],\
"Вход выполнен, но выбранное резюме прочитать не удалось. Повторите подключение или загрузите резюме файлом.":["You’re signed in, but the selected resume couldn’t be read. Try connecting again or upload the resume as a file."],\
"Вход на площадку выполнен, но резюме там пока нет. Создайте резюме на площадке или загрузите файл здесь.":["You’re signed in, but there’s no resume on that site yet. Create one there or upload a file here."],\
"Вы вышли из OpenQareer. Войдите снова и повторите подключение площадки.":["You’ve been signed out of OpenQareer. Sign in again and reconnect the job site."],\
"Вы вышли из OpenQareer. Войдите снова, чтобы увидеть подключения.":["You’ve been signed out of OpenQareer. Sign in again to see your connections."],\
"Данные с {platform} прочитаны, но сохранить не удалось. Повторите подключение.":["The data from ",["platform"]," was read, but it couldn’t be saved. Try connecting again."],\
"Из {label} сохранено {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Saved from ",["label"],": ",["count","plural",{"one":["#"," fact"],"other":["#"," facts"]}],"."],\
"Не удалось проверить подключения. Повторите после восстановления соединения.":["Couldn’t check your connections. Try again once your connection is back."],\
"Подключённые площадки":["Connected job sites"],\
"Проверяем подключения…":["Checking connections…"],\
"Профиль заменён данными с {platform}: {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Profile replaced with data from ",["platform"],": ",["count","plural",{"one":["#"," fact"],"other":["#"," facts"]}],"."],\
"Резюме прочитано, но сохранить не удалось. Повторите подключение — статус площадки не изменился.":["The resume was read, but it couldn’t be saved. Try connecting again; the job site’s status hasn’t changed."],\
"Войдите в открывшемся окне. Пароль вводится на странице площадки, мы его не видим.":["Sign in in the window that opened. You enter your password on the job site’s own page, so we never see it."],\
"Ждём вход":["Waiting for you to sign in"],\
"Окно входа":["Sign-in window"],\
"Вход в hh.ru выполнен, но список резюме прочитать не удалось. Откройте окно входа ещё раз или загрузите PDF-резюме.":["You’re signed in to hh.ru, but your list of resumes couldn’t be read. Open the sign-in window again or upload a PDF resume."],\
"Вход выполнен — читаем список ваших резюме…":["You’re signed in. Reading your list of resumes…"],\
"Вход проходит на странице самой hh.ru, в вашей собственной сессии. После входа OpenQareer сам загрузит резюме и закроет окно. Если резюме несколько, вы выберете нужное.":["You sign in on hh.ru’s own page, in your own session. Once you’re in, OpenQareer loads your resume and closes the window. If you have several resumes, you’ll pick the one you need."],\
"Выберите резюме для импорта":["Choose a resume to import"],\
"Загружаем страницу hh.ru…":["Loading the hh.ru page…"],\
"Импортировать выбранное резюме":["Import selected resume"],\
"Импортируем…":["Importing…"],\
"Импортируйте резюме в профиль":["Import your resume into your profile"],\
"Окно закрыто, вход не завершён. Подключение не изменилось.":["The window was closed before sign-in finished. Your connection hasn’t changed."],\
"Открываем окно входа hh.ru…":["Opening the hh.ru sign-in window…"],\
"Подключаем…":["Connecting…"],\
"Подключение hh.ru":["Connect hh.ru"],\
"Резюме hh.ru для откликов":["hh.ru resume for applications"],\
"Сессия hh.ru истекла. Войдите снова в открытом окне.":["Your hh.ru session has expired. Sign in again in the open window."],\
"Войдите в LinkedIn в отдельном окне. Веб-версия не может прочитать страницу и не обновит профиль.":["Sign in to LinkedIn in a separate window. The web version can’t read that page, so your profile won’t be updated."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите подключение или загрузите PDF-экспорт.":["You’re signed in to LinkedIn, but your profile data couldn’t be retrieved. Try connecting again or upload a PDF export."],\
"Вход выполнен — читаем ваш профиль…":["You’re signed in. Reading your profile…"],\
"Вход проходит на странице самого LinkedIn, в вашей собственной сессии. После входа OpenQareer сам загрузит профиль и закроет окно.":["You sign in on LinkedIn’s own page, in your own session. Once you’re in, OpenQareer loads your profile and closes the window."],\
"Загружаем страницу LinkedIn…":["Loading the LinkedIn page…"],\
"Открыть окно входа в LinkedIn":["Open the LinkedIn sign-in window"],\
"Подключение LinkedIn":["Connect LinkedIn"],\
"Подключить снова":["Reconnect"],\
"Сессия LinkedIn истекла. Войдите снова в открытом окне.":["Your LinkedIn session has expired. Sign in again in the open window."],\
"LinkedIn: импорт идёт в фоне…":["LinkedIn: importing in the background…"],\
"LinkedIn: сохраняем профиль…":["LinkedIn: saving your profile…"],\
"LinkedIn: читаем профиль в фоне…":["LinkedIn: reading your profile in the background…"],\
"LinkedIn: читаем разделы в фоне, {read} из {total}":["LinkedIn: reading sections in the background, ",["read"]," of ",["total"]],\
"{connected} подключён без импорта":[["connected"]," is connected without an import"],\
"Заменить профиль данными с {connected}":["Replace profile with data from ",["connected"]],\
"Заменяем…":["Replacing…"],\
"Профиль собран из {source} и не изменился. {connected} работает для откликов и контактов. Если хотите строить профиль по {connected}, замените его: факты и резюме из {source} уйдут из профиля, исправленные вами факты останутся.":["Your profile is built from ",["source"]," and hasn’t changed. ",["connected"]," works for applications and contacts. If you want to build your profile from ",["connected"],", replace it: facts and resumes from ",["source"]," will leave your profile, and facts you corrected will stay."],\
"{label} отключён, но вход в {label} на этом устройстве забыть не удалось. Перезапустите приложение и отключите {label} ещё раз.":[["label"]," is disconnected, but the ",["label"]," sign-in on this device couldn’t be forgotten. Restart the app and disconnect ",["label"]," again."],\
"{label} отключён. OpenQareer сессию {label} не хранит.":[["label"]," is disconnected. OpenQareer doesn’t keep your ",["label"]," session."],\
"{label} отключён. Входы в LinkedIn и hh.ru на этом устройстве забыты.":[["label"]," is disconnected. Your LinkedIn and hh.ru sign-ins on this device have been forgotten."],\
"Импортированные данные остаются в вашем профиле; удалить их можно отдельно в разделе данных.":["Imported data stays in your profile; you can delete it separately in the data section."],\
"Не удалось отключить {label}. Сохранённый снимок подключения не изменён; повторите позже.":["Couldn’t disconnect ",["label"],". The saved connection snapshot hasn’t changed; try again later."],\
"{name} недоступен с текущего сетевого маршрута — окно входа останется пустым. Загрузите PDF-резюме или смените сеть.":[["name"]," isn’t reachable from your current network route, so the sign-in window will stay blank. Upload a PDF resume or switch networks."],\
"Адрес входа {name} не прошёл проверку безопасности. Обновите приложение до свежей версии.":["The ",["name"]," sign-in address failed the security check. Update the app to the latest version."],\
"Браузер заблокировал окно входа {name}. Разрешите всплывающие окна для этого сайта или используйте приложение OpenQareer для компьютера.":["Your browser blocked the ",["name"]," sign-in window. Allow pop-ups for this site or use the OpenQareer desktop app."],\
"Защищённый EU-маршрут {name} активен":["The protected EU route to ",["name"]," is active"],\
"Окно входа {name} ещё не привязано к вашему кабинету. Подождите пару секунд и повторите попытку.":["The ",["name"]," sign-in window isn’t linked to your account yet. Wait a couple of seconds and try again."],\
"Окно входа {name} закрыто. Откройте его снова и завершите вход.":["The ",["name"]," sign-in window is closed. Open it again and finish signing in."],\
"Окно входа {name} можно открыть только в приложении или браузере.":["The ",["name"]," sign-in window can only be opened in the app or a browser."],\
"Окно входа {name} создалось, но приложение не получило к нему доступ. Перезапустите OpenQareer и повторите попытку или загрузите PDF-резюме.":["The ",["name"]," sign-in window was created, but the app couldn’t get access to it. Restart OpenQareer and try again, or upload a PDF resume."],\
"Открыть окно входа {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["Couldn’t open the ",["name"]," sign-in window. Try again or upload a PDF resume."],\
"Приложение не смогло открыть окно входа {name}. Перезапустите его и повторите попытку.":["The app couldn’t open the ",["name"]," sign-in window. Restart it and try again."],\
"Проверить маршрут до {name} не удалось. Окно входа всё равно откроется — если оно останется пустым, загрузите PDF-резюме.":["Couldn’t check the route to ",["name"],". The sign-in window will still open; if it stays blank, upload a PDF resume."],\
"Проверить маршрут до {name} не удалось. Окно входа откроется через защищённый EU-маршрут.":["Couldn’t check the route to ",["name"],". The sign-in window will open through the protected EU route."],\
"Проверить сессию {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["Couldn’t check your ",["name"]," session. Try again or upload a PDF resume."],\
"Проверяем доступность {name}…":["Checking whether ",["name"]," is reachable…"],\
"Прямой маршрут до {name} закрыт. Окно входа откроется через защищённый EU-маршрут.":["The direct route to ",["name"]," is blocked. The sign-in window will open through the protected EU route."],\
"Прямой маршрут до {name} сейчас работает":["The direct route to ",["name"]," is working now"],\
"Страница {name} не загрузилась в окне сессии. Проверьте соединение и повторите попытку или загрузите PDF-резюме.":["The ",["name"]," page didn’t load in the session window. Check your connection and try again, or upload a PDF resume."],\
"hh.ru запросил одноразовый код — введите его в окне входа.":["hh.ru asked for a one-time code. Enter it in the sign-in window."],\
"hh.ru показывает проверку — пройдите её в окне входа.":["hh.ru is showing a verification check. Complete it in the sign-in window."],\
"Вход выполнен, но OpenQareer не узнаёт страницу hh.ru. Откройте на hh.ru раздел «Мои резюме» или загрузите PDF-резюме.":["You’re signed in, but OpenQareer doesn’t recognize the hh.ru page. Open “My resumes” on hh.ru or upload a PDF resume."],\
"Ждём, пока вы войдёте в hh.ru в открывшемся окне.":["Waiting for you to sign in to hh.ru in the window that opened."],\
"Импортировать выбранное резюме не удалось. Повторите попытку или загрузите PDF-резюме.":["Couldn’t import the selected resume. Try again or upload a PDF resume."],\
"Окно площадки закрылось, и открыть его заново не удалось. Закройте это окно и нажмите «Подключить hh.ru» ещё раз.":["The job site window closed and couldn’t be reopened. Close this window and select “Connect hh.ru” again."],\
"Проверяем, завершён ли вход…":["Checking whether sign-in is complete…"],\
"Резюме прочитано, но импорт отклонён: {reason}":["The resume was read, but the import was rejected: ",["reason"]],\
"Резюме прочитано, но сервер не подтвердил сохранение в профиль. Повторите импорт или загрузите PDF-резюме.":["The resume was read, but the server didn’t confirm it was saved to your profile. Try importing again or upload a PDF resume."],\
"Страница выбранного резюме не прочиталась. Выберите другое резюме, повторите попытку или загрузите PDF-резюме.":["The selected resume page couldn’t be read. Choose another resume, try again, or upload a PDF resume."],\
"hh.ru не открывается через VPN. Выключите VPN для hh.ru и повторите.":["hh.ru won’t open over a VPN. Turn off the VPN for hh.ru and try again."],\
"Открыть окно входа в hh.ru":["Open the hh.ru sign-in window"],\
"LinkedIn не ответил. Профиль не изменился.":["LinkedIn didn’t respond. Your profile hasn’t changed."],\
"LinkedIn сейчас занят другим чтением. Повторите импорт через несколько минут.":["LinkedIn is busy with another read right now. Try the import again in a few minutes."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите импорт или загрузите PDF-экспорт.":["You’re signed in to LinkedIn, but your profile data couldn’t be retrieved. Try the import again or upload a PDF export."],\
"Вход в LinkedIn не завершён. Профиль не изменился — повторите импорт.":["LinkedIn sign-in wasn’t completed. Your profile hasn’t changed; try the import again."],\
"Импорт LinkedIn идёт в фоне. Окно LinkedIn откроется, только если понадобится войти.":["The LinkedIn import is running in the background. The LinkedIn window will open only if you need to sign in."],\
"Не удалось открыть LinkedIn в фоне. Перезапустите приложение и повторите импорт.":["Couldn’t open LinkedIn in the background. Restart the app and try the import again."],\
"Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.":["The LinkedIn window was closed and the import didn’t finish. Your profile hasn’t changed."],\
"Профиль LinkedIn прочитан, но сохранить его не удалось. Повторите импорт.":["Your LinkedIn profile was read, but it couldn’t be saved. Try the import again."],\
"Профиль из LinkedIn обновлён.":["Your profile has been updated from LinkedIn."],\
"контакты":["contact info"],\
"курсы":["courses"],\
"места работы":["work history"],\
"обо мне":["about"],\
"проекты":["projects"],\
"рекомендации":["recommendations"],\
"сертификаты":["certifications"],\
"языки":["languages"],\
"Защищённый EU-маршрут LinkedIn не поднялся на этом компьютере. Проверьте сеть и повторите попытку или загрузите PDF-экспорт профиля.":["The protected EU route to LinkedIn didn’t start on this computer. Check your network and try again, or upload a PDF export of your profile."],\
"Ответ сервера о защищённом маршруте LinkedIn не распознан. Обновите приложение до свежей версии или загрузите PDF-экспорт профиля.":["The server’s response about the protected LinkedIn route wasn’t recognized. Update the app to the latest version or upload a PDF export of your profile."],\
"Подключиться к LinkedIn не удалось до открытия окна входа. Повторите попытку или загрузите PDF-экспорт профиля.":["Couldn’t connect to LinkedIn before the sign-in window opened. Try again or upload a PDF export of your profile."],\
"Сервер OpenQareer сейчас не выдаёт доступ к защищённому маршруту LinkedIn. Повторите через минуту или загрузите PDF-экспорт профиля.":["The OpenQareer server isn’t granting access to the protected LinkedIn route right now. Try again in a minute or upload a PDF export of your profile."],\
"LinkedIn запросил одноразовый код — введите его в окне входа.":["LinkedIn asked for a one-time code. Enter it in the sign-in window."],\
"LinkedIn показывает проверку — пройдите её в окне входа.":["LinkedIn is showing a verification check. Complete it in the sign-in window."],\
"Вход выполнен, но OpenQareer не узнаёт страницу LinkedIn. Откройте свой профиль в окне LinkedIn или загрузите PDF-экспорт профиля.":["You’re signed in, but OpenQareer doesn’t recognize the LinkedIn page. Open your profile in the LinkedIn window or upload a PDF export of your profile."],\
"Ждём, пока вы войдёте в LinkedIn в открывшемся окне.":["Waiting for you to sign in to LinkedIn in the window that opened."],\
"В отклике появился новый ответ работодателя.":["An employer replied to one of your applications."],\
"В подборке появились вакансии по выбранной роли.":["New jobs for your chosen role are in your matches."],\
"Ещё {count, plural, one {# новое событие} few {# новых события} many {# новых событий} other {# новых событий}}.":[["count","plural",{"one":["#"," more new update"],"other":["#"," more new updates"]}],"."],\
"Новые подходящие вакансии":["New matching jobs"],\
"не удалось изменить настройку":["couldn’t change the setting"],\
"не удалось подключить пункт меню":["couldn’t connect the menu item"],\
"не удалось показать тестовое уведомление: {reason}":["couldn’t show a test notification: ",["reason"]],\
"не удалось показать уведомление: {reason}":["couldn’t show the notification: ",["reason"]],\
"не удалось проверить разрешение":["couldn’t check the permission"],\
"сбой службы уведомлений":["notification service error"],\
"Уведомления OpenQareer включены":["OpenQareer notifications are on"],\
"Введите код из приложения-аутентификатора.":["Enter the code from your authenticator app."],\
"Не удалось получить ответ полностью. Повторите попытку.":["Couldn’t get the full reply. Please try again."],\
"Не удалось связаться с сервисом. Проверьте соединение и повторите.":["Couldn\'t reach OpenQareer. Check your connection and try again."],\
"Ответ ещё готовится. Откройте разговор чуть позже — генерация не повторится.":["The reply is still being prepared. Open the chat a bit later — it won’t be generated again."],\
"Сервис вернул ответ неожиданной формы.":["The service returned an unexpected response."],\
"Сервис не завершил действие. Попробуйте ещё раз.":["That didn\'t go through. Try again."],\
"Эта функция пока недоступна. Попробуйте позже.":["This feature isn\'t available yet. Try again later."],\
"Удалённо из РФ":["Remote from Russia"],\
"interview.company":["the company"],\
"interview.thisCompany":["this company"],\
"Как в {company} устроен процесс принятия решений между продуктом и технической экспертизой?":["How do product and engineering make decisions together at ",["company"],"?"],\
"Как в {company} устроено взаимодействие этой роли со смежными командами?":["How does this role work with neighboring teams at ",["company"],"?"],\
"Как в инженерной культуре {company} выстроено профессиональное развитие специалистов и обмен опытом?":["How do engineers at ",["company"]," grow and share what they know?"],\
"Как вы оцениваете качество своей работы?":["How do you judge the quality of your own work?"],\
"Как вы принимаете решения, когда данных недостаточно?":["How do you make decisions when you don’t have enough data?"],\
"Как выстраиваете взаимодействие с коллегами и заказчиками?":["How do you work with colleagues and clients?"],\
"Как менялись приоритеты команды за последний период?":["How have the team’s priorities changed recently?"],\
"Как принимается решение о компромиссе между сроком поставки и качеством решения?":["How do you decide between a delivery date and the quality of a solution?"],\
"Какие данные доступны специалисту для оценки результата на позиции «{title}»?":["What data can the person in the “",["title"],"” position use to judge results?"],\
"Какие данные и показатели используются для оценки результата?":["What data and metrics do you use to judge results?"],\
"Какие инциденты или ограничения сейчас сильнее всего влияют на работу команды {company}?":["Which incidents or constraints affect the team at ",["company"]," most right now?"],\
"Какие ключевые цели и критерии успеха стоят перед инженером на позиции «{title}» на первые 3-6 месяцев?":["What are the main goals and success criteria for an engineer in the “",["title"],"” position in the first 3–6 months?"],\
"Какие ключевые цели и критерии успеха стоят перед специалистом на позиции «{title}» на первые 3–6 месяцев?":["What are the main goals and success criteria for the “",["title"],"” position in the first 3–6 months?"],\
"Какие коллеги и данные помогают принимать решения по этой роли?":["Which colleagues and data help with decisions in this role?"],\
"Какие ограничения или риски вы учитываете в этой роли?":["What constraints or risks do you take into account in this role?"],\
"Какие ожидания от взаимодействия с продуктом, дизайном и бизнесом?":["What do you expect from this role’s work with product, design and the business?"],\
"Какие ошибки на старте считаются наиболее рискованными?":["Which early mistakes carry the most risk?"],\
"Какие решения специалист принимает самостоятельно, а где требуется согласование?":["Which decisions does this person make alone, and which need approval?"],\
"Какие ситуации в этой роли требуют наибольшей самостоятельности?":["Which situations in this role call for the most independence?"],\
"Какие следующие шаги процесса и сроки обратной связи?":["What are the next steps, and when can I expect feedback?"],\
"Каковы текущие стандарты инженерного качества: покрытие тестами, автоматизация CI/CD и наблюдаемость в production?":["What are your current engineering standards for test coverage, CI/CD automation and production observability?"],\
"Какой навык вы развивали в последнее время и зачем?":["Which skill have you been developing lately, and why?"],\
"Какой результат этой роли вы считаете самым важным в первые месяцы?":["Which result do you see as most important for this role in the first months?"],\
"Опишите профессиональную задачу, в которой вы приняли важное решение и можете показать результат.":["Describe a work task where you made an important decision and can show the result."],\
"Опишите сложную архитектурную задачу или проблему производительности, которую вы успешно решили.":["Describe a hard architecture or performance problem you solved."],\
"Почему вам интересна позиция «{title}» в {company}?":["Why are you interested in the “",["title"],"” position at ",["company"],"?"],\
"Расскажите о ситуации, когда вам пришлось согласовывать сложное решение или координировать команду.":["Tell me about a time you had to get agreement on a difficult decision or coordinate a team."],\
"Расскажите о ситуации, когда пришлось менять план после обратной связи.":["Tell me about a time you had to change a plan after feedback."],\
"С какими главными техническими вызовами или ограничениями сталкивается сейчас архитектура сервисов?":["What are the main technical problems or constraints in your service architecture right now?"],\
"Что будет главным признаком успешного прохождения испытательного срока?":["What will show that the probation period went well?"],\
"Аудит открытого профессионального следа":["Review of your public professional presence"],\
"Верность сведений подтверждается, только если ответы взяты из моего профиля или даны мной, а письмо составлено по моему профилю.":["The accuracy of the information is confirmed only if the answers are taken from my profile or given by me, and the letter is written from my profile."],\
"Вы можете в любой момент отозвать согласие, что немедленно прекратит любые действия платформы от вашего имени.":["You can withdraw this consent at any time. The platform will then immediately stop acting on your behalf."],\
"Вы можете в любой момент отозвать это согласие в настройках профиля, что немедленно остановит любую фоновую активность.":["You can withdraw this consent at any time in your profile settings. All background activity will then stop immediately."],\
"Действия от имени кандидата":["Actions on the candidate’s behalf"],\
"Ищем открытые упоминания о вас: профили, публикации и выступления по имени, компаниям и городу. Что искать, вы выбираете до запуска. Так вы увидите то, что найдёт рекрутер, раньше него.":["We look for public mentions of you: profiles, publications and talks, by name, companies and city. You choose what to search for before it starts. That way you see what a recruiter would find before they do."],\
"Мы только читаем открытые страницы: не входим в ваши аккаунты, ничего не публикуем и не просим пароли, телефон или паспортные данные. По фото из профиля в интернете не ищем.":["We only read public pages. We don’t sign in to your accounts, don’t post anything and don’t ask for passwords, your phone number or ID details. We don’t search the internet using your profile photo."],\
"На вопросы о проверке биографии, праве на работу, возрасте и других личных обязательствах сервис отвечает по моим сохранённым ответам.":["Questions about background checks, the right to work, age and other personal commitments are answered from my saved answers."],\
"Находки видите только вы, работодателям они не передаются без отдельного согласия. Согласие можно отозвать: проверка остановится, сохранённые находки удалятся.":["Only you can see the findings. We don’t share them with employers without your separate consent. You can withdraw this consent: the check will stop and saved findings will be deleted."],\
"Ни один отклик не направляется работодателю автоматически без вашего предварительного выбора вакансии и одобрения текста.":["No application is sent to an employer automatically unless you have first chosen the job and approved the text."],\
"О деньгах, городе, переезде, гражданстве и праве на работу приложение всегда сначала спрашивает меня. Так же оно поступает со всем, чего в профиле нет, и ничего не придумывает.":["The app always asks me first about money, city, relocation, citizenship and the right to work. It does the same with anything that isn’t in my profile, and makes nothing up."],\
"Отвечать работодателям":["Reply to employers"],\
"Платформа действует строго в рамках предоставленных полномочий и фиксирует каждое совершённое действие в журнале событий.":["The platform acts strictly within the authority you have granted and records every action it takes in the event log."],\
"Платформа не публикует записи, не отправляет сообщения и не направляет заявки в контакты от вашего имени без вашего прямого подтверждения.":["The platform does not publish posts, send messages or send connection requests on your behalf without your explicit confirmation."],\
"Платформа периодически проверяет актуальность данных вашего профиля в подключённой профессиональной сети по согласованному рабочему графику.":["The platform periodically checks that your profile data in the connected professional network is up to date, on an agreed working schedule."],\
"Платформа помогает направлять согласованные отклики на выбранные вами вакансии и обновлять дату актуальности резюме на карьерных площадках.":["The platform helps you send approved applications to the jobs you choose and refresh the date of your resume on job sites."],\
"Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.":["I authorize OpenQareer to send applications on my behalf on hh, LinkedIn and employers’ sites: at my command and, when auto-apply is on, under the rules I set, without my pressing a button for each job."],\
"Поручаю OpenQareer по моей команде направлять отклик выбранному работодателю и от моего имени подтверждать согласие на обработку моих данных для рассмотрения этого отклика на hh, LinkedIn и сайте работодателя; текст сохраняется и доступен мне.":["I authorize OpenQareer, at my command, to send an application to the employer I choose and to confirm on my behalf consent to the processing of my data for the review of that application on hh, LinkedIn and the employer’s site; the text is saved and available to me."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и согласие с политикой конфиденциальности работодателя и ставить такие обязательные галочки в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["I authorize OpenQareer to confirm on my behalf consent to the processing of my data for the review of an application and agreement to the employer’s privacy policy, and to tick those required boxes in the employer’s form. Consent to mailings, advertising and the transfer of data to third parties is not given for me. The text of the consent is saved and available to me."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и ставить такую обязательную галочку в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["I authorize OpenQareer to confirm on my behalf consent to the processing of my data for the review of an application and to tick that required box in the employer’s form. Consent to mailings, advertising and the transfer of data to third parties is not given for me. The text of the consent is saved and available to me."],\
"Поручаю от моего имени ставить в форме отклика обязательные галочки: согласие на обработку моих данных, согласие с политикой конфиденциальности, правилами и условиями сайта, подтверждение, что сведения в отклике верны, и ставить моё имя как подпись под ними.":["I authorize OpenQareer to tick the required boxes in an application form on my behalf: consent to the processing of my data, agreement to the privacy policy, rules and terms of the site, confirmation that the information in the application is accurate, and to put my name as the signature beneath them."],\
"Поручаю приложению самому отвечать на вопросы работодателя в чате по моему отклику, если точный ответ есть в моём профиле: контакты, годы опыта, уровень языка.":["I authorise the app to answer the employer’s questions in the chat for my application on its own when the exact answer is in my profile: contacts, years of experience, language level."],\
"Проверяем, попадала ли ваша почта в известные утечки данных, чтобы вы успели сменить пароли. Полный адрес и пароль при этом никуда не передаются.":["We check whether your email has appeared in known data breaches, so you can change your passwords in time. Your full address and password are never sent anywhere."],\
"Смотрим старые сохранённые версии выбранных вами страниц: в них остаётся то, что вы уже удалили или исправили.":["We look at old saved versions of the pages you choose: they still hold what you have since deleted or corrected."],\
"Согласия на рассылки, рекламу и передачу данных для чужой рекламы за меня не даются. Текст каждой отмеченной галочки сохраняется и доступен мне. Поручение можно отозвать в любой момент.":["Consent to mailings, advertising and the transfer of data for third-party advertising is not given for me. The text of every ticked box is saved and available to me. I can withdraw this authorization at any time."],\
"Соглашаться на встречи, предложения и условия за меня оно не может. Все отправленные ответы я вижу в отклике.":["It cannot agree to meetings, offers or terms for me. I see every sent reply in the application."],\
"Учётные данные и сессионные параметры хранятся в зашифрованном виде и никогда не передаются третьим лицам.":["Credentials and session data are stored encrypted and are never shared with third parties."],\
"Фоновая активность в подключённом профиле":["Background activity in your connected profile"],\
"Вход устарел. Войдите снова, один раз для всего приложения.":["Your sign-in has expired. Sign in again, once for the whole app."],\
"Не удалось войти: сервер не ответил. Данные не потеряны.":["We couldn’t sign you in: the server didn’t respond. Your data is safe."],\
"Произошла непредвиденная ошибка при отображении раздела. Ваши сохранённые данные в безопасности.":["Something unexpected broke while showing this section. Your saved data is safe."],\
"Технические подробности":["Technical details"],\
"Автор":["Author"],\
"Контакты и документы":["Contacts and documents"],\
"Начать бесплатно":["Start free"],\
"О проекте OpenQareer":["About OpenQareer"],\
"Пользовательское соглашение":["Terms of use"],\
"Почта поддержки":["Support email"],\
"Связаться":["Get in touch"],\
"Согласие на обработку персональных данных":["Consent to personal data processing"],\
"Аккаунт {name}":["Account ",["name"]],\
"Войти в приложение OpenQareer на этом Mac":["Sign in to the OpenQareer app on this Mac"],\
"Вход в приложение":["App sign-in"],\
"Можно вернуться в приложение.":["You can go back to the app."],\
"Не удалось войти. Начните вход в приложении заново.":["We couldn’t sign you in. Start signing in from the app again."],\
"Открыть приложение":["Open the app"],\
"Показать пароль":["Show password"],\
"Скрыть пароль":["Hide password"],\
", в том числе на передачу данных за границу.":[", including transfer of my data abroad."],\
". Мне исполнилось {age} лет.":[". I am ",["age"]," or older."],\
"← Войти с другим аккаунтом":["← Sign in with a different account"],\
"Email или логин":["Email or username"],\
"Без принятия оферты регистрация невозможна.":["You need to accept the terms of service to sign up."],\
"Без согласия на обработку персональных данных регистрация невозможна.":["You need to consent to personal data processing to sign up."],\
"Вернуться на главную":["Back to home"],\
"Войти в кабинет":["Sign in"],\
"Вход в кабинет":["Sign in"],\
"Входим...":["Signing in..."],\
"Даю":["I give my"],\
"Длина пароля — от 8 символов":["Use at least 8 characters"],\
"Ещё нет аккаунта?":["No account yet?"],\
"Забыли пароль?":["Forgot your password?"],\
"Загружаем форму…":["Loading the form…"],\
"Загрузите резюме: соберём профиль, проверим на ATS и покажем вакансии с процентом совпадения. Старт бесплатно.":["Upload your resume and we build your profile, check it for ATS and show jobs with a match score. Free to start."],\
"Зарегистрироваться":["Sign up"],\
"и":["and the"],\
"Как к вам обращаться":["What should we call you?"],\
"Минимум 8 символов":["At least 8 characters"],\
"Например, Мария":["For example, Maria"],\
"Не удалось войти. Проверьте данные и повторите попытку.":["Couldn\'t sign in. Check your details and try again."],\
"Не удалось создать аккаунт. Попробуйте ещё раз.":["Couldn\'t create the account. Try again."],\
"оферту":["terms of service"],\
"Пароль (от 8 символов)":["Password (8 characters or more)"],\
"политику обработки персональных данных":["personal data policy"],\
"Принимаю":["I accept the"],\
"согласие на обработку персональных данных":["consent to personal data processing"],\
"Создаём...":["Creating..."],\
"Создать аккаунт":["Create account"],\
"Уже есть аккаунт?":["Already have an account?"],\
"Укажите email или логин":["Enter your email or username"],\
"Укажите корректный email":["Enter a valid email"],\
"OpenQareer, главная":["OpenQareer home"],\
"Отказ от ответственности":["Disclaimer"],\
"Оферта":["Terms of service"],\
"Право":["Legal"],\
"Разделы сайта":["Sections"],\
"Частые вопросы":["FAQ"],\
"Войти через браузер":["Sign in with your browser"],\
"Версия":["Version"],\
"ваш адрес":["your address"],\
"Введите код из письма":["Enter the code from the email"],\
"Вернуться к коду":["Back to the code"],\
"Изменить адрес":["Change email"],\
"Код из письма":["Code from the email"],\
"Код отправлен на {email}.":["We sent a code to ",["email"],"."],\
"Мы отправили код на {email}. Он действует 15 минут.":["We sent a code to ",["email"],". It is valid for 15 minutes."],\
"Не удалось изменить адрес. Проверьте данные.":["Couldn\'t change the email. Check the details."],\
"Не удалось отправить код. Нажмите «Отправить ещё раз».":["Couldn\'t send the code. Select \\"Send again\\"."],\
"Не удалось отправить код. Попробуйте отправить его ещё раз.":["Couldn\'t send the code. Try sending it again."],\
"Не удалось отправить код. Попробуйте позже.":["Couldn\'t send the code. Try again later."],\
"Не удалось проверить код. Попробуйте ещё раз.":["Couldn\'t check the code. Try again."],\
"Новый email":["New email"],\
"Новый код отправлен на {email}.":["We sent a new code to ",["email"],"."],\
"Повторная отправка доступна через {seconds} с.":["You can send it again in ",["seconds"]," s."],\
"Подтвердить адрес":["Confirm email"],\
"После входа мы проверим адрес электронной почты.":["After you sign in, we check your email address."],\
"Проверка сессии":["Checking your session"],\
"Проверяем аккаунт…":["Checking your account…"],\
"Проверяем…":["Checking…"],\
"Сначала войдите в аккаунт":["Sign in first"],\
"Сохранить адрес":["Save email"],\
"Укажите новый адрес и текущий пароль.":["Enter the new email and your current password."],\
"указанный адрес":["the address you gave"],\
"{count, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответов}}: какую работу выбрать, как найти работу, составить резюме под вакансию и сопроводительное письмо, что писать в отклике на вакансию.":[["count","plural",{"one":["#"," answer"],"other":["#"," answers"]}],": what job to choose, how to find work, how to write a tailored resume and cover letter, and what to say when you apply."],\
"Загрузите резюме — OpenQareer покажет, что мешает именно вам: резюме, отклик или ожидания по зарплате.":["Upload your resume, and OpenQareer will show what’s holding you back: your resume, your applications or your salary expectations."],\
"Загрузите резюме: покажем должности, на которые вы проходите, и вакансии под них.":["Upload your resume: we’ll show the roles you qualify for and jobs that match them."],\
"Какую работу выбрать и как её найти":["Which job to choose and how to find it"],\
"Какую работу выбрать: ответы на вопросы":["What job to choose: answers to your questions"],\
"Кем можно работать с вашим опытом, как найти работу, почему нет ответа на отклики, что говорить на собеседовании и как не продешевить с оффером.":["What work you can do with your experience, how to find a job, why your applications get no reply, what to say in interviews and how not to undersell yourself on an offer."],\
"Найти вопрос":["Find a question"],\
"Например: что писать в отклике":["For example: what to say when applying"],\
"Не нашли свой вопрос?":["Didn’t find your question?"],\
"Ответы на {count, plural, one {# главный вопрос} few {# главных вопроса} many {# главных вопросов} other {# главных вопросов}} о поиске работы":["Answers to ",["count","plural",{"one":["#"," top question"],"other":["#"," top questions"]}]," about job search"],\
"Темы":["Topics"],\
"Узнайте, что мешает именно вам":["Find out what’s holding you back"],\
"Вакансии по городам":["Jobs by city"],\
"Востребованные роли":["Roles in demand"],\
"Открытые вакансии":["Open jobs"],\
" — тренажёр с ИИ в Standard.":[" — AI interview practice in Standard."],\
"«Расскажите о случае, когда…» — ответ по методу STAR":["“Tell me about a time when…” — answer with the STAR method"],\
"[i] из [n]":["[i] of [n]"],\
"{base} с ответами":[["base"]," and answers"],\
"{count, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["count","plural",{"one":["#"," job posting"],"other":["#"," job postings"]}]],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":[["count","plural",{"one":["#"," question"],"other":["#"," questions"]}]],\
"{open} вопросов с разбором ответа открыты сразу, ещё {locked} после бесплатной регистрации.":[["open"]," questions with answer breakdowns are open right away, ",["locked"]," more after free sign-up."],\
"{open} вопросов с разбором ответа открыты сразу.":[["open"]," questions with answer breakdowns are open right away."],\
"{open} вопросов с разбором ответа.":[["open"]," questions with answer breakdowns."],\
"{open} вопросов с разбором открыты сразу, ещё {locked} — после бесплатной регистрации.":[["open"]," questions with breakdowns are open right away, ",["locked"]," more after free sign-up."],\
"{open} вопросов с разбором открыты сразу.":[["open"]," questions with breakdowns are open right away."],\
"Верно [score] из [n]":["[score] of [n] correct"],\
"Верно.":["Correct."],\
"Вопросы и ответы о собеседовании":["Questions and answers about interviews"],\
"Вопросы на собеседовании {genitive}":[["genitive"],": interview questions"],\
"Вопросы на собеседовании {genitive} и ответы на них":[["genitive"],": interview questions and answers"],\
"Вопросы на собеседовании и ответы по профессиям":["Interview questions and answers by profession"],\
"Вопросы на собеседовании и ответы по профессиям · OpenQareer":["Interview questions and answers by profession · OpenQareer"],\
"Вопросы по другим профессиям":["Questions for other professions"],\
"Вопросы после регистрации":["Questions available after sign-up"],\
"Вопросы составила редакция OpenQareer по темам из требований вакансий: что работодатели просят, то и проверяют на собеседовании.":["The OpenQareer editorial team wrote these questions around the topics in job requirements: what employers ask for is what they check in the interview."],\
"Вопросы составила редакция OpenQareer по темам, которые чаще всего встречаются в требованиях вакансий каталога за {days} дней: что работодатели просят, то и проверяют на собеседовании. У каждого вопроса указано, в скольких вакансиях встречается тема, у страницы — выборка и дата замера.":["The OpenQareer editorial team wrote these questions around the topics that appear most often in the requirements of catalog job postings over ",["days"]," days: what employers ask for is what they check in the interview. Each question shows how many job postings mention the topic, and each page shows the sample and the measurement date."],\
"Все открытые":["All open"],\
"Все профессии":["All professions"],\
"Выберите профессию, прочитайте разборы вопросов и пройдите тест самопроверки из 5 вопросов. Для подготовки под конкретную вакансию есть тренажёр, он доступен в Standard и выше.":["Pick a profession, read the question breakdowns and take the 5-question self-check. To prepare for a specific job there is a practice tool, available in Standard and higher."],\
"Выберите свою профессию":["Choose your profession"],\
"Для каких профессий есть вопросы?":["Which professions have questions?"],\
"Для профессий, по которым в каталоге достаточно вакансий с полным текстом требований — от {min} описаний. Список растёт по мере вычитки новых профессий.":["Professions for which the catalog has enough job postings with the full requirements text — at least ",["min"]," descriptions. The list grows as new professions are reviewed."],\
"Ещё [questions] с разбором — после бесплатной регистрации. Тренажёр с ИИ под конкретную вакансию — в Standard.":["[questions] more with breakdowns — after free sign-up. AI practice for a specific job is in Standard."],\
"Ещё {questions} с разбором ответа":[["questions"]," more with answer breakdowns"],\
"Знания и инструменты из требований вакансий":["Knowledge and tools from job requirements"],\
"ИИ разберёт ваш ответ по тем же критериям, что и работодатель. Тренажёр — в Standard.":["AI reviews your answer by the same criteria an employer uses. Practice is in Standard."],\
"Итог":["Result"],\
"К каждому вопросу показано, что проверяет работодатель и как звучит сильный ответ.":["Every question shows what the employer is checking and what a strong answer sounds like."],\
"Как отвечать на вопросы на собеседовании?":["How should I answer interview questions?"],\
"Как подготовиться к собеседованию?":["How do I prepare for an interview?"],\
"Какие вопросы задают на собеседовании {genitive} и как отвечать. {open} из {total} вопросов с разбором ответа открыты.":[["genitive"],": which questions come up in the interview and how to answer them. ",["open"]," of ",["total"]," questions with answer breakdowns are open."],\
"Какие вопросы задают на собеседовании и как на них отвечать. Вопросы сверены с требованиями реальных вакансий. У каждого показано, что им проверяют и как звучит сильный ответ, а в конце есть тест на 5 вопросов. Выберите профессию, и вопросы откроются сразу, без регистрации.":["Which questions come up in interviews and how to answer them. The questions are matched against the requirements of real job postings. Each one shows what it checks and what a strong answer sounds like, and there is a 5-question test at the end. Pick a profession and the questions open right away, no sign-up."],\
"Какие вопросы задают на собеседовании по вашей профессии и как на них отвечать. Разбор сильного ответа, тест без регистрации. Темы сверены с вакансиями.":["Which questions come up in interviews for your profession and how to answer them. Strong-answer breakdowns and a test with no sign-up."],\
"Какие вопросы задают на собеседовании?":["Which questions are asked in an interview?"],\
"мотивация":["motivation"],\
"Мотивация":["Motivation"],\
"Мотивация и деньги":["Motivation and money"],\
"Найти профессию":["Find a profession"],\
"Найти профессию, например «бухгалтер»":["Find a profession, for example “accountant”"],\
"Нет: первые {open} вопросов с разбором и тест самопроверки открыты. Регистрация нужна для остальных вопросов профессии; тренажёр под конкретную вакансию — в Standard и выше.":["No: the first ",["open"]," questions with breakdowns and the self-check test are open. Sign-up is needed for the rest of the questions for a profession; practice for a specific job is in Standard and higher."],\
"Нужна ли регистрация?":["Do I need to sign up?"],\
"Ожидания по зарплате с опорой на рынок":["Salary expectations grounded in the market"],\
"Ответы проверяются сразу":["Answers are checked instantly"],\
"открываются после бесплатной регистрации. Первые {open} — на этой странице целиком.":["open after free sign-up. The first ",["open"]," are on this page in full."],\
"Открыть все вопросы с разбором — бесплатно":["Open all questions with breakdowns — free"],\
"Открыть ещё {count} бесплатно":["Open ",["count"]," more for free"],\
"Открыть остальные вопросы":["Open the remaining questions"],\
"Откуда эти вопросы?":["Where do these questions come from?"],\
"Отрепетировать ответ":["Practice the answer"],\
"Отрепетировать ответ в тренажёре":["Practice the answer in the trainer"],\
"Отрепетировать ответы под вашу профессию":["Practice answers for your profession"],\
"Перейти к тренажёру":["Go to practice"],\
"По этой профессии":["For this profession"],\
"Подготовка к собеседованию под вакансию":["Prepare for an interview for a specific job"],\
"Показать все профессии":["Show all professions"],\
"после регистрации":["after sign-up"],\
"Почему уходите и почему к нам":["Why are you leaving and why us"],\
"про опыт":["experience"],\
"Про опыт":["Experience"],\
"Проверьте себя · без регистрации":["Check yourself · no sign-up"],\
"Профессиональные":["Professional"],\
"профессиональный":["professional"],\
"Сильнее вариант [k].":["Option [k] is stronger."],\
"Сильный ответ":["Strong answer"],\
"Слабый ответ":["Weak answer"],\
"Собеседование · {profession}":["Interview · ",["profession"]],\
"Собеседование · вопросы по профессиям":["Interview · questions by profession"],\
"Составить резюме онлайн с проверкой на ATS":["Build a resume online with an ATS check"],\
"Темы сверены с требованиями {vacancies}.":["Topics are matched against the requirements of ",["vacancies"],"."],\
"Тип вопросов":["Question type"],\
"Тренажёр задаёт вопросы из требований выбранной вакансии, разбирает ваш ответ и собирает истории по методу STAR из вашего опыта. Тренажёр — в Standard и выше.":["The practice tool asks questions from the requirements of the job you chose, reviews your answer and collects STAR stories from your experience. Practice is in Standard and higher."],\
"Тренажёр задаст вопросы по требованиям любой вакансии.":["The practice tool asks questions based on the requirements of any job."],\
"Тренажёр с ИИ разберёт ваши ответы под конкретную вакансию — в Standard.":["AI practice reviews your answers for a specific job — in Standard."],\
"Тренажёр собеседования":["Interview practice"],\
"У каждого вопроса показано, что им проверяют, и как звучит сильный ответ; у части есть слабый ответ для сравнения. На вопросы про опыт отвечайте по методу STAR, то есть ситуация, задача, действие, результат.":["Every question shows what it checks and what a strong answer sounds like; some also show a weak answer for comparison. Answer experience questions with the STAR method: situation, task, action, result."],\
"Частые профессии из разных сфер":["Common professions from different fields"],\
"Четыре типа. Профессиональные проверяют знания и инструменты из требований вакансий. Вопросы про опыт звучат как «Расскажите о случае, когда…». Вопросы о мотивации выясняют, почему вы уходите и почему идёте к этому работодателю. Вопросы про деньги касаются зарплатных ожиданий.":["Four types. Professional questions check the knowledge and tools named in job requirements. Experience questions sound like “Tell me about a time when…”. Motivation questions find out why you are leaving and why you want this employer. Money questions are about salary expectations."],\
"Что проверяют:":["What they check:"],\
"site.feed.pause":["Pause"],\
"site.feed.resume":["Resume"],\
"Новые вакансии из открытого каталога":["New jobs from the open catalog"],\
"Присылать новые по моей профессии":["Email me new jobs for my profession"],\
"В приложении: отклик в одно нажатие, подключение LinkedIn, посты и комментарии":["In the app: one-click apply, LinkedIn connection, posts and comments"],\
"Все вопросы и ответы":["All questions and answers"],\
"Вы выбираете вакансии, ИИ готовит резюме, письма и ответы на анкеты. Отклик уходит из приложения в одно нажатие.":["You choose the jobs, AI prepares resumes, letters and form answers. The application goes from the app in one click."],\
"Выберите вакансию.":["Pick a job."],\
"Загрузите резюме и посмотрите, на какие должности вы проходите прямо сейчас.":["Upload your resume and see which roles you qualify for right now."],\
"Загрузите резюме: ИИ покажет, кем вам работать и сколько там платят, найдёт <a>свежие вакансии</a> с процентом совпадения, сделает резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик.":["Upload your resume: AI shows which roles suit you and what they pay, finds <a>fresh jobs</a> with a match score, and prepares a resume, letter and form answers. You click once, and the Mac or Windows app sends the application."],\
"Какую работу выбрать? Начните с резюме":["Which job should you choose? Start with your resume"],\
"Не ищите работу. Выбирайте":["Stop hunting. Start choosing"],\
"Ответы на вопросы":["Common questions"],\
"Отклик уйдёт в одно нажатие":["Apply in one click"],\
"Попробуйте без регистрации":["Try without signing up"],\
"Пять шагов от резюме до оффера":["Five steps from resume to offer"],\
"Скачать для":["Download for"],\
"Сколько работы отдать нам":["How much of the work to hand over"],\
"Сравнить тарифы":["Compare plans"],\
"Сравнить тарифы подробно":["Compare plans in detail"],\
"Вакансии из разных источников собраны вместе, повторы убраны.":["Jobs from different sources brought together, duplicates removed."],\
"Ещё города":["More cities"],\
"Загрузите резюме: у каждой вакансии появится процент совпадения с вашим опытом.":["Upload your resume: every job gets a match score for your experience."],\
"На какие вакансии вы подходите?":["Which jobs do you qualify for?"],\
"Найдите свою вакансию":["Find your job"],\
"Один список без дублей":["One list, no duplicates"],\
"По городам":["By city"],\
"По профессиям в Москве":["By profession in Moscow"],\
"У каждой вакансии видно, насколько она совпадает с вашим опытом.":["Every job shows how well it matches your experience."],\
"Войдите, чтобы узнать процент":["Sign in to see your match"],\
"Вы подходите на":["You match"],\
"Если резюме уже в профиле, сразу покажем совпадение с этой вакансией.":["If your resume is already in your profile, we will show how you match this job right away."],\
"Покажем, что из вашего опыта уже подходит, а чего не хватает.":["We will show what in your experience already fits and what is missing."],\
"Создайте аккаунт и загрузите резюме. Это бесплатно.":["Create an account and upload your resume. It is free."],\
"Узнайте свой процент":["See your match"],\
"← Назад ко входу":["← Back to sign in"],\
"Email аккаунта":["Account email"],\
"Вернуться к форме входа":["Back to sign in"],\
"Восстановление доступа":["Reset your password"],\
"Если аккаунт существует, письмо со ссылкой отправлено на указанный email.":["If an account exists, we sent a reset link to that email."],\
"Запросить новую":["Request a new link"],\
"Не удалось запросить восстановление доступа. Попробуйте ещё раз.":["Couldn\'t request a password reset. Try again."],\
"Не удалось изменить пароль. Попробуйте ещё раз.":["Couldn\'t change the password. Try again."],\
"Отправить ссылку для сброса":["Send reset link"],\
"Отправляем…":["Sending…"],\
"Пароли не совпадают.":["The passwords don\'t match."],\
"Повторите пароль":["Repeat the password"],\
"Придумайте новый пароль для входа в аккаунт":["Choose a new password for your account"],\
"Сейчас не получается отправить письмо. Напишите на support@openqareer.com":["We can\'t send the email right now. Write to support@openqareer.com"],\
"Сохранить новый пароль":["Save new password"],\
"Укажите email, привязанный к вашему аккаунту":["Enter the email linked to your account"],\
"Вопрос по аккаунту, оплате или работе кабинета: выберите удобный канал. Поддержка отвечает в течение рабочего дня. Частые ответы собраны в разделе <a>«Вопросы и ответы»</a>.":["Questions about your account, payment or workspace: pick the channel that suits you. Support replies within one business day. Common answers are collected under <a>“Questions and answers”</a>."],\
"Вступить в группу":["Join the group"],\
"Группа пользователей OpenQareer: новости продукта, идеи и обсуждения.":["The OpenQareer user group: product news, ideas and discussions."],\
"Для вопросов по оплате, данным и аккаунту. Возврат денег тоже по письму. Пишите с адреса, на который зарегистрирован аккаунт.":["For questions about payment, data and your account. Refunds are handled by email too. Write from the address your account is registered to."],\
"Ещё не зарегистрированы?":["Not signed up yet?"],\
"Как выгрузить или удалить данные":["How to export or delete your data"],\
"Как найти удалённую работу":["How to find a remote job"],\
"Как отменить подписку":["How to cancel your subscription"],\
"Как проверить резюме на ATS":["How to run an ATS check on your resume"],\
"Как связаться с поддержкой":["How to contact support"],\
"Как установить приложение на Mac":["How to install the app on a Mac"],\
"Не присылайте пароли и данные банковских карт: поддержка их не запрашивает.":["Don’t send passwords or bank card details: support never asks for them."],\
"Опишите, что делали и что произошло, по шагам.":["Describe what you did and what happened, step by step."],\
"Открыть @openqareer_bot":["Open @openqareer_bot"],\
"персональные данные":["personal data"],\
"Поддержка OpenQareer":["OpenQareer support"],\
"Поддержка OpenQareer: support@openqareer.com, Telegram-бот @openqareer_bot. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["OpenQareer support: support@openqareer.com, Telegram bot @openqareer_bot. We reply within one business day to questions about resumes, jobs and plans."],\
"Поддержка OpenQareer: support@openqareer.com. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["OpenQareer support: support@openqareer.com. We reply within one business day to questions about resumes, jobs and plans."],\
"Поддержка OpenQareer: почта и Telegram-бот":["OpenQareer support: email and Telegram bot"],\
"Поддержка OpenQareer: почта, Telegram-бот и сообщество":["OpenQareer support: email, Telegram bot and community"],\
"Приложите снимок экрана, если что-то выглядит не так.":["Attach a screenshot if something looks wrong."],\
"Соберите профиль из резюме и посмотрите подходящие вакансии.":["Build a profile from your resume and see matching jobs."],\
"согласие":["consent"],\
"Сообщество":["Community"],\
"Уведомления об откликах и интервью приходят в Telegram. Вопросы поддержки пишите на почту.":["Notifications about applications and interviews arrive in Telegram. Send support questions by email."],\
"Укажите email аккаунта.":["Include your account email."],\
"Чтобы ответ пришёл быстрее":["To get a faster reply"],\
"{countries}. Если для страны нет проверенного правила, карточка так и говорит и даёт официальный источник.":[["countries"],". If there\'s no verified rule for a country, the card says so and links to the official source."],\
"Вакансии в стране":["Jobs in the country"],\
"Вопросы о релокации":["Relocation questions"],\
"Документы и вакансии в стране":["Documents and jobs in the country"],\
"Зарплата на руки и сравнение двух-трёх стран рядом.":["Take-home pay and two or three countries compared side by side."],\
"Как найти работу за границей?":["How do I find work abroad?"],\
"Какие страны вы оцениваете?":["Which countries do you assess?"],\
"Нет. Мы сверяем ваши ответы с официальными правилами и показываем, какие пути открыты. Решение принимает консульство или миграционная служба страны.":["No. We check your answers against the official rules and show which routes are open. The decision rests with the consulate or the country’s immigration authority."],\
"Ограничения профиля":["Profile constraints"],\
"Ответы из шести вопросов уже будут в анкете, начинать заново не придётся.":["Your answers to the six questions will already be in your profile, so there\'s no starting over."],\
"После регистрации":["After you sign up"],\
"С релокацией и спонсорством визы, с процентом совпадения с вашим резюме.":["With relocation and visa sponsorship, and a match score against your CV."],\
"Что в вашем опыте и дипломе мешает и как это обойти.":["What in your experience and education stands in the way, and how to get round it."],\
"Что нужно для вашего пути и для семьи, по официальным источникам.":["What your route and your family need, according to official sources."],\
"Экономика переезда":["Relocation finances"],\
"Это гарантия, что мне дадут визу?":["Does this guarantee I\'ll get a visa?"],\
"Как найти работу за границей":["How to find work abroad"],\
"Как уезжают работать":["How people move for work"],\
"Не рейтинг «лучших стран», а пути релокации, которые открыты именно вам, с вашим гражданством, профессией, языком и семьёй. По официальным правилам, у каждой цифры есть источник.":["Not a “best countries” ranking, but the relocation routes actually open to you, given your citizenship, profession, language and family. Based on the official rules, with a source for every figure."],\
"Оценка переезда · 6 вопросов · без регистрации":["Relocation assessment · 6 questions · no sign-up"],\
"Работа за границей и релокация, пути по странам | OpenQareer":["Working abroad and relocation: routes by country | OpenQareer"],\
"Работа за границей: в какую страну вы можете переехать":["Working abroad: which country can you move to?"],\
"Хотите сравнить зарплаты после налогов?":["Want to compare salaries after tax?"],\
"Шесть вопросов о работе за границей. По каждой стране лучший путь релокации, требования с официальным источником и зарплата до налогов.":["Six questions about working abroad. For each country: the best relocation route, requirements with an official source, and salary before tax."],\
" · лучше всего подходит":[" · best fit"],\
", проверено {date}":[", checked ",["date"]],\
"{years, plural, one {# лет опыта} few {# лет опыта} many {# лет опыта} other {# лет опыта}}":[["years","plural",{"one":["#"," year of experience"],"other":["#"," years of experience"]}]],\
"+ Добавить страну":["+ Add a country"],\
"= до налогов":["= before tax"],\
"10+ лет опыта":["10+ years’ experience"],\
"английский {level}":["English ",["level"]],\
"без английского":["no English"],\
"без диплома":["no degree"],\
"Ваш результат":["Your result"],\
"Два пути, которые вам открыты":["Two routes open to you"],\
"Добавить страну":["Add a country"],\
"Зарплата здесь считается в {needed}.":["Pay here is calculated in ",["needed"],"."],\
"Источник:":["Source:"],\
"Курс на {date}.":["Exchange rate as of ",["date"],"."],\
"Можно сравнить до трёх стран":["You can compare up to three countries"],\
"Налога на доход нет: на руки":["No income tax: take-home"],\
"Нужно проверить":["Needs checking"],\
"Ответы: {summary}.":["Answers: ",["summary"],"."],\
"Полная оценка в Pro":["Full assessment in Pro"],\
"Полная оценка переезда с документами и ограничениями профиля доступна в Pro.":["The full relocation assessment, with documents and profile constraints, is available in Pro."],\
"Посчитать в {needed}":["Calculate in ",["needed"]],\
"Предварительная оценка по 6 ответам":["Initial assessment based on 6 answers"],\
"Препятствие":["Obstacle"],\
"признание диплома, документы для партнёра, вакансии в стране под вашу профессию и сколько стоит жизнь. Это следующий шаг — ваши 6 ответов перенесутся в полную анкету.":["Degree recognition, documents for your partner, jobs in the country for your profession and the cost of living. That\'s the next step — your 6 answers will carry over to the full profile."],\
"Пример результата":["Sample result"],\
"Проверенного пути нет":["No verified route"],\
"Путь, который вам открыт":["A route open to you"],\
"с дипломом":["with a degree"],\
"Скопируйте адрес страницы":["Copy the page address"],\
"Сравнить страны:":["Compare countries:"],\
"Страны для сравнения":["Countries to compare"],\
"Сумма указана в {entered}, зарплата здесь в {needed}: курс без источника не берём.":["Your figure is in ",["entered"],", but pay here is in ",["needed"],": we don\'t use an exchange rate without a source."],\
"Три пути, которые вам открыты":["Three routes open to you"],\
"Убрать {country}":["Remove ",["country"]],\
"хочу {amount} на руки":["want ",["amount"]," take-home"],\
"Что ещё не учтено.":["What isn\'t covered yet."],\
"Чтобы {net} на руки, нужно до налогов в месяц (ставки {year})":["Monthly gross needed to take home ",["net"]," (",["year"]," rates)"],\
"10 лет и больше":["10 years or more"],\
"2–4 года":["2–4 years"],\
"5–9 лет":["5–9 years"],\
"A2 — базовый":["A2 — basic"],\
"B1 — средний":["B1 — intermediate"],\
"B2 — рабочий":["B2 — working"],\
"C1 и выше":["C1 or higher"],\
"IT и разработка":["IT and software development"],\
"Английский: {value}":["English: ",["value"]],\
"Ваши ответы":["Your answers"],\
"Вопрос {step} из {total}":["Question ",["step"]," of ",["total"]],\
"Вы переезжаете один или с семьёй?":["Are you moving alone or with family?"],\
"Гражданство: {value}":["Citizenship: ",["value"]],\
"До {max} стран — по карточке на каждую.":["Up to ",["max"]," countries — one card for each."],\
"До 2 лет":["Under 2 years"],\
"Другая профессия":["Another profession"],\
"Есть диплом":["I have a degree"],\
"Инженерия и производство":["Engineering and manufacturing"],\
"Какие страны рассматриваете?":["Which countries are you considering?"],\
"Какое у вас гражданство?":["What is your citizenship?"],\
"Какой у вас английский?":["How good is your English?"],\
"Кем вы работаете?":["What do you do?"],\
"Медицина":["Healthcare"],\
"Назад":["Back"],\
"Не знаю английский":["I don\'t speak English"],\
"Нет диплома":["No degree"],\
"Один":["Just me"],\
"около минуты":["about a minute"],\
"Опыт в профессии":["Experience in your field"],\
"Пока не знаю":["Not sure yet"],\
"Показать пути":["Show routes"],\
"Продажи и маркетинг":["Sales and marketing"],\
"Профессия: {value}":["Profession: ",["value"]],\
"С партнёром":["With a partner"],\
"С партнёром и детьми":["With a partner and children"],\
"Сколько вы хотите получать на руки?":["How much do you want to take home?"],\
"Сумма на руки в месяц":["Take-home amount per month"],\
"Финансы и бухгалтерия":["Finance and accounting"],\
"{year}, проверено {date}":[["year"],", checked on ",["date"]],\
"Аренда":["Rent"],\
"Вопросы о расчёте зарплаты":["Questions about the salary calculation"],\
"Все {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":["All ",["count","plural",{"one":["#"," country"],"other":["#"," countries"]}]],\
"Вторая страна":["Second country"],\
"Выбираете страну для работы?":["Choosing a country to work in?"],\
"дефицит":["shortfall"],\
"Зарплата до налогов":["Gross salary"],\
"Зарплата до налогов в месяц":["Gross salary per month"],\
"Зарплата до налогов, {symbol}/мес":["Gross salary, ",["symbol"],"/month"],\
"Из них социальные взносы":["Of which social contributions"],\
"Источник: {source}. Расчёт для найма, без ИП и digital nomad.":["Source: ",["source"],". Calculation for employees, not for sole traders or digital nomads."],\
"Источники для страны «{country}»":["Sources for “",["country"],"”"],\
"Личные расходы и остаток":["Personal expenses and what’s left"],\
"На руки в месяц":["Take-home per month"],\
"На руки в месяц, в среднем за год":["Take-home per month, yearly average"],\
"На руки за год":["Take-home per year"],\
"Нагрузка: {rate}":["Tax burden: ",["rate"]],\
"Найти подходящие вакансии":["Find matching jobs"],\
"Налоги и взносы за год":["Taxes and contributions per year"],\
"НДФЛ за год":["Income tax per year"],\
"не выросла":["not reached"],\
"Основные {count}":["Main ",["count"]],\
"Остаток:":["Left:"],\
"Оцените пути переезда":["Estimate your relocation paths"],\
"По месяцам":["By month"],\
"Расчёт для найма.":["Calculation for employees."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года.":["Take-home pay calculation for ",["count","plural",{"one":["#"," country"],"other":["#"," countries"]}]," at 2026 rates."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}}. НДФЛ России по месяцам и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}} по ставкам 2026 года. Выбираете страну для работы?":["Take-home pay calculation for ",["count","plural",{"one":["#"," country"],"other":["#"," countries"]}],". Russian income tax by month and ",["rest","plural",{"one":["#"," more country"],"other":["#"," more countries"]}]," at 2026 rates. Choosing a country to work in?"],\
"Скопировать ссылку на расчёт":["Copy link to this calculation"],\
"Сохранить страну для подбора вакансий":["Save the country for job matching"],\
"Сравнение и источники ставок":["Comparison and rate sources"],\
"Ставка 15 % с месяца":["15% rate from month"],\
"Страховка":["Insurance"],\
"Сумма на руки":["Take-home amount"],\
"Считать от":["Calculate from"],\
"вакансий с вилкой":["jobs with a pay range"],\
"Вилки по уровням":["Pay ranges by level"],\
"Выборка":["Sample"],\
"Годовые суммы в долларах США.":["Annual amounts in US dollars."],\
"Зарплата в вакансиях":["Pay in job postings"],\
"Медиана верхней границы":["Median upper bound"],\
"Медиана нижней границы":["Median lower bound"],\
"По странам":["By country"],\
"Половина вакансий":["Half of the jobs"],\
"Профессии в США":["Roles in the US"],\
"Профессия":["Role"],\
": оценка профиля и ролей, подбор вакансий и 2 отклика в месяц без срока.":[": profile and role assessment, job matching and 2 applications a month with no time limit."],\
"Входит":["Included"],\
"Начните с Free":["Start with Free"],\
"Не входит":["Not included"],\
"Не уверены, что нужно платить?":["Not sure you need to pay?"],\
"Роли, резюме и отклик в одно нажатие есть на всех тарифах. Standard добавляет тренировки и «Хочу в компанию», Pro все роли и подготовку к собеседованиям. Max снимает лимит на резюме, письма и тренировки, ведёт LinkedIn, разбирает интервью и помогает торговаться за оффер.":["Roles, resumes and one-click apply are on every plan. Standard adds practice and Target companies; Pro adds all roles and interview preparation. Max removes the limit on resumes, letters and practice, manages LinkedIn, reviews your interviews and helps you negotiate the offer."],\
"Сравнение":["Comparison"],\
"Тариф для сравнения":["Plan to compare"],\
"Что входит в каждый тариф":["What’s included in each plan"],\
"Что умеет OpenQareer":["What OpenQareer can do"],\
"Без регистрации уже доступны:":["Already available without signing up:"],\
"вопросы на собеседовании":["interview questions"],\
"ИИ собирает отклик, вы нажимаете один раз, приложение отправляет. Без вашего нажатия ничего не уйдёт.":["AI puts the application together, you click once, the app sends it. Nothing goes out without your click."],\
"Как работают отклики":["How applications work"],\
"калькулятор зарплаты на руки":["take-home pay calculator"],\
"Начните бесплатно: должности под ваш опыт, вакансии и 2 отклика в месяц с резюме и письмом. Нужно больше откликов, ролей и тренировок? Выберите платный тариф.":["Start for free: roles that fit your experience, jobs and 2 applications a month with a resume and cover letter. Need more applications, roles and practice? Choose a paid plan."],\
"Об оплате":["About payment"],\
"От выбора роли до оффера: тарифы OpenQareer":["From choosing a role to getting an offer: OpenQareer plans"],\
"Отклик в одно нажатие":["One-click apply"],\
"оценка переезда":["relocation assessment"],\
"Тарифы, листаются вбок":["Plans, swipe sideways"],\
"Шаги, листаются вбок":["Steps, swipe sideways"],\
"Введите код":["Enter the code"],\
"Код из приложения или резервный код":["Code from your authenticator app or a backup code"],\
"Не удалось войти. Повторите попытку.":["Couldn\'t sign in. Try again."],\
"Free остаётся с вами навсегда, карта не нужна: оценка профиля, должности, подбор по одной роли, 2 отклика в месяц с резюме и письмом. Что дают платные тарифы, смотрите на странице <a>«Тарифы»</a>.":["Free stays with you forever, no card needed: profile assessment, job titles, job matching for one role, and 2 applications a month with a resume and cover letter. See what paid plans add on the <a>“Plans”</a> page."],\
"OpenQareer ищет работу с ИИ: роли по опыту, резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Кто делает сервис и откуда данные.":["OpenQareer is AI job search: roles based on your experience, a tailored resume, a cover letter and one-click apply. Who makes the service and where the data comes from."],\
"OpenQareer основал Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции.":["OpenQareer was founded by Alexey Denisov, who spent fifteen years in charge of technology and IT operations."],\
"OpenQareer по резюме показывает, кем вам работать и сколько там платят, находит вакансии и готовит отклик: резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение его отправляет.":["From your resume, OpenQareer shows what work suits you and what it pays, finds jobs and prepares your application: resume, letter and form answers. You click once, and the app sends it."],\
"Алексей Денисов":["Alexey Denisov"],\
"Алексей Денисов, основатель OpenQareer":["Alexey Denisov, founder of OpenQareer"],\
"Вакансии без дублей.":["Jobs without duplicates."],\
"Вакансии.":["Jobs."],\
"Вопрос о смене профессии или следующем шаге, когда нужен разговор, а не список.":["A question about changing careers or your next step, when you need a conversation rather than a list."],\
"Вопросы с разбором сильного ответа, тренировки по STAR и разговор о деньгах. Объём зависит от тарифа.":["Questions with breakdowns of strong answers, STAR practice and the money conversation. How much you get depends on your plan."],\
"Все статьи":["All articles"],\
"Всё, что обычно собираешь по пяти сайтам, в одном месте.":["Everything you’d usually gather from five sites, in one place."],\
"Вы видите резюме и письмо до отправки и можете поправить любую строку.":["You see the resume and letter before they’re sent and can edit any line."],\
"Вы принимаете решения. Мы готовим материалы.":["You make the decisions. We prepare the materials."],\
"Выгрузите их и удалите вместе с аккаунтом в настройках.":["Export it and delete it along with your account in settings."],\
"Годовой отчёт":["Annual report"],\
"Да, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик. Без нажатия ничего не уходит.":["Yes, when you click. AI prepares the resume, letter and form answers, you click once, and the Mac or Windows app sends the application. Nothing goes out without your click."],\
"Данные ваши.":["Your data is yours."],\
"Для тех, кто не знает, какую работу выбрать, меняет профессию или хочет новую роль, но не понимает, с чего начать.":["For people who don’t know what work to choose, are changing careers or want a new role but aren’t sure where to start."],\
"Доски компаний, открытые ленты и LinkedIn в одном списке. У каждой процент совпадения.":["Company job boards, open feeds and LinkedIn in one list. Each job has a match score."],\
"Доски компаний, открытые ленты, hh.ru и LinkedIn в одном списке. У каждой процент совпадения.":["Company job boards, open feeds and LinkedIn in one list. Each job has a match score."],\
"Живой каталог.":["A live catalog."],\
"Загрузите резюме или расскажите о себе. Первый результат бесплатно.":["Upload your resume or tell us about yourself. Your first result is free."],\
"Зарплаты — это вилки из вакансий.":["Salaries are ranges from job posts."],\
"Зарплаты по этим ролям.":["Salaries for these roles."],\
"И размер выборки.":["And the sample size."],\
"Из разных источников, в одном списке, у каждой процент совпадения с вашим опытом.":["From different sources, in one list, each with a match score for your experience."],\
"ИИ карьерный консультант.":["AI career coach."],\
"Источник и дата у каждой цифры":["A source and date for every figure"],\
"Каждая вакансия называет источник и дату наблюдения.":["Every job names its source and the date it was seen."],\
"Каждая вакансия называет источник и дату наблюдения. Одна вакансия сравнивается как одна, это не анализ рынка.":["Every job names its source and the date it was seen. A single job is compared as a single job; it isn’t market analysis."],\
"Каждая цифра в отчётах названа с источником, датой и размером выборки, метод описан на странице <a>«Как мы считаем»</a>. Одна вакансия сравнивается как одна, это не анализ рынка.":["Every figure in our reports comes with its source, date and sample size, and the method is described on the <a>“How we calculate”</a> page. A single job is compared as a single job; it isn’t market analysis."],\
"Как мы считаем":["How we calculate"],\
"Как сменить профессию в 30–35 лет":["How to change careers at 30–35"],\
"Как собираем, сводим дубли и пересчитываем, и что цифры не показывают. Это срез нашего каталога, а не весь рынок.":["How we collect, deduplicate and recalculate, and what the numbers don’t show. This is a snapshot of our catalog, not the whole market."],\
"Как это выглядит:":["Here’s how it works:"],\
"Калькулятор «на руки» считает по ставкам 2026 года, для {count} стран, со ссылками на официальные источники.":["The take-home pay calculator uses 2026 rates for ",["count"]," countries, with links to official sources."],\
"Карта не нужна.":["No card needed."],\
"Кем можно работать с вашим опытом":["What work you can do with your experience"],\
"Кем работать.":["What work to do."],\
"Кто делает OpenQareer?":["Who makes OpenQareer?"],\
"Кто и для чего этот сервис?":["Who is this service for, and what does it do?"],\
"Кто стоит за OpenQareer":["Who is behind OpenQareer"],\
"Метод открыт.":["An open method."],\
"Можно ли доверять зарплатам и процентам совпадения?":["Can I trust the salaries and match scores?"],\
"Мы собираем вакансии, сводим дубли и пересчитываем цифры. Это срез нашего каталога, а не весь рынок.":["We collect jobs, remove duplicates and recalculate the figures. This is a snapshot of our catalog, not the whole market."],\
"Налоги зависят от страны.":["Taxes depend on the country."],\
"Налоги по официальным ставкам.":["Taxes at official rates."],\
"Начните с роли, которую хотите получить":["Start with the role you want to get"],\
"Нет источника, даты и размера выборки — нет цифры. Это правило, а не обещание на словах.":["No source, date and sample size, no figure. That’s a rule, not just talk."],\
"Ничего не уйдёт без вашего нажатия.":["Nothing goes out without your click."],\
"О сервисе OpenQareer: поиск работы с ИИ и его автор":["About OpenQareer: AI job search and its author"],\
"Обычно поиск работы идёт наоборот. Сначала десятки вкладок с вакансиями, потом сомнения: подхожу ли, сколько там платят, что писать в письме. Мы разворачиваем порядок. Сначала вы выбираете роль, потом получаете всё, что нужно для отклика.":["Job searching usually works backwards. First dozens of tabs of job posts, then doubts: am I a fit, what does it pay, what should the letter say. We flip the order. First you choose a role, then you get everything you need to apply."],\
"основатель":["founder"],\
"Основатель Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции. Его страница и все статьи открыты: <a>Алексей Денисов</a>.":["Founded by Alexey Denisov, who spent fifteen years in charge of technology and IT operations. His page and all articles are open: <a>Alexey Denisov</a>."],\
"Отклик.":["Application."],\
"Откуда у нас цифры и можно ли им верить?":["Where do our figures come from, and can you trust them?"],\
"Отправляет ли OpenQareer отклики за меня?":["Does OpenQareer send applications for me?"],\
"Подготовка к собеседованию.":["Interview preparation."],\
"Покажем должности, на которые вы проходите, даже если не знаете, куда идти, и зарплаты по ним.":["We show the roles you qualify for, even if you do not know where to go next, and what they pay."],\
"Показываем медиану вилок, только когда данных хватает для сравнения. Размер выборки указан у каждой профессии.":["We show the median of salary ranges only when there’s enough data to compare. The sample size is listed for each profession."],\
"Пополняется каждый день из прямых досок компаний, открытых лент и LinkedIn.":["Updated daily from direct company job boards, open feeds and LinkedIn."],\
"Пополняется каждый день из прямых досок компаний, открытых лент, hh.ru и LinkedIn. Актуальное число вакансий, компаний и источников с датой обновления — в годовом отчёте.":["Updated daily from direct company job boards, open feeds and LinkedIn. The current number of jobs, companies and sources, with the update date, is in the annual report."],\
"Проверка на ATS и текст из ваших подтверждённых фактов, без выдуманного опыта.":["An ATS check and text built from your confirmed facts, with no invented experience."],\
"Профиль видите только вы, работодатели его не видят. Данные можно выгрузить и удалить вместе с аккаунтом. Условия описаны в <a>документах</a>.":["Only you can see your profile; employers can’t. You can export your data and delete it along with your account. The terms are described in the <a>documents</a>."],\
"Профиль видите только вы.":["Only you can see your profile."],\
"Пятнадцать лет отвечал за технологии и ИТ-операции в крупных компаниях: энергетика, облачные сервисы, корпоративное образование. Работал с компаниями Россети Цифра, VK Tech и Корпоративным университетом Сбербанка, а также в Kaspersky. Сооснователь Fishance Berhad (Малайзия). Привык к сложным сервисам, командам и поддержке клиентов, поэтому делает OpenQareer так, чтобы выбор роли опирался на данные, а не на догадки.":["Spent fifteen years in charge of technology and IT operations at large companies in energy, cloud services and corporate education. Worked with Rosseti Digital, VK Tech and Sberbank Corporate University, and also at Kaspersky. Co-founder of Fishance Berhad (Malaysia). Used to complex services, teams and customer support, and so builds OpenQareer so that choosing a role rests on data, not guesswork."],\
"Работодатели его не видят, отклик получает только та компания, куда вы его отправили. Данные мы не продаём и не передаём.":["Employers can’t see it, and only the company you applied to receives your application. We don’t sell or share your data."],\
"Резюме и письмо готовит ИИ.":["AI prepares the resume and letter."],\
"Резюме и письмо под вакансию.":["A resume and letter tailored to the job."],\
"Резюме или рассказ о себе.":["A resume or your story."],\
"Резюме под вакансию, письмо и ответы на анкету готовит ИИ. Отправка в одно нажатие.":["AI prepares a tailored resume, letter and form answers. Sent in one click."],\
"Решение о найме принимает компания. Мы не обещаем интервью, оффер или трудоустройство.":["The hiring decision is made by the company. We don’t promise an interview, offer or employment."],\
"Роли под ваш опыт.":["Roles that fit your experience."],\
"Сервис, который по резюме показывает, кем можно работать, сколько там платят и какие вакансии подходят, и готовит резюме и письмо под вакансию. Это не кадровое агентство и не работодатель: решение о найме принимает компания.":["A service that uses your resume to show what work you can do, what it pays and which jobs fit, and prepares a tailored resume and letter. It is not a recruiting agency or an employer: the hiring decision is made by the company."],\
"Сколько платят на вашей должности и в вашем городе, с датой и размером выборки.":["What your role pays in your city, with the date and sample size."],\
"Сколько стоит и что бесплатно?":["What does it cost, and what’s free?"],\
"Соберём резюме из вашего опыта и проверим его на ATS.":["We build a resume from your experience and check it for ATS."],\
"Собеседование.":["Interview."],\
"Статьи автора о том, кем работать и как сменить профессию:":["The author’s articles on what work to do and how to change careers:"],\
"Статьи о поиске работы:":["Articles on job search:"],\
"Сумму на руки проверяйте по официальным источникам своей страны.":["Check take-home pay against your country’s official sources."],\
"Текст собирается только из подтверждённых вами фактов. Любую строку можно исправить или убрать.":["The text is built only from facts you’ve confirmed. You can edit or remove any line."],\
"Тренировки и подготовка к разговору о деньгах.":["Practice and preparation for the money conversation."],\
"Увидите должности, которые подтверждает ваш опыт уже сейчас, и чего не хватает до соседних.":["You’ll see the roles your experience already supports and what you’re missing for adjacent ones."],\
"Факты резюме подтверждаете вы.":["You confirm the facts in your resume."],\
"Частые вопросы о сервисе":["Common questions about the service"],\
"Часть инструментов работает сразу, без аккаунта.":["Some tools work right away, with no account."],\
"Что вы контролируете сами":["What you control"],\
"Что вы получите":["What you get"],\
"Что с моими данными?":["What happens to my data?"],\
"Что такое OpenQareer?":["What is OpenQareer?"],\
"Это можно посмотреть без аккаунта.":["You can see this without an account."],\
"ATS — система, через которую компании принимают отклики. Она разбирает резюме на поля и ищет ключевые слова из вакансии. Простая вёрстка в одну колонку и слова из требований — главное.":["An ATS is the system companies use to receive applications. It breaks a resume into fields and looks for keywords from the job post. A simple one-column layout and the wording of the requirements matter most."],\
"Free — бесплатно, без срока и без карты. Платные тарифы — от {price} в месяц.":["Free costs nothing, with no time limit and no card. Paid plans start at ",["price"]," a month."],\
"Free остаётся с вами навсегда, карта не нужна. В нём оценка профиля, должности, на которые вы проходите, подбор вакансий по одной роли с процентом совпадения и 2 отклика в месяц с резюме и письмом под вакансию.":["Free stays yours forever and needs no card. It includes a profile review, the roles you qualify for, job matching for one role with a match score and 2 applications a month with a tailored resume and cover letter."],\
"site.faq.topic.apply":["Applying"],\
"В кабинете, в разделе «Согласия и данные»: там можно скачать свои данные файлом и удалить аккаунт.":["In your workspace, under “Consent and data”: you can download your data as a file and delete your account there."],\
"В какую страну переехать работать?":["Which country should I move to for work?"],\
"В России в 2026 году НДФЛ прогрессивный: 13 % с дохода до 2,4 млн ₽ за год, 15 % — с части от 2,4 до 5 млн ₽ и выше по шкале. Точнее — в калькуляторе.":["In Russia in 2026, personal income tax is progressive: 13% on income up to ₽2.4 million a year, 15% on the portion from ₽2.4 to ₽5 million, and higher further up the scale. Use the calculator for exact figures."],\
"В России его часто ждут, в США и Великобритании фото лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["In Russia a photo is often expected; in the US and the UK it’s better left off. If you include one, make it a neutral business photo, not a cropped vacation shot."],\
"В тот же день — короткое письмо с благодарностью и одной мыслью из разговора. Запишите, какие вопросы застали врасплох: они повторятся.":["The same day, send a short thank-you note with one thought from the conversation. Write down the questions that caught you off guard: they will come up again."],\
"Вакансии по профессиям":["Jobs by profession"],\
"Вилки по профессиям":["Salary ranges by profession"],\
"Возьмите образец как порядок блоков, а не как готовый текст: должность, результаты с цифрами, опыт, навыки. Свои факты поставьте на место примеров, иначе резюме ничем не отличается от сотни таких же.":["Use a sample for the order of sections, not as ready-made text: job title, results with numbers, experience, skills. Replace the examples with your own facts, or your resume will look like a hundred others."],\
"Вопросы по профессиям":["Questions by profession"],\
"Вопросы с разбором ответов":["Questions with answer breakdowns"],\
"Выпишите не должности, а задачи и результаты за последние 3–5 лет. Те же задачи на рынке называются по-разному: руководитель отдела продаж, head of sales, коммерческий директор. Ищите вакансии по задачам, а не только по старому названию.":["List your tasks and results from the past 3–5 years, not just your job titles. The market names the same work in different ways: sales department manager, head of sales, commercial director. Search for jobs by tasks, not only by your old title."],\
"Где искать вакансии?":["Where can I look for jobs?"],\
"Где искать работу, кроме hh.ru?":["Where else can I look for work?"],\
"Где найти стажировку?":["Where can I find an internship?"],\
"Да, и это ожидаемо. Опирайтесь на рынок и на второй оффер, если он есть. Обсуждать можно не только деньги: премию, дату выхода, удалённые дни.":["Yes, and it’s expected. Lean on market data and a second offer if you have one. You can negotiate more than salary: bonus, start date, remote days."],\
"Да, напишите на support@openqareer.com. Если отмените платный тариф, профиль и история останутся на Free.":["Yes, write to support@openqareer.com. If you cancel a paid plan, your profile and history stay on Free."],\
"Да: частичная занятость, проектная работа и стажировки на 20 часов в неделю. Выбирайте работу, которая потом попадёт в резюме.":["Yes: part-time work, project work and 20-hour-a-week internships. Choose work that will later belong on your resume."],\
"Должность, которую ищете, 3–5 главных результатов с цифрами, опыт в обратном порядке и навыки словами из вакансий. Одна-две страницы, контакты и — если это принято в вашей стране — нейтральное фото.":["The job title you’re after, 3–5 key results with numbers, experience in reverse order and skills worded as in job posts. One or two pages, contact details and, if customary in your country, a neutral photo."],\
"Если его просят — обязательно. Если нет — короткое письмо всё равно выделяет отклик среди сотен пустых.":["If it’s requested, absolutely. If not, a short letter still makes your application stand out among hundreds with none."],\
"Зависит от рынка и уровня. Ориентир — не число откликов, а доля ответов: если отвечают реже чем на один из десяти, меняйте резюме или выбор вакансий, а не количество.":["It depends on the market and your level. Watch your reply rate, not the number of applications: if fewer than one in ten get a reply, change your resume or the jobs you pick, not the volume."],\
"Зависит от страны: где-то фото ждут, а в США и Великобритании его лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["It depends on the country: some expect a photo, while in the US and the UK it’s better left off. If you include one, make it a neutral business photo, not a cropped vacation shot."],\
"Загрузите резюме или расскажите о себе: покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Выбирать можно из них, а не из всего рынка.":["Upload your resume or tell us about yourself: we’ll show the roles you already qualify for, what you’re missing for adjacent ones and what they pay. Choose from those instead of the whole market."],\
"Изучите вакансию и компанию, подготовьте 5–6 историй из опыта по схеме «ситуация — задача — действие — результат» и вопросы к работодателю.":["Research the job and the company, prepare 5–6 stories from your experience using “situation, task, action, result,” and questions for the employer."],\
"Ищите вакансии с релокацией и спонсорством визы, переводите резюме под формат страны и откликайтесь на английском. Шансы выше в профессиях, где не хватает людей.":["Look for jobs with relocation and visa sponsorship, adapt your resume to the country’s format and apply in English. Your chances are better in professions with talent shortages."],\
"Как выбрать из двух офферов?":["How do I choose between two offers?"],\
"Как выгрузить или удалить данные?":["How do I export or delete my data?"],\
"Как найти работу без опыта?":["How do I find a job with no experience?"],\
"Как найти работу?":["How do I find a job?"],\
"Как найти удалённую работу?":["How do I find a remote job?"],\
"Как написать резюме без опыта?":["How do I write a resume with no experience?"],\
"Как написать сопроводительное письмо по образцу?":["How do I write a cover letter from a sample?"],\
"Как отвечать про слабые стороны?":["How do I answer the weaknesses question?"],\
"Как откликнуться на вакансию?":["How do I apply for a job?"],\
"Как отменить подписку?":["How do I cancel my subscription?"],\
"Как оформить резюме по образцу?":["How do I format a resume from a sample?"],\
"Как подготовиться к первому собеседованию?":["How do I prepare for my first interview?"],\
"Как понять, на какой уровень должности я претендую?":["How do I know what job level I should aim for?"],\
"Как попросить повышение зарплаты?":["How do I ask for a raise?"],\
"Как посчитать зарплату на руки?":["How do I calculate take-home pay?"],\
"Как пройти собеседование?":["How do I do well in an interview?"],\
"Как сменить профессию?":["How do I change careers?"],\
"Как составить резюме?":["How do I write a resume?"],\
"Как установить приложение на Mac?":["How do I install the app on a Mac?"],\
"Какой длины должно быть резюме?":["How long should a resume be?"],\
"Какую зарплату просить без опыта?":["What salary should I ask for with no experience?"],\
"Какую зарплату просить?":["What salary should I ask for?"],\
"Какую работу выбрать, если не знаю, кем работать?":["What job should I choose if I don’t know what I want to do?"],\
"Калькулятор на руки":["Take-home calculator"],\
"Кем можно работать без профильного образования?":["What can I do without a degree in the field?"],\
"Кем работать":["Choosing work"],\
"Кем я могу работать с моим опытом?":["What jobs fit my experience?"],\
"Когда написать рекрутеру повторно?":["When should I follow up with a recruiter?"],\
"Кто отправляет отклики?":["Who sends the applications?"],\
"Куда пойти работать, если надоела текущая работа?":["Where can I work if I’m tired of my current job?"],\
"Минута-полторы: кто вы сейчас, 2–3 результата, которые важны для этой вакансии, и почему вы здесь. Биографию с детского сада не нужно.":["A minute to a minute and a half: who you are now, 2–3 results that matter for this job, and why you’re here. No need for your life story from kindergarten on."],\
"Можно ли вернуть деньги?":["Can I get a refund?"],\
"Можно ли одно резюме на все вакансии?":["Can I use one resume for every job?"],\
"Можно ли работать во время учёбы?":["Can I work while studying?"],\
"Можно ли работать удалённо из другой страны?":["Can I work remotely from another country?"],\
"Можно ли торговаться по офферу?":["Can I negotiate an offer?"],\
"Можно, но отвечать будут реже. Под каждую вакансию стоит поднять наверх те результаты, которые закрывают её требования.":["You can, but you’ll get fewer replies. For each job, move up the results that meet its requirements."],\
"На LinkedIn, сайтах компаний и в Telegram-каналах. OpenQareer собирает вакансии с сайтов компаний, hh.ru, LinkedIn и Telegram-каналов и показывает их одним списком без дублей.":["On LinkedIn, company websites and Telegram channels. OpenQareer collects jobs from company websites, LinkedIn and Telegram channels and shows them in one list without duplicates."],\
"На LinkedIn, сайтах компаний и досках вакансий. OpenQareer собирает вакансии с досок компаний, открытых лент и LinkedIn и показывает их одним списком без дублей.":["On LinkedIn, company websites and job boards. OpenQareer collects jobs from company boards, open feeds and LinkedIn and shows them in one list without duplicates."],\
"На карьерных сайтах крупных компаний — у многих есть набор раз в год, — в вузе и в общих каталогах вакансий с фильтром «без опыта».":["On the career sites of large companies (many recruit once a year), at your university and in general job boards with a “no experience” filter."],\
"Назовите реальную, но не критичную для должности слабость и что вы с ней делаете. «Перфекционизм» вызывает только улыбку.":["Name a real weakness that isn’t critical for the role, and say what you’re doing about it. “Perfectionism” only gets a smile."],\
"Найдите пересечение старых навыков с новой профессией, закройте недостающее коротким курсом или проектом и ищите позиции, где нужны обе части опыта. Например, бухгалтер уходит в финансовую аналитику, а не в дизайн.":["Find where your old skills overlap with the new profession, fill the gap with a short course or project and look for roles that need both sides of your experience. For example, an accountant moves into financial analysis, not design."],\
"Налоги и взносы зависят от страны и вашего статуса. Возьмите ставки из официальных источников своей страны и считайте сумму за год, а не только за месяц.":["Taxes and contributions depend on the country and your status. Take the rates from your country’s official sources and calculate the total for a year, not just a month."],\
"Начните с резюме под должность, на которую вы проходите, и список вакансий с процентом совпадения. Откликайтесь на свежие вакансии с письмом под каждую, а по ответам и собеседованиям проверяйте, что менять: резюме, выбор вакансий или подготовку.":["Start with a resume for a role you qualify for and a list of jobs with match scores. Apply to fresh postings with a letter for each, and use replies and interviews to see what to change: your resume, your job choices or your preparation."],\
"Начните со смежных должностей, где ваш опыт уже засчитывается: так переход не стоит потери в деньгах. Резкая смена отрасли почти всегда означает шаг вниз по уровню на 1–2 года.":["Start with adjacent roles where your experience already counts, so the move doesn’t cost you money. A sharp change of industry almost always means stepping down in level by 1–2 years."],\
"Не выдумает ли ИИ мне опыт?":["Won’t AI make up experience for me?"],\
"Не могу найти работу. Что делать?":["I can’t find a job. What should I do?"],\
"Не обязанности, а результаты: «сократил закрытие месяца с 10 до 6 дней», а не «вёл учёт». Глагол, что сделали, цифра.":["Not duties but results: “cut month-end close from 10 days to 6,” not “handled accounting.” A verb, what you did, a number."],\
"Нужно ли сопроводительное письмо?":["Do I need a cover letter?"],\
"Нужно ли фото в резюме?":["Do I need a photo on my resume?"],\
"Об OpenQareer":["About OpenQareer"],\
"Образец даёт форму: обращение, почему эта вакансия, один-два результата под требования, готовность созвониться. Текст пишите под конкретную вакансию, письмо из образца без правок читается как рассылка.":["A sample gives you the shape: greeting, why this job, one or two results that meet the requirements, readiness to talk. Write the text for the specific job; a letter copied from a sample without edits reads like a mass mailing."],\
"Одна страница до 5 лет опыта, две — для опытных специалистов и руководителей. Всё, что старше 10–15 лет, можно сократить до строки.":["One page for up to 5 years of experience, two for seasoned specialists and managers. Anything older than 10–15 years can be cut to a single line."],\
"Отключите автопродление в кабинете, в разделе «Подписка и оплата». Тариф работает до конца оплаченного месяца. Без автопродления следующий месяц не спишется.":["Turn off auto-renewal in your workspace, under “Subscription and billing.” Your plan stays active until the end of the paid month. With auto-renewal off, you won’t be charged for the next month."],\
"Оффер и зарплата":["Offers and salary"],\
"Первая работа":["First job"],\
"Переезд и удалёнка":["Relocation and remote work"],\
"Письменное предложение о работе: должность, зарплата, премии, дата выхода и условия. Это ещё не трудовой договор — его можно обсуждать до подписания.":["A written job offer: role, salary, bonuses, start date and terms. It isn’t an employment contract yet, so you can negotiate it before signing."],\
"Посмотрите вилки для junior в вашем городе и называйте середину. Первая работа — про опыт, а торговаться проще через год.":["Check junior salary ranges in your city and name the midpoint. A first job is about experience, and negotiating is easier a year later."],\
"Посмотрите вилки по вашей должности и городу и назовите число у верхней границы своего уровня. Называйте одно число, а не диапазон: нижнюю границу диапазона и предложат.":["Check salary ranges for your role and city and name a figure near the top of your level. Give one number, not a range: otherwise you’ll be offered the bottom of it."],\
"Поставьте вперёд учёбу, практику, курсовые и личные проекты, описанные так же, как работа: задача, что сделали, результат.":["Put studies, internships, coursework and personal projects first, described the same way as work: task, what you did, result."],\
"Посчитайте воронку: сколько откликов, сколько ответов, сколько собеседований. Мало ответов — проблема в резюме и выборе вакансий, много собеседований без офферов — в подготовке к ним.":["Count your funnel: applications, replies, interviews. Few replies means the problem is your resume and job choices; many interviews without offers means it’s your interview preparation."],\
"Посчитать":["Calculate"],\
"Почему меня не берут на работу?":["Why am I not getting hired?"],\
"Почему нет ответа на отклики?":["Why are my applications getting no reply?"],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога).":["At €5,000 a month before tax, about €3,130 (tax class I, no children and no church tax)."],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога). Посчитайте свою сумму.":["At €5,000 a month before tax, about €3,130 (tax class I, no children and no church tax). Calculate your own amount."],\
"Приложение для Mac или Windows, по вашему нажатию. Резюме, письмо и ответы на анкету готовит ИИ из ваших фактов, вы их видите и можете поправить. Все отклики собраны одним списком, их число в месяц зависит от тарифа.":["The Mac or Windows app, when you click. AI prepares the resume, letter and form answers from your facts; you see them and can edit them. All applications are collected in one list, and the number per month depends on your plan."],\
"Принесите результаты за период и рыночную вилку по вашей должности. Лучшее время — после крупного успеха или перед пересмотром бюджета.":["Bring your results for the period and the market salary range for your role. The best time is after a major win or before a budget review."],\
"Про опыт и результаты, про конкретные ситуации («расскажите, когда…»), профессиональные вопросы и вопросы о мотивации и деньгах. Набор зависит от профессии.":["Questions about experience and results, specific situations (“tell me about a time when…”), professional questions, and questions about motivation and money. The mix depends on the profession."],\
"Пройти оценку":["Take the assessment"],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на hh.ru и LinkedIn настраивается там.":["Only you can see your OpenQareer profile. Employers receive only the applications you send yourself. Resume visibility on LinkedIn is set there."],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на LinkedIn настраивается там.":["Only you can see your OpenQareer profile. Employers receive only the applications you send yourself. Resume visibility on LinkedIn is set there."],\
"Прочитайте требования, поднимите в резюме подходящие результаты, добавьте короткое письмо и отправьте в первые 1–2 дня после публикации — дальше вакансия тонет в откликах. В OpenQareer резюме и письмо готовит ИИ, а отклик уходит из приложения в одно нажатие.":["Read the requirements, move the relevant results up in your resume, add a short letter and send it within 1–2 days of posting; after that the job drowns in applications. In OpenQareer, AI prepares the resume and letter, and the application goes from the app in one click."],\
"Работает отклик в одно нажатие: ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Одно резюме всем подряд мы не рассылаем: без вашего нажатия ничего не уходит.":["One-click apply works: AI prepares the resume, letter and form answers, you click, and the Mac or Windows app sends the application. We don’t blast one resume to everyone: nothing goes out without your click."],\
"Работают ли автоотклики?":["Does auto-apply work?"],\
"Работодатели смотрят на результаты и навыки, а не на диплом: задачи, которые вы уже решали, часто совпадают с требованиями смежных должностей. Начните со списка своих задач и найдите вакансии, где они названы по-другому.":["Employers look at results and skills, not the diploma: tasks you’ve already handled often match the requirements of adjacent roles. Start with a list of your tasks and find jobs that describe them differently."],\
"Разрешение на работу в ЕС для специалистов с дипломом и оффером от порога зарплаты. В Германии в {year} году общий порог — {general} в год, для дефицитных профессий — {reduced}.":["An EU work permit for specialists with a degree and an offer above the salary threshold. In Germany in ",["year"],", the general threshold is ",["general"]," a year, and ",["reduced"]," for shortage occupations."],\
"Расскажите о проектах так же, как опытные рассказывают о работе: задача, что сделали, результат. Подготовьте вопросы о том, чему вы научитесь.":["Describe projects the way experienced people describe work: task, what you did, result. Prepare questions about what you’ll learn."],\
"Резюме и письма собираются только из фактов вашего профиля, и вы правите текст до отправки.":["Resumes and letters are built only from the facts in your profile, and you edit the text before sending."],\
"Рекрутер тратит на резюме секунды. Если в первом экране нет слов из вакансии и цифр — ответа не будет. Ещё одна причина — вакансия уже закрыта, но висит.":["A recruiter spends seconds on a resume. If the first screen has no words from the job post and no numbers, there will be no reply. Another reason: the job is already filled but still listed."],\
"Скачайте файл для Mac, откройте его и перетащите OpenQareer в «Программы». Если macOS остановит первый запуск, откройте «Системные настройки» → «Конфиденциальность и безопасность» и нажмите «Всё равно открыть».":["Download the Mac file, open it and drag OpenQareer to Applications. If macOS blocks the first launch, open System Settings → Privacy & Security and click Open Anyway."],\
"Сколько остаётся на руки в Германии?":["What’s the take-home pay in Germany?"],\
"Сколько откликов нужно, чтобы найти работу?":["How many applications does it take to find a job?"],\
"Сколько стоит?":["How much does it cost?"],\
"Соберите опыт из учёбы, практики, проектов и подработок, ищите стажировки и позиции уровня junior и откликайтесь первыми на свежие вакансии: на них меньше конкуренция.":["Gather experience from studies, internships, projects and side jobs, look for internships and junior roles, and be among the first to apply to fresh postings: there’s less competition for them."],\
"Собеседование":["Interviews"],\
"Собрать по шаблону":["Build from a template"],\
"Собрать резюме онлайн":["Build a resume online"],\
"Сравните полную сумму за год на руки, а не оклад: премии, бонусы, ДМС, дорога. Потом — что эта работа даст через два года.":["Compare total take-home pay for the year, not base salary: bonuses, health insurance, commute. Then consider where this job will get you in two years."],\
"Сравните свои результаты с требованиями вакансий разных уровней. Если закрываете 70–80 % требований — это ваш уровень; если 100 % — вы, скорее всего, ищете ниже своего.":["Compare your results with the requirements of jobs at different levels. If you meet 70–80% of them, that’s your level; if 100%, you’re probably aiming below it."],\
"Схема ответа на поведенческие вопросы: ситуация, задача, ваши действия, результат с цифрой. Помогает не уходить в общие слова.":["A structure for behavioral questions: situation, task, your actions, a result with a number. It keeps you from drifting into generalities."],\
"Три-пять предложений: почему именно эта вакансия, один-два результата с цифрами под главные требования и готовность созвониться. Не пересказывайте резюме.":["Three to five sentences: why this job, one or two results with numbers that meet the main requirements, and readiness to talk. Don’t retell your resume."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Ответьте на 6 вопросов — покажем три подходящих варианта.":["Where there is a clear path for your profession and citizenship: a company offer, a job seeker visa or remote work. Answer 6 questions, and we’ll show three suitable options."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Сравните требования к визе и порог зарплаты.":["Where there is a clear path for your profession and citizenship: a company offer, a job seeker visa or remote work. Compare visa requirements and salary thresholds."],\
"Удалённые вакансии":["Remote jobs"],\
"Узнает ли мой работодатель, что я ищу работу?":["Will my employer find out I’m job searching?"],\
"Узнать по своему резюме":["Find out from your resume"],\
"Фильтруйте по удалённому формату и смотрите, из каких стран разрешено работать: многие «удалённые» вакансии на деле только для резидентов одной страны.":["Filter for remote work and check which countries you’re allowed to work from: many “remote” jobs are really only for residents of one country."],\
"Часть стран выдаёт визы для удалённых работников при подтверждённом доходе. Например, ОАЭ — от 3 500 $ в месяц.":["Some countries issue visas to remote workers with proof of income. For example, the UAE requires from $3,500 a month."],\
"Чаще всего причина в одном из трёх мест: резюме не проходит фильтр ATS по ключевым словам, вы откликаетесь на должности не своего уровня или ожидания по зарплате выше вилки. Проверьте их по порядку.":["The cause is usually one of three things: your resume doesn’t pass the ATS keyword filter, you’re applying to roles at the wrong level, or your salary expectations are above the range. Check them in that order."],\
"Через 5–7 рабочих дней после отклика, коротко и по делу. Ещё лучше — найти нанимающего руководителя и написать ему напрямую.":["5–7 business days after applying, briefly and to the point. Even better, find the hiring manager and write to them directly."],\
"Что делать после собеседования?":["What should I do after an interview?"],\
"Что ответить на «расскажите о себе»?":["How do I answer “tell me about yourself”?"],\
"Что писать в опыте работы?":["What should I write under work experience?"],\
"Что писать в отклике на вакансию?":["What should I say when applying for a job?"],\
"Что такое ATS и как пройти её фильтр?":["What is an ATS, and how do I get past its filter?"],\
"Что такое Blue Card?":["What is a Blue Card?"],\
"Что такое метод STAR?":["What is the STAR method?"],\
"Что такое оффер?":["What is a job offer?"],\
"Что я получу бесплатно?":["What do I get for free?"],\
"Free бесплатно и без срока, карта не нужна. Платные тарифы от {price} в месяц.":["Free costs nothing and has no time limit, no card needed. Paid plans start at ",["price"]," a month."],\
"Больше ролей и откликов":["More roles and applications"],\
"Вакансии из разных источников в одном списке без дублей, у каждой процент совпадения с вашим опытом.":["Jobs from different sources in one list without duplicates, each with a match score for your experience."],\
"Вопросы к собеседованиям, проверка навыков":["Likely interview questions and skill checks"],\
"Всё из Free, плюс:":["Everything in Free, plus:"],\
"Всё из Pro, плюс:":["Everything in Pro, plus:"],\
"Всё из Standard, плюс:":["Everything in Standard, plus:"],\
"Выберите вакансии":["Choose jobs"],\
"Выбрать {name}":["Choose ",["name"]],\
"Да: удалённые и зарубежные вакансии и оценка путей переезда.":["Yes: remote and international jobs, plus a relocation path assessment."],\
"Да: удалённые и зарубежные вакансии и расчёт зарплаты на руки в {count} странах.":["Yes: remote and international jobs, plus a take-home pay calculator for ",["count"]," countries."],\
"Да: удалённые и зарубежные вакансии, расчёт зарплаты на руки в {count} странах и оценка путей переезда.":["Yes: remote and international jobs, a take-home pay calculator for ",["count"]," countries and a relocation path assessment."],\
"Да: удалённые и зарубежные вакансии.":["Yes: remote and international jobs."],\
"Загрузите резюме или расскажите о себе":["Upload a resume or tell us about yourself"],\
"Загрузите резюме или расскажите о себе. Покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Знать свою профессию заранее не нужно.":["Upload your resume or tell us about yourself. We show the roles you qualify for now, what is missing for nearby ones and what they pay. You do not need to know your profession in advance."],\
"ИИ готовит резюме под вакансию, письмо и ответы на анкету. Вы всё видите, нажимаете один раз, и приложение отправляет отклик.":["AI prepares a tailored resume, letter and form answers. You see everything, click once, and the app sends the application."],\
"ИИ карьерный консультант: 10 диалогов в месяц":["AI career coach: 10 conversations a month"],\
"ИИ карьерный консультант: 3 диалога в месяц":["AI career coach: 3 conversations a month"],\
"ИИ карьерный консультант: 40 диалогов в месяц":["AI career coach: 40 conversations a month"],\
"ИИ карьерный консультант: без ограничений":["AI career coach: unlimited"],\
"Как составить резюме и почему отклики остаются без ответа.":["How to write a resume and why applications go unanswered."],\
"Как составить резюме, если не умею?":["What if I do not know how to write a resume?"],\
"Как устроены подбор вакансий, отклики и тарифы.":["How job matching, applications and plans work."],\
"Какие пути открыты с вашим паспортом и профессией.":["Which routes are open with your citizenship and profession."],\
"Конструктор резюме, подключение LinkedIn и hh.ru, усиление резюме и проверка на ATS":["Resume builder, LinkedIn connection, resume boost and ATS check"],\
"конструкторе резюме":["resume builder"],\
"Можно начать и с нуля в конструкторе резюме.":["You can also start from scratch in the resume builder."],\
"навсегда":["forever"],\
"НДФЛ 2026 и налоги ещё в {count} странах.":["2026 income tax and taxes in ",["count"]," more countries."],\
"Откликнитесь в одно нажатие":["Apply in one click"],\
"оценка путей переезда":["relocation path assessment"],\
"Оценка соответствия вакансии: по 1 роли":["Vacancy match score: 1 role"],\
"Оценка соответствия вакансии: по 3 ролям":["Vacancy match score: 3 roles"],\
"Оценка соответствия вакансии: по всем ролям":["Vacancy match score: all roles"],\
"По городам и профессиям, удалённые тоже.":["By city and profession, remote too."],\
"По профессиям, с разбором сильного ответа.":["By profession, with a breakdown of a strong answer."],\
"По шагам, с примерами. Скачать в PDF и DOCX.":["Step by step, with examples. Download as PDF and DOCX."],\
"Подготовка к собеседованиям и все роли":["Interview preparation and all roles"],\
"Подключите LinkedIn или hh.ru, загрузите резюме или просто расскажите о себе. ИИ задаст вопросы о ваших результатах и соберёт резюме сам.":["Connect LinkedIn, upload your resume or just tell us about yourself. AI asks about your results and puts the resume together for you."],\
"Подходит ли, если я хочу переехать или работать удалённо?":["Does it work if I want to relocate or work remotely?"],\
"Приложение для Mac или Windows, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету из ваших фактов, вы их видите и можете поправить. Без вашего нажатия ничего не уйдёт. Все отклики видны одним списком.":["The Mac or Windows app, when you click. AI prepares the resume, letter and form answers from your facts, and you can see and edit them. Nothing is sent without your click. All applications are in one list."],\
"Пройдите собеседование и обсудите оффер":["Interview and discuss the offer"],\
"Профиль видите только вы. Работодатели его не видят, отклик получает только компания, куда он отправлен. Резюме и письма собираются из ваших фактов, и вы правите текст до отправки.":["Your profile is visible only to you. Employers cannot see it, and an application reaches only the company you send it to. Resumes and letters are built from your facts, and you edit the text before sending."],\
"расчёт зарплаты на руки":["take-home pay calculator"],\
"Резюме и письма для откликов в одно нажатие: без лимита":["Resumes and letters for one-click applications: unlimited"],\
"Резюме, письма и тренировки без лимита":["Unlimited resumes, letters and practice"],\
"Рекомендации по должностям и зарплатам":["Role and salary recommendations"],\
"Сколько останется на руки":["Your take-home pay"],\
"Сколько просить на вашей должности и в вашем городе.":["What to ask for in your role and your city."],\
"Собрать резюме":["Build a resume"],\
"Сопроводительное письмо и резюме под вакансию: 150 в месяц":["Tailored resume and cover letter: 150 a month"],\
"Сопроводительное письмо и резюме под вакансию: 2 в месяц":["Tailored resume and cover letter: 2 a month"],\
"Сопроводительное письмо и резюме под вакансию: 30 в месяц":["Tailored resume and cover letter: 30 a month"],\
"Статьи о поиске работы":["Job search articles"],\
"Тренировки собеседований, разбор прохождения интервью и подготовка к разговору о деньгах: какую сумму назвать и как её обосновать.":["Mock interviews, interview debriefs and preparation for the money talk: what figure to name and how to back it up."],\
"Тренировки собеседований: 15 в месяц":["Interview practice: 15 a month"],\
"Тренировки собеседований: 3 в месяц":["Interview practice: 3 a month"],\
"Тренировки собеседований: без лимита":["Interview practice: unlimited"],\
"Узнайте, кем вам работать":["Find out which roles fit you"],\
"Узнайте, кем и где вам работать":["Find out what work suits you and where"],\
"Хочу в компанию и адаптация на новом месте":["Target companies and first weeks at a new job"],\
"Что входит в бесплатный и платные тарифы.":["What the free and paid plans include."],\
"Что с моим резюме и данными?":["What happens to my resume and data?"],\
"relocation.lead.abroad":["Work abroad that fits your profile."],\
"Вакансии с релокацией в открытом каталоге":["Jobs with relocation in the open catalogue"],\
"Все вопросы о переезде":["All questions about moving"],\
"Зарплаты в Германии на руки":["Take-home salaries in Germany"],\
"Калькулятор зарплаты на руки по странам":["Take-home pay calculator by country"],\
"Работа за границей для россиян и не только.":["Working abroad, whatever your citizenship."],\
"Резюме для работодателя за рубежом":["CV for an employer abroad"],\
"Тарифы и что в них входит":["Plans and what\'s included"],\
"{blueCard} в год до налогов по общему правилу и {reduced} для IT-специалистов без диплома и отдельных категорий, которые называют правила.":[["blueCard"]," a year before tax under the general rule, and ",["reduced"]," for IT specialists without a degree and the other categories named in the rules."],\
"Blue Card в Германии в {blueCardYear} году — от {blueCard} в год до налогов ({reduced} для IT-специалистов без диплома и отдельных категорий); Chancenkarte по правилам {fundsYear} года — от {funds} в месяц на счёте; удалёнка из ОАЭ — от {remote} дохода в месяц. Пороги из официальных правил, проверены {date}.":["Germany’s Blue Card in ",["blueCardYear"],": from ",["blueCard"]," a year before tax (",["reduced"]," for IT specialists without a degree and certain other categories); Chancenkarte under the ",["fundsYear"]," rules: from ",["funds"]," a month in the bank; remote work from the UAE from ",["remote"]," monthly income. Thresholds from the official rules, checked ",["date"],"."],\
"Виза для поиска работы":["Job seeker visa"],\
"Внутри ЕС разрешение на работу не нужно; Skilled Worker в Великобритании — от {skilled} в год до налогов; удалёнка из ОАЭ — от {remote} дохода в месяц. Официальные правила (europa.eu, gov.uk, u.ae), проверены {date}.":["No work permit is needed within the EU; the UK Skilled Worker route starts at ",["skilled"]," a year before tax; remote work from the UAE starts at ",["remote"]," monthly income. Official rules (europa.eu, gov.uk, u.ae), checked ",["date"],"."],\
"Выберите путь переезда под ваш профиль. Внутри ЕС разрешение на работу не нужно, за пределами это оффер компании с разрешением или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Choose the relocation route that suits your profile. No work permit is needed within the EU; outside it there is a job offer with a permit or remote work from another country. The assessment shows which routes are open to you."],\
"Выберите путь переезда под ваш профиль. Это оффер компании с разрешением на работу, виза для поиска работы или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Choose the relocation route that suits your profile: a job offer with a work permit, a job seeker visa, or remote work from another country. The assessment shows which routes are open to you."],\
"Да. Внутри ЕС можно приехать и искать работу на месте, а за пределами есть удалённая работа по визе цифрового кочевника.":["Yes. Within the EU you can move first and look for work on the spot, and outside it there is remote work on a digital nomad visa."],\
"Да. Есть визы для поиска работы, например Chancenkarte в Германии, и удалённая работа за границей по визе цифрового кочевника.":["Yes. There are job seeker visas, such as Germany’s Chancenkarte, and you can work remotely abroad on a digital nomad visa."],\
"Какая зарплата нужна для Blue Card в Германии?":["What salary do I need for Germany’s Blue Card?"],\
"Можно ли переехать без оффера?":["Can I move without a job offer?"],\
"Например, с {gross} до налогов в Германии остаётся {net} на руки в месяц (ставки 2026 года). Чтобы получать {target} на руки, нужно около {needed} до налогов.":["For example, from ",["gross"]," before tax in Germany you keep ",["net"]," a month take-home (2026 rates). To take home ",["target"],", you need about ",["needed"]," before tax."],\
"Нет. Гражданин ЕС может искать работу и работать в любой стране союза без визы и разрешения на работу. Источник: europa.eu, проверено {date}.":["No. EU citizens can look for work and work in any EU country without a visa or work permit. Source: europa.eu, checked ",["date"],"."],\
"Нужна ли виза для работы в другой стране ЕС?":["Do I need a visa to work in another EU country?"],\
"Откуда пороги зарплаты?":["Where do the salary thresholds come from?"],\
"Оффер в стране вне ЕС":["A job offer outside the EU"],\
"Переезд внутри ЕС":["Moving within the EU"],\
"Приезжаете и ищете на месте. Например, Chancenkarte в Германии по правилам {year} года — от {amount} в месяц на счёте.":["You arrive and search locally. For example, Germany’s Chancenkarte under the ",["year"]," rules — from ",["amount"]," a month in the bank."],\
"Работаете на прежнего работодателя. Например, ОАЭ — от {amount} дохода в месяц.":["You keep working for your current employer. For example, the UAE — from ",["amount"]," monthly income."],\
"Работодатель оформляет разрешение. Например, Blue Card в Германии — от {amount} в год.":["The employer arranges the permit. For example, Germany’s Blue Card — from ",["amount"]," a year."],\
"Работодатель оформляет разрешение. Например, Skilled Worker в Великобритании — от {amount} в год.":["The employer arranges the permit. For example, the UK Skilled Worker route — from ",["amount"]," a year."],\
"Разрешение не нужно: гражданин ЕС ищет работу и работает в любой стране союза.":["No permit needed: EU citizens can look for work and work in any EU country."],\
"С официальных сайтов стран: gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["From official national websites: gov.uk, u.ae and others. Each card has a link and the date it was checked."],\
"С официальных сайтов стран: make-it-in-germany.com, gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["From official national websites: make-it-in-germany.com, gov.uk, u.ae and others. Each card has a link and the date it was checked."],\
"Сколько я буду получать на руки?":["How much will I take home?"],\
"Удалёнка из другой страны":["Remote work from abroad"],\
"{label}, пункт {number}":[["label"],", item ",["number"]],\
"Удалить пункт {number}":["Delete item ",["number"]],\
"3–5 пунктов: глагол, что сделали, цифра.":["3–5 bullets: verb, what you did, number."],\
"Главные результаты":["Key results"],\
"Год окончания":["Graduation year"],\
"Добавить пункт":["Add item"],\
"Добавить результат":["Add result"],\
"Добавить учёбу":["Add education"],\
"Имя и фамилия":["Full name"],\
"Место работы {number}":["Job ",["number"]],\
"Навыки через запятую":["Skills separated by commas"],\
"Начало, ММ.ГГГГ":["Start, MM/YYYY"],\
"Одна должность, словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["One job title, in the words of job postings: “Accounting Manager”, not “Finance and accounting specialist”."],\
"Окончание, ММ.ГГГГ":["End, MM/YYYY"],\
"Опыт в обратном порядке: последнее место — первым. Месяц и год у каждой даты.":["Experience in reverse order: the latest job first. Month and year on every date."],\
"Работаю сейчас":["I currently work here"],\
"Результат цифрой: «Перевела учёт 4 юрлиц на 1С:ERP за 7 месяцев».":["A result with a number: “Moved the books of 4 entities to NetSuite in 7 months”."],\
"Словами из вакансии: если в требованиях «1С:ERP», не пишите «программы учёта».":["In the words of the job posting: if the requirements say “NetSuite”, don’t write “accounting software”."],\
"Сократила закрытие месяца с 10 до 6 рабочих дней":["Cut month-end close from 10 to 6 business days"],\
"Степень и специальность":["Degree and field"],\
"Учёба {number}":["Education ",["number"]],\
"PDF и DOCX":["PDF and DOCX"],\
"PDF и DOCX.":["PDF and DOCX."],\
"В кабинете помощник задаст вопросы о ваших результатах, соберёт резюме и покажет вакансии, где оно подходит.":["In your account the assistant asks about your results, builds the resume and shows jobs that fit it."],\
"в порядке":["fine"],\
"Вакансии, где подойдёт это резюме":["Jobs that fit this resume"],\
"Версия под каждую вакансию на Standard и выше":["A version for each job on Standard and above"],\
"Вопросы на собеседовании по вашей профессии":["Interview questions for your profession"],\
"Вопросы о конструкторе резюме":["Questions about the resume builder"],\
"Все вопросы о резюме":["All resume questions"],\
"Гайд":["Guide"],\
"Должность, результаты, опыт, образование, навыки — с примерами сильных формулировок.":["Job title, results, experience, education, skills — with examples of strong wording."],\
"Ещё {count, plural, one {# шаг} few {# шага} many {# шагов} other {# шага}}":[["count","plural",{"one":["#"," more step"],"other":["#"," more steps"]}]],\
"Загрузить готовое":["Upload yours"],\
"И сразу список вакансий, на которые с ним можно откликнуться.":["And right away, the jobs you can apply to with it."],\
"Как составить резюме на работу":["How to write a resume for a job"],\
"Компании принимают отклики через ATS: система разбирает резюме и ищет слова из вакансии. Структуру, даты и формат проверяем сразу, ключевые слова — по вакансии: вставьте ссылку или текст.":["Companies take applications through ATS: the system parses the resume and looks for words from the job posting. Structure, dates and format are checked right away; keywords need a job — paste its link or text."],\
"Конструктор резюме · 3 шаблона":["Resume builder · 3 templates"],\
"Конструктор резюме онлайн с образцом и проверкой на ATS":["Online resume builder with an example and ATS check"],\
"нужна вакансия":["job needed"],\
"Обновите резюме за один сеанс":["Update your resume in one sitting"],\
"одна колонка":["one column"],\
"поправить":["fix"],\
"Проверка на ATS сразу.":["ATS check right away."],\
"Проверка резюме на ATS":["ATS resume check"],\
"Проверки, листаются вбок":["Checks, swipe sideways"],\
"Резюме из всех ваших фактов":["A resume from all your facts"],\
"Сильно":["Strong"],\
"Скачать можно после регистрации: резюме сохранится в профиле, и его не придётся заполнять заново.":["Download is available after sign-up: the resume is saved to your profile, so you won’t need to fill it in again."],\
"Слабо":["Weak"],\
"Соберём резюме по вашим фактам":["We will build a resume from your facts"],\
"Собрать резюме в кабинете":["Build a resume in your account"],\
"Создать резюме":["Create resume"],\
"Составьте резюме онлайн по образцу прямо на этой странице. К каждому полю есть подсказка, как записать результат цифрой. Готовое резюме скачайте в PDF или DOCX.":["Build a resume online from the example right on this page. Every field has a hint on how to state a result with a number. Download the finished resume as PDF or DOCX."],\
"Структура, даты и формат проверяются по ходу; вставьте ссылку или текст вакансии — проверим и ключевые слова.":["Structure, dates and format are checked as you go; paste a job link or text and we will check keywords too."],\
"Читаем файл…":["Reading the file…"],\
"Что видит система":["What the system sees"],\
"Шаг за шагом.":["Step by step."],\
"ATS: есть что поправить":["ATS: something to fix"],\
"ATS: структура, даты и формат в порядке":["ATS: structure, dates and format are fine"],\
"Вакансии, где подойдёт это резюме, — показать процент совпадения →":["Jobs that fit this resume — see the match percentage →"],\
"Ключевые слова —":["Keywords —"],\
"по ссылке на вакансию":["from the job link"],\
"Резюме под каждую вакансию — в Standard":["A resume for each job — in Standard"],\
"Скачать PDF":["Download PDF"],\
"Собираем…":["Building…"],\
"Шаги резюме":["Resume steps"],\
"Имя Фамилия":["Your Name"],\
"Превью резюме":["Resume preview"],\
"https://hh.ru/vacancy/… или текст вакансии":["https://www.linkedin.com/jobs/view/… or the job text"],\
"Вакансия из каталога: {title}":["Job from the catalog: ",["title"]],\
"Проверить ключевые слова":["Check keywords"],\
"Проверка по вакансии":["Check against a job"],\
"Ссылка на вакансию или её текст":["Job link or job text"],\
"Ссылки с hh.ru и LinkedIn ищем в каталоге OpenQareer. Если вакансии там нет — вставьте её текст.":["We look up LinkedIn links in the OpenQareer catalog. If the job isn’t there, paste its text."],\
"3–5 главных результатов наверху":["3–5 key results at the top"],\
"Вела бухгалтерский учёт организации":["Was responsible for the company’s accounting"],\
"Да: заполните шаги конструктора, у каждого поля есть подсказка и пример сильной формулировки.":["Yes: fill in the builder steps; every field has a hint and an example of strong wording."],\
"Да. Составлять резюме, менять шаблон и проверять его на ATS можно без регистрации. Регистрация нужна, чтобы скачать готовое резюме в PDF или DOCX.":["Yes. You can write a resume, change the template and check it for ATS without signing up. Sign-up is needed to download the finished resume as PDF or DOCX."],\
"Для отклика через сайты и ATS — «Строгий» (классический формат Стэнфорда: одна колонка, опыт и образование с датами) или «Современный». «Компактный» — чтобы уместиться на одну страницу.":["For applications through websites and ATS, use “Strict” (the classic Stanford format: one column, experience and education with dates) or “Modern”. “Compact” helps fit everything on one page."],\
"Если в требованиях «1С:ERP», не пишите «программы учёта» — система не поймёт, что это одно и то же.":["If the requirements say “NetSuite”, don’t write “accounting software”: the system won’t know they are the same."],\
"Заполните шаги конструктора. Он, шаблоны и проверка на ATS бесплатны. Скачать PDF и DOCX можно после регистрации на бесплатном тарифе.":["Fill in the builder steps. The builder, templates and ATS check are free. PDF and DOCX can be downloaded after sign-up on the free plan."],\
"Зачем регистрироваться, чтобы скачать резюме?":["Why sign up to download a resume?"],\
"Как выглядит образец резюме на работу?":["What does a job resume example look like?"],\
"Как составить резюме онлайн бесплатно?":["How can I write a resume online for free?"],\
"Какой шаблон выбрать?":["Which template should I choose?"],\
"Конструктор резюме онлайн и образец резюме · OpenQareer":["Online resume builder with resume example · OpenQareer"],\
"Можно ли начать с нуля, без старого резюме?":["Can I start from scratch, without an old resume?"],\
"Можно ли составить резюме онлайн без регистрации?":["Can I write a resume online without signing up?"],\
"Навыки словами из вакансии":["Skills in the words of job postings"],\
"Образец открыт на этой странице. Это заполненное резюме главного бухгалтера в строгом шаблоне. Выберите шаблон и замените данные своими.":["The example is open on this page. It is a finished resume of an accounting manager in the strict template. Pick a template and replace the data with your own."],\
"Одна должность в заголовке":["One job title in the header"],\
"Одна колонка, без таблиц и картинок с текстом. PDF для отклика, DOCX — если просят редактируемый файл.":["One column, no tables or images with text. PDF for applications, DOCX if an editable file is requested."],\
"Опыт в обратном порядке":["Experience in reverse order"],\
"Последние 10–15 лет подробно, более раннее — строкой. Месяц и год у каждой даты.":["The last 10–15 years in detail, earlier jobs in one line. Month and year on every date."],\
"Простой формат и проверка":["Simple format and check"],\
"Работает ли проверка на ATS без вакансии?":["Does the ATS check work without a job?"],\
"Резюме хранится в вашем профиле: его можно править, собирать версии под вакансии и откликаться, не загружая файл заново.":["The resume is kept in your profile: you can edit it, build versions for jobs and apply without uploading the file again."],\
"Рекрутер смотрит первый экран секунды. Глагол, что сделали, цифра.":["A recruiter looks at the first screen for seconds. Verb, what you did, number."],\
"Система разбирает резюме на поля — должность, опыт, даты, навыки — и ищет слова из вакансии. Таблицы, колонки и текст на картинках она часто не читает.":["The system splits a resume into fields — job title, experience, dates, skills — and looks for words from the job posting. Tables, columns and text in images are often not read."],\
"Составьте резюме онлайн бесплатно по образцу. Три шаблона, подсказки к полям, проверка на ATS. Составлять без регистрации, PDF и DOCX после неё.":["Build a resume online for free from an example. Three templates, field hints, ATS check. Write it without signing up, download PDF and DOCX after it."],\
"Та, которую ищете, и словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["The one you are looking for, in the words of job postings: “Accounting Manager”, not “Finance and accounting specialist”."],\
"Частично: структуру, даты и формат проверяем сразу. Ключевые слова сравниваются с требованиями, поэтому для них нужна вакансия — вставьте ссылку на неё или её текст.":["Partly: structure, dates and format are checked right away. Keywords are compared with requirements, so they need a job — paste its link or text."],\
"Что видит ATS в моём резюме?":["What does an ATS see in my resume?"],\
"Резюме пока не сохранилось в профиле. Попробуйте скачать ещё раз.":["The resume is not saved to your profile yet. Try downloading again."],\
"Резюме сохранено в профиле, источник — «конструктор резюме».":["The resume is saved to your profile, source: resume builder."],\
"Браузер не дал сохранить резюме перед регистрацией. Разрешите хранение данных сайта.":["Your browser did not let us save the resume before sign-up. Allow this site to store data."],\
"В тексте не нашлось требований. Вставьте текст вакансии целиком, с разделом «Требования».":["No requirements found in the text. Paste the whole job posting, including the requirements section."],\
"Места работы в файле разобрать не получилось, ваши оставили. Пустые поля заполнили из файла.":["We couldn\'t sort out the jobs in the file, so yours are unchanged. Empty fields were filled from the file."],\
"Места работы прочитаны не полностью. Поправьте их на этом шаге, строки из файла на месте.":["The jobs were read only in part. Fix them in this step: the lines from your file are all there."],\
"Опыт и учёбу в файле не нашли, ваш черновик на месте. Заполните шаги или загрузите другой файл.":["We found no experience or education in this file, so your draft is unchanged. Fill in the steps or upload another file."],\
"По этой ссылке вакансию не открыть. Вставьте текст вакансии.":["This link can’t be opened. Paste the job text."],\
"Проверка не удалась. Вставьте текст вакансии.":["The check failed. Paste the job text."],\
"Резюме прочитано. Проверьте поля: где не хватает месяца и года, проверка на ATS подскажет.":["Resume read. Check the fields: the ATS check will show where month and year are missing."],\
"Файл не прочитался. Загрузите PDF или DOCX либо заполните шаги.":["The file could not be read. Upload a PDF or DOCX, or fill in the steps."],\
"Этой вакансии нет в нашей базе. Вставьте текст вакансии.":["This job is not in our catalog. Paste the job text."],\
"Вакансии от нужной суммы":["Jobs from this amount"],\
"Вилки из вакансий по городам, с выборкой и датой.":["Pay ranges from job postings by city, with sample size and date."],\
"Германия: сколько остаётся на руки":["Germany: what you take home"],\
"Задайте зарплату на руки, и OpenQareer покажет вакансии, где столько платят.":["Set your take-home pay and OpenQareer will show jobs that pay that much."],\
"Калькулятор зарплаты на руки и НДФЛ 2026 | OpenQareer":["Take-home pay calculator 2026 | OpenQareer"],\
"Калькулятор зарплаты на руки после вычета налогов":["Take-home pay calculator after tax"],\
"Куда переехать работать":["Where to move for work"],\
"Пути переезда, которые открыты вам, с требованиями и зарплатой после налогов.":["Relocation paths open to you, with requirements and take-home pay."],\
"Расчёт зарплаты на руки после вычета налогов в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года. Личный бюджет расходов и сравнение двух стран.":["Take-home pay after tax for ",["count","plural",{"one":["#"," country"],"other":["#"," countries"]}]," at 2026 rates. Personal expense budget and a comparison of two countries."],\
"Расчёт зарплаты на руки после вычета налогов. НДФЛ 2026 по месяцам и ещё {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}. Личный бюджет расходов и сравнение двух стран.":["Take-home pay after tax. Russian income tax 2026 by month and ",["count","plural",{"one":["#"," more country"],"other":["#"," more countries"]}],". Personal expense budget and a comparison of two countries."],\
"Таблица от 2 000 до 10 000 € в месяц и порог Blue Card.":["A table from €2,000 to €10,000 a month and the Blue Card threshold."],\
"Что входит бесплатно и что добавляют платные тарифы.":["What is free and what the paid plans add."],\
"{net} в месяц на руки, налоги и взносы — {tax}.":[["net"]," a month take-home; taxes and contributions ",["tax"],"."],\
"Берётся взнос INSS или упрощённый вычет {amount} в месяц — что выгоднее. Иждивенцы и тринадцатая зарплата не учитываются.":["The INSS contribution or the simplified deduction of ",["amount"]," a month applies, whichever is better. Dependants and the 13th salary are not included."],\
"Бразилия: сколько остаётся на руки":["Brazil: what you take home"],\
"Выберите страну, укажите сумму до налогов или нужную на руки. Калькулятор покажет налоги и взносы по ставкам 2026 года и зарплату на руки в месяц.":["Pick a country and enter the gross amount or the take-home you need. The calculator shows taxes and contributions at 2026 rates and monthly take-home pay."],\
"Вычет 10 % расходов и décote для одного человека. Семья и другие вычеты не считаются.":["The 10% expense deduction and the décote for a single person. Family and other deductions are not counted."],\
"Государственная часть вместе с условной региональной: у каждого сообщества свои ставки. Применяются к годовому доходу после вычетов.":["State rates plus an assumed regional part, as each autonomous community sets its own. They apply to yearly income after deductions."],\
"Для одинокого налогоплательщика, после стандартного вычета. Налог штата не учтён.":["For a single filer, after the standard deduction. State tax is not included."],\
"До {amount} в месяц налог не удерживают: его отменяет скидка по закону 15.270/2025.":["No tax is withheld on up to ",["amount"]," a month: the reduction under Law 15.270/2025 cancels it."],\
"Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.":["Pension, health, unemployment and long-term care contributions are also withheld. The calculator uses the 2026 rates for tax class I."],\
"Испания: сколько остаётся на руки":["Spain: what you take home"],\
"Как рассчитать зарплату на руки после вычета налогов?":["How do I calculate take-home pay after tax?"],\
"Кроме IRPF из зарплаты удерживают взносы в социальное страхование: 6,5 % при постоянном договоре с суммы до {cap} в месяц, сверх неё — небольшой взнос солидарности.":["Besides IRPF, social security contributions are withheld from pay: 6.5% on a permanent contract on up to ",["cap"]," a month, plus a small solidarity contribution above it."],\
"Кроме IRRF удерживают взнос INSS по ступеням от 7,5 % до 14 %, но не больше чем с {cap} в месяц.":["Besides IRRF, the INSS contribution is deducted in brackets from 7.5% to 14%, on no more than ",["cap"]," a month."],\
"Кроме налога из зарплаты удерживают пенсионные взносы, CSG и CRDS — в сумме около пятой части зарплаты.":["Besides income tax, pension contributions, CSG and CRDS are deducted, about a fifth of pay in total."],\
"Кроме федерального налога удерживаются Social Security — 6,2 % с дохода до {cap} в год — и Medicare 1,45 %. Налог штата не учтён.":["Besides federal tax, Social Security (6.2% on up to ",["cap"]," a year) and Medicare (1.45%) are withheld. State tax is not included."],\
"Месячная таблица IRRF. Применяется к зарплате после взноса INSS или упрощённого вычета.":["The monthly IRRF table. Applied to pay after the INSS contribution or the simplified deduction."],\
"Откуда берутся расходы на жильё и жизнь?":["Where do housing and living costs come from?"],\
"Почему в Германии на руки меньше, чем «минус налог»?":["Why is take-home pay in Germany less than “salary minus tax”?"],\
"Почему на руки меньше, чем «минус налог»?":["Why is take-home pay less than “salary minus tax”?"],\
"Расходы {expenses} в год, личный минимум {minimum} и вычеты для небольших зарплат. Семейные и региональные вычеты не считаются.":["Work expenses of ",["expenses"]," a year, the personal minimum of ",["minimum"]," and the reliefs for low pay. Family and regional deductions are not counted."],\
"С {amount} дохода после вычета в год.":["From ",["amount"]," of income a year after the deduction."],\
"С {amount} налогооблагаемого дохода в год.":["From ",["amount"]," of taxable income a year."],\
"С {amount} налогооблагаемого дохода в год. Он меньше зарплаты до налогов.":["From ",["amount"]," of taxable income a year. It is lower than gross salary."],\
"С какой зарплаты начинается налог?":["At what pay does tax start?"],\
"С какой суммы ставка 22 %?":["From what amount is the rate 22%?"],\
"С какой суммы ставка 30 %?":["From what amount is the rate 30%?"],\
"С какой суммы ставка 37 %?":["From what amount is the rate 37%?"],\
"С какой суммы ставка 42 %?":["From what amount is the rate 42%?"],\
"свыше {amount}":["over ",["amount"]],\
"Сколько будет на руки со {amount}?":["How much is left of ",["amount"],"?"],\
"Ставка применяется к годовому налогооблагаемому доходу после вычетов, а не к зарплате до налогов.":["The rate applies to yearly taxable income after deductions, not to gross salary."],\
"Ставки для доходов 2025 года, по ним платят налог в 2026 году. Применяются после вычета 10 % расходов.":["Rates for 2025 income, taxed in 2026. Applied after the 10% expense deduction."],\
"Ставки налога на доходы в Бразилии 2026":["Income tax rates in Brazil 2026"],\
"Ставки налога на доходы в Германии 2026":["Income tax rates in Germany 2026"],\
"Ставки налога на доходы в Испании 2026":["Income tax rates in Spain 2026"],\
"Ставки налога на доходы во Франции 2026":["Income tax rates in France 2026"],\
"Ставки федерального налога на доходы в США 2026":["Federal income tax rates in the US 2026"],\
"Суммы аренды, страховки и прочих расходов вы задаёте сами. Расчёт подходит для зарплаты по найму, не для самозанятых.":["You enter rent, insurance and other expenses yourself. The calculation is for employee salaries, not for the self-employed."],\
"США: сколько остаётся на руки":["United States: what you take home"],\
"Только стандартные суммы I налогового класса. Личные вычеты не считаются: с ними на руки может быть больше.":["Only the standard flat allowances of tax class I. Individual deductions are not counted: with them take-home pay can be higher."],\
"Только стандартный вычет {amount} для одинокого налогоплательщика. Другие вычеты и налоговые кредиты не считаются.":["Only the ",["amount"]," standard deduction for a single filer. Other deductions and tax credits are not counted."],\
"Учитываются ли вычеты?":["Are deductions taken into account?"],\
"Франция: сколько остаётся на руки":["France: what you take home"],\
"Все 12 месяцев":["All 12 months"],\
"Все суммы":["All amounts"],\
"До налогов в месяц":["Gross per month"],\
"Доход с начала года":["Income since the start of the year"],\
"Источник ставок: {source}.":["Rate source: ",["source"],"."],\
"На руки в месяц, в среднем":["Take-home per month, average"],\
"Налоги и взносы в месяц, в среднем":["Taxes and contributions per month, average"],\
"НДФЛ":["Income tax"],\
"НДФЛ в месяц, в среднем":["Income tax per month, average"],\
"При зарплате выше 200 000 ₽ в месяц доход за год превышает 2,4 млн ₽, и с превышения берут 15 %. Источник ставок: ФНС России.":["With a salary above ₽200,000 a month, yearly income exceeds ₽2.4 million and the excess is taxed at 15%. Source of the rates: Federal Tax Service of Russia."],\
"Ставка":["Rate"],\
"ИИ найдёт вакансии под ваш опыт, сделает резюме под вакансию и сопроводительное письмо. Отклик на вакансию уходит в одно нажатие. Начните бесплатно.":["AI finds jobs that fit your experience and writes a tailored resume and cover letter. Apply to a job in one click. Start free."],\
"Какую работу выбрать и кем работать по резюме":["Which jobs fit your experience? Find out from your resume"],\
"1 роль":["1 role"],\
"3 роли":["3 roles"],\
"Free навсегда, Standard {standard}, Pro {pro}, Max {max} в месяц. Резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Начните без карты.":["Free forever, Standard ",["standard"],", Pro ",["pro"],", Max ",["max"]," a month. A tailored resume, cover letter and one-click apply. Start with no card."],\
"Standard — когда на отклики нет ответа":["Standard — when your applications get no reply"],\
"В какой валюте указаны цены?":["What currency are the prices in?"],\
"В одно нажатие. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Если площадка попросит войти или пройти проверку, приложение покажет это, а материалы уже готовы.":["In one click. AI prepares the resume, letter and form answers, you click, and the Mac or Windows app sends the application. If a site asks you to sign in or pass a check, the app shows it to you, and your materials are already prepared."],\
"Вакансия из подборки":["A job from your matches"],\
"Ведение аккаунта LinkedIn":["LinkedIn account management"],\
"все роли":["all roles"],\
"Вы видите резюме и письмо, правите, если нужно, и нажимаете. Приложение для Mac или Windows отправляет отклик.":["You see the resume and letter, edit if needed and click. The Mac or Windows app sends the application."],\
"Вы выбираете вакансию с процентом совпадения и видите, чего не хватает.":["You pick a job with a match score and see what you’re missing."],\
"Выбрать Max":["Choose Max"],\
"Выбрать Pro":["Choose Pro"],\
"Выбрать Standard":["Choose Standard"],\
"Да, по письму на {email}.":["Yes, by writing to ",["email"],"."],\
"Если выбран русский язык, цены показаны в рублях, на других языках — в долларах США. Точную сумму вы видите до оплаты.":["If Russian is selected, prices are shown in rubles; in other languages, in US dollars. You see the exact amount before you pay."],\
"ИИ готовит резюме под вакансию, письмо и ответы на вопросы работодателя из ваших фактов.":["AI prepares a tailored resume, letter and answers to the employer’s questions from your facts."],\
"ИИ карьерный консультант":["AI career coach"],\
"Как оплатить?":["How do I pay?"],\
"Как уходит отклик?":["How is an application sent?"],\
"Картой, через СБП, SberPay или T-Pay. Оплата помесячная, договор не нужен.":["By card, SBP, SberPay or T-Pay. Billing is monthly, no contract required."],\
"Карьерный рост":["Career growth"],\
"Конструктор резюме, подключение LinkedIn, усиление резюме и проверка на ATS":["Resume builder, LinkedIn connection, resume boost and ATS check"],\
"Консультант и LinkedIn":["Coach and LinkedIn"],\
"Одно нажатие":["One click"],\
"Оптимизация профиля LinkedIn":["LinkedIn profile optimization"],\
"Оценка соответствия вакансии":["Job match assessment"],\
"Оценку профиля и ролей, подбор вакансий по одной роли, консультанта и 2 отклика в месяц с резюме и письмом. Free остаётся без срока.":["Profile and role assessment, job matching for one role, the coach and 2 applications a month with a resume and cover letter. Free has no time limit."],\
"Подключение к LinkedIn":["LinkedIn connection"],\
"Подробнее":["Learn more"],\
"Профиль, роли и история откликов остаются на Free.":["Your profile, roles and application history stay on Free."],\
"Резюме, письмо и анкета":["Resume, letter and application form"],\
"Роли и вакансии":["Roles and jobs"],\
"Сопроводительное письмо и резюме под вакансию":["Cover letter and tailored resume"],\
"Тарифы OpenQareer: резюме и отклик на вакансию, от {price}":["OpenQareer plans: resume and job application, from ",["price"]],\
"Тренировки собеседований":["Interview practice"],\
"Увидеть свой рынок":["See your market"],\
"Что будет после отмены?":["What happens after I cancel?"],\
"Что можно бесплатно?":["What can I do for free?"],\
"Шаг {step}":["Step ",["step"]],\
"Не удалось начать проверку.":["Couldn’t start the check."],\
"Не удалось отозвать. Попробуйте ещё раз.":["Couldn’t withdraw the request. Try again."],\
"Не удалось сохранить ответ. Попробуйте ещё раз.":["Couldn’t save your answer. Try again."],\
"Исходные данные и риск":["Starting facts and risk"],\
"Критерий":["Criterion"],\
"Ограничение":["Constraint"],\
"Опыт в роли":["Experience in the role"],\
"Ответственность":["Responsibility"],\
"Порядок действий":["Order of steps"],\
"Предпочтение":["Preference"],\
"Пробел":["Gap"],\
"Проверка результата":["Checking the result"],\
"В подборе доступна одна роль. Больше ролей — на тарифе Standard.":["Your plan includes one target role. Standard includes more."],\
"В подборе доступно до трёх ролей. Все роли — на тарифе Pro.":["Your plan includes up to three target roles. Pro includes all of them."],\
"Проценты этого периода посчитаны.":["You’ve used all match calculations for this period."],\
"Проценты этого периода посчитаны. Обновится {when}.":["You’ve used all match calculations for this period. Resets ",["when"],"."],\
"Роль подбора можно сменить раз в месяц.":["You can change your target role once a month."],\
"Роль подбора можно сменить с {when}.":["You can change your target role from ",["when"],"."],\
"без срока":["no end date"],\
"«{company}» ответила на отклик":[["company"]," replied to your application"],\
"«{company}» приглашает на интервью":[["company"]," invites you to an interview"],\
"Ваш ход: {title}":["Your turn: ",["title"]],\
"Вопрос от «{company}»":["A question from ",["company"]],\
"Вопрос по отклику «{role}»":["A question about your ",["role"]," application"],\
"Из подборки: {title}":["From your matches: ",["title"]],\
"Напоминание компании":["Reminder to the company"],\
"Напомнить {name}":["Follow up with ",["name"]],\
"Напомнить {name} про итог интервью":["Ask ",["name"]," about the interview result"],\
"Напомнить {name} про ответ":["Ask ",["name"]," about a reply"],\
"Напомнить про ответ":["Follow up"],\
"Напомнить про ответ по «{role}»":["Follow up on ",["role"]],\
"Новая вакансия: {title}":["New job: ",["title"]],\
"Одобрить пост «{title}»":["Approve the post ",["title"]],\
"Одобрить пост {title}":["Approve the post ",["title"]],\
"Ответ на отклик «{role}»":["Reply to your ",["role"]," application"],\
"Отправить отклик в «{company}»":["Send your application to ",["company"]],\
"Отправить отклик на «{role}»":["Send your application for ",["role"]],\
"Приглашение на интервью: {role}":["Interview invitation: ",["role"]],\
"Сообщение от «{company}»":["A message from ",["company"]],\
"Сообщение по отклику «{role}»":["A message about your ",["role"]," application"],\
"{places} и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["places"]," and ",["rest","plural",{"one":["#"," more country"],"other":["#"," more countries"]}]],\
"{amounts} тыс.":[["amounts"],"K"],\
"Работодатель открыл текст вакансии не всем соискателям — прочитайте его на площадке.":["The employer hasn’t made this job’s text visible to all candidates. Read it on the job site."],\
"Процента нет: {caption}":["No match percentage: ",["caption"]],\
"Совпадение {percent} %, по {total} требованиям":[["percent"],"% match across ",["total"]," requirements"],\
"Совпадение считается":["Calculating your match"],\
"Не удалось определить язык письма. Выберите его вручную.":["Couldn’t detect the letter’s language. Choose it manually."],\
"Не удалось сохранить снимок письма.":["Couldn’t save the cover letter snapshot."],\
"Не удалось загрузить пути.":["Couldn’t load the paths."],\
"Не удалось подготовить письмо.":["Couldn’t prepare the cover letter."],\
"DOCX повреждён или не является документом Word.":["This DOCX is damaged or isn’t a Word document."],\
"В DOCX не найден основной текст документа.":["This DOCX has no main text."],\
"В DOCX не найден читаемый текст.":["This DOCX has no readable text."],\
"Для этого формата нет текстового извлечения.":["Text can’t be extracted from this format."],\
"PDF больше {limit} МБ. Сохраните более компактную копию.":["This PDF is over ",["limit"]," MB. Save a smaller copy."],\
"В PDF больше 40 страниц. Выберите именно резюме.":["This PDF has more than 40 pages. Choose the resume itself."],\
"В PDF слишком мало читаемого текста. Используйте PDF с текстовым слоем или запасной ввод.":["This PDF has too little readable text. Use a PDF with selectable text or enter it by hand."],\
"Выберите PDF-файл.":["Choose a PDF file."],\
"Исходный файл не был принят как полное резюме.":["The original file wasn’t accepted as a full resume."],\
"с нераспознанным содержимым":["with unrecognized content"],\
"Структуру PDF не удалось надёжно прочитать. Нужен другой файл или ручная проверка.":["Couldn’t reliably read this PDF’s structure. Use another file or check it by hand."],\
"Частичный текст не был принят как полное резюме.":["Partial text wasn’t accepted as a full resume."],\
"Часть PDF читается, но для страниц {pageList} нужен OCR. ":["Part of this PDF is readable, but pages ",["pageList"]," need OCR. "],\
"Это скан: нужен OCR для страниц {pageList}. ":["This is a scan: pages ",["pageList"]," need OCR. "],\
"Выберите файл PDF или DOCX.":["Choose a PDF or DOCX file."],\
"Файл больше 10 МБ. Выберите файл меньшего размера.":["This file is over 10 MB. Choose a smaller one."]\
}')as Messages;
