/*eslint-disable*/import type{Messages}from"@lingui/core";export const messages=JSON.parse('{\
"{time} по Москве":[["time"]," Moskauer Zeit"],\
"Вход в приложение OpenQareer":["Anmeldung in der OpenQareer-App"],\
"Вход и безопасность":["Anmeldung und Sicherheit"],\
"Выполнен вход в ваш аккаунт OpenQareer: «{device}», {when}.":["Anmeldung bei Ihrem OpenQareer-Konto: „",["device"],"“, ",["when"],"."],\
"Если это были не вы, завершите эту сессию в «Вход и безопасность» и смените пароль.":["Falls Sie das nicht waren, beenden Sie diese Sitzung unter „Anmeldung und Sicherheit“ und ändern Sie Ihr Passwort."],\
"Здравствуйте, {name}!":["Guten Tag, ",["name"],","],\
"Здравствуйте!":["Guten Tag,"],\
"Адрес уже подтверждён. Войдите в кабинет.":["Diese Adresse ist bereits bestätigt. Melden Sie sich in Ihrem Konto an."],\
"Временные и одноразовые почтовые ящики не поддерживаются. Пожалуйста, укажите постоянный рабочий или личный email.":["Temporäre Wegwerf-E-Mail-Adressen werden nicht unterstützt. Bitte verwenden Sie eine dauerhafte berufliche oder private E-Mail-Adresse."],\
"Для смены email потребуется отдельное подтверждение нового адреса.":["Für die Änderung Ihrer E-Mail-Adresse muss die neue Adresse bestätigt werden."],\
"Код не подходит. Проверьте письмо и попробуйте ещё раз.":["Der Code stimmt nicht. Prüfen Sie die E-Mail und versuchen Sie es erneut."],\
"Лимит отправки кода исчерпан. Попробуйте позже.":["Sie haben das Limit für Code-Anfragen erreicht. Versuchen Sie es später erneut."],\
"Не удалось отправить письмо с кодом. Попробуйте ещё раз.":["Die E-Mail mit dem Code konnte nicht gesendet werden. Versuchen Sie es erneut."],\
"Повторно отправить код можно через {seconds} с.":["Einen weiteren Code können Sie in ",["seconds"]," s anfordern."],\
"Попытки закончились. Отправьте новый код.":["Keine Versuche mehr übrig. Fordern Sie einen neuen Code an."],\
"Срок действия кода закончился. Отправьте новый код.":["Der Code ist abgelaufen. Fordern Sie einen neuen an."],\
"У этого адреса почта не принимается. Проверьте домен после @.":["Diese Adresse nimmt keine E-Mails an. Prüfen Sie den Teil nach dem @."],\
"Введите email адрес.":["Geben Sie eine E-Mail-Adresse ein."],\
"Некорректный формат email адреса.":["Diese E-Mail-Adresse ist ungültig."],\
"Политика обработки персональных данных":["Datenschutzerklärung"],\
"Ваш код подтверждения: {code}. Он действует 15 минут. Если это были не вы, проигнорируйте письмо.":["Ihr Bestätigungscode lautet ",["code"],". Er ist 15 Minuten gültig. Falls Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail."],\
"Код подтверждения email — OpenQareer":["Ihr Bestätigungscode für OpenQareer"],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID на устройстве «{device}».":["Ihrem OpenQareer-Konto wurde die Anmeldung mit Touch ID / Face ID auf dem Gerät „",["device"],"“ hinzugefügt."],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID.":["Ihrem OpenQareer-Konto wurde die Anmeldung mit Touch ID / Face ID hinzugefügt."],\
"Добавлен вход по Touch ID / Face ID — OpenQareer":["Anmeldung mit Touch ID / Face ID hinzugefügt – OpenQareer"],\
"Если это были не вы, смените пароль: при сбросе пароля все ключи входа удаляются.":["Falls Sie das nicht waren, ändern Sie Ihr Passwort. Beim Zurücksetzen des Passworts werden alle Passkeys gelöscht."],\
"Если вы не запрашивали сброс, ничего делать не нужно.":["Falls Sie kein neues Passwort angefordert haben, müssen Sie nichts tun."],\
"Задать новый пароль":["Neues Passwort festlegen"],\
"Мы получили запрос на сброс пароля. Ссылка действует один час и сработает только один раз.":["Wir haben eine Anfrage zum Zurücksetzen Ihres Passworts erhalten. Der Link ist eine Stunde gültig und funktioniert nur einmal."],\
"Сброс пароля":["Passwort zurücksetzen"],\
"Сброс пароля — OpenQareer":["Passwort für OpenQareer zurücksetzen"],\
"Автопродление можно отключить в OpenQareer в разделе «Подписка и оплата». При отмене доступ останется до конца оплаченного периода.":["Sie können die automatische Verlängerung in OpenQareer unter „Abo und Zahlung“ ausschalten. Nach der Kündigung behalten Sie den Zugang bis zum Ende des bezahlten Zeitraums."],\
"Здравствуйте.":["Guten Tag,"],\
"Списание за тариф {plan} {chargeAt}":["Zahlung für den Tarif ",["plan"]," am ",["chargeAt"]],\
"Списание за тариф {plan} запланировано на {chargeAt}. Сумма — {amount}.":["Die Zahlung für den Tarif ",["plan"]," ist für den ",["chargeAt"]," geplant. Betrag: ",["amount"],"."],\
"Автопродление пока недоступно. Оплатите тариф на месяц.":["Die automatische Verlängerung ist noch nicht verfügbar. Zahlen Sie stattdessen für einen Monat."],\
"Активная подписка не найдена.":["Kein aktives Abo gefunden."],\
"Вы уже используете этот тариф или выше.":["Sie haben diesen Tarif oder einen höheren bereits."],\
"Выберите доступный платный тариф.":["Wählen Sie einen verfügbaren kostenpflichtigen Tarif."],\
"Дождитесь подтверждения текущего платежа.":["Warten Sie, bis die aktuelle Zahlung bestätigt ist."],\
"Заказ не найден.":["Bestellung nicht gefunden."],\
"История платежей временно недоступна.":["Der Zahlungsverlauf ist vorübergehend nicht verfügbar."],\
"Не удалось создать ссылку на оплату.":["Der Zahlungslink konnte nicht erstellt werden."],\
"Нужна действующая сессия кандидата.":["Melden Sie sich in Ihrem Konto an, um fortzufahren."],\
"Оплата временно недоступна.":["Die Zahlung ist vorübergehend nicht verfügbar."],\
"Оплата не началась. Создайте новый заказ.":["Die Zahlung wurde nicht gestartet. Erstellen Sie eine neue Bestellung."],\
"Передайте корректный Idempotency-Key.":["Geben Sie einen gültigen Idempotency-Key an."],\
"Подтвердите email перед оплатой.":["Bestätigen Sie Ihre E-Mail-Adresse vor der Zahlung."],\
"Пробный Pro временно недоступен. Попробуйте позже.":["Das Pro-Probeabo ist vorübergehend nicht verfügbar. Versuchen Sie es später erneut."],\
"Пробный период больше не предоставляется":["Die Testphase wird nicht mehr angeboten"],\
"Проверьте номер заказа.":["Prüfen Sie die Bestellnummer."],\
"Проверьте параметры списка чеков.":["Prüfen Sie die Parameter der Belegliste."],\
"Создание ссылки на оплату ещё выполняется.":["Der Zahlungslink wird noch erstellt."],\
"Состояние оплаты временно недоступно.":["Der Zahlungsstatus ist vorübergehend nicht verfügbar."],\
"Управление подпиской временно недоступно.":["Die Abo-Verwaltung ist vorübergehend nicht verfügbar."],\
"Управление тарифом временно недоступно.":["Die Tarifverwaltung ist vorübergehend nicht verfügbar."],\
"Цена изменилась. Проверьте новую и нажмите ещё раз.":["Der Preis hat sich geändert. Prüfen Sie den neuen Preis und klicken Sie noch einmal."],\
"Этот ключ уже использован для другого тарифа.":["Dieser Schlüssel wurde bereits für einen anderen Tarif verwendet."],\
"Оплата тарифа {plan}":["Zahlung für den Tarif ",["plan"]],\
"{feature}: доступно на тарифе {plan} и выше.":[["feature"],": ab dem Tarif ",["plan"]," verfügbar."],\
"Адаптация на новом месте":["Einarbeitung in der neuen Stelle"],\
"Ведение аккаунта и оптимизация профиля LinkedIn":["LinkedIn-Profil und Kontoführung"],\
"Вопросы к собеседованиям":["Fragen für Vorstellungsgespräche"],\
"Помощь в торге по офферу":["Hilfe bei Angebotsverhandlungen"],\
"Проверка навыков":["Fähigkeiten prüfen"],\
"Разбор прохождения интервью":["Auswertung des Interviews"],\
"Хочу в компанию: поиск связей для рекомендаций":["Wunschfirmen: Kontakte finden, die Sie empfehlen können"],\
"Цели и KPI в карьерном дневнике":["Ziele und KPIs in Ihrem Karrieretagebuch"],\
"{label} не входят в ваш тариф.":[["label"],": nicht in Ihrem Tarif enthalten."],\
"{label}: без лимита.":[["label"],": unbegrenzt."],\
"{label}: квота месяца исчерпана ({limit}).":[["label"],": Monatslimit erreicht (",["limit"],")."],\
"Автоотклики":["Auto-Bewerbungen"],\
"Больше — на тарифе {plan}.":["Mehr gibt es im Tarif ",["plan"],"."],\
"Диалоги консультанта":["Gespräche mit dem KI-Coach"],\
"Отклики с резюме и письмом":["Bewerbungen mit Lebenslauf und Anschreiben"],\
"Тренировки интервью":["Interview-Übungen"],\
"Черновики LinkedIn":["LinkedIn-Entwürfe"],\
"Действия требуют обязательного подтверждения кандидатом":["Aktionen erfordern Ihre ausdrückliche Bestätigung."],\
"Исполнитель действий не подключён к сессии на этом устройстве. Действия не запускались.":["Der Aktionsausführer ist in dieser Sitzung auf diesem Gerät nicht verbunden. Es wurden keine Aktionen gestartet."],\
"Подключите свою сессию {platform} в приложении для компьютера.":["Verbinden Sie Ihre ",["platform"],"-Sitzung in der Desktop-App."],\
"Сессия площадки не совпадает с аккаунтом кандидата.":["Die Sitzung beim Jobportal gehört nicht zu Ihrem Konto."],\
"Ссылка действия должна вести на выбранную площадку по защищённому соединению.":["Der Link der Aktion muss über eine gesicherte Verbindung zum gewählten Jobportal führen."],\
"Суточный лимит действий исчерпан или сейчас действуют тихие часы.":["Das Tageslimit für Aktionen ist erreicht, oder es gelten gerade die Ruhezeiten."],\
"Требуется согласие кандидата на действия от его имени (actions_on_behalf)":["Ihre Einwilligung zu Aktionen in Ihrem Namen ist erforderlich (actions_on_behalf)."],\
"Вернуть прежний статус можно до конца дня, в который вы его сменили.":["Eine Statusänderung können Sie bis zum Ende des Tages rückgängig machen, an dem Sie sie vorgenommen haben."],\
"Этот статус уже выбран.":["Dieser Status ist bereits ausgewählt."],\
"Навыки: {skills}":["Fähigkeiten: ",["skills"]],\
"по настоящее время":["heute"],\
"Целевая роль: {role}":["Zielposition: ",["role"]],\
"Сначала добавьте в профиль опыт.":["Fügen Sie Ihrem Profil zuerst Berufserfahrung hinzu."],\
"Фото из LinkedIn нет.":["Auf LinkedIn gibt es kein Foto."],\
"Отменить ответ можно до конца дня, в который вы ответили.":["Eine Antwort können Sie bis zum Ende des Tages zurücknehmen, an dem Sie sie gegeben haben."],\
"Этот вопрос уже неактуален.":["Diese Frage ist nicht mehr relevant."],\
"{sender} (через OpenQareer)":[["sender"]," (über OpenQareer)"],\
"Вам пришло письмо":["Sie haben eine neue E-Mail"],\
"Код для доступа к письмам":["Code für den Zugriff auf Ihre E-Mails"],\
"Код: {code}. Он действует 15 минут. Если вы его не запрашивали, никому его не сообщайте.":["Code: ",["code"],". Er ist 15 Minuten gültig. Falls Sie ihn nicht angefordert haben, geben Sie ihn an niemanden weiter."],\
"На ваш адрес {address} пришло письмо. Прочитайте его в кабинете: {url}":["An Ihre Adresse ",["address"]," ist eine E-Mail eingegangen. Lesen Sie sie in Ihrem Konto: ",["url"]],\
"Письмо от {sender} пришло на ваш адрес {address}.":["Diese E-Mail von ",["sender"]," ging an Ihre Adresse ",["address"],"."],\
"Письмо от работодателя":["E-Mail von einem Arbeitgeber"],\
"Эти вложения не пересланы, в них могут быть программы: {names}.":["Diese Anhänge wurden nicht weitergeleitet, da sie Programme enthalten können: ",["names"],"."],\
"Войти снова":["Erneut anmelden"],\
"Вход в hh.ru истёк":["Ihre hh.ru-Sitzung ist abgelaufen"],\
"Есть находки для проверки":["Funde zur Prüfung"],\
"Есть ответ работодателя":["Ein Arbeitgeber hat geantwortet"],\
"ИИ-консультант предложил правки":["Ihr KI-Coach hat Änderungen vorgeschlagen"],\
"Импорт профиля завершён":["Profilimport abgeschlossen"],\
"Как прошло интервью?":["Wie lief das Interview?"],\
"Напомнить за день":["Einen Tag vorher erinnern"],\
"Напомнить рекрутеру":["Beim Recruiter nachfassen"],\
"Новые вакансии по вашей роли":["Neue Stellen für Ihre Rolle"],\
"Ответить":["Antworten"],\
"Отклик не доставлен":["Bewerbung nicht zugestellt"],\
"Открыть комментарий":["Kommentar öffnen"],\
"Открыть отклик":["Bewerbung öffnen"],\
"Открыть письмо":["Anschreiben öffnen"],\
"Открыть подписку":["Abo öffnen"],\
"Открыть пост":["Beitrag öffnen"],\
"Открыть профиль":["Profil öffnen"],\
"Письмо ждёт одобрения":["Ein Anschreiben wartet auf Ihre Freigabe"],\
"Подписка {plan} подключена":["Abo ",["plan"]," ist aktiv"],\
"Подписка подключена":["Abo ist aktiv"],\
"Подтвердить находки":["Funde bestätigen"],\
"Пора опубликовать пост":["Zeit, Ihren Beitrag zu veröffentlichen"],\
"Пора оставить комментарий":["Zeit, einen Kommentar zu schreiben"],\
"Посмотреть правки":["Änderungen ansehen"],\
"Пост ждёт одобрения":["Ein Beitrag wartet auf Ihre Freigabe"],\
"Работодатель задал вопрос":["Der Arbeitgeber hat eine Frage gestellt"],\
"Работодатель открыл письмо":["Ein Arbeitgeber hat Ihr Anschreiben geöffnet"],\
"Разобрать":["Auswerten"],\
"Скоро интервью":["Bald ein Interview"],\
"Смотреть вакансии":["Stellen ansehen"],\
"Аудит условий и ожиданий":["Konditionen und Erwartungen prüfen"],\
"Банк":["Bank"],\
"Внедрение долгосрочных практик":["Langfristige Methoden verankern"],\
"Вопросы к первой встрече с руководителем":["Fragen für das erste Gespräch mit Ihrer Führungskraft"],\
"Встреча: {who}":["Treffen: ",["who"]],\
"Встречи один на один":["Einzelgespräche"],\
"Встречи один на один: первые 4":["Einzelgespräche: die ersten 4"],\
"Дата и время выхода, куда прийти":["Starttermin und Uhrzeit, wohin Sie kommen sollen"],\
"Диагностика процессов и метрик":["Prozesse und Kennzahlen analysieren"],\
"Документы":["Unterlagen"],\
"Доступы":["Zugänge"],\
"Есть ли согласованный штат и бюджет найма?":["Sind Stellenplan und Einstellungsbudget genehmigt?"],\
"Жильё и дорога до работы":["Wohnung und Arbeitsweg"],\
"Жильё и налоговое резидентство":["Wohnung und steuerliche Ansässigkeit"],\
"Завершить осязаемое улучшение процесса или продукта для подтверждения доверия.":["Eine sichtbare Verbesserung an einem Prozess oder Produkt abschließen, um Vertrauen aufzubauen."],\
"Закрепить утверждённые регламенты разработки, грейдирования или релизов.":["Die genehmigten Regeln für Entwicklung, Karrierestufen oder Releases dokumentieren."],\
"Закрыть дела на старой работе":["Die alte Stelle abschließen"],\
"Зарплатная карта":["Gehaltskonto"],\
"Зафиксировать критические уязвимости и узкие места в инфраструктуре или продукте.":["Kritische Schwachstellen und Engpässe in Infrastruktur oder Produkt auflisten."],\
"Защита дорожной карты":["Roadmap vorstellen"],\
"Заявление и отработка: дата последнего дня":["Kündigung und Kündigungsfrist: Ihr letzter Tag"],\
"Заявление на вычеты по НДФЛ":["Antrag auf Einkommensteuerabzüge"],\
"Знакомство с командой":["Das Team kennenlernen"],\
"Знакомство с командой и порядок работы":["Das Team kennenlernen und die Arbeitsweise verstehen"],\
"Изучить открытые архитектурные решения, релизные циклы и продукты компании.":["Öffentliche Architekturentscheidungen, Release-Zyklen und Produkte des Unternehmens durchgehen."],\
"Испытательный срок: что в нём оценивают":["Probezeit: was bewertet wird"],\
"Итоги испытательного срока":["Ergebnisse der Probezeit"],\
"Как сейчас идёт основной процесс: по шагам":["Wie der Hauptprozess heute abläuft, Schritt für Schritt"],\
"Какие решения принимаю я, а какие нужно согласовать?":["Welche Entscheidungen treffe ich selbst, und welche muss ich abstimmen?"],\
"Карта ключевых лиц":["Karte der Schlüsselpersonen"],\
"Карта рисков и технического долга":["Karte der Risiken und technischen Schulden"],\
"Когда выдадут пропуск, ноутбук и доступы":["Wann Sie Ausweis, Laptop und Zugänge erhalten"],\
"Кто и по каким критериям принимает решение по испытательному сроку, записаны ли критерии?":["Wer entscheidet über die Probezeit, nach welchen Kriterien, und sind sie schriftlich festgehalten?"],\
"Налоговое резидентство: не изменилось ли":["Steuerliche Ansässigkeit: prüfen, ob sie sich geändert hat"],\
"Обсудить прогресс со стейкхолдерами и скорректировать курс при необходимости.":["Fortschritt mit den Stakeholdern besprechen und bei Bedarf nachsteuern."],\
"Общая встреча: кто чем занят":["Teamrunde: wer macht was"],\
"Определить кадровые дефициты, перегруженные роли и потребности в найме.":["Personallücken, überlastete Rollen und Einstellungsbedarf ermitteln."],\
"Ответить другим работодателям с благодарностью":["Anderen Arbeitgebern mit Dank antworten"],\
"Оценить текущий Time-to-Market, частоту релизов и уровень инцидентов.":["Aktuelle Time-to-Market, Release-Häufigkeit und Störungsrate bewerten."],\
"Оценка команды и компетенций":["Team und Kompetenzen bewerten"],\
"Первый замер главного показателя":["Erste Messung der wichtigsten Kennzahl"],\
"Перевести автоплатежи со старой карты":["Automatische Zahlungen von der alten Karte umstellen"],\
"План первой недели":["Plan für die erste Woche"],\
"Повторять раз в 2 недели":["Alle 2 Wochen wiederholen"],\
"Подготовить драфт дорожной карты развития подразделения на 6–12 месяцев.":["Entwurf einer Roadmap für Ihren Bereich über 6–12 Monate erstellen."],\
"Почему ушёл предшественник?":["Warum ist die Vorgängerin oder der Vorgänger gegangen?"],\
"Почта, мессенджер, календарь":["E-Mail, Messenger, Kalender"],\
"Презентовать стратегию и OKR на следующий год руководству компании.":["Strategie und OKRs für das nächste Jahr der Unternehmensleitung vorstellen."],\
"Провести вводные беседы со всеми прямыми подчинёнными: боли, ожидания, сильные стороны.":["Erstgespräche mit allen direkten Mitarbeitenden führen: Probleme, Erwartungen, Stärken."],\
"Провести формальный обзор результатов 30-60-90 и зафиксировать прохождение.":["Eine formelle 30-60-90-Auswertung durchführen und das Bestehen festhalten."],\
"Промежуточный синк 60 дней":["60-Tage-Check"],\
"Пропуск и доступ в помещения":["Ausweis und Zugang zu den Räumen"],\
"Рабочие системы команды":["Die Arbeitssysteme des Teams"],\
"Реализация первой быстрой победы":["Den ersten schnellen Erfolg umsetzen"],\
"С каждым по 45 минут: что мешает, чего ждут от меня":["Je 45 Minuten mit jeder Person: was stört, was man von mir erwartet"],\
"Сверка ожиданий с руководителем":["Erwartungen mit der Führungskraft abgleichen"],\
"Серия встреч 1:1 с командой":["Einzelgespräche mit dem Team"],\
"Скрыть резюме на hh.ru":["Lebenslauf auf hh.ru ausblenden"],\
"Согласовать с нанимающим менеджером критерии успешности испытательного срока.":["Die Erfolgskriterien der Probezeit mit der einstellenden Führungskraft abstimmen."],\
"Составить предварительный список руководителей и стейкхолдеров для вводных встреч.":["Führungskräfte und Stakeholder für die ersten Gespräche auflisten."],\
"Технический и продуктовый экспресс-анализ":["Kurzanalyse von Technik und Produkt"],\
"Трудовой договор и испытательный срок":["Arbeitsvertrag und Probezeit"],\
"Уточнить приоритеты первых 30 дней и согласовать первые быстрые победы (quick wins).":["Prioritäten für die ersten 30 Tage klären und erste schnelle Erfolge (Quick Wins) abstimmen."],\
"Уточнить у HR":["HR fragen"],\
"Формирование проекта стратегии":["Strategieentwurf erarbeiten"],\
"Что в команде нельзя ломать в первый месяц?":["Was sollte ich im Team im ersten Monat nicht verändern?"],\
"Что для вас успех к 90-му дню и как он измеряется?":["Was bedeutet Erfolg am 90. Tag für Sie, und wie wird er gemessen?"],\
"Нет данных о вилке для этой роли — укажите свою":["Für diese Rolle liegt uns keine Gehaltsspanne vor. Geben Sie Ihre eigene ein."],\
"Ожидания из вашего профиля":["Gehaltserwartung aus Ihrem Profil"],\
"от {amount} {sign}":["ab ",["amount"]," ",["sign"]],\
"общий знакомый: {via}":["gemeinsamer Kontakt: ",["via"]],\
"работали вместе в «{company}»":["haben bei „",["company"],"“ zusammengearbeitet"],\
"работали вместе в «{company}», {when}":["haben bei „",["company"],"“ zusammengearbeitet, ",["when"]],\
"с {year}":["seit ",["year"]],\
"{company} задаёт вопрос":[["company"]," hat eine Frage"],\
"{company} ответил на отклик":[["company"]," hat auf Ihre Bewerbung geantwortet"],\
"{company} приглашает на интервью":[["company"]," lädt Sie zu einem Interview ein"],\
"{company} прислал оффер":[["company"]," hat ein Angebot geschickt"],\
"{company} просит заполнить анкету":[["company"]," bittet Sie, ein Formular auszufüllen"],\
"{company} прочитал отклик":[["company"]," hat Ihre Bewerbung gelesen"],\
"{company}: письмо ждёт одобрения":[["company"],": Anschreiben wartet auf Ihre Freigabe"],\
"{role} и ещё {count}":[["role"]," und ",["count"]," weitere"],\
"Вас приглашают на интервью":["Sie sind zu einem Interview eingeladen"],\
"Как прошло интервью с {company}?":["Wie lief das Interview mit ",["company"],"?"],\
"Отклик не доставлен · {company}":["Bewerbung nicht zugestellt · ",["company"]],\
"Пришёл оффер":["Angebot erhalten"],\
"Просят заполнить анкету":["Sie sollen ein Formular ausfüllen"],\
"Скоро интервью · {company}":["Bald ein Interview · ",["company"]],\
"Цифровой след: {count, plural, one {# новая находка} few {# новые находки} many {# новых находок} other {# новой находки}}":["Online-Präsenz: ",["count","plural",{"one":["#"," neuer Fund"],"other":["#"," neue Funde"]}]],\
"Цифровой след: новые находки":["Online-Präsenz: neue Funde"],\
"{lead} — на «Сегодня»":[["lead"]," unter „Heute“"],\
"Ближайшая встреча":["Nächstes Treffen"],\
"В профиль: результат":["Ins Profil: ein Ergebnis"],\
"Вакансии новой профессии":["Stellen im neuen Beruf"],\
"Вакансии новой профессии: {profession}":["Stellen im neuen Beruf: ",["profession"]],\
"Вакансии по этой роли":["Stellen für diese Rolle"],\
"Ваши отклики":["Ihre Bewerbungen"],\
"Ваши отклики и сохранённые вакансии":["Ihre Bewerbungen und gemerkten Stellen"],\
"Меню и все разделы":["Das Menü und alle Bereiche"],\
"Новое за неделю":["Neu in dieser Woche"],\
"Новые вакансии за неделю":["Neue Stellen in dieser Woche"],\
"Один вопрос о профиле":["Eine Frage zu Ihrem Profil"],\
"План 30-60-90 и цели":["30-60-90-Tage-Plan und Ziele"],\
"План на первые 90 дней":["Plan für Ihre ersten 90 Tage"],\
"Поставить автоотклики на паузу":["Auto-Bewerbungen pausieren"],\
"Почему вы меняете профессию":["Warum Sie den Beruf wechseln"],\
"Присылать подборку в своей роли раз в неделю":["Treffer für meine Rolle einmal pro Woche senden"],\
"Профиль, проверки навыков и история изменений":["Ihr Profil, Fähigkeitsprüfungen und Änderungsverlauf"],\
"Путь в профессию в «Карьере»":["Ihr Weg in den neuen Beruf, unter „Karriere“"],\
"Роли по вашему опыту":["Rollen aus Ihrer Erfahrung"],\
"Роль поиска и соседние роли — в «Карьере»":["Ihre Zielrolle und ähnliche Rollen, unter „Karriere“"],\
"Рост в роли в «Карьере»":["Wachstum in Ihrer Rolle, unter „Karriere“"],\
"С первого места на «Сегодня» уйдёт: {lead}":["Nicht mehr an erster Stelle unter „Heute“: ",["lead"]],\
"Следующее действие":["Nächster Schritt"],\
"Следующее действие по откликам и интервью":["Ihr nächster Schritt bei Bewerbungen und Interviews"],\
"Сравнение ролей и проверка навыков — в «Карьере»":["Rollen vergleichen und Fähigkeiten prüfen, unter „Karriere“"],\
"Цена вашей роли на рынке — в «Карьере»":["Was Ihre Rolle am Markt zahlt, unter „Karriere“"],\
"Что подходит и чего не хватает":["Was passt und was fehlt"],\
"{count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," Person"],"other":["#"," Personen"]}]],\
"{line}, цель — {target}":[["line"],", Ziel: ",["target"]],\
"{title} отстаёт от плана":[["title"]," liegt hinter dem Plan"],\
"{title}: за первые 90 дней — {results}.":[["title"],". In meinen ersten 90 Tagen: ",["results"],"."],\
"30 минут на этой неделе?":["Haben Sie diese Woche 30 Minuten Zeit?"],\
"Без встречи — {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," Person"],"other":["#"," Personen"]}]," noch nicht getroffen"],\
"Встречи с {met} из {total, plural, one {# человека} few {# человек} many {# человек} other {# человека}}":["Getroffen: ",["met"]," von ",["total","plural",{"one":["#"," Person"],"other":["#"," Personen"]}]],\
"За 90 дней {done} из {total} целей достигнуто, {behind} в работе.":["In 90 Tagen wurden ",["done"]," von ",["total"]," Zielen erreicht, ",["behind"]," sind in Arbeit."],\
"За 90 дней {done} из {total} целей достигнуто.":["In 90 Tagen wurden ",["done"]," von ",["total"]," Zielen erreicht."],\
"Задачи первого месяца: {done} из {total}":["Aufgaben im ersten Monat: ",["done"]," von ",["total"]],\
"задачи: {done} из {total}":["Aufgaben: ",["done"]," von ",["total"]],\
"замеров нет":["keine Messungen"],\
"Как вы оцениваете мой старт?":["Wie beurteilen Sie meinen Start?"],\
"Команда":["Team"],\
"Не закрыто задач первого месяца — {count}":[["count"]," Aufgaben aus dem ersten Monat noch offen"],\
"Нужен ваш совет: {signal}.":["Ich hätte gern Ihren Rat dazu: ",["signal"],"."],\
"План":["Plan"],\
"Подвожу итоги первого месяца: {facts}.":["So stehe ich nach meinem ersten Monat da: ",["facts"],"."],\
"Прошу зафиксировать критерии итоговой оценки и обсудить ожидания на следующий квартал.":["Ich möchte die Kriterien für meine Abschlussbeurteilung festlegen und die Erwartungen für das nächste Quartal besprechen."],\
"Результат":["Ergebnis"],\
"с {from} до {to}":["von ",["from"]," bis ",["to"]],\
"Внести замер":["Messung eintragen"],\
"Разобрать, что мешает":["Herausfinden, was im Weg steht"],\
"Сделать следующий шаг":["Nächsten Schritt gehen"],\
"Правка готова ниже: в профиль она встанет после «Применить».":["Die Änderung steht unten bereit: Nach „Anwenden“ wird sie ins Profil übernommen."],\
"Сам профиль я не меняю: поправьте запись в «Профиле».":["Ich ändere das Profil nicht selbst: Bitte korrigieren Sie den Eintrag unter „Profil“."],\
"YouTube не ответил, проверьте снова позже":["YouTube hat nicht geantwortet. Prüfen Sie später erneut"],\
"В последнюю проверку не входил":["War nicht Teil der letzten Prüfung"],\
"Нет ника или ссылки на канал":["Kein Nutzername oder Kanallink"],\
"{field}: «{value}»":[["field"],": ",["value"]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["total","plural",{"one":["#"," Fund"],"other":["#"," Funde"]}]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, {toRemove} стоит убрать":[["total","plural",{"one":["#"," Fund"],"other":["#"," Funde"]}],", ",["toRemove"]," sollten Sie entfernen"],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, ничего рискового":[["total","plural",{"one":["#"," Fund"],"other":["#"," Funde"]}],", nichts Riskantes"],\
"база контактов показывает вашу почту или телефон":["eine Kontaktdatenbank zeigt Ihre E-Mail-Adresse oder Telefonnummer"],\
"в открытом коде виден ключ доступа":["in öffentlichem Code ist ein Zugangsschlüssel sichtbar"],\
"В профиль":["Ins Profil"],\
"в файле остались служебные данные":["die Datei enthält noch versteckte Daten"],\
"Ваша почта":["Ihre E-Mail"],\
"заброшенный профиль ещё открыт":["ein verwaistes Profil ist noch öffentlich"],\
"Закрыть аккаунты":["Konten schließen"],\
"Ключ доступа в открытом коде":["Zugangsschlüssel in öffentlichem Code"],\
"Находка":["Fund"],\
"Ничего рискового":["Nichts Riskantes"],\
"подтверждает ваш опыт":["belegt Ihre Erfahrung"],\
"Попросить исправить":["Um Korrektur bitten"],\
"Почта и телефон в базе контактов":["E-Mail und Telefon in einer Kontaktdatenbank"],\
"Почта или телефон":["E-Mail oder Telefon"],\
"Проверить":["Prüfen"],\
"расходится с резюме":["weicht vom Lebenslauf ab"],\
"Расхождение с резюме":["Weicht vom Lebenslauf ab"],\
"Скрыть":["Ausblenden"],\
"Служебные данные файла":["Versteckte Dateidaten"],\
"совпадение по имени не подтверждено":["Der Name stimmt überein, aber das sind womöglich nicht Sie"],\
"старая копия страницы ещё открыта":["eine alte Kopie der Seite ist noch öffentlich"],\
"старые аккаунты на эту почту ещё открыты":["alte Konten mit dieser E-Mail-Adresse sind noch offen"],\
"страницу находят по нику, чья она — неизвестно":["über den Nutzernamen gefunden, Besitzer unbekannt"],\
"Это не моё":["Nicht von mir"],\
"Адрес найден в записи об утечке; пароль не передавался.":["Diese E-Mail-Adresse taucht in einem Datenleck auf. Das Passwort wurde nicht preisgegeben."],\
"Архивная копия профиля":["Archivierte Kopie eines Profils"],\
"В архиве найден снимок от {date}.":["Das Archiv enthält eine Kopie vom ",["date"],"."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}), дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["Das Dokument enthält Kommentare des Prüfers ",["name"]," (Initialen: ",["initials"],"), Datum: ",["date"],". Sie verraten, wer an einer internen Prüfung beteiligt war. Risiko: mittel."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}). Это раскрывает участников внутренней рецензии. Риск: средний.":["Das Dokument enthält Kommentare des Prüfers ",["name"]," (Initialen: ",["initials"],"). Sie verraten, wer an einer internen Prüfung beteiligt war. Risiko: mittel."],\
"В документе найдены комментарии рецензента «{name}», дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["Das Dokument enthält Kommentare des Prüfers ",["name"],", Datum: ",["date"],". Sie verraten, wer an einer internen Prüfung beteiligt war. Risiko: mittel."],\
"В документе найдены комментарии рецензента «{name}». Это раскрывает участников внутренней рецензии. Риск: средний.":["Das Dokument enthält Kommentare des Prüfers ",["name"],". Sie verraten, wer an einer internen Prüfung beteiligt war. Risiko: mittel."],\
"В корне репозитория «{repo}» обнаружен файл окружения: {file}. Публикация .env файлов создаёт прямую угрозу компрометации конфигурации. Риск: критический.":["Im Stammverzeichnis des Repositorys ",["repo"]," liegt eine Umgebungsdatei: ",["file"],". Wer .env-Dateien veröffentlicht, gefährdet seine Konfiguration. Risiko: kritisch."],\
"В репозитории «{repo}» найден {what} в {file}, строка {line}. Риск: {risk}.":["Im Repository ",["repo"],": ",["what"]," in ",["file"],", Zeile ",["line"],". Risiko: ",["risk"],"."],\
"В файле найден внутренний путь к файловой системе: «{path}». Это раскрывает структуру каталогов и имя пользователя. Риск: средний.":["Die Datei enthält einen internen Dateipfad: ",["path"],". Er verrät die Ordnerstruktur und den Benutzernamen. Risiko: mittel."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}, высота {altitude}м. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["Die Datei enthält genaue GPS-Koordinaten: Breitengrad ",["latitude"],", Längengrad ",["longitude"],", Höhe ",["altitude"]," m. Sie verraten, wo das Foto aufgenommen wurde (Wohnung, Büro). Risiko: hoch."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["Die Datei enthält genaue GPS-Koordinaten: Breitengrad ",["latitude"],", Längengrad ",["longitude"],". Sie verraten, wo das Foto aufgenommen wurde (Wohnung, Büro). Risiko: hoch."],\
"В файле содержится история правок ({parts}). Рекрутёр сможет проследить процесс подготовки документа. Риск: средний.":["Die Datei enthält ihren Bearbeitungsverlauf (",["parts"],"). Recruiter können nachvollziehen, wie das Dokument entstanden ist. Risiko: mittel."],\
"В файле указан автор: «{author}». Рекрутёр увидит реальное имя создателя в свойствах файла. Риск: средний.":["Die Datei nennt ihren Autor: ",["author"],". Recruiter sehen in den Dateieigenschaften, wer sie erstellt hat. Risiko: mittel."],\
"В файле указана компания: «{company}». Рекрутёр увидит корпоративную принадлежность или лицензиата. Риск: высокий.":["Die Datei nennt ein Unternehmen: ",["company"],". Recruiter sehen, zu welchem Unternehmen sie oder ihre Lizenz gehört. Risiko: hoch."],\
"В файле указана программа создания: «{app}». Риск: низкий.":["Die Datei nennt das Programm, mit dem sie erstellt wurde: ",["app"],". Risiko: niedrig."],\
"внутренний корпоративный домен":["interne Unternehmensdomain"],\
"высокий":["hoch"],\
"Дата окончания: {company}":["Enddatum: ",["company"]],\
"Добавить пояснение о перерыве в работе (обучение, саббатикал, пет-проекты)":["Die Pause erklären (Studium, Sabbatical, eigene Projekte)"],\
"Должность и грейд: {company}":["Position und Karrierestufe: ",["company"]],\
"изменён: {date}":["geändert: ",["date"]],\
"История правок: редакция документа":["Bearbeitungsverlauf: Dokumentversion"],\
"История правок: рецензент":["Bearbeitungsverlauf: Prüfer"],\
"Канал YouTube":["YouTube-Kanal"],\
"Канал YouTube {name}":["YouTube-Kanal ",["name"]],\
"Канал по вашей ссылке существует.":["Der Kanal unter Ihrem Link existiert."],\
"Канал с вашим ником существует.":["Ein Kanal mit Ihrem Nutzernamen existiert."],\
"ключ AWS":["AWS-Schlüssel"],\
"критический":["kritisch"],\
"Метаданные документа: автор":["Dokumentmetadaten: Autor"],\
"Метаданные документа: локальный путь к файлу":["Dokumentmetadaten: lokaler Dateipfad"],\
"Метаданные документа: организация/компания":["Dokumentmetadaten: Organisation oder Unternehmen"],\
"Метаданные документа: программное обеспечение":["Dokumentmetadaten: Software"],\
"Метаданные изображения: геолокация (GPS)":["Bildmetadaten: Standort (GPS)"],\
"Наложение с {start} по {end}":["Überschneidung vom ",["start"]," bis ",["end"]],\
"Обнаружен секрет в публичном коде: {what}":["Geheimnis in öffentlichem Code gefunden: ",["what"]],\
"Обнаружен файл переменных окружения: .env":["Umgebungsdatei gefunden: .env"],\
"Открытая страница найдена по нику.":["Öffentliche Seite über den Nutzernamen gefunden."],\
"Параллельная занятость: {before} и {after}":["Parallele Tätigkeiten: ",["before"]," und ",["after"]],\
"Параллельные роли":["Parallele Rollen"],\
"Перерыв более 6 месяцев":["Pause von mehr als 6 Monaten"],\
"приватный криптографический ключ":["privater kryptografischer Schlüssel"],\
"Разрыв в стаже: {before} -> {after}":["Lücke im Werdegang: ",["before"]," -> ",["after"]],\
"ревизия: {number}":["Version: ",["number"]],\
"ревизия: {number}, {rest}":["Version: ",["number"],", ",["rest"]],\
"редактор: «{first}», {rest}":["Bearbeiter: ",["first"],", ",["rest"]],\
"редактор: «{name}»":["Bearbeiter: ",["name"]],\
"секретный ключ API (sk-*)":["geheimer API-Schlüssel (sk-*)"],\
"Синхронизировать дату окончания работы в {platform} с основным резюме":["Enddatum bei ",["platform"]," an Ihren Haupt-Lebenslauf angleichen"],\
"Совпадение по имени не подтверждено; проверьте открытую страницу.":["Der Name stimmt überein, aber das sind womöglich nicht Sie. Prüfen Sie die öffentliche Seite."],\
"создан: {date}":["erstellt: ",["date"]],\
"создан: {date}, {rest}":["erstellt: ",["date"],", ",["rest"]],\
"Страница с вашим ником существует.":["Eine Seite mit Ihrem Nutzernamen existiert."],\
"токен GitHub":["GitHub-Token"],\
"токен Slack":["Slack-Token"],\
"Указать формат занятости (совместительство, парт-тайм, консультации)":["Die Beschäftigungsart angeben (Nebentätigkeit, Teilzeit, Beratung)"],\
"Уточнить формулировку должности и грейда в профиле {platform}":["Position und Karrierestufe in Ihrem ",["platform"],"-Profil klarstellen"],\
"выполнено {done} из {total, plural, one {# задачи} other {# задач}}":[["done"]," von ",["total","plural",{"one":["#"," Aufgabe"],"other":["#"," Aufgaben"]}]," erledigt"],\
"Дневник, {day}":["Tagebuch, ",["day"]],\
"до {day}":["bis ",["day"]],\
"из плана 30-60-90":["aus Ihrem 30-60-90-Plan"],\
"План 90 дней":["90-Tage-Plan"],\
"План 90 дней закрыт":["90-Tage-Plan abgeschlossen"],\
"срок прошёл {day}":["war fällig am ",["day"]],\
"цель в дневнике от {day}":["Ziel aus dem Tagebuch vom ",["day"]],\
"В истории «{title}» опишите ситуацию, задачу, личные действия и проверяемый результат.":["Beschreiben Sie für Ihre Geschichte „",["title"],"“ die Situation, die Aufgabe, Ihre eigenen Handlungen und ein prüfbares Ergebnis."],\
"Выбор и компромисс объяснены.":["Wahl und Kompromiss sind erklärt."],\
"Для вакансии «{vacancy}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Entwerfen Sie für die Stelle „",["vacancy"],"“ mit ",["skill"]," einen Benachrichtigungsdienst mit erneuter Zustellung und Schutz vor Duplikaten."],\
"Для вакансии «{vacancy}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Entwerfen Sie für die Stelle „",["vacancy"],"“ einen Benachrichtigungsdienst mit erneuter Zustellung und Schutz vor Duplikaten."],\
"Для роли «{role}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Entwerfen Sie für die Rolle „",["role"],"“ mit ",["skill"]," einen Benachrichtigungsdienst mit erneuter Zustellung und Schutz vor Duplikaten."],\
"Для роли «{role}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Entwerfen Sie für die Rolle „",["role"],"“ einen Benachrichtigungsdienst mit erneuter Zustellung und Schutz vor Duplikaten."],\
"Добавьте наблюдаемый результат.":["Ergänzen Sie ein Ergebnis, das andere sehen konnten."],\
"Добавьте отказоустойчивость и мониторинг.":["Ergänzen Sie Ausfallsicherheit und Monitoring."],\
"Добавьте показатели и риски.":["Ergänzen Sie Kennzahlen und Risiken."],\
"Задача и критерий успеха обозначены.":["Aufgabe und Erfolgskriterium sind benannt."],\
"Компоненты решения обозначены.":["Die Komponenten sind benannt."],\
"Контекст ситуации описан.":["Der Kontext der Situation ist beschrieben."],\
"Контроль результата учтён.":["Die Ergebniskontrolle ist berücksichtigt."],\
"Личные действия описаны конкретно.":["Ihre eigenen Handlungen sind konkret beschrieben."],\
"Назовите границы компонентов и потоки данных.":["Nennen Sie die Grenzen der Komponenten und die Datenflüsse."],\
"Назовите этапы и ответственных.":["Nennen Sie die Phasen und die Verantwortlichen."],\
"Начните с требований и ограничений.":["Beginnen Sie mit den Anforderungen und Rahmenbedingungen."],\
"Не выделены ваши действия.":["Ihre eigenen Handlungen treten nicht hervor."],\
"Не обозначена задача.":["Die Aufgabe ist nicht benannt."],\
"Не объяснён выбор.":["Die Wahl ist nicht erklärt."],\
"Не описан контекст ситуации.":["Der Kontext der Situation ist nicht beschrieben."],\
"Не описано решение.":["Die Lösung ist nicht beschrieben."],\
"Не описаны компоненты решения.":["Die Komponenten sind nicht beschrieben."],\
"Не рассмотрена эксплуатация.":["Der Betrieb ist nicht berücksichtigt."],\
"Не сказано, как проверить результат.":["Die Antwort sagt nicht, wie das Ergebnis geprüft wird."],\
"Не указан результат.":["Das Ergebnis fehlt."],\
"Не уточнены требования.":["Die Anforderungen sind nicht geklärt."],\
"Не уточнены цели.":["Die Ziele sind nicht geklärt."],\
"Расскажите о профессиональной ситуации, где вы решили сложную задачу. Опишите ситуацию, цель, свои действия и результат из собственного опыта.":["Erzählen Sie von einer Situation bei der Arbeit, in der Sie ein schwieriges Problem gelöst haben. Beschreiben Sie aus eigener Erfahrung die Situation, das Ziel, Ihre Handlungen und das Ergebnis."],\
"Результат описан.":["Das Ergebnis ist beschrieben."],\
"Решение описано по шагам.":["Die Lösung ist Schritt für Schritt beschrieben."],\
"Сравните выбранный вариант с альтернативой.":["Vergleichen Sie Ihre Wahl mit einer Alternative."],\
"Требования и ограничения названы.":["Anforderungen und Rahmenbedingungen sind benannt."],\
"Указан числовой результат.":["Das Ergebnis enthält eine Zahl."],\
"Уточните ваш личный вклад.":["Beschreiben Sie Ihren persönlichen Beitrag genauer."],\
"Уточните контекст и ограничения.":["Beschreiben Sie Kontext und Rahmenbedingungen genauer."],\
"Уточните объём и ограничения.":["Klären Sie Umfang und Rahmenbedingungen."],\
"Уточните ограничения и обоснуйте выбранный подход.":["Klären Sie die Rahmenbedingungen und begründen Sie, warum Sie diesen Ansatz gewählt haben."],\
"Уточните сроки и ограничения.":["Klären Sie Fristen und Rahmenbedingungen."],\
"Уточните цель и критерий успеха.":["Klären Sie Ziel und Erfolgskriterium."],\
"Цели и ограничения названы.":["Ziele und Rahmenbedingungen sind benannt."],\
"Эксплуатация учтена.":["Der Betrieb ist berücksichtigt."],\
"Из раздела «Языки» вашего профиля":["Aus dem Abschnitt „Sprachen“ in Ihrem Profil"],\
"дата проверки":["Prüfdatum"],\
"источник":["Quelle"],\
"Навык {name}":["Fähigkeit: ",["name"]],\
"Навык {name} — {details}":["Fähigkeit: ",["name"],", ",["details"]],\
"начало":["Beginn"],\
"окончание":["Ende"],\
"проверкой":["durch Prüfung"],\
"статус":["Status"],\
"уровень":["Stufe"],\
"уровень {level}":["Stufe ",["level"]],\
"{amounts} ₽":[["amounts"]," ₽"],\
"без фото":["kein Foto"],\
"Возврат прежнего статуса":["Vorheriger Status wiederhergestellt"],\
"Доход сейчас":["Aktuelles Einkommen"],\
"Не подтверждено вами":["Von Ihnen nicht bestätigt"],\
"новое фото":["neues Foto"],\
"Ожидания по доходу":["Erwartetes Einkommen"],\
"подтверждён":["bestätigt"],\
"Подтверждено вами":["Von Ihnen bestätigt"],\
"прежнее фото":["früheres Foto"],\
"Пример из опыта":["Beispiel aus Ihrer Erfahrung"],\
"Профиль":["Profil"],\
"Статус":["Status"],\
"фото":["Foto"],\
"фото из LinkedIn":["Foto von LinkedIn"],\
"Фото профиля":["Profilfoto"],\
"Подойдёт фото в JPEG или PNG.":["Nutzen Sie ein JPEG- oder PNG-Foto."],\
"Файл не открылся как фото.":["Diese Datei ließ sich nicht als Foto öffnen."],\
"Фото больше 5 МБ.":["Das Foto ist größer als 5 MB."],\
"Фото меньше 64 пикселей по стороне.":["Das Foto ist an einer Seite kleiner als 64 Pixel."],\
"Фото слишком большое: уменьшите его до 1400 пикселей по стороне.":["Das Foto ist zu groß. Verkleinern Sie es auf 1400 Pixel an der längeren Seite."],\
"Из контактов вашего профиля":["Aus den Kontaktdaten in Ihrem Profil"],\
"Из условий поиска в вашем профиле":["Aus den Suchkriterien in Ihrem Profil"],\
"Если предложенный текст не подходит, рядом есть «Другой вариант».":["Passt der Vorschlag nicht, finden Sie daneben „Andere Version“."],\
"Она встанет в резюме после «Применить».":["Sie wird nach „Anwenden“ in den Lebenslauf übernommen."],\
"{amounts} тыс. {code}":[["amounts"]," Tsd. ",["code"]],\
"{amounts} тыс. ₽":[["amounts"]," Tsd. ₽"],\
"{count} выше {sum}":[["count"]," über ",["sum"]],\
"{sign}{amounts} тыс.":[["sign"],["amounts"]," Tsd."],\
"выше {sum}":["über ",["sum"]],\
"Вакансия «{vacancy}» не относится к вашим ролям; кейсы по вакансиям выбранной роли «{selected}».":[["vacancy"]," gehört nicht zu Ihren Rollen, daher stammen die Fälle aus Stellen für Ihre gewählte Rolle, ",["selected"],"."],\
"Какие ограничения, команда или решение повлияли на этот результат?":["Welche Rahmenbedingungen, welches Team oder welche Entscheidung haben dieses Ergebnis geprägt?"],\
"Какой результат вашей работы можно подтвердить наблюдаемым фактом или показателем?":["Welches Ergebnis Ihrer Arbeit können Sie mit einer Tatsache oder einer Zahl belegen?"],\
"Какую часть работы в этой роли вы брали на себя?":["Welchen Teil der Arbeit haben Sie in dieser Rolle übernommen?"],\
"Кейс пропущен. Навык остался непроверенным; это не означает отсутствия опыта.":["Sie haben diesen Fall übersprungen, daher ist die Fähigkeit noch nicht geprüft. Das heißt nicht, dass Ihnen die Erfahrung fehlt."],\
"Кейсы по вакансиям роли «{role}» из ваших гипотез; результат относится к выбранной роли «{selected}».":["Die Fälle stammen aus Stellen für ",["role"],", eine andere Rolle auf Ihrer Liste. Das Ergebnis zählt für Ihre gewählte Rolle, ",["selected"],"."],\
"Мало данных по {skill}: навык есть в {count} из нужных {needed} вакансий роли.":["Zu wenige Daten zu ",["skill"],": ",["count"]," Stellen für diese Rolle nennen sie, nötig sind ",["needed"],"."],\
"Навык ещё не проверен.":["Diese Fähigkeit ist noch nicht geprüft."],\
"Расскажите о практической ситуации, в которой вы применяли «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Beschreiben Sie eine reale Situation, in der Sie diese Fähigkeit eingesetzt haben: ",["skill"],". Wie haben Sie entschieden, was zu tun ist, mit den Risiken umgegangen und das Ergebnis geprüft?"],\
"Расскажите о практической ситуации, в которой вы применяли требование «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Beschreiben Sie eine reale Situation, in der Sie diese Anforderung erfüllt haben: ",["skill"],". Wie haben Sie entschieden, was zu tun ist, mit den Risiken umgegangen und das Ergebnis geprüft?"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} {role}":[["count","plural",{"one":["#"," neue Stelle"],"other":["#"," neue Stellen"]}]," für ",["role"]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашей роли":[["count","plural",{"one":["#"," neue Stelle"],"other":["#"," neue Stellen"]}]," für Ihre Rolle"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашим ролям":[["count","plural",{"one":["#"," neue Stelle"],"other":["#"," neue Stellen"]}]," für Ihre Rollen"],\
"{source}, курс ЦБ на {date}":[["source"],", Wechselkurs vom ",["date"]],\
"в год":["pro Jahr"],\
"в месяц":["pro Monat"],\
"в час":["pro Stunde"],\
"Вилка вакансии {range}, {source}, {date}":["Gehaltsspanne der Stelle ",["range"],", ",["source"],", ",["date"]],\
"до {amount}":["bis ",["amount"]],\
"от {amount}":["ab ",["amount"]],\
". Верно?":[". Stimmt das?"],\
". Хотите сменить профессию?":[". Möchten Sie den Beruf wechseln?"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} за неделю, раньше {earlier}":[["count","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]," in dieser Woche, davor ",["earlier"]],\
"За 3 недели сохранили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} этого направления":["In 3 Wochen haben Sie ",["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," in diesem Bereich gemerkt"],\
"начали искать работу":["angefangen, nach einer Stelle zu suchen"],\
"Откликнулись на {count} из них":["Auf ",["count"]," davon haben Sie sich beworben"],\
"Отправили сами, не автооткликами":["Selbst gesendet, ohne Auto-Bewerbungen"],\
"Похоже, вы ":["Es sieht so aus, als hätten Sie "],\
"Пропустили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} с причиной «не та роль»":["Sie haben ",["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," als „falsche Rolle“ übersprungen"],\
"Смотрите вакансии по направлению ":["Sie sehen sich Stellen im Bereich "],\
"База данных":["Datenbank"],\
"Балансировщик":["Load Balancer"],\
"Воркер":["Worker"],\
"Клиент":["Client"],\
"Кэш":["Cache"],\
"Мониторинг":["Monitoring"],\
"Очередь":["Warteschlange"],\
"Поисковый индекс":["Suchindex"],\
"Сервис":["Dienst"],\
"Сервис {name}":["Dienst ",["name"]],\
"Хранилище":["Speicher"],\
"Шлюз API":["API-Gateway"],\
"Используйте стек из вакансии: {stack}.":["Verwenden Sie den Stack aus der Stelle: ",["stack"],"."],\
"Компоненты: {components}.":["Komponenten: ",["components"],"."],\
"Компромисс: {tradeoff}.":["Kompromiss: ",["tradeoff"],"."],\
"Контроль: показатели и риски; {operations}.":["Kontrolle: Kennzahlen und Risiken; ",["operations"],"."],\
"Начните с вопросов о нагрузке: {requirements}.":["Beginnen Sie mit Fragen zur Last: ",["requirements"],"."],\
"Начните с вопросов: {requirements}.":["Beginnen Sie mit Fragen: ",["requirements"],"."],\
"Начните с целей и ограничений.":["Beginnen Sie mit den Zielen und Rahmenbedingungen."],\
"Предложите {service} для «{vacancy}» в «{company}»: {scope}.":["Schlagen Sie ",["service"]," für die Rolle „",["vacancy"],"“ bei ",["company"]," vor: ",["scope"],"."],\
"Предложите {service} для «{vacancy}»: {scope}.":["Schlagen Sie ",["service"]," für die Rolle „",["vacancy"],"“ vor: ",["scope"],"."],\
"Решение по этапам: {components}.":["Lösung nach Phasen: ",["components"],"."],\
"Спроектируйте {service} для «{vacancy}» в «{company}»: {scope}.":["Entwerfen Sie ",["service"]," für die Rolle „",["vacancy"],"“ bei ",["company"],": ",["scope"],"."],\
"Спроектируйте {service} для «{vacancy}»: {scope}.":["Entwerfen Sie ",["service"]," für die Rolle „",["vacancy"],"“: ",["scope"],"."],\
"Требования: {requirements}; нагрузка и SLO по задержке фиксирую до выбора решения.":["Anforderungen: ",["requirements"],"; Last und Latenz-SLO lege ich fest, bevor ich eine Lösung wähle."],\
"Цели и ограничения: {requirements}.":["Ziele und Rahmenbedingungen: ",["requirements"],"."],\
"Эксплуатация: мониторинг, метрики и алерты на ошибки; {operations}.":["Betrieb: Monitoring, Metriken und Fehleralarme; ",["operations"],"."],\
"API заказов, база с журналом статусов, очередь событий для оплаты и склада":["eine Bestell-API, eine Datenbank mit Statusprotokoll, eine Ereigniswarteschlange für Zahlung und Lager"],\
"API приёма платежа, журнал операций в базе, очередь событий для банка и сверки":["eine Zahlungs-API, ein Transaktionsprotokoll in der Datenbank, eine Ereigniswarteschlange für Bank und Abgleich"],\
"API приёма, очередь по каналам, воркеры отправки, таблица статусов доставки":["eine Eingangs-API, eine Warteschlange je Kanal, Sende-Worker, eine Tabelle mit Zustellstatus"],\
"CI-конвейер, реестр образов, кластер Kubernetes, сбор метрик и логов":["eine CI-Pipeline, eine Image-Registry, ein Kubernetes-Cluster, Erfassung von Metriken und Logs"],\
"автоматический откат по алертам, резервный кластер, учёт ресурсов по командам":["automatisches Zurückrollen bei Alarmen, ein Ersatzcluster, Ressourcenverbrauch je Team erfasst"],\
"Авторизация и версии API":["Autorisierung und API-Versionen"],\
"Ассистент на LLM по базе знаний компании":["LLM-Assistent auf Basis der Wissensdatenbank des Unternehmens"],\
"ассистента на LLM по базе знаний компании":["einen LLM-Assistenten auf Basis der Wissensdatenbank des Unternehmens"],\
"большая модель точнее, но дороже и медленнее; простые вопросы отдаю малой модели":["ein großes Modell ist genauer, aber langsamer und teurer, deshalb gehen einfache Fragen an ein kleines"],\
"Быстрая витрина в пики распродаж":["Eine schnelle Storefront bei Verkaufsspitzen"],\
"Быстрый откат неудачной версии":["Schnelles Zurückrollen einer fehlerhaften Version"],\
"Быстрый первый экран на слабой сети":["Ein schneller erster Bildschirm bei schwachem Netz"],\
"быстрый первый экран, работа без сети и синхронизация изменений":["ein schneller erster Bildschirm, Offline-Arbeit und Abgleich der Änderungen"],\
"витрина читает из кэша и может показать старый остаток; при заказе остаток проверяется в базе":["die Storefront liest aus dem Cache und zeigt womöglich einen alten Bestand, deshalb wird der Bestand bei der Bestellung in der Datenbank geprüft"],\
"Возвраты и сверка с банком":["Erstattungen und Bankabgleich"],\
"Выбор решения при нехватке данных и времени":["Eine Lösung wählen, wenn Daten und Zeit knapp sind"],\
"выбрал сначала то, без чего результата не будет; альтернатива полнее, но не успеть к сроку":["Ich habe zuerst gewählt, wovon das Ergebnis abhängt; die Alternative ist umfassender, würde aber die Frist verfehlen"],\
"Выкат без простоя для десятков сервисов":["Releases ohne Ausfallzeit für Dutzende Dienste"],\
"выкат десятков сервисов без простоя, наблюдаемость и откат":["Releases für Dutzende Dienste ohne Ausfallzeit, Observability und Rollback"],\
"Выкат обновлений и мониторинг ошибок у клиентов":["Updates ausrollen und Client-Fehler überwachen"],\
"Главная задача роли: план на первый месяц":["Die Hauptaufgabe der Rolle: ein Plan für den ersten Monat"],\
"диагностика, приоритеты, роли и зоны ответственности, план по этапам":["eine Bestandsaufnahme, Prioritäten, Rollen und Verantwortlichkeiten, ein Plan nach Phasen"],\
"Допустимая задержка доставки":["Zulässige Zustellverzögerung"],\
"Допустимая задержка отчётов":["Zulässige Berichtsverzögerung"],\
"доставка «хотя бы один раз» плюс ключ дедупликации вместо дорогой «ровно один раз»":["Zustellung „mindestens einmal“ plus ein Deduplizierungsschlüssel statt der aufwendigen Zustellung „genau einmal“"],\
"Доставка push, email и SMS":["Zustellung von Push, E-Mail und SMS"],\
"доставка push, email и SMS с повторной отправкой и защитой от дублей":["Zustellung von Push, E-Mail und SMS mit Wiederholungen und Schutz vor Duplikaten"],\
"Доставка сообщений в реальном времени":["Nachrichtenzustellung in Echtzeit"],\
"ежечасная пакетная загрузка дешевле потоковой; поток только для витрин, где важны минуты":["stündliches Batch-Laden ist günstiger als Streaming, deshalb streame ich nur zu Data Marts, bei denen Minuten zählen"],\
"загрузка и разбиение документов, векторный индекс, сервис ответов с моделью, журнал оценок":["Laden und Zerlegen der Dokumente, ein Vektorindex, ein Antwortdienst mit dem Modell, ein Protokoll der Bewertungen"],\
"Загрузка из десятков источников":["Laden aus Dutzenden von Quellen"],\
"загрузка из источников, витрины для аналитиков и данные для моделей":["Laden aus Quellen, Data Marts für Analysten und Daten für Modelle"],\
"Загрузка фидов продавцов с повторами":["Verkäufer-Feeds mit Wiederholungen laden"],\
"Задержка и стоимость вызовов модели":["Latenz und Kosten der Modellaufrufe"],\
"заказов в секунду в пике, допустимая задержка, какие сервисы рядом":["Bestellungen pro Sekunde in der Spitze, zulässige Latenz, benachbarte Dienste"],\
"заказов в час, число курьеров, как часто обновляются координаты":["Bestellungen pro Stunde, Anzahl der Kuriere, wie oft die Koordinaten aktualisiert werden"],\
"Защита от дублей при повторной отправке":["Schutz vor Duplikaten beim erneuten Senden"],\
"Изоляция команд и стоимость ресурсов":["Trennung der Teams und Ressourcenkosten"],\
"индекс отстаёт от базы на секунды, зато запросы не нагружают основную базу":["der Index hinkt der Datenbank um Sekunden hinterher, dafür belasten Anfragen die Hauptdatenbank nicht"],\
"индексатор из очереди изменений, поисковый индекс, API запросов с кэшем популярных":["ein Indexer, der aus einer Änderungswarteschlange gespeist wird, ein Suchindex, eine Abfrage-API mit Cache für beliebte Anfragen"],\
"История и доставка после переподключения":["Verlauf und Zustellung nach dem Wiederverbinden"],\
"Как быстро изменения видны в поиске":["Wie schnell Änderungen in der Suche sichtbar werden"],\
"Как проверить качество и что делать при сбое":["Wie Sie die Qualität prüfen und was bei einem Ausfall zu tun ist"],\
"карточки товаров, цены и остатки продавцов, быстрый показ покупателям":["Produktseiten, Preise und Bestände der Verkäufer, schnelle Anzeige für Käufer"],\
"Карточки, цены и остатки продавцов":["Produktseiten, Preise und Bestände der Verkäufer"],\
"каталог товаров маркетплейса":["einen Produktkatalog eines Marktplatzes"],\
"Каталог товаров маркетплейса":["Produktkatalog eines Marktplatzes"],\
"Качество и полнота данных":["Datenqualität und Vollständigkeit"],\
"Качество ответов: оценка и защита от выдумок":["Antwortqualität: Bewertung und Schutz vor erfundenen Antworten"],\
"клиент с локальным хранилищем, API синхронизации, CDN для статики, сбор ошибок":["ein Client mit lokalem Speicher, eine Sync-API, ein CDN für statische Dateien, Fehlererfassung"],\
"клиентское приложение с офлайн-режимом":["eine Client-App mit Offline-Modus"],\
"Клиентское приложение с офлайн-режимом":["Client-App mit Offline-Modus"],\
"конвейер аналитических данных":["eine Datenpipeline für Analysen"],\
"Конвейер аналитических данных":["Datenpipeline für Analysen"],\
"коннекторы к источникам, сырой слой, преобразования, витрины и каталог данных":["Konnektoren zu den Quellen, eine Rohschicht, Transformationen, Data Marts und ein Datenkatalog"],\
"Конфликты правок с разных устройств":["Bearbeitungskonflikte zwischen Geräten"],\
"Кто клиенты и какие операции самые частые":["Wer die Clients sind und welche Operationen am häufigsten vorkommen"],\
"кто клиенты, какие операции чаще всего, объём данных":["wer die Clients sind, welche Operationen am häufigsten vorkommen, Datenmenge"],\
"Кэш для частых чтений без устаревших данных":["Ein Cache für häufiges Lesen ohne veraltete Daten"],\
"кэш ускоряет чтение, но данные в нём могут отставать; для изменений читаю из базы":["der Cache beschleunigt das Lesen, seine Daten können aber hinterherhinken; bei Änderungen lese ich aus der Datenbank"],\
"личные и групповые чаты, доставка в реальном времени и история":["Einzel- und Gruppenchats, Zustellung in Echtzeit und Verlauf"],\
"масштабирование чтения репликами, повтор загрузки фидов продавцов":["Skalierung des Lesens mit Replikas, Wiederholungen beim Laden der Verkäufer-Feeds"],\
"Метрики успеха для бизнеса":["Erfolgskennzahlen, die für das Geschäft zählen"],\
"Миллионы постоянных соединений":["Millionen dauerhafter Verbindungen"],\
"Наблюдаемость: метрики, логи, алерты":["Observability: Metriken, Logs, Alarme"],\
"набор контрольных вопросов для регресса, лимиты расходов, запасная модель при отказе":["ein Satz Regressionsfragen, Ausgabelimits, ein Ersatzmodell für Ausfälle"],\
"Нагрузка запросов без давления на основную базу":["Abfragelast ohne Druck auf die Hauptdatenbank"],\
"назначение «почти лучшего» курьера за секунды вместо точной оптимизации за минуты":["einen annähernd besten Kurier in Sekunden zuweisen statt exakter Optimierung in Minuten"],\
"Назначение курьера за секунды":["Kurierzuweisung in Sekunden"],\
"назначение курьера, статусы заказа и время прибытия для клиента":["Kurierzuweisung, Bestellstatus und Ankunftszeit für den Kunden"],\
"новые сервисы рядом со старой системой, шлюз для переключения трафика, общая очередь событий":["neue Dienste neben dem Altsystem, ein Gateway zum Umschalten des Traffics, eine gemeinsame Ereigniswarteschlange"],\
"нужен результат к сроку, а данных, времени и помощи смежных коллег мало":["ein Ergebnis ist zu einer Frist fällig, bei wenig Daten, Zeit oder Hilfe aus anderen Teams"],\
"объём данных в сутки, число источников, допустимая задержка витрин":["Datenmenge pro Tag, Anzahl der Quellen, zulässige Verzögerung der Data Marts"],\
"объём индекса, запросов в секунду, как быстро изменения видны в поиске":["Indexgröße, Anfragen pro Sekunde, wie schnell Änderungen in der Suche sichtbar werden"],\
"одновременных подключений, сообщений в секунду, срок хранения истории":["gleichzeitige Verbindungen, Nachrichten pro Sekunde, wie lange der Verlauf gespeichert wird"],\
"основной API продукта":["die Haupt-API des Produkts"],\
"Основной API продукта":["Die Haupt-API des Produkts"],\
"Остаток при заказе без продажи лишнего":["Bestandsprüfung bei der Bestellung ohne Überverkauf"],\
"ответы сотрудникам по внутренним документам со ссылками на источники":["Antworten für Mitarbeitende aus internen Dokumenten, mit Links zu den Quellen"],\
"Отказ канала и очередь ошибок":["Kanalausfall und Fehlerwarteschlange"],\
"Отказоустойчивость в пиковые часы":["Ausfallsicherheit zu Spitzenzeiten"],\
"пакетная загрузка дешевле потоковой, но отчёты отстают; выбор по допустимой задержке":["Batch-Laden ist günstiger als Streaming, aber die Berichte hinken hinterher; die zulässige Verzögerung entscheidet"],\
"Переиндексация без простоя":["Neuindizierung ohne Ausfallzeit"],\
"переиндексация без простоя через второй индекс, резервная реплика":["Neuindizierung ohne Ausfallzeit über einen zweiten Index, eine Ersatzreplik"],\
"переключение трафика по долям, мониторинг ошибок на каждом шаге, план отката":["Traffic anteilig umschalten, Fehlerüberwachung bei jedem Schritt, ein Rollback-Plan"],\
"перенос ключевой системы на новую архитектуру":["die Migration eines Kernsystems auf eine neue Architektur"],\
"Перенос ключевой системы на новую архитектуру":["Ein Kernsystem auf eine neue Architektur umziehen"],\
"перенос по частям дольше, чем замена целиком, но каждый шаг можно откатить":["schrittweises Umziehen dauert länger als alles auf einmal zu ersetzen, aber jeder Schritt lässt sich zurückrollen"],\
"Перестроить работу направления за 90 дней":["Die Arbeit eines Bereichs in 90 Tagen neu aufstellen"],\
"Переход без остановки продукта":["Migration, ohne das Produkt anzuhalten"],\
"переход без остановки продукта силами нескольких команд":["eine Migration durch mehrere Teams, ohne das Produkt anzuhalten"],\
"план перестройки работы направления на 90 дней":["einen 90-Tage-Plan, um die Arbeit des Bereichs neu aufzustellen"],\
"план работы по главной задаче роли на первый месяц":["einen Plan für den ersten Monat zur Hauptaufgabe der Rolle"],\
"Платформа выката сервисов для команд":["Plattform zum Ausrollen von Diensten für Teams"],\
"Платформа данных для отчётов и моделей":["Datenplattform für Berichte und Modelle"],\
"платформу выката сервисов для команд разработки":["eine Plattform zum Ausrollen von Diensten für Entwicklungsteams"],\
"платформу данных для отчётов и моделей":["eine Datenplattform für Berichte und Modelle"],\
"повтор вызова банка с идемпотентным ключом, ежедневная сверка, резерв базы":["wiederholte Bankaufrufe mit einem Idempotenzschlüssel, täglicher Abgleich, Datenbank-Backup"],\
"повтор доставки после переподключения, резервные копии истории":["erneute Zustellung nach dem Wiederverbinden, Backups des Verlaufs"],\
"повтор загрузки по партициям, контроль полноты данных, резерв хранилища":["Wiederholung des Ladens je Partition, Prüfungen der Datenvollständigkeit, ein Speicher-Backup"],\
"повтор запросов с идемпотентным ключом, резервная копия базы":["wiederholte Anfragen mit einem Idempotenzschlüssel, ein Datenbank-Backup"],\
"повтор назначения при отказе курьера, резервный ручной режим диспетчера":["erneute Zuweisung, wenn ein Kurier ablehnt, ein manueller Disponentenmodus als Ersatz"],\
"повтор с паузой при отказе канала, отдельная очередь для ошибок":["Wiederholung mit Pause bei Kanalausfall, eine eigene Warteschlange für Fehler"],\
"повтор событий с идемпотентным ключом, мониторинг очереди, резерв базы":["wiederholte Ereignisse mit einem Idempotenzschlüssel, Überwachung der Warteschlange, ein Datenbank-Backup"],\
"Повторы запросов и резервная копия базы":["Wiederholte Anfragen und ein Datenbank-Backup"],\
"Повторы запросов к банку и идемпотентность":["Wiederholte Bankanfragen und Idempotenz"],\
"Повторы и отказ соседнего сервиса":["Wiederholungen und Ausfälle benachbarter Dienste"],\
"Поиск по документам (RAG) и свежесть индекса":["Dokumentensuche (RAG) und Aktualität des Index"],\
"показатели раз в неделю, риски с владельцами, запасной план и точки пересмотра":["wöchentliche Kennzahlen, Risiken mit Verantwortlichen, ein Ersatzplan und Prüfpunkte"],\
"Показатели, риски и что делать, если план не сработал":["Kennzahlen, Risiken und was zu tun ist, wenn der Plan scheitert"],\
"Полнота данных и повторная загрузка":["Datenvollständigkeit und erneutes Laden"],\
"Полнотекстовый поиск с фильтрами":["Volltextsuche mit Filtern"],\
"полнотекстовый поиск с фильтрами и свежими данными":["Volltextsuche mit Filtern und aktuellen Daten"],\
"Порядок переноса и точки отката":["Reihenfolge der Migration und Rollback-Punkte"],\
"Порядок сообщений внутри чата":["Nachrichtenreihenfolge im Chat"],\
"порядок сообщений гарантирую внутри чата, а не глобально, — так проще масштабировать":["die Reihenfolge der Nachrichten garantiere ich innerhalb eines Chats, nicht global, weil sich das leichter skalieren lässt"],\
"постепенный выкат версий, сбор ошибок и метрик скорости у клиентов":["schrittweises Ausrollen der Versionen, Fehler- und Geschwindigkeitsmetriken von den Clients"],\
"постепенный выкат на часть трафика медленнее, зато ошибка затрагивает немногих":["ein schrittweises Ausrollen auf einen Teil des Traffics ist langsamer, aber ein Fehler trifft nur wenige"],\
"Поток координат курьеров":["Der Strom der Kurierkoordinaten"],\
"Права доступа и стоимость хранения":["Zugriffsrechte und Speicherkosten"],\
"Права доступа к документам и защита данных":["Zugriffsrechte auf Dokumente und Datenschutz"],\
"правки пишу локально и отправляю позже — интерфейс быстрый, но нужна обработка конфликтов":["Änderungen speichere ich lokal und sende sie später; die Oberfläche bleibt schnell, aber Konflikte müssen behandelt werden"],\
"Приём оплаты без двойного списания":["Zahlungen annehmen ohne Doppelbuchungen"],\
"приём оплаты, возвраты и сверка с банком без двойного списания":["Zahlungen, Erstattungen und Bankabgleich ohne Doppelbuchungen"],\
"приём событий в очередь, потоковая обработка, колоночное хранилище, слой отчётов":["Ereignisannahme in eine Warteschlange, Stream-Verarbeitung, spaltenorientierter Speicher, eine Berichtsschicht"],\
"Приоритеты при ограниченном бюджете":["Prioritäten bei knappem Budget"],\
"проверка показателей на каждом этапе, риски и запасной план":["Kennzahlenprüfung in jeder Phase, Risiken und ein Ersatzplan"],\
"проверки качества на каждом шаге, повтор загрузки партиций, резерв хранилища":["Qualitätsprüfungen in jedem Schritt, erneutes Laden von Partitionen, ein Speicher-Backup"],\
"Работа без сети и синхронизация":["Offline-Arbeit und Abgleich"],\
"Работа нескольких команд над общими сервисами":["Mehrere Teams arbeiten an gemeinsamen Diensten"],\
"Роли, ответственность и работа со смежными командами":["Rollen, Verantwortung und Zusammenarbeit mit Nachbarteams"],\
"Ручной режим диспетчера при сбое":["Manueller Disponentenmodus bei einem Ausfall"],\
"Сбор событий из всех продуктов":["Ereignisse aus allen Produkten sammeln"],\
"сбор событий из продуктов, обработка и отчёты для бизнеса":["Ereignisse aus den Produkten sammeln, verarbeiten und Berichte für das Geschäft liefern"],\
"Свежесть витрин для бизнеса":["Aktualität der Data Marts für das Geschäft"],\
"Связь с оплатой и складом через события":["Ereignisbasierte Anbindung an Zahlung und Lager"],\
"сервис доставки заказов":["einen Lieferdienst für Bestellungen"],\
"Сервис доставки заказов":["Lieferdienst für Bestellungen"],\
"сервис заказов под высокой нагрузкой":["ein Bestelldienst unter hoher Last"],\
"Сервис заказов под высокой нагрузкой":["Bestelldienst unter hoher Last"],\
"сервис заказов, сервис назначения, приём координат через очередь, кэш позиций":["ein Bestelldienst, ein Zuweisungsdienst, Koordinatenannahme über eine Warteschlange, ein Positionscache"],\
"сервис карточек, сервис цен и остатков, очередь изменений, кэш для витрины":["ein Dienst für Produktseiten, ein Dienst für Preise und Bestände, eine Änderungswarteschlange, ein Cache für die Storefront"],\
"сервис платежей":["einen Zahlungsdienst"],\
"Сервис платежей":["Zahlungsdienst"],\
"сервис поиска":["einen Suchdienst"],\
"Сервис поиска":["Suchdienst"],\
"сервис уведомлений":["einen Benachrichtigungsdienst"],\
"Сервис уведомлений":["Benachrichtigungsdienst"],\
"сервис чатов":["einen Chat-Dienst"],\
"Сервис чатов":["Chat-Dienst"],\
"склад и оплата получают события асинхронно — быстрее ответ, но нужна сверка":["Lager und Zahlung erhalten Ereignisse asynchron; die Antworten sind schneller, aber es braucht einen Abgleich"],\
"сколько документов и пользователей, допустимая задержка ответа, бюджет на вызовы модели":["wie viele Dokumente und Nutzer, zulässige Antwortlatenz, das Budget für Modellaufrufe"],\
"сколько команд и сервисов, нагрузка, сроки и допустимый риск простоя":["wie viele Teams und Dienste, Last, Fristen und akzeptables Ausfallrisiko"],\
"сколько команд и сервисов, частота выкатов, допустимое время простоя":["wie viele Teams und Dienste, Release-Häufigkeit, zulässige Ausfallzeit"],\
"сколько пользователей и устройств, какая сеть, допустимое время первого экрана":["wie viele Nutzer und Geräte, welches Netz, zulässige Zeit bis zum ersten Bildschirm"],\
"сколько сообщений в сутки, допустимая задержка доставки, каналы":["Nachrichten pro Tag, zulässige Zustellverzögerung, Kanäle"],\
"сначала одно-два изменения с быстрым результатом, остальное позже — почему: команда одна":["Ich habe zuerst ein oder zwei Änderungen mit schnellem Ergebnis gewählt und den Rest später, weil es nur ein Team gibt"],\
"событий в сутки, допустимая задержка отчётов, срок хранения":["Ereignisse pro Tag, zulässige Berichtsverzögerung, Aufbewahrungsdauer"],\
"создание и статусы заказов, оплата и уведомления без потерь":["Anlegen und Status von Bestellungen, Zahlung und Benachrichtigungen ohne Verluste"],\
"сроки срываются, показатели ниже плана, а бюджет и состав команды ограничены":["Fristen werden gerissen, die Ergebnisse liegen unter Plan, und Budget und Personal sind begrenzt"],\
"Статусы заказа без потерь и дублей":["Bestellstatus ohne Verluste oder Duplikate"],\
"Статусы заказа и время прибытия":["Bestellstatus und Ankunftszeit"],\
"Стоимость хранения и срок хранения":["Speicherkosten und Aufbewahrungsdauer"],\
"строгая согласованность журнала важнее скорости; уведомления клиенту идут асинхронно":["strikte Konsistenz des Protokolls ist wichtiger als Tempo; Kundenbenachrichtigungen gehen asynchron raus"],\
"Тысячи заказов в секунду в пиках":["Tausende Bestellungen pro Sekunde in Spitzenzeiten"],\
"цели собственника, сроки, бюджет, состав команды и ограничения":["die Ziele der Eigentümer, Fristen, Budget, Team und Rahmenbedingungen"],\
"цель, срок, ограничения и признак готового результата":["das Ziel, die Frist, die Rahmenbedingungen und woran ein fertiges Ergebnis zu erkennen ist"],\
"число платежей в секунду, пиковые часы, срок сверки с банком":["Zahlungen pro Sekunde, Spitzenzeiten, Frist für den Bankabgleich"],\
"число товаров и продавцов, частота смены цен, пики распродаж":["Anzahl der Produkte und Verkäufer, wie oft sich Preise ändern, Verkaufsspitzen"],\
"чтение и запись данных клиентами, авторизация и версии API":["Lese- und Schreibzugriffe der Clients, Autorisierung und API-Versionen"],\
"Что выяснить в первые недели и у кого":["Was Sie in den ersten Wochen und von wem herausfinden"],\
"Что уточнить до начала работы":["Was Sie vor dem Start klären"],\
"шлюз постоянных соединений, сервис сообщений, очередь доставки, хранилище истории":["ein Gateway für dauerhafte Verbindungen, ein Nachrichtendienst, eine Zustellwarteschlange, ein Speicher für den Verlauf"],\
"шлюз с авторизацией, сервис бизнес-логики, база данных и кэш для частых чтений":["ein Gateway mit Autorisierung, ein Dienst für die Geschäftslogik, eine Datenbank und ein Cache für häufiges Lesen"],\
"Этапы и порядок действий":["Phasen und Reihenfolge der Arbeit"],\
"этапы работы, ответственность участников, порядок согласований":["die Arbeitsphasen, wer wofür verantwortlich ist, die Reihenfolge der Freigaben"],\
"{company} — {days, plural, one {# день} few {# дня} many {# дней} other {# дня}} тишины":[["company"],": ",["days","plural",{"one":["#"," Tag"],"other":["#"," Tage"]}]," ohne Antwort"],\
"{count, plural, one {# вакансия закрылась} few {# вакансии закрылись} many {# вакансий закрылись} other {# вакансии закрылись}} без ответа":[["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," ohne Antwort geschlossen"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}}":[["count","plural",{"one":["#"," neue Stelle"],"other":["#"," neue Stellen"]}]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по роли {role}":[["count","plural",{"one":["#"," neue Stelle"],"other":["#"," neue Stellen"]}]," für ",["role"]],\
"{count, plural, one {# событие от компаний} few {# события от компаний} many {# событий от компаний} other {# события от компаний}}":[["count","plural",{"one":["#"," Neuigkeit"],"other":["#"," Neuigkeiten"]}]," von Unternehmen"],\
"Вакансия":["Stelle"],\
"ответа нет {days, plural, one {# день} few {# дня} many {# дней} other {# дня}}":["seit ",["days","plural",{"one":["#"," Tag"],"other":["#"," Tagen"]}]," keine Antwort"],\
"Письмо одобрено, ничего не отправлено":["Anschreiben freigegeben, noch nichts gesendet"],\
"сам не опубликуется":["wird nicht von selbst veröffentlicht"],\
"черновик":["Entwurf"],\
"Рабочая задача":["Arbeitsaufgabe"],\
"Управленческий кейс":["Führungsfall"],\
"География поиска кампании":["Suchgebiet der Kampagne"],\
"Местоположение: {location}":["Standort: ",["location"]],\
"работа на месте: {cities}":["Arbeit vor Ort: ",["cities"]],\
"работа только из страны {country} («{phrase}»)":["Arbeit nur aus ",["country"]," („",["phrase"],"“)"],\
"{left} или {right}":[["left"]," oder ",["right"]],\
"Высшее образование":["Hochschulabschluss"],\
"Гибридный формат":["Hybrides Modell"],\
"Лицензия или допуск":["Lizenz oder Zulassung"],\
"Опыт от {years, plural, =1 {# года} other {# лет}}":[["years","plural",{"one":["Erfahrung ab ","#"," Jahr"],"other":["Erfahrung ab ","#"," Jahren"]}]],\
"Право на работу":["Arbeitserlaubnis"],\
"Работа в офисе":["Arbeit vor Ort"],\
"Удалённая работа":["Remote-Arbeit"],\
"ещё {rest}":[["rest"]," weitere"],\
"родной":["Muttersprache"],\
"Все уведомления":["Alle Benachrichtigungen"],\
"Откройте уведомление в аккаунте":["Benachrichtigung im Konto öffnen"],\
"Отписаться от необязательных писем":["Optionale E-Mails abbestellen"],\
"Уведомление в OpenQareer":["Neue Benachrichtigung in OpenQareer"],\
"Уведомления OpenQareer за день":["Ihre OpenQareer-Benachrichtigungen des Tages"],\
"Уведомления OpenQareer за неделю":["Ihre OpenQareer-Benachrichtigungen der Woche"],\
"«{role}»":[["role"]],\
"добавил в профиль найденное о вас в сети":["hat Funde zu Ihnen aus dem Netz in Ihr Profil übernommen"],\
"отправил отклик на вакансию {name}":["hat Ihre Bewerbung für die Stelle ",["name"]," gesendet"],\
"подготовил письмо на вакансию {name}":["hat ein Anschreiben für die Stelle ",["name"]," vorbereitet"],\
"прочитал ваше резюме":["hat Ihren Lebenslauf gelesen"],\
"прочитал профиль LinkedIn":["hat Ihr LinkedIn-Profil gelesen"],\
"собрал резюме под вакансию {name}":["hat Ihren Lebenslauf für die Stelle ",["name"]," angepasst"],\
"Для этой команды нет правки профиля.":["Zu diesem Befehl gibt es keine Profiländerung."],\
"Правка уже откатана.":["Diese Änderung wurde bereits rückgängig gemacht."],\
"Профиль изменился после подготовки. Обновите предложение перед повтором.":["Ihr Profil hat sich seit der Vorbereitung geändert. Aktualisieren Sie den Vorschlag, bevor Sie es erneut versuchen."],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["count","plural",{"one":["#"," Änderung"],"other":["#"," Änderungen"]}]],\
"Изменение не найдено.":["Änderung nicht gefunden."],\
"Рассказ об опыте":["Bericht über Ihre Erfahrung"],\
"С тех пор это место изменилось. Вернуть прежнее значение нельзя.":["Dieser Eintrag hat sich seitdem geändert, daher lässt sich der frühere Wert nicht wiederherstellen."],\
"Эта правка сейчас действует: возвращать нечего.":["Diese Änderung gilt bereits. Es gibt nichts wiederherzustellen."],\
"Это изменение уже возвращено.":["Diese Änderung wurde bereits rückgängig gemacht."],\
"Искать имя и город «{city}»":["Nach Name und Stadt suchen: ",["city"]],\
"Искать имя и работодателя «{employer}»":["Nach Name und Arbeitgeber suchen: ",["employer"]],\
"Искать открытые профили по имени «{fullName}»":["Öffentliche Profile nach Name suchen: ",["fullName"]],\
"Проверить архив публичной страницы {link}":["Das Archiv der öffentlichen Seite ",["link"]," prüfen"],\
"Проверить открытые профили под ником «{username}»":["Öffentliche Profile mit dem Nutzernamen ",["username"]," prüfen"],\
"Проверить утечки по почте (нужно согласие)":["Auf E-Mail-Lecks prüfen (mit Ihrer Einwilligung)"],\
"Проверить утечки по почте {email} (нужно согласие)":["Auf Lecks von ",["email"]," prüfen (mit Ihrer Einwilligung)"],\
"Выберите хотя бы один пункт плана проверки.":["Wählen Sie mindestens einen Prüfpunkt."],\
"Для запуска цифрового следа требуется утверждённое согласие кандидата.":["Für die Prüfung Ihrer Online-Präsenz brauchen wir Ihre Einwilligung."],\
"План проверки изменился. Обновите страницу.":["Die Liste der Prüfungen hat sich geändert. Laden Sie die Seite neu."],\
"Запроса на удаление нет.":["Es gibt keinen Löschantrag."],\
"Нужны права администратора.":["Administratorrechte sind erforderlich."],\
"Удаление данных запрашивает только сам владелец аккаунта.":["Nur die Kontoinhaberin oder der Kontoinhaber kann die Löschung von Daten beantragen."],\
"Запись дневника не найдена.":["Dieser Tagebucheintrag wurde nicht gefunden."],\
"Войдите на сайте.":["Melden Sie sich auf der Website an."],\
"Начните вход в приложении заново.":["Starten Sie die Anmeldung in der App neu."],\
"Не удалось войти. Попробуйте ещё раз.":["Anmeldung nicht möglich. Versuchen Sie es erneut."],\
"Переписка не прочиталась.":["Die Nachrichten konnten nicht gelesen werden."],\
"Отклик не найден.":["Bewerbung nicht gefunden."],\
"Отправленный отклик не удаляется. Его можно убрать в архив.":["Eine gesendete Bewerbung wird nicht gelöscht. Sie können sie ins Archiv verschieben."],\
"Интервью не найдено.":["Interview nicht gefunden."],\
"Заметка не найдена.":["Notiz nicht gefunden."],\
"Для следующего шага нужен текст":["Geben Sie einen Text für den nächsten Schritt ein"],\
"Для смены статуса нужен статус":["Wählen Sie einen Status"],\
"Количество записей изменилось после предпросмотра":["Die Anzahl der Einträge hat sich nach der Vorschau geändert"],\
"Метка не найдена.":["Label nicht gefunden."],\
"Период задан в обратном порядке":["Das Enddatum liegt vor dem Startdatum"],\
"Список компаний временно недоступен.":["Die Liste der Unternehmen ist vorübergehend nicht verfügbar."],\
"Очередь изменилась. Обновите экран и попробуйте ещё раз.":["Ihre Liste hat sich geändert. Laden Sie die Seite neu und versuchen Sie es erneut."],\
"Для отклика от вашего имени нужно ваше согласие.":["Wir brauchen Ihre Einwilligung, um uns in Ihrem Namen zu bewerben."],\
"Некорректный запрос.":["Mit dieser Anfrage stimmt etwas nicht."],\
"Отклик уже отправлен.":["Diese Bewerbung wurde bereits gesendet."],\
"Результат отклика не записался.":["Das Ergebnis dieser Bewerbung konnte nicht gespeichert werden."],\
"Согласие по отклику не записалось.":["Ihre Einwilligung für diese Bewerbung konnte nicht gespeichert werden."],\
"Такая запись уже есть.":["Diesen Eintrag gibt es bereits."],\
"Такой записи нет.":["Diesen Eintrag gibt es nicht."],\
"К отклику приложено другое резюме. Откройте шаг «Резюме» ещё раз.":["An dieser Bewerbung hängt ein anderer Lebenslauf. Öffnen Sie den Schritt „Lebenslauf“ erneut."],\
"Не удалось собрать файл. Попробуйте ещё раз.":["Die Datei konnte nicht erstellt werden. Versuchen Sie es erneut."],\
"Профиль изменился, проверьте новое резюме":["Ihr Profil hat sich geändert, prüfen Sie den neuen Lebenslauf"],\
"Сначала одобрите резюме":["Geben Sie zuerst den Lebenslauf frei"],\
"Данные аккаунта изменились. Запросите новый код.":["Ihre Kontodaten haben sich geändert. Fordern Sie einen neuen Code an."],\
"Код не подошёл.":["Dieser Code hat nicht funktioniert."],\
"Неверный логин или пароль.":["Falsche E-Mail-Adresse, falscher Nutzername oder falsches Passwort."],\
"Некорректный идентификатор сессии.":["Ungültige Sitzungs-ID."],\
"Нельзя завершить сессию, с которой вы сейчас работаете.":["Die Sitzung, in der Sie gerade arbeiten, kann nicht beendet werden."],\
"Нет ожидающей проверки смены адреса.":["Es wartet keine Änderung der E-Mail-Adresse auf Bestätigung."],\
"Нужна действующая сессия.":["Melden Sie sich an, um fortzufahren."],\
"Проверьте заполненные поля.":["Prüfen Sie die markierten Felder."],\
"Сессия не найдена.":["Sitzung nicht gefunden."],\
"Слишком много запросов. Повторите действие через {seconds} с.":["Zu viele Anfragen. Versuchen Sie es in ",["seconds"]," s erneut."],\
"Слишком много попыток. Попробуйте через 15 минут.":["Zu viele Versuche. Versuchen Sie es in 15 Minuten erneut."],\
"Слишком много регистраций из вашей сети. Пожалуйста, подождите или обратитесь в поддержку.":["Zu viele Registrierungen aus Ihrem Netzwerk. Bitte warten Sie oder wenden Sie sich an den Support."],\
"Слишком много регистраций из вашей сети. Попробуйте через {seconds} с.":["Zu viele Registrierungen aus Ihrem Netzwerk. Versuchen Sie es in ",["seconds"]," s erneut."],\
"Смена адреса временно недоступна.":["Die Änderung der E-Mail-Adresse ist vorübergehend nicht verfügbar."],\
"Ссылка недействительна. Запросите новую.":["Dieser Link ist nicht mehr gültig. Fordern Sie einen neuen an."],\
"Текущий пароль указан неверно.":["Das aktuelle Passwort ist falsch."],\
"Этот email уже связан с другим аккаунтом.":["Diese E-Mail-Adresse ist bereits mit einem anderen Konto verknüpft."],\
"Проверьте роли, совпадение и площадки.":["Prüfen Sie Rollen, Übereinstimmung und Jobportale."],\
"Исход отклика не записался.":["Das Ergebnis der Bewerbung wurde nicht erfasst."],\
"Исход отклика уже записан.":["Das Ergebnis dieser Bewerbung ist bereits gespeichert."],\
"Неверный запрос.":["Ungültige Anfrage."],\
"Отклик на эту вакансию уже отправляется.":["Eine Bewerbung auf diese Stelle wird bereits gesendet."],\
"Отклик не подтверждён":["Bewerbung nicht bestätigt"],\
"Отклик отправлен":["Bewerbung gesendet"],\
"Настройка не сохранилась.":["Die Einstellung wurde nicht gespeichert."],\
"реестр компаний":["Unternehmensregister"],\
"добавлено вами":["von Ihnen hinzugefügt"],\
"Знаком с участником платформы — тот согласен представлять кандидатов":["Kennt ein Mitglied der Plattform, das bereit ist, Kandidaten zu empfehlen"],\
"импорт контактов LinkedIn":["Import der LinkedIn-Kontakte"],\
"импорт контактов LinkedIn, {date}":["Import der LinkedIn-Kontakte, ",["date"]],\
"Компания не найдена в текущей подборке.":["Dieses Unternehmen ist nicht in Ihren aktuellen Treffern."],\
"Проверьте параметры списка людей.":["Prüfen Sie die Einstellungen der Personenliste."],\
"Рекрутер вакансии «{title}»":["Recruiter der Stelle „",["title"],"“"],\
"Проверьте параметры списка компаний.":["Prüfen Sie die Einstellungen der Unternehmensliste."],\
"Неверные параметры списка связей.":["Die Anfrage für die Kontaktliste ist ungültig."],\
"Неверные параметры сообщения.":["Mit dieser Nachrichtenanfrage stimmt etwas nicht."],\
"Нужен контакт.":["Wählen Sie einen Kontakt."],\
"Нужна вакансия.":["Wählen Sie eine Stelle."],\
"Отметку уже нельзя отменить.":["Das lässt sich nicht mehr rückgängig machen."],\
"Получатель не найден.":["Dieser Empfänger wurde nicht gefunden."],\
"Сначала одобрите сообщение.":["Geben Sie die Nachricht zuerst frei."],\
"Сообщение не найдено.":["Diese Nachricht wurde nicht gefunden."],\
"Сообщение уже отмечено отправленным.":["Diese Nachricht ist bereits als gesendet markiert."],\
"Текст сообщения пуст или слишком длинный.":["Die Nachricht ist leer oder zu lang."],\
"Вариант уже собирается.":["Eine neue Version wird bereits geschrieben."],\
"Проверьте пожелание.":["Prüfen Sie Ihren Wunsch."],\
"Контакт не найден.":["Kontakt nicht gefunden."],\
"Неверные параметры списка контактов.":["Die Einstellungen der Kontaktliste sind ungültig."],\
"Неверный статус контакта.":["Dieser Kontaktstatus ist ungültig."],\
"Настройка временно недоступна.":["Diese Einstellung ist vorübergehend nicht verfügbar."],\
"Проверьте настройку уведомлений.":["Prüfen Sie die Benachrichtigungseinstellung."],\
"Выберите от 1 до {max} разных черновиков.":["Wählen Sie 1 bis ",["max"]," verschiedene Entwürfe aus."],\
"Не получилось сохранить черновик. Попробуйте позже.":["Der Entwurf ließ sich nicht speichern. Versuchen Sie es später noch einmal."],\
"Нужна ссылка на пост linkedin.com или текст поста до 3000 знаков.":["Geben Sie einen linkedin.com-Link zum Beitrag oder den Beitragstext (bis zu 3.000 Zeichen) an."],\
"Проверьте параметры списка.":["Prüfen Sie die Listeneinstellungen."],\
"Проверьте черновик.":["Prüfen Sie den Entwurf."],\
"Черновик не найден.":["Entwurf nicht gefunden."],\
"Черновик уже готовится. Дождитесь результата.":["Ein Entwurf wird bereits erstellt. Warten Sie auf das Ergebnis."],\
"Этот комментарий уже в очереди или опубликован.":["Dieser Kommentar ist bereits in der Warteschlange oder veröffentlicht."],\
"hh.ru не подключён.":["hh.ru ist nicht verbunden."],\
"Войдите в hh.ru заново.":["Melden Sie sich erneut bei hh.ru an."],\
"Запрос заполнен неверно.":["Die Anfrage ist nicht korrekt ausgefüllt."],\
"Исход не записался.":["Das Ergebnis wurde nicht gespeichert."],\
"Повторять нечего.":["Es gibt nichts zu wiederholen."],\
"Поднятие приостановлено.":["Das Hochstufen ist pausiert."],\
"Резюме можно поднимать раз в 4 часа.":["Der Lebenslauf kann alle 4 Stunden einmal hochgestuft werden."],\
"Такого резюме нет.":["Diesen Lebenslauf gibt es nicht."],\
"Это задание закрыто или чужое.":["Diese Aufgabe ist geschlossen oder gehört jemand anderem."],\
"В схеме слишком много связей.":["Das Diagramm hat zu viele Verbindungen."],\
"Вопрос не найден.":["Frage nicht gefunden."],\
"Правка не подходит к схеме.":["Diese Änderung passt nicht zum Diagramm."],\
"Проверьте запрос разбора.":["Prüfen Sie die Anfrage für die Auswertung."],\
"Проверьте правку схемы.":["Prüfen Sie Ihre Änderung am Diagramm."],\
"Сначала ответьте на вопрос.":["Beantworten Sie zuerst die Frage."],\
"Схема есть только у задачи System Design.":["Nur Aufgaben zu System Design haben ein Diagramm."],\
"Схемы по ответу нет: ответ слишком короткий.":["Die Antwort ist zu kurz, um daraus ein Diagramm zu zeichnen."],\
"Тренировка не найдена.":["Übung nicht gefunden."],\
"Укажите, помог ли разбор.":["Sagen Sie uns, ob die Auswertung geholfen hat."],\
"Черновики LinkedIn доступны на тарифе Max.":["LinkedIn-Entwürfe gibt es im Tarif Max."],\
"Проверьте параметры журнала.":["Prüfen Sie die Einstellungen des Tagebuchs."],\
"Других вариантов больше не будет.":["Weitere Varianten gibt es nicht."],\
"Другой вариант уже готовится.":["Eine andere Variante wird bereits erstellt."],\
"Не получилось предложить другой вариант. Попробуйте ещё раз.":["Eine andere Variante ließ sich nicht erstellen. Versuchen Sie es noch einmal."],\
"Не получилось предложить другой вариант. Попробуйте позже.":["Eine andere Variante ließ sich nicht erstellen. Versuchen Sie es später noch einmal."],\
"Не те предложения для отметки.":["Diese Vorschläge lassen sich nicht markieren."],\
"Нет такого предложения.":["Diesen Vorschlag gibt es nicht."],\
"В ближайшие месяцы нет свободного слота ритма.":["In den nächsten Monaten gibt es keinen freien Termin im Rhythmus."],\
"В очередь ставится только одобренный и ещё не опубликованный черновик.":["Nur ein freigegebener, noch nicht veröffentlichter Entwurf kann in die Warteschlange."],\
"Запись очереди не найдена.":["Eintrag in der Warteschlange nicht gefunden."],\
"Запись очереди сейчас в другом состоянии.":["Dieser Eintrag der Warteschlange hat gerade einen anderen Status."],\
"Проверьте время или ссылку на публикацию.":["Prüfen Sie die Uhrzeit oder den Link zum Beitrag."],\
"Проверьте параметры очереди.":["Prüfen Sie die Einstellungen der Warteschlange."],\
"Проверьте ритм: посты в неделю, дни, время и пояс.":["Prüfen Sie den Rhythmus: Beiträge pro Woche, Tage, Uhrzeit und Zeitzone."],\
"Проверьте черновик и время: оно должно быть в будущем.":["Prüfen Sie Entwurf und Uhrzeit: Sie muss in der Zukunft liegen."],\
"Черновик уже в очереди или опубликован.":["Der Entwurf ist bereits in der Warteschlange oder veröffentlicht."],\
"Проверьте настройку приглашений.":["Prüfen Sie die Einstellung für Einladungen."],\
"Проверьте параметры ленты уведомлений.":["Prüfen Sie die Parameter des Benachrichtigungsfeeds."],\
"Уведомления временно недоступны.":["Benachrichtigungen sind vorübergehend nicht verfügbar."],\
"Оффер по этому отклику не найден.":["Für diese Bewerbung wurde kein Angebot gefunden."],\
"Проверьте введённые значения.":["Prüfen Sie die eingegebenen Werte."],\
"Вакансия не найдена.":["Stelle nicht gefunden."],\
"Вставьте ссылку или текст вакансии.":["Fügen Sie einen Link zur Stelle oder ihren Text ein."],\
"Проверка вакансии сейчас недоступна.":["Eine Stelle lässt sich gerade nicht prüfen."],\
"Слишком много проверок подряд. Попробуйте через несколько минут.":["Zu viele Prüfungen hintereinander. Versuchen Sie es in einigen Minuten erneut."],\
"Языки не сохранились.":["Die Sprachen wurden nicht gespeichert."],\
"Проверьте запрос.":["Prüfen Sie die Anfrage."],\
"роль отклика":["die Rolle, auf die Sie sich beworben haben"],\
"Вакансия снята с площадки.":["Diese Stelle ist nicht mehr auf dem Jobportal."],\
"Неверные параметры запроса вакансий.":["Ungültige Parameter der Stellenabfrage."],\
"Неверные фильтры подборки для разбора.":["Die Filter für diese Auswertung sind ungültig."],\
"Неверный список вакансий для разбора.":["Die Liste der Stellen für die Auswertung ist ungültig."],\
"В подборе уже десять ролей. Уберите одну, чтобы добавить новую.":["In Ihren Treffern sind bereits zehn Rollen. Entfernen Sie eine, um eine neue hinzuzufügen."],\
"Для действий от вашего имени требуется действующее согласие.":["Für Aktionen in Ihrem Namen ist eine gültige Einwilligung erforderlich."],\
"Не удалось выполнить действия. Попробуйте позже.":["Die Aktionen ließen sich nicht ausführen. Versuchen Sie es später noch einmal."],\
"Некорректные параметры kill-switch.":["Die Kill-Switch-Einstellungen sind ungültig."],\
"Некорректный формат пакета действий.":["Das Format des Aktionspakets ist ungültig."],\
"Подтвердите, что вы проверили действия и тексты писем.":["Bestätigen Sie, dass Sie die Aktionen und die E-Mail-Texte geprüft haben."],\
"Автоматическая отправка доступна только на тарифе Max.":["Das automatische Senden gibt es nur im Tarif Max."],\
"Автоматическая отправка требует согласия и тарифа Max.":["Das automatische Senden braucht Ihre Einwilligung und den Tarif Max."],\
"Выберите режим с одобрением перед отправкой.":["Wählen Sie den Modus, der vor dem Senden Ihre Freigabe verlangt."],\
"Для автоматической отправки нужно отдельное согласие.":["Das automatische Senden braucht eine eigene Einwilligung."],\
"Для включения нужны три согласия из окна.":["Zum Einschalten geben Sie alle drei Einwilligungen."],\
"Для отправки нужно действующее согласие.":["Zum Senden brauchen wir Ihre aktuelle Einwilligung."],\
"Запись очереди уже изменилась.":["Dieser Eintrag in der Warteschlange hat sich bereits geändert."],\
"Не удалось обновить очередь. Попробуйте позже.":["Die Warteschlange konnte nicht aktualisiert werden. Versuchen Sie es später erneut."],\
"Неизвестное согласие.":["Unbekannte Einwilligung."],\
"Некорректная запись очереди.":["Ungültiger Eintrag in der Warteschlange."],\
"Очередь на паузе. Снимите паузу, чтобы продолжить.":["Die Warteschlange ist pausiert. Setzen Sie sie fort, um weiterzumachen."],\
"Пауза должна быть от 1 до 365 дней.":["Die Pause muss zwischen 1 und 365 Tagen liegen."],\
"Передайте до 100 своих карточек с отказом.":["Senden Sie bis zu 100 Ihrer abgelehnten Bewerbungen."],\
"Проверьте действие очереди.":["Prüfen Sie die Aktion der Warteschlange."],\
"Проверьте режим и обязательные согласия.":["Prüfen Sie den Modus und die erforderlichen Einwilligungen."],\
"Проверьте список вакансий и материалы.":["Prüfen Sie die Stellenliste und die Unterlagen."],\
"Проверьте текст письма.":["Prüfen Sie den Text des Anschreibens."],\
"Проверьте фильтр и массовое действие.":["Prüfen Sie den Filter und die Sammelaktion."],\
"Проверьте фильтр очереди.":["Prüfen Sie den Filter der Warteschlange."],\
"Публикацию в LinkedIn подтверждает и запускает кандидат (PRB-003).":["Sie bestätigen und starten die Veröffentlichung auf LinkedIn selbst."],\
"Сначала включите режим и сохраните согласия.":["Schalten Sie zuerst den Modus ein und speichern Sie Ihre Einwilligungen."],\
"Сузьте фильтр очереди до 500 записей.":["Grenzen Sie den Filter der Warteschlange auf 500 Einträge ein."],\
"Укажите название компании.":["Geben Sie den Namen des Unternehmens ein."],\
"Это письмо уже нельзя изменить из очереди.":["Dieses Anschreiben lässt sich in der Warteschlange nicht mehr bearbeiten."],\
"LinkedIn не подключён":["LinkedIn ist nicht verbunden"],\
"Время,Компания,Канал,Результат,Квитанция,Код ошибки":["Zeit,Unternehmen,Kanal,Ergebnis,Beleg,Fehlercode"],\
"Доставлено":["Zugestellt"],\
"Исполнитель доступен только на устройстве кандидата.":["Das automatische Senden läuft nur auf Ihrem eigenen Gerät."],\
"Лимит дня достигнут":["Tageslimit erreicht"],\
"Не удалось обработать расписание.":["Der Zeitplan konnte nicht verarbeitet werden."],\
"Ошибка":["Fehler"],\
"Ошибка отправки":["Sendefehler"],\
"Пауза":["Pausiert"],\
"По расписанию":["Nach Zeitplan"],\
"Подготовлено":["Vorbereitet"],\
"Проверьте лимиты, паузы и окна отправки.":["Prüfen Sie Limits, Pausen und Sendezeiten."],\
"Проверьте фильтры журнала.":["Prüfen Sie die Protokollfilter."],\
"Сайт работодателя":["Website des Arbeitgebers"],\
"Снято вами":["Von Ihnen entfernt"],\
"Требуется новое одобрение":["Neue Freigabe erforderlich"],\
"Требуется согласие на автоотклики":["Einwilligung zu Auto-Bewerbungen erforderlich"],\
"Требуется согласие на действия от вашего имени":["Einwilligung zum Handeln in Ihrem Namen erforderlich"],\
"В списке есть компания не из текущей подборки.":["Die Liste enthält ein Unternehmen, das nicht in Ihren aktuellen Treffern ist."],\
"В текущей подборке нет вакансии компании, по которой можно искать рекрутёра.":["In Ihren aktuellen Treffern gibt es keine Stelle dieses Unternehmens, für die sich ein Recruiter suchen ließe."],\
"Название компании не указано.":["Der Name des Unternehmens fehlt."],\
"Нужен список от 1 до {limit} компаний.":["Es wird eine Liste mit 1 bis ",["limit"]," Unternehmen benötigt."],\
"Нужно включить режим «Вы в поиске», чтобы искать контакты рекрутёров.":["Aktivieren Sie „Offen für Angebote“, um Kontakte von Recruitern zu suchen."],\
"Объявление вакансии":["Stellenanzeige"],\
"Поиск рекрутёра временно недоступен.":["Die Recruiter-Suche ist vorübergehend nicht verfügbar."],\
"Проверьте параметры вакансий компании.":["Prüfen Sie die Einstellungen der Stellen des Unternehmens."],\
"Публичный профиль":["Öffentliches Profil"],\
"Публичный профиль LinkedIn":["Öffentliches LinkedIn-Profil"],\
"Сначала добавьте компанию в «Хочу».":["Fügen Sie das Unternehmen zuerst zu den Wunschfirmen hinzu."],\
"Укажите следующий шаг и проверьте дату.":["Geben Sie den nächsten Schritt an und prüfen Sie das Datum."],\
"Вакансия не найдена в текущей подборке.":["Diese Stelle gehört nicht zu Ihren aktuellen Treffern."],\
"Достигнут предел сохранённых контактов.":["Sie haben das Limit für gespeicherte Kontakte erreicht."],\
"Импорт превысит предел сохранённых контактов.":["Dieser Import würde das Limit für gespeicherte Kontakte überschreiten."],\
"Импортированный контакт нельзя редактировать отдельно.":["Ein importierter Kontakt lässt sich nicht einzeln bearbeiten."],\
"Импортированный контакт удаляется повторным импортом списка.":["Um einen importierten Kontakt zu entfernen, importieren Sie die Liste erneut."],\
"Кандидат":["Kandidat"],\
"Список контактов временно недоступен.":["Die Kontaktliste ist vorübergehend nicht verfügbar."],\
"Беседа не найдена.":["Das Gespräch wurde nicht gefunden."],\
"Не удалось прочитать эту страницу истории.":["Diese Verlaufsseite ließ sich nicht laden."],\
"Проверьте идентификатор беседы.":["Prüfen Sie die Gesprächs-ID."],\
"Проверьте параметры истории.":["Prüfen Sie die Verlaufseinstellungen."],\
"Продолжить беседу из истории нельзя.":["Eine Konversation aus dem Verlauf lässt sich nicht fortsetzen."],\
"Документ не найден.":["Dokument nicht gefunden."],\
"Загрузка не собрана: часть файла не дошла. Повторите отправку.":["Upload unvollständig: Ein Teil der Datei ist nicht angekommen. Senden Sie sie erneut."],\
"Предыдущая версия документа недоступна.":["Die vorherige Version des Dokuments ist nicht verfügbar."],\
"Срок хранения должен быть в будущем и не дальше десяти лет.":["Die Aufbewahrungsfrist muss in der Zukunft liegen und darf höchstens zehn Jahre betragen."],\
"Файл не прошёл проверку формата или размера.":["Die Datei hat die Prüfung von Format oder Größe nicht bestanden."],\
"Часть файла не принята.":["Ein Teil der Datei wurde nicht angenommen."],\
"Количество черновиков — от 1 до 50.":["Die Anzahl der Entwürfe muss zwischen 1 und 50 liegen."],\
"Комментарий не может быть длиннее 600 символов.":["Ein Kommentar darf höchstens 600 Zeichen lang sein."],\
"На сегодня черновиков больше нет: лимит {limit} в день":["Für heute gibt es keine weiteren Entwürfe: Das Limit liegt bei ",["limit"]," pro Tag."],\
"Не получилось подготовить черновик. Попробуйте позже.":["Der Entwurf ließ sich nicht erstellen. Versuchen Sie es später noch einmal."],\
"Не удалось обновить темы. Попробуйте позже.":["Die Themen ließen sich nicht aktualisieren. Versuchen Sie es später noch einmal."],\
"Не удалось обновить черновик. Попробуйте позже.":["Der Entwurf ließ sich nicht aktualisieren. Versuchen Sie es später noch einmal."],\
"Опубликованный черновик нельзя изменить.":["Ein veröffentlichter Entwurf lässt sich nicht ändern."],\
"Подтверждённый факт профиля":["Bestätigte Profilangabe"],\
"Проверьте количество тем.":["Prüfen Sie die Anzahl der Themen."],\
"Проверьте статус или текст черновика.":["Prüfen Sie Status oder Text des Entwurfs."],\
"Проверьте тему и текст поста.":["Prüfen Sie Thema und Text des Beitrags."],\
"Проверьте тему.":["Prüfen Sie das Thema."],\
"Профиль удалён. Черновик не сохранён.":["Das Profil wurde gelöscht. Der Entwurf wurde nicht gespeichert."],\
"Резюме":["Lebenslauf"],\
"Следующий пост можно отметить опубликованным не раньше {date}.":["Der nächste Beitrag lässt sich frühestens am ",["date"]," als veröffentlicht markieren."],\
"Сначала одобрите черновик.":["Geben Sie den Entwurf zuerst frei."],\
"Тема не найдена.":["Thema nicht gefunden."],\
"Черновик уже отмечен опубликованным.":["Der Entwurf ist bereits als veröffentlicht markiert."],\
"Эта тема уже использована или скрыта.":["Dieses Thema wurde bereits verwendet oder ausgeblendet."],\
"Место работы изменилось. Обновите профиль и повторите.":["Diese Stelle hat sich geändert. Laden Sie Ihr Profil neu und versuchen Sie es erneut."],\
"Позиция опыта изменилась. Обновите профиль и повторите.":["Dieser Erfahrungseintrag hat sich geändert. Laden Sie Ihr Profil neu und versuchen Sie es erneut."],\
"В профиль переносятся только ваши доклады, код и публикации.":["Nur Ihre Vorträge, Ihr Code und Ihre Veröffentlichungen lassen sich Ihrem Profil hinzufügen."],\
"Выберите отметку для пункта.":["Wählen Sie eine Markierung für diesen Punkt."],\
"Находка больше недоступна.":["Dieser Fund ist nicht mehr verfügbar."],\
"Эта находка не в профиле.":["Dieser Fund ist nicht in Ihrem Profil."],\
"Эта находка уже в профиле.":["Dieser Fund ist bereits in Ihrem Profil."],\
"Эта отметка не подходит к находке.":["Diese Markierung passt nicht zu diesem Fund."],\
"Выберите одно из действий для находки.":["Wählen Sie eine der Aktionen für diesen Fund."],\
"Находки можно отметить после проверки.":["Funde lassen sich markieren, sobald die Prüfung abgeschlossen ist."],\
"Нужна сессия кандидата.":["Melden Sie sich an, um fortzufahren."],\
"Один из выбранных источников не подключён.":["Eine der gewählten Quellen ist nicht verbunden."],\
"Подтвердите, что выбранные данные ваши, и выберите запросы.":["Bestätigen Sie, dass die ausgewählten Daten Ihnen gehören, und wählen Sie, wonach gesucht werden soll."],\
"Скоро: ждёт утверждения текста согласия.":["Bald verfügbar: Der Text der Einwilligung wartet auf Freigabe."],\
"Сначала выдайте согласие на цифровой след.":["Geben Sie zuerst Ihre Einwilligung zur Prüfung Ihrer Online-Präsenz."],\
"Согласие было отозвано. Обновите страницу.":["Ihre Einwilligung wurde widerrufen. Laden Sie die Seite neu."],\
"Сохранение результата временно недоступно.":["Das Ergebnis lässt sich gerade nicht speichern."],\
"Удаление результатов временно недоступно.":["Ergebnisse lassen sich gerade nicht löschen."],\
"Код не подошёл. Запросите новый.":["Der Code ist ungültig. Fordern Sie einen neuen an."],\
"Код уже отправлен. Новый можно запросить позже.":["Ein Code wurde bereits gesendet. Einen neuen können Sie später anfordern."],\
"Обновите согласие, чтобы создавать аккаунты на сайтах.":["Aktualisieren Sie Ihre Einwilligung, um Konten auf Websites zu erstellen."],\
"Откройте приложение OpenQareer на Mac.":["Öffnen Sie die OpenQareer-App auf Ihrem Mac."],\
"Письма видит только владелец аккаунта.":["Nur der Kontoinhaber kann diese E-Mails sehen."],\
"Письмо или аккаунт не найдены.":["E-Mail oder Konto nicht gefunden."],\
"Подтвердите доступ к письмам кодом с личной почты.":["Bestätigen Sie den Zugriff auf Ihre E-Mails mit dem Code aus Ihrem persönlichen Postfach."],\
"Подтвердите почту в аккаунте.":["Bestätigen Sie Ihre E-Mail-Adresse in Ihrem Konto."],\
"Файл не найден.":["Datei nicht gefunden."],\
"Версия изменилась. Обновите её и повторите действие.":["Diese Version hat sich geändert. Laden Sie sie neu und versuchen Sie es erneut."],\
"Версия резюме не найдена.":["Lebenslaufversion nicht gefunden."],\
"Ключ запроса уже использован для другой версии резюме.":["Dieser Anfrageschlüssel wird bereits für eine andere Lebenslaufversion verwendet."],\
"Мастер-резюме изменилось. Обновите список версий и повторите действие.":["Ihr Haupt-Lebenslauf hat sich geändert. Laden Sie die Liste der Versionen neu und versuchen Sie es erneut."],\
"Некорректный курсор.":["Ungültiger Cursor."],\
"Нужен заголовок Idempotency-Key с UUID запроса.":["Ein Idempotency-Key-Header mit einer Anfrage-UUID ist erforderlich."],\
"Передайте либо версию резюме, либо требования для проверки.":["Senden Sie entweder eine Lebenslaufversion oder Anforderungen zur Prüfung."],\
"Проверьте введённые данные.":["Prüfen Sie Ihre Angaben."],\
"Снимок в этом статусе нельзя изменить.":["Ein Stand mit diesem Status lässt sich nicht ändern."],\
"Сохранённая вакансия":["Gemerkte Stelle"],\
"Требования, указанные кандидатом":["Vom Kandidaten angegebene Anforderungen"],\
"В документе не нашлось ни одного факта для профиля. Проверьте файл или добавьте опыт вручную.":["Im Dokument wurden keine Fakten für Ihr Profil gefunden. Prüfen Sie die Datei oder tragen Sie Ihre Erfahrung manuell ein."],\
"Обновите приложение, чтобы сохранить резюме.":["Aktualisieren Sie die App, um den Lebenslauf zu speichern."],\
"Один из фактов не найден — обновите страницу и повторите.":["Einer der Fakten wurde nicht gefunden. Laden Sie die Seite neu und versuchen Sie es erneut."],\
"Элемент памяти не найден.":["Das Gedächtniselement wurde nicht gefunden."],\
"Выберите один из пяти статусов.":["Wählen Sie einen der fünf Status."],\
"Версия согласия устарела или не существует.":["Diese Version der Einwilligung ist veraltet oder existiert nicht."],\
"Неизвестная возможность профиля.":["Unbekannte Profilfunktion."],\
"Отзыв согласия временно недоступен.":["Sie können die Einwilligung gerade nicht widerrufen."],\
"Поле versionId обязательно.":["Das Feld versionId ist erforderlich."],\
"Согласие не сохранилось":["Einwilligung nicht gespeichert"],\
"Сохранение согласия временно недоступно.":["Die Einwilligung lässt sich gerade nicht speichern."],\
"Текст согласия находится на согласовании и пока не может быть принят.":["Dieser Einwilligungstext wird noch geprüft und kann noch nicht akzeptiert werden."],\
"В предложении нет проверяемого раздела профиля и новой формулировки.":["Der Vorschlag enthält weder einen prüfbaren Profilabschnitt noch eine neue Formulierung."],\
"Диспетчер карьерных команд недоступен.":["Der Dispatcher für Karrierebefehle ist nicht verfügbar."],\
"Команда не найдена.":["Der Befehl wurde nicht gefunden."],\
"Предложение было отклонено.":["Der Vorschlag wurde abgelehnt."],\
"Профиль изменился после подготовки. Обновите предложение перед применением.":["Ihr Profil hat sich nach der Vorbereitung geändert. Aktualisieren Sie den Vorschlag, bevor Sie ihn übernehmen."],\
"Раздел профиля изменился. Обновите предложение ИИ-консультанта.":["Der Profilabschnitt hat sich geändert. Aktualisieren Sie den Vorschlag des KI-Coachs."],\
"Такого предложения нет в сохранённом карьерном ходе.":["Dieser Vorschlag ist im gespeicherten Karriereschritt nicht enthalten."],\
"Для создания записи передайте Idempotency-Key в формате UUID.":["Senden Sie zum Anlegen eines Eintrags einen Idempotency-Key im UUID-Format."],\
"Ключ идемпотентности уже использован с другими данными.":["Dieser Idempotenzschlüssel wurde bereits mit anderen Daten verwendet."],\
"Проверьте данные карьерного дневника.":["Prüfen Sie die Angaben im Tagebuch."],\
"Такой задачи в плане нет.":["Diese Aufgabe steht nicht im Plan."],\
"Такой цели нет.":["Dieses Ziel wurde nicht gefunden."],\
"В дневнике слишком много записей.":["Das Tagebuch enthält zu viele Einträge."],\
"Запись не из этой недели.":["Dieser Eintrag stammt nicht aus dieser Woche."],\
"Проверьте дату.":["Prüfen Sie das Datum."],\
"Проверьте поле.":["Prüfen Sie das Feld."],\
"Место работы в профиле изменилось. Обновите страницу и выберите его снова.":["Diese Stelle hat sich in Ihrem Profil geändert. Laden Sie die Seite neu und wählen Sie sie erneut."],\
"Проверьте строку для профиля.":["Prüfen Sie die Zeile für Ihr Profil."],\
"Уберите из строки внутренние цифры работодателя.":["Entfernen Sie interne Zahlen Ihres Arbeitgebers aus der Zeile."],\
"Цель ещё не достигнута.":["Das Ziel ist noch nicht erreicht."],\
"Цель не найдена.":["Ziel nicht gefunden."],\
"Вес в сумме — {sum} %, нужно 100 %.":["Die Gewichte ergeben zusammen ",["sum"]," %. Es müssen 100 % sein."],\
"Загрузка не найдена.":["Upload nicht gefunden."],\
"На сегодня разборов достаточно, продолжите завтра.":["Sie haben das Upload-Limit für heute erreicht. Machen Sie morgen weiter."],\
"Не нашли показатели.":["Wir haben keine Kennzahlen gefunden."],\
"Не получилось прочитать файл.":["Die Datei konnte nicht gelesen werden."],\
"Не получилось разобрать KPI.":["Die KPIs konnten nicht verarbeitet werden."],\
"Показатели уже принимаются.":["Die Kennzahlen werden bereits hinzugefügt."],\
"Проверьте загруженные данные.":["Prüfen Sie die hochgeladenen Daten."],\
"Архивное место работы доступно только для чтения.":["Diese Stelle ist archiviert, Sie können sie nur ansehen."],\
"В плане уже 100 задач.":["Der Plan hat bereits 100 Aufgaben."],\
"На карте уже 100 строк.":["Die Karte hat bereits 100 Einträge."],\
"План адаптации закрыт.":["Dieser Einarbeitungsplan ist abgeschlossen."],\
"Повторите действие.":["Versuchen Sie es erneut."],\
"Место работы в профиле изменилось. Обновите страницу.":["Diese Stelle hat sich in Ihrem Profil geändert. Laden Sie die Seite neu."],\
"Место работы не найдено.":["Arbeitsstelle nicht gefunden."],\
"Напишите результат.":["Geben Sie das Ergebnis ein."],\
"Название роли не прочиталось.":["Die Rollenbezeichnung konnte nicht gelesen werden."],\
"Неизвестный исход.":["Unbekanntes Ergebnis."],\
"Переписка изменилась.":["Die Unterhaltung hat sich geändert."],\
"Проверьте ответ.":["Prüfen Sie die Antwort."],\
"Прошлый ответ ещё не ушёл.":["Die letzte Antwort wurde noch nicht gesendet."],\
"Запросите ответ заново.":["Fordern Sie die Antwort erneut an."],\
"Не удалось завершить ответ. Повторите действие.":["Die Antwort konnte nicht abgeschlossen werden. Wiederholen Sie die Aktion."],\
"Ответ не найден.":["Die Antwort wurde nicht gefunden."],\
"Объект не найден.":["Das Objekt wurde nicht gefunden."],\
"Откройте обсуждение из карьерного дневника.":["Öffnen Sie die Diskussion aus Ihrem Karrieretagebuch."],\
"Сократите вопрос до 7000 символов.":["Kürzen Sie die Frage auf 7000 Zeichen."],\
"Компания не найдена в реестре":["Das Unternehmen wurde im Register nicht gefunden"],\
"Источник неизвестен":["Quelle unbekannt"],\
"Публичный источник":["Öffentliche Quelle"],\
"Защищённый маршрут LinkedIn сейчас не настроен.":["Die gesicherte LinkedIn-Verbindung ist derzeit nicht eingerichtet."],\
"Неверная настройка.":["Ungültige Einstellung."],\
"Неверное состояние обхода.":["Ungültiger Zustand des Durchlaufs."],\
"Площадка не подключена.":["Das Jobportal ist nicht verbunden."],\
"Запись не найдена.":["Aufnahme nicht gefunden."],\
"По этой записи уже есть решение.":["Zu diesem Eintrag gibt es bereits eine Entscheidung."],\
"Проверьте запись.":["Prüfen Sie die Aufnahme."],\
"Проверьте раздел.":["Prüfen Sie den Bereich."],\
"Диалог стал слишком длинным. Начните новый.":["Dieser Chat ist zu lang geworden. Beginnen Sie einen neuen."],\
"Диалоги этого месяца закончились.":["Die Chats dieses Monats sind aufgebraucht."],\
"Слишком много запросов. Попробуйте позже.":["Zu viele Anfragen. Versuchen Sie es später erneut."],\
"Тариф сейчас не удалось проверить. Попробуйте ещё раз через минуту.":["Ihren Tarif konnten wir gerade nicht prüfen. Versuchen Sie es in einer Minute erneut."],\
"Профиль ограничений заполнен неверно":["Das Profil der Einschränkungen ist falsch ausgefüllt"],\
"Отклик ещё не отправлен.":["Die Bewerbung wurde noch nicht gesendet."],\
"ИИ-консультант не успел подготовить формулировки. Попробуйте ещё раз.":["Der KI-Coach konnte die Formulierungen nicht rechtzeitig vorbereiten. Versuchen Sie es erneut."],\
"ИИ-консультант сейчас недоступен.":["Der KI-Coach ist derzeit nicht verfügbar."],\
"Пункт пустой или слишком длинный, либо все пункты убраны. Поправьте и примите снова.":["Ein Punkt ist leer oder zu lang, oder alle Punkte wurden entfernt. Korrigieren Sie das und übernehmen Sie erneut."],\
"Факты или места работы изменились. Обновите профиль, и ИИ-консультант предложит заново.":["Fakten oder Arbeitsstellen haben sich geändert. Aktualisieren Sie das Profil, dann macht der KI-Coach neue Vorschläge."],\
"Эта правка уже отменена.":["Diese Änderung wurde bereits rückgängig gemacht."],\
"Запись изменилась. Откройте её снова.":["Dieser Eintrag hat sich geändert. Öffnen Sie ihn erneut."],\
"Исправить не получилось, запись прежняя.":["Die Korrektur hat nicht geklappt. Der Eintrag ist unverändert."],\
"Правка не прошла проверку.":["Die Änderung hat die Prüfung nicht bestanden."],\
"Не получилось подготовить правку. Попробуйте ещё раз.":["Die Änderung konnte nicht vorbereitet werden. Versuchen Sie es erneut."],\
"Проверьте место работы.":["Prüfen Sie die Arbeitsstelle."],\
"Проценты этого месяца посчитаны. Обновление — в начале следующего месяца.":["Sie haben die Übereinstimmungswerte dieses Monats aufgebraucht. Sie werden zu Beginn des nächsten Monats erneuert."],\
"Проценты этого периода посчитаны. Обновление — в начале следующего периода.":["Sie haben die Übereinstimmungswerte dieses Zeitraums aufgebraucht. Sie werden zu Beginn des nächsten Zeitraums erneuert."],\
"Сейчас не получилось начать расчёт. Попробуйте ещё раз через минуту.":["Die Berechnung konnte nicht gestartet werden. Versuchen Sie es in einer Minute erneut."],\
"Это не адрес страницы.":["Das ist keine Webadresse."],\
"Впишите ответ сайта.":["Geben Sie die Antwort der Website ein."],\
"У этой находки нет адреса для проверки.":["Dieser Fund hat keine Adresse zum Prüfen."],\
"Не удалось подготовить резюме. Подготовьте его, чтобы одобрить письмо.":["Ihr Lebenslauf konnte nicht vorbereitet werden. Bereiten Sie ihn vor, um das Anschreiben freizugeben."],\
"Выберите одну из целей.":["Wählen Sie eines der Ziele."],\
"Сначала добавьте место работы.":["Fügen Sie zuerst Ihre Arbeitsstelle hinzu."],\
"Запрос отклонён: источник страницы не подтверждён.":["Anfrage abgelehnt: Der Ursprung der Seite ist nicht bestätigt."],\
"Подтвердите email, чтобы открыть кабинет.":["Bestätigen Sie Ihre E-Mail-Adresse, um Ihr Konto zu öffnen."],\
"Анкета не найдена.":["Dieses Bewerbungsformular wurde nicht gefunden."],\
"Вопросы анкеты не прочитались.":["Die Fragen des Formulars konnten nicht gelesen werden."],\
"Проверьте ответы.":["Prüfen Sie Ihre Antworten."],\
"Выберите резюме hh.ru.":["Wählen Sie einen hh.ru-Lebenslauf."],\
"Резюме hh.ru не прочитались. Повторите.":["Ihre hh.ru-Lebensläufe konnten nicht gelesen werden. Versuchen Sie es erneut."],\
"Выберите резюме hh.ru ещё раз: его разделы не прочитаны.":["Wählen Sie Ihren hh.ru-Lebenslauf erneut. Seine Abschnitte konnten nicht gelesen werden."],\
"Другой вариант не собрался. Попробуйте позже.":["Eine weitere Version konnte nicht geschrieben werden. Versuchen Sie es später erneut."],\
"Проверьте правку.":["Prüfen Sie Ihre Änderung."],\
"Такой правки больше нет. Откройте разбор заново.":["Diese Änderung ist nicht mehr verfügbar. Öffnen Sie die Auswertung erneut."],\
"hh.ru не подтвердил отклик. Проверьте его на hh.ru.":["hh.ru hat Ihre Bewerbung nicht bestätigt. Prüfen Sie sie auf hh.ru."],\
"hh.ru просил проверку. Следующий отклик через hh.ru — через час.":["hh.ru hat eine Prüfung verlangt. In einer Stunde können Sie sich wieder über hh.ru bewerben."],\
"Вы уже откликнулись на эту вакансию через hh.ru.":["Sie haben sich auf diese Stelle bereits über hh.ru beworben."],\
"Исход этого отклика уже записан.":["Das Ergebnis dieser Bewerbung ist bereits erfasst."],\
"На hh.ru по этому адресу другая вакансия. Отклик не отправлен.":["Dieser hh.ru-Link führt zu einer anderen Stelle. Ihre Bewerbung wurde nicht gesendet."],\
"На сегодня отклики через hh.ru закончились. Завтра можно продолжить.":["Die hh.ru-Bewerbungen für heute sind aufgebraucht. Morgen können Sie weitermachen."],\
"Не указана вакансия.":["Keine Stelle angegeben."],\
"Отправить отклик":["Bewerbung senden"],\
"Подтвердите отклик и выберите резюме.":["Bestätigen Sie die Bewerbung und wählen Sie einen Lebenslauf."],\
"Резюме под вакансию ещё не готово. Повторите его создание.":["Der angepasste Lebenslauf ist noch nicht fertig. Erstellen Sie ihn erneut."],\
"Резюме под вакансию не создано. Повторите.":["Der angepasste Lebenslauf wurde nicht erstellt. Versuchen Sie es erneut."],\
"Сначала выберите резюме hh.ru.":["Wählen Sie zuerst einen hh.ru-Lebenslauf."],\
"Такого отклика нет.":["Diese Bewerbung wurde nicht gefunden."],\
"Этого резюме нет среди ваших резюме на hh.ru. Выберите его заново.":["Dieser Lebenslauf gehört nicht zu Ihren hh.ru-Lebensläufen. Wählen Sie ihn erneut."],\
"Такого API-маршрута нет.":["Diese API-Route gibt es nicht."],\
"Голоса ещё не разделены.":["Die Stimmen sind noch nicht getrennt."],\
"Неверные данные разбора.":["Die Daten der Auswertung sind ungültig."],\
"Обновите список записей.":["Aktualisieren Sie die Liste der Aufnahmen."],\
"Проверьте тренировку.":["Prüfen Sie die Übung."],\
"OpenQareer: вопросы на собеседовании с разбором ответов":["OpenQareer: Fragen im Vorstellungsgespräch mit erklärten Antworten"],\
"Вопросы на собеседовании":["Fragen im Vorstellungsgespräch"],\
"Вопросы на собеседовании по профессиям":["Fragen im Vorstellungsgespräch nach Beruf"],\
"Главная":["Startseite"],\
"Неверные данные завершения записи.":["Die Aufnahme ließ sich nicht abschließen: Einige Daten sind ungültig."],\
"Неверный источник записи.":["Die Quelle der Aufnahme ist ungültig."],\
"Ключ записи недействителен.":["Der Aufnahmeschlüssel ist ungültig."],\
"Расшифровка занята, повторите.":["Die Transkription ist ausgelastet. Versuchen Sie es erneut."],\
"Сегмент больше 25 МБ.":["Das Segment ist größer als 25 MB."],\
"Сегмент записи не принят: проверьте поля и файл.":["Das Segment der Aufnahme wurde nicht akzeptiert. Prüfen Sie die Felder und die Datei."],\
"Выберите роль для тренировки.":["Wählen Sie eine Rolle zum Üben."],\
"Для мок-интервью нужен платный тариф.":["Probeinterviews brauchen einen kostenpflichtigen Tarif."],\
"Обновите состояние тренировки и повторите действие.":["Laden Sie die Übung neu und versuchen Sie es erneut."],\
"Ответ уже записан. Выберите «Ответить ещё раз», чтобы заменить его.":["Diese Frage ist bereits beantwortet. Wählen Sie „Erneut antworten“, um die Antwort zu ersetzen."],\
"Откройте текущий вопрос.":["Öffnen Sie die aktuelle Frage."],\
"Подтвердите начало новой тренировки.":["Bestätigen Sie, dass Sie eine neue Übung starten möchten."],\
"Проверьте действие тренировки.":["Prüfen Sie die Aktion der Übung."],\
"Проверьте идентификатор тренировки.":["Prüfen Sie die ID der Übung."],\
"Проверьте ответ и номер вопроса.":["Prüfen Sie die Antwort und die Fragenummer."],\
"Проверьте параметры тренировки.":["Prüfen Sie die Einstellungen der Übung."],\
"Продолжите или остановите текущую тренировку.":["Setzen Sie die aktuelle Übung fort oder beenden Sie sie."],\
"Тренировка уже изменилась. Обновите экран.":["Die Übung hat sich geändert. Laden Sie die Seite neu."],\
"Это действие недоступно для текущего вопроса.":["Diese Aktion ist für die aktuelle Frage nicht verfügbar."],\
"Не удалось сохранить стратегию. Попробуйте позже.":["Die Strategie konnte nicht gespeichert werden. Versuchen Sie es später erneut."],\
"Проверьте стратегию: от 3 до 5 тем, частота — раз в неделю или раз в 2 недели.":["Prüfen Sie die Strategie: 3 bis 5 Themen, Häufigkeit – einmal pro Woche oder alle 2 Wochen."],\
"Хлебные крошки":["Navigationspfad"],\
"Отклик уже отправляется через hh.ru.":["Diese Bewerbung wird bereits über hh.ru gesendet."],\
"Проверьте вакансию.":["Prüfen Sie die Stelle."],\
"Сначала отправьте отклики из очереди.":["Senden Sie zuerst die Bewerbungen aus Ihrer Warteschlange."],\
"Неизвестное значение фильтра вакансий":["Unbekannter Wert des Stellenfilters"],\
"Участник OpenQareer":["OpenQareer-Mitglied"],\
"Готово — OpenQareer":["Erledigt · OpenQareer"],\
"Запрос не принят.":["Die Anfrage wurde nicht angenommen."],\
"Настройки писем — OpenQareer":["E-Mail-Einstellungen · OpenQareer"],\
"Настройки писем обновлены":["E-Mail-Einstellungen aktualisiert"],\
"Не удалось продолжить этот список. Обновите страницу.":["Diese Liste konnte nicht weiter geladen werden. Laden Sie die Seite neu."],\
"Необязательные письма отключены. Обязательные сообщения останутся включены.":["Optionale E-Mails sind aus. Wichtige Nachrichten erhalten Sie weiterhin."],\
"Обязательные сообщения о безопасности и платежах останутся включены.":["Wichtige Nachrichten zu Sicherheit und Zahlungen erhalten Sie weiterhin."],\
"Отписаться":["Abmelden"],\
"Отписаться от необязательных писем?":["Von optionalen E-Mails abmelden?"],\
"Подключение Telegram пока недоступно.":["Die Verbindung mit Telegram ist noch nicht verfügbar."],\
"Проверьте настройки события.":["Prüfen Sie die Ereigniseinstellungen."],\
"Проверьте параметры списка уведомлений.":["Prüfen Sie die Parameter der Benachrichtigungsliste."],\
"Проверьте уведомление.":["Prüfen Sie die Benachrichtigung."],\
"Ссылка недействительна или устарела.":["Dieser Link ist ungültig oder abgelaufen."],\
"Уведомление не найдено.":["Benachrichtigung nicht gefunden."],\
"Уведомления OpenQareer подключены. Управлять ими можно в настройках аккаунта.":["Die Benachrichtigungen von OpenQareer sind verbunden. Sie können sie in den Kontoeinstellungen verwalten."],\
"Резюме прочиталось не полностью, профиль не менялся. Повторите.":["Der Lebenslauf wurde nicht vollständig gelesen, das Profil wurde nicht geändert. Versuchen Sie es erneut."],\
"Не удалось войти. Войдите по паролю.":["Die Anmeldung ist fehlgeschlagen. Melden Sie sich mit Ihrem Passwort an."],\
"Введите код из приложения.":["Geben Sie den Code aus Ihrer App ein."],\
"Введите пароль.":["Geben Sie Ihr Passwort ein."],\
"Пароль указан неверно.":["Das Passwort ist falsch."],\
"Ключ не найден.":["Schlüssel nicht gefunden."],\
"Начните добавление заново.":["Starten Sie das Hinzufügen des Geräts neu."],\
"Не удалось добавить устройство. Попробуйте ещё раз.":["Das Gerät konnte nicht hinzugefügt werden. Versuchen Sie es erneut."],\
"Это устройство уже добавлено.":["Dieses Gerät wurde bereits hinzugefügt."],\
"Выберите тариф для заявки.":["Wählen Sie einen Tarif für Ihre Anfrage."],\
"Заявки временно не принимаются.":["Anfragen sind vorübergehend nicht möglich."],\
"Выберите один из ответов.":["Wählen Sie eine der Antworten."],\
"Сначала выберите профессию.":["Wählen Sie zuerst einen Bereich."],\
"Не удалось сохранить.":["Speichern nicht möglich."],\
"С тех пор это место изменилось. Вернуть правку нельзя.":["Dieser Eintrag hat sich seitdem geändert, daher lässt sich die Änderung nicht wiederherstellen."],\
"Слишком много загрузок фото. Попробуйте через час.":["Zu viele Foto-Uploads. Versuchen Sie es in einer Stunde erneut."],\
"Укажите сумму в рублях целым числом.":["Geben Sie den Betrag in Rubel als ganze Zahl ein."],\
"Правки не найдены.":["Änderungen nicht gefunden."],\
"Проверьте текст правок.":["Prüfen Sie den Text der Änderungen."],\
"Эти правки уже изменились. Обновите беседу.":["Diese Änderungen sind nicht mehr aktuell. Aktualisieren Sie das Gespräch."],\
"Для этой записи действие недоступно.":["Diese Aktion ist für diesen Eintrag nicht verfügbar."],\
"Сначала подготовьте письмо.":["Bereiten Sie zuerst das Anschreiben vor."],\
"Слишком много запросов. Повторите действие позже.":["Zu viele Anfragen. Versuchen Sie es später erneut."],\
"Слишком много запросов. Повторите действие через {minutes, plural, one {# минуту} few {# минуты} many {# минут} other {# минут}}.":["Zu viele Anfragen. Versuchen Sie es in ",["minutes","plural",{"one":["#"," Minute"],"other":["#"," Minuten"]}]," erneut."],\
"Вакансия не найдена в серверном пуле.":["Die Stelle wurde im Server-Pool nicht gefunden."],\
"Вакансия снята или обновилась — обновите список.":["Diese Stelle wurde entfernt oder aktualisiert. Laden Sie die Liste neu."],\
"Данные вакансии должны поступать из серверного пула.":["Die Stellendaten müssen aus dem Server-Pool stammen."],\
"Нужно согласие «Вы в поиске» в Профиле, чтобы искать контакт нанимающего.":["Um Kontakte der Personalverantwortlichen zu suchen, ist die Einwilligung „Offen für Angebote“ im Profil nötig."],\
"Поиск контактов временно недоступен. Попробуйте ещё раз позже.":["Die Kontaktsuche ist vorübergehend nicht verfügbar. Versuchen Sie es später erneut."],\
"Контакт нельзя менять после отправки запроса":["Den Kontakt können Sie nach dem Senden der Anfrage nicht mehr ändern"],\
"Недопустимый переход":["Dieser Schritt ist gerade nicht verfügbar"],\
"Отклик не найден":["Diese Bewerbung wurde nicht gefunden"],\
"Питч содержит давление или выдаёт знакомство за личную работу вместе":["Die Nachricht ist zu aufdringlich oder behauptet, Sie hätten zusammengearbeitet, obwohl Sie sich nur kennen"],\
"Сначала выберите контакт":["Wählen Sie zuerst einen Kontakt"],\
"Выберите причину из списка.":["Wählen Sie einen Grund aus der Liste."],\
"Ответьте «да» или «нет».":["Antworten Sie mit Ja oder Nein."],\
"Отметка не распознана.":["Unbekannte Markierung."],\
"Причину отмечают у отказа.":["Einen Grund können Sie nur bei einer Absage angeben."],\
"По этой стране расчёта нет.":["Für dieses Land gibt es keine Berechnung."],\
"Укажите страну или город.":["Geben Sie ein Land oder eine Stadt an."],\
"Города не прочитались.":["Die Städte konnten nicht geladen werden."],\
"Подтвердите согласие на данные о переезде перед сохранением.":["Bestätigen Sie vor dem Speichern Ihre Einwilligung zu den Umzugsdaten."],\
"Проверьте список мест.":["Prüfen Sie die Liste der Orte."],\
"Анкета изменилась. Загрузите актуальную версию.":["Der Fragebogen wurde geändert. Laden Sie die aktuelle Version."],\
"В импортированном профиле нет распознанных языков.":["Im importierten Profil wurden keine Sprachen erkannt."],\
"Версия анкеты имеет неверный формат.":["Die Version des Fragebogens hat ein ungültiges Format."],\
"Версия согласия устарела.":["Diese Version der Einwilligung ist veraltet."],\
"Не удалось прочитать анкету.":["Der Fragebogen konnte nicht geladen werden."],\
"Не удалось прочитать запрос импорта.":["Die Importanfrage konnte nicht gelesen werden."],\
"Не удалось сохранить анкету.":["Der Fragebogen konnte nicht gespeichert werden."],\
"Обновите анкету перед сохранением.":["Aktualisieren Sie den Fragebogen vor dem Speichern."],\
"Проверьте версию согласия.":["Prüfen Sie die Version der Einwilligung."],\
"Проверьте поля шага анкеты.":["Prüfen Sie die Felder dieses Fragebogenschritts."],\
"Проверьте текущий шаг анкеты.":["Prüfen Sie den aktuellen Fragebogenschritt."],\
"Сначала импортируйте профиль LinkedIn с языками.":["Importieren Sie zuerst ein LinkedIn-Profil mit Sprachangaben."],\
"Сначала предоставьте отдельное согласие на анкету релокации.":["Erteilen Sie zuerst die separate Einwilligung zum Umzugsfragebogen."],\
"Такого шага анкеты нет.":["Diesen Fragebogenschritt gibt es nicht."],\
"Текст согласия ожидает проверки и пока не может быть принят.":["Der Einwilligungstext wird noch geprüft und kann noch nicht akzeptiert werden."],\
"Включите раздел «Страны и релокация» и подтвердите согласие перед сохранением.":["Aktivieren Sie den Bereich „Länder und Umzug“ und bestätigen Sie Ihre Einwilligung, bevor Sie speichern."],\
"Не удалось сохранить расчёт. Повторите запрос.":["Die Berechnung konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Проверьте параметры страницы.":["Prüfen Sie die Seitenparameter."],\
"Проверьте поля расчёта и повторите сохранение.":["Prüfen Sie die Felder der Berechnung und speichern Sie erneut."],\
"Расчёт не найден.":["Diese Berechnung wurde nicht gefunden."],\
"Сохранено 50 расчётов. Удалите ненужный перед добавлением.":["Es sind 50 Berechnungen gespeichert. Löschen Sie eine nicht benötigte, bevor Sie eine neue hinzufügen."],\
"Этот запрос уже сохранил другой расчёт. Создайте новую версию.":["Mit dieser Anfrage wurde bereits eine andere Berechnung gespeichert. Erstellen Sie eine neue Version."],\
"Перед запуском проверьте план запросов цифрового следа.":["Prüfen Sie vor dem Start den Abfrageplan für Ihre Online-Präsenz."],\
"Вставьте ссылку на вакансию или её текст.":["Fügen Sie einen Link zur Stelle oder ihren Text ein."],\
"Не удалось посчитать страницы.":["Die Seiten konnten nicht gezählt werden."],\
"Резюме не прошло проверку полей.":["Einige Felder im Lebenslauf sind ungültig."],\
"Не помещается на две страницы. Сначала уберите другой пункт.":["Das passt nicht auf zwei Seiten. Entfernen Sie zuerst einen anderen Punkt."],\
"Перевод не собрался. Повторите.":["Die Übersetzung hat nicht geklappt. Versuchen Sie es erneut."],\
"Резюме изменилось. Откройте его снова.":["Ihr Lebenslauf hat sich geändert. Öffnen Sie ihn erneut."],\
"Этого числа нет в профиле.":["Diese Zahl steht nicht in Ihrem Profil."],\
"Ожидается hidden: true или false.":["Erwartet wird hidden: true oder false."],\
"Резюме ещё не загружено.":["Noch kein Lebenslauf hochgeladen."],\
"Кейс не найден.":["Dieser Fall wurde nicht gefunden."],\
"Проверка не найдена.":["Diese Prüfung wurde nicht gefunden."],\
"Сначала завершите оценку кейса.":["Schließen Sie zuerst die Bewertung des Falls ab."],\
"«{skill}» нет среди требований этой вакансии.":[["skill"]," gehört nicht zu den Anforderungen dieser Stelle."],\
"Требования этой вакансии ещё не разобраны.":["Die Anforderungen dieser Stelle wurden noch nicht gelesen."],\
"Не удалось получить оценку. Ваш ответ сохранён; повторите попытку.":["Ihre Antwort konnte nicht bewertet werden. Sie ist gespeichert, Sie können es erneut versuchen."],\
"Проверка изменилась. Обновите экран и повторите действие.":["Die Prüfung hat sich geändert. Laden Sie die Seite neu und versuchen Sie es erneut."],\
"Нет активных принятых предложений для отмены.":["Es gibt keine angenommenen Vorschläge zum Rückgängigmachen."],\
"Список предложений изменился. Обновите экран.":["Die Vorschläge haben sich geändert. Laden Sie die Seite neu."],\
"Список фактов изменился.":["Die Liste der Fakten hat sich geändert."],\
"Фактов для добавления нет.":["Es gibt keine Fakten zum Hinzufügen."],\
"Вы запросили удаление данных: вход закрыт, {day} они сотрутся. Чтобы вернуть аккаунт, напишите на privacy@openqareer.com.":["Sie haben die Löschung Ihrer Daten beantragt: Die Anmeldung ist gesperrt, die Daten werden am ",["day"]," gelöscht. Um Ihr Konto zurückzuerhalten, schreiben Sie an privacy@openqareer.com."],\
"Проверьте формат и длину переданных данных.":["Prüfen Sie Format und Länge Ihrer Eingaben."],\
"Сервис не завершил запрос. Повторите попытку позже.":["Die Anfrage konnte nicht abgeschlossen werden. Versuchen Sie es später erneut."],\
"Хранилище занято обновлением вакансий. Повторите через несколько секунд.":["Die Stellenangebote werden gerade aktualisiert. Versuchen Sie es in einigen Sekunden erneut."],\
"Список вакансий не распознан.":["Die Liste der Stellen konnte nicht gelesen werden."],\
"Введите 6 цифр из письма.":["Geben Sie die 6 Ziffern aus der E-Mail ein."],\
"Документы обновились, пока была открыта страница. Обновите страницу и примите действующую редакцию.":["Die Dokumente wurden aktualisiert, während die Seite geöffnet war. Laden Sie die Seite neu und akzeptieren Sie die aktuelle Fassung."],\
"Неверный часовой пояс IANA":["Ungültige IANA-Zeitzone"],\
"Нужен либо файл целиком, либо идентификатор собранной загрузки.":["Senden Sie entweder die ganze Datei oder die ID eines zusammengesetzten Uploads."],\
"Примите пользовательское соглашение, политику обработки персональных данных и согласие — без этого регистрация невозможна.":["Akzeptieren Sie die Nutzungsbedingungen, die Datenschutzerklärung und die Einwilligung. Ohne sie ist keine Registrierung möglich."],\
"Поле granted должно быть true или false.":["Das Feld granted muss true oder false sein."],\
"Сохранение согласия временно недоступно. Попробуйте ещё раз позже.":["Die Einwilligung lässt sich gerade nicht speichern. Versuchen Sie es später erneut."],\
"Такого раздела нет.":["Diesen Bereich gibt es nicht."],\
"Не получилось":["Das hat nicht geklappt"],\
"Навык уже подтверждён, неудачная попытка его не меняет.":["Diese Fähigkeit ist bereits bestätigt; ein misslungener Versuch ändert daran nichts."],\
"не подтверждено":["nicht bestätigt"],\
"Попытка не найдена.":["Dieser Versuch wurde nicht gefunden."],\
"Результат этой попытки уже записан или ещё не получен.":["Das Ergebnis dieses Versuchs ist bereits gespeichert oder liegt noch nicht vor."],\
"Такого навыка нет в профиле.":["Diese Fähigkeit ist nicht in Ihrem Profil."],\
"Тест сейчас не собрать. Попробуйте позже.":["Der Test kann gerade nicht erstellt werden. Versuchen Sie es später erneut."],\
"Тест уже собирается. Подождите несколько секунд.":["Der Test wird bereits erstellt. Warten Sie einige Sekunden."],\
"Эта попытка уже сдана.":["Dieser Versuch wurde bereits abgegeben."],\
"Этот навык тестом не проверить. Разберите его в беседе с ИИ-консультантом.":["Diese Fähigkeit lässt sich nicht per Test prüfen. Besprechen Sie sie im Chat mit Ihrem KI-Coach."],\
"Квиз не найден.":["Dieses Quiz wurde nicht gefunden."],\
"Абзац этого поля уже есть в вопросе":["Für dieses Feld gibt es in der Frage bereits einen Absatz"],\
"У абзаца нет факта-источника":["Dem Absatz fehlt ein Quellfakt"],\
"STAR-история не найдена.":["Diese STAR-Story wurde nicht gefunden."],\
"Выберите подтверждённый факт из своего профиля.":["Wählen Sie einen bestätigten Fakt aus Ihrem Profil."],\
"Достигнут предел в {count} STAR-историй. Измените уже сохранённую историю.":["Das Limit von ",["count"]," STAR-Stories ist erreicht. Bearbeiten Sie eine bereits gespeicherte Story."],\
"История уже изменилась. Обновите список.":["Diese Story wurde bereits geändert. Aktualisieren Sie die Liste."],\
"Числа в результате должны совпадать с выбранным подтверждённым фактом.":["Die Zahlen im Ergebnis müssen mit dem gewählten bestätigten Fakt übereinstimmen."],\
"Выберите один из ответов: «Верно», «Нет» или «Не сейчас».":["Wählen Sie eine der Antworten: Ja, Nein oder Jetzt nicht."],\
"Не получилось сохранить. Попробуйте ещё раз через несколько минут.":["Das Speichern hat nicht geklappt. Versuchen Sie es in einigen Minuten erneut."],\
"В профиле не нашлось ни одного факта для резюме.":["Im Profil haben wir nichts für einen Lebenslauf gefunden."],\
"Слишком много откликов за сутки. Попробуйте завтра.":["Zu viele Bewerbungen an einem Tag. Versuchen Sie es morgen erneut."],\
"Не удалось подготовить другой вариант. Попробуйте ещё раз.":["Eine weitere Variante konnte nicht erstellt werden. Versuchen Sie es erneut."],\
"Проверьте текст.":["Prüfen Sie den Text."],\
"У этого текста уже {count} других варианта.":["Dieser Text hat bereits ",["count"]," andere Varianten."],\
"Задача уже изменилась. Обновите очередь дня.":["Diese Aufgabe hat sich geändert. Laden Sie die heutige Liste neu."],\
"Войдите заново.":["Melden Sie sich erneut an."],\
"Двухфакторная защита выключена.":["Die Zwei-Faktor-Authentifizierung ist ausgeschaltet."],\
"Двухфакторная защита уже включена.":["Die Zwei-Faktor-Authentifizierung ist bereits eingeschaltet."],\
"Начните подключение заново.":["Starten Sie die Einrichtung neu."],\
"Это может сделать только сам кандидат.":["Das kann nur die Bewerberin oder der Bewerber selbst tun."],\
"Вакансии в городах: {cities}. С сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Stellen an diesen Orten: ",["cities"],". Von Arbeitgeber-Websites und öffentlichen Jobportalen, jede mit Quelle, Datum und Bewerbungslink."],\
"С релокацией":["Mit Umzugshilfe"],\
"У каждой вакансии работодатель, источник и дата публикации. Отклик подаётся на сайте работодателя.":["Jede Stelle nennt Arbeitgeber, Quelle und Veröffentlichungsdatum. Die Bewerbung erfolgt auf der Website des Arbeitgebers."],\
"Расчёт пока недоступен.":["Die Übereinstimmung ist noch nicht verfügbar."],\
"Не удалось подготовить письмо. Попробуйте ещё раз.":["Das Anschreiben konnte nicht verfasst werden. Versuchen Sie es erneut."],\
"Проверьте текст письма и повторите одобрение.":["Prüfen Sie das Anschreiben und geben Sie es erneut frei."],\
"Резюме в профиле изменилось. Письмо подготовлено заново: проверьте его и одобрите.":["Der Lebenslauf in Ihrem Profil hat sich geändert. Wir haben das Anschreiben neu verfasst. Prüfen Sie es und geben Sie es frei."],\
"Убрали из письма, где вы живёте и как работаете. Проверьте текст и одобрите его.":["Wir haben aus dem Anschreiben entfernt, wo Sie leben und wie Sie arbeiten. Prüfen Sie den Text und geben Sie ihn frei."],\
"Факты письма изменились. Подготовьте письмо ещё раз.":["Die Fakten im Anschreiben haben sich geändert. Verfassen Sie es neu."],\
"Факты профиля изменились. Письмо подготовлено заново: проверьте его и одобрите.":["Die Fakten in Ihrem Profil haben sich geändert. Wir haben das Anschreiben neu verfasst. Prüfen Sie es und geben Sie es frei."],\
"hh.ru закрыл поиск вакансий без авторизации. Пока официальный доступ не получен, выборку с hh.ru продукт не показывает.":["hh.ru hat die Stellensuche ohne Anmeldung geschlossen. Solange wir keinen offiziellen Zugang haben, zeigen wir keine Treffer von hh.ru an."],\
"hh.ru не вернул выборку. Попробуйте позже или добавьте вакансию вручную.":["hh.ru hat keine Treffer geliefert. Versuchen Sie es später erneut oder fügen Sie die Stelle manuell hinzu."],\
"Поисковое направление не найдено.":["Diese Suchrichtung wurde nicht gefunden."],\
"Пока профиль не подтверждён, выбирать роль не из чего.":["Solange Ihr Profil nicht bestätigt ist, gibt es keine Rollen zur Auswahl."],\
"Смена роли обнуляет накопленную воронку — назовите причину, чтобы она осталась в истории.":["Ein Rollenwechsel setzt Ihren bisherigen Verlauf zurück. Nennen Sie einen Grund, damit er im Verlauf erhalten bleibt."],\
"Завершение настройки временно недоступно.":["Der Abschluss der Einrichtung ist vorübergehend nicht verfügbar."],\
"{count, plural, one {{shown} вакансия} few {{shown} вакансии} many {{shown} вакансий} other {{shown} вакансии}}":[["count","plural",{"one":[["shown"]," Stelle"],"other":[["shown"]," Stellen"]}]],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["count","plural",{"one":["Stelle"],"other":["Stellen"]}]],\
"Гибрид":["Hybrid"],\
"Место не указано":["Ort nicht angegeben"],\
"На месте":["Vor Ort"],\
"Не указан":["Nicht angegeben"],\
"Работодатель не указан":["Arbeitgeber nicht angegeben"],\
"Удалённо":["Remote"],\
"Удалённо · {place}":["Remote · ",["place"]],\
"Частный работодатель":["Privater Arbeitgeber"],\
"{count, plural, one {{shown} вакансия в городах из списка: с открытых площадок и сайтов работодателей.} few {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.} many {{shown} вакансий в городах из списка: с открытых площадок и сайтов работодателей.} other {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," Stelle in den aufgeführten Städten: von öffentlichen Jobportalen und Arbeitgeber-Websites."],"other":[["shown"]," Stellen in den aufgeführten Städten: von öffentlichen Jobportalen und Arbeitgeber-Websites."]}]],\
"{count, plural, one {{shown} вакансия с открытых площадок и сайтов работодателей.} few {{shown} вакансии с открытых площадок и сайтов работодателей.} many {{shown} вакансий с открытых площадок и сайтов работодателей.} other {{shown} вакансии с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," Stelle von öffentlichen Jobportalen und Arbeitgeber-Websites."],"other":[["shown"]," Stellen von öffentlichen Jobportalen und Arbeitgeber-Websites."]}]],\
"{count, plural, one {# вопрос на собеседовании {role}} few {# вопроса на собеседовании {role}} many {# вопросов на собеседовании {role}} other {# вопроса на собеседовании {role}}}":[["count","plural",{"one":["#"," Interviewfrage für ",["role"]],"other":["#"," Interviewfragen für ",["role"]]}]],\
"Вопросы":["Fragen"],\
"Зарплата указана в {count} вакансиях.":["Gehalt ist bei ",["count"]," Stellen angegeben."],\
"Как откликнуться?":["Wie bewerbe ich mich?"],\
"Какие вопросы зададут на собеседовании?":["Welche Fragen kommen im Vorstellungsgespräch?"],\
"Медиана вилок — {median} {period}, по {sample} вакансиям.":["Der Median der Gehaltsspannen liegt bei ",["median"]," ",["period"],", berechnet aus ",["sample"]," Stellen."],\
"Медиана вилок — {median} ₽ в месяц, по {sample} вакансиям.":["Median der Spannen: ",["median"]," ₽ pro Monat, aus ",["sample"]," Stellen."],\
"О вакансиях {role} в {place}":["Über ",["role"],"-Stellen in ",["place"]],\
"О вакансиях этого раздела":["Über die Stellen in diesem Bereich"],\
"Отклик подаётся на сайте работодателя по ссылке из вакансии. В OpenQareer ИИ собирает резюме, письмо и ответы на анкету под вакансию, а приложение для Mac и Windows отправляет отклик в одно нажатие.":["Sie bewerben sich auf der Website des Arbeitgebers über den Link in der Stelle. In OpenQareer erstellt die KI Lebenslauf, Anschreiben und Antworten auf den Bewerbungsfragebogen passend zur Stelle, und die App für Mac und Windows sendet die Bewerbung mit einem Klick."],\
"Подробнее по городам":["Mehr nach Städten"],\
"с разбором сильного ответа и тем, что проверяет работодатель.":["mit einer starken Musterantwort und dem, worauf der Arbeitgeber achtet."],\
"Сколько вакансий {role} сейчас в {place}?":["Wie viele ",["role"],"-Stellen gibt es gerade in ",["place"],"?"],\
"Сколько вакансий сейчас в этом разделе?":["Wie viele Stellen gibt es gerade in diesem Bereich?"],\
"Сколько платят {role} в {place}?":["Wie viel verdient man als ",["role"]," in ",["place"],"?"],\
"Сколько платят в этих вакансиях?":["Wie viel zahlen diese Stellen?"],\
"Вакансии {place} в цифрах":["Stellen ",["place"]," in Zahlen"],\
"Вакансии в цифрах":["Stellen in Zahlen"],\
"Зарплаты по городам":["Gehälter nach Städten"],\
"Как работают":["So wird gearbeitet"],\
"Кто больше нанимает":["Wer stellt am meisten ein"],\
"Медиана зарплат":["Mediangehalt"],\
"У половины вакансий":["Die Hälfte der Stellen zahlt"],\
"{count, plural, one {вакансия в городах из списка} few {вакансии в городах из списка} many {вакансий в городах из списка} other {вакансии в городах из списка}}":[["count","plural",{"one":["Stelle in den aufgeführten Städten"],"other":["Stellen in den aufgeführten Städten"]}]],\
"{role} в других городах":[["role"]," in anderen Städten"],\
"OpenQareer соберёт свежие вакансии {role} и подготовит резюме под каждую.":["OpenQareer sammelt aktuelle ",["role"],"-Stellen und bereitet für jede einen Lebenslauf vor."],\
"OpenQareer соберёт свежие вакансии и подготовит резюме под каждую.":["OpenQareer sammelt aktuelle Stellen und bereitet für jede einen Lebenslauf vor."],\
"В этом разделе сейчас нет вакансий":["In diesem Bereich gibt es derzeit keine Stellen"],\
"Вакансии":["Stellen"],\
"Вакансии {role} в {place}":[["role"],": Stellen in ",["place"]],\
"Вопросы на собеседовании {role}":["Interviewfragen für ",["role"]],\
"Все":["Alle"],\
"Другие вакансии в {place}":["Weitere Stellen in ",["place"]],\
"Загрузить резюме":["Lebenslauf hochladen"],\
"Зарплаты {role} по городам":["Gehälter für ",["role"]," nach Städten"],\
"Зарплаты по профессиям":["Gehälter"],\
"Здесь пока мало вакансий":["Noch wenige Stellen hier"],\
"из них {count} с вилкой «от — до»":[["count"]," mit Spanne „von – bis“"],\
"медиана вилок":["Median der Spannen"],\
"Новые вакансии каждый день":["Jeden Tag neue Stellen"],\
"Подготовьтесь к отклику":["Bereiten Sie die Bewerbung vor"],\
"Подписка на вакансии":["Stellen-Abo"],\
"Подпишитесь, и мы пришлём новые. А пока посмотрите свежие вакансии из других разделов.":["Abonnieren Sie, und wir schicken neue Stellen. Schauen Sie sich bis dahin aktuelle Stellen aus anderen Bereichen an."],\
"Получать новые вакансии":["Neue Stellen erhalten"],\
"Резюме {role} по шаблону":["Lebenslauf-Vorlage: ",["role"]],\
"Резюме по шаблону":["Lebenslauf-Vorlage"],\
"с зарплатой":["mit Gehalt"],\
"Свежие вакансии":["Aktuelle Stellen"],\
"Сейчас в этом списке {count}. Он пополняется, когда площадки публикуют новые; ниже — списки рядом, где выбор больше.":["Diese Liste enthält derzeit ",["count"],". Sie wächst, wenn Jobportale neue veröffentlichen; unten stehen ähnliche Listen mit mehr Auswahl."],\
"Эта роль":["Diese Rolle"],\
"Загружаем…":["Wird geladen…"],\
"Зарплата":["Gehalt"],\
"и ещё {count}":["und ",["count"]," weitere"],\
"Компания":["Unternehmen"],\
"Насколько вам подходит эта вакансия?":["Wie gut passt Ihnen diese Stelle?"],\
"Не удалось загрузить вакансии":["Stellen konnten nicht geladen werden"],\
"Не указана":["Nicht angegeben"],\
"Повторить":["Erneut versuchen"],\
"Показать ещё":["Mehr anzeigen"],\
"Проверьте интернет и попробуйте ещё раз.":["Prüfen Sie Ihre Verbindung und versuchen Sie es erneut."],\
"Регион":["Region"],\
"Совпадение":["Übereinstimmung"],\
"Среди свежих вакансий таких не нашлось":["Unter den neuesten Stellen ist keine passende"],\
"Узнать совпадение":["Match prüfen"],\
"Формат":["Format"],\
"Формат работы":["Arbeitsformat"],\
"Город":["Stadt"],\
"Города":["Städte"],\
"Должности":["Positionen"],\
"Должность":["Position"],\
"Зарплата от":["Mindestgehalt"],\
"Любой":["Beliebig"],\
"Найти":["Suchen"],\
"Например, {sum}":["Zum Beispiel ",["sum"]],\
"Например, 100 000":["Zum Beispiel 100.000"],\
"Например, бухгалтер":["Zum Beispiel Buchhalter"],\
"Например, Москва":["Zum Beispiel Berlin"],\
"от":["ab"],\
"Показать все":["Alle anzeigen"],\
"Свернуть":["Zuklappen"],\
"Такого города нет в каталоге":["Diese Stadt gibt es im Katalog nicht"],\
"Фильтры":["Filter"],\
"в день":["pro Tag"],\
"в неделю":["pro Woche"],\
"{title} — {employer}, вакансия в архиве · OpenQareer":[["title"]," — ",["employer"],", archivierte Stelle · OpenQareer"],\
"OpenQareer не кадровое агентство: вакансия из открытого источника, отклик у работодателя.":["OpenQareer ist keine Personalvermittlung: Die Stelle stammt aus einer öffentlichen Quelle, die Bewerbung geht an den Arbeitgeber."],\
"В архиве":["Archiviert"],\
"В архиве с":["Archiviert seit"],\
"Вакансии по этому городу или роли закрылись или ещё не появились. Откройте вакансии из каталога ниже или загрузите резюме: подберём похожие.":["Stellen für diese Stadt oder Rolle wurden geschlossen oder sind noch nicht erschienen. Öffnen Sie die Stellen unten oder laden Sie Ihren Lebenslauf hoch: Wir finden ähnliche."],\
"Вакансии с процентом совпадения":["Stellen mit Übereinstimmung"],\
"Вакансий по этому городу или роли сейчас нет. Откройте актуальные вакансии каталога и откликайтесь на сайте работодателя.":["Für diese Stadt oder Rolle gibt es derzeit keine Stellen. Sehen Sie sich die aktuellen Stellen an und bewerben Sie sich auf der Website des Arbeitgebers."],\
"Вакансия в архиве: {title}, {employer}, {place}.":["Archivierte Stelle: ",["title"],", ",["employer"],", ",["place"],"."],\
"Вакансия снята · OpenQareer":["Stelle entfernt · OpenQareer"],\
"весь каталог":["alle Stellen"],\
"вопросы интервью":["Interviewfragen"],\
"Все вакансии открыты бесплатно. После регистрации OpenQareer покажет процент совпадения с вашим резюме, проверит резюме на ATS и подготовит отклик, который вы одобрите.":["Alle Stellen sind kostenlos zugänglich. Nach der Registrierung zeigt OpenQareer die Übereinstimmung mit Ihrem Lebenslauf, prüft den Lebenslauf auf ATS und bereitet eine Bewerbung vor, die Sie freigeben."],\
"Все открытые вакансии этой роли и города":["Alle offenen Stellen dieser Rolle und Stadt"],\
"Где":["Wo"],\
"Загрузить резюме бесплатно":["Lebenslauf kostenlos hochladen"],\
"зарплаты":["Gehälter"],\
"Источник":["Quelle"],\
"Источник не передал полный текст. Условия и требования — на сайте работодателя, кнопка «Открыть у работодателя».":["Die Quelle hat nicht den vollständigen Text geliefert. Bedingungen und Anforderungen finden Sie beim Arbeitgeber über die Schaltfläche „Beim Arbeitgeber öffnen“."],\
"К содержимому":["Zum Inhalt"],\
"Каталог пока пуст: ни одной вакансии с публичным адресом в пуле сейчас нет. Это состояние данных, а не ошибка страницы.":["Die Stellenliste ist zurzeit leer. Schauen Sie später noch einmal vorbei."],\
"Навигационная цепочка":["Navigationspfad"],\
"Ниже открытые вакансии в том же городе.":["Unten finden Sie offene Stellen in derselben Stadt."],\
"Ниже открытые вакансии той же роли в том же городе.":["Unten finden Sie offene Stellen für dieselbe Rolle in derselben Stadt."],\
"О вакансии":["Über die Stelle"],\
"Описание вакансии":["Stellenbeschreibung"],\
"Опубликована":["Veröffentlicht"],\
"Отклик закрыт":["Bewerbung geschlossen"],\
"Откликнуться уже нельзя, рядом открытые вакансии той же роли.":["Eine Bewerbung ist nicht mehr möglich; daneben finden Sie offene Stellen derselben Rolle."],\
"Открытые вакансии в этом городе":["Offene Stellen in dieser Stadt"],\
"Открыть у работодателя":["Beim Arbeitgeber öffnen"],\
"Площадка сняла вакансию, а карточку без подтверждения источником мы не показываем. Откройте актуальные вакансии из каталога ниже или загрузите резюме: подберём похожие.":["Das Jobportal hat diese Stelle entfernt. Öffnen Sie die aktuellen Stellen unten oder laden Sie Ihren Lebenslauf hoch: Wir finden ähnliche."],\
"Площадок с этой вакансией":["Jobportale mit dieser Stelle"],\
"Похожие открытые вакансии":["Ähnliche offene Stellen"],\
"Похожих открытых вакансий сейчас нет. Откройте {link}.":["Zurzeit gibt es keine ähnlichen offenen Stellen. Sehen Sie sich ",["link"]," an."],\
"Проверена":["Geprüft"],\
"Проверить резюме на ATS":["Lebenslauf auf ATS prüfen"],\
"Работодатель":["Arbeitgeber"],\
"Работодатель закрыл вакансию {date}, откликнуться на неё уже нельзя.":["Der Arbeitgeber hat die Stelle am ",["date"]," geschlossen; eine Bewerbung ist nicht mehr möglich."],\
"Раздел каталога пуст · OpenQareer":["Leerer Bereich · OpenQareer"],\
"Этой вакансии больше нет":["Diese Stelle gibt es nicht mehr"],\
"Эту вакансию сняли с площадки, и в каталоге её больше нет. Откройте актуальные вакансии и откликайтесь на сайте работодателя.":["Diese Stelle wurde vom Jobportal entfernt und ist nicht mehr gelistet. Sehen Sie sich die aktuellen Stellen an und bewerben Sie sich beim Arbeitgeber."],\
"catalog.filters.roles":["Rollen"],\
"Другие места":["Andere Orte"],\
"Другие роли":["Andere Rollen"],\
"Другие роли — {place}":["Andere Rollen — ",["place"]],\
"Места":["Orte"],\
"Роли — {place}":["Rollen — ",["place"]],\
"Та же роль в других местах":["Gleiche Rolle an anderen Orten"],\
"{heading} — страница {page} · OpenQareer":[["heading"]," — Seite ",["page"]," · OpenQareer"],\
"{role} — вакансии, {place}":[["role"],": Stellen in ",["place"]],\
"{role} — удалённые вакансии":[["role"],": Remote-Stellen"],\
"Вакансии — {place}":["Stellen in ",["place"]],\
"Вакансии — страница {page} · OpenQareer":["Stellen — Seite ",["page"]," · OpenQareer"],\
"Вакансии в OpenQareer":["Stellen bei OpenQareer"],\
"Вакансии с релокацией":["Stellen mit Umzugshilfe"],\
"Каталог вакансий OpenQareer: сейчас в нём нет ни одной записи с публичным адресом.":["OpenQareer Stellenkatalog: Zurzeit sind keine Stellen verfügbar."],\
"Работа с релокацией. {count}, где работодатель пишет о помощи с переездом.":["Stellen mit Umzugshilfe. ",["count"],", bei denen der Arbeitgeber Unterstützung beim Umzug nennt."],\
"Свежие вакансии и удалённая работа · OpenQareer":["Aktuelle Stellen und Remote-Arbeit · OpenQareer"],\
"Свежие вакансии и удалённая работа. {count} с сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Aktuelle Stellen und Remote-Arbeit. ",["count"]," von Arbeitgeber-Websites und öffentlichen Jobportalen, jeweils mit Quelle, Datum und Link zur Bewerbung."],\
"Удалённая работа и вакансии":["Remote-Arbeit und Stellen"],\
"Удалённая работа: {count} на удалёнку. Отбор по должности и зарплате, отдельно вакансии без опыта. У каждой источник, дата и ссылка на отклик.":["Remote-Arbeit: ",["count"]," zum Arbeiten von überall. Filtern Sie nach Position und Gehalt, jeweils mit Quelle, Datum und Link zur Bewerbung."],\
"Email не должен содержать символ «+»":["Die E-Mail-Adresse darf das Zeichen „+“ nicht enthalten"],\
"Email слишком длинный":["Die E-Mail-Adresse ist zu lang"],\
"Введите email":["Geben Sie Ihre E-Mail-Adresse ein"],\
"Введите имя":["Geben Sie Ihren Namen ein"],\
"Введите корректный email":["Geben Sie eine gültige E-Mail-Adresse ein"],\
"Введите пароль":["Geben Sie Ihr Passwort ein"],\
"Имя может содержать только буквы, пробелы, дефисы, апострофы и точки":["Ein Name darf nur Buchstaben, Leerzeichen, Bindestriche, Apostrophe und Punkte enthalten"],\
"Имя слишком длинное (максимум {max} символов)":["Der Name ist zu lang (höchstens ",["max"]," Zeichen)"],\
"Пароль должен быть не короче {min} символов":["Das Passwort muss mindestens ",["min"]," Zeichen lang sein"],\
"Пароль из одного повторяющегося символа слишком простой":["Ein Passwort aus einem einzigen wiederholten Zeichen ist zu einfach"],\
"Пароль слишком длинный":["Das Passwort ist zu lang"],\
"В своей роли, активно":["Aktiv, in meinem Fach"],\
"Ищу работу":["Auf Stellensuche"],\
"Ищу, кем работать":["Orientierung gesucht"],\
"Меняю профессию":["Berufswechsel"],\
"Не знаю, какая роль мне подходит, или ищу первую работу":["Ich weiß nicht, welche Rolle zu mir passt, oder suche meine erste Stelle"],\
"Осваиваюсь на новом месте, расту, меняю роль внутри компании":["Ich finde mich in der neuen Stelle ein, wachse oder wechsle die Rolle im Unternehmen"],\
"Присматриваюсь":["Offen für Angebote"],\
"Работаю":["Berufstätig"],\
"Работаю, смотрю предложения без спешки":["Berufstätig, schaue mir ohne Eile Angebote an"],\
"Хочу перейти в другую профессию":["Ich möchte in ein anderes Fach wechseln"],\
"Chancenkarte: балльная система":["Chancenkarte: Punktesystem"],\
"Chancenkarte: признанная квалификация":["Chancenkarte: anerkannte Qualifikation"],\
"EU Blue Card для IT-специалиста без диплома":["Blaue Karte EU für IT-Spezialisten ohne Abschluss"],\
"EU Blue Card: общий порог":["Blaue Karte EU: allgemeine Gehaltsschwelle"],\
"EU Blue Card: сниженный порог по предусмотренному основанию":["Blaue Karte EU: abgesenkte Schwelle aus vorgesehenem Grund"],\
"Skilled Worker: общий маршрут":["Skilled Worker: allgemeiner Weg"],\
"Армения":["Armenien"],\
"Безвизовый въезд не равен общему праву на работу":["Visumfreie Einreise ist kein allgemeines Recht auf Arbeit"],\
"Беларусь":["Belarus"],\
"Великобритания":["Vereinigtes Königreich"],\
"Виза для поиска работы: квалифицированный специалист":["Visum zur Arbeitssuche: qualifizierte Fachkraft"],\
"Виза для поиска работы: недавний выпускник рейтингового университета":["Visum zur Arbeitssuche: neuer Abschluss einer Top-Universität"],\
"Выпуск не более двух лет назад из университета из утверждённого списка 500 лучших.":["Abschluss vor höchstens zwei Jahren an einer Universität aus der anerkannten Liste der 500 besten."],\
"Германия":["Deutschland"],\
"Годовая виртуальная резиденция для удалённой работы":["Einjährige virtuelle Residenz für Remote-Arbeit"],\
"Грузия":["Georgien"],\
"Для балльного маршрута нужен немецкий A1 или английский B2.":["Für das Punktesystem ist Deutsch A1 oder Englisch B2 nötig."],\
"Для местной работы иностранцу требуется оформленный единый ВНЖ и разрешение на работу.":["Für eine Arbeit vor Ort braucht man als ausländische Person eine kombinierte Aufenthalts- und Arbeitserlaubnis."],\
"Единый ВНЖ и разрешение на работу":["Kombinierte Aufenthalts- und Arbeitserlaubnis"],\
"Зарплата должна также достигать going rate по коду профессии.":["Das Gehalt muss außerdem die „going rate“ des Berufscodes erreichen."],\
"Испания":["Spanien"],\
"Казахстан":["Kasachstan"],\
"Канада":["Kanada"],\
"Кипр":["Zypern"],\
"Код профессии должен подходить для Skilled Worker.":["Der Berufscode muss für Skilled Worker zugelassen sein."],\
"Кыргызстан":["Kirgisistan"],\
"Маршрут действует для IT-профессии, требующей навыков уровня высшего образования.":["Der Weg gilt für IT-Berufe, die Kenntnisse auf Hochschulniveau erfordern."],\
"Минимум средств на проживание за месяц в {year} году.":["Mindestbetrag für den Lebensunterhalt pro Monat im Jahr ",["year"],"."],\
"Минимум шесть баллов по официальной системе.":["Mindestens sechs Punkte im offiziellen System."],\
"Нужна полностью признанная профессиональная или академическая квалификация.":["Nötig ist eine voll anerkannte berufliche oder akademische Qualifikation."],\
"Нужна сопоставимая квалификация; работа должна соответствовать квалификации.":["Nötig ist eine vergleichbare Qualifikation; die Tätigkeit muss dazu passen."],\
"Нужно выполнить установленное требование к финансовой гарантии.":["Die festgelegte Anforderung an die finanzielle Sicherheit muss erfüllt sein."],\
"Нужно завершённое профессиональное или академическое обучение.":["Nötig ist eine abgeschlossene Berufs- oder Hochschulausbildung."],\
"Нужно не менее трёх лет релевантного IT-опыта за последние семь лет.":["Nötig sind mindestens drei Jahre einschlägige IT-Erfahrung in den letzten sieben Jahren."],\
"Нужно подтвердить доход не ниже $3 500 в месяц.":["Nachzuweisen ist ein Einkommen von mindestens 3.500 $ pro Monat."],\
"Нужно предложение квалифицированной работы не менее чем на шесть месяцев.":["Nötig ist ein Angebot für qualifizierte Arbeit über mindestens sechs Monate."],\
"Нужно предложение работы в IT не менее чем на шесть месяцев.":["Nötig ist ein IT-Jobangebot über mindestens sechs Monate."],\
"Нужно предложение работы от одобренного работодателя.":["Nötig ist ein Jobangebot eines zugelassenen Arbeitgebers."],\
"Нужно соответствовать профессиональному уровню 1–3 по классификации MOHRE.":["Erforderlich ist die Berufsstufe 1–3 nach der MOHRE-Klassifikation."],\
"ОАЭ":["VAE"],\
"Общий порог валовой годовой зарплаты на {year} год.":["Allgemeine Brutto-Jahresgehaltsschwelle für ",["year"],"."],\
"Обычно нужна зарплата не ниже £41 700 и ставки для конкретной профессии — применяется большая из них.":["Meist sind mindestens 41.700 £ Gehalt und der Satz für den Beruf nötig – es gilt der höhere Wert."],\
"Португалия":["Portugal"],\
"После подписания договора работодатель оформляет разрешение на работу, затем рабочую визу.":["Nach Vertragsunterzeichnung beantragt der Arbeitgeber die Arbeitserlaubnis, dann das Arbeitsvisum."],\
"Работа для граждан государств ЕАЭС":["Arbeit für Staatsangehörige der EAWU-Staaten"],\
"Работа должна выполняться для компании за пределами ОАЭ.":["Die Arbeit muss für ein Unternehmen außerhalb der VAE erfolgen."],\
"Работодатель должен иметь разрешение Home Office на спонсорство.":["Der Arbeitgeber braucht eine Sponsorlizenz des Home Office."],\
"Работодатель подаёт заявление на разрешение на работу после оформленного предложения.":["Der Arbeitgeber beantragt die Arbeitserlaubnis nach einem förmlichen Angebot."],\
"Рабочее разрешение по предложению работодателя":["Arbeitserlaubnis auf Basis eines Arbeitgeberangebots"],\
"Россия":["Russland"],\
"Свободное передвижение граждан ЕС":["Freizügigkeit für EU-Bürger"],\
"Сербия":["Serbien"],\
"Сербия не входит в ЕАЭС. Для местной работы нужно подтвердить единый ВНЖ/разрешение или конкретное краткосрочное исключение по виду работы и сроку пребывания.":["Serbien gehört nicht zur EAWU. Für die Arbeit vor Ort ist eine kombinierte Aufenthalts- und Arbeitserlaubnis oder eine konkrete kurzfristige Ausnahme nach Art der Arbeit und Aufenthaltsdauer nachzuweisen."],\
"Сингапур":["Singapur"],\
"Сниженный валовой годовой порог Blue Card на {year} год.":["Abgesenkte Brutto-Jahresschwelle der Blauen Karte EU für ",["year"],"."],\
"Сниженный порог применяется только к предусмотренным категориям.":["Die abgesenkte Schwelle gilt nur für die vorgesehenen Gruppen."],\
"США":["USA"],\
"Требуется медицинская страховка.":["Eine Krankenversicherung ist vorgeschrieben."],\
"Требуется степень бакалавра или эквивалент.":["Erforderlich ist ein Bachelor oder ein gleichwertiger Abschluss."],\
"Турция":["Türkei"],\
"Узбекистан":["Usbekistan"],\
"Черногория":["Montenegro"],\
"Global Talent: лидер в науке, искусстве или цифровых технологиях":["Global Talent: führend in Wissenschaft, Kunst oder Digitaltechnik"],\
"Graduate visa: после учёбы в Великобритании":["Graduate Visa: nach dem Studium in Großbritannien"],\
"High Potential Individual: выпускник университета из списка":["High Potential Individual: Abschluss einer gelisteten Universität"],\
"Английский не ниже B2.":["Englisch mindestens B2."],\
"Безвизовое пребывание и удалённая работа на зарубежную компанию":["Visumfreier Aufenthalt und Remote-Arbeit für ein ausländisches Unternehmen"],\
"Безвизовый въезд не даёт права работать в Грузии":["Visumfreie Einreise berechtigt nicht zum Arbeiten in Georgien"],\
"Безвизовый въезд не даёт права работать в ОАЭ":["Visumfreie Einreise berechtigt nicht zum Arbeiten in den VAE"],\
"Безвизовый въезд позволяет жить в Грузии, но с 1 марта 2026 года для работы на грузинского работодателя или своего дела там нужно право на работу.":["Die visumfreie Einreise erlaubt es, in Georgien zu leben, doch seit dem 1. März 2026 braucht man dort für die Arbeit bei einem georgischen Arbeitgeber oder für ein eigenes Geschäft ein Arbeitsrecht."],\
"Вместо диплома подходит опыт на похожей должности не меньше 2 лет.":["Statt eines Abschlusses reichen mindestens 2 Jahre Erfahrung in einer ähnlichen Position."],\
"Высококвалифицированный специалист в аккредитованной ИТ-компании":["Hochqualifizierte Fachkraft in einem akkreditierten IT-Unternehmen"],\
"Высококвалифицированный специалист: общий порог":["Hochqualifizierte Fachkraft: allgemeine Schwelle"],\
"Граждане России въезжают без визы и могут находиться в Грузии 1 год.":["Russische Staatsangehörige reisen visumfrei ein und dürfen 1 Jahr in Georgien bleiben."],\
"Граждане России въезжают в ОАЭ без визы, но работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Russische Staatsangehörige reisen visumfrei in die VAE ein, doch Arbeiten mit Besuchs- oder Touristenvisum ist verboten: nötig sind Arbeitserlaubnis und Arbeitsvisum."],\
"Диплом университета из официального списка, полученный не более 5 лет назад; британские вузы не подходят.":["Universitätsabschluss von der offiziellen Liste, höchstens 5 Jahre alt; britische Hochschulen zählen nicht."],\
"Диплом уровня британского бакалавра, магистра или доктора.":["Abschluss auf dem Niveau eines britischen Bachelor, Master oder Doktorats."],\
"Для удалённых сотрудников зарубежных компаний отдельного разрешения нет. Фрилансеру свободной профессии выдают ВНЖ до 3 лет; если для профессии нужен допуск, он должен быть получен; после 45 лет нужна достаточная пенсионная обеспеченность.":["Für Remote-Beschäftigte ausländischer Unternehmen gibt es keine eigene Erlaubnis. Freiberufler erhalten einen Aufenthaltstitel für bis zu 3 Jahre; ist für den Beruf eine Zulassung nötig, muss sie vorliegen; ab 45 Jahren ist eine ausreichende Altersvorsorge erforderlich."],\
"Закон о трудовой миграции не применяется к услугам для нерезидента, связанным с его деятельностью за пределами Грузии; работа на грузинские компании требует права на работу.":["Das Arbeitsmigrationsgesetz gilt nicht für Dienstleistungen an Gebietsfremde, die deren Tätigkeit außerhalb Georgiens betreffen; für die Arbeit bei georgischen Unternehmen ist ein Arbeitsrecht nötig."],\
"Зарплата не ниже €2 500 в месяц до налогов.":["Gehalt mindestens 2.500 € brutto pro Monat."],\
"Зарплата не ниже 750 000 ₽ за квартал.":["Gehalt mindestens 750.000 ₽ pro Quartal."],\
"Зарплата не ниже 83 500 ₽ в месяц.":["Gehalt mindestens 83.500 ₽ pro Monat."],\
"Компания должна быть внесена в реестр компаний иностранного капитала.":["Das Unternehmen muss im Register der Unternehmen mit ausländischem Kapital stehen."],\
"Компания должна иметь государственную аккредитацию в области информационных технологий.":["Das Unternehmen muss eine staatliche Akkreditierung im IT-Bereich haben."],\
"Компания иностранного капитала: опыт от 2 лет":["Unternehmen mit ausländischem Kapital: Erfahrung ab 2 Jahren"],\
"Компания иностранного капитала: профильное образование":["Unternehmen mit ausländischem Kapital: Fachstudium"],\
"Минимум €3 500 чистого дохода в месяц; +20% для партнёра и +15% на каждого ребёнка.":["Mindestens 3.500 € Nettoeinkommen pro Monat; +20 % für Partner und +15 % je Kind."],\
"Не меньше £1 270 на счёте 28 дней подряд перед подачей.":["Mindestens 1.270 £ auf dem Konto an 28 Tagen in Folge vor dem Antrag."],\
"Нужен оффер от ИТ-компании.":["Ein Jobangebot eines IT-Unternehmens ist erforderlich."],\
"Нужен работодатель в России, который приглашает специалиста.":["Nötig ist ein Arbeitgeber in Russland, der die Fachkraft einlädt."],\
"Нужен трудовой договор с компанией иностранного капитала не менее чем на 2 года.":["Nötig ist ein Arbeitsvertrag mit einem Unternehmen mit ausländischem Kapital über mindestens 2 Jahre."],\
"Нужна медицинская страховка с амбулаторным и стационарным лечением.":["Nötig ist eine Krankenversicherung für ambulante und stationäre Behandlung."],\
"Нужна рекомендация уполномоченной организации или признанная премия.":["Nötig ist die Empfehlung einer befugten Organisation oder ein anerkannter Preis."],\
"Нужно высшее образование, подходящее к должности.":["Nötig ist ein Hochschulabschluss, der zur Position passt."],\
"Нужно разрешение на работу или патент; граждан ЕАЭС это не касается.":["Arbeitserlaubnis oder Patent erforderlich; für Staatsangehörige der EAWU gilt das nicht."],\
"Общая зона передвижения для граждан Ирландии":["Common Travel Area für irische Staatsangehörige"],\
"Подать можно, находясь в Великобритании по студенческой визе и окончив британскую программу; виза на 2 года при подаче до 31.12.2026, на 18 месяцев — с 01.01.2027.":["Antrag möglich, wenn Sie mit Studentenvisum in Großbritannien sind und einen britischen Studiengang abgeschlossen haben; Visum für 2 Jahre bei Antrag bis 31.12.2026, für 18 Monate ab 01.01.2027."],\
"Право на работу через грузинского работодателя":["Arbeitsrecht über einen georgischen Arbeitgeber"],\
"Работа на компанию, зарегистрированную за рубежом, или на зарубежных клиентов.":["Arbeit für ein im Ausland registriertes Unternehmen oder für ausländische Kunden."],\
"Работать можно у работодателя, получившего разрешение на привлечение иностранных работников.":["Arbeiten darf man bei einem Arbeitgeber mit Erlaubnis zur Beschäftigung ausländischer Arbeitskräfte."],\
"Работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Arbeiten mit Besuchs- oder Touristenvisum ist verboten: Nötig sind Arbeitserlaubnis und Arbeitsvisum."],\
"Разрешение для свободной профессии (фриланс)":["Erlaubnis für freie Berufe (Freelance)"],\
"Разрешение на работу или патент":["Arbeitserlaubnis oder Patent"],\
"С 1 марта 2026 года иностранцу для работы в Грузии нужно право на работу. Его оформляет местный работодатель, затем выдаётся рабочая виза D1 или рабочий ВНЖ.":["Seit dem 1. März 2026 braucht man als ausländische Person für die Arbeit in Georgien ein Arbeitsrecht. Der örtliche Arbeitgeber beantragt es, danach wird das Arbeitsvisum D1 oder ein Aufenthaltstitel zur Arbeit erteilt."],\
"IT-виза для специалистов в сфере ИТ":["IT-Visum für IT-Fachkräfte"],\
"IT-виза до трёх лет выдаётся специалистам в сфере ИТ, инвесторам и учредителям резидентов IT-парка.":["Das IT-Visum für bis zu drei Jahre erhalten IT-Fachkräfte, Investoren und Gründer von Unternehmen, die im IT-Park ansässig sind."],\
"Без визы можно находиться не более 180 дней в году. Отдельной визы или ВНЖ для удалённой работы нет: для более долгого пребывания нужен ВНЖ по другому основанию.":["Ohne Visum ist ein Aufenthalt von höchstens 180 Tagen pro Jahr möglich. Ein eigenes Visum oder einen Aufenthaltstitel für Remote-Arbeit gibt es nicht: Für längere Aufenthalte braucht man einen Aufenthaltstitel aus anderem Grund."],\
"Безвизовый въезд не даёт права работать":["Visumfreie Einreise berechtigt nicht zum Arbeiten"],\
"Безвизовый въезд не даёт права работать: работать в Турции можно только по разрешению на работу.":["Visumfreie Einreise berechtigt nicht zum Arbeiten: In der Türkei darf man nur mit Arbeitserlaubnis arbeiten."],\
"Безвизовый въезд не даёт права работать: работать в Черногории можно только на должности, на которую выдано разрешение.":["Visumfreie Einreise berechtigt nicht zum Arbeiten: In Montenegro darf man nur in der Position arbeiten, für die die Erlaubnis erteilt wurde."],\
"Виза Neo Nomad для удалённой работы":["Neo-Nomad-Visum für Remote-Arbeit"],\
"Виза для удалённой работы; работать по найму в Казахстане по ней нельзя.":["Visum für Remote-Arbeit; eine Anstellung in Kasachstan ist damit nicht erlaubt."],\
"Виза и временное проживание выдаются на срок разрешения, полученного работодателем.":["Visum und befristeter Aufenthalt gelten für die Dauer der Genehmigung, die der Arbeitgeber erhalten hat."],\
"Виза цифрового кочевника":["Visum für digitale Nomaden"],\
"ВНЖ на 9 месяцев для поиска работы после учёбы или исследований в Черногории":["Aufenthaltstitel für 9 Monate zur Arbeitssuche nach Studium oder Forschung in Montenegro"],\
"ВНЖ по работе через армянского работодателя":["Aufenthaltstitel zur Arbeit über einen armenischen Arbeitgeber"],\
"ВНЖ цифрового кочевника на срок до двух лет":["Aufenthaltstitel für digitale Nomaden für bis zu zwei Jahre"],\
"Граждане России въезжают в Армению без визы.":["Russische Staatsangehörige reisen visumfrei nach Armenien ein."],\
"Запрос на ВНЖ по работе подаёт работодатель через систему workpermit.am.":["Den Antrag auf den Aufenthaltstitel zur Arbeit stellt der Arbeitgeber über das System workpermit.am."],\
"Заявление оценивается по государственной политике в отношении иностранной рабочей силы.":["Der Antrag wird nach der staatlichen Politik zu ausländischen Arbeitskräften beurteilt."],\
"Иностранец может работать по найму только при подтверждении права на трудовую деятельность, полученном работодателем.":["Eine Anstellung als ausländische Person ist nur möglich, wenn der Arbeitgeber eine Bestätigung des Rechts auf Erwerbstätigkeit erhalten hat."],\
"Медицинская страховка на весь срок с покрытием не меньше 30 000 €.":["Krankenversicherung für die gesamte Dauer mit mindestens 30.000 € Deckung."],\
"Найм иностранца на вакансию подтверждает Министерство труда и социальных дел.":["Die Einstellung einer ausländischen Person auf die Stelle bestätigt das Ministerium für Arbeit und Soziales."],\
"Нужен диплом о высшем образовании.":["Ein Hochschulabschluss ist erforderlich."],\
"Нужен договор или документ о работе в электронном виде на зарубежную компанию или свою компанию, зарегистрированную в другой стране.":["Nötig ist ein Vertrag oder elektronischer Arbeitsnachweis mit einem ausländischen Unternehmen oder mit Ihrem eigenen, in einem anderen Land registrierten Unternehmen."],\
"Нужен договор с компанией или письмо о проекте, если вы работаете на себя.":["Als selbstständige Person brauchen Sie einen Vertrag mit einem Unternehmen oder ein Projektschreiben."],\
"Нужна медицинская страховка.":["Eine Krankenversicherung ist erforderlich."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет; граждане России въезжают без визы без ограничения срока.":["Nötig ist eine Empfehlung der IT-Park-Direktion. Ein eigenes Visum für Remote-Arbeit gibt es nicht; russische Staatsangehörige reisen visumfrei und ohne zeitliche Begrenzung ein."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет.":["Nötig ist eine Empfehlung der IT-Park-Direktion. Ein eigenes Visum für Remote-Arbeit gibt es nicht."],\
"Нужно письменное предложение работодателя на конкретную должность.":["Nötig ist ein schriftliches Angebot des Arbeitgebers für eine konkrete Position."],\
"Нужны документы об образовании и квалификации.":["Nachweise über Ausbildung und Qualifikation sind erforderlich."],\
"Нужны образование, квалификация и опыт для предстоящей работы, справка о несудимости и медстраховка.":["Nötig sind Ausbildung, Qualifikation und Erfahrung für die künftige Tätigkeit, Führungszeugnis und Krankenversicherung."],\
"Общего ВНЖ для поиска работы нет. После окончания учёбы или исследований в Черногории можно получить ВНЖ на 9 месяцев для поиска работы.":["Einen allgemeinen Aufenthaltstitel zur Arbeitssuche gibt es nicht. Nach Studium oder Forschung in Montenegro ist ein Aufenthaltstitel für 9 Monate zur Arbeitssuche möglich."],\
"Подтверждение для иностранного работника получает работодатель в Агентстве миграции.":["Die Bestätigung für ausländische Arbeitskräfte holt der Arbeitgeber bei der Migrationsagentur ein."],\
"Подтверждение права на трудовую деятельность через работодателя":["Bestätigung des Arbeitsrechts über den Arbeitgeber"],\
"Постоянный доход из зарубежных источников не меньше $3 000 в месяц.":["Regelmäßiges Einkommen aus ausländischen Quellen von mindestens 3.000 $ pro Monat."],\
"Работать без разрешения нельзя; заявление подают в министерство или через консульство.":["Ohne Erlaubnis darf nicht gearbeitet werden; der Antrag wird beim Ministerium oder über das Konsulat gestellt."],\
"Работать можно только по трудовому договору и специальному разрешению, которое получает наниматель.":["Arbeiten darf man nur mit Arbeitsvertrag und einer Sondergenehmigung, die der Arbeitgeber einholt."],\
"Разрешение выдают с учётом заключения областного комитета по труду, если вакансию не могут занять граждане и постоянно проживающие.":["Die Erlaubnis wird unter Berücksichtigung der Stellungnahme des regionalen Arbeitsausschusses erteilt, wenn die Stelle nicht mit Staatsangehörigen oder dauerhaft Ansässigen besetzt werden kann."],\
"Разрешение на временное проживание и работу":["Befristete Aufenthalts- und Arbeitserlaubnis"],\
"Разрешение на работу по предложению работодателя":["Arbeitserlaubnis auf Basis eines Jobangebots"],\
"Разрешение работодателю на привлечение иностранного работника":["Erlaubnis für Arbeitgeber zur Beschäftigung ausländischer Arbeitskräfte"],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка, Россия в нём есть.":["Zuerst braucht man eine Bescheinigung des Ministeriums für Kultur und Tourismus auf digitalnomads.goturkiye.com; das Visum gibt es für gelistete Staatsangehörigkeiten, Russland steht auf der Liste."],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка.":["Zuerst brauchen Sie eine Bescheinigung des Ministeriums für Kultur und Tourismus auf digitalnomads.goturkiye.com; das Visum gibt es für gelistete Staatsangehörigkeiten."],\
"Специальное разрешение нанимателю":["Sondergenehmigung für den Arbeitgeber"],\
"Справка выдаётся по профессиям из перечня востребованных в приоритетных отраслях; с ней можно искать работу самому.":["Die Bescheinigung wird für gefragte Berufe aus der Liste für vorrangige Branchen ausgestellt; damit kann man selbst Arbeit suchen."],\
"Справка для самостоятельного трудоустройства":["Bescheinigung für die eigenständige Arbeitssuche"],\
"Также проверяются средства на проживание и жильё; размер средств закон не называет. ВНЖ выдаётся до двух лет и продлевается ещё на два.":["Außerdem werden Mittel für den Lebensunterhalt und Wohnraum geprüft; die Höhe nennt das Gesetz nicht. Der Aufenthaltstitel gilt bis zu zwei Jahre und ist um weitere zwei verlängerbar."],\
"Также проверяются средства на проживание и жильё.":["Außerdem werden Mittel für den Lebensunterhalt und Wohnraum geprüft."],\
"Безвизовый въезд и региональные права на работу":["Visumfreie Einreise und regionale Arbeitsrechte"],\
"Гражданство или право на работу в стране":["Staatsangehörigkeit oder Arbeitsrecht im Land"],\
"Домашний рынок":["Heimatmarkt"],\
"Международная удалёнка":["Internationale Remote-Arbeit"],\
"Переезд под оффер компании":["Umzug mit Jobangebot"],\
"Право на работу проверяется по гражданству и стране назначения.":["Das Arbeitsrecht wird nach Staatsangehörigkeit und Zielland geprüft."],\
"Самостоятельный поиск работы":["Eigenständige Jobsuche"],\
"GDRFA Dubai: виртуальная рабочая резиденция — работа на компанию вне ОАЭ, доход от $3 500 в месяц":["GDRFA Dubai: Virtual Work Residence – Arbeit für ein Unternehmen außerhalb der VAE, Einkommen ab 3.500 $ pro Monat"],\
"GOV.UK: Common Travel Area — граждане Ирландии живут и работают без разрешения (ред. 01.01.2026)":["GOV.UK: Common Travel Area – irische Staatsangehörige leben und arbeiten ohne Erlaubnis (Stand 01.01.2026)"],\
"GOV.UK: Global Talent — лидеры науки, искусства и цифровых технологий":["GOV.UK: Global Talent – Führungspersönlichkeiten aus Wissenschaft, Kunst und Digitaltechnik"],\
"GOV.UK: Graduate visa — после британской программы по студенческой визе":["GOV.UK: Graduate Visa – nach einem britischen Studiengang mit Studentenvisum"],\
"GOV.UK: High Potential Individual — £1 270 на счёте 28 дней подряд":["GOV.UK: High Potential Individual – 1.270 £ auf dem Konto an 28 Tagen in Folge"],\
"GOV.UK: High Potential Individual — английский не ниже B2":["GOV.UK: High Potential Individual – Englisch mindestens B2"],\
"GOV.UK: High Potential Individual — диплом университета из списка за последние 5 лет":["GOV.UK: High Potential Individual – Abschluss einer gelisteten Universität aus den letzten 5 Jahren"],\
"GOV.UK: гостевая виза — разрешённые деловые действия, для другой работы нужна рабочая виза":["GOV.UK: Besuchervisum – erlaubte geschäftliche Tätigkeiten; für andere Arbeit ist ein Arbeitsvisum nötig"],\
"GOV.UK: требования Skilled Worker, минимальная зарплата и ставка профессии":["GOV.UK: Anforderungen für Skilled Worker, Mindestgehalt und berufsbezogener Satz"],\
"Migration Department of Cyprus: Digital Nomad Visa — кто может подать":["Migration Department of Cyprus: Digital Nomad Visa – wer es beantragen kann"],\
"Migration Department of Cyprus: документы Digital Nomad — доход, надбавки за семью, страховка (v.19.03.2025)":["Migration Department of Cyprus: Unterlagen Digital Nomad – Einkommen, Familienzuschläge, Versicherung (v. 19.03.2025)"],\
"Migration Department of Cyprus: компании иностранного капитала — от €2 500 в месяц, контракт от 2 лет":["Migration Department of Cyprus: Unternehmen mit ausländischem Kapital – ab 2.500 € pro Monat, Vertrag ab 2 Jahren"],\
"Migration Department of Cyprus: основания для работы иностранцев":["Migration Department of Cyprus: Grundlagen für die Beschäftigung von Ausländern"],\
"Визовые правила Беларуси (постановление Совмина № 464 от 14.09.2026), п. 12: категории въездных виз":["Visaregeln von Belarus (Verordnung des Ministerrats Nr. 464 vom 14.09.2026), Nr. 12: Kategorien der Einreisevisa"],\
"Генконсульство Турции в Нью-Йорке: виза цифрового кочевника, диплом вуза (2026)":["Generalkonsulat der Türkei in New York: Visum für digitale Nomaden, Hochschulabschluss (2026)"],\
"Генконсульство Турции в Хьюстоне: виза цифрового кочевника, список гражданств и документы (2026)":["Generalkonsulat der Türkei in Houston: Visum für digitale Nomaden, Liste der Staatsangehörigkeiten und Unterlagen (2026)"],\
"Договор о Евразийском экономическом союзе, статья 97":["Vertrag über die Eurasische Wirtschaftsunion, Artikel 97"],\
"Европейский союз: право граждан ЕС работать в другой стране ЕС":["Europäische Union: Recht von EU-Bürgern, in einem anderen EU-Land zu arbeiten"],\
"Единая контактная точка Черногории: разрешение на временное проживание и работу":["Einheitliche Kontaktstelle Montenegro: befristete Aufenthalts- und Arbeitserlaubnis"],\
"Закон Беларуси «О внешней трудовой миграции» в редакции Закона № 233-З, ст. 25 и 28: специальное разрешение нанимателю":["Gesetz von Belarus „Über die externe Arbeitsmigration“ in der Fassung des Gesetzes Nr. 233-Z, Art. 25 und 28: Sondergenehmigung für den Arbeitgeber"],\
"Закон Германии о пребывании (AufenthG), § 21: разрешение для свободных профессий":["Deutsches Aufenthaltsgesetz (AufenthG), § 21: Aufenthaltserlaubnis für freie Berufe"],\
"Закон Грузии «О правовом статусе иностранцев и лиц без гражданства» (ред. от 25.06.2026): виды виз и ВНЖ":["Gesetz Georgiens „Über die Rechtsstellung von Ausländern und Staatenlosen“ (Fassung vom 25.06.2026): Arten von Visa und Aufenthaltstiteln"],\
"Закон Грузии «О трудовой миграции» (ред. от 25.06.2026): право на работу с 1 марта 2026 года":["Gesetz Georgiens „Über die Arbeitsmigration“ (Fassung vom 25.06.2026): Arbeitsrecht seit dem 1. März 2026"],\
"Закон РК «О миграции населения», ст. 1, 35–37: разрешение работодателю и справка для самостоятельного трудоустройства":["Gesetz der Republik Kasachstan „Über die Migration der Bevölkerung“, Art. 1, 35–37: Erlaubnis für Arbeitgeber und Bescheinigung für die eigenständige Arbeitssuche"],\
"Закон Турции № 6458 об иностранцах, ст. 30–31: виды вида на жительство":["Türkisches Ausländergesetz Nr. 6458, Art. 30–31: Arten der Aufenthaltserlaubnis"],\
"Закон Турции № 6735 о международной рабочей силе, ст. 6–7: работа только по разрешению":["Türkisches Gesetz Nr. 6735 über internationale Arbeitskräfte, Art. 6–7: Arbeit nur mit Erlaubnis"],\
"Закон Узбекистана «О занятости населения», ст. 107 и 111: подтверждение права на трудовую деятельность":["Gesetz Usbekistans „Über die Beschäftigung der Bevölkerung“, Art. 107 und 111: Bestätigung des Rechts auf Erwerbstätigkeit"],\
"Закон Черногории об иностранцах (Sl. list CG 12/2018), ст. 38: цели временного проживания и ВНЖ на 9 месяцев для поиска работы после учёбы или исследований":["Ausländergesetz Montenegros (Sl. list CG 12/2018), Art. 38: Zwecke des befristeten Aufenthalts und Aufenthaltstitel für 9 Monate zur Arbeitssuche nach Studium oder Forschung"],\
"Изменения Закона Черногории об иностранцах (Sl. list CG 3/2026), ст. 18 и 60a: виза D и ВНЖ цифрового кочевника":["Änderungen des Ausländergesetzes Montenegros (Sl. list CG 3/2026), Art. 18 und 60a: Visum D und Aufenthaltstitel für digitale Nomaden"],\
"МВД Германии: пороги зарплаты EU Blue Card на {year} год":["Bundesinnenministerium: Gehaltsschwellen der Blauen Karte EU für ",["year"]],\
"МИД Армении: граждане России въезжают без визы по всем видам паспортов":["Außenministerium Armeniens: russische Staatsangehörige reisen mit allen Passarten visumfrei ein"],\
"МИД Армении: при безвизовом режиме — не более 180 дней в году":["Außenministerium Armeniens: visumfrei höchstens 180 Tage pro Jahr"],\
"МИД Грузии: граждане России въезжают без визы и пребывают 1 год (постановление № 255)":["Außenministerium Georgiens: russische Staatsangehörige reisen visumfrei ein und bleiben 1 Jahr (Verordnung Nr. 255)"],\
"МИД Казахстана: виза Neo Nomad (B12-1) для удалённой работы, доход от $3 000 в месяц":["Außenministerium Kasachstans: Neo-Nomad-Visum (B12-1) für Remote-Arbeit, Einkommen ab 3.000 $ pro Monat"],\
"МИД ОАЭ: перечень стран с безвизовым въездом":["Außenministerium der VAE: Liste der Länder mit visumfreier Einreise"],\
"Официальный портал ОАЭ: виза для поиска работы и критерии образования/квалификации":["Offizielles Portal der VAE: Visum zur Arbeitssuche und Kriterien für Bildung/Qualifikation"],\
"Официальный портал ОАЭ: оффер, договор, разрешение на работу и рабочая виза":["Offizielles Portal der VAE: Jobangebot, Vertrag, Arbeitserlaubnis und Arbeitsvisum"],\
"Официальный портал ОАЭ: работа по гостевой или туристической визе запрещена":["Offizielles Portal der VAE: Arbeiten mit Besucher- oder Touristenvisum ist verboten"],\
"Посольство Германии: средства на проживание для Chancenkarte":["Deutsche Botschaft: Mittel für den Lebensunterhalt bei der Chancenkarte"],\
"Постановление Кабмина Узбекистана № 408, приложения 4 и 5: категории виз, IT-виза и безвизовый режим":["Verordnung des Ministerkabinetts Usbekistans Nr. 408, Anlagen 4 und 5: Visakategorien, IT-Visum und visumfreie Regelung"],\
"Правительство Германии: Chancenkarte, условия и баллы":["Bundesregierung: Chancenkarte, Voraussetzungen und Punkte"],\
"Правительство Германии: требования EU Blue Card":["Bundesregierung: Anforderungen der Blauen Karte EU"],\
"Правительство Сербии: виза D выдаётся под найденную работу":["Regierung Serbiens: Visum D wird für eine gefundene Arbeit erteilt"],\
"Правительство Сербии: единый ВНЖ и разрешение на работу для иностранцев":["Regierung Serbiens: kombinierte Aufenthalts- und Arbeitserlaubnis für Ausländer"],\
"Правительство Сербии: цифровые кочевники — налоговые льготы без отдельного ВНЖ":["Regierung Serbiens: digitale Nomaden – Steuervorteile ohne eigenen Aufenthaltstitel"],\
"Служба миграции и гражданства Армении, workpermit.am: ВНЖ по работе оформляет работодатель, граждане ЕАЭС освобождены":["Migrations- und Staatsbürgerschaftsdienst Armeniens, workpermit.am: Den Aufenthaltstitel zur Arbeit beantragt der Arbeitgeber, Staatsangehörige der EAWU sind befreit"],\
"Служба миграции и гражданства Армении: основания временного вида на жительство":["Migrations- und Staatsbürgerschaftsdienst Armeniens: Gründe für den befristeten Aufenthaltstitel"],\
"Федеральный закон № 114-ФЗ (ред. от 26.06.2026), статья 25.6: виды обыкновенных виз":["Föderales Gesetz Nr. 114-FZ (Fassung vom 26.06.2026), Art. 25.6: Arten gewöhnlicher Visa"],\
"Федеральный закон № 115-ФЗ (ред. от 26.07.2026), статьи 13 и 13.2: разрешение на работу, патент, ВКС":["Föderales Gesetz Nr. 115-FZ (Fassung vom 26.07.2026), Art. 13 und 13.2: Arbeitserlaubnis, Patent, hochqualifizierte Fachkräfte"],\
"Безвизовый въезд для вашего гражданства не проверен: уточните на официальном сайте страны.":["Die visumfreie Einreise für Ihre Staatsangehörigkeit ist nicht geprüft: Sehen Sie auf der offiziellen Website des Landes nach."],\
"Вы гражданин страны: разрешение на работу не нужно.":["Sie sind Staatsangehörige(r) des Landes: Eine Arbeitserlaubnis ist nicht nötig."],\
"Для вашего гражданства проверенного пути на работу нет: правила по остальным путям мы ещё не сверили с официальными источниками.":["Für Ihre Staatsangehörigkeit gibt es keinen geprüften Weg zur Arbeit: Die Regeln der übrigen Wege haben wir noch nicht mit offiziellen Quellen abgeglichen."],\
"Официальные правила не дают иностранцу пути на работу в этой стране по вашим ответам.":["Nach Ihren Antworten sehen die offiziellen Regeln für Sie keinen Weg zur Arbeit in diesem Land vor."],\
"По вашим ответам есть препятствие.":["Nach Ihren Antworten gibt es eine Hürde."],\
"Порог: {amount} в год.":["Schwelle: ",["amount"]," pro Jahr."],\
"Порог: {amount} в месяц.":["Schwelle: ",["amount"]," pro Monat."],\
"Порог: {amount} на счёте.":["Schwelle: ",["amount"]," auf dem Konto."],\
"приложение OpenQareer":["OpenQareer-App"],\
"Приложение OpenQareer":["OpenQareer-App"],\
"Яндекс Браузер":["Yandex Browser"],\
"важно":["wichtig"],\
"высокий риск":["hohes Risiko"],\
"Личные данные открыты":["Persönliche Daten sind öffentlich"],\
"низкий риск":["niedriges Risiko"],\
"Нужно проверить сейчас":["Jetzt prüfen"],\
"полезно":["nützlich"],\
"Полезные доказательства":["Nützliche Belege"],\
"Расхождения с резюме":["Weicht vom Lebenslauf ab"],\
"Устаревшие профили":["Veraltete Profile"],\
"{count, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["count","plural",{"one":["#"," Unternehmen"],"other":["#"," Unternehmen"]}]],\
"{source} Города: {cities}.":[["source"]," Städte: ",["cities"],"."],\
"Бразилия":["Brasilien"],\
"Вакансии, открытые сейчас в крупных городах: сколько их и сколько из них удалённых.":["Aktuell offene Stellen in den großen Städten: wie viele es sind und wie viele davon remote sind."],\
"Вакансии, открытые сейчас в крупных городах: сколько их, где они и на какие роли.":["Aktuell offene Stellen in den großen Städten: wie viele es sind, wo sie sind und für welche Rollen."],\
"Зарплаты в вакансиях":["Gehälter in Stellenanzeigen"],\
"Источник: открытый каталог OpenQareer. Выборка: {sample} с вилкой «от — до», {date}.":["Quelle: offener Stellenkatalog von OpenQareer. Stichprobe: ",["sample"]," mit Gehaltsspanne, ",["date"],"."],\
"Источник: открытый каталог OpenQareer. Выборка: {sample}, {date}.":["Quelle: offener Stellenkatalog von OpenQareer. Stichprobe: ",["sample"],", ",["date"],"."],\
"Медиана вилок {per} до налогов. Половина вилок лежит между {low} и {high}.":["Median der Gehaltsspannen ",["per"],", brutto. Die Hälfte der Spannen liegt zwischen ",["low"]," und ",["high"],"."],\
"Обновлено {date}":["Stand: ",["date"]],\
"открыто в крупных городах на {date}":["offen in großen Städten, Stand ",["date"]],\
"Отчёты о рынке":["Marktberichte"],\
"Посчитать зарплату на руки":["Nettogehalt berechnen"],\
"Рынок труда в Бразилии в {year} году":["Arbeitsmarkt in Brasilien ",["year"]],\
"Рынок труда в Германии в {year} году":["Arbeitsmarkt in Deutschland ",["year"]],\
"Рынок труда в Испании в {year} году":["Arbeitsmarkt in Spanien ",["year"]],\
"Рынок труда в США и Великобритании в {year} году":["Arbeitsmarkt in den USA und Großbritannien ",["year"]],\
"Рынок труда во Франции в {year} году":["Arbeitsmarkt in Frankreich ",["year"]],\
"Составить резюме под вакансию":["Lebenslauf auf eine Stelle zuschneiden"],\
"Франция":["Frankreich"],\
"Цифры обновляются, загляните через пару минут.":["Die Zahlen werden gerade aktualisiert. Schauen Sie in ein paar Minuten wieder vorbei."],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]],\
"{lower} – {upper} в год":[["lower"]," – ",["upper"]," pro Jahr"],\
"{role}: зарплата в США в {year} году":[["role"],": Gehalt in den USA ",["year"]],\
"Берём вакансии с вилкой за год в долларах. Отдельно считаем медиану нижней и верхней границы. Уровень, где вакансий с вилкой меньше {minimum}, не показываем. Пересчёт каждый день.":["Wir werten Stellenanzeigen mit einer Gehaltsspanne pro Jahr in US-Dollar aus. Den Median der Unter- und der Obergrenze berechnen wir getrennt. Level mit weniger als ",["minimum"]," Stellen mit Gehaltsspanne zeigen wir nicht an. Täglich neu berechnet."],\
"Вакансий с вилкой «от — до» пока меньше {minimum}, поэтому медиану не публикуем.":["Bisher nennen weniger als ",["minimum"]," Stellen eine Gehaltsspanne von–bis, deshalb veröffentlichen wir keinen Median."],\
"Вилки из открытых вакансий: у каждой цифры есть выборка, валюта и дата.":["Gehaltsspannen aus offenen Stellen: Zu jeder Zahl gibt es Stichprobe, Währung und Datum."],\
"Вопросы на собеседовании по профессии":["Interviewfragen zu diesem Beruf"],\
"Все зарплаты по профессиям и странам":["Alle Gehälter nach Beruf und Land"],\
"Все уровни":["Alle Level"],\
"Выборка: {sample} с вилкой за 90 дней":["Stichprobe: ",["sample"]," mit Gehaltsspanne in den letzten 90 Tagen"],\
"Где больше всего вакансий в Великобритании?":["Wo gibt es in Großbritannien die meisten Stellen?"],\
"Где больше всего вакансий в Германии?":["Wo gibt es in Deutschland die meisten Stellen?"],\
"Где больше всего вакансий в Испании?":["Wo gibt es in Spanien die meisten Stellen?"],\
"Где больше всего вакансий в США?":["Wo gibt es in den USA die meisten Stellen?"],\
"Где больше всего вакансий во Франции?":["Wo gibt es in Frankreich die meisten Stellen?"],\
"Где искать: города с вакансиями":["Wo suchen: Städte mit offenen Stellen"],\
"Дата: {date}":["Datum: ",["date"]],\
"до налогов. Половина вакансий платит":["brutto. Die Hälfte der Stellen zahlt"],\
"Зарплаты":["Gehälter"],\
"Зарплаты · обновлено {date}":["Gehälter · aktualisiert am ",["date"]],\
"Зарплаты в Великобритании в вакансиях":["Gehälter in Stellenanzeigen in Großbritannien"],\
"Зарплаты в Германии в вакансиях":["Gehälter in Stellenanzeigen in Deutschland"],\
"Зарплаты в Испании в вакансиях":["Gehälter in Stellenanzeigen in Spanien"],\
"Зарплаты в США в вакансиях":["Gehälter in Stellenanzeigen in den USA"],\
"Зарплаты во Франции в вакансиях":["Gehälter in Stellenanzeigen in Frankreich"],\
"Зарплаты по профессиям и странам":["Gehälter nach Beruf und Land"],\
"Зарплаты по странам · по вакансиям":["Gehälter nach Ländern · aus Stellenanzeigen"],\
"Источник: {source}. Выборка: {sample} с вилкой «от — до». Данные на {date}.":["Quelle: ",["source"],". Stichprobe: ",["sample"]," mit Gehaltsspanne von–bis. Stand: ",["date"],"."],\
"Источник: вакансии открытого каталога OpenQareer, в которых названы США":["Quelle: Stellen aus dem offenen OpenQareer-Katalog, in denen die USA genannt sind"],\
"Как считаются эти цифры?":["Wie werden diese Zahlen berechnet?"],\
"Какую зарплату предлагают вакансии в Великобритании?":["Welches Gehalt bieten Stellenanzeigen in Großbritannien?"],\
"Какую зарплату предлагают вакансии в Германии?":["Welches Gehalt bieten Stellenanzeigen in Deutschland?"],\
"Какую зарплату предлагают вакансии в Испании?":["Welches Gehalt bieten Stellenanzeigen in Spanien?"],\
"Какую зарплату предлагают вакансии в США?":["Welches Gehalt bieten Stellenanzeigen in den USA?"],\
"Какую зарплату предлагают вакансии во Франции?":["Welches Gehalt bieten Stellenanzeigen in Frankreich?"],\
"Коротко:":["Kurz gesagt:"],\
"Медиана вилок":["Median der ausgeschriebenen Gehaltsspannen"],\
"Медиана вилок в вакансиях — {median} {per} до налогов, половина вакансий платит {range}. Выборка: {sample} с вилкой «от — до», {source}, {date}.":["Der Median der ausgeschriebenen Gehaltsspannen liegt bei ",["median"]," ",["per"]," brutto, die Hälfte der Stellen zahlt ",["range"],". Stichprobe: ",["sample"]," mit Gehaltsspanne von–bis, ",["source"],", ",["date"],"."],\
"Налоги в вакансиях не указаны.":["Die Stellenanzeigen nennen nicht, ob vor oder nach Steuern."],\
"Открытый каталог OpenQareer, {date}.":["Offener OpenQareer-Katalog, ",["date"],"."],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}":["offener Stellenkatalog von OpenQareer, größere Städte: ",["cities"]],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}; доски: {boards}":["offener Stellenkatalog von OpenQareer, größere Städte: ",["cities"],"; Jobbörsen: ",["boards"]],\
"Сколько зарабатывают в Великобритании по вакансиям в {year} году":["Was man in Großbritannien laut Stellenanzeigen ",["year"]," verdient"],\
"Сколько зарабатывают в Германии по вакансиям в {year} году":["Was man in Deutschland laut Stellenanzeigen ",["year"]," verdient"],\
"Сколько зарабатывают в Испании по вакансиям в {year} году":["Was man in Spanien laut Stellenanzeigen ",["year"]," verdient"],\
"Сколько зарабатывают в США по вакансиям в {year} году":["Was man in den USA laut Stellenanzeigen ",["year"]," verdient"],\
"Сколько зарабатывают во Франции по вакансиям в {year} году":["Was man in Frankreich laut Stellenanzeigen ",["year"]," verdient"],\
"Сколько платят по профессии {role} в США?":["Wie viel wird in den USA im Beruf ",["role"]," gezahlt?"],\
"Суммы в долларах США за год":["Jahresbeträge in US-Dollar"],\
"Типичная вилка в вакансиях США по профессии {role}: от {lower} до {upper} в год. {taxes} Выборка: {sample} с вилкой, {date}.":["Übliche Gehaltsspanne in US-Stellenanzeigen für ",["role"],": ",["lower"]," bis ",["upper"]," pro Jahr. ",["taxes"]," Stichprobe: ",["sample"]," mit Spanne, ",["date"],"."],\
"Уровень не указан":["Level nicht angegeben"],\
"Частые вопросы о зарплате в Великобритании":["Häufige Fragen zum Gehalt in Großbritannien"],\
"Частые вопросы о зарплате в Германии":["Häufige Fragen zum Gehalt in Deutschland"],\
"Частые вопросы о зарплате в Испании":["Häufige Fragen zum Gehalt in Spanien"],\
"Частые вопросы о зарплате в США":["Häufige Fragen zum Gehalt in den USA"],\
"Частые вопросы о зарплате во Франции":["Häufige Fragen zum Gehalt in Frankreich"],\
"Это суммы до налогов.":["Es sind Bruttobeträge."],\
"Это суммы на руки.":["Es sind Nettobeträge."],\
"В задачах роли — «{quote}». Какой результат здесь ждут в первые месяцы?":["Zur Rolle gehört „",["quote"],"“. Welches Ergebnis erwarten Sie hier in den ersten Monaten?"],\
"В задачах роли — «{quote}». Расскажите о похожей задаче: что сделали вы и чем она закончилась?":["Zur Rolle gehört „",["quote"],"“. Erzählen Sie von einer ähnlichen Aufgabe. Was haben Sie getan, und wie ist sie ausgegangen?"],\
"В описании вакансии — «{quote}». Какой ваш опыт ближе всего к этому?":["In der Stellenbeschreibung steht „",["quote"],"“. Welche Ihrer Erfahrungen kommt dem am nächsten?"],\
"В описании вакансии — «{quote}». Что в этом сейчас главное для команды?":["In der Stellenbeschreibung steht „",["quote"],"“. Was ist dem Team dabei gerade am wichtigsten?"],\
"В требованиях — «{quote}». В каких задачах это понадобится в первую очередь?":["Die Anforderungen nennen „",["quote"],"“. Welche Aufgaben brauchen das zuerst?"],\
"В требованиях — «{quote}». На каком примере вы покажете этот опыт?":["Die Anforderungen nennen „",["quote"],"“. Mit welchem Beispiel belegen Sie diese Erfahrung?"],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} в каталоге":[["count","plural",{"one":["Stelle"],"other":["Stellen"]}]," im Katalog"],\
"{count, plural, one {источник} few {источника} many {источников} other {источника}}":[["count","plural",{"one":["Quelle"],"other":["Quellen"]}]],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}}":[["count","plural",{"one":["Firma"],"other":["Firmen"]}]],\
"{count, plural, one {новая вакансия за сутки} few {новые вакансии за сутки} many {новых вакансий за сутки} other {новой вакансии за сутки}}":[["count","plural",{"one":["neue Stelle in den letzten 24 Stunden"],"other":["neue Stellen in den letzten 24 Stunden"]}]],\
"активных вакансий":["aktive Stellen"],\
"за сутки":["in 24 Stunden"],\
"млн":["Mio."],\
"Новые вакансии":["Neue Stellen"],\
"с сайтов работодателей":["von Websites der Arbeitgeber"],\
"тыс.":["Tsd."],\
"комментарий":["Kommentar"],\
"письмо":["Brief"],\
"пост":["Beitrag"],\
"Раз в 2 недели":["Alle 2 Wochen"],\
"Раз в неделю":["Einmal pro Woche"],\
"Нужен аккаунт на {host}":["Sie brauchen ein Konto bei ",["host"]],\
"Нужен вход в hh.ru":["Anmeldung bei hh.ru nötig"],\
"Нужен вход на {host}":["Anmeldung bei ",["host"]," nötig"],\
"Отправить в LinkedIn":["Über LinkedIn senden"],\
"Отправить в Telegram":["Über Telegram senden"],\
"Отправить на сайте":["Auf der Website bewerben"],\
"Отправить письмом":["Per E-Mail senden"],\
"Проверка на сайте":["Prüfung auf der Website"],\
"Оценка OpenQareer":["Schätzung von OpenQareer"],\
"Оценка OpenQareer, {date}":["Schätzung von OpenQareer, ",["date"]],\
"до {money}":["bis ",["money"]],\
"от {money}":["ab ",["money"]],\
"Free навсегда":["Free für immer"],\
"OpenQareer — на главную":["OpenQareer Startseite"],\
"site.faq":["Fragen"],\
"site.legal":["Rechtliches"],\
"site.pricing":["Preise"],\
"Telegram-бот":["Telegram-Bot"],\
"Администрирование":["Verwaltung"],\
"Блог":["Blog"],\
"В какую страну переехать":["In welches Land umziehen"],\
"Вакансии с прямых досок компаний без дублей, резюме под каждую вакансию по вашим фактам, отклики и подготовка к офферу.":["Stellen von den Karriereseiten der Unternehmen in einer Liste, ein Lebenslauf für jede Stelle aus Ihren Fakten, Bewerbungen und Interviewtraining."],\
"Войти":["Anmelden"],\
"Вопросы и ответы":["Fragen und Antworten"],\
"Все вакансии":["Alle Stellen"],\
"Дисклеймер":["Haftungsausschluss (auf Englisch)"],\
"Для Mac":["Für Mac"],\
"Для Windows":["Für Windows"],\
"Инструменты":["Werkzeuge"],\
"Как это работает":["So funktioniert es"],\
"Калькулятор зарплаты на руки":["Brutto-Netto-Rechner"],\
"Каталог вакансий":["Stellenbörse"],\
"Конструктор резюме":["Lebenslauf-Editor"],\
"Материалы для кандидата":["Ratgeber für Bewerber"],\
"Меню разделов":["Menü"],\
"Настройки cookie":["Cookie-Einstellungen"],\
"О проекте":["Über uns"],\
"Открыть кабинет":["Mein Bereich"],\
"Персональные данные":["Datenschutzerklärung (auf Englisch)"],\
"Поддержка":["Support"],\
"Помощь":["Hilfe"],\
"Приложение для Mac":["Mac-App"],\
"Приложение для Windows":["Windows-App"],\
"Разделы":["Bereiche"],\
"резюме, должности и вакансии со всего рынка":["Lebenslauf, Rollen und Stellen aus dem ganzen Markt"],\
"Скачать":["Herunterladen"],\
"Согласие":["Einwilligung (auf Englisch)"],\
"Соглашение":["Nutzungsbedingungen (auf Englisch)"],\
"Список инструментов":["Liste der Werkzeuge"],\
"Ссылки для скачивания":["Download-Links"],\
"Тарифы и что в них входит →":["Tarife und was enthalten ist →"],\
"до {value}":["bis ",["value"]],\
"от {value}":["ab ",["value"]],\
"Число":["Zahl"],\
"шаг {value}":["Schritt ",["value"]],\
"Деньги":["Gehalt"],\
"Другое":["Sonstiges"],\
"Не ответили":["Keine Antwort"],\
"Опыт":["Erfahrung"],\
"Уровень":["Niveau"],\
"Азия и Океания":["Asien und Ozeanien"],\
"Америка":["Amerika"],\
"Ближний Восток":["Naher Osten"],\
"Европа":["Europa"],\
"Евросоюз":["Europäische Union"],\
"Латинская Америка":["Lateinamerika"],\
"Северная Америка":["Nordamerika"],\
"СНГ":["GUS"],\
"Удалённо из любой страны":["Remote aus jedem Land"],\
"Удалённо, {place}":["Remote, ",["place"]],\
"Удалённо, только {place}":["Remote, nur ",["place"]],\
"Удалённо: {shown}":["Remote: ",["shown"]],\
"Удалённо: {shown} и ещё {hidden}":["Remote: ",["shown"]," und ",["hidden"]," weitere"],\
"Все {count} слов из требований есть в резюме.":["Alle ",["count"]," Wörter aus den Anforderungen stehen im Lebenslauf."],\
"Вставьте ссылку или текст вакансии — покажем, каких слов из требований нет в резюме.":["Fügen Sie den Link oder Text der Stelle ein – wir zeigen, welche Wörter aus den Anforderungen im Lebenslauf fehlen."],\
"Даты":["Zeitraum"],\
"Добавьте опыт с месяцем и годом начала и окончания.":["Fügen Sie Berufserfahrung mit Monat und Jahr von Beginn und Ende hinzu."],\
"Есть {present} из {total}. Нет: {list}.":[["present"]," von ",["total"]," vorhanden. Es fehlen: ",["list"],"."],\
"заголовок":["Überschrift"],\
"Ключевые слова":["Schlüsselwörter"],\
"место работы":["Arbeitsstelle"],\
"навыки":["Fähigkeiten"],\
"Не хватает разделов: {list}.":["Fehlende Abschnitte: ",["list"],"."],\
"Нет месяца и года (ММ.ГГГГ): {list}.":["Monat und Jahr fehlen (MM.JJJJ): ",["list"],"."],\
"образование":["Ausbildung"],\
"Одна колонка, без таблиц и картинок с текстом.":["Eine Spalte, ohne Tabellen und Bilder mit Text."],\
"опыт":["Berufserfahrung"],\
"Разделы читаются системой: заголовок, опыт, образование, навыки.":["Die Abschnitte sind für das System lesbar: Überschrift, Erfahrung, Ausbildung, Kenntnisse."],\
"Структура":["Aufbau"],\
"У каждого места работы есть месяц и год начала и окончания.":["Jede Station hat Monat und Jahr von Beginn und Ende."],\
"Компактный":["Kompakt"],\
"Современный":["Modern"],\
"Строгий":["Klassisch"],\
"I налоговый класс, без церковного налога, медстраховка со средней надбавкой 2,9 %, без детей.":["Steuerklasse I, ohne Kirchensteuer, Krankenversicherung mit durchschnittlichem Zusatzbeitrag von 2,9 %, ohne Kinder."],\
"Август":["August"],\
"Англия, Уэльс и Северная Ирландия (2026–27), National Insurance категории A.":["England, Wales und Nordirland (2026–27), National Insurance Kategorie A."],\
"Апрель":["April"],\
"Без вычетов на детей, ФСЗН 1 % в пределах лимита по Белстату.":["Ohne Kinderfreibeträge, 1 % an den Sozialschutzfonds im Rahmen der Belstat-Grenze."],\
"Без накопительной пенсии.":["Ohne kapitalgedeckte Rente."],\
"Без статуса cadre и дополнительной медстраховки, один налоговый пай. Налог на высокие доходы (CEHR) не учтён.":["Ohne Cadre-Status und ohne Zusatzkrankenversicherung, ein Steueranteil. Die Sondersteuer auf hohe Einkommen (CEHR) ist nicht berücksichtigt."],\
"ВНЖ по работе: подоходный налог, накопительная пенсия и военный взнос.":["Aufenthaltstitel zur Arbeit: Einkommensteuer, kapitalgedeckte Rente und Militärabgabe."],\
"Декабрь":["Dezember"],\
"Иностранный работник: подоходного налога и обязательных взносов нет.":["Ausländische Beschäftigte: keine Einkommensteuer und keine Pflichtbeiträge."],\
"Июль":["Juli"],\
"Июнь":["Juni"],\
"Май":["Mai"],\
"Март":["März"],\
"Наёмный работник: SGK, страхование от безработицы и гербовый сбор.":["Angestellte: SGK, Arbeitslosenversicherung und Stempelsteuer."],\
"Налоговый резидент РФ, без вычетов.":["Steuerlich in Russland ansässig, ohne Freibeträge."],\
"Налоговый резидент: ОПВ, ОСМС и базовый вычет 30 МРП в месяц.":["Steuerlich ansässig: Renten- und Krankenversicherungsbeiträge und Grundfreibetrag von 30 Berechnungsindizes pro Monat."],\
"Налоговый резидент: ставка 12 %, пенсионный взнос включён в налог.":["Steuerlich ansässig: Satz 12 %, Rentenbeitrag in der Steuer enthalten."],\
"Ноябрь":["November"],\
"Октябрь":["Oktober"],\
"Подгорица, надбавка к налогу 15 %, предел пенсионного взноса за 2025 г.":["Podgorica, Steuerzuschlag 15 %, Höchstgrenze der Rentenbeiträge 2025"],\
"Постоянный договор, без детей, 12 выплат в год; региональная часть налога взята по одной условной шкале.":["Unbefristeter Vertrag, keine Kinder, 12 Zahlungen im Jahr; für den regionalen Steueranteil gilt ein angenommener Tarif."],\
"Сентябрь":["September"],\
"Соцстрахование вычтено из базы, GeSY не вычитается, без индивидуальных вычетов.":["Die Sozialversicherung wird von der Bemessungsgrundlage abgezogen, GeSY nicht; keine individuellen Freibeträge."],\
"Только федеральный налог и FICA, налог штата не учтён. Одинокий работник, стандартный вычет.":["Nur Bundessteuer und FICA, ohne Steuer des Bundesstaats. Alleinstehend, Standardabzug."],\
"Трудовой договор (CLT), без иждивенцев и тринадцатой зарплаты.":["Arbeitsvertrag (CLT), ohne Unterhaltsberechtigte und ohne 13. Gehalt."],\
"Февраль":["Februar"],\
"Штатный работник, без годового налога на высокий доход.":["Angestellte in Vollzeit, ohne jährliche Zusatzsteuer auf hohe Einkommen."],\
"Январь":["Januar"],\
"Чтобы найти, кто ведёт вакансию, включите режим «Вы в поиске»: мы будем искать контакты нанимающих по вашим вакансиям.":["Um herauszufinden, wer eine Stelle betreut, aktivieren Sie „Offen für Angebote“: Wir suchen dann nach Kontakten der Einstellenden zu Ihren Stellen."],\
"Bundesgesundheitsministerium: средняя дополнительная ставка и предел 2026":["Bundesgesundheitsministerium: durchschnittlicher Zusatzbeitrag und Beitragsbemessungsgrenze 2026"],\
"Bundesregierung: страховые пределы 2026; Arbeitnehmeranteil по ставке 2,6%":["Bundesregierung: Beitragsbemessungsgrenzen 2026; Arbeitnehmeranteil bei 2,6 %"],\
"Deutsche Rentenversicherung: взносы в социальное страхование 2026":["Deutsche Rentenversicherung: Sozialversicherungsbeiträge 2026"],\
"Deutsche Rentenversicherung: значения пенсионного страхования 2026":["Deutsche Rentenversicherung: Werte der Rentenversicherung 2026"],\
"Deutsche Rentenversicherung: надбавка для бездетных работников":["Deutsche Rentenversicherung: Zuschlag für Kinderlose"],\
"Einkommensteuergesetz, § 32a: тариф налога на доходы за 2026 год":["Einkommensteuergesetz, § 32a: Einkommensteuertarif 2026"],\
"Pension and Disability Insurance Fund: максимальная база взноса 2026 года":["Pensions- und Invaliditätsversicherungsfonds: höchste Beitragsbemessungsgrundlage 2026"],\
"Pension Fund of Georgia: размер взноса участника":["Pensionsfonds Georgiens: Beitragssatz der Versicherten"],\
"Social Insurance Services: максимум страхуемого заработка за 2026 год":["Social Insurance Services: höchster versicherbarer Verdienst 2026"],\
"Tax Administration: необлагаемая часть зарплаты с 1 января 2026 года":["Steuerverwaltung: steuerfreier Teil des Gehalts ab 1. Januar 2026"],\
"Tax Administration: ставки взносов и минимальная база за 2026 год":["Steuerverwaltung: Beitragssätze und Mindestbemessungsgrundlage 2026"],\
"Tax Department: взносы GeSY и максимальный доход €180 000":["Steuerbehörde: GeSY-Beiträge und Einkommenshöchstgrenze von 180.000 €"],\
"Tax Department: налоговые шкалы физических лиц с 2026 года":["Steuerbehörde: Steuerstufen für natürliche Personen ab 2026"],\
"Закон о взносах на обязательное социальное страхование, статья 44":["Gesetz über Pflichtbeiträge zur Sozialversicherung, Artikel 44"],\
"Налоговый кодекс Грузии, статья 81: ставка подоходного налога":["Steuergesetzbuch Georgiens, Artikel 81: Einkommensteuersatz"],\
"Официальный портал ОАЭ: подоходный налог с физических лиц не взимается":["Offizielles Portal der VAE: keine Einkommensteuer für natürliche Personen"],\
"ФНС России: ставки НДФЛ по основной налоговой базе в 2026 году":["Russische Steuerbehörde: Einkommensteuersätze der Hauptbemessungsgrundlage 2026"],\
"GİB: тариф подоходного налога 2026, шкала для зарплаты":["GİB: Einkommensteuertarif 2026, Staffel für Löhne"],\
"GOV.UK: пороги и ставки National Insurance для работодателей 2026–27":["GOV.UK: Schwellenwerte und Sätze der National Insurance für Arbeitgeber 2026–27"],\
"GOV.UK: ставки и необлагаемый минимум подоходного налога 2026–27":["GOV.UK: Einkommensteuersätze und Grundfreibetrag 2026–27"],\
"SGK: минимальная и максимальная база взносов на 2026 год":["SGK: Mindest- und Höchstbemessungsgrundlage 2026"],\
"БелТА со ссылкой на Белстат: средняя зарплата в августе 2026 года 3 135,9 рубля (потолок взноса — пять средних зарплат)":["BelTA unter Berufung auf Belstat: Durchschnittsgehalt im August 2026 3.135,9 Rubel (die Beitragsgrenze liegt bei fünf Durchschnittsgehältern)"],\
"Главный город Подгорица: решение о надбавке к подоходному налогу, ставка 15% (Sl. list CG — opštinski propisi 31/2019)":["Hauptstadt Podgorica: Beschluss zum Zuschlag auf die Einkommensteuer, Satz 15 % (Sl. list CG — opštinski propisi 31/2019)"],\
"Закон Армении о возмещении вреда военнослужащим, ст. 11–12: дрошманишаин вчар":["Gesetz Armeniens über die Entschädigung von Soldaten, Art. 11–12: Militärabgabe"],\
"Закон Армении о накопительных пенсиях, ст. 5–6: социальный платёж":["Gesetz Armeniens über kapitalgedeckte Renten, Art. 5–6: Sozialabgabe"],\
"Закон Беларуси о взносах в ФСЗН, ст. 5: 1% работающего гражданина":["Gesetz von Belarus über Beiträge zum Sozialschutzfonds, Art. 5: 1 % vom Arbeitnehmer"],\
"Закон РК об обязательном социальном медицинском страховании, ст. 28: взнос работника и предел дохода":["Gesetz Kasachstans über die gesetzliche Krankenversicherung, Art. 28: Arbeitnehmerbeitrag und Einkommensgrenze"],\
"Закон Турции о гербовом сборе № 488: ставка 7,59‰ на зарплату и освобождение минимальной зарплаты":["Türkisches Stempelsteuergesetz Nr. 488: 7,59 ‰ auf das Gehalt, Mindestlohn befreit"],\
"Закон Черногории о взносах, ст. 18: взнос работника на страхование от безработицы 0,5%":["Beitragsgesetz Montenegros, Art. 18: 0,5 % Arbeitslosenversicherung der Arbeitnehmer"],\
"Министерство финансов Черногории: наибольшая годовая база пенсионного взноса 75 453 € (за 2025 год, за 2026 год ещё не опубликована)":["Finanzministerium Montenegros: höchste jährliche Bemessungsgrundlage der Rentenbeiträge 75.453 € (für 2025; für 2026 noch nicht veröffentlicht)"],\
"Налоговый кодекс Армении, ст. 150: ставка подоходного налога":["Steuergesetzbuch Armeniens, Art. 150: Einkommensteuersatz"],\
"Налоговый кодекс Беларуси (Особенная часть), ст. 209 и 214: вычет и ставки подоходного налога":["Steuergesetzbuch von Belarus (Besonderer Teil), Art. 209 und 214: Freibetrag und Einkommensteuersätze"],\
"Налоговый кодекс РК, ст. 363, 402, 403: ставки ИПН и вычеты":["Steuergesetzbuch Kasachstans, Art. 363, 402, 403: Einkommensteuersätze und Freibeträge"],\
"Налоговый кодекс Узбекистана, ст. 381 и 385: ставка 12% и пенсионный взнос из налога":["Steuergesetzbuch Usbekistans, Art. 381 und 385: Satz 12 % und Rentenbeitrag aus der Steuer"],\
"Службени лист Черногории 160/2025: ставки налога на доход с 1 января 2026 года":["Amtsblatt Montenegros 160/2025: Einkommensteuersätze ab 1. Januar 2026"],\
"Службени лист Черногории 94/2024: пенсионный взнос работника 10%":["Amtsblatt Montenegros 94/2024: Rentenbeitrag der Arbeitnehmer 10 %"],\
"Социальный кодекс РК, ст. 249: ставка и предел обязательных пенсионных взносов":["Sozialgesetzbuch Kasachstans, Art. 249: Satz und Grenze der Pflichtbeiträge zur Rente"],\
"BOE, Ley 35/2006: налог на доходы физических лиц (IRPF)":["BOE, Ley 35/2006: Einkommensteuer (IRPF)"],\
"BOE, Orden PJC/297/2026: взносы в социальное страхование 2026 года":["BOE, Orden PJC/297/2026: Sozialversicherungsbeiträge 2026"],\
"BOE, Real Decreto-ley 5/2026: вычет при низкой зарплате в 2026 году":["BOE, Real Decreto-ley 5/2026: Abzug bei niedrigem Lohn 2026"],\
"INSS: таблица взносов работника 2026 года":["INSS: Tabelle der Arbeitnehmerbeiträge 2026"],\
"IRS, Publication 505: ставки и стандартный вычет 2026 года":["IRS, Publication 505: Steuersätze und Standardabzug 2026"],\
"IRS, Tax Topic 560: дополнительный взнос Medicare":["IRS, Tax Topic 560: zusätzlicher Medicare-Beitrag"],\
"IRS, Tax Topic 751: взносы Social Security и Medicare":["IRS, Tax Topic 751: Beiträge zu Social Security und Medicare"],\
"Planalto, Lei 15.270/2025: уменьшение налога на доходы":["Planalto, Lei 15.270/2025: Senkung der Einkommensteuer"],\
"Receita Federal: таблицы налога на доходы 2026 года":["Receita Federal: Einkommensteuertabellen 2026"],\
"Service-public.fr: décote и порог взимания налога":["Service-public.fr: Décote und Erhebungsgrenze der Steuer"],\
"Service-public.fr: взносы из зарплаты в частном секторе":["Service-public.fr: Lohnabzüge in der Privatwirtschaft"],\
"Service-public.fr: вычет 10 % профессиональных расходов":["Service-public.fr: 10-%-Abzug für Werbungskosten"],\
"Service-public.fr: шкала налога на доходы 2026 года за 2025 год":["Service-public.fr: Einkommensteuertarif 2026 für die Einkünfte 2025"],\
"Больше цифр":["Mehr Zahlen"],\
"Короче":["Kürzer"],\
"Официальнее":["Formeller"],\
"Теплее":["Herzlicher"],\
"Алматы":["Almaty"],\
"Амстердам":["Amsterdam"],\
"Бангкок":["Bangkok"],\
"Берлин":["Berlin"],\
"Владивосток":["Wladiwostok"],\
"Дубай":["Dubai"],\
"Екатеринбург":["Jekaterinburg"],\
"Ереван":["Jerewan"],\
"Иркутск":["Irkutsk"],\
"Каир":["Kairo"],\
"Калининград":["Kaliningrad"],\
"Киев":["Kiew"],\
"Красноярск":["Krasnojarsk"],\
"Лиссабон":["Lissabon"],\
"Лондон":["London"],\
"Лос-Анджелес":["Los Angeles"],\
"Минск":["Minsk"],\
"Москва":["Moskau"],\
"Новосибирск":["Nowosibirsk"],\
"Нью-Йорк":["New York"],\
"Самара":["Samara"],\
"Стамбул":["Istanbul"],\
"Ташкент":["Taschkent"],\
"Тбилиси":["Tiflis"],\
"RSS-лента":["RSS-Feed"],\
"Telegram-каналы":["Telegram-Kanäle"],\
"Открытый API":["Offene API"],\
"Страница вакансий":["Karriereseite"],\
"ТрудВсем":["TrudVsem"],\
"гибрид":["hybrid"],\
"на месте":["vor Ort"],\
"удалённо":["remote"],\
"Подпись обновления не прошла проверку. Установка отменена.":["Die Signatur des Updates konnte nicht geprüft werden. Die Installation wurde abgebrochen."],\
"Есть несохранённый текст":["Es gibt nicht gespeicherten Text"],\
"Загрузка прервалась. Работа продолжается на текущей версии, ничего не потеряно.":["Der Download wurde unterbrochen. Sie arbeiten in der aktuellen Version weiter, es geht nichts verloren."],\
"Новое":["Neu"],\
"Перезапустить не получилось":["Neustart fehlgeschlagen"],\
"Сервис вернул ответ неожиданной формы. Повторите запрос.":["Wir haben eine unerwartete Antwort erhalten. Versuchen Sie es erneut."],\
"Напомнить компании {company} про ответ":[["company"]," nach einer Antwort fragen"],\
"Напомнить компании про ответ":["Das Unternehmen nach einer Antwort fragen"],\
"К содержанию":["Zum Inhalt springen"],\
"Автоотклики и публикации по расписанию остановятся сразу.":["Auto-Bewerbungen und geplante Beiträge werden sofort gestoppt."],\
"Аккаунт":["Konto"],\
"Аккаунт не удалён":["Konto wurde nicht gelöscht"],\
"Аккаунт удалится {deadline}":["Ihr Konto wird am ",["deadline"]," gelöscht"],\
"Вернуть аккаунт до конца срока: {address}.":["Um Ihr Konto bis dahin wiederherzustellen, schreiben Sie an ",["address"],"."],\
"Вход закроется сразу, на всех устройствах.":["Sie werden sofort auf allen Geräten abgemeldet."],\
"Вход закрыт. Вернуть: {address}":["Anmeldung gesperrt. Wiederherstellen: ",["address"]],\
"Выйти":["Abmelden"],\
"Данные сотрутся через 30 дней":["Ihre Daten werden in 30 Tagen gelöscht"],\
"Оставить":["Behalten"],\
"Профиль, отклики и дневник сотрутся через 30 дней.":["Ihr Profil, Ihre Bewerbungen und Ihr Tagebuch werden in 30 Tagen gelöscht."],\
"Удаление аккаунта":["Konto löschen"],\
"Удалить аккаунт":["Konto löschen"],\
"Удалить аккаунт?":["Konto löschen?"],\
"Выйти из аккаунта":["Abmelden"],\
"Выйти не получилось":["Abmeldung nicht möglich"],\
"Подключения":["Verbundene Konten"],\
"Подписка и оплата":["Abo und Zahlung"],\
"Приложение":["App"],\
"Разделы аккаунта":["Kontobereiche"],\
"Согласия и данные":["Einwilligungen und Daten"],\
"Уведомления":["Benachrichtigungen"],\
"app.theme":["Design"],\
"Валюта зарплат":["Gehaltswährung"],\
"Другой часовой пояс":["Andere Zeitzone"],\
"Интерфейс":["Oberfläche"],\
"Как в системе":["Wie das System"],\
"Не загрузилось":["Nicht geladen"],\
"Не сохранилось":["Nicht gespeichert"],\
"Русский":["Russisch"],\
"Светлая":["Hell"],\
"Тёмная":["Dunkel"],\
"Часовой пояс":["Zeitzone"],\
"Язык":["Sprache"],\
"Версия {next} установится при перезапуске":["Version ",["next"]," wird beim Neustart installiert"],\
"Версия {version}":["Version ",["version"]],\
"Есть версия {next}":["Version ",["next"]," ist verfügbar"],\
"Загружаем версию {next} · {percent} %":["Version ",["next"]," wird geladen · ",["percent"]," %"],\
"Не удалось проверить обновления":["Updates konnten nicht geprüft werden"],\
"Обновить":["Aktualisieren"],\
"Обновление не установилось":["Das Update wurde nicht installiert"],\
"Перезапустить":["Neu starten"],\
"Проверить обновления":["Nach Updates suchen"],\
"У вас последняя версия":["Sie haben die neueste Version"],\
"{line}. Включить снова можно только новой оплатой.":[["line"],". Zum erneuten Einschalten ist eine neue Zahlung nötig."],\
"Автопродление":["Automatische Verlängerung"],\
"Выбрать тариф":["Tarif wählen"],\
"Живой консультант":["Menschlicher Coach"],\
"Не отключилось":["Nicht ausgeschaltet"],\
"Отключить":["Ausschalten"],\
"Отключить автопродление":["Automatische Verlängerung ausschalten"],\
"Отключить автопродление?":["Automatische Verlängerung ausschalten?"],\
"Платежей нет":["Keine Zahlungen"],\
"Платежи и чеки":["Zahlungen und Belege"],\
"Платежи не загрузились":["Zahlungen nicht geladen"],\
"Подписка":["Abo"],\
"Продлить":["Verlängern"],\
"Раздел не загрузился":["Dieser Bereich wurde nicht geladen"],\
"Сменить тариф":["Tarif wechseln"],\
"Чек":["Beleg"],\
"Чек: {line}":["Beleg: ",["line"]],\
"plan.activated":[["name"]," ist aktiv"],\
"Банк отклонил платёж":["Die Bank hat die Zahlung abgelehnt"],\
"Деньги не списаны.":["Es wurde nichts abgebucht."],\
"Оплата ещё не пришла":["Die Zahlung ist noch nicht eingegangen"],\
"Оплачивая, вы принимаете <a>пользовательское соглашение</a>":["Mit der Zahlung akzeptieren Sie die <a>Nutzungsbedingungen</a>"],\
"Остаться на {name}":["Bei ",["name"]," bleiben"],\
"Открыть":["Öffnen"],\
"Открыть страницу оплаты":["Zahlungsseite öffnen"],\
"Перейти к оплате":["Weiter zur Zahlung"],\
"Перейти к оплате {name}":["Weiter zur Zahlung für ",["name"]],\
"Переход к оплате":["Zahlung"],\
"Проверить оплату":["Zahlung prüfen"],\
"Проверить оплату не получилось":["Die Zahlung konnte nicht geprüft werden"],\
"Сначала подтвердите почту":["Bestätigen Sie zuerst Ihre E-Mail-Adresse"],\
"Согласен на автоматическое списание {price} раз в месяц. Отключить можно в любой момент в разделе «Подписка и оплата».":["Ich bin damit einverstanden, dass ",["price"]," einmal im Monat automatisch abgebucht wird. Ich kann das jederzeit unter „Abo und Zahlung“ ausschalten."],\
"Сумма":["Betrag"],\
"Счёт не создался":["Die Rechnung wurde nicht erstellt"],\
"Импортировать данные из профиля":["Profildaten importieren"],\
"Импортировать данные из резюме":["Lebenslaufdaten importieren"],\
"connection.disconnect":["Trennen"],\
"вход истёк":["Anmeldung abgelaufen"],\
"данные загружены":["Daten importiert"],\
"не подключено":["nicht verbunden"],\
"не подтверждена":["nicht bestätigt"],\
"Обновить сейчас":["Jetzt aktualisieren"],\
"Отключить {name}":[["name"]," trennen"],\
"Отключить {name}?":[["name"]," trennen?"],\
"подключён":["verbunden"],\
"подключено":["verbunden"],\
"Подключить":["Verbinden"],\
"подтверждена":["bestätigt"],\
"Почта":["E-Mail"],\
"Сменить резюме":["Lebenslauf wechseln"],\
"{name}: отключено":[["name"],": getrennt"],\
"вход выполнен":["angemeldet"],\
"Ещё действия: {name}":["Weitere Aktionen: ",["name"]],\
"На hh.ru у вас нет резюме":["Sie haben keinen Lebenslauf auf hh.ru"],\
"Подключения не загрузились":["Verbundene Konten nicht geladen"],\
"Подключено {connected} из {total}":[["connected"]," von ",["total"]," verbunden"],\
"Подключить {name}":[["name"]," verbinden"],\
"Подключить Telegram":["Telegram verbinden"],\
"Автоотклики и публикации в LinkedIn":["Auto-Bewerbungen und LinkedIn-Beiträge"],\
"Ваши данные":["Ihre Daten"],\
"Возобновить":["Fortsetzen"],\
"Выгрузка готовится":["Export wird vorbereitet"],\
"Выгрузка данных":["Datenexport"],\
"Выгрузка не получилась":["Export fehlgeschlagen"],\
"Действия от вашего имени":["Aktionen in Ihrem Namen"],\
"На что вы дали согласие":["Wozu Sie eingewilligt haben"],\
"Настроить":["Einrichten"],\
"Настроить автоотклики":["Auto-Bewerbungen einrichten"],\
"Остановить всё":["Alles stoppen"],\
"Остановить всё?":["Alles stoppen?"],\
"Остановить не получилось":["Stoppen nicht möglich"],\
"Остановятся автоотклики на hh.ru и публикации в LinkedIn.":["Das stoppt Auto-Bewerbungen auf hh.ru und Beiträge auf LinkedIn."],\
"Остановятся публикации в LinkedIn.":["Das stoppt Beiträge auf LinkedIn."],\
"Отмена":["Abbrechen"],\
"Отозвать":["Widerrufen"],\
"Скачать ещё раз":["Erneut herunterladen"],\
"Скачать мои данные":["Meine Daten herunterladen"],\
"Согласие не отозвано":["Einwilligung nicht widerrufen"],\
"Файл JSON":["JSON-Datei"],\
"Файл JSON со всеми данными профиля, откликов и дневника":["Eine JSON-Datei mit allen Daten zu Profil, Bewerbungen und Tagebuch"],\
"Файл сохранён":["Datei gespeichert"],\
"Файл сохранён: {file}":["Datei gespeichert: ",["file"]],\
"Как присылать":["Zustellung"],\
"Как часто":["Wie oft"],\
"На заблокированном экране и в письме будет «Ответ работодателя».":["Auf dem Sperrbildschirm und in der E-Mail steht „Antwort des Arbeitgebers“."],\
"Настройка не сохранилась":["Einstellung nicht gespeichert"],\
"Настройки не загрузились":["Einstellungen nicht geladen"],\
"Не показывать название компании":["Firmennamen ausblenden"],\
"Раз в день":["Einmal täglich"],\
"Сразу":["Sofort"],\
"Что увидят вместо названия":["Was statt des Namens angezeigt wird"],\
"Запуск при входе в систему":["Beim Anmelden öffnen"],\
"Значок в области уведомлений":["Symbol im Infobereich"],\
"Значок в строке меню":["Symbol in der Menüleiste"],\
"Обновления":["Updates"],\
"Обновлять автоматически":["Automatisch aktualisieren"],\
"Работа приложения":["Verhalten der App"],\
"Не сейчас":["Jetzt nicht"],\
"Поручаю":["Ich beauftrage"],\
"Поручение":["Auftrag"],\
"Само ответит о контактах, опыте и языках. О деньгах, переезде и остальном спросит вас":["Zu Kontakten, Erfahrung und Sprachen antwortet die App selbst. Nach Geld, Umzug und allem anderen fragt sie Sie"],\
"Изменилось, подтвердите заново":["Geändert, bitte erneut bestätigen"],\
"Не подтверждено для автооткликов":["Nicht für Auto-Bewerbungen bestätigt"],\
"Подтвердить для автооткликов":["Für Auto-Bewerbungen bestätigen"],\
"Подтверждено для автооткликов":["Für Auto-Bewerbungen bestätigt"],\
"Показать текст":["Text anzeigen"],\
"Резюме не прочиталось":["Lebenslauf konnte nicht gelesen werden"],\
"Резюме не сохранилось":["Lebenslauf nicht gespeichert"],\
"Скрыть текст":["Text ausblenden"],\
"Снять подтверждение":["Bestätigung zurückziehen"],\
"Читаем резюме на hh.ru…":["Ihr hh.ru-Lebenslauf wird gelesen…"],\
"Подключить hh.ru":["hh.ru verbinden"],\
"hh.ru не открывается из вашей сети. Смените сеть или загрузите PDF-резюме.":["hh.ru lässt sich aus Ihrem Netzwerk nicht öffnen. Wechseln Sie das Netzwerk oder laden Sie Ihren Lebenslauf als PDF hoch."],\
"Войдите в hh.ru в отдельном окне. Веб-версия не может прочитать страницу и не обновит резюме.":["Melden Sie sich bei hh.ru in einem separaten Fenster an. Die Webversion kann diese Seite nicht lesen, daher wird Ihr Lebenslauf nicht aktualisiert."],\
"Вход в hh.ru":["Anmeldung bei hh.ru"],\
"Окно входа не найдено. Нажмите «Отмена» и подключитесь снова.":["Das Anmeldefenster wurde nicht gefunden. Wählen Sie „Abbrechen“ und verbinden Sie erneut."],\
"Показать окно":["Fenster anzeigen"],\
"hh.ru просит пройти проверку":["hh.ru verlangt eine Prüfung von Ihnen"],\
"Войти в hh.ru":["Bei hh.ru anmelden"],\
"Выбрать резюме":["Lebenslauf wählen"],\
"Какое резюме hh.ru взять":["Welchen hh.ru-Lebenslauf verwenden"],\
"Нужен вход в LinkedIn":["Zuerst bei LinkedIn anmelden"],\
"Открыть окно":["Fenster öffnen"],\
"Открыть окно hh.ru":["hh.ru-Fenster öffnen"],\
"Профиль из hh.ru не обновился":["Das hh.ru-Profil wurde nicht aktualisiert"],\
"Профиль из LinkedIn не обновился":["Das LinkedIn-Profil wurde nicht aktualisiert"],\
"Профиль обновлён из hh.ru":["Profil von hh.ru aktualisiert"],\
"Резюме hh.ru не прочитались":["Ihre hh.ru-Lebensläufe konnten nicht gelesen werden"],\
"Резюме для откликов: {title}":["Lebenslauf für Bewerbungen: ",["title"]],\
"Резюме на hh.ru":["Lebensläufe auf hh.ru"],\
"Скрыто на hh.ru":["Auf hh.ru verborgen"],\
"Читаем профиль в LinkedIn…":["Ihr LinkedIn-Profil wird gelesen…"],\
"Заявка не отправилась":["Ihre Anfrage konnte nicht gesendet werden"],\
"Заявка отправлена":["Anfrage gesendet"],\
"Оставить заявку":["Anfrage senden"],\
"{label}: Telegram — подключить Telegram":[["label"],": Telegram verbinden"],\
"Telegram не ответил":["Telegram hat nicht geantwortet"],\
"Telegram подключён":["Telegram verbunden"],\
"Ждём подтверждения в Telegram":["Warten auf Bestätigung in Telegram"],\
"Настройки уведомлений":["Benachrichtigungseinstellungen"],\
"Отвязать":["Verknüpfung lösen"],\
"Открыть бота":["Bot öffnen"],\
"Получить новую":["Neuen holen"],\
"Ссылка устарела":["Der Link ist abgelaufen"],\
"Что и куда присылать":["Was wohin gesendet wird"],\
"включено на этом {device}":["eingeschaltet auf ",["device"]],\
"включено на этом устройстве":["auf diesem Gerät eingeschaltet"],\
"Вход по Touch ID / Face ID":["Anmeldung mit Touch ID / Face ID"],\
"выключено":["aus"],\
"Добавить":["Hinzufügen"],\
"Добавить устройство":["Gerät hinzufügen"],\
"ключей: {count}":["Schlüssel: ",["count"]],\
"Код из приложения-аутентификатора":["Code aus Ihrer Authentifizierungs-App"],\
"Не удалось добавить устройство":["Gerät konnte nicht hinzugefügt werden"],\
"Текущий пароль":["Aktuelles Passwort"],\
"Платёж не прошёл":["Zahlung fehlgeschlagen"],\
"Дать согласие":["Einwilligen"],\
"Согласия, выгрузка, удаление":["Einwilligungen, Export, Löschung"],\
"Тема, язык, часовой пояс, валюта":["Design, Sprache, Zeitzone, Währung"],\
"Вход":["Anmeldung"],\
"Выйти на других устройствах":["Auf anderen Geräten abmelden"],\
"ждёт кода: {email}":["wartet auf einen Code: ",["email"]],\
"Завершить":["Abmelden"],\
"Завершить сеанс: {device}, {line}":["Abmelden: ",["device"],", ",["line"]],\
"Изменить":["Ändern"],\
"Имя":["Name"],\
"Имя сохранено":["Name gespeichert"],\
"Пароль":["Passwort"],\
"Пароль изменён":["Passwort geändert"],\
"Пароль изменён. Ключи входа удалены — добавьте Touch ID заново":["Passwort geändert. Ihre Anmeldeschlüssel wurden entfernt, fügen Sie Touch ID erneut hinzu"],\
"Почта для входа":["E-Mail für die Anmeldung"],\
"Почта и имя":["E-Mail und Name"],\
"Почта изменена":["E-Mail geändert"],\
"Сеанс не завершился":["Das Gerät konnte nicht abgemeldet werden"],\
"сейчас · этот сеанс":["jetzt · diese Sitzung"],\
"Сменить пароль":["Passwort ändern"],\
"Устройства":["Geräte"],\
"{note} Отключить в <a>Аккаунте</a>":[["note"]," Ausschalten unter <a>Konto</a>"],\
"{price} в месяц":[["price"]," pro Monat"],\
"ваш":["Ihr Tarif"],\
"Входит в любой тариф":["In jedem Tarif enthalten"],\
"Перейти на {name}":["Zu ",["name"]," wechseln"],\
"Сравнение тарифов":["Tarife vergleichen"],\
"Ваш тариф":["Ihr Tarif"],\
"Тарифы не загрузились":["Tarife nicht geladen"],\
"Включить":["Einschalten"],\
"Готово":["Fertig"],\
"Защита не включилась":["Einschalten nicht möglich"],\
"Ключ для ввода вручную":["Schlüssel zur manuellen Eingabe"],\
"Коды скопированы":["Codes kopiert"],\
"Резервные коды · {count}":["Backup-Codes · ",["count"]],\
"Скопировать ключ":["Schlüssel kopieren"],\
"Скопировать коды":["Codes kopieren"],\
"QR-код для приложения-аутентификатора":["QR-Code für Ihre Authentifizierungs-App"],\
"включена":["an"],\
"выключена":["aus"],\
"Двухфакторная защита":["Zwei-Faktor-Authentifizierung"],\
"Двухфакторная защита · включена":["Zwei-Faktor-Authentifizierung · an"],\
"Для входа останется только пароль.":["Sie melden sich dann nur noch mit Ihrem Passwort an."],\
"Защита не отключилась":["Ausschalten nicht möglich"],\
"Коды не обновились":["Codes nicht aktualisiert"],\
"Новые коды":["Neue Codes"],\
"Отключить двухфакторную защиту?":["Zwei-Faktor-Authentifizierung ausschalten?"],\
"Отключить защиту":["Authentifizierung ausschalten"],\
"Подключение не началось":["Die Einrichtung konnte nicht gestartet werden"],\
"Показать новые коды":["Neue Codes anzeigen"],\
"Резервные коды: осталось {count}":["Verbleibende Backup-Codes: ",["count"]],\
"сборка {sha}":["Build ",["sha"]],\
"{applicationsLine} · подключён без оплаты":[["applicationsLine"]," · ohne Zahlung aktiv"],\
"{limit, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} в месяц":[["limit","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]," pro Monat"],\
"{name} действует до {until}":[["name"]," ist aktiv bis ",["until"]],\
"{price} в месяц · до {until}":[["price"]," pro Monat · bis ",["until"]],\
"без лимита":["unbegrenzt"],\
"Больше писем под вакансии и пробные интервью":["Mehr angepasste Anschreiben und Probeinterviews"],\
"Вопросы к интервью":["Interviewfragen"],\
"Для активного поиска сразу в нескольких ролях":["Für eine aktive Suche in mehreren Rollen gleichzeitig"],\
"Месяц с даты оплаты":["Ein Monat ab dem Zahlungsdatum"],\
"Начало поиска без оплаты":["Starten Sie Ihre Suche kostenlos"],\
"Отклики без лимита":["Unbegrenzt Bewerbungen"],\
"Период":["Zeitraum"],\
"Подготовка ответов":["Antworten vorbereiten"],\
"Процент совпадения":["Übereinstimmung"],\
"Работает по всем ролям, больше откликов и тренировок":["Für alle Rollen, mit mehr Bewerbungen und Übungen"],\
"Резюме под вакансию":["Lebenslauf für die Stelle"],\
"Следующее списание {next}":["Nächste Abbuchung ",["next"]],\
"Тариф":["Tarif"],\
"{title}: текст согласия":[["title"],": Text der Einwilligung"],\
"Обновить согласие":["Einwilligung aktualisieren"],\
"Текст согласия":["Text der Einwilligung"],\
"«Вы в поиске»":["Offen für Angebote"],\
"автоотклики ждут обновления согласия":["Auto-Bewerbungen warten auf die aktualisierte Einwilligung"],\
"выключены":["aus"],\
"идут":["laufen"],\
"Каждую просьбу о знакомстве вы подтверждаете сами":["Jede Bitte um Vorstellung bestätigen Sie selbst"],\
"остановлены":["gestoppt"],\
"Отклики":["Bewerbungen"],\
"Отозвать согласие на цифровой след?":["Einwilligung zur Online-Präsenz widerrufen?"],\
"Отправлять отклики от вашего имени":["Bewerbungen in Ihrem Namen senden"],\
"Подключённый профиль":["Verbundenes Profil"],\
"Показывать знакомого у вакансии и в «Хочу в компанию»":["Ihre Kontakte bei Stellen und unter „Wunschfirmen“ anzeigen"],\
"Посредник для других кандидатов":["Vorstellungen für andere Bewerber"],\
"Проверять, что данные профиля на площадке не устарели":["Prüfen, ob Ihre Profildaten auf dem Portal aktuell sind"],\
"Проверять, что о вас видно в открытом доступе":["Prüfen, was öffentlich über Sie sichtbar ist"],\
"публикации идут, автоотклики ждут обновления согласия":["Beiträge laufen, Auto-Bewerbungen warten auf die aktualisierte Einwilligung"],\
"Разрешает искать рекрутеров и тёплые пути":["Erlaubt uns, nach Recruitern und Kontakten zu suchen"],\
"Связи для рекомендаций":["Kontakte für Empfehlungen"],\
"Сохранённые проверки и находки удалятся.":["Gespeicherte Prüfungen und Funde werden gelöscht."],\
"Цифровой след":["Online-Präsenz"],\
"Тарифы":["Tarife"],\
"{account} · подключено":[["account"]," · verbunden"],\
"{first} и {last} подключены":[["first"]," und ",["last"]," verbunden"],\
"{join} и {last}":[["join"]," und ",["last"]],\
"{name} подключён":[["name"]," verbunden"],\
"notify.replies":["Antworten"],\
"в Telegram":["in Telegram"],\
"в приложении":["in der App"],\
"Вакансии нужных компаний":["Stellen bei Wunschfirmen"],\
"вчера, {time}":["gestern, ",["time"]],\
"Выключены":["Aus"],\
"давно":["vor langer Zeit"],\
"данные загружены, вход не выполнен":["Daten importiert, nicht angemeldet"],\
"Другое устройство":["Anderes Gerät"],\
"Итоги недели":["Wochenfazit"],\
"на почту":["per E-Mail"],\
"Напоминания":["Erinnerungen"],\
"Обновлено {when}":["Aktualisiert ",["when"]],\
"Пароль, двухфакторная защита, {devices, plural, one {# устройство} few {# устройства} many {# устройств} other {# устройства}}":["Passwort, Zwei-Faktor-Authentifizierung, ",["devices","plural",{"one":["#"," Gerät"],"other":["#"," Geräte"]}]],\
"Письмо на одобрение":["Anschreiben zur Freigabe"],\
"Площадки не подключены":["Keine Konten verbunden"],\
"Приглашения":["Einladungen"],\
"Сбой отклика":["Bewerbung fehlgeschlagen"],\
"сегодня, {time}":["heute, ",["time"]],\
"сейчас · эта сессия":["jetzt · diese Sitzung"],\
"Устройства · {devices}":["Geräte · ",["devices"]],\
"Это устройство":["Dieses Gerät"],\
"Имя не сохранилось":["Name nicht gespeichert"],\
"Код из письма на {email}":["Code aus der E-Mail an ",["email"]],\
"Код не подошёл":["Dieser Code hat nicht funktioniert"],\
"Новая почта":["Neue E-Mail"],\
"Новый пароль":["Neues Passwort"],\
"Пароли не совпадают":["Die Passwörter stimmen nicht überein"],\
"Пароль не сохранился":["Passwort nicht gespeichert"],\
"Повторите новый пароль":["Neues Passwort wiederholen"],\
"Подтвердить почту":["E-Mail bestätigen"],\
"Получить код":["Code anfordern"],\
"Почта не сохранилась":["E-Mail nicht gespeichert"],\
"Сохранить имя":["Namen speichern"],\
"Сохранить пароль":["Passwort speichern"],\
"10 диалогов":["10 Chats"],\
"15 в месяц":["15 pro Monat"],\
"150 в месяц":["150 pro Monat"],\
"2 в месяц":["2 pro Monat"],\
"3 в месяц":["3 pro Monat"],\
"3 диалога в месяц":["3 Chats pro Monat"],\
"30 в месяц":["30 pro Monat"],\
"40 диалогов":["40 Chats"],\
"plan.included":["enthalten"],\
"plan.notIncluded":["nein"],\
"Без лимитов на отклики и тренировки":["Bewerbungen und Interviewtrainings ohne Limit"],\
"без ограничений":["unbegrenzt"],\
"Действует до {until}.":["Aktiv bis ",["until"],"."],\
"Диалогом считается один разговор с консультантом. Он идёт, пока вы не начнёте новый, не смените раздел или не замолчите на полчаса.":["Ein Chat ist ein Gespräch mit dem KI-Coach. Er dauert, bis Sie einen neuen beginnen, den Bereich wechseln oder eine halbe Stunde nichts schreiben."],\
"Консультант":["KI-Coach"],\
"Находит вакансии по одной роли":["Findet Stellen für eine Rolle"],\
"Отклик в одно нажатие в приложении для Mac и Windows":["Bewerbung mit einem Klick in der App für Mac und Windows"],\
"Оценка переезда":["Umzugsbewertung"],\
"Подбирает по трём ролям, готовит отклики, тренирует интервью":["Sucht Stellen für drei Rollen, bereitet Bewerbungen vor und übt Interviews"],\
"Подготовка отклика на сайтах работодателей и ATS":["Bewerbungsvorbereitung auf Arbeitgeberseiten und ATS"],\
"Подключение к LinkedIn и hh.ru":["LinkedIn-Import"],\
"Продлится {next}, {price}.":["Verlängert sich am ",["next"],", ",["price"],"."],\
"Рекомендации по должностям":["Rollenempfehlungen"],\
"Сколько откликов на подходящие роли OpenQareer берёт на себя":["Wie viele Bewerbungen auf passende Rollen OpenQareer übernimmt"],\
"Тренировки":["Übungen"],\
"Усиление резюме и проверка на ATS":["Lebenslauf verbessern und ATS-Check"],\
"Загружаем план адаптации":["Einarbeitungsplan wird geladen"],\
"План адаптации не загрузился":["Der Einarbeitungsplan wurde nicht geladen"],\
"Задача":["Aufgabe"],\
"Задача не добавилась, попробуйте ещё раз":["Die Aufgabe konnte nicht hinzugefügt werden. Versuchen Sie es erneut."],\
"Напишите задачу":["Geben Sie eine Aufgabe ein"],\
"Например: встреча с командой эксплуатации":["Zum Beispiel: Treffen mit dem Betriebsteam"],\
"Новая задача":["Neue Aufgabe"],\
"Срок":["Frist"],\
"Укажите срок":["Geben Sie eine Frist ein"],\
"Компании из откликов":["Unternehmen, bei denen Sie sich beworben haben"],\
"Не скопировалось — выделите текст вручную":["Kopieren nicht möglich. Markieren Sie den Text manuell."],\
"Скопировано":["Kopiert"],\
"Скопировать":["Kopieren"],\
"Добавьте замеры целей и людей на новом месте":["Fügen Sie Zielmessungen und Personen aus Ihrer neuen Stelle hinzu"],\
"Не скопировалось. Выделите текст письма вручную":["Kopieren nicht möglich. Markieren Sie den Text der E-Mail manuell."],\
"Отменить":["Rückgängig"],\
"Отметить, что отправили":["Als gesendet markieren"],\
"Отметка не сохранилась":["Das konnte nicht gespeichert werden"],\
"Первый месяц":["Erster Monat"],\
"Письмо отправлено {day}":["E-Mail gesendet ",["day"]],\
"Письмо скопировано":["E-Mail kopiert"],\
"Попросить встречу":["Um ein Treffen bitten"],\
"Проверка ИИ-консультанта":["Check durch den KI-Coach"],\
"Проверка на 30‑й день":["30-Tage-Check"],\
"Проверка на 30‑й день: всё по плану":["30-Tage-Check: alles im Plan"],\
"Проверка на 30‑й день: один сигнал":["30-Tage-Check: ein Warnsignal"],\
"Проверка не загрузилась":["Der Check wurde nicht geladen"],\
"Собираем проверку":["Check wird vorbereitet"],\
"Сохраняем отметку":["Wird gespeichert"],\
"Черновик письма руководителю":["E-Mail-Entwurf an Ihre Führungskraft"],\
"Встречи":["Treffen"],\
"День встречи":["Datum des Treffens"],\
"Изменить итоги":["Notizen bearbeiten"],\
"Итоги встречи":["Gesprächsnotizen"],\
"Итоги встречи · {day}":["Gesprächsnotizen · ",["day"]],\
"Итоги не сохранились, попробуйте ещё раз":["Ihre Notizen konnten nicht gespeichert werden. Versuchen Sie es erneut."],\
"Как измеряем":["Wie wir messen"],\
"Карта людей":["Personenkarte"],\
"Например: Ирина Лаврова, директор по технологиям":["Zum Beispiel: Irene Lavrov, CTO"],\
"Ожидания":["Erwartungen"],\
"Первая встреча с руководителем":["Erstes Treffen mit Ihrer Führungskraft"],\
"Подготовка":["Vorbereitung"],\
"Руководитель":["Führungskraft"],\
"Сделать цели и KPI":["Ziele und KPIs festlegen"],\
"Сохранить итоги":["Notizen speichern"],\
"Успех к 90-му дню":["Erfolg am 90. Tag"],\
"Что менять только с согласования":["Was nur nach Abstimmung geändert wird"],\
"Что решаю сам":["Was ich selbst entscheide"],\
"Время":["Zeit"],\
"Встреча не сохранилась, попробуйте ещё раз":["Das Treffen konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"День":["Tag"],\
"Добавить встречу":["Treffen hinzufügen"],\
"Новая встреча":["Neues Treffen"],\
"Следующие встречи":["Nächste Treffen"],\
"Убрать":["Entfernen"],\
"Что":["Was"],\
"Встреча не назначилась, попробуйте ещё раз":["Das Treffen konnte nicht geplant werden. Versuchen Sie es erneut."],\
"Группа":["Gruppe"],\
"Ещё {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," weitere Person"],"other":["#"," weitere Personen"]}]],\
"Как часто встречаться":["Wie oft Sie sich treffen"],\
"Когда":["Wann"],\
"Назначить":["Planen"],\
"Назначить встречу":["Treffen planen"],\
"Напишите имя или роль":["Geben Sie einen Namen oder eine Rolle ein"],\
"Например: ведущий разработчик":["Zum Beispiel: Lead Developer"],\
"Например: Илья":["Zum Beispiel: Alex"],\
"Например: цели года":["Zum Beispiel: Ziele für das Jahr"],\
"Не сохранилось, попробуйте ещё раз":["Das konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Новый человек":["Neue Person"],\
"по запросу":["bei Bedarf"],\
"Последняя встреча":["Letztes Treffen"],\
"раз в 2 недели":["alle 2 Wochen"],\
"раз в месяц":["monatlich"],\
"раз в неделю":["wöchentlich"],\
"Роль":["Rolle"],\
"С кем":["Mit"],\
"Сколько человек":["Wie viele Personen"],\
"Соседние команды":["Andere Teams"],\
"Сохранить":["Speichern"],\
"Тема":["Thema"],\
"Удалить":["Löschen"],\
"Удалить с карты? Назначенная встреча уйдёт из плана.":["Von der Karte entfernen? Das geplante Treffen wird aus Ihrem Plan entfernt."],\
"Укажите день":["Geben Sie ein Datum ein"],\
"Человек на карте":["Person auf der Karte"],\
"{count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}":[["count","plural",{"one":["#"," Rolle"],"other":["#"," Rollen"]}]],\
"без встречи":["noch nicht getroffen"],\
"Встреча {day} · Перенести":["Treffen ",["day"]," · Verschieben"],\
"Встреча: {nextName} · {day}":["Treffen: ",["nextName"]," · ",["day"]],\
"Добавить человека":["Person hinzufügen"],\
"Изменить: {personName}":["Bearbeiten: ",["personName"]],\
"Карта людей: с кем и как часто":["Personenkarte: wen Sie wie oft treffen"],\
"На карте пока никого":["Noch niemand auf der Karte"],\
"не встречались":["noch nicht getroffen"],\
"Перенести":["Verschieben"],\
"Перенести встречу {day}":["Treffen am ",["day"]," verschieben"],\
"последняя {day}":["zuletzt ",["day"]],\
"Адаптация по шагам":["Einarbeitung Schritt für Schritt"],\
"Готово: {title}":["Erledigt: ",["title"]],\
"Добавить задачу":["Aufgabe hinzufügen"],\
"Задачи: {title}":["Aufgaben: ",["title"]],\
"Запись: {day}":["Eintrag: ",["day"]],\
"с {day}":["seit ",["day"]],\
"Без переезда":["Ohne Umzug"],\
"Был переезд":["Umgezogen"],\
"Ответ не сохранился":["Die Antwort wurde nicht gespeichert"],\
"Открыть релокацию":["Umzug öffnen"],\
"Переезд ради этой работы":["Umzug für diese Stelle"],\
"В профиль: {title}":["Ins Profil: ",["title"]],\
"Задать цели":["Ziele festlegen"],\
"отстаёт":["im Rückstand"],\
"Перенесено":["Verschoben"],\
"Целей с замерами за 90 дней нет":["Keine Ziele mit Messungen in diesen 90 Tagen"],\
"Для разговора об итоговой оценке":["Für die Abschlussbeurteilung"],\
"Для резюме":["Für Ihren Lebenslauf"],\
"Итоги 90 дней":["Ergebnisse der 90 Tage"],\
"Итоги не загрузились":["Die Ergebnisse wurden nicht geladen"],\
"Подготовить разговор":["Gespräch vorbereiten"],\
"Собираем итоги":["Ihre Ergebnisse werden zusammengestellt"],\
"Цели на год вперёд":["Ziele für das kommende Jahr"],\
"Что дальше":["Wie es weitergeht"],\
"Что дальше в роли":["Wie es in dieser Rolle weitergeht"],\
"Добавить в профиль":["Ins Profil übernehmen"],\
"Добавить в профиль все подтверждённые":["Alle bestätigten ins Profil übernehmen"],\
"Перед добавлением записи проверяются на внутренние данные работодателя; в профиль идёт только то, что вы записали.":["Wir prüfen Einträge auf vertrauliche Arbeitgeberdaten, bevor wir sie hinzufügen. In Ihr Profil kommt nur, was Sie selbst geschrieben haben."],\
"Проверка записей":["Importierte Angaben prüfen"],\
"День выхода":["Startdatum"],\
"Куда вы выходите?":["Wo fangen Sie an?"],\
"Начать план":["Plan starten"],\
"План не создался, попробуйте ещё раз":["Der Plan konnte nicht erstellt werden. Versuchen Sie es erneut."],\
"План первых 90 дней на новом месте":["Ihre ersten 90 Tage in der neuen Stelle"],\
"Собрать план":["Plan erstellen"],\
"Укажите день выхода":["Geben Sie Ihr Startdatum ein"],\
"Укажите должность":["Geben Sie die Position ein"],\
"Укажите компанию":["Geben Sie das Unternehmen ein"],\
"Что от вас ждут":["Was von Ihnen erwartet wird"],\
"Чтобы собрать план, укажите, куда вы выходите":["Um den Plan zu erstellen, sagen Sie uns, wo Sie anfangen"],\
"Запись {day}":["Eintrag vom ",["day"]],\
"Из записей":["Aus Ihren Einträgen"],\
"Встреча с руководителем":["Treffen mit Ihrer Führungskraft"],\
"Выход {day}":["Start ",["day"]],\
"Ещё {count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} к HR о роли и испытательном сроке":[["count","plural",{"one":["#"," weitere Frage"],"other":["#"," weitere Fragen"]}]," an HR zu Rolle und Probezeit"],\
"Ещё {count}":[["count"]," weitere"],\
"Задач в этом шаге нет":["Keine Aufgaben in diesem Schritt"],\
"План адаптации":["Einarbeitungsplan"],\
"{withoutMeeting} без встречи":[["withoutMeeting"]," noch nicht getroffen"],\
"1 сигнал":["1 Warnsignal"],\
"был переезд":["umgezogen"],\
"в работе":["in Arbeit"],\
"вопросы HR и руководителю, план первой недели":["Fragen an HR und Führungskraft, Plan für die erste Woche"],\
"впереди":["bevorstehend"],\
"Выход завтра":["Sie starten morgen"],\
"готово":["erledigt"],\
"День {day} из 90":["Tag ",["day"]," von 90"],\
"День {day} из 90. Цель: {title}":["Tag ",["day"]," von 90. Ziel: ",["title"]],\
"До выхода":["Vor dem Start"],\
"До выхода {days} дн.":[["days"]," Tg. bis zum Start"],\
"До выхода: что уточнить и с чем прийти":["Vor dem Start: was Sie fragen und mitbringen sollten"],\
"документы и банк":["Unterlagen und Bank"],\
"доступы, знакомство, встречи один на один":["Zugänge, Vorstellung, Einzelgespräche"],\
"есть сигнал":["Warnsignal"],\
"Задачи · {tasksDone} из {tasksTotal}":["Aufgaben · ",["tasksDone"]," von ",["tasksTotal"]],\
"идёт":["läuft"],\
"К 30-му дню":["Bis Tag 30"],\
"К 60-му дню":["Bis Tag 60"],\
"К 90-му дню":["Bis Tag 90"],\
"Обустройство":["Ankommen"],\
"Обустройство: документы и банк":["Ankommen: Unterlagen und Bank"],\
"ожидания и критерии 90 дней":["Erwartungen und Kriterien für Ihre 90 Tage"],\
"Первые две недели":["Die ersten zwei Wochen"],\
"Первые две недели: доступы, команда, встречи":["Die ersten zwei Wochen: Zugänge, Team, Treffen"],\
"переезда не было":["kein Umzug"],\
"Проверка на 30-й день":["30-Tage-Check"],\
"пройдено":["abgeschlossen"],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}; оценивает {reviewer}.":["Entscheidung zur Probezeit (",["months","plural",{"one":["#"," Monat"],"other":["#"," Monate"]}],"): ",["day"],", bewertet von ",["reviewer"],"."],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}.":["Entscheidung zur Probezeit (",["months","plural",{"one":["#"," Monat"],"other":["#"," Monate"]}],"): ",["day"],"."],\
"Решение по испытательному сроку: {day}; оценивает {reviewer}.":["Entscheidung zur Probezeit: ",["day"],", bewertet von ",["reviewer"],"."],\
"Решение по испытательному сроку: {day}.":["Entscheidung zur Probezeit: ",["day"],"."],\
"с кем и как часто встречаться":["wen Sie wie oft treffen"],\
"Дневник":["Tagebuch"],\
"отклик {day}":["beworben am ",["day"]],\
"оффер":["Angebot"],\
"Отклик":["Bewerbung"],\
"Отклик в {company}":["Bewerbung bei ",["company"]],\
"Текст вакансии":["Stellenbeschreibung"],\
"Загружаем отклик":["Ihre Bewerbung wird geladen"],\
"Загружаем отклик…":["Bewerbung wird geladen…"],\
"Закончились отклики":["Keine Bewerbungen mehr"],\
"К откликам":["Zurück zu den Bewerbungen"],\
"Отклик не загрузился.":["Ihre Bewerbung wurde nicht geladen."],\
"Открыть: отклик":["Bewerbung öffnen"],\
"Резюме не собралось.":["Der Lebenslauf konnte nicht erstellt werden."],\
"У этого отклика нет вакансии из подбора: письмо собрать не из чего":["Diese Bewerbung ist mit keiner Stelle verknüpft, daher gibt es nichts, woraus sich ein Anschreiben verfassen ließe"],\
"Если работодатель спросит что-то ещё, отклик подождёт вас":["Wenn der Arbeitgeber noch etwas fragt, wartet die Bewerbung auf Sie"],\
"Контакты":["Kontaktdaten"],\
"Контакты не загрузились":["Die Kontaktdaten wurden nicht geladen"],\
"Сайт":["Website"],\
"Согласие на обработку данных":["Einwilligung in die Datenverarbeitung"],\
"Телефон":["Telefon"],\
"Электронная почта":["E-Mail"],\
"<b>{answered} из {total}</b> {answered, plural, one {готов} few {готовы} many {готово} other {готовы}}":["<b>",["answered"]," von ",["total"],"</b> fertig"],\
"Анкета":["Fragen"],\
"Анкета отправлена в чат hh.ru":["Antworten an den hh.ru-Chat gesendet"],\
"В чате hh.ru нет анкеты":["Im hh.ru-Chat gibt es keine Fragen"],\
"Ваш ответ":["Ihre Antwort"],\
"Готовность анкеты":["Fortschritt des Formulars"],\
"Загружаем анкету":["Das Formular wird geladen"],\
"Ответ не отправлен":["Antwort nicht gesendet"],\
"Ответ отправлен":["Antwort gesendet"],\
"Ответ работодателю":["Antwort an den Arbeitgeber"],\
"Ответьте работодателю":["Antworten Sie dem Arbeitgeber"],\
"Отправить":["Senden"],\
"Отправить анкету":["Antworten senden"],\
"Отправка":["Versand"],\
"отправляется":["wird gesendet"],\
"Письмо":["Anschreiben"],\
"Работодатель прислал анкету в чат hh.ru":["Der Arbeitgeber hat Fragen im hh.ru-Chat gesendet"],\
"Ваш ответ: {text}":["Ihre Antwort: ",["text"]],\
"Найти вариант":["Option finden"],\
"Найти вариант: {text}":["Option finden: ",["text"]],\
"Ничего не нашлось":["Nichts gefunden"],\
"{host} не принял ответ":[["host"]," hat diese Antwort nicht akzeptiert"],\
"<b>{answered} из {total}</b> готовы":["<b>",["answered"]," von ",["total"],"</b> fertig"],\
"Анкета на сайте ↗":["Formular auf der Website ↗"],\
"Анкета отмечена как отправленная":["Formular als gesendet markiert"],\
"Анкета отправлена":["Formular gesendet"],\
"Вернулись с hh.ru?":["Zurück von hh.ru?"],\
"Вернулись с сайта компании?":["Zurück von der Firmenwebsite?"],\
"на обязательные":["die Pflichtfragen"],\
"Не получилось скопировать":["Kopieren nicht möglich"],\
"необязательный":["optional"],\
"нужно ответить":["Antwort nötig"],\
"Ответы не сохранились. Повторите.":["Ihre Antworten wurden nicht gespeichert. Versuchen Sie es erneut."],\
"Ответы скопированы":["Antworten kopiert"],\
"Ответьте":["Beantworten Sie"],\
"Откуда ответ":["Woher diese Antwort stammt"],\
"Отметка не сохранилась.":["Die Änderung wurde nicht gespeichert."],\
"Отправить отклик с анкетой":["Bewerbung mit Antworten senden"],\
"Скопировать ответы":["Antworten kopieren"],\
"{number} из {total}":[["number"]," von ",["total"]],\
"Варианты правки":["Versionen der Änderung"],\
"Другой вариант":["Andere Version"],\
"Предыдущий вариант":["Vorherige Version"],\
"Следующий вариант":["Nächste Version"],\
"Выбрать другое":["Anderen wählen"],\
"На основе резюме":["Basierend auf Lebenslauf"],\
"Не выбрано":["Nicht ausgewählt"],\
"Резюме hh.ru":["hh.ru-Lebenslauf"],\
"Резюме hh.ru не выбралось. Повторите.":["Der hh.ru-Lebenslauf konnte nicht ausgewählt werden. Versuchen Sie es erneut."],\
"Читаем резюме в hh.ru":["Ihre hh.ru-Lebensläufe werden gelesen"],\
"Вернуть прежний":["Rückgängig"],\
"Одобрить письмо":["Anschreiben freigeben"],\
"Скопировать письмо":["Anschreiben kopieren"],\
"Что поменять":["Änderungen anfordern"],\
"* обязательные":["* Pflichtfelder"],\
"Вопросы работодателя":["Fragen des Arbeitgebers"],\
"Ещё {rest}":[["rest"]," weitere"],\
"Изменить ответ: {text}":["Antwort bearbeiten: ",["text"]],\
"Письмо одобрено":["Anschreiben freigegeben"],\
"Прежнее письмо не вернулось":["Das vorherige Anschreiben konnte nicht wiederhergestellt werden"],\
"Уйдёт в этом виде":["Es wird so gesendet"],\
"верно":["stimmt"],\
"Верно":["Stimmt"],\
"Исправить":["Korrigieren"],\
"Исправленный факт":["Korrigierter Fakt"],\
"Не получилось сохранить. Повторите.":["Speichern nicht möglich. Versuchen Sie es erneut."],\
"Пересобрать письмо":["Anschreiben neu verfassen"],\
"Проверьте факты":["Fakten prüfen"],\
"Факты не загрузились.":["Die Fakten wurden nicht geladen."],\
"«{text}»":["„",["text"],"“"],\
"В письме есть факт, которого нет в профиле:":["Im Anschreiben steht etwas, das in Ihrem Profil fehlt:"],\
"В письме есть факты, которых нет в профиле:":["Im Anschreiben stehen Angaben, die in Ihrem Profil fehlen:"],\
"Оставить как есть":["So lassen"],\
"английский":["Englisch"],\
"Деловой":["Sachlich"],\
"Изменить письмо":["Anschreiben bearbeiten"],\
"К отправке":["Prüfen und senden"],\
"Кому":["An"],\
"Одобрить":["Freigeben"],\
"Определить по вакансии":["Wie in der Anzeige"],\
"Пересобираем письмо…":["Anschreiben wird neu verfasst…"],\
"Письмо не собралось":["Das Anschreiben wurde nicht erstellt"],\
"Письмо не собралось.":["Das Anschreiben konnte nicht verfasst werden."],\
"по вакансии":["wie in der Anzeige"],\
"Подготовить письмо":["Anschreiben vorbereiten"],\
"Правка не сохранилась":["Die Änderung wurde nicht gespeichert"],\
"Приложить общее резюме":["Allgemeinen Lebenslauf anhängen"],\
"Проверьте письмо":["Anschreiben prüfen"],\
"Резюме под эту вакансию не собралось":["Für diese Stelle ließ sich kein Lebenslauf erstellen"],\
"Резюме под эту вакансию не собралось.":["Für diese Stelle ließ sich kein Lebenslauf erstellen."],\
"русский":["Russisch"],\
"Собираем письмо…":["Anschreiben wird verfasst…"],\
"Сообщения":["Nachrichten"],\
"Текст письма":["Text des Anschreibens"],\
"Тёплый":["Herzlich"],\
"Технический":["Technisch"],\
"Тон":["Ton"],\
"Факты профиля изменились":["Ihre Profilfakten haben sich geändert"],\
"PDF или DOCX":["PDF oder DOCX"],\
"Готовим письмо…":["Anschreiben wird vorbereitet…"],\
"Готовим резюме…":["Lebenslauf wird vorbereitet…"],\
"К отклику":["Zur Bewerbung"],\
"К письму":["Zum Anschreiben"],\
"Куда отправить":["Wohin senden"],\
"Написать":["Nachricht"],\
"Не откликаюсь":["Keine Bewerbung"],\
"Отклик отмечен как отправленный":["Bewerbung als gesendet markiert"],\
"Открыть вакансию":["Stelle öffnen"],\
"Отметка не сохранилась. Повторите.":["Die Markierung wurde nicht gespeichert. Versuchen Sie es erneut."],\
"Отправил":["Ich habe es gesendet"],\
"Отправлено":["Gesendet"],\
"Резюме, письмо и ответы":["Lebenslauf, Anschreiben und Antworten"],\
"Сопроводительное письмо":["Anschreiben"],\
"На основе резюме: {baseResume}":["Basierend auf Lebenslauf: ",["baseResume"]],\
"Не подготовлено":["Noch nicht vorbereitet"],\
"Одобрено":["Freigegeben"],\
"Осталось одобрить письмо":["Geben Sie das Anschreiben frei, um fortzufahren"],\
"Осталось одобрить письмо и резюме":["Geben Sie Anschreiben und Lebenslauf frei, um fortzufahren"],\
"Откликнуться":["Bewerben"],\
"Письмо и резюме":["Anschreiben und Lebenslauf"],\
"Резюме и письмо вставьте в форму на сайте":["Fügen Sie Lebenslauf und Anschreiben im Formular auf der Website ein"],\
"Резюме под эту вакансию":["Lebenslauf für diese Stelle"],\
"Сначала подготовим письмо":["Zuerst bereiten wir das Anschreiben vor"],\
"Закрыть":["Schließen"],\
"{answered, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":[["answered","plural",{"one":["#"," Antwort"],"other":["#"," Antworten"]}]],\
"{interview, plural, other {# интервью}}":[["interview","plural",{"one":["#"," Interview"],"other":["#"," Interviews"]}]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["sent","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]],\
"Ваши итоги":["Ihre Ergebnisse"],\
"Выбрать тариф с откликами":["Tarif mit Bewerbungen wählen"],\
"Отклики закончились":["Keine Bewerbungen mehr"],\
"Отложить":["Später"],\
"Перейти на {plan}":["Auf ",["plan"]," wechseln"],\
"Посмотреть тарифы":["Tarife ansehen"],\
"Что остаётся бесплатно":["Was kostenlos bleibt"],\
"Вы → {name}":["Sie → ",["name"]],\
"Где пересеклись":["Wo Sie sich begegnet sind"],\
"Не отправлять":["Nicht senden"],\
"Цепочка знакомств":["Kontaktkette"],\
"Параметры файла":["Dateioptionen"],\
"Скачать PDF или DOCX":["PDF oder DOCX herunterladen"],\
"Шаблон":["Vorlage"],\
"Шаблон резюме":["Lebenslaufvorlage"],\
"Шаблон: {name}":["Vorlage: ",["name"]],\
"Язык резюме":["Sprache des Lebenslaufs"],\
"Вернуть":["Wiederherstellen"],\
"Вернуть как было":["Alles zurücksetzen"],\
"Курсы":["Kurse"],\
"Навыки":["Fähigkeiten"],\
"Не вошло · {count}":["Nicht enthalten · ",["count"]],\
"Правка не сохранилась. Повторите.":["Die Änderung wurde nicht gespeichert. Versuchen Sie es erneut."],\
"Проекты":["Projekte"],\
"Сертификаты":["Zertifikate"],\
"Состав резюме":["Inhalt des Lebenslaufs"],\
"Убрано, чтобы хватило места":["Entfernt, um Platz zu schaffen"],\
"Даты в «{name}»":["Daten bei ",["name"]],\
"Уточнить даты":["Daten korrigieren"],\
"Правки под вакансию":["Änderungen für diese Stelle"],\
"Текст правки":["Text der Änderung"],\
"Что изменено · {count}":["Was geändert wurde · ",["count"]],\
"Страница резюме":["Seite des Lebenslaufs"],\
"В профиле нет мест работы.":["Ihr Profil enthält keine Berufserfahrung."],\
"Ваше общее резюме":["Ihr allgemeiner Lebenslauf"],\
"Не удалось сохранить. Повторите.":["Speichern nicht möglich. Versuchen Sie es erneut."],\
"Одобрить резюме":["Lebenslauf freigeben"],\
"Пояснение":["Details"],\
"Проверить факты":["Angaben prüfen"],\
"Резюме не из чего собрать":["Es gibt nichts, woraus sich ein Lebenslauf erstellen ließe"],\
"Резюме не одобрилось. Повторите.":["Der Lebenslauf konnte nicht freigegeben werden. Versuchen Sie es erneut."],\
"Резюме одобрено":["Lebenslauf freigegeben"],\
"Резюме переводится":["Lebenslauf wird übersetzt"],\
"Резюме собирается":["Lebenslauf wird erstellt"],\
"Файл резюме, который вы загрузили.":["Die Lebenslaufdatei, die Sie hochgeladen haben."],\
"К резюме":["Zum Lebenslauf"],\
"одобрено":["freigegeben"],\
"одобрено {day}":["freigegeben ",["day"]],\
"Ответы анкеты":["Formularantworten"],\
"Открыть вакансию на сайте":["Stelle auf der Website öffnen"],\
"Отправлен {via}":["Gesendet ",["via"]],\
"Отправлять из приложения":["Aus der App senden"],\
"Отправьте отклик":["Senden Sie Ihre Bewerbung"],\
"Отправьте отклик {from}":["Senden Sie Ihre Bewerbung ",["from"]],\
"Отправьте отклик на сайте":["Senden Sie Ihre Bewerbung auf der Website"],\
"Письмо для отклика":["Anschreiben zur Bewerbung"],\
"Письмо скопировано. {next} и отметьте здесь":["Anschreiben kopiert. ",["next"],", dann hier markieren"],\
"Сначала одобрите письмо":["Geben Sie zuerst das Anschreiben frei"],\
"Текст скопирован":["Text kopiert"],\
"Я откликнулся":["Ich habe mich beworben"],\
"Отправлено {date}, {time}":["Gesendet ",["date"],", ",["time"]],\
"Вакансия скрыта":["Stelle ausgeblendet"],\
"Не удалось вернуть вакансию":["Die Stelle konnte nicht wiederhergestellt werden"],\
"Не удалось скрыть вакансию":["Die Stelle konnte nicht ausgeblendet werden"],\
"Почему не подходит?":["Warum passt sie nicht?"],\
"Причина":["Grund"],\
"Загружаем текст вакансии…":["Stellenanzeige wird geladen…"],\
"Текст вакансии не загрузился":["Die Stellenanzeige wurde nicht geladen"],\
"{count} из {VARIANT_WISH_MAX_LENGTH}":[["count"]," von ",["VARIANT_WISH_MAX_LENGTH"]],\
"{done} из {total}":[["done"]," von ",["total"]],\
"Варианты письма":["Versionen des Anschreibens"],\
"Например, начать с результата":["Zum Beispiel: mit dem Ergebnis beginnen"],\
"Например, упомянуть 1С:ERP":["Zum Beispiel: SAP erwähnen"],\
"Переписать с ИИ":["Mit KI neu schreiben"],\
"Своё пожелание":["Eigener Wunsch"],\
"Сделать вариант":["Version erstellen"],\
"{host} не подтвердил отклик. Проверьте его на {host}.":[["host"]," hat Ihre Bewerbung nicht bestätigt. Prüfen Sie sie auf ",["host"],"."],\
"Не получилось. Повторите.":["Das hat nicht geklappt. Versuchen Sie es erneut."],\
"Не ушёл":["Nicht gesendet"],\
"Отклик точно не ушёл?":["Wurde die Bewerbung sicher nicht gesendet?"],\
"Отправить снова":["Erneut senden"],\
"Код":["Code"],\
"Код из письма на почте":["Code aus der E-Mail"],\
"Код не отправлен. Повторите.":["Der Code wurde nicht gesendet. Versuchen Sie es erneut."],\
"Неверный код":["Falscher Code"],\
"Подтвердить":["Bestätigen"],\
"{host} не принял отклик.":[["host"]," hat Ihre Bewerbung nicht akzeptiert."],\
"{host} не принял письмо. Повторите.":[["host"]," hat das Anschreiben nicht akzeptiert. Versuchen Sie es erneut."],\
"{host} не принял резюме. Повторите.":[["host"]," hat den Lebenslauf nicht akzeptiert. Versuchen Sie es erneut."],\
"Анкета не загрузилась":["Das Formular wurde nicht geladen"],\
"Вакансию сняли, отправлять некуда":["Die Stelle wurde entfernt, es gibt nichts zum Bewerben"],\
"Вакансия закрыта":["Diese Stelle ist geschlossen"],\
"Вакансия на сайте":["Stelle auf der Website"],\
"Всё одобрено — можно отправлять":["Alles freigegeben und bereit zum Senden"],\
"Ждём ответа {host}":["Warten auf ",["host"]],\
"Ждём ответа {host} · {time}":["Warten auf ",["host"]," · ",["time"]],\
"Загружаем анкету…":["Formular wird geladen…"],\
"На {host} нет поля для письма, отклик уйдёт без него":[["host"]," hat kein Feld für ein Anschreiben, Ihre Bewerbung geht ohne Anschreiben raus"],\
"На {host} нет поля для резюме, отклик уйдёт без него":[["host"]," hat kein Feld für den Lebenslauf, Ihre Bewerbung geht ohne Lebenslauf raus"],\
"На почту пришёл код":["Wir brauchen den Code aus Ihrer E-Mail"],\
"Ответы":["Antworten"],\
"Ответы · {count}":["Antworten · ",["count"]],\
"Отклик не отправлен: кнопка отправки на {host} не сработала. Повторите.":["Ihre Bewerbung wurde nicht gesendet: Die Senden-Schaltfläche auf ",["host"]," hat nicht funktioniert. Versuchen Sie es erneut."],\
"Отклик не отправлен. Повторите.":["Ihre Bewerbung wurde nicht gesendet. Versuchen Sie es erneut."],\
"Открыть форму":["Formular öffnen"],\
"Отправлено · {host}":["Gesendet · ",["host"]],\
"Отправлено {day}, {time} · {host}":["Gesendet ",["day"],", ",["time"]," · ",["host"]],\
"Письмо · {approvedLabel}":["Anschreiben · ",["approvedLabel"]],\
"Письмо не приложилось, отклик не отправлен. Повторите.":["Das Anschreiben wurde nicht angehängt, Ihre Bewerbung wurde nicht gesendet. Versuchen Sie es erneut."],\
"Попробовать снова":["Erneut versuchen"],\
"Проверка на {host}":["Prüfung auf ",["host"]],\
"Пройдите проверку":["Schließen Sie die Prüfung ab"],\
"Сайт работодателя не открылся из вашей сети. Отклик не отправлен.":["Die Website des Arbeitgebers ließ sich aus Ihrem Netzwerk nicht öffnen. Ihre Bewerbung wurde nicht gesendet."],\
"Форма заполнена. Откройте её, пройдите проверку и отправьте отклик.":["Das Formular ist ausgefüllt. Öffnen Sie es, schließen Sie die Prüfung ab und senden Sie Ihre Bewerbung."],\
"Что уйдёт в отклике":["Was gesendet wird"],\
"Я уже откликнулся":["Ich habe mich schon beworben"],\
"Да":["Ja"],\
"Нет":["Nein"],\
"Не удалось открыть ваше резюме на hh.ru":["Ihr Lebenslauf auf hh.ru konnte nicht geöffnet werden"],\
"Правки к резюме hh.ru готовит приложение OpenQareer":["Die OpenQareer-App erstellt die Änderungen für Ihren Lebenslauf auf hh.ru"],\
"Скачать приложение":["App herunterladen"],\
"Выбрано":["Ausgewählt"],\
"Выбрать":["Wählen"],\
"Оптимизировать":["Anpassen"],\
"Рекомендуем":["Empfohlen"],\
"Вакансия в другой стране. Всё равно откликнуться":["Die Stelle ist in einem anderen Land. Trotzdem bewerben"],\
"Вместе с откликом, {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":["Mit Ihrer Bewerbung: ",["answers","plural",{"one":["#"," Antwort"],"other":["#"," Antworten"]}]],\
"Второй отклик hh.ru не примет":["hh.ru nimmt keine zweite Bewerbung an"],\
"Вы уже откликнулись":["Sie haben sich bereits beworben"],\
"Вы уже откликнулись {date}":["Sie haben sich bereits am ",["date"]," beworben"],\
"Не отправлен: hh.ru спрашивает перед откликом":["Nicht gesendet: hh.ru hat zuerst eine Frage"],\
"Показать резюме работодателям из другой страны":["Meinen Lebenslauf Arbeitgebern in einem anderen Land zeigen"],\
"Согласен на обработку персональных данных работодателем":["Ich bin damit einverstanden, dass der Arbeitgeber meine personenbezogenen Daten verarbeitet"],\
"Чтобы отправить отклик, войдите в hh.ru в окне приложения":["Um Ihre Bewerbung zu senden, melden Sie sich bei hh.ru im App-Fenster an"],\
"О себе":["Über mich"],\
"Опыт по местам":["Berufserfahrung"],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}} под эту вакансию":[["count","plural",{"one":["#"," Änderung"],"other":["#"," Änderungen"]}]," für diese Stelle"],\
"Без правок":["Keine Änderungen"],\
"Изменено на hh.ru":["Auf hh.ru geändert"],\
"Предложение: ":["Vorschlag: "],\
"Применить":["Anwenden"],\
"Применить все на hh.ru":["Alle auf hh.ru anwenden"],\
"Применить все на hh.ru?":["Alle Änderungen auf hh.ru anwenden?"],\
"Резюме «{resumeTitle}»":["Lebenslauf „",["resumeTitle"],"“"],\
"Резюме «{resumeTitle}» · {edits}":["Lebenslauf „",["resumeTitle"],"“ · ",["edits"]],\
"Резюме «{resumeTitle}» изменится на hh.ru для всех работодателей.":["Der Lebenslauf „",["resumeTitle"],"“ ändert sich auf hh.ru für alle Arbeitgeber."],\
"Сейчас: ":["Jetzt: "],\
"Есть в резюме: {matched}.":["In Ihrem Lebenslauf: ",["matched"],"."],\
"Каким резюме откликаться":["Mit welchem Lebenslauf bewerben"],\
"не хватает: {missing}":["fehlt: ",["missing"]],\
"Нет в резюме: {missing}.":["Nicht in Ihrem Lebenslauf: ",["missing"],"."],\
"подходит":["passt gut"],\
"Продолжить":["Weiter"],\
"Прочитать снова":["Erneut lesen"],\
"Сверка с вакансией":["Abgleich mit der Stelle"],\
"Создать резюме под вакансию":["Lebenslauf für diese Stelle erstellen"],\
"Требований вакансии в резюме нет.":["Keine der Anforderungen der Stelle steht in diesem Lebenslauf."],\
"Вакансия закрыта на hh.ru":["Diese Stelle ist auf hh.ru geschlossen"],\
"Выбрать резюме hh.ru":["hh.ru-Lebenslauf wählen"],\
"Готовим правки":["Änderungen werden vorbereitet"],\
"Изменить основное резюме вместо нового":["Meinen Haupt-Lebenslauf bearbeiten statt einen neuen zu erstellen"],\
"К подборке":["Zurück zu den Treffern"],\
"Копия под вакансию":["Kopie für diese Stelle"],\
"Куда внести правки":["Wo Sie die Änderungen vornehmen"],\
"Не хватает: {missing}":["Fehlt: ",["missing"]],\
"Правки в текущее":["Aktuellen bearbeiten"],\
"Правки под вакансию не подготовились.":["Die Änderungen für diese Stelle konnten nicht vorbereitet werden."],\
"Продолжить создание":["Erstellung fortsetzen"],\
"Резюме hh.ru не загрузились.":["Ihre hh.ru-Lebensläufe wurden nicht geladen."],\
"Резюме hh.ru не прочиталось":["Der hh.ru-Lebenslauf konnte nicht gelesen werden"],\
"Создано под вакансию, на hh.ru не видно никому":["Für diese Stelle erstellt, auf hh.ru für niemanden sichtbar"],\
"Читаем резюме hh.ru":["Ihr hh.ru-Lebenslauf wird gelesen"],\
"Вакансия на hh.ru":["Stelle auf hh.ru"],\
"Вы уже откликнулись на hh.ru":["Sie haben sich bereits auf hh.ru beworben"],\
"Ждём ответа hh.ru · {seconds} с":["Warten auf hh.ru · ",["seconds"]," s"],\
"Не отправлен · {text}":["Nicht gesendet · ",["text"]],\
"Не отправлен · нужен вход в hh.ru":["Nicht gesendet · Anmeldung bei hh.ru nötig"],\
"Не отправлен · работодатель просит анкету":["Nicht gesendet · der Arbeitgeber hat Fragen"],\
"Отклик на «{title}» уйдёт от вашего имени из вашего входа в hh.ru.":["Ihre Bewerbung für „",["title"],"“ wird in Ihrem Namen aus Ihrem hh.ru-Konto gesendet."],\
"Отклик отправлен · работодатель просит заполнить анкету на hh.ru":["Bewerbung gesendet · der Arbeitgeber bittet Sie, auf hh.ru ein Formular auszufüllen"],\
"Отклик отправлен на hh.ru":["Bewerbung auf hh.ru gesendet"],\
"Отправить отклик на hh.ru?":["Bewerbung auf hh.ru senden?"],\
"Резюме hh.ru «{title}»":["hh.ru-Lebenslauf „",["title"],"“"],\
"hh.ru не загрузился, отклик не отправлен. Повторите.":["hh.ru wurde nicht geladen, daher wurde Ihre Bewerbung nicht gesendet. Versuchen Sie es erneut."],\
"hh.ru не открыл окно отклика. Повторите.":["hh.ru hat das Bewerbungsfenster nicht geöffnet. Versuchen Sie es erneut."],\
"hh.ru не принял отклик.":["hh.ru hat Ihre Bewerbung nicht akzeptiert."],\
"hh.ru не сохранил ответы анкеты, отклик не отправлен. Повторите.":["hh.ru hat Ihre Antworten nicht gespeichert, daher wurde Ihre Bewerbung nicht gesendet. Versuchen Sie es erneut."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить и откликнуться?":["hh.ru zeigt Ihren Lebenslauf Arbeitgebern in einem anderen Land. Erlauben und bewerben?"],\
"hh.ru просит пройти проверку. Пройдите её в окне hh.ru и отправьте снова.":["hh.ru verlangt eine Prüfung. Schließen Sie sie im hh.ru-Fenster ab und senden Sie erneut."],\
"Вакансия в другой стране или городе. Всё равно откликнуться?":["Diese Stelle ist in einem anderen Land oder einer anderen Stadt. Trotzdem bewerben?"],\
"Вакансия снята с hh.ru, отклик не отправлен.":["Die Stelle wurde von hh.ru entfernt, daher wurde Ihre Bewerbung nicht gesendet."],\
"Другой отклик через hh.ru ещё отправляется.":["Eine andere Bewerbung wird noch über hh.ru gesendet."],\
"Окно hh.ru закрылось, отклик не отправлен. Повторите.":["Das hh.ru-Fenster wurde geschlossen, daher wurde Ihre Bewerbung nicht gesendet. Versuchen Sie es erneut."],\
"Окно hh.ru не открылось, отклик не отправлен. Повторите.":["Das hh.ru-Fenster hat sich nicht geöffnet, daher wurde Ihre Bewerbung nicht gesendet. Versuchen Sie es erneut."],\
"Работодатель просит согласие на обработку персональных данных. Согласиться и откликнуться?":["Der Arbeitgeber bittet um Einwilligung zur Verarbeitung Ihrer personenbezogenen Daten. Zustimmen und bewerben?"],\
"Разрешить":["Erlauben"],\
"Согласиться":["Zustimmen"],\
"Страница вакансии на hh.ru не догрузилась, отклик не отправлен. Повторите.":["Die Stellenseite auf hh.ru wurde nicht fertig geladen, daher wurde Ihre Bewerbung nicht gesendet. Versuchen Sie es erneut."],\
"Этого резюме нет в отклике на hh.ru. Выберите другое.":["hh.ru bietet diesen Lebenslauf für die Bewerbung nicht an. Wählen Sie einen anderen."],\
"Анкета не загрузилась.":["Das Formular wurde nicht geladen."],\
"Ответ не отправлен. Текст сохранён.":["Ihre Antwort wurde nicht gesendet. Der Text ist gespeichert."],\
"Ответы не отправились. Повторите.":["Ihre Antworten wurden nicht gesendet. Versuchen Sie es erneut."],\
"hh.ru не даёт менять резюме под вакансию.":["hh.ru erlaubt nicht, den Lebenslauf für diese Stelle zu bearbeiten."],\
"hh.ru не ответил, создано ли резюме.":["hh.ru hat nicht bestätigt, ob der Lebenslauf erstellt wurde."],\
"hh.ru не открыл меню резюме. Нажмите «Повторить».":["hh.ru hat das Lebenslaufmenü nicht geöffnet. Wählen Sie „Erneut versuchen“."],\
"hh.ru не принял текст правки.":["hh.ru hat den geänderten Text nicht akzeptiert."],\
"hh.ru просит подтвердить, что вы не робот. Копия может быть видна работодателям.":["hh.ru will, dass Sie bestätigen, kein Roboter zu sein. Arbeitgeber können die Kopie womöglich sehen."],\
"Заполняем резюме: {done} из {total}":["Lebenslauf wird ausgefüllt: ",["done"]," von ",["total"]],\
"Копию не удалось скрыть, она удалена с hh.ru.":["Die Kopie ließ sich nicht ausblenden, daher wurde sie von hh.ru gelöscht."],\
"Копия на hh.ru может быть видна работодателям. Скройте или удалите её на hh.ru.":["Arbeitgeber können die Kopie auf hh.ru womöglich sehen. Blenden Sie sie auf hh.ru aus oder löschen Sie sie."],\
"На hh.ru появились новые резюме, копия среди них не определилась. Удалите лишнее на hh.ru и повторите.":["Auf hh.ru sind neue Lebensläufe aufgetaucht, und wir konnten nicht erkennen, welcher die Kopie ist. Löschen Sie die überzähligen auf hh.ru und versuchen Sie es erneut."],\
"На hh.ru уже 20 резюме. Удалите ненужное на hh.ru и повторите.":["Sie haben bereits 20 Lebensläufe auf hh.ru. Löschen Sie dort einen und versuchen Sie es erneut."],\
"Резюме под вакансию на hh.ru — неопубликованный черновик без должности.":["Der Lebenslauf für diese Stelle auf hh.ru ist ein unveröffentlichter Entwurf ohne Berufsbezeichnung."],\
"Резюме под вакансию на hh.ru не опубликовано. Нужна публикация скрытого резюме.":["Der Lebenslauf für diese Stelle ist auf hh.ru nicht veröffentlicht. Veröffentlichen Sie ihn dort als versteckten Lebenslauf."],\
"Резюме под вакансию не готово: hh.ru не принял изменения.":["Der Lebenslauf für diese Stelle ist nicht fertig: hh.ru hat die Änderungen nicht akzeptiert."],\
"Резюме под вакансию не нашлось в списке hh.ru.":["Wir haben den Lebenslauf für diese Stelle nicht in Ihrer hh.ru-Liste gefunden."],\
"Резюме под вакансию не прочиталось на hh.ru.":["Wir konnten den Lebenslauf für diese Stelle auf hh.ru nicht lesen."],\
"Резюме под вакансию не создано: выбранное резюме — исходное, его не правим.":["Der Lebenslauf für diese Stelle wurde nicht erstellt. Sie haben das Original gewählt, und das bearbeiten wir nicht."],\
"Скрываем резюме на hh.ru":["Lebenslauf wird auf hh.ru ausgeblendet"],\
"Создаём резюме на hh.ru":["Lebenslauf wird auf hh.ru erstellt"],\
"Этого резюме нет на hh.ru. Выберите другое.":["Dieser Lebenslauf ist nicht auf hh.ru. Wählen Sie einen anderen."],\
"hh.ru не даёт менять этот раздел сейчас. Скопируйте текст и вставьте на hh.ru.":["hh.ru erlaubt gerade nicht, diesen Abschnitt zu bearbeiten. Kopieren Sie den Text und fügen Sie ihn auf hh.ru ein."],\
"hh.ru не даёт убрать прежнее место из этого резюме. Скопируйте текст и вставьте на hh.ru.":["hh.ru erlaubt nicht, die alte Position aus diesem Lebenslauf zu entfernen. Kopieren Sie den Text und fügen Sie ihn auf hh.ru ein."],\
"hh.ru не загрузился. Нажмите ещё раз.":["hh.ru wurde nicht geladen. Versuchen Sie es erneut."],\
"hh.ru не принял текст. Скопируйте его и поправьте на hh.ru.":["hh.ru hat den Text nicht akzeptiert. Kopieren Sie ihn und bearbeiten Sie ihn auf hh.ru."],\
"hh.ru просит подтвердить, что вы не робот: откройте окно hh.ru, подтвердите и нажмите ещё раз.":["hh.ru will, dass Sie bestätigen, kein Roboter zu sein. Öffnen Sie das hh.ru-Fenster, bestätigen Sie und versuchen Sie es erneut."],\
"hh.ru сохранил правку, но проверить её не получилось. Откройте резюме на hh.ru и посмотрите раздел.":["hh.ru hat die Änderung gespeichert, wir konnten sie aber nicht prüfen. Öffnen Sie den Lebenslauf auf hh.ru und sehen Sie sich den Abschnitt an."],\
"В этом резюме на hh.ru уже две версии этого места. Оставьте отмеченной одну и нажмите ещё раз.":["Dieser hh.ru-Lebenslauf enthält bereits zwei Versionen dieser Station. Lassen Sie nur eine angehakt und drücken Sie erneut."],\
"Войдите в hh.ru в окне приложения и нажмите ещё раз.":["Melden Sie sich bei hh.ru im App-Fenster an und versuchen Sie es erneut."],\
"На hh.ru это место работы отмечено и другими резюме: изменение задело бы их. Скопируйте текст и вставьте на hh.ru.":["Auch andere Lebensläufe auf hh.ru verwenden diese Position, die Änderung würde sie daher ebenfalls ändern. Kopieren Sie den Text und fügen Sie ihn auf hh.ru ein."],\
"Не получилось изменить резюме на hh.ru. Скопируйте текст и вставьте на hh.ru.":["Der Lebenslauf konnte auf hh.ru nicht geändert werden. Kopieren Sie den Text und fügen Sie ihn dort ein."],\
"Новое место добавилось в резюме, а прежнее место осталось. Откройте резюме на hh.ru и снимите у прежнего места галочку этого резюме.":["Die neue Position wurde hinzugefügt, die alte ist aber noch da. Öffnen Sie den Lebenslauf auf hh.ru und entfernen Sie bei der alten Position das Häkchen für diesen Lebenslauf."],\
"Окно hh.ru закрылось. Нажмите ещё раз.":["Das hh.ru-Fenster wurde geschlossen. Versuchen Sie es erneut."],\
"Окно hh.ru занято другим действием. Нажмите ещё раз через минуту.":["Das hh.ru-Fenster ist beschäftigt. Versuchen Sie es in einer Minute erneut."],\
"Окно hh.ru не открылось. Нажмите ещё раз.":["Das hh.ru-Fenster hat sich nicht geöffnet. Versuchen Sie es erneut."],\
"У этого места на hh.ru свой текст, приложение его не заменяет. Скопируйте новый текст и вставьте на hh.ru.":["Diese Station hat auf hh.ru Ihren eigenen Text, die App ersetzt ihn nicht. Kopieren Sie den neuen Text und fügen Sie ihn auf hh.ru ein."],\
"Резюме не прочиталось. Выберите его ещё раз.":["Der Lebenslauf konnte nicht gelesen werden. Wählen Sie ihn erneut."],\
"Список резюме hh.ru не прочитался. Повторите.":["Ihre hh.ru-Lebensläufe konnten nicht gelesen werden. Versuchen Sie es erneut."],\
"LinkedIn приложит «{file}», а не одобренное вами резюме":["LinkedIn hängt „",["file"],"“ an, nicht den Lebenslauf, den Sie freigegeben haben"],\
"Какой файл резюме уйдёт, проверьте в окне LinkedIn":["Prüfen Sie im LinkedIn-Fenster, welche Lebenslaufdatei gesendet wird"],\
"Ответить в LinkedIn":["Auf LinkedIn antworten"],\
"Ответы в форме LinkedIn. {resume}. Проверьте всё в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Ihre Antworten stehen im LinkedIn-Formular. ",["resume"],". Prüfen Sie alles im LinkedIn-Fenster und wählen Sie „Über LinkedIn senden“"],\
"Ответы в форме LinkedIn. Осталось {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} — ответьте в окне LinkedIn и отправьте":["Ihre Antworten stehen im LinkedIn-Formular. Offen ",["missing","plural",{"one":["ist ","#"," Frage"],"other":["sind ","#"," Fragen"]}],": Beantworten Sie sie im LinkedIn-Fenster und senden Sie ab"],\
"Ответы в форме LinkedIn. Проверьте их в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Ihre Antworten stehen im LinkedIn-Formular. Prüfen Sie sie im LinkedIn-Fenster und wählen Sie „Über LinkedIn senden“"],\
"Отклик отправлен в LinkedIn":["Bewerbung auf LinkedIn gesendet"],\
"Открыть LinkedIn":["LinkedIn öffnen"],\
"Резюме в форме — «{file}», одобренное вами":["Im Formular steht „",["file"],"“, der Lebenslauf, den Sie freigegeben haben"],\
"Резюме под вакансию не одобрено: LinkedIn приложит «{file}»":["Sie haben keinen Lebenslauf für diese Stelle freigegeben, daher hängt LinkedIn „",["file"],"“ an"],\
"LinkedIn не открылся. Проверьте интернет и нажмите «Ответить в LinkedIn» ещё раз":["LinkedIn wurde nicht geöffnet. Prüfen Sie Ihre Internetverbindung und klicken Sie erneut auf „Auf LinkedIn antworten“"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Ответить в LinkedIn» ещё раз":["LinkedIn verlangt eine Sicherheitsprüfung. Schließen Sie sie ab und klicken Sie erneut auf „Auf LinkedIn antworten“"],\
"Вакансия в LinkedIn закрыта и больше не принимает отклики":["Diese Stelle auf LinkedIn ist geschlossen und nimmt keine Bewerbungen mehr an"],\
"Войдите в LinkedIn и нажмите «Ответить в LinkedIn» ещё раз":["Melden Sie sich bei LinkedIn an und klicken Sie erneut auf „Auf LinkedIn antworten“"],\
"Войдите в OpenQareer заново и повторите":["Melden Sie sich erneut bei OpenQareer an und versuchen Sie es noch einmal"],\
"Выберите в LinkedIn английский язык и нажмите «Ответить в LinkedIn» ещё раз":["Stellen Sie LinkedIn auf Englisch um und klicken Sie erneut auf „Auf LinkedIn antworten“"],\
"На эту вакансию откликаются на сайте компании. Откройте вакансию и отправьте отклик там":["Für diese Stelle bewirbt man sich auf der Website des Unternehmens. Öffnen Sie die Stelle und bewerben Sie sich dort"],\
"Не удалось собрать резюме. Попробуйте ещё раз.":["Der Lebenslauf konnte nicht erstellt werden. Versuchen Sie es erneut."],\
"Не удалось убедиться, что отклик отправлен. Проверьте в окне LinkedIn":["Wir konnten nicht bestätigen, dass die Bewerbung gesendet wurde. Prüfen Sie das LinkedIn-Fenster"],\
"Отклик не отправился. Откройте вакансию и отправьте в ней":["Ihre Bewerbung wurde nicht gesendet. Öffnen Sie die Stelle und bewerben Sie sich dort"],\
"Отклик не отправлен: в форме другое резюме. Выберите своё и отправьте в окне LinkedIn":["Nicht gesendet: Im Formular steht ein anderer Lebenslauf. Wählen Sie Ihren aus und senden Sie im LinkedIn-Fenster"],\
"Предыдущий отклик в LinkedIn ещё заполняется. Подождите минуту":["Ihre vorherige LinkedIn-Bewerbung wird noch ausgefüllt. Warten Sie eine Minute"],\
"Сегодня уже открыто много страниц LinkedIn. Откройте вакансию и отправьте отклик в ней":["Heute wurden schon viele LinkedIn-Seiten geöffnet. Öffnen Sie die Stelle und bewerben Sie sich dort"],\
"Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней":["Das LinkedIn-Formular konnte nicht ausgefüllt werden. Öffnen Sie die Stelle und antworten Sie dort"],\
"Форма заполнена не до конца. Проверьте ответы в окне LinkedIn и отправьте там":["Das Formular ist nicht vollständig. Prüfen Sie Ihre Antworten im LinkedIn-Fenster und senden Sie dort"],\
"Контакт в Telegram":["Telegram-Kontakt"],\
"Почта для отклика":["E-Mail für die Bewerbung"],\
"{name} · знакомый":[["name"]," · Kontakt"],\
"{whom} — попросить познакомить: {target}":[["whom"],": um Vorstellung bei ",["target"]," bitten"],\
"Работодателю":["Arbeitgeber"],\
"Работодателю · через {source}":["Arbeitgeber · über ",["source"]],\
"анкета в чате hh.ru {received}":["Fragen im hh.ru-Chat ",["received"]],\
"Ответьте на {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Beantworten Sie ",["missing","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}]],\
"отклик {applied}":["beworben ",["applied"]],\
"отклик {applied}, {where}":["beworben ",["applied"],", ",["where"]],\
"{answered, plural, one {# ответ из {total} готов} few {# ответа из {total} готовы} many {# ответов из {total} готовы} other {# ответа из {total} готовы}}":[["answered","plural",{"one":["#"," von ",["total"]," Antworten bereit"],"other":["#"," von ",["total"]," Antworten bereit"]}]],\
"{answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":[["answers","plural",{"one":["#"," Formularantwort"],"other":["#"," Formularantworten"]}]],\
"{edits, plural, one {# правка готова} few {# правки готовы} many {# правок готово} other {# правки готовы}} для hh.ru":[["edits","plural",{"one":["#"," Änderung"],"other":["#"," Änderungen"]}]," bereit für hh.ru"],\
"{questions, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}, ответы готовы":[["questions","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}],", Antworten bereit"],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":[["sent","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}],", ",["invited","plural",{"one":["#"," Einladung"],"other":["#"," Einladungen"]}],"."],\
"Есть пропуски: нет {missing}":["Fehlt: ",["missing"]],\
"Ответить · {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Antworten · ",["missing","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}]],\
"Ответьте на обязательные: {questions}":["Beantworten Sie die Pflichtfragen: ",["questions"]],\
"Письмо и резюме «{resumeTitle}»":["Anschreiben und Lebenslauf „",["resumeTitle"],"“"],\
"Письмо, резюме «{resumeTitle}» и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Anschreiben, Lebenslauf „",["resumeTitle"],"“ und ",["answers","plural",{"one":["#"," Formularantwort"],"other":["#"," Formularantworten"]}]],\
"Письмо, резюме и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Anschreiben, Lebenslauf und ",["answers","plural",{"one":["#"," Formularantwort"],"other":["#"," Formularantworten"]}]],\
"Подходит: {matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требования}}":["Erfüllt ",["matched"]," von ",["total","plural",{"one":["#"," Anforderung"],"other":["#"," Anforderungen"]}]],\
"За месяц: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["In diesem Monat: ",["sent","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}],", ",["invited","plural",{"one":["#"," Einladung"],"other":["#"," Einladungen"]}],"."],\
"За период: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["In diesem Zeitraum: ",["sent","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}],", ",["invited","plural",{"one":["#"," Einladung"],"other":["#"," Einladungen"]}],"."],\
"Отклики на {month} закончились":["Keine Bewerbungen mehr für ",["month"]],\
"Отклики на этот период закончились":["Keine Bewerbungen mehr für diesen Zeitraum"],\
"{whom} — попросить познакомить с {target}":[["whom"],": um Vorstellung bei ",["target"]," bitten"],\
"{whom} — рекомендовать вас":[["whom"],": um Empfehlung bitten"],\
"{whom} — рекомендовать вас {target}":[["whom"],": bitten, Sie ",["target"]," zu empfehlen"],\
"Вы":["Sie"],\
"Есть право на работу в стране вакансии?":["Arbeitserlaubnis für das Land der Stelle?"],\
"Есть право на работу: {country}?":["Arbeitserlaubnis für ",["country"],"?"],\
"Когда можете выйти на работу?":["Ab wann können Sie anfangen?"],\
"Нужна рабочая виза в стране вакансии?":["Benötigen Sie ein Arbeitsvisum für das Land der Stelle?"],\
"Нужна рабочая виза: {country}?":["Benötigen Sie ein Arbeitsvisum für ",["country"],"?"],\
"Ожидаемая зарплата":["Gehaltsvorstellung"],\
"Полное имя":["Vollständiger Name"],\
"Сколько лет опыта: {skill}?":["Wie viele Jahre Erfahrung haben Sie mit ",["skill"],"?"],\
"Через hh.ru":["Über hh.ru"],\
"Другой вариант не собрался. Повторите.":["Eine weitere Version konnte nicht erstellt werden. Versuchen Sie es erneut."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить?":["hh.ru zeigt Ihren Lebenslauf Arbeitgebern in einem anderen Land. Erlauben?"],\
"Отметить отправленным":["Als gesendet markieren"],\
"Где ваша роль нужна и как переехать":["Wo Ihre Rolle gebraucht wird und wie Sie dorthin ziehen"],\
"Другой город или страна":["Andere Stadt oder anderes Land"],\
"Загружаем условия":["Suchkriterien werden geladen"],\
"Изменить условия":["Suchkriterien bearbeiten"],\
"по желанию":["optional"],\
"Подтверждённые навыки работодатель увидит в вашем резюме.":["Geprüfte Fähigkeiten sehen Arbeitgeber in Ihrem Lebenslauf."],\
"Проверить навыки":["Fähigkeiten prüfen"],\
"Проверку навыков больше не предлагаем":["Die Prüfung der Fähigkeiten schlagen wir nicht mehr vor"],\
"Релокация":["Umzug"],\
"Скрыть предложение":["Vorschlag ausblenden"],\
"Условия поиска":["Suchkriterien"],\
"Искать":["Suchen"],\
"Искать в роли «{label}»":["Nach ",["label"]," suchen"],\
"Назвать свою":["Eigene nennen"],\
"Назовите её, посчитаем так же":["Nennen Sie sie, wir rechnen genauso"],\
"Не можете выбрать?":["Sie können sich nicht entscheiden?"],\
"Нет вашей роли?":["Ihre Rolle fehlt?"],\
"Поможет выбрать роль за пару вопросов":["Ein paar Fragen helfen bei der Wahl einer Rolle"],\
"Спросить":["Fragen"],\
"Искать в этой роли: {label}":["Nach dieser Rolle suchen: ",["label"]],\
"Кем вы можете работать":["Als was Sie arbeiten könnten"],\
"нет данных о зарплатах":["keine Gehaltsdaten"],\
"Ничего важного":["Nichts Wichtiges"],\
"Почему подходит":["Warum es passt"],\
"Проверить вторую роль":["Zweite Rolle prüfen"],\
"Раскрыть: {label}":["Aufklappen: ",["label"]],\
"Роли":["Zielrollen"],\
"Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.":["Diese Rollen passen am besten zu Ihrer Erfahrung. Wählen Sie die aus, die Ihnen gefallen, und sehen Sie sich Stellen dafür an."],\
"Чего может не хватать":["Was fehlen könnte"],\
"Ближе всего к вашему опыту":["Am nächsten an Ihrer Erfahrung"],\
"Вилка и число вакансий — по открытым вакансиям; вилка — по вакансиям с указанной зарплатой.":["Spanne und Zahl der Stellen beziehen sich auf offene Stellen. Die Spanne nutzt Stellen mit angegebenem Gehalt."],\
"Искать в этой роли":["Nach dieser Rolle suchen"],\
"Как посчитано":["So wird gerechnet"],\
"Роль по опыту":["Rolle aus Ihrer Erfahrung"],\
"В офисе":["Vor Ort"],\
"Деньги от, {currency} в месяц на руки":["Mindestgehalt, ",["currency"]," pro Monat netto"],\
"Карьера":["Karriere"],\
"Не сохранилось.":["Speichern nicht möglich."],\
"Не указано":["Nicht angegeben"],\
"Показывать вакансии без зарплаты":["Stellen ohne Gehalt anzeigen"],\
"Сохранить условия":["Suchkriterien speichern"],\
"Увидите только вакансии, которые подходят вам по деньгам, городу и формату.":["Sie sehen nur Stellen, die zu Gehalt, Stadt und Arbeitsformat passen."],\
"Не удалось загрузить условия поиска.":["Ihre Suchkriterien konnten nicht geladen werden."],\
"Вернуть прежнее":["Rückgängig"],\
"Загружаем условия поиска":["Suchkriterien werden geladen"],\
"Сохранено. Подборка обновится":["Gespeichert. Ihre Treffer werden aktualisiert"],\
"Компании":["Unternehmen"],\
"Например, Ладога Банк":["Zum Beispiel: Acme Bank"],\
"Стоп-лист":["Gesperrte Unternehmen"],\
"В России":["In Russland"],\
"Где работать":["Wo arbeiten"],\
"За рубежом":["Im Ausland"],\
"Из любой страны":["Aus jedem Land"],\
"Из России":["Aus Russland"],\
"Найденные места":["Gefundene Orte"],\
"Найти: {what}":[["what"]," suchen"],\
"Список городов и стран не загрузился.":["Die Liste der Städte und Länder konnte nicht geladen werden."],\
"Страна":["Land"],\
"Страны":["Länder"],\
"Только где помогают с переездом":["Nur mit Umzugshilfe"],\
"Удалённо, откуда работаете":["Remote: von wo Sie arbeiten"],\
"Не сохранилось. Значение осталось в поле — попробуйте ещё раз.":["Speichern nicht möglich. Ihr Wert steht noch im Feld. Versuchen Sie es erneut."],\
"Редактирование: {label}":["Bearbeiten: ",["label"]],\
"География":["Standort"],\
"Город, страна или удалённо":["Stadt, Land oder remote"],\
"Например, Казань":["Zum Beispiel: Berlin"],\
"Справочник мест не загрузился. Обновите страницу.":["Die Liste der Orte konnte nicht geladen werden. Laden Sie die Seite neu."],\
"Цель на следующий шаг":["Ziel für den nächsten Schritt"],\
"Цель не сохранилась. Попробуйте ещё раз.":["Das Ziel konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"{count, plural, one {# запись о результатах из итогов недели.} few {# записи о результатах из итогов недели.} many {# записей о результатах из итогов недели.} other {# записи о результатах из итогов недели.}} Из них соберём аргументы, когда выберете цель.":[["count","plural",{"one":["#"," Eintrag zu Ergebnissen aus Ihren Wochenrückblicken."],"other":["#"," Einträge zu Ergebnissen aus Ihren Wochenrückblicken."]}]," Daraus stellen wir Argumente zusammen, sobald Sie ein Ziel wählen."],\
"{role} в «{company}»":[["role"]," bei ",["company"]],\
"В дневнике пока нет записанных результатов.":["Im Tagebuch gibt es noch keine Ergebnisse."],\
"Ваши результаты за год":["Ihre Ergebnisse in diesem Jahr"],\
"Где вы работаете сейчас?":["Wo arbeiten Sie jetzt?"],\
"Дневник за год":["Ihr Jahr im Tagebuch"],\
"Другая роль":["Andere Rolle"],\
"Изменить роль":["Rolle ändern"],\
"Кем хотите стать":["Welche Rolle möchten Sie?"],\
"Мало данных, вакансий с зарплатой <b>{count}</b>":["Zu wenig Daten. Stellen mit Gehalt: <b>",["count"],"</b>"],\
"Назвать роль":["Rolle nennen"],\
"Например, Операционный директор":["Zum Beispiel: Chief Operating Officer"],\
"Не удалось загрузить цель роста.":["Ihr Wachstumsziel konnte nicht geladen werden."],\
"Остаюсь":["Ich bleibe"],\
"Открыть дневник":["Tagebuch öffnen"],\
"Открыть запись":["Eintrag öffnen"],\
"Открыть план":["Plan öffnen"],\
"Повышение":["Beförderung"],\
"Прибавка":["Gehaltserhöhung"],\
"Проверить навык":["Fähigkeit prüfen"],\
"Роль не сохранилась. Попробуйте ещё раз.":["Die Rolle konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Сейчас {amount}":["Aktuell ",["amount"]],\
"Собираем шаги к цели":["Schritte zu Ihrem Ziel werden gesammelt"],\
"Цель":["Ziel"],\
"цель выбрана {day}":["Ziel gesetzt am ",["day"]],\
"Цель роста ставится для нынешнего места работы из дневника.":["Ein Wachstumsziel gilt für Ihre aktuelle Stelle im Tagebuch."],\
"Чего хотите через год":["Was möchten Sie in einem Jahr?"],\
"Что для вас дальше в компании «{company}»?":["Was kommt für Sie bei ",["company"]," als Nächstes?"],\
"Шаги к цели":["Schritte zu Ihrem Ziel"],\
"Шагов к цели нет. Они берутся из плана на 90 дней и целей дневника.":["Noch keine Schritte. Sie stammen aus Ihrem 90-Tage-Plan und den Zielen im Tagebuch."],\
"Добавить роль":["Rolle hinzufügen"],\
"Добавление роли":["Rolle wird hinzugefügt"],\
"Назвать свою роль":["Eigene Rolle nennen"],\
"Например, руководитель проектного офиса":["Zum Beispiel: Leiter PMO"],\
"Роль «{title}» добавлена в поиск":[["title"]," zu Ihrer Suche hinzugefügt"],\
"Роль не добавилась. Название осталось в поле.":["Die Rolle konnte nicht hinzugefügt werden. Der Name steht noch im Feld."],\
"Роль не убралась из поиска. Попробуйте ещё раз.":["Die Rolle konnte nicht aus Ihrer Suche entfernt werden. Versuchen Sie es erneut."],\
"Своя роль":["Rolle hinzufügen"],\
"{count, plural, one {# вакансия профессии за 30 дней} few {# вакансии профессии за 30 дней} many {# вакансий профессии за 30 дней} other {# вакансии профессии за 30 дней}}":[["count","plural",{"one":["#"," Stelle in diesem Bereich in den letzten 30 Tagen"],"other":["#"," Stellen in diesem Bereich in den letzten 30 Tagen"]}]],\
"{owned} из {total} требований уже есть в вашем опыте.":["Ihre Erfahrung deckt bereits ",["owned"]," von ",["total"]," Anforderungen ab."],\
"Вакансии промежуточной роли":["Stellen für die Zwischenrolle"],\
"Все {count}":["Alle ",["count"]],\
"Есть в {count} из {total} вакансий":["In ",["count"]," von ",["total"]," Stellen"],\
"Новая роль":["Neue Rolle"],\
"Одна история для письма и интервью":["Eine Geschichte für Anschreiben und Interview"],\
"Пример из вашего опыта":["Ein Beispiel aus Ihrer Erfahrung"],\
"Рассказать":["Erzählen"],\
"Сменить роль":["Rolle wechseln"],\
"Сначала: {role}":["Erster Schritt: ",["role"]],\
"Чего не хватает":["Was fehlt"],\
"Готовы на время перехода к доходу на {range} % ниже?":["Würden Sie während des Wechsels ",["range"]," % weniger Gehalt akzeptieren?"],\
"Доход при переходе":["Gehalt während des Wechsels"],\
"Мало данных: вакансий с зарплатой {count}":["Zu wenig Daten. Stellen mit Gehalt: ",["count"]],\
"Промежуточная роль":["Zwischenrolle"],\
"Сейчас":["Jetzt"],\
"{count, plural, one {# вакансия за месяц} few {# вакансии за месяц} many {# вакансий за месяц} other {# вакансии за месяц}}":[["count","plural",{"one":["#"," Stelle in diesem Monat"],"other":["#"," Stellen in diesem Monat"]}]],\
"{owned} из {total} требований уже есть.":["Sie erfüllen bereits ",["owned"]," von ",["total"]," Anforderungen."],\
"{total, plural, one {Есть в {count} из # вакансии{whose}} other {Есть в {count} из # вакансий{whose}}}":[["total","plural",{"one":["In ",["count"]," von ","#"," Stelle",["whose"]],"other":["In ",["count"]," von ","#"," Stellen",["whose"]]}]],\
"Проверить навык: {name}":["Fähigkeit prüfen: ",["name"]],\
"Зависит":["Kommt darauf an"],\
"Ответ":["Antwort"],\
"Ответ не сохранился. Попробуйте ещё раз.":["Ihre Antwort konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Отклики в новой роли":["Bewerbungen für die neue Rolle"],\
"Открыть отклики":["Bewerbungen öffnen"],\
"Отправлено <b>{sent}</b>, приглашений <b>{invited}</b>":["<b>",["sent"],"</b> gesendet, <b>",["invited"],"</b> zum Interview eingeladen"],\
"Отправлено <b>{sent}</b>, приглашений пока нет":["<b>",["sent"],"</b> gesendet, noch keine Einladungen zum Interview"],\
"Вакансии профессии не прочитались.":["Stellen in diesem Bereich konnten nicht geladen werden."],\
"Выбрать похожую роль":["Ähnliche Rolle wählen"],\
"Выбрать профессию":["Bereich wählen"],\
"Какую профессию вы осваиваете?":["In welchen Bereich wechseln Sie?"],\
"Мало вакансий для разбора":["Zu wenige Stellen zur Analyse"],\
"Мало вакансий, чтобы назвать требования. Посмотрите похожую роль.":["Es gibt zu wenige Stellen, um die Anforderungen aufzulisten. Probieren Sie eine ähnliche Rolle."],\
"Назовите роль иначе, например «продакт-менеджер», а не «продакт».":["Nennen Sie die Rolle anders, zum Beispiel „Product Manager“ statt „Product“."],\
"Не удалось загрузить путь в профессию.":["Ihr Weg in den neuen Bereich konnte nicht geladen werden."],\
"По этой роли мало данных":["Zu dieser Rolle gibt es zu wenig Daten"],\
"Сменить профессию":["Bereich wechseln"],\
"Собираем путь в профессию":["Ihr Weg in den neuen Bereich wird erstellt"],\
"{label}, {currency} в месяц":[["label"],", ",["currency"]," pro Monat"],\
"{label}, {currency} разово":[["label"],", ",["currency"]," einmalig"],\
"Не про меня":["Trifft nicht zu"],\
"Раздел":["Kategorie"],\
"Сумма не сохранилась. Попробуйте ещё раз.":["Der Betrag wurde nicht gespeichert. Versuchen Sie es noch einmal."],\
"{amount} в месяц":[["amount"]," pro Monat"],\
"Добавить расходы · <n>{missing}</n>":["Ausgaben hinzufügen · <n>",["missing"],"</n>"],\
"Итог трат":["Ausgaben gesamt"],\
"Кто едет: {who}":["Wer mitkommt: ",["who"]],\
"Нужно на старте":["Nötig zum Start"],\
"Остаётся на жизнь":["Bleibt zum Leben"],\
"Расходы":["Ausgaben"],\
"Траты: {countryName}":["Ausgaben: ",["countryName"]],\
"Города России":["Städte in Russland"],\
"Другие страны":["Andere Länder"],\
"Куда смотреть":["Wohin schauen"],\
"Места не сохранились. Попробуйте ещё раз.":["Die Orte wurden nicht gespeichert. Versuchen Sie es noch einmal."],\
"Доход до налогов — середина вилок {sampleSize} вакансий города.{rate}":["Einkommen vor Steuern ist die Mitte der Gehaltsspannen aus ",["sampleSize"]," Stellen in der Stadt.",["rate"]],\
"Доход до налогов — середина вилок {sampleSize} вакансий страны.{rate}":["Einkommen vor Steuern ist die Mitte der Gehaltsspannen aus ",["sampleSize"]," Stellen im Land.",["rate"]],\
"Зарплаты не прочитались":["Gehälter konnten nicht geladen werden"],\
"Зарплаты: мало данных":["Gehälter: zu wenig Daten"],\
"Курс ЦБ на {date}.":["Wechselkurs vom ",["date"],"."],\
"На руки":["Netto"],\
"на руки {net}":["netto ",["net"]],\
"Налоги и взносы":["Steuern und Abgaben"],\
"Расчёт: {name}":["Berechnung: ",["name"]],\
"В другие страны":["In andere Länder"],\
"Внутри страны":["Innerhalb des Landes"],\
"Доход до налогов — середина вилок вакансий страны или города, число вакансий — у строки «Доход до налогов». Налог и взносы — по шкалам страны на текущий год. Траты по разделам вводите вы; раздел «Не про меня» в остаток не входит. Это не юридическая консультация.":["Das Einkommen vor Steuern ist die Mitte der Gehaltsspannen der Stellen im Land oder in der Stadt; die Zahl der Stellen steht in der Zeile „Einkommen vor Steuern“. Steuern und Abgaben folgen den Tarifen des Landes für das laufende Jahr. Die Ausgaben je Kategorie geben Sie selbst ein; eine Kategorie mit „Trifft nicht zu“ fließt nicht in den Restbetrag ein. Das ist keine Rechtsberatung."],\
"Загрузка":["Laden"],\
"Изменить места":["Orte ändern"],\
"Компании, которые оплачивают релокацию":["Firmen, die den Umzug bezahlen"],\
"Не удалось посчитать страны.":["Die Länder konnten nicht berechnet werden."],\
"Смотреть компании · <n>{count}</n>":["Firmen ansehen · <n>",["count"],"</n>"],\
"Считаем страну…":["Land wird berechnet …"],\
"Уточнить: кто едет и бюджет":["Anpassen: Wer mitkommt und Budget"],\
"Даю согласие на обработку данных о мобильности для раздела «Релокация»: видите только вы, отзыв согласия удаляет данные.":["Ich willige in die Verarbeitung meiner Mobilitätsdaten für den Bereich „Umzug“ ein: Nur Sie sehen sie, und der Widerruf löscht die Daten."],\
"Детей":["Kinder"],\
"Кто едет":["Wer mitkommt"],\
"Не сохранилось. Попробуйте ещё раз.":["Das wurde nicht gespeichert. Versuchen Sie es erneut."],\
"Только я":["Nur ich"],\
"Я и партнёр":["Ich und Partner/in"],\
"вакансий":["Stellen"],\
"Не удалось загрузить роли.":["Die Rollen konnten nicht geladen werden."],\
"Отметьте роли":["Rollen auswählen"],\
"Подбираем роли":["Rollen werden gesucht"],\
"Роли поиска":["Zielrollen"],\
"Сравнить роли":["Rollen vergleichen"],\
"Заменить роль":["Rolle ersetzen"],\
"Вакансии по роли «{label}»":["Stellen für ",["label"]],\
"Вилка — по открытым вакансиям с указанной зарплатой; число вакансий с зарплатой — у каждой роли. Где таких вакансий нет, вилку не показываем.":["Die Spanne stammt aus offenen Stellen mit angegebenem Gehalt. Bei jeder Rolle sehen Sie, wie viele davon ein Gehalt nennen. Wo es keine gibt, zeigen wir keine Spanne."],\
"Ролей пока нет — добавьте опыт в профиль":["Noch keine Rollen. Fügen Sie Ihrem Profil Erfahrung hinzu"],\
"Роли по вашему опыту · {count}":["Rollen aus Ihrer Erfahrung · ",["count"]],\
"Роли по вашему профилю":["Rollen, die zu Ihrem Profil passen"],\
"Город, деньги, формат":["Stadt, Gehalt, Arbeitsformat"],\
"Добавить опыт":["Erfahrung hinzufügen"],\
"По резюме покажем три роли с зарплатой. Если роль уже знаете, назовите её.":["Aus Ihrem Lebenslauf zeigen wir drei Rollen mit Gehalt. Wenn Sie die Rolle schon kennen, nennen Sie sie."],\
"Работа в другом городе или стране":["Arbeit in einer anderen Stadt oder einem anderen Land"],\
"Роли появятся после опыта":["Rollen erscheinen, sobald Sie Erfahrung hinzufügen"],\
"Уже открыто":["Schon verfügbar"],\
"Вы ещё не подтвердили, что мы прочитали ваш опыт верно.":["Sie haben noch nicht bestätigt, dass wir Ihre Erfahrung richtig gelesen haben."],\
"По вашему опыту роли не нашлись.":["Zu Ihrer Erfahrung haben wir keine passenden Rollen gefunden."],\
"Проверить профиль":["Profil prüfen"],\
"Ролей пока нет":["Noch keine Rollen"],\
"Ваши роли":["Ihre Rollen"],\
"Выбрать роли":["Rollen wählen"],\
"Подбираем роли по вашему опыту":["Rollen, die zu Ihrer Erfahrung passen, werden gesucht"],\
"Роли не загрузились.":["Die Rollen konnten nicht geladen werden."],\
"Роль не выбрана":["Keine Rolle gewählt"],\
"Роль поиска не выбрана":["Keine Zielrolle gewählt"],\
"Сменить роли":["Rollen ändern"],\
"Запись · {time}":["Aufnahme · ",["time"]],\
"Надиктовать":["Diktieren"],\
"Нет доступа к микрофону":["Kein Mikrofonzugriff"],\
"Нет доступа к микрофону. Разрешите его или напишите ответ.":["Der Mikrofonzugriff ist aus. Erlauben Sie ihn oder tippen Sie Ihre Antwort."],\
"Остановить запись":["Aufnahme stoppen"],\
"Расшифровываем…":["Wird transkribiert…"],\
"Добавить в профиль · {count}":["Ins Profil übernehmen · ",["count"]],\
"Пропустить":["Überspringen"],\
"Что добавить в профиль":["Was ins Profil kommt"],\
"Добавлено в профиль · {count}":["Zum Profil hinzugefügt · ",["count"]],\
"Загружаем кейс":["Fall wird geladen"],\
"Загружаем проверку":["Prüfung wird geladen"],\
"Не удалось загрузить проверку навыков.":["Die Fähigkeitsprüfung konnte nicht geladen werden."],\
"Не удалось перейти к кейсам.":["Der Wechsel zu den Fällen ist nicht gelungen."],\
"Вопрос {number} из {total}":["Frage ",["number"]," von ",["total"]],\
"Завершить и посмотреть итог":["Beenden und Ergebnis ansehen"],\
"К ролям":["Zurück zu den Rollen"],\
"Навыки видны работодателям в резюме.":["Arbeitgeber sehen diese Fähigkeiten in Ihrem Lebenslauf."],\
"Навыки роли · {count}":["Fähigkeiten für diese Rolle · ",["count"]],\
"Не отправилось. Попробуйте ещё раз.":["Senden nicht möglich. Versuchen Sie es erneut."],\
"Ответ видите только вы. В опыт попадёт только итог проверки.":["Nur Sie sehen Ihre Antwort. In Ihr Profil kommt nur das Ergebnis der Prüfung."],\
"Оцениваем ответ":["Ihre Antwort wird bewertet"],\
"Оценим ответ по пунктам:":["Das prüfen wir in Ihrer Antwort:"],\
"Оценим ответ по трём пунктам:":["Drei Dinge prüfen wir in Ihrer Antwort:"],\
"Подтвердить «{skill}»":[["skill"]," bestätigen"],\
"подтверждено":["bestätigt"],\
"Проверить «{name}»":[["name"]," prüfen"],\
"Проверить ответ":["Antwort prüfen"],\
"Проверка по желанию. Вакансии и отклики открыты и без неё.":["Die Prüfung ist optional. Stellen und Bewerbungen sind auch ohne sie möglich."],\
"Проверка роли пройдена":["Fähigkeitsprüfung für die Rolle abgeschlossen"],\
"Продолжить позже":["Später fortsetzen"],\
"Пройти ещё раз":["Erneut versuchen"],\
"Следующий вопрос":["Nächste Frage"],\
"Ещё":["Mehr"],\
"Оценка не получилась.":["Ihre Antwort konnte nicht bewertet werden."],\
"Оценка не получилась":["Ihre Antwort konnte nicht bewertet werden"],\
"Исправить оценку":["Bewertung korrigieren"],\
"Не согласны с оценкой?":["Sie sind mit der Bewertung nicht einverstanden?"],\
"Ответ отправлен на пересмотр. Итог придёт сюда":["Ihre Antwort wurde zur Überprüfung gesendet. Das Ergebnis erscheint hier"],\
"Отправить на пересмотр":["Zur Überprüfung senden"],\
"Оценка верна?":["Stimmt die Bewertung?"],\
"Результат по критериям":["Ergebnis nach Kriterien"],\
"Что оценка упустила":["Was die Bewertung übersehen hat"],\
"Выбрать другую роль":["Andere Rolle wählen"],\
"Выбрать роль":["Rolle wählen"],\
"Готовим первый вопрос":["Erste Frage wird vorbereitet"],\
"Для этой роли нет проверки":["Für diese Rolle gibt es keine Fähigkeitsprüfung"],\
"Начать проверку":["Prüfung starten"],\
"По роли «{label}» в вакансиях мало требований для проверки.":["Stellen für ",["label"]," nennen zu wenige Anforderungen für eine Prüfung."],\
"Проверка навыков роли «{title}»":["Fähigkeitsprüfung für ",["title"]],\
"Проверка не началась. Попробуйте ещё раз.":["Die Prüfung wurde nicht gestartet. Versuchen Sie es erneut."],\
"Сначала выберите роль поиска":["Wählen Sie zuerst eine Zielrolle"],\
"Сначала выберите роль поиска.":["Wählen Sie zuerst eine Zielrolle."],\
"Считаем вакансии роли…":["Stellen für die Rolle werden gezählt…"],\
"Требования роли «{label}» ещё собираются из вакансий.":["Wir sammeln noch die Anforderungen für ",["label"]," aus Stellenanzeigen."],\
"Требования роли ещё собираются":["Wir sammeln noch die Anforderungen für die Rolle"],\
"Дальше без изменений":["Ohne Änderungen weiter"],\
"Не сохранилось. Отметки остались — попробуйте ещё раз.":["Speichern nicht möglich. Ihre Auswahl ist noch da. Versuchen Sie es erneut."],\
"Не удалось собрать факты из ответов":["Fakten aus Ihren Antworten konnten nicht erfasst werden"],\
"Перейти к кейсам":["Zu den Fällen"],\
"Факты из ответов":["Fakten aus Ihren Antworten"],\
"Где у вас есть право на работу":["Wo Sie arbeiten dürfen"],\
"Больше вакансий":["Mehr Stellen"],\
"Выше зарплата":["Höheres Gehalt"],\
"{salary} на руки":[["salary"]," netto"],\
"Введите сумму цифрами":["Geben Sie den Betrag in Ziffern ein"],\
"Введите сумму цифрами, например 250 000":["Geben Sie den Betrag in Ziffern ein, zum Beispiel 250.000"],\
"офис":["vor Ort"],\
"Слишком большая сумма":["Der Betrag ist zu groß"],\
"Слишком большая сумма. Проверьте число нулей":["Der Betrag ist zu groß. Prüfen Sie die Zahl der Nullen"],\
"Сохранено · подборка обновится":["Gespeichert · Ihre Treffer werden aktualisiert"],\
"Указать":["Hinzufügen"],\
"Условия не заданы":["Keine Kriterien festgelegt"],\
"{count, plural, one {# вакансия с указанной зарплатой.} few {# вакансии с указанной зарплатой.} many {# вакансий с указанной зарплатой.} other {# вакансии с указанной зарплатой.}}":[["count","plural",{"one":["#"," Stelle mit angegebenem Gehalt."],"other":["#"," Stellen mit angegebenem Gehalt."]}]],\
"Аргументы к разговору о переходе":["Argumente fürs Gespräch über einen Rollenwechsel"],\
"Аргументы к разговору о повышении":["Argumente fürs Beförderungsgespräch"],\
"Аргументы к разговору о прибавке":["Argumente fürs Gehaltsgespräch"],\
"Другая роль в компании «{company}»":["Andere Rolle bei ",["company"]],\
"Другая роль внутри компании":["Eine andere Rolle im selben Unternehmen"],\
"не начато":["nicht begonnen"],\
"Остаюсь в компании «{company}»":["Bleiben bei ",["company"]],\
"Повышение в должности":["Eine Beförderung"],\
"Повышение в компании «{company}»":["Beförderung bei ",["company"]],\
"Пока остаюсь как есть":["Ich bleibe vorerst, wo ich bin"],\
"Прибавка в компании «{company}»":["Gehaltserhöhung bei ",["company"]],\
"Прибавка в той же роли":["Eine Gehaltserhöhung in derselben Rolle"],\
"сделано":["erledigt"],\
"Цель выбрана {day}.":["Ziel gesetzt am ",["day"],"."],\
"{min}–{max} тыс. ₽":[["min"],"–",["max"]," Tsd. ₽"],\
"{missing, plural, one {Не хватает # навыка и одной истории.} other {Не хватает # навыков и одной истории.}}":[["missing","plural",{"one":["Es fehlen ","#"," Fähigkeit und eine Geschichte."],"other":["Es fehlen ","#"," Fähigkeiten und eine Geschichte."]}]],\
"{owned} из {total, plural, one {# требования} other {# требований}}":[["owned"]," von ",["total","plural",{"one":["#"," Anforderung"],"other":["#"," Anforderungen"]}]],\
"Не хватает одной истории.":["Es fehlt eine Geschichte."],\
"от {low} % до {high} % больше, чем сейчас":[["low"]," % bis ",["high"]," % mehr als jetzt"],\
"от {low} % до {high} % меньше, чем сейчас":[["low"]," % bis ",["high"]," % weniger als jetzt"],\
"от {low} % меньше до {high} % больше, чем сейчас":["von ",["low"]," % weniger bis ",["high"]," % mehr als jetzt"],\
"Проверка навыков {genitive}":["Fähigkeitsprüfung für ",["genitive"]],\
"Проверка навыков профессии":["Fähigkeitsprüfung für den neuen Bereich"],\
"Путь в {toBecome}":["Ihr Weg zu ",["toBecome"]],\
"Путь в профессию «{target}»":["Ihr Weg zu ",["target"]],\
"Что уже есть для {genitive}":["Was Sie schon für ",["genitive"]," mitbringen"],\
"Что уже есть для новой профессии":["Was Sie für den neuen Bereich schon mitbringen"],\
"{children, plural, one {# ребёнок} few {# ребёнка} many {# детей} other {# ребёнка}}":[["children","plural",{"one":["#"," Kind"],"other":["#"," Kinder"]}]],\
"вы и {kids}":["Sie und ",["kids"]],\
"вы и партнёр":["Sie und Ihr/e Partner/in"],\
"вы, партнёр и {kids}":["Sie, Ihr/e Partner/in und ",["kids"]],\
"Дети и учёба":["Kinder und Bildung"],\
"Еда и быт":["Essen und Haushalt"],\
"Жильё":["Wohnen"],\
"Залог за жильё":["Mietkaution"],\
"Здоровье":["Gesundheit"],\
"Коммунальные":["Nebenkosten"],\
"Переезд, разово":["Umzug, einmalig"],\
"Прочее":["Sonstiges"],\
"только вы":["nur Sie"],\
"Транспорт":["Verkehr"],\
"{cities}, куда можно уехать":[["cities"],", in die Sie ziehen können"],\
"{count, plural, one {# город России} few {# города России} many {# городов России} other {# города России}}":[["count","plural",{"one":["#"," Stadt in Russland"],"other":["#"," Städte in Russland"]}]],\
"{count, plural, one {# место} few {# места} many {# мест} other {# места}}":[["count","plural",{"one":["#"," Arbeitsstelle"],"other":["#"," Arbeitsstellen"]}]],\
"{count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["count","plural",{"one":["#"," Land"],"other":["#"," Länder"]}]],\
"{countries}, куда можно уехать":[["countries"],", in die Sie ziehen können"],\
"{places}, куда можно уехать: {countries} и {cities}":[["places"],", in die Sie ziehen können: ",["countries"]," und ",["cities"]],\
"{total} {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["total"]," ",["count","plural",{"one":["Stelle"],"other":["Stellen"]}]],\
"без визы":["ohne Visum"],\
"виза для поиска работы":["Visum zur Jobsuche"],\
"Вилка в городе: {low}–{high} тыс. ₽":["Gehaltsspanne in der Stadt: ",["low"],"–",["high"]," Tsd. ₽"],\
"въезд без визы":["visumfreie Einreise"],\
"Доход до налогов":["Einkommen vor Steuern"],\
"Налог на доход":["Einkommensteuer"],\
"Права работать нет":["Keine Arbeitsberechtigung"],\
"Право работать: есть · {mode}":["Arbeitsberechtigung: ja · ",["mode"]],\
"Право работать: есть · без визы":["Arbeitsberechtigung: ja · ohne Visum"],\
"Право работать: неизвестно · виза не проверена":["Arbeitsberechtigung: unbekannt · Visum nicht geprüft"],\
"Право работать: с условиями · {mode}":["Arbeitsberechtigung: unter Bedingungen · ",["mode"]],\
"работа по найму на месте":["Anstellung vor Ort"],\
"релокация от работодателя":["Umzug über den Arbeitgeber"],\
"удалённая работа из страны":["Remote-Arbeit aus dem Land"],\
"National Insurance: 2% свыше £50 270":["National Insurance: 2 % über 50.270 £"],\
"National Insurance: 8% от £12 570 до £50 270":["National Insurance: 8 % von 12.570 £ bis 50.270 £"],\
"Взнос в систему здравоохранения GeSY":["Beitrag zum Gesundheitssystem GeSY"],\
"Взнос в фонд страхования военнослужащих":["Beitrag zum Versicherungsfonds für Militärangehörige"],\
"Взносы на медицинское страхование":["Beiträge zur Krankenversicherung"],\
"Гербовый сбор":["Stempelsteuer"],\
"Медицинское страхование":["Krankenversicherung"],\
"Надбавка по уходу для бездетных":["Pflegeversicherungszuschlag für Kinderlose"],\
"Накопительная пенсионная схема работника":["Kapitalgedeckte Rente des Arbeitnehmers"],\
"Накопительная пенсия: 10% сверх 500 000 ֏":["Kapitalgedeckte Rente: 10 % über 500 000 ֏"],\
"Накопительная пенсия: 5% до 500 000 ֏":["Kapitalgedeckte Rente: 5 % bis 500 000 ֏"],\
"Обязательные пенсионные взносы":["Pflichtbeiträge zur Rentenversicherung"],\
"Пенсионное и инвалидное страхование":["Renten- und Invaliditätsversicherung"],\
"Пенсионное страхование":["Rentenversicherung"],\
"Социальное страхование":["Sozialversicherung"],\
"Социальное страхование (SGK)":["Sozialversicherung (SGK)"],\
"Страхование от безработицы":["Arbeitslosenversicherung"],\
"Страхование по уходу":["Pflegeversicherung"],\
"{count, plural, one {Выбрано # роль} few {Выбрано # роли} many {Выбрано # ролей} other {Выбрано # роли}}":[["count","plural",{"one":["#"," Rolle gewählt"],"other":["#"," Rollen gewählt"]}]],\
"{count, plural, one {Ещё # роль по вашему профилю} few {Ещё # роли по вашему профилю} many {Ещё # ролей по вашему профилю} other {Ещё # роли по вашему профилю}}":[["count","plural",{"one":["#"," weitere Rolle, die zu Ihrem Profil passt"],"other":["#"," weitere Rollen, die zu Ihrem Profil passen"]}]],\
"{count, plural, one {Ещё # роль} few {Ещё # роли} many {Ещё # ролей} other {Ещё # роли}}":[["count","plural",{"one":["#"," weitere Rolle"],"other":["#"," weitere Rollen"]}]],\
"Все роли на Pro":["Alle Rollen mit Pro"],\
"Другие роли на Standard":["Weitere Rollen mit Standard"],\
"Роли не сохранились. Отметки остались — попробуйте ещё раз.":["Die Rollen konnten nicht gespeichert werden. Ihre Auswahl ist noch da. Versuchen Sie es erneut."],\
"Роли не сохранились. Отметки остались.":["Die Rollen konnten nicht gespeichert werden. Ihre Auswahl ist noch da."],\
"{count, plural, one {# вопрос по роли.} few {# вопроса по роли.} many {# вопросов по роли.} other {# вопроса по роли.}}":[["count","plural",{"one":["#"," Frage zur Rolle."],"other":["#"," Fragen zur Rolle."]}]],\
"{first} и ещё {more}":[["first"]," und ",["more"]," weitere"],\
"Вопросы по роли.":["Fragen zur Rolle."],\
"вы добавили":["von Ihnen hinzugefügt"],\
"не начата":["nicht begonnen"],\
"по вашему опыту":["aus Ihrer Erfahrung"],\
"пройдена":["abgeschlossen"],\
"пройдена · {confirmed} из {total}":["abgeschlossen · ",["confirmed"]," von ",["total"]],\
"роль поиска":["Zielrolle"],\
"{done, plural, =1 {Раскрыт # пункт из {total}} one {Раскрыто # пункт из {total}} few {Раскрыто # пункта из {total}} many {Раскрыто # пунктов из {total}} other {Раскрыто # пункта из {total}}}":[["done","plural",{"one":["#"," von ",["total"]," Punkten abgedeckt"],"other":["#"," von ",["total"]," Punkten abgedeckt"]}]],\
"{total, plural, one {Раскрыты все # пункт} few {Раскрыты все # пункта} many {Раскрыты все # пунктов} other {Раскрыты все # пункта}}":[["total","plural",{"one":["Der Punkt ist abgedeckt"],"other":["Alle ","#"," Punkte abgedeckt"]}]],\
"Не подтверждено":["Nicht bestätigt"],\
"Не подтверждено: {reason}":["Nicht bestätigt: ",["reason"]],\
"Не проверяли":["Noch nicht geprüft"],\
"Не хватило: {head} и {last}.":["Es fehlte: ",["head"]," und ",["last"],"."],\
"Не хватило: {last}.":["Es fehlte: ",["last"],"."],\
"О вашем опыте":["Über Ihre Erfahrung"],\
"Ответ засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Antwort gewertet: ",["done"]," von ",["total","plural",{"one":["#"," Punkt"],"other":["#"," Punkten"]}]],\
"Ответ не засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Antwort nicht gewertet: ",["done"]," von ",["total","plural",{"one":["#"," Punkt"],"other":["#"," Punkten"]}]],\
"Подтверждено {confirmed, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}} из {total}":[["confirmed"]," von ",["total","plural",{"one":["#"," Fähigkeit"],"other":["#"," Fähigkeiten"]}]," bestätigt"],\
"Пункты не раскрыты":["Keine Punkte abgedeckt"],\
"Искать в {count} ролях":["In ",["count"]," Rollen suchen"],\
"Искать в роли {role}":["Nach ",["role"]," suchen"],\
"Все компании":["Alle Unternehmen"],\
"Хочу в компанию":["Wunschfirmen"],\
"Без имени":["Ohne Namen"],\
"Знакомых в компании не нашли":["Keine Kontakte in der Firma gefunden"],\
"имя скрыто":["Name verborgen"],\
"Ищем знакомых в компании…":["Kontakte in der Firma werden gesucht …"],\
"круг {circle}":["Grad ",["circle"]],\
"Круг 1 — вы знакомы, круг 2 — вас может представить общий контакт, круг 3 — холодный отклик.":["Kontakt 1. Grades: Sie kennen sich. Kontakt 2. Grades: Ein gemeinsamer Bekannter kann Sie vorstellen. Kontakt 3. Grades: eine Kaltnachricht."],\
"Люди компании из вашей сети":["Personen der Firma aus Ihrem Netzwerk"],\
"Найти рекрутера":["Recruiter finden"],\
"Написать знакомому":["Bekannten anschreiben"],\
"Не удалось загрузить людей компании":["Personen der Firma konnten nicht geladen werden"],\
"Откликнуться на вакансию":["Auf eine Stelle bewerben"],\
"Попросить представить":["Um Vorstellung bitten"],\
"Участник платформы":["Plattformmitglied"],\
"Холодный отклик":["Initiativbewerbung"],\
"Что значат круги":["Was die Grade bedeuten"],\
"В списке «Хочу»":["In Ihren Wunschfirmen"],\
"Загружаем компанию":["Firma wird geladen"],\
"К списку компаний":["Zur Firmenliste"],\
"Компания не загрузилась.":["Die Firma wurde nicht geladen."],\
"Не удалось сохранить отметку":["Markierung konnte nicht gespeichert werden"],\
"О компании":["Über das Unternehmen"],\
"Подходящих вакансий в этой компании нет":["Keine passenden Stellen in dieser Firma"],\
"У неё нет вакансий по вашим ролям и условиям.":["Sie hat keine Stellen zu Ihren Rollen und Suchkriterien."],\
"Вакансии по вашим ролям · <n>{total}</n>":["Stellen zu Ihren Rollen · <n>",["total"],"</n>"],\
"Другие вакансии компании · {total}":["Weitere Stellen der Firma · ",["total"]],\
"Не удалось загрузить. Нажмите ещё раз.":["Laden nicht möglich. Versuchen Sie es erneut."],\
"Подходящих вакансий сейчас нет":["Derzeit keine passenden Stellen"],\
"Показать ещё {step}":[["step"]," weitere anzeigen"],\
"Совпадение требований вакансии с подтверждённым опытом профиля.":["Wie gut die Anforderungen der Stelle zur bestätigten Erfahrung in Ihrem Profil passen."],\
"Отметку не удалось отменить.":["Die Markierung konnte nicht rückgängig gemacht werden."],\
"Отмечено: письмо {to} отправлено":["Markiert: Nachricht an ",["to"]," gesendet"],\
"Отмечено: письмо отправлено":["Markiert: Nachricht gesendet"],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}} в подборке":[["count","plural",{"one":["Firma"],"other":["Firmen"]}]," in Ihren Treffern"],\
"Город: {location}":["Stadt: ",["location"]],\
"Интервью":["Interviews"],\
"Ответили":["Geantwortet"],\
"Отказ":["Absage"],\
"Отрасль: {industry}":["Branche: ",["industry"]],\
"Оффер":["Angebot"],\
"Сохранена":["Gemerkt"],\
"Быстрые фильтры":["Schnellfilter"],\
"В подборке пока нет компаний":["In Ihren Treffern gibt es noch keine Firmen"],\
"В этом городе компаний с релокацией не нашли":["In dieser Stadt wurden keine Firmen mit Umzugshilfe gefunden"],\
"Вакансий по вашим ролям":["Stellen zu Ihren Rollen"],\
"ещё {count} в этой порции":["noch ",["count"]," in diesem Block"],\
"Загружаем компании…":["Unternehmen werden geladen…"],\
"Знакомые":["Kontakte"],\
"Компании в подборке":["Firmen in Ihren Treffern"],\
"Компании подборки":["Firmen in Ihren Treffern"],\
"Компании с релокацией":["Firmen mit Umzugshilfe"],\
"Компаний с релокацией в подборке не нашли":["In Ihren Treffern wurden keine Firmen mit Umzugshilfe gefunden"],\
"Не удалось загрузить компании":["Firmen konnten nicht geladen werden"],\
"Не удалось сохранить отметку: {name}":["Markierung konnte nicht gespeichert werden: ",["name"]],\
"Поиск среди {all}":["Unter ",["all"]," suchen"],\
"Поиск среди {all} компаний":[["all"]," Firmen durchsuchen"],\
"Поиск среди компаний":["Firmen durchsuchen"],\
"Показать ещё {step} · осталось <n>{left}</n>":[["step"]," weitere anzeigen · <n>",["left"],"</n> übrig"],\
"Посмотреть удалённую работу":["Remote-Stellen ansehen"],\
"Сортировка":["Sortierung"],\
"Таких компаний в подборке нет":["Solche Firmen gibt es in Ihren Treffern nicht"],\
"в сети":["im Netzwerk"],\
"нет знакомых":["keine Kontakte"],\
"Хочу":["Wunsch"],\
"Хочу в компанию: {name}":["Zu Wunschfirmen hinzufügen: ",["name"]],\
"Выбранные фильтры":["Gewählte Filter"],\
"Любой город":["Beliebige Stadt"],\
"Показать компании":["Firmen anzeigen"],\
"Помогают с релокацией":["Helfen beim Umzug"],\
"Сбросить":["Zurücksetzen"],\
"Сбросить всё":["Alles zurücksetzen"],\
"Убрать: {label}":["Entfernen: ",["label"]],\
"Фильтры · {count}":["Filter · ",["count"]],\
"Есть контакты в сети":["Kontakte im Netzwerk vorhanden"],\
"По алфавиту":["Alphabetisch"],\
"По вакансиям":["Nach Stellen"],\
"По контактам в сети":["Nach Kontakten im Netzwerk"],\
"Рекрутер известен":["Recruiter bekannt"],\
"{name} в списке «Хочу»":[["name"]," zu Wunschfirmen hinzugefügt"],\
"{name} убрана из «Хочу»":[["name"]," aus Wunschfirmen entfernt"],\
"Не удалось сохранить отметку «Хочу».":["Die Wunschfirma-Markierung konnte nicht gespeichert werden."],\
"Новые вакансии по вашим ролям появятся здесь.":["Neue Stellen zu Ihren Rollen erscheinen hier."],\
"{count} в связях":[["count"]," in Verbindungen"],\
"В этом городе компаний с переездом не нашли":["In dieser Stadt wurden keine Firmen mit Umzugshilfe gefunden"],\
"где больше вакансий":["meiste Stellen"],\
"где больше связей":["meiste Verbindungen"],\
"Есть мои связи":["Mit meinen Verbindungen"],\
"Загружаем компании":["Firmen werden geladen"],\
"Загрузить ещё {step}":["Weitere ",["step"]," laden"],\
"Изменить роли":["Rollen ändern"],\
"Компании появятся вместе с вакансиями по вашим ролям":["Firmen erscheinen zusammen mit Stellen zu Ihren Rollen"],\
"Компаний, которые помогают с переездом, не нашли":["Keine Firmen mit Umzugshilfe gefunden"],\
"Не удалось загрузить компании.":["Firmen konnten nicht geladen werden."],\
"Не удалось загрузить следующие {step}.":["Die nächsten ",["step"]," konnten nicht geladen werden."],\
"нет связей":["keine Verbindungen"],\
"Открыть: {name}":["Öffnen: ",["name"]],\
"по алфавиту":["alphabetisch"],\
"поиск":["Suche"],\
"Показано {shown} из {total}":[["shown"]," von ",["total"]," angezeigt"],\
"Помогают с переездом":["Helfen beim Umzug"],\
"Порядок":["Reihenfolge"],\
"с вакансиями по вашим ролям":["mit Stellen zu Ihren Rollen"],\
"Сначала":["Sortierung:"],\
"Снять все фильтры":["Alle Filter entfernen"],\
"Снять: {label}":["Entfernen: ",["label"]],\
"Фильтры компаний":["Firmenfilter"],\
"Показать {count} {companyWord}":[["count"]," ",["companyWord"]," anzeigen"],\
"Показывать":["Anzeigen"],\
"{circle} круг":["Kontakt ",["circle"],". Grades"],\
"1 круг — вы знакомы; 2 круг — знакомый вашего знакомого; 3 круг — знакомый через двоих":["1. Grad: Sie kennen sich; 2.: Bekannte eines Kontakts; 3.: über zwei Personen"],\
"Имя скрыто":["Name verborgen"],\
"Ищем знакомых в компании":["Kontakte in der Firma werden gesucht"],\
"круги знакомства":["Kontaktgrade"],\
"Люди не загрузились.":["Personen wurden nicht geladen."],\
"Можно откликнуться напрямую.":["Sie können sich direkt bewerben."],\
"Мои связи в компании":["Meine Kontakte im Unternehmen"],\
"Написать рекрутеру":["Recruiter schreiben"],\
"Что значат круги: {circles}":["Was die Grade bedeuten: ",["circles"]],\
"Написать {name}":[["name"]," schreiben"],\
"Я написал":["Ich habe geschrieben"],\
"Я написал {name}":["Ich habe ",["name"]," geschrieben"],\
"Все разговоры":["Alle Chats"],\
"Записи на проверку":["Einträge zur Prüfung"],\
"ИИ-консультант · Резюме":["KI-Coach · Lebenslauf"],\
"К разговору":["Zurück zum Chat"],\
"Новый разговор":["Neuer Chat"],\
"Новый разговор не начался":["Der neue Chat wurde nicht gestartet"],\
"Ваш вопрос ИИ-консультанту":["Ihre Frage an den KI-Coach"],\
"Диалог заполнен":["Dieser Chat ist voll"],\
"до <num>{date}</num>":["bis <num>",["date"],"</num>"],\
"Лимит диалогов исчерпан":["Chat-Limit erreicht"],\
"Начать новый":["Neuen starten"],\
"обновится <num>{date}</num>":["wird am <num>",["date"],"</num> erneuert"],\
"Ответ не пришёл":["Keine Antwort erhalten"],\
"Разговор не загрузился":["Der Chat konnte nicht geladen werden"],\
"Спросите своими словами":["Fragen Sie in eigenen Worten"],\
"Записано в профиль: {statement}":["In Ihr Profil übernommen: ",["statement"]],\
"Записать в профиль: {statement}":["In Ihr Profil übernehmen: ",["statement"]],\
"Запись в профиль":["Profileintrag"],\
"Запись в профиль, нужно ваше решение":["Profileintrag, Ihre Entscheidung ist gefragt"],\
"Не нужно":["Nicht nötig"],\
"Открыть в профиле":["Im Profil öffnen"],\
"Было":["Vorher"],\
"Отклонить":["Ablehnen"],\
"Показать, что было":["Original anzeigen"],\
"Правка не применилась":["Die Änderung wurde nicht angewendet"],\
"Правка резюме: {place}":["Lebenslaufänderung: ",["place"]],\
"Применено":["Angewendet"],\
"Станет":["Danach"],\
"Начать":["Starten"],\
"Продолжить разговор":["Chat fortsetzen"],\
"Разговор не продолжился":["Der Chat konnte nicht fortgesetzt werden"],\
"Разговоров пока нет":["Noch keine Chats"],\
"Разговоры не загрузились":["Die Chats konnten nicht geladen werden"],\
"Разговоры, последние сверху":["Chats, neueste zuerst"],\
"consultant.package.toProfile":["Zum Profil"],\
"Внесено: {count}":["Übernommen: ",["count"]],\
"Внести в профиль":["Ins Profil übernehmen"],\
"Готовлю правки профиля":["Profiländerungen werden vorbereitet"],\
"Не внеслось":["Nicht übernommen"],\
"Не удалось подготовить правки":["Änderungen konnten nicht vorbereitet werden"],\
"Правка профиля":["Profiländerung"],\
"Правки отменены":["Änderungen verworfen"],\
"Правки профиля · {count}":["Profiländerungen · ",["count"]],\
"Исправить: {text}":["Bearbeiten: ",["text"]],\
"«{statement}» — из беседы {day}, запись вы подтвердили: «Верно».":["„",["statement"],"“ – aus dem Chat vom ",["day"],"; Sie haben den Eintrag bestätigt: „Stimmt“."],\
"«{statement}» — из беседы {day}.":["„",["statement"],"“ – aus dem Chat vom ",["day"],"."],\
"«{statement}» — из беседы, запись вы подтвердили: «Верно».":["„",["statement"],"“ – aus dem Chat; Sie haben den Eintrag bestätigt: „Stimmt“."],\
"«{statement}» — из беседы.":["„",["statement"],"“ – aus dem Chat."],\
"«{statement}».":["„",["statement"],"“."],\
"{place} · первая строка":[["place"]," · erste Zeile"],\
"Не получилось подготовить правку":["Die Änderung konnte nicht vorbereitet werden"],\
"Новая строка: «{place}».":["Neue Zeile: „",["place"],"“."],\
"Новая строка.":["Neue Zeile."],\
"Попробовать ещё раз":["Erneut versuchen"],\
"Причина правки":["Grund der Änderung"],\
"Готовлю другой вариант…":["Andere Variante wird vorbereitet …"],\
"{shown} из {total}":[["shown"]," von ",["total"]],\
"Все записи проверены":["Alle Einträge geprüft"],\
"Записи не загрузились":["Einträge nicht geladen"],\
"Показать ещё {count}":[["count"]," weitere anzeigen"],\
"ИИ-консультант":["KI-Coach"],\
"{count, plural, one {# запись ждёт проверки} few {# записи ждут проверки} many {# записей ждут проверки} other {# записи ждут проверки}}":[["count","plural",{"one":["#"," Eintrag wartet auf Prüfung"],"other":["#"," Einträge warten auf Prüfung"]}]],\
"{left, plural, one {Остался # диалог} few {Осталось # диалога} many {Осталось # диалогов} other {Осталось # диалога}}":[["left","plural",{"one":["Noch ","#"," Chat übrig"],"other":["Noch ","#"," Chats übrig"]}]],\
"Вчера, {time}":["Gestern, ",["time"]],\
"ИИ-консультант · {stage}":["KI-Coach · ",["stage"]],\
"Разговор без темы":["Chat ohne Thema"],\
"Сегодня":["Heute"],\
"Сегодня, {time}":["Heute, ",["time"]],\
"{group} · инструменты":[["group"]," · Tools"],\
"{group} · команда":[["group"]," · Team"],\
"{group} · новое место":[["group"]," · neue Stelle"],\
"{group} · результаты":[["group"]," · Ergebnisse"],\
"{group} · убрать":[["group"]," · entfernen"],\
"{named} и ещё {count}":[["named"]," und ",["count"]," weitere"],\
"В «О себе» больше нет места, туда не вошло: {left}. Сократите раздел и напишите мне об этом ещё раз.":["Der Abschnitt „Über mich“ ist voll, das passte nicht mehr hinein: ",["left"],". Kürzen Sie den Abschnitt und schreiben Sie mir noch einmal davon."],\
"В карточке больше нет места, в неё не вошло: {left}. Внесите эти правки и напишите мне об остальном ещё раз.":["Die Karte ist voll, das passte nicht mehr hinein: ",["left"],". Übernehmen Sie diese Änderungen und schreiben Sie mir den Rest noch einmal."],\
"В описании проекта «{group}» больше нет места, туда не вошло: {left}. Сократите описание и напишите мне об этом ещё раз.":["Die Beschreibung von „",["group"],"“ ist voll, das passte nicht mehr hinein: ",["left"],". Kürzen Sie sie und schreiben Sie mir noch einmal davon."],\
"Не внесено: «{asked}». Должность, название и даты места работы исправьте в «Профиле», в разделе «Опыт».":["Nicht übernommen: „",["asked"],"“. Position, Firmenname und Zeitraum ändern Sie im „Profil“ unter „Erfahrung“."],\
"Не внесено: «{asked}». Исправьте это в «Профиле».":["Nicht übernommen: „",["asked"],"“. Ändern Sie das im „Profil“."],\
"Пожелания":["Wünsche"],\
"ИИ-консультант печатает":["Der KI-Coach tippt"],\
"Открыть «Карьеру»":["Karriere öffnen"],\
"Открыть вакансии":["Stellen öffnen"],\
"{now} — из ваших записей":[["now"],", aus Ihren Einträgen"],\
"Из записи {longDate}: «{quote}».":["Aus Ihrem Eintrag vom ",["longDate"],": „",["quote"],"“."],\
"Откуда {now}":["Woher ",["now"]," stammt"],\
"Подставить {now} в «Сейчас»?":[["now"]," als aktuellen Wert übernehmen?"],\
"{date} · срок цели «{title}»":[["date"]," · „",["title"],"“ ist fällig"],\
"Ближайшее":["Als Nächstes"],\
"Загружаем записи":["Einträge werden geladen"],\
"Записей такого типа пока нет.":["Noch keine Einträge dieses Typs."],\
"Не удалось загрузить":["Konnte nicht geladen werden"],\
"Подготовить цели":["Ziele vorbereiten"],\
"Фильтр по типу записи":["Nach Eintragstyp filtern"],\
"Адаптация":["Einarbeitung"],\
"день {number}":["Tag ",["number"]],\
"Добавить план":["Plan hinzufügen"],\
"Задать цель":["Ziel setzen"],\
"Начать с плана адаптации":["Mit einem Einarbeitungsplan beginnen"],\
"Первая запись":["Erster Eintrag"],\
"Первый рабочий день. С чего начнём дневник?":["Ihr erster Arbeitstag. Wie möchten Sie das Tagebuch beginnen?"],\
"С чего начнём дневник?":["Wie möchten Sie das Tagebuch beginnen?"],\
"Цели":["Ziele"],\
"Без цели":["Ohne Ziel"],\
"Запись":["Eintrag"],\
"Запись не сохранилась":["Der Eintrag wurde nicht gespeichert"],\
"Изменить запись":["Eintrag bearbeiten"],\
"Тип":["Typ"],\
"Тип записи":["Eintragstyp"],\
"Запись не удалилась":["Der Eintrag wurde nicht gelöscht"],\
"{who} · до {date}":[["who"]," · bis ",["date"]],\
"Загружаем цель":["Ziel wird geladen"],\
"Как считается":["So wird gerechnet"],\
"не внесено":["nicht erfasst"],\
"Показатели рядом":["Verwandte Kennzahlen"],\
"Почему отстаёт":["Warum es zurückliegt"],\
"Такой цели нет: возможно, её удалили.":["Wir finden dieses Ziel nicht. Es wurde womöglich gelöscht."],\
"Цели и показатели":["Ziele und Kennzahlen"],\
"Цель не загрузилась":["Das Ziel wurde nicht geladen"],\
"Записи по цели · {count}":["Einträge zu diesem Ziel · ",["count"]],\
"Горизонт":["Zeitraum"],\
"Изменить цель":["Ziel bearbeiten"],\
"Коротко, для заголовка":["Kurzer Name für die Überschrift"],\
"Кто поставил":["Festgelegt von"],\
"Название":["Name"],\
"Например: найм":["Zum Beispiel: Einstellungen"],\
"Например: сократить простой судна":["Zum Beispiel: Liegezeit des Schiffs verkürzen"],\
"Новая цель":["Neues Ziel"],\
"Сохранить цель":["Ziel speichern"],\
"Цель добавлена":["Ziel hinzugefügt"],\
"Цель не сохранилась":["Das Ziel wurde nicht gespeichert"],\
"Цель сохранена":["Ziel gespeichert"],\
"Дата":["Datum"],\
"Загружаем замеры":["Messungen werden geladen"],\
"Замеры · {count}":["Verlauf · ",["count"]],\
"Замеры не загрузились":["Messungen nicht geladen"],\
"Значение":["Wert"],\
"История замеров":["Messverlauf"],\
"Комментарий":["Kommentar"],\
"diary.moveToResults":["Übernehmen"],\
"Внести":["Eintragen"],\
"Достигнута, перенесём в Итоги и профиль":["Erreicht. Übernehmen Sie es in Ergebnisse und Ihr Profil"],\
"В архив":["Archivieren"],\
"Вернуть из архива":["Aus dem Archiv holen"],\
"Ещё действия: цель":["Weitere Aktionen: Ziel"],\
"Например: отменена директором, банк меняет платформу":["Zum Beispiel: von der Leitung abgesagt, die Bank wechselt die Plattform"],\
"Почему":["Grund"],\
"Убрать цель в архив?":["Dieses Ziel archivieren?"],\
"Цель в архиве":["Ziel archiviert"],\
"Цель не вернулась":["Das Ziel wurde nicht wiederhergestellt"],\
"Задача не добавилась, повторите":["Die Aufgabe wurde nicht hinzugefügt. Versuchen Sie es erneut"],\
"Задач по цели нет.":["Dieses Ziel hat keine Aufgaben."],\
"Задачи":["Aufgaben"],\
"Задачи не загрузились":["Aufgaben nicht geladen"],\
"Отметка не сохранилась, повторите":["Ihre Änderung wurde nicht gespeichert. Versuchen Sie es erneut"],\
"Выберите место работы":["Wählen Sie eine Arbeitsstelle"],\
"Напишите строку для профиля":["Geben Sie eine Zeile für Ihr Profil ein"],\
"Строка в «Моём опыте»: {title}":["Zeile unter „Meine Erfahrung“: ",["title"]],\
"Строка в профиль":["Zeile ins Profil"],\
"Строка не добавилась. Повторите.":["Die Zeile wurde nicht hinzugefügt. Versuchen Sie es erneut."],\
"Добавить цель":["Ziel hinzufügen"],\
"Ещё действия: цели":["Weitere Aktionen: Ziele"],\
"Загрузить KPI":["KPIs hochladen"],\
"встреча":["Treffen"],\
"встреча: {personName}":["Treffen: ",["personName"]],\
"Подготовить встречу":["Treffen vorbereiten"],\
"% от плана":["% vom Plan"],\
"Архив · {count}":["Archiv · ",["count"]],\
"Выполнить план квартала":["Den Quartalsplan erfüllen"],\
"Горизонт целей":["Zeitraum der Ziele"],\
"дней от начала до результата":["Tage vom Start bis zum Ergebnis"],\
"Загружаем примеры":["Beispiele werden geladen"],\
"Загружаем цели":["Ziele werden geladen"],\
"закрыто по плану найма":["nach Einstellungsplan besetzt"],\
"Закрыть вакансии в команду":["Offene Stellen im Team besetzen"],\
"Значения вносите вы: в итоге недели или в карточке цели; рядом — дата замера. «Отстаёт» — если по последнему замеру цель не успевает к сроку при равномерном темпе.":["Die Werte tragen Sie im Wochenfazit oder auf der Seite des Ziels ein, das Datum steht jeweils daneben. Ein Ziel ist „im Rückstand“, wenn es bei gleichbleibendem Tempo den Zielwert bis zur Frist nicht erreicht."],\
"Какие у вас цели на этот квартал?":["Was sind Ihre Ziele für dieses Quartal?"],\
"Какие цели в роли «{label}» в первом квартале?":["Was sind Ihre Ziele im ersten Quartal als ",["label"],"?"],\
"На этот срок целей нет.":["Für diesen Zeitraum gibt es keine Ziele."],\
"Откуда цифры":["Woher die Zahlen kommen"],\
"Почему в архиве":["Warum archiviert"],\
"Пример":["Beispiel"],\
"Пример для роли «{label}»":["Beispiel für ",["label"]],\
"Пример целей":["Beispielziele"],\
"Пример целей для роли":["Beispielziele für die Rolle"],\
"Разобрать {name}":[["name"]," auswerten"],\
"Сократить срок ключевого процесса":["Einen Kernprozess verkürzen"],\
"Цели не загрузились":["Ziele nicht geladen"],\
"Цели обычно ставит руководитель. Спросите на первой встрече, как будет измеряться успех к 90-му дню.":["Ziele setzt meist Ihre Führungskraft. Fragen Sie beim ersten Treffen, wie Erfolg am 90. Tag gemessen wird."],\
"diary.target":["Zielwert"],\
"Например: оборот, часов":["Zum Beispiel: Durchlaufzeit, Stunden"],\
"Показатели · {count} из {max}":["Kennzahlen · ",["count"]," von ",["max"]],\
"Показатель":["Kennzahl"],\
"diary.period":["Zeitraum"],\
"Важность, %":["Gewicht, %"],\
"Верно: {name}":["Stimmt: ",["name"]],\
"Загрузить заново":["Erneut hochladen"],\
"Откуда показатели":["Woher die Kennzahlen kommen"],\
"показатель":["Kennzahl"],\
"Проверьте, как мы поняли":["Prüfen Sie, wie wir es verstanden haben"],\
"Добавлено целей: {count}":["Hinzugefügte Ziele: ",["count"]],\
"Загружаем показатели":["Kennzahlen werden geladen"],\
"Показателей: {count}.":["Kennzahlen: ",["count"],"."],\
"Показатели не загрузились":["Kennzahlen nicht geladen"],\
"Принять {chosen}":[["chosen"]," übernehmen"],\
"Цели не добавились":["Die Ziele wurden nicht hinzugefügt"],\
"Загруженный {what} удалён":["Hochgeladenes gelöscht (",["what"],")"],\
"Не удалилось":["Nicht gelöscht"],\
"Строки на проверке и принятые цели останутся.":["Zeilen in der Prüfung und angenommene Ziele bleiben erhalten."],\
"текст":["Text"],\
"Удалить загруженный {what}":["Hochgeladenes löschen (",["what"],")"],\
"Удалить загруженный {what}?":["Hochgeladenes löschen (",["what"],")?"],\
"файл":["Datei"],\
"diary.correct":["Stimmt"],\
"diary.nextQuarterLower":["nächstes Quartal"],\
"diary.review":["Prüfung"],\
"Важность":["Gewicht"],\
"Важность, %: {name}":["Gewicht, %: ",["name"]],\
"вы":["Sie"],\
"год":["Jahr"],\
"квартал":["Quartal"],\
"команда":["Team"],\
"Кто поставил: {name}":["Festgelegt von: ",["name"]],\
"Показатели из KPI":["Kennzahlen aus Ihren KPIs"],\
"Показатель: {name}":["Kennzahl: ",["name"]],\
"руководитель":["Führungskraft"],\
"Срок: {name}":["Zeitraum: ",["name"]],\
"Цель: {name}":["Zielwert: ",["name"]],\
"diary.readKpi":["In Ziele umwandeln"],\
"Берём только то, что написано: показатель, цель, срок, вес и кто поставил. Файл хранится зашифрованным, удалить его можно на проверке.":["Wir übernehmen nur, was dort steht: Kennzahl, Zielwert, Frist, Gewicht und wer sie festgelegt hat. Die Datei wird verschlüsselt gespeichert, und Sie können sie bei der Prüfung löschen."],\
"Ввести вручную":["Manuell eingeben"],\
"Вставьте текст KPI или выберите файл":["Fügen Sie Ihren KPI-Text ein oder wählen Sie eine Datei"],\
"Загрузите KPI":["KPIs hochladen"],\
"Загрузите KPI, разберём на цели":["Laden Sie Ihre KPIs hoch, wir machen daraus Ziele"],\
"Загрузить другой файл":["Andere Datei hochladen"],\
"Например: релиз — не дольше недели к концу января, вес 30 %":["Zum Beispiel: Release in höchstens einer Woche bis Ende Januar, Gewicht 30 %"],\
"Не нашли показатели":["Wir haben keine Kennzahlen gefunden"],\
"Не получилось прочитать файл":["Die Datei konnte nicht gelesen werden"],\
"Не получилось разобрать":["Das konnten wir nicht verarbeiten"],\
"Разбираем KPI":["KPIs werden verarbeitet"],\
"Текст":["Text"],\
"Файл больше 4 МБ":["Die Datei ist größer als 4 MB"],\
"Файл таблицы":["Tabellendatei"],\
"Фото слайда":["Foto einer Folie"],\
"Введите число":["Geben Sie eine Zahl ein"],\
"да или нет":["ja oder nein"],\
"День замера":["Messdatum"],\
"Замер не сохранился. Повторите.":["Die Messung wurde nicht gespeichert. Versuchen Sie es erneut."],\
"Например: 12 откликов, 3 интервью":["Zum Beispiel: 12 Bewerbungen, 3 Interviews"],\
"Сохранить замер":["Messung speichern"],\
"Быстрая запись":["Schneller Eintrag"],\
"Записать":["Eintrag hinzufügen"],\
"Новая запись":["Neuer Eintrag"],\
"Остановить диктовку":["Diktat beenden"],\
"Что произошло?":["Was ist passiert?"],\
"В профиле нет мест работы":["Ihr Profil enthält noch keine Stellen"],\
"Загружаем места работы":["Arbeitsstellen werden geladen"],\
"Места работы не загрузились":["Ihre Stellen wurden nicht geladen"],\
"Место работы":["Berufserfahrung"],\
"Например: убрали очередь":["Zum Beispiel: Wir haben die Warteschlange abgebaut"],\
"Убрать из итога":["Aus dem Fazit entfernen"],\
"Что ещё получилось":["Was noch gut lief"],\
"Что получилось":["Was gut lief"],\
"Итог не сохранился":["Das Fazit wurde nicht gespeichert"],\
"Итог недели":["Wochenfazit"],\
"Итог недели сохранён":["Wochenfazit gespeichert"],\
"Неделя":["Woche"],\
"Неделя {number}":["Woche ",["number"]],\
"Неделя не загрузилась":["Die Woche wurde nicht geladen"],\
"Собираем неделю":["Die Woche wird zusammengestellt"],\
"Сохранить итог":["Fazit speichern"],\
"Изменить итог":["Fazit bearbeiten"],\
"Подвести итог":["Woche abschließen"],\
"Замеры":["Messungen"],\
"Откуда план":["Woher der Plan kommt"],\
"План на неделю":["Plan für die Woche"],\
"Что мешает":["Was im Weg steht"],\
"Дневник виден только вам: работодатель его не видит.":["Nur Sie sehen Ihr Tagebuch. Arbeitgeber sehen es nicht."],\
"answer.no":["nein"],\
"да":["ja"],\
"Назовите цель":["Nennen Sie das Ziel"],\
"Не больше трёх слов":["Höchstens drei Wörter"],\
"У показателя нужны название и цель":["Eine Kennzahl braucht einen Namen und einen Zielwert"],\
"до {shortDate}":["bis ",["shortDate"]],\
"{count, plural, =1 {{names} отстаёт, {first} идёт по плану} other {{names} отстают, {first} идёт по плану}}":[["count","plural",{"one":[["names"]," ist im Rückstand, ",["first"]," ist im Plan"],"other":[["names"]," sind im Rückstand, ",["first"]," ist im Plan"]}]],\
"{count, plural, =1 {{names} отстаёт} other {{names} отстают}}":[["count","plural",{"one":[["names"]," ist im Rückstand"],"other":[["names"]," sind im Rückstand"]}]],\
"{count, plural, one {# показатель} few {# показателя} many {# показателей} other {# показателя}}":[["count","plural",{"one":["#"," Kennzahl"],"other":["#"," Kennzahlen"]}]],\
"{count, plural, one {Отстают # цель} few {Отстают # цели} many {Отстают # целей} other {Отстают # цели}}":[["count","plural",{"one":["#"," Ziel ist im Rückstand"],"other":["#"," Ziele sind im Rückstand"]}]],\
"{quarter} — {value}":[["quarter"],": ",["value"]],\
"{quarter} квартал {year}":[["quarter"]," ",["year"]],\
"{shown} из {target}":[["shown"]," von ",["target"]],\
"{shown} из {target} и меньше":[["shown"]," (Ziel ≤ ",["target"],")"],\
"diary.nextQuarter":["Nächstes Quartal"],\
"было {was}":["war ",["was"]],\
"Вклад кварталов: {list}":["Nach Quartal: ",["list"]],\
"внесите в итоге недели":["im Wochenfazit eintragen"],\
"Внесите первые замеры":["Tragen Sie die ersten Messungen ein"],\
"Год":["Jahr"],\
"до {date}":["bis ",["date"]],\
"договорились {date}":["vereinbart am ",["date"]],\
"достигнута":["erreicht"],\
"из {target}":["von ",["target"]],\
"из {target} в {quarter} кв.":["von ",["target"]," in ",["quarter"]],\
"из {target} и меньше":["(Ziel ≤ ",["target"],")"],\
"Квартал":["Quartal"],\
"не сделано":["nicht erledigt"],\
"нет замера":["keine Messung"],\
"Отстаёт «{title}»":["„",["title"],"“ ist im Rückstand"],\
"по плану":["im Plan"],\
"Последний замер {weeks, plural, one {# неделю} few {# недели} many {# недель} other {# недели}} назад":["Zuletzt vor ",["weeks","plural",{"one":["#"," Woche"],"other":["#"," Wochen"]}]," gemessen"],\
"Убрана в архив {day}. Причина: {cause}":["Archiviert am ",["day"],". Grund: ",["cause"]],\
"Убрана в архив. Причина: {cause}":["Archiviert. Grund: ",["cause"]],\
"Цели идут по плану":["Ihre Ziele sind im Plan"],\
"{source}, загружено {day}.":[["source"],", hochgeladen ",["day"],"."],\
"вес {weight} %":["Gewicht ",["weight"]," %"],\
"Вес в сумме — {sum} %":["Gesamtgewicht: ",["sum"]," %"],\
"Вес в сумме — {sum} %, нужно 100 %":["Die Gewichte ergeben zusammen ",["sum"]," %. Es müssen 100 % sein"],\
"Замеры вносятся в карточке цели; вес в сумме — {sum} %.":["Tragen Sie Messungen auf der Seite des Ziels ein. Gesamtgewicht: ",["sum"]," %."],\
"Замеры вносятся в карточке цели.":["Tragen Sie Messungen auf der Seite des Ziels ein."],\
"Из таблицы":["Aus einer Tabelle"],\
"Из текста":["Aus Text"],\
"Из фото":["Aus einem Foto"],\
"Укажите показатель":["Geben Sie die Kennzahl an"],\
"Укажите цель":["Geben Sie den Zielwert an"],\
"Укажите цель и срок":["Geben Sie Zielwert und Zeitraum an"],\
"Укажите, кто ставит цель":["Wählen Sie, wer das Ziel setzt"],\
"Встреча":["Treffen"],\
"заметка":["Notiz"],\
"Заметка":["Notiz"],\
"Итог недели подведён":["Wochenfazit erstellt"],\
"Итог недели: {first}":["Woche im Rückblick: ",["first"]],\
"Мешает: {text}":["Im Weg: ",["text"]],\
"Помогло: {text}":["Was geholfen hat: ",["text"]],\
"проблема":["Problem"],\
"Проблема":["Problem"],\
"результат":["Ergebnis"],\
"{title}: с {from} до {to}":[["title"],": von ",["from"]," bis ",["to"]],\
"Запись не вернулась":["Der Eintrag wurde nicht wiederhergestellt"],\
"Запись удалена":["Eintrag gelöscht"],\
"Невыполненное обещание прошлой недели перенесено в план.":["Ein offener Punkt aus der Vorwoche wurde in den Plan übernommen."],\
"Предложено по вашим целям: сначала отстающие и те, где давно не было замера.":["Vorgeschlagen aus Ihren Zielen: zuerst die im Rückstand und die, die länger nicht gemessen wurden."],\
"В профиле уже 20 ссылок":["Ihr Profil hat bereits 20 Links"],\
"Добавить ссылку":["Link hinzufügen"],\
"Ссылка":["Link"],\
"Ссылка не сохранилась":["Der Link wurde nicht gespeichert"],\
"Это не адрес страницы":["Das ist keine Webadresse"],\
"Другие способы":["Weitere Möglichkeiten"],\
"Открыть находку {position}":["Fund ",["position"]," öffnen"],\
"Открыть страницу":["Seite öffnen"],\
"Отметьте здесь, что письмо ушло":["Markieren Sie hier, dass Sie die E-Mail gesendet haben"],\
"Отправьте его со своей почты.":["Senden Sie sie von Ihrer eigenen E-Mail-Adresse."],\
"Отправьте письмо сайту":["Schreiben Sie der Website eine E-Mail"],\
"Письмо сайту об удалении":["Löschanfrage an die Website"],\
"Следующая находка":["Nächster Fund"],\
"Через 30 дней проверьте здесь, исчезла ли страница":["Prüfen Sie hier in 30 Tagen, ob die Seite verschwunden ist"],\
"Не удалось отметить письмо.":["Die E-Mail konnte nicht markiert werden."],\
"Не удалось проверить находку.":["Der Fund konnte nicht geprüft werden."],\
"Не удалось сохранить ответ сайта.":["Die Antwort der Website konnte nicht gespeichert werden."],\
"Ответ сайта":["Antwort der Website"],\
"Письмо отправлено":["E-Mail gesendet"],\
"Проверено <n>{checked}</n>":["Geprüft <n>",["checked"],"</n>"],\
"Проверить находку":["Fund prüfen"],\
"Проверить снова":["Erneut prüfen"],\
"Сайт отказал":["Die Website hat abgelehnt"],\
"Удалено · проверено <n>{done}</n>":["Entfernt · geprüft <n>",["done"],"</n>"],\
"в пользу вас":["spricht für Sie"],\
"Добавить в опыт":["Zur Erfahrung hinzufügen"],\
"Добавлено в профиль":["Zum Profil hinzugefügt"],\
"жалоба отправлена {asked}":["Beschwerde gesendet ",["asked"]],\
"Находка убрана из сводки":["Fund aus der Übersicht entfernt"],\
"не совпадает с резюме":["weicht vom Lebenslauf ab"],\
"Не удалось добавить. Повторите.":["Hinzufügen nicht möglich. Versuchen Sie es erneut."],\
"Отмечено: не проблема":["Markiert: kein Problem"],\
"Отмечено: это не ваша страница":["Markiert: nicht Ihre Seite"],\
"разобрано":["geprüft"],\
"Уже в профиле":["Schon in Ihrem Profil"],\
"Это не проблема":["Kein Problem"],\
"{field}: «{foundValue}», в профиле — «{profileValue}»":[["field"],": „",["foundValue"],"“, in Ihrem Profil steht „",["profileValue"],"“"],\
"{title} · отказ":[["title"]," · abgelehnt"],\
"Google: «Результаты с вашими данными», откроется в новой вкладке":["Google: „Ergebnisse über Sie“, öffnet sich in einem neuen Tab"],\
"К сводке":["Zurück zur Übersicht"],\
"Находка {number} из {total}":["Fund ",["number"]," von ",["total"]],\
"Находки больше нет":["Dieser Fund existiert nicht mehr"],\
"Не удалось скопировать. Выделите текст вручную.":["Kopieren nicht möglich. Markieren Sie den Text manuell."],\
"Ответ сайта <n>{date}</n>":["Antwort der Website <n>",["date"],"</n>"],\
"Открыть страницу {title}, откроется в новой вкладке":[["title"]," öffnen, öffnet sich in einem neuen Tab"],\
"Отмечено: это ваша страница":["Markiert: Ihre Seite"],\
"Письмо сайту":["E-Mail an die Website"],\
"Риск":["Risiko"],\
"Форма Google":["Google-Formular"],\
"Форма Яндекса":["Yandex-Formular"],\
"Что видно":["Was sichtbar ist"],\
"Это моё":["Das bin ich"],\
"Яндекс: удаление по запросам с именем, откроется в новой вкладке":["Yandex: Entfernung aus Suchen nach Namen, öffnet sich in einem neuen Tab"],\
"В проверенных источниках ничего не нашли":["In den geprüften Quellen haben wir nichts gefunden"],\
"Искать со ссылками":["Mit Links suchen"],\
"Полезное · {count}":["Nützlich · ",["count"]],\
"Проверено {checked}.":["Geprüft ",["checked"],"."],\
"Рискового не нашли: {checked, plural, one {# категория} few {# категории} many {# категорий} other {# категории}}":["Nichts Riskantes gefunden: ",["checked","plural",{"one":["#"," Kategorie"],"other":["#"," Kategorien"]}]],\
"Что увидит работодатель":["Was Arbeitgeber sehen werden"],\
"Не удалось загрузить цифровой след.":["Ihre Online-Präsenz konnte nicht geladen werden."],\
"Найдено":["Gefunden"],\
"Не найдено":["Nicht gefunden"],\
"Не проверено":["Nicht geprüft"],\
"Открыть {site}, откроется в новой вкладке":[["site"]," öffnen, öffnet sich in einem neuen Tab"],\
"Проверьте сами":["Prüfen Sie selbst"],\
"Ссылка {link} убрана":["Link ",["link"]," entfernt"],\
"Ссылка не вернулась":["Der Link wurde nicht wiederhergestellt"],\
"Ссылка не убрана":["Der Link wurde nicht entfernt"],\
"Ссылка убрана":["Link entfernt"],\
"Убрать {link}":[["link"]," entfernen"],\
"Данные для поиска":["Suchdaten"],\
"Данные для поиска не отмечены":["Keine Suchdaten ausgewählt"],\
"Ищем по: {line}":["Suche nach: ",["line"]],\
"Ищем только по данным, которые вы отметили. Не пишем от вашего имени.":["Wir suchen nur nach den Daten, die Sie auswählen. Wir schreiben nie in Ihrem Namen."],\
"Начать поиск":["Suche starten"],\
"Проверено категорий":["Geprüfte Kategorien"],\
"Разрешаю проверить, что обо мне видно в открытом доступе":["Ich erlaube OpenQareer zu prüfen, was über mich öffentlich sichtbar ist"],\
"Что ищем и что не делаем":["Wonach wir suchen und was wir nicht tun"],\
"{title} — сайту {date}":[["title"],": an die Website ",["date"]],\
"Жалоба отправлена":["Beschwerde gesendet"],\
"Ищем только с вашего согласия":["Wir suchen nur mit Ihrer Einwilligung"],\
"Находки":["Funde"],\
"Не удалось отозвать. Повторите.":["Widerruf nicht möglich. Versuchen Sie es erneut."],\
"Отозвать согласие?":["Einwilligung widerrufen?"],\
"Отозвать согласие? Проверки и находки удалятся.":["Einwilligung widerrufen? Prüfungen und Funde werden gelöscht."],\
"Последняя проверка":["Letzte Prüfung"],\
"Проверки и запросы":["Prüfungen und Anfragen"],\
"Разобрать {count}":[["count"]," auswerten"],\
"Согласие дано":["Einwilligung erteilt"],\
"Согласие дано {since}":["Einwilligung erteilt ",["since"]],\
"{count, plural, =1 {имя} one {# имя} few {# имени} many {# имён} other {# имени}}":[["count","plural",{"1":["Name"],"one":["#"," Name"],"other":["#"," Namen"]}]],\
"{count, plural, =1 {место работы} one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"1":["Arbeitgeber"],"one":["#"," Arbeitgeber"],"other":["#"," Arbeitgeber"]}]],\
"{count, plural, =1 {ник} one {# ник} few {# ника} many {# ников} other {# ника}}":[["count","plural",{"1":["Nutzername"],"one":["#"," Nutzername"],"other":["#"," Nutzernamen"]}]],\
"{count, plural, =1 {почта} one {# почта} few {# почты} many {# почт} other {# почты}}":[["count","plural",{"1":["E-Mail"],"one":["#"," E-Mail"],"other":["#"," E-Mails"]}]],\
"{count, plural, =1 {ссылка} one {# ссылка} few {# ссылки} many {# ссылок} other {# ссылки}}":[["count","plural",{"1":["Link"],"one":["#"," Link"],"other":["#"," Links"]}]],\
"{count, plural, one {# категория не проверена} few {# категории не проверены} many {# категорий не проверены} other {# категории не проверены}}":[["count","plural",{"one":["#"," Kategorie nicht geprüft"],"other":["#"," Kategorien nicht geprüft"]}]],\
"{count, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["count","plural",{"one":["#"," Fund"],"other":["#"," Funde"]}]],\
"город":["Stadt"],\
"ждёт вашего решения":["wartet auf Ihre Entscheidung"],\
"Здравствуйте! Прошу удалить мою учётную запись и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["Guten Tag! Bitte löschen Sie mein Konto und alle damit verbundenen Daten. Ich nutze den Dienst nicht mehr und widerrufe meine Einwilligung zur Verarbeitung meiner personenbezogenen Daten."],\
"Здравствуйте! Прошу удалить мою учётную запись на странице {url} и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["Guten Tag! Bitte löschen Sie mein Konto unter ",["url"]," und alle damit verbundenen Daten. Ich nutze den Dienst nicht mehr und widerrufe meine Einwilligung zur Verarbeitung meiner personenbezogenen Daten."],\
"Здравствуйте. На вашем сайте опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Guten Tag. Auf Ihrer Website werden meine personenbezogenen Daten",["what"]," angezeigt. Bitte entfernen Sie sie und antworten Sie auf diese E-Mail."],\
"Здравствуйте. На вашем сайте указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Guten Tag. Auf Ihrer Website steht: ",["field"]," „",["foundValue"],"“. Das ist falsch. Richtig ist „",["profileValue"],"“. Bitte korrigieren Sie das und antworten Sie auf diese E-Mail."],\
"Здравствуйте. На странице {url} опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Guten Tag. Auf der Seite ",["url"]," werden meine personenbezogenen Daten",["what"]," angezeigt. Bitte entfernen Sie sie und antworten Sie auf diese E-Mail."],\
"Здравствуйте. На странице {url} указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Guten Tag. Auf der Seite ",["url"]," steht: ",["field"]," „",["foundValue"],"“. Das ist falsch. Richtig ist „",["profileValue"],"“. Bitte korrigieren Sie das und antworten Sie auf diese E-Mail."],\
"Прошу исправить данные":["Bitte um Korrektur meiner Daten"],\
"Прошу удалить мои данные":["Bitte um Löschung meiner Daten"],\
"стоит убрать":["sollten Sie entfernen"],\
"{result} · проверено {checked}":[["result"]," · geprüft ",["checked"]],\
"Ещё на месте":["Noch vorhanden"],\
"Письмо отправлено {requested}":["E-Mail gesendet ",["requested"]],\
"Сайт не ответил":["Die Website hat nicht geantwortet"],\
"Удалено":["Entfernt"],\
"Не удалось начать поиск.":["Die Suche konnte nicht gestartet werden."],\
"Отметьте хотя бы одни данные для поиска.":["Wählen Sie mindestens eine Angabe für die Suche."],\
"{count}, разобрано {resolved}":[["count"],", ",["resolved"]," ausgewertet"],\
"Вернуть {title}":[["title"]," wiederherstellen"],\
"дано {since}":["erteilt ",["since"]],\
"Жалоба отправлена {date}":["Beschwerde gesendet ",["date"]],\
"на рассмотрении":["in Prüfung"],\
"Не удалось вернуть. Повторите.":["Wiederherstellen nicht möglich. Versuchen Sie es erneut."],\
"Отозвать согласие":["Einwilligung widerrufen"],\
"Проверки и находки удалятся.":["Prüfungen und Funde werden gelöscht."],\
"Прошлая проверка":["Vorherige Prüfung"],\
"скрыт":["ausgeblendet"],\
"удалено":["entfernt"],\
"{limit, plural, one {{count} из # ссылки} few {{count} из # ссылок} many {{count} из # ссылок} other {{count} из # ссылок}}":[["limit","plural",{"one":[["count"]," von ","#"," Link"],"other":[["count"]," von ","#"," Links"]}]],\
"Где ещё искать":["Wo Sie noch suchen können"],\
"нет находок":["keine Funde"],\
"Проверено источников":["Geprüfte Quellen"],\
"Проверка":["Was wir geprüft haben"],\
"Соцсети":["Soziale Netzwerke"],\
"Ссылка на страницу о вас":["Link zu einer Seite über Sie"],\
"Увидите то же, что найдёт работодатель по вашему имени ":["Sie sehen, was ein Arbeitgeber findet, wenn er Ihren Namen sucht "],\
"{found}. {toRemove} стоит убрать до откликов":[["found"],". ",["toRemove"]," sollten Sie vor Bewerbungen entfernen"],\
"Нашли {total, plural, one {# упоминание} few {# упоминания} many {# упоминаний} other {# упоминания}}":[["total","plural",{"one":["#"," Erwähnung gefunden"],"other":["#"," Erwähnungen gefunden"]}]],\
"{size, plural, one {# ссылке} few {# ссылкам} many {# ссылкам} other {# ссылкам}}":[["size","plural",{"one":["#"," Link"],"other":["#"," Links"]}]],\
"имени":["Name"],\
"нику":["Nutzername"],\
"По {head} и {last}":["Nach ",["head"]," und ",["last"]],\
"По {last}":["Nach ",["last"]],\
"почте":["E-Mail"],\
"Далее":["Weiter"],\
"Шаг {step} из {total}":["Schritt ",["step"]," von ",["total"]],\
"В подборке останутся вакансии, куда вы готовы идти.":["Sie sehen nur Stellen, die Sie wirklich annehmen würden."],\
"Вакансии подберутся под них, число видно сразу.":["Ihre Treffer richten sich danach, und die Anzahl sehen Sie sofort."],\
"Возвращайтесь сюда за ответами":["Schauen Sie hier für Antworten wieder vorbei"],\
"Выберите роль для поиска":["Wählen Sie eine Zielrolle"],\
"Добавьте место работы":["Arbeitsstelle zum Profil hinzufügen"],\
"Добавьте опыт в профиль":["Fügen Sie Berufserfahrung hinzu"],\
"Задайте город, формат и деньги":["Legen Sie Stadt, Arbeitsform und Gehalt fest"],\
"Закройте дела из списка":["Arbeiten Sie Ihre Liste ab"],\
"Нажмите «Вакансии» у роли и увидите, что на неё есть сейчас.":["Wählen Sie „Stellen“ bei einer Rolle, um zu sehen, was gerade offen ist."],\
"Нажмите «Изменить»: результаты и деньги попадут в резюме и письма.":["Wählen Sie „Ändern“, um Ergebnisse und Zahlen zu ergänzen. Sie fließen in Lebenslauf und Anschreiben ein."],\
"Нажмите на процент":["Wählen Sie die Übereinstimmung"],\
"Опыт добавится оттуда, и вы увидите, что в профиле LinkedIn поправить.":["Wir übernehmen Ihre Erfahrung von dort und zeigen, was Sie in Ihrem LinkedIn-Profil korrigieren sollten."],\
"Отклик появится здесь со статусом, и вы увидите ответ работодателя.":["Hier sehen Sie den Status und die Antwort des Arbeitgebers."],\
"Отклик уйдёт работодателю, а статус обновится в строке.":["Es geht an den Arbeitgeber, und der Status wird in Ihrer Liste aktualisiert."],\
"Отклик уйдёт с готовым письмом и резюме.":["Ihre Bewerbung geht mit Anschreiben und Lebenslauf raus."],\
"Откликнитесь из строки":["Bewerben Sie sich aus der Liste"],\
"Откликнитесь на вакансию":["Bewerben Sie sich auf eine Stelle"],\
"Откройте вакансии по роли":["Öffnen Sie Stellen für eine Rolle"],\
"Откройте новую вакансию":["Öffnen Sie eine neue Stelle"],\
"Письма и подбор вакансий станут точнее.":["Ihre Anschreiben und Treffer werden genauer."],\
"Письмо и резюме соберутся под вакансию, отклик появится в «Откликах».":["Wir passen Anschreiben und Lebenslauf an. Die Bewerbung finden Sie unter Bewerbungen."],\
"Подготовьтесь к интервью":["Bereiten Sie sich auf Ihr Interview vor"],\
"Подключите LinkedIn":["LinkedIn verbinden"],\
"Позвали на интервью? Откройте подготовку":["Zum Interview eingeladen? Öffnen Sie die Vorbereitung"],\
"Получите вопросы и пробное интервью.":["Sie erhalten Fragen und ein Probeinterview."],\
"Получите подборку вакансий с деньгами и совпадением.":["Sie erhalten Treffer mit Gehalt und Übereinstimmung."],\
"Получите подборку с деньгами и процентом совпадения.":["Sie erhalten Treffer mit Gehalt und Übereinstimmung."],\
"Поправьте место работы":["Bearbeiten Sie Ihre Berufserfahrung"],\
"Проверьте письмо и откликнитесь":["Prüfen Sie Ihr Anschreiben und bewerben Sie sich"],\
"Проверьте письмо и отправьте":["Prüfen Sie Ihr Anschreiben und senden Sie es"],\
"Проверьте роли и город":["Prüfen Sie Zielrollen und Stadt"],\
"Пройдите проверку навыков":["Machen Sie eine Fähigkeitsprüfung"],\
"Результаты и деньги попадут в резюме и письма.":["Ihre Ergebnisse und Zahlen fließen in Lebenslauf und Anschreiben ein."],\
"Сравните деньги по ролям":["Vergleichen Sie Gehälter nach Rolle"],\
"Статус каждого отклика обновится в его строке.":["Der Status jeder Bewerbung wird in der Liste aktualisiert."],\
"У каждой строки готовое действие: откликнуться или открыть пост.":["Zu jedem Eintrag gibt es eine fertige Aktion: sich bewerben oder einen Beitrag öffnen."],\
"Увидите деньги и совпадение с профилем и откликнетесь из строки.":["Sie sehen Gehalt und Übereinstimmung mit Ihrem Profil und können sich direkt aus der Liste bewerben."],\
"Увидите, что совпало с вашим опытом и чего не хватает.":["Sie sehen, was zu Ihrer Erfahrung passt und was fehlt."],\
"Взять пример":["Beispiel verwenden"],\
"Написать свой ответ":["Eigene Antwort schreiben"],\
"Напишите ответ":["Schreiben Sie Ihre Antwort"],\
"Сохранить ответ":["Antwort speichern"],\
"Верно — в отклик":["Stimmt, zur Bewerbung hinzufügen"],\
"Верно, в отклик":["Stimmt, zur Bewerbung hinzufügen"],\
"Договорённость":["Vereinbarung"],\
"Записано в отклик":["In der Bewerbung gespeichert"],\
"Из записи":["Aus der Aufnahme"],\
"К следующей встрече":["Für das nächste Treffen"],\
"Не записалось. Попробуйте ещё раз.":["Das wurde nicht gespeichert. Versuchen Sie es erneut."],\
"О чём договорились":["Was Sie vereinbart haben"],\
"Повторить разбор":["Erneut auswerten"],\
"Подготовить ответ":["Antwort vorbereiten"],\
"Поправить":["Bearbeiten"],\
"Разбор вопросов не получился.":["Die Fragen konnten nicht ausgewertet werden."],\
"Что договорились":["Was Sie vereinbart haben"],\
"Ваши заметки":["Ihre Notizen"],\
"Внести оффер":["Angebot eintragen"],\
"Разбор не сохранился. Попробуйте ещё раз.":["Die Auswertung wurde nicht gespeichert. Versuchen Sie es erneut."],\
"Разбор сохранён":["Auswertung gespeichert"],\
"Сохранить разбор":["Auswertung speichern"],\
"Интервью по этому отклику ещё не записано.":["Zu dieser Bewerbung ist noch kein Interview gespeichert."],\
"Как прошло интервью":["Wie das Interview lief"],\
"Как прошло интервью, своими словами":["Wie das Interview lief, in Ihren eigenen Worten"],\
"Разбор не загрузился.":["Die Auswertung wurde nicht geladen."],\
"был готов":["vorbereitet"],\
"было готово":["vorbereitet"],\
"Ваша доля речи":["Ihr Redeanteil"],\
"Ваша доля речи {candidate, plural, one {# процент} few {# процента} many {# процентов} other {# процента}}":["Ihr Redeanteil: ",["candidate"]," Prozent"],\
"Ваша доля речи <strong>{candidate} %</strong> · интервьюер <b>{interviewer} %</b>":["Sie sprachen <strong>",["candidate"]," %</strong> · Interviewer <b>",["interviewer"]," %</b>"],\
"интервьюер <b>{percent} %</b>":["Interviewer <b>",["percent"]," %</b>"],\
"нужен ответ":["Antwort nötig"],\
"Открыть расшифровку на {at}":["Transkript bei ",["at"]," öffnen"],\
"Пауз дольше 3 с":["Pausen über 3 s"],\
"Расшифровка · {duration}":["Transkript · ",["duration"]],\
"слов в минуту":["Wörter pro Minute"],\
"Темп":["Tempo"],\
"темп <b>{tempo}</b> слов в минуту · пауз дольше 3 с: <b>{pauses}</b>":["Tempo <b>",["tempo"],"</b> Wörter pro Minute · Pausen über 3 s: <b>",["pauses"],"</b>"],\
"Что поправить: {fix}":["Was zu verbessern ist: ",["fix"]],\
"Загружаем разбор…":["Auswertung wird geladen…"],\
"Загрузить файл":["Datei hochladen"],\
"Записать интервью":["Interview aufnehmen"],\
"Записи этого интервью ещё нет.":["Zu diesem Interview gibt es noch keine Aufnahme."],\
"запись {durationText}":["Aufnahme ",["durationText"]],\
"Запись не расшифровалась.":["Die Aufnahme konnte nicht transkribiert werden."],\
"Идёт запись…":["Aufnahme läuft…"],\
"интервью {when}":["Interview ",["when"]],\
"Когда интервью?":["Wann ist das Interview?"],\
"Открыть: интервью":["Interview öffnen"],\
"Разбираем вопросы…":["Fragen werden ausgewertet…"],\
"Расшифровываем запись…":["Aufnahme wird transkribiert…"],\
"Что спросили и как прошло":["Was gefragt wurde und wie es lief"],\
"Голоса":["Stimmen"],\
"Запись или файл":["Aufnehmen oder hochladen"],\
"Разбор":["Auswertung"],\
"Шаги разбора записи":["Schritte der Aufnahmeauswertung"],\
"Загрузить запись":["Aufnahme hochladen"],\
"Записать в приложении":["In der App aufnehmen"],\
"Как разобрать интервью":["So werten Sie das Interview aus"],\
"Разобрать запись":["Aufnahme auswerten"],\
"Рассказать своими словами":["In eigenen Worten erzählen"],\
"Своими словами":["In eigenen Worten"],\
"Добавить отзыв":["Feedback hinzufügen"],\
"Отзыв не сохранился. Попробуйте ещё раз.":["Das Feedback konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Отзыв работодателя":["Feedback des Arbeitgebers"],\
"Интервью: {title}. Выбрать другое":["Interview: ",["title"],". Anderes wählen"],\
"Список интервью не загрузился.":["Ihre Interviews wurden nicht geladen."],\
"Напишите ответ своими словами":["Schreiben Sie die Antwort in Ihren eigenen Worten"],\
"Не расслышали. Скажите ещё раз или ответьте текстом.":["Das haben wir nicht verstanden. Sagen Sie es noch einmal oder tippen Sie Ihre Antwort."],\
"Нет доступа к микрофону. Разрешите его в настройках или ответьте текстом.":["Kein Mikrofonzugriff. Erlauben Sie ihn in den Einstellungen oder tippen Sie Ihre Antwort."],\
"interview.answer":["Antwort senden"],\
"Вопрос {value} из {total}":["Frage ",["value"]," von ",["total"]],\
"Закончить":["Beenden"],\
"Не получилось. Попробуйте ещё раз.":["Das hat nicht geklappt. Versuchen Sie es erneut."],\
"Ответить ещё раз":["Erneut antworten"],\
"Разбираем ответ…":["Ihre Antwort wird ausgewertet…"],\
"Готовим вопросы…":["Fragen werden vorbereitet…"],\
"Закончить его и начать это":["Dieses beenden und das neue starten"],\
"Интервью пока не назначено ни по одному отклику.":["Noch keine Interviews geplant."],\
"К подготовке":["Zur Vorbereitung"],\
"Не закончено пробное интервью «{value}».":["Sie haben ein unbeendetes Probeinterview: „",["value"],"“."],\
"Не получилось закончить прошлое интервью. Попробуйте ещё раз.":["Das vorherige Interview ließ sich nicht beenden. Versuchen Sie es erneut."],\
"Пробное интервью — на платном тарифе.":["Probeinterviews gehören zu den kostenpflichtigen Tarifen."],\
"Пробное интервью закончено.":["Probeinterview beendet."],\
"Пробное интервью на платном тарифе.":["Probeinterviews gehören zu den kostenpflichtigen Tarifen."],\
"Пробное интервью не открылось.":["Das Probeinterview wurde nicht geöffnet."],\
"Закончить и разобрать":["Beenden und auswerten"],\
"Критерии":["Kriterien"],\
"Не получилось сохранить ответ. Попробуйте ещё раз.":["Ihre Antwort konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Подсказка":["Tipp"],\
" Расшифровываем…":[" Wird transkribiert…"],\
"Ваш ответ, расшифровка по мере речи":["Ihre Antwort, transkribiert beim Sprechen"],\
"Не получилось сохранить схему. Попробуйте ещё раз.":["Das Diagramm konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Открыть памятку":["Spickzettel öffnen"],\
"Пример сильного ответа":["Beispiel für eine starke Antwort"],\
"Разбор не открылся.":["Die Auswertung wurde nicht geöffnet."],\
"Разбор помог?":["War die Auswertung hilfreich?"],\
"Сохранить схему в подготовку":["Diagramm in der Vorbereitung speichern"],\
"Схема из вашего ответа":["Diagramm aus Ihrer Antwort"],\
"Схема сохранена в подготовку.":["Diagramm in der Vorbereitung gespeichert."],\
"Вернуться к ответу":["Zurück zur Antwort"],\
"Готовим задачу…":["Aufgabe wird vorbereitet…"],\
"Пробные интервью на этом тарифе закончились.":["Sie haben alle Probeinterviews in diesem Tarif aufgebraucht."],\
"Тренировка не началась. Попробуйте ещё раз.":["Die Übung wurde nicht gestartet. Versuchen Sie es erneut."],\
"Тренировка не открылась.":["Die Übung wurde nicht geöffnet."],\
"Шаги тренировки":["Schritte der Übung"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}} на ответ":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["Minute"],"other":["Minuten"]}]," für die Antwort"],\
"Голосом":["Per Sprache"],\
"Как отвечать":["So antworten Sie"],\
"По должности из отклика.":["Basierend auf der Berufsbezeichnung in Ihrer Bewerbung."],\
"По должности: в сохранённом описании вакансии нет деталей о системе.":["Basierend auf der Berufsbezeichnung: Die gespeicherte Beschreibung enthält keine Details zum System."],\
"Пробные интервью: без лимита":["Probeinterviews: unbegrenzt"],\
"Пробные интервью: осталось {remaining} из {limit}":["Probeinterviews: noch ",["remaining"]," von ",["limit"]],\
"Текстом":["Per Text"],\
"Что важно в задаче":["Was bei dieser Aufgabe zählt"],\
"Данных о компании нет.":["Keine Informationen zum Unternehmen."],\
"Не удалось скопировать":["Kopieren nicht möglich"],\
"Памятка к интервью":["Interview-Spickzettel"],\
"Памятка скопирована":["Spickzettel kopiert"],\
"Что известно о компании":["Über das Unternehmen"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}}":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["Minute"],"other":["Minuten"]}]],\
"Вопросы общие, по должности.":["Das sind allgemeine Fragen zu dieser Berufsbezeichnung."],\
"Ещё к интервью":["Mehr zum Interview"],\
"Запись интервью для разбора":["Interviewaufnahme zur Auswertung"],\
"Интервью пока не назначено":["Noch kein Interview geplant"],\
"Интервью пока не назначено ни по одному отклику":["Noch kein Interview zu einer Bewerbung geplant"],\
"Как записать":["So nehmen Sie auf"],\
"Ожидания по зарплате":["Gehaltsvorstellung"],\
"от {amount} {sign}":["ab ",["sign"],["amount"]],\
"Подготовка не загрузилась.":["Die Vorbereitung wurde nicht geladen."],\
"Пробное интервью":["Probeinterview"],\
"Пробное интервью · тема {label}":["Probeinterview · Thema: ",["label"]],\
"Спросите сами":["Fragen Sie selbst"],\
"Тренировка":["Übung"],\
"Дата не указана":["Kein Datum angegeben"],\
"Шаги":["Schritte"],\
"Записать интервью для разбора":["Interview zur Auswertung aufnehmen"],\
"Запись интервью":["Interviewaufnahme"],\
"Начать запись":["Aufnahme starten"],\
"Отметьте обе галочки, чтобы начать запись.":["Setzen Sie beide Häkchen, um die Aufnahme zu starten."],\
"Скопировать фразу":["Satz kopieren"],\
"Собеседник предупреждён":["Ich habe den Interviewer informiert"],\
"Фраза скопирована":["Satz kopiert"],\
"Я записываю разговор для себя, чтобы потом разобрать ответы":["Ich nehme dieses Gespräch für mich auf, um meine Antworten später auszuwerten"],\
"Во время звонка":["Während des Anrufs"],\
"Запись звонка есть в приложении для macOS 15 и новее.":["Die Anrufaufnahme gibt es in der App für macOS 15 oder neuer."],\
"Запись звонка есть в приложении для macOS 15 и новее. Здесь можно загрузить файл записи.":["Die Anrufaufnahme gibt es in der App für macOS 15 oder neuer. Hier können Sie eine Aufnahme hochladen."],\
"Запись не открылась.":["Die Aufnahme wurde nicht geöffnet."],\
"Запись остановилась · сохранено {duration}":["Aufnahme gestoppt · ",["duration"]," gespeichert"],\
"Запись остановилась, сохранено {duration}":["Aufnahme gestoppt, ",["duration"]," gespeichert"],\
"Идёт запись · <b>{time}</b>":["Aufnahme läuft · <b>",["time"],"</b>"],\
"Окно звонка остаётся у вас на экране":["Das Anrufsfenster bleibt auf Ihrem Bildschirm"],\
"Остановить":["Stoppen"],\
"После звонка":["Nach dem Anruf"],\
"Продолжить запись":["Aufnahme fortsetzen"],\
"Что будет в разборе":["Was die Auswertung enthält"],\
"Другой файл":["Andere Datei wählen"],\
"Расшифровка":["Transkript"],\
"Расшифровываем":["Wird transkribiert"],\
"Расшифровываем · {percent} %":["Wird transkribiert · ",["percent"]," %"],\
"Блоки появятся, когда вы назовёте части системы.":["Blöcke erscheinen, sobald Sie Teile des Systems benennen."],\
"Выше":["Nach oben"],\
"Добавить блок":["Block hinzufügen"],\
"Название блока":["Name des Blocks"],\
"Ниже":["Nach unten"],\
"Новый блок":["Neuer Block"],\
"Переименовать":["Umbenennen"],\
"Схема по вашему ответу":["Diagramm nach Ihrer Antwort"],\
"Схема по вашему ответу, блоки по порядку":["Diagramm nach Ihrer Antwort, Blöcke der Reihe nach"],\
"Пробные интервью":["Probeinterviews"],\
"Пробные интервью — с {plan} · <b>{count}</b> в месяц":["Probeinterviews beginnen mit ",["plan"]," · <b>",["count"],"</b> pro Monat"],\
"Пробные интервью с {plan} · <b>{count}</b> в месяц":["Probeinterviews ab ",["plan"]," · <b>",["count"],"</b> pro Monat"],\
"interview.upload.sending":["Wird hochgeladen"],\
"Загружаем":["Wird hochgeladen"],\
"Выбрать файл":["Datei wählen"],\
"Голоса не разделились.":["Die Stimmen ließen sich nicht trennen."],\
"Загружаем запись…":["Aufnahme wird hochgeladen…"],\
"Загрузите запись интервью":["Interviewaufnahme hochladen"],\
"Загрузка не открылась.":["Der Upload wurde nicht geöffnet."],\
"Запись загружена":["Aufnahme hochgeladen"],\
"Запись загружена. Отметьте, кто говорит":["Aufnahme hochgeladen. Markieren Sie, wer spricht"],\
"Имя не сохранилось. Попробуйте ещё раз.":["Der Name konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Имя собеседника":["Name des Interviewers"],\
"К разбору":["Zurück zur Auswertung"],\
"Отметьте, кто говорит":["Markieren Sie, wer spricht"],\
"Собеседник":["Interviewer"],\
"«{quote}»":["„",["quote"],"“"],\
"<b>{percent} %</b> речи":["<b>",["percent"]," %</b> der Redezeit"],\
"Голос 1 — это вы?":["Ist Stimme 1 Ihre?"],\
"Голос 1: это вы?":["Ist Stimme 1 Ihre?"],\
"Голос 2":["Stimme 2"],\
"Голос 2 — интервьюер":["Stimme 2 ist der Interviewer"],\
"Голос 2 — это вы":["Stimme 2 sind Sie"],\
"Голос 2: интервьюер":["Stimme 2: Interviewer"],\
"Голос 2: это вы":["Stimme 2: Sie"],\
"Голоса не сохранились. Попробуйте ещё раз.":["Die Stimmen konnten nicht gespeichert werden. Versuchen Sie es erneut."],\
"Да, это я":["Ja, das bin ich"],\
"Подтвердить голоса":["Stimmen bestätigen"],\
"Чей голос":["Wessen Stimme"],\
"· необязательно":["· optional"],\
"Готовиться":["Vorbereiten"],\
"Дата и время":["Datum und Uhrzeit"],\
"Интервью не записалось. Попробуйте ещё раз.":["Das Interview konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Интервью уже было":["Das Interview hat schon stattgefunden"],\
"Например, {example}":["Zum Beispiel: ",["example"]],\
"Например, видеозвонок":["Zum Beispiel: Videoanruf"],\
"Например, видеозвонок с техническим директором":["Zum Beispiel: Videoanruf mit dem CTO"],\
"Запись длиннее трёх часов. Загрузите файл одного интервью.":["Die Aufnahme ist länger als drei Stunden. Laden Sie eine Datei mit einem Interview hoch."],\
"Запись не загрузилась. Проверьте связь и загрузите файл ещё раз.":["Die Aufnahme wurde nicht hochgeladen. Prüfen Sie Ihre Verbindung und laden Sie die Datei erneut hoch."],\
"Файл не открылся. Подойдёт запись в m4a, mp3, wav или ogg.":["Die Datei konnte nicht geöffnet werden. Verwenden Sie eine Aufnahme als m4a, mp3, wav oder ogg."],\
"Запись звонка работает на macOS 15 и новее.":["Die Anrufaufnahme braucht macOS 15 oder neuer."],\
"Запись не началась. Попробуйте ещё раз.":["Die Aufnahme wurde nicht gestartet. Versuchen Sie es erneut."],\
"Разрешите приложению доступ к микрофону.":["Erlauben Sie der App den Zugriff auf Ihr Mikrofon."],\
"Разрешите приложению запись звука с экрана.":["Erlauben Sie der App, den Bildschirmton aufzunehmen."],\
"В вакансии":["In der Stellenanzeige"],\
"Кто ведёт":["Recruiter"],\
"Чем занята":["Was es tut"],\
"{max} КБ":[["max"]," KB"],\
"{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}":[["minutes","plural",{"one":["#"," Minute"],"other":["#"," Minuten"]}]],\
"{minutes} мин":[["minutes"]," Min."],\
"{minutes} мин {rest} с":[["minutes"]," Min. ",["rest"]," s"],\
"{round} МБ":[["round"]," MB"],\
"{seconds} с":[["seconds"]," s"],\
"интервью {day}":["Interview ",["day"]],\
"Интервьюер":["Interviewer"],\
"собеседник: {name}":["mit ",["name"]],\
"Считаем по расшифровке записи от {day}: {duration}, голоса не разделены. Только слова, паузы и темп":["Basierend auf dem Transkript der Aufnahme vom ",["day"],": ",["duration"],", Stimmen nicht getrennt. Wir zählen nur Wörter, Pausen und Tempo"],\
"Считаем по расшифровке записи от {day}: {duration}, два голоса. Только слова, паузы и темп":["Basierend auf dem Transkript der Aufnahme vom ",["day"],": ",["duration"],", zwei Stimmen. Wir zählen nur Wörter, Pausen und Tempo"],\
"Ответа пока нет":["Noch keine Antwort"],\
"вопрос {value} из {total}":["Frage ",["value"]," von ",["total"]],\
"Выбор объяснён":["Wahl erklärt"],\
"добавить":["hinzufügen"],\
"есть":["abgedeckt"],\
"Работа под нагрузкой и сбои":["Last und Ausfälle"],\
"Результат назван":["Ergebnis genannt"],\
"Ситуация и ваша роль":["Situation und Ihre Rolle"],\
"Требования уточнены":["Anforderungen geklärt"],\
"уточнить":["klären"],\
"Части системы":["Teile des Systems"],\
"Что сделали вы":["Was Sie getan haben"],\
"{count, plural, =1 {Один блок} =2 {Два блока} =3 {Три блока} =4 {Четыре блока} =5 {Пять блоков} =6 {Шесть блоков} =7 {Семь блоков} =8 {Восемь блоков} =9 {Девять блоков} =10 {Десять блоков} one {# блок} few {# блока} many {# блоков} other {# блока}}":[["count","plural",{"one":["#"," Block"],"other":["#"," Blöcke"]}]],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: {closed, plural, =1 {один закрыт} =2 {два закрыты} =3 {три закрыты} other {# закрыты}}, {open, plural, =1 {один} =2 {два} =3 {три} other {#}} — не полностью":[["total","plural",{"one":["#"," Kriterium"],"other":["#"," Kriterien"]}],": ",["closed"]," erfüllt, ",["open"]," nicht vollständig"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все — не полностью":[["total","plural",{"one":["#"," Kriterium"],"other":["#"," Kriterien"]}],": keines vollständig erfüllt"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все закрыты":[["total","plural",{"one":["#"," Kriterium"],"other":["#"," Kriterien"]}],": alle erfüllt"],\
"Архитектура":["Architektur"],\
"Из ответа: «{shortQuote}»":["Aus Ihrer Antwort: „",["shortQuote"],"“"],\
"Компромиссы":["Kompromisse"],\
"Контроль":["Prüfungen"],\
"не звучало":["nicht genannt"],\
"не хватило":["fehlt"],\
"Пока не звучало":["Noch nicht genannt"],\
"прозвучало":["genannt"],\
"Решение":["Entscheidung"],\
"Требования":["Anforderungen"],\
"Цели и ограничения":["Ziele und Rahmenbedingungen"],\
"частично":["teilweise"],\
"Эксплуатация":["Betrieb"],\
"{pay} на руки":[["pay"]," netto"],\
"{pay} на руки, вилка вакансии {vacancyPay}":[["pay"]," netto, Spanne der Stelle: ",["vacancyPay"]],\
"{ready, plural, one {Готов ответ} few {Готовы ответы} many {Готовы ответы} other {Готовы ответы}} на {ready} из {total, plural, one {# вопроса} few {# вопросов} many {# вопросов} other {# вопроса}}":[["ready"]," von ",["total","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}]," beantwortet"],\
"Вопросы из описания вакансии, на которую вы откликнулись":["Fragen auf Basis der Beschreibung der Stelle, auf die Sie sich beworben haben"],\
"не указана":["nicht angegeben"],\
"Ожидания из вашего профиля. В вакансии вилка не указана. Текущий доход в ответ не входит":["Auf Basis der Erwartungen in Ihrem Profil. Die Stellenanzeige nennt keine Gehaltsspanne. Ihr aktuelles Gehalt gehört nicht zur Antwort"],\
"Ожидания из вашего профиля. Текущий доход в ответ не входит":["Auf Basis der Erwartungen in Ihrem Profil. Ihr aktuelles Gehalt gehört nicht zur Antwort"],\
"Описания этой вакансии нет, поэтому вопросы общие, по должности.":["Diese Stelle hat keine Beschreibung, daher sind die Fragen allgemein und passen zur Berufsbezeichnung."],\
"Ответ готов":["Antwort bereit"],\
"Пример: {example}":["Beispiel: ",["example"]],\
"дата не указана":["kein Datum angegeben"],\
"интервью {when}, прошло":["Interview ",["when"],", vorbei"],\
"Дата и время в виде {example}":["Geben Sie Datum und Uhrzeit so ein: ",["example"]],\
"Укажите дату и время":["Geben Sie Datum und Uhrzeit ein"],\
"Эта дата ещё не наступила":["Dieses Datum liegt noch in der Zukunft"],\
"Эта дата уже прошла":["Dieses Datum ist schon vorbei"],\
"Слушаю…":["Ich höre zu…"],\
"дд.мм.гггг":["TT.MM.JJJJ"],\
"action.undo":["Rückgängig"],\
"Дата в виде дд.мм.гггг":["Geben Sie das Datum als TT.MM.JJJJ ein"],\
"Не позже {date}":["Spätestens ",["date"]],\
"<b>Попросить передать резюме</b> в «{company}»":["<b>Bitten, Ihren Lebenslauf weiterzugeben</b> an ",["company"]],\
"<b>Попросить представить</b> в «{company}»":["<b>Um Vorstellung bitten</b> bei ",["company"]],\
"Варианты сообщения":["Versionen der Nachricht"],\
"Поправьте письмо, отправьте в LinkedIn и нажмите «{sentLabel}».":["Bearbeiten Sie die Nachricht, senden Sie sie auf LinkedIn und wählen Sie „",["sentLabel"],"“."],\
"Скопировать и открыть LinkedIn":["Kopieren und LinkedIn öffnen"],\
"Готовим черновик…":["Entwurf wird vorbereitet…"],\
"Одобрить и отправить":["Freigeben und senden"],\
"Письмо: {recipientName}":["Nachricht: ",["recipientName"]],\
"Черновик":["Entwurf"],\
"Резюме под вакансию, PDF":["Angepasster Lebenslauf, PDF"],\
"Адреса профиля нет.":["Es gibt keinen Profillink."],\
"Не получилось подготовить сообщение: {recipientName}.":["Die Nachricht konnte nicht vorbereitet werden: ",["recipientName"],"."],\
"Текст не скопировался — выделите и скопируйте его.":["Der Text wurde nicht kopiert. Markieren und kopieren Sie ihn."],\
"Текст скопирован — отправьте в LinkedIn.":["Text kopiert. Senden Sie ihn auf LinkedIn."],\
"Черновик не убран.":["Der Entwurf wurde nicht entfernt."],\
"Валюта денег":["Gehaltswährung"],\
"доллары":["US-Dollar"],\
"евро":["Euro"],\
"Как в вакансии":["Wie ausgeschrieben"],\
"Курс ЦБ на {day}: 1 $ = {usd} ₽, 1 € = {eur} ₽. Нет курса: исходная сумма без «≈»":["Wechselkurs für ",["day"],": 1 $ = ",["usd"]," ₽, 1 € = ",["eur"]," ₽. Ohne Kurs sehen Sie den Originalbetrag ohne „≈“"],\
"Курса ЦБ нет. Суммы показаны в исходной валюте, без «≈».":["Der Wechselkurs ist nicht verfügbar. Beträge stehen in der Originalwährung, ohne „≈“."],\
"Пересчёт по курсу ЦБ на {date}: {pairs}. Нет курса — исходная сумма без «≈».":["Umrechnung zum Wechselkurs vom ",["date"],": ",["pairs"],". Ohne Kurs steht der Originalbetrag ohne „≈“."],\
"рубли":["Rubel"],\
"Оклад":["Gehalt"],\
"Подготовить встречное":["Gegenangebot vorbereiten"],\
"Разобрать торг с живым консультантом":["Verhandlung mit einem menschlichen Coach planen"],\
"Указать налог":["Steuer eingeben"],\
"{months} мес. по {probationPay} и {rest} мес. по {basePay}":[["months"]," Mon. zu ",["probationPay"]," und ",["rest"]," Mon. zu ",["basePay"]],\
"Бонус":["Bonus"],\
"в среднем {amount} в месяц":["im Schnitt ",["amount"]," pro Monat"],\
"Год = оклад за год + бонус. Месяц = год ÷ 12. Если на испытательном другой оклад, он учтён за его месяцы. Пересчитывается, пока вы вносите числа.":["Jahr = Jahresgehalt + Bonus. Monat = Jahr ÷ 12. Weicht Ihr Gehalt in der Probezeit ab, gilt für diese Monate dieser Betrag. Die Summe aktualisiert sich beim Tippen."],\
"Доход за год по формуле":["Geschätztes Jahreseinkommen"],\
"Оклад за год":["Jahresgehalt"],\
"Считаем по формуле":["So rechnen wir"],\
"offer.accepted":["Annehmen"],\
"Думаю":["Ich überlege"],\
"Отказываюсь":["Ablehnen"],\
"Перейти в «Работаю»":["Zu „Berufstätig“ wechseln"],\
"Решение записано":["Entscheidung gespeichert"],\
"Решение не записалось":["Ihre Entscheidung konnte nicht gespeichert werden"],\
"Решение по офферу: {company}":["Entscheidung zum Angebot: ",["company"]],\
"Бенефиты (через запятую)":["Benefits (durch Kommas getrennt)"],\
"В год":["Pro Jahr"],\
"В месяц":["Pro Monat"],\
"Валюта":["Währung"],\
"Годовой бонус / премия":["Jahresbonus"],\
"ДМС со стоматологией, оплата спорта, техника":["Kranken- und Zahnversicherung, Fitnessstudio, Ausstattung"],\
"Если отличается от оклада":["Falls abweichend vom Gehalt"],\
"из письма, проверьте":["aus der E-Mail, bitte prüfen"],\
"Испытательный срок (мес.)":["Probezeit (Monate)"],\
"Налог, %":["Steuer, %"],\
"Например, 13":["Zum Beispiel: 13"],\
"Например, 300000":["Zum Beispiel: 300000"],\
"Например, 500000":["Zum Beispiel: 500000"],\
"Например, Вектор Банк":["Zum Beispiel: Vector Bank"],\
"Например, руководитель разработки":["Zum Beispiel: Engineering Manager"],\
"Оклад на испытательном":["Gehalt in der Probezeit"],\
"Период оклада":["Gehaltszeitraum"],\
"Риски и нюансы (через запятую)":["Risiken und Besonderheiten (durch Kommas getrennt)"],\
"Серая премия, частые переработки, обязательный офис":["Inoffizieller Bonus, häufige Überstunden, Büropflicht"],\
"Срок ответа":["Antwortfrist"],\
"Укажите срок от 0 до 12 месяцев":["Geben Sie 0 bis 12 Monate ein"],\
"В письме не нашли условий. Заполните поля сами.":["In der E-Mail haben wir keine Konditionen gefunden. Füllen Sie die Felder selbst aus."],\
"Вставить текст письма с оффером":["Angebots-E-Mail einfügen"],\
"Вставьте текст письма с оффером.":["Fügen Sie den Text der Angebots-E-Mail ein."],\
"Найденное в письме подставим в поля ниже. Проверьте каждое.":["Was wir in der E-Mail finden, tragen wir in die Felder unten ein. Prüfen Sie jedes."],\
"Подставили из письма. Проверьте поля в рамке.":["Aus der E-Mail übernommen. Prüfen Sie die umrandeten Felder."],\
"Проверьте каждое поле.":["Prüfen Sie jedes Feld."],\
"Разобрать текст":["Text auslesen"],\
"Текст остаётся у вас. Что нашли в письме, подставим в поля ниже — проверьте каждое.":["Der Text bleibt bei Ihnen. Was wir in der E-Mail finden, tragen wir in die Felder unten ein. Prüfen Sie jedes."],\
"Что будет с текстом":["Was mit dem Text passiert"],\
"{text} на руки":[["text"]," netto"],\
"Загружаем оффер…":["Angebot wird geladen…"],\
"К офферам":["Zurück zu den Angeboten"],\
"Новый оффер":["Neues Angebot"],\
"ответ до {due}":["Antwort bis ",["due"]],\
"Оффер не загрузился.":["Das Angebot wurde nicht geladen."],\
"Оффер принят?":["Angebot angenommen?"],\
"Поля оффера":["Felder des Angebots"],\
"Принял оффер, перейти в «Работаю»":["Angenommen, „Berufstätig“ setzen"],\
"Решение не записалось. Попробуйте ещё раз.":["Ihre Entscheidung konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Такого оффера нет":["Dieses Angebot wurde nicht gefunden"],\
"Условия":["Konditionen"],\
"Условия не сохранились":["Die Konditionen konnten nicht gespeichert werden"],\
"Условия оффера":["Konditionen des Angebots"],\
"Все 6 условий рядом":["Alle 6 Konditionen nebeneinander"],\
"Добавить оффер":["Angebot hinzufügen"],\
"Загружаем офферы…":["Angebote werden geladen…"],\
"Оклад на руки":["Nettogehalt"],\
"Откуда берутся офферы":["Woher Angebote kommen"],\
"Оффер из отклика появится сам, когда вы отметите ответ работодателя. Пришёл вне откликов — добавьте вручную или вставьте текст письма: поля заполним, вы проверите.":["Ein Angebot erscheint hier, wenn Sie in Ihrer Bewerbung die Antwort des Arbeitgebers markieren. Kam es auf anderem Weg, fügen Sie es selbst hinzu oder fügen die E-Mail ein. Wir füllen die Felder aus, und Sie prüfen sie."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя.":["Ein Angebot erscheint hier, wenn Sie in Ihrer Bewerbung die Antwort des Arbeitgebers markieren."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя. Другой оффер добавьте вручную или вставьте текст письма.":["Ein Angebot erscheint hier, wenn Sie in Ihrer Bewerbung die Antwort des Arbeitgebers markieren. Ein anderes Angebot fügen Sie selbst hinzu oder fügen die E-Mail ein."],\
"Офферов нет":["Keine Angebote"],\
"Офферы не загрузились.":["Ihre Angebote wurden nicht geladen."],\
"Указать налог, пересчитаем на руки":["Geben Sie Ihre Steuer ein, um das Nettogehalt zu sehen"],\
"Условие":["Kondition"],\
"Условия сохранены":["Konditionen gespeichert"],\
"Налог от 0 до {max} %":["Die Steuer muss zwischen 0 und ",["max"]," % liegen"],\
"От 0 до 12 месяцев":["Von 0 bis 12 Monaten"],\
"{amount} в год":[["amount"]," pro Jahr"],\
"{amount} до налога":[["amount"]," vor Steuern"],\
"{company} ниже вашей планки":[["company"]," liegt unter Ihrem Minimum"],\
"{company} платит больше":[["company"]," zahlt mehr"],\
"{count, plural, one {# оклад} few {# оклада} many {# окладов} other {# оклада}} в год":[["count","plural",{"one":["#"," Monatsgehalt"],"other":["#"," Monatsgehälter"]}]," pro Jahr"],\
"{day} {year}":[["day"]," ",["year"]],\
"{value} {code}":[["value"]," ",["code"]],\
"{value} {unit}":[["value"]," ",["unit"]],\
"{value} млн {unit}":[["value"]," Mio. ",["unit"]],\
"{value} тыс. {unit}":[["value"]," Tsd. ",["unit"]],\
"Все {count} выше вашей планки":["Alle ",["count"]," liegen über Ihrem Minimum"],\
"Выход":["Start"],\
"Выше вашей планки":["Über Ihrem Minimum"],\
"Испытательный срок {months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}":[["months","plural",{"one":["#"," Monat"],"other":["#"," Monate"]}]," Probezeit"],\
"Компания не указана":["Unternehmen nicht angegeben"],\
"не указан":["nicht angegeben"],\
"нет":["keine"],\
"Оба выше вашей планки":["Beide liegen über Ihrem Minimum"],\
"Ответить до":["Antworten bis"],\
"Оффер: {company}":["Angebot: ",["company"]],\
"Риски":["Risiken"],\
"Сравните офферы":["Vergleichen Sie Ihre Angebote"],\
"Автоподнятие резюме":["Lebenslauf automatisch hochschieben"],\
"Аналитика резюме":["Lebenslauf-Analyse"],\
"Мои связи":["Meine Kontakte"],\
"Оптимизация профиля":["Profiloptimierung"],\
"Посты и комментарии":["Beiträge und Kommentare"],\
"Работает в приложении":["Funktioniert in der App"],\
"Скачать для macOS":["Für macOS herunterladen"],\
"Скачать для Windows":["Für Windows herunterladen"],\
"Что вас ждёт в приложении":["Das erwartet Sie in der App"],\
"Показать {total} {count, plural, one {контакт} few {контакта} many {контактов} other {контакта}}":[["total"]," ",["count","plural",{"one":["Kontakt"],"other":["Kontakte"]}]," anzeigen"],\
"Фильтр: {kind}":["Filter: ",["kind"]],\
"Фильтры контактов":["Kontaktfilter"],\
"Найти компанию":["Unternehmen suchen"],\
"общих знакомых нет":["keine gemeinsamen Kontakte"],\
"Закрыть фильтры":["Filter schließen"],\
"Сортировка · {sortLabel}":["Sortierung · ",["sortLabel"]],\
"Имя, компания, должность":["Name, Unternehmen, Position"],\
"Поиск по контактам":["Kontakte durchsuchen"],\
"{count, plural, one {<num>#</num> человек, который нанимает} few {<num>#</num> человека, которые нанимают} many {<num>#</num> человек, которые нанимают} other {<num>#</num> человека, которые нанимают}}":[["count","plural",{"one":["<num>","#","</num> Person, die einstellt"],"other":["<num>","#","</num> Personen, die einstellen"]}]],\
"Загружаем контакты…":["Kontakte werden geladen …"],\
"Никого не нашли":["Niemand gefunden"],\
"Обновить из LinkedIn":["Von LinkedIn aktualisieren"],\
"Связей пока нет":["Noch keine Kontakte"],\
"Связи не загрузились":["Die Kontakte konnten nicht geladen werden"],\
"{label} · {count}":[["label"]," · ",["count"]],\
"Знакомы":["Sie kennen sich"],\
"не писали":["nicht angeschrieben"],\
"Не писали":["Nicht angeschrieben"],\
"Нет общих":["Niemand gemeinsam"],\
"ответил":["geantwortet"],\
"писали":["angeschrieben"],\
"Писали":["Angeschrieben"],\
"писали {value}":["angeschrieben ",["value"]],\
"Связь":["Verbindung"],\
"Сначала: компании из подборки":["Zuerst: Unternehmen aus Ihren Treffern"],\
"Сначала: по имени":["Zuerst: nach Name"],\
"Сначала: по последнему контакту":["Zuerst: nach letztem Kontakt"],\
"Через знакомого":["Über einen Bekannten"],\
" не подключён":[" nicht verbunden"],\
"Площадка":["Jobportal"],\
"Загружаем состояние поднятия":["Status wird geladen"],\
"Не получилось, попробуйте ещё раз":["Das hat nicht geklappt. Bitte versuchen Sie es erneut"],\
"Состояние поднятия не загрузилось":["Der Status konnte nicht geladen werden"],\
"Аналитика":["Analyse"],\
"Данных по резюме пока нет":["Noch keine Lebenslaufdaten"],\
"Загружаем hh.ru…":["hh.ru wird geladen …"],\
"Не удалось загрузить hh.ru":["hh.ru konnte nicht geladen werden"],\
"Откуда данные":["Woher die Daten stammen"],\
"hh.ru, список резюме, прочитан {read}.":["hh.ru, Lebenslaufliste, gelesen ",["read"],"."],\
"hh.ru, страница резюме «{title}», прочитана {read}.":["hh.ru, Lebenslaufseite „",["title"],"“, gelesen ",["read"],"."],\
"Подключение hh.ru и журнал действий OpenQareer.":["hh.ru-Verbindung und Aktivitätsprotokoll von OpenQareer."],\
"Поднятий сегодня":["Heute hochgeschoben"],\
"Последнее поднятие":["Zuletzt hochgeschoben"],\
"Профиль загружен с hh.ru":["Profil von hh.ru geladen"],\
"Резюме прочитаны":["Lebensläufe gelesen"],\
"Войдите в hh.ru заново":["Melden Sie sich erneut bei hh.ru an"],\
"Не поднято":["Nicht hochgeschoben"],\
"Не поднято: у этого резюме на hh.ru нет кнопки «Поднять в поиске»":["Nicht hochgeschoben: hh.ru zeigt für diesen Lebenslauf keine Schaltfläche zum Hochschieben"],\
"Не поднято: этого резюме нет в вашем списке на hh.ru":["Nicht hochgeschoben: Dieser Lebenslauf ist nicht in Ihrer Liste auf hh.ru"],\
"Пауза до {time}: hh.ru попросил капчу":["Pause bis ",["time"],": hh.ru verlangt ein Captcha"],\
"Резюме будет поднято":["Der Lebenslauf wird hochgeschoben"],\
"Резюме будет поднято · первое ≈ {time}":["Der Lebenslauf wird hochgeschoben · erstes ≈ ",["time"]],\
"Резюме будет поднято · следующее ≈ {time}":["Der Lebenslauf wird hochgeschoben · nächstes ≈ ",["time"]],\
"Резюме поднято · {time}":["Lebenslauf hochgeschoben · ",["time"]],\
"Резюме поднято · {time}, следующее ≈ {next}":["Lebenslauf hochgeschoben · ",["time"],", nächstes ≈ ",["next"]],\
"{name} ответил":[["name"]," hat geantwortet"],\
"Журнал LinkedIn":["LinkedIn-Protokoll"],\
"Загружаем журнал…":["Aktivitätsprotokoll wird geladen…"],\
"Написать {recipient}":[["recipient"]," schreiben"],\
"Не удалось загрузить журнал":["Aktivitätsprotokoll konnte nicht geladen werden"],\
"Событий LinkedIn пока нет":["Noch keine LinkedIn-Aktivität"],\
"platforms.journal.month":["Für den Monat"],\
"platforms.journal.replies":["Antworten"],\
"За {name}":["Für ",["name"]],\
"Комментарии":["Kommentare"],\
"Комментарий опубликован":["Kommentar veröffentlicht"],\
"Контакт ответил":["Ein Kontakt hat geantwortet"],\
"опубликован":["veröffentlicht"],\
"Пост опубликован":["Beitrag veröffentlicht"],\
"Посты":["Beiträge"],\
"убран":["entfernt"],\
"Убрано из очереди":["Aus der Warteschlange entfernt"],\
"Ссылка на пост, если есть":["Link zum Beitrag, falls vorhanden"],\
"Текст поста":["Beitragstext"],\
"Не удалось скопировать. Выделите текст и скопируйте вручную":["Kopieren nicht möglich. Markieren Sie den Text und kopieren Sie ihn manuell"],\
"Скопировать: {label}":["Kopieren: ",["label"]],\
"Не удалось сохранить":["Speichern nicht möglich"],\
"Сохранено":["Gespeichert"],\
"Сохраняем…":["Wird gespeichert…"],\
"Загружаем темы…":["Themen werden geladen…"],\
"Из вашего профиля":["Aus Ihrem Profil"],\
"Из ваших тем":["Aus Ihren Themen"],\
"Или своя тема":["Oder ein eigenes Thema"],\
"Например, итоги года на складе":["Zum Beispiel: Jahresrückblick aus dem Lager"],\
"Не удалось загрузить темы":["Themen konnten nicht geladen werden"],\
"О чём пост":["Worum es im Beitrag geht"],\
"Перейти на Max":["Zu Max wechseln"],\
"Подготовить черновик":["Entwurf vorbereiten"],\
"Темы для постов":["Themen für Beiträge"],\
"Ваши посты: осталось {remaining} из {limit} в этом месяце.":["Ihre Beiträge: noch ",["remaining"]," von ",["limit"]," in diesem Monat."],\
"О посте":["Zum Beitrag"],\
"Готовим тексты для «О себе» и опыта…":["Texte für „Über mich“ und „Erfahrung“ werden vorbereitet…"],\
"Загружаем LinkedIn…":["LinkedIn wird geladen…"],\
"Не удалось загрузить LinkedIn":["LinkedIn konnte nicht geladen werden"],\
"Ещё действия: комментарий {text}":["Weitere Aktionen: Kommentar ",["text"]],\
"Не перенеслось. Попробуйте ещё раз":["Verschieben fehlgeschlagen. Versuchen Sie es noch einmal"],\
"Не снялось с очереди. Попробуйте ещё раз":["Entfernen aus der Warteschlange fehlgeschlagen. Versuchen Sie es noch einmal"],\
"Перенести комментарий":["Kommentar verschieben"],\
"Снять с очереди":["Aus der Warteschlange nehmen"],\
"Укажите день и время в будущем":["Wählen Sie einen Tag und eine Uhrzeit in der Zukunft"],\
"linkedin.rhythm.from":["von"],\
"linkedin.rhythm.to":["bis"],\
"В день":["Pro Tag"],\
"Выберите хотя бы один день":["Wählen Sie mindestens einen Tag"],\
"Дни":["Tage"],\
"До какого времени":["Bis wann"],\
"Настроить ритм":["Rhythmus einrichten"],\
"Ритм не сохранился":["Rhythmus nicht gespeichert"],\
"Ритм публикации":["Veröffentlichungsrhythmus"],\
"С какого времени":["Ab wann"],\
"Варианты: {label}":["Versionen: ",["label"]],\
"Выполнено":["Erledigt"],\
"Выполнено: {label}":["Erledigt: ",["label"]],\
"Не получилось предложить другой вариант":["Es konnte keine andere Version vorgeschlagen werden"],\
"Ваш голос":["Ihre Stimme"],\
"Для кого пишете":["Für wen Sie schreiben"],\
"Добавить текст":["Text hinzufügen"],\
"Добавить тему":["Thema hinzufügen"],\
"Добавьте три своих текста":["Fügen Sie drei eigene Texte hinzu"],\
"Добавьте три своих текста, и посты будут звучать как вы":["Fügen Sie drei eigene Texte hinzu, und Ihre Beiträge klingen wie Sie"],\
"Загружаем стратегию…":["Strategie wird geladen…"],\
"К постам":["Zu den Beiträgen"],\
"Как часто публиковать":["Wie oft veröffentlichen"],\
"Название текста":["Titel des Textes"],\
"Не удалось загрузить стратегию":["Strategie konnte nicht geladen werden"],\
"Не удалось сохранить стратегию":["Strategie konnte nicht gespeichert werden"],\
"Не чаще одного поста в неделю: так мы бережём ваш аккаунт":["Höchstens ein Beitrag pro Woche: So schützen wir Ihr Konto"],\
"О чём писать":["Worüber schreiben"],\
"От 3 до 5 тем":["3 bis 5 Themen"],\
"Своя тема":["Eigenes Thema"],\
"Сохранить стратегию":["Strategie speichern"],\
"Стратегия":["Strategie"],\
"Стратегия сохранена":["Strategie gespeichert"],\
"Убрать тему: {topic}":["Thema entfernen: ",["topic"]],\
"Убрать: {title}":["Entfernen: ",["title"]],\
"Что это":["Art"],\
"linkedin.apply":["Anwenden"],\
"Вносим текст в LinkedIn, это займёт до минуты":["Der Text wird in LinkedIn eingetragen, das dauert bis zu einer Minute"],\
"Обновить импорт":["Import aktualisieren"],\
"Обновлено в LinkedIn":["In LinkedIn aktualisiert"],\
"Применить: {label}":["Anwenden: ",["label"]],\
"Ещё действия: комментарии":["Weitere Aktionen: Kommentare"],\
"Загружаем комментарии…":["Kommentare werden geladen…"],\
"Изменить темы":["Themen ändern"],\
"Не удалось загрузить комментарии":["Kommentare konnten nicht geladen werden"],\
"Новые посты":["Neue Beiträge"],\
"Новых постов нет":["Keine neuen Beiträge"],\
"Одобрить все":["Alle freigeben"],\
"Отправленные":["Gesendet"],\
"Подготовить комментарий":["Kommentar vorbereiten"],\
"Сегодня осталось {left} из {total}":["Heute noch ",["left"]," von ",["total"]],\
"Следующий: {when}":["Nächster: ",["when"]],\
"Варианты комментария":["Kommentarversionen"],\
"Готовим комментарий…":["Kommentar wird vorbereitet…"],\
"Добавить пост":["Beitrag hinzufügen"],\
"Комментарий к посту":["Kommentar zum Beitrag"],\
"Открыть в LinkedIn":["In LinkedIn öffnen"],\
"Черновик от ИИ":["KI-Entwurf"],\
"в очереди":["in der Warteschlange"],\
"Варианты поста":["Beitragsversionen"],\
"Загружаем посты…":["Beiträge werden geladen…"],\
"Настроить стратегию":["Strategie einrichten"],\
"Не публиковать":["Nicht veröffentlichen"],\
"Не удалось загрузить посты":["Beiträge konnten nicht geladen werden"],\
"Новый пост":["Neuer Beitrag"],\
"Одобрить и поставить в план":["Freigeben und einplanen"],\
"Поставили в план: {when}":["Eingeplant: ",["when"]],\
"Постов пока нет":["Noch keine Beiträge"],\
"скопирован":["kopiert"],\
"В импорте LinkedIn этого раздела нет":["Dieser Bereich fehlt im LinkedIn-Import"],\
"Все предложения выполнены":["Alle Vorschläge erledigt"],\
"Ещё {count, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"one":["#"," weitere Arbeitsstelle"],"other":["#"," weitere Arbeitsstellen"]}]],\
"Не удалось сохранить отметки":["Markierungen konnten nicht gespeichert werden"],\
"Отметить все выполненными":["Alle als erledigt markieren"],\
"Переписать с ИИ: {label} · осталось {left}":["Mit KI umschreiben: ",["label"]," · noch ",["left"]],\
"Подключите профиль, и мы предложим, что изменить в каждом разделе.":["Verbinden Sie Ihr Profil, dann schlagen wir Ihnen für jeden Bereich Änderungen vor."],\
"Подключить LinkedIn":["LinkedIn verbinden"],\
"В очереди":["In Warteschlange"],\
"В очереди пусто":["Die Warteschlange ist leer"],\
"Загружаем очередь…":["Warteschlange wird geladen…"],\
"Не удалось загрузить очередь":["Warteschlange konnte nicht geladen werden"],\
"Не удалось загрузить ещё":["Weitere konnten nicht geladen werden"],\
"Последний: {title}":["Zuletzt: ",["title"]],\
"Пост из ленты":["Beitrag aus dem Feed"],\
"Не удалось пропустить пост":["Beitrag konnte nicht übersprungen werden"],\
"Не удалось сохранить правку":["Änderung konnte nicht gespeichert werden"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Применить» ещё раз":["LinkedIn verlangt eine Überprüfung. Schließen Sie sie ab und klicken Sie erneut auf „Anwenden“"],\
"LinkedIn сейчас занят. Нажмите «Применить» ещё раз чуть позже":["LinkedIn ist gerade ausgelastet. Klicken Sie in einer Weile erneut auf „Anwenden“"],\
"В LinkedIn открыт другой профиль, не тот, что в вашем импорте":["In LinkedIn ist ein anderes Profil geöffnet als in Ihrem Import"],\
"В LinkedIn этот раздел уже другой. Импортируйте профиль заново":["Dieser Bereich hat sich in LinkedIn geändert. Importieren Sie das Profil erneut"],\
"Войдите в LinkedIn и нажмите «Применить» ещё раз":["Melden Sie sich bei LinkedIn an und klicken Sie erneut auf „Anwenden“"],\
"Закройте окно LinkedIn и нажмите «Применить» ещё раз":["Schließen Sie das LinkedIn-Fenster und klicken Sie erneut auf „Anwenden“"],\
"Изменений за сегодня достаточно. Продолжите позже":["Für heute sind genug Änderungen gemacht. Machen Sie später weiter"],\
"Не получилось внести текст. Скопируйте его и вставьте в LinkedIn":["Der Text konnte nicht eingetragen werden. Kopieren Sie ihn und fügen Sie ihn in LinkedIn ein"],\
"Не удалось убедиться, что текст сохранился. Проверьте раздел в LinkedIn":["Es konnte nicht bestätigt werden, dass der Text gespeichert wurde. Prüfen Sie den Bereich in LinkedIn"],\
"После проверки LinkedIn подождите до завтра или вставьте текст сами":["Warten Sie nach der LinkedIn-Überprüfung bis morgen oder fügen Sie den Text selbst ein"],\
"Текст длиннее, чем принимает LinkedIn":["Der Text ist länger, als LinkedIn zulässt"],\
"{count, plural, one {# пост} few {# поста} many {# постов} other {# поста}}":[["count","plural",{"one":["#"," Beitrag"],"other":["#"," Beiträge"]}]],\
"Не удалось завершить действие":["Die Aktion konnte nicht abgeschlossen werden"],\
"Заголовок":["Überschrift"],\
"Изменить {pending, plural, one {# раздел} few {# раздела} many {# разделов} other {# раздела}} из {total}":[["pending","plural",{"one":["#"," Bereich"],"other":["#"," Bereiche"]}]," von ",["total"]," ändern"],\
"Курсы и сертификаты":["Kurse und Zertifikate"],\
"Образование":["Ausbildung"],\
"Предложений пока нет":["Noch keine Vorschläge"],\
"Языки":["Sprachen"],\
"«С» должно быть раньше «до»":["„von“ muss vor „bis“ liegen"],\
"{weekday}, {date}, в {time}":[["weekday"],", ",["date"],", um ",["time"]],\
"Время — в виде 09:00":["Geben Sie die Uhrzeit im Format 09:00 ein"],\
"Вс":["So"],\
"Вт":["Di"],\
"завтра в {time}":["morgen um ",["time"]],\
"Завтра, {time}":["Morgen, ",["time"]],\
"Пн":["Mo"],\
"Пт":["Fr"],\
"Сб":["Sa"],\
"сегодня в {time}":["heute um ",["time"]],\
"Ср":["Mi"],\
"Чт":["Do"],\
"Выберите от {min} до {max} тем":["Wählen Sie ",["min"]," bis ",["max"]," Themen"],\
"Не всё поставлено в очередь: {reasons}":["Nicht alles wurde eingeplant: ",["reasons"]],\
"Не удалось одобрить. Попробуйте ещё раз":["Freigabe fehlgeschlagen. Versuchen Sie es noch einmal"],\
"нет свободного слота ритма":["kein freier Platz im Rhythmus"],\
"уже в очереди":["bereits in der Warteschlange"],\
"уже опубликован":["bereits veröffentlicht"],\
"черновик не найден":["Entwurf nicht gefunden"],\
"Черновик не получился":["Entwurf konnte nicht erstellt werden"],\
"не больше {count, plural, =1 {# поста} other {# постов}} в неделю":["höchstens ",["count","plural",{"one":["#"," Beitrag"],"other":["#"," Beiträge"]}]," pro Woche"],\
"form.cancel":["Abbrechen"],\
"Изменить: О себе":["Bearbeiten: Über mich"],\
"Напишите хотя бы одну строку.":["Schreiben Sie mindestens eine Zeile."],\
"Не удалось отменить правку":["Die Änderung konnte nicht rückgängig gemacht werden"],\
"Не удалось сохранить. Нажмите ещё раз.":["Speichern nicht möglich. Wählen Sie es erneut."],\
"Правка отменена":["Änderung rückgängig gemacht"],\
"Правка: О себе":["Bearbeiten: Über mich"],\
"Где вы ищете работу?":["Wo suchen Sie Arbeit?"],\
"Город не сохранился":["Die Stadt wurde nicht gespeichert"],\
"Изменить город":["Stadt ändern"],\
"Указать город":["Stadt hinzufügen"],\
"{vacancies, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["vacancies","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]],\
"Связи по компаниям":["Kontakte nach Unternehmen"],\
"1 круг: вы знакомы. 2 круг: вас может представить общий знакомый":["Kontakt 1. Grades: Sie kennen sich. Kontakt 2. Grades: Ein gemeinsamer Bekannter kann Sie vorstellen"],\
"Загружаем связи":["Kontakte werden geladen"],\
"Имя или компания":["Name oder Unternehmen"],\
"Не удалось загрузить ещё связи.":["Weitere Kontakte konnten nicht geladen werden."],\
"Не удалось загрузить связи.":["Kontakte konnten nicht geladen werden."],\
"Поиск по связям":["Kontakte durchsuchen"],\
"Показать ещё {count} · осталось":[["count"]," weitere anzeigen · übrig:"],\
"Только компании из подборки":["Nur Unternehmen aus Ihren Treffern"],\
"Масштаб":["Zoom"],\
"Фото профиля, обрезка кругом":["Profilfoto, rund zugeschnitten"],\
"Доход сейчас, {currency} в месяц на руки":["Aktuelles Einkommen, ",["currency"]," pro Monat netto"],\
"Только число":["Nur Zahlen"],\
"Готовые резюме":["Ihre Lebensläufe"],\
"Ещё {more}":[["more"]," weitere"],\
"Открыть: {title}":["Öffnen: ",["title"]],\
"Откуда опыт":["Woher Ihre Erfahrung stammt"],\
"перенесено":["importiert"],\
"Под вакансии · {total}":["Angepasst · ",["total"]],\
"Подключить: {title}":["Verbinden: ",["title"]],\
"прочитан":["gelesen"],\
"Резюме под вакансии не загрузились":["Angepasste Lebensläufe nicht geladen"],\
"Улучшить с ИИ-консультантом":["Mit dem KI-Coach verbessern"],\
"Файл резюме":["Lebenslaufdatei"],\
"Город не указан":["Keine Stadt angegeben"],\
"Город, где живёте":["Stadt, in der Sie wohnen"],\
"Живу в <b>{city}</b>":["Wohnort: <b>",["city"],"</b>"],\
"Сохранить город":["Stadt speichern"],\
"Направление":["Fachrichtung"],\
"Образование не сохранилось.":["Der Ausbildungseintrag wurde nicht gespeichert."],\
"Правка образования":["Ausbildung bearbeiten"],\
"Сохранить образование":["Ausbildung speichern"],\
"Учебное заведение":["Schule oder Hochschule"],\
"PDF или DOCX, до 10 МБ":["PDF oder DOCX, bis 10 MB"],\
"Добавьте опыт, чтобы увидеть, кем вы можете работать":["Fügen Sie Ihre Erfahrung hinzu, um zu sehen, als was Sie arbeiten könnten"],\
"Импортировать из hh.ru":["Von hh.ru importieren"],\
"Импортировать из LinkedIn":["Von LinkedIn importieren"],\
"По опыту покажем подходящие роли, зарплаты и вакансии.":["Danach zeigen wir passende Rollen, Gehälter und Stellen."],\
"Проверить записи":["Einträge prüfen"],\
"Расскажу сам":["Ich beschreibe es selbst"],\
"Добавить место работы":["Arbeitsstelle hinzufügen"],\
"Изменить запись: {place}":["Eintrag bearbeiten: ",["place"]],\
"Не указан размер команды":["Keine Teamgröße angegeben"],\
"Стек:":["Stack:"],\
"Такой записи в профиле нет":["Dieser Eintrag steht nicht in Ihrem Profil"],\
"Ваши результаты появятся в резюме и письмах: работодатель сразу увидит, чем вы сильны.":["Ihre Ergebnisse erscheinen in Lebenslauf und Anschreiben, sodass Arbeitgeber Ihre Stärken sofort sehen."],\
"Изменить фото":["Foto ändern"],\
"Имя не указано":["Kein Name angegeben"],\
"Ищу работу как":["Ich suche Arbeit als"],\
"Расскажите, чего вы добились на работе":["Erzählen Sie, was Sie bei der Arbeit erreicht haben"],\
"Роли не выбраны":["Keine Rollen gewählt"],\
"Сменить статус":["Status ändern"],\
"{current} ₽ в месяц":[["current"]," ₽ pro Monat"],\
"Видите только вы.":["Nur Sie sehen das."],\
"видно только вам":["nur für Sie sichtbar"],\
"Доход сейчас, {currency} в месяц":["Aktuelles Einkommen, ",["currency"]," pro Monat"],\
"Место работы не сохранилось.":["Die Arbeitsstelle wurde nicht gespeichert."],\
"Место работы сохранено":["Arbeitsstelle gespeichert"],\
"Новое место работы":["Neue Arbeitsstelle"],\
"Правка: {title}":["Bearbeiten: ",["title"]],\
"Сохранить место работы":["Arbeitsstelle speichern"],\
"Добавить:":["Hinzufügen:"],\
"Изменить: {title}":["Bearbeiten: ",["title"]],\
"Навык не сохранился":["Die Fähigkeit wurde nicht gespeichert"],\
"Награды и публикации":["Auszeichnungen und Veröffentlichungen"],\
"Например, Primavera":["Zum Beispiel: Primavera"],\
"Новый навык":["Neue Fähigkeit"],\
"Организации и волонтёрство":["Organisationen und Ehrenamt"],\
"Остальное в резюме":["Alles Weitere in Ihrem Lebenslauf"],\
"Рекомендации":["Empfehlungen"],\
"Ещё учусь здесь":["Ich studiere hier noch"],\
"Загружаем запись":["Eintrag wird geladen"],\
"Начало":["Beginn"],\
"Не удалось загрузить запись.":["Der Eintrag konnte nicht geladen werden."],\
"Окончание":["Ende"],\
"Период учёбы":["Zeitraum des Studiums"],\
"Место работы возвращено":["Arbeitsstelle wiederhergestellt"],\
"Место работы удалено":["Arbeitsstelle gelöscht"],\
"Не удалось вернуть место работы":["Die Arbeitsstelle konnte nicht wiederhergestellt werden"],\
"Не удалось удалить. Нажмите ещё раз.":["Löschen nicht möglich. Wählen Sie es erneut."],\
"Удалить место работы":["Arbeitsstelle löschen"],\
"Правка места работы":["Arbeitsstelle bearbeiten"],\
"Добавить навык":["Fähigkeit hinzufügen"],\
"Добавить систему или инструмент":["System oder Tool hinzufügen"],\
"Ещё работаю здесь":["Ich arbeite hier noch"],\
"Офис":["Vor Ort"],\
"Период работы":["Beschäftigungszeitraum"],\
"Системы и инструменты":["Systeme und Tools"],\
"Убрать: {skill}":["Entfernen: ",["skill"]],\
"Например: план продаж 112 %":["Zum Beispiel: 112 % des Verkaufsziels"],\
"Результаты":["Ergebnisse"],\
"Что делали":["Was Sie getan haben"],\
"Вернуть: {what}, {day}":["Wiederherstellen: ",["what"],", ",["day"]],\
"Загружаем историю":["Verlauf wird geladen"],\
"История":["Verlauf"],\
"Как ведётся история":["So funktioniert der Verlauf"],\
"Не удалось загрузить ещё правки.":["Weitere Änderungen konnten nicht geladen werden."],\
"Не удалось загрузить историю.":["Der Verlauf konnte nicht geladen werden."],\
"Отменено":["Rückgängig gemacht"],\
"Отменить: {what}, {day}":["Rückgängig: ",["what"],", ",["day"]],\
"Показать ещё {value}":[["value"]," weitere anzeigen"],\
"Правок пока нет":["Noch keine Änderungen"],\
"С 2 ноября. Каждая правка профиля записывается с датой. Правки ИИ-консультанта попадают в профиль только после вашего «Верно». «Отменить» возвращает прежнее значение и тоже попадает в историю.":["Seit dem 2. November. Jede Profiländerung wird mit Datum gespeichert. Änderungen des KI-Coachs kommen erst in Ihr Profil, wenn Sie „Stimmt“ wählen. „Rückgängig“ stellt den früheren Wert wieder her und wird ebenfalls im Verlauf gespeichert."],\
"стало":["danach"],\
"Например: 440 000":["Zum Beispiel: 440.000"],\
"Месяц":["Monat"],\
"сейчас":["heute"],\
"Фото в резюме":["Foto im Lebenslauf"],\
"JPEG или PNG, до 5 МБ":["JPEG oder PNG, bis 5 MB"],\
"Взять из LinkedIn":["LinkedIn-Foto verwenden"],\
"Готовим фото…":["Foto wird vorbereitet…"],\
"Загружаем фото":["Foto wird geladen"],\
"Загрузить другое":["Anderes hochladen"],\
"Загрузить фото":["Foto hochladen"],\
"Не удалось загрузить профиль.":["Ihr Profil konnte nicht geladen werden."],\
"Передвиньте фото, чтобы лицо было в круге":["Verschieben Sie das Foto, sodass Ihr Gesicht im Kreis liegt"],\
"Сначала добавьте в профиль опыт":["Fügen Sie Ihrem Profil zuerst Berufserfahrung hinzu"],\
"Сохранить фото":["Foto speichern"],\
"Убрать фото":["Foto entfernen"],\
"«{employer}»":[["employer"]],\
"Образование · {count}":["Ausbildung · ",["count"]],\
"Например: продакт-менеджер":["Zum Beispiel: Product Manager"],\
"Новая профессия":["Neuer Beruf"],\
"Ещё можно добавить:":["Sie können auch hinzufügen:"],\
"Добавьте опыт":["Fügen Sie Ihre Erfahrung hinzu"],\
"Изменить навыки":["Kenntnisse bearbeiten"],\
"Стек: {stack}":["Stack: ",["stack"]],\
"Файл резюме прочитан: как мы прочитали":["Ihre Lebenslaufdatei wurde gelesen: so haben wir sie gelesen"],\
"Сменить статус: {title}":["Status ändern: ",["title"]],\
"Загружаем профиль":["Profil wird geladen"],\
"Загружаем профиль…":["Profil wird geladen…"],\
"Профиль не загрузился":["Ihr Profil wurde nicht geladen"],\
"Ещё {count, plural, one {# запись} few {# записи} many {# записей} other {# записи}}":[["count","plural",{"one":["#"," weiterer Eintrag"],"other":["#"," weitere Einträge"]}]],\
"Править: {title}":["Bearbeiten: ",["title"]],\
"Уровень: {level}":["Stufe: ",["level"]],\
"Добавить проект":["Projekt hinzufügen"],\
"Новый проект":["Neues Projekt"],\
"Правка проекта":["Projekt bearbeiten"],\
"Сохранить проект":["Projekt speichern"],\
"Удалить проект":["Projekt löschen"],\
"Компания или заказчик":["Unternehmen oder Auftraggeber"],\
"Период проекта":["Projektzeitraum"],\
"Проект идёт сейчас":["Projekt läuft noch"],\
"Что сделали":["Was Sie getan haben"],\
" в «{employer}»":[" bei ",["employer"]],\
"question.answer":["Antworten"],\
"Вопросов о профиле сейчас нет":["Im Moment keine Fragen zu Ihrem Profil"],\
"Загружаем вопрос":["Frage wird geladen"],\
"Записано: команда{place} — {team}":["Gespeichert: Team",["place"],", ",["team"]],\
"Не удалось загрузить вопрос.":["Die Frage konnte nicht geladen werden."],\
"Не хочу указывать":["Möchte ich nicht angeben"],\
"примерно, например 9":["ungefähr, zum Beispiel 9"],\
"Уточнение профиля: один вопрос":["Profildetails: eine Frage"],\
"В профиле уже {places, plural, one {# место работы, оно останется} few {# места работы, они останутся} many {# мест работы, они останутся} other {# места работы, они останутся}}. Из конструктора добавим новое и обновим совпавшее.":["Ihr Profil enthält bereits ",["places","plural",{"one":["#"," Arbeitsstelle, sie bleibt erhalten"],"other":["#"," Arbeitsstellen, sie bleiben erhalten"]}],". Aus dem Editor fügen wir Neues hinzu und aktualisieren Übereinstimmendes."],\
"В профиле уже {places, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}.":["Ihr Profil enthält bereits ",["places","plural",{"one":["#"," Arbeitsstelle"],"other":["#"," Arbeitsstellen"]}],"."],\
"Данные профиля останутся. Из конструктора добавим новое и обновим совпавшее.":["Ihre Profildaten bleiben erhalten. Aus dem Editor fügen wir Neues hinzu und aktualisieren Übereinstimmendes."],\
"Дополнить профиль":["Profil ergänzen"],\
"Дополнить профиль?":["Ihr Profil ergänzen?"],\
"Заменить профиль":["Profil ersetzen"],\
"Заменить профиль данными из файла?":["Ihr Profil durch die Daten aus der Datei ersetzen?"],\
"Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.":["Wir übernehmen die Arbeitsstellen und Fähigkeiten aus der Datei. Ihre manuellen Änderungen werden ersetzt."],\
"Дальше":["Weiter"],\
"Исправить: {name}":["Korrigieren: ",["name"]],\
"Мест работы пока нет":["Noch keine Arbeitsstellen"],\
"Не удалось загрузить записи.":["Die Einträge konnten nicht geladen werden."],\
"Не удалось подтвердить записи.":["Die Einträge konnten nicht bestätigt werden."],\
"Не удалось подтвердить запись.":["Der Eintrag konnte nicht bestätigt werden."],\
"не указаны":["nicht angegeben"],\
"Подтверждено":["Bestätigt"],\
"Так мы прочитали ваш профиль — всё верно?":["So haben wir Ihr Profil gelesen. Stimmt alles?"],\
"{line}: изменить языки резюме «{title}»":[["line"],": Sprachen des Lebenslaufs „",["title"],"“ ändern"],\
"Языки в резюме":["Sprachen im Lebenslauf"],\
"Языки не сохранились. Повторите.":["Die Sprachen wurden nicht gespeichert. Versuchen Sie es erneut."],\
"Открыть резюме «{title}»":["Lebenslauf „",["title"],"“ öffnen"],\
"Скачать резюме «{title}»":["Lebenslauf „",["title"],"“ herunterladen"],\
"{count, plural, one {# страница} few {# страницы} many {# страниц} other {# страницы}}":[["count","plural",{"one":["#"," Seite"],"other":["#"," Seiten"]}]],\
"Навык":["Fähigkeit"],\
"Например, Terraform":["Zum Beispiel: Terraform"],\
"Навык не удалился":["Die Fähigkeit wurde nicht entfernt"],\
"Убрать навык: {name}":["Fähigkeit entfernen: ",["name"]],\
"Загружаем источники":["Quellen werden geladen"],\
"Заполнить":["Ausfüllen"],\
"Заполнить вручную":["Manuell ausfüllen"],\
"Начать разговор":["Gespräch beginnen"],\
"Обновить {title}":[["title"]," aktualisieren"],\
"Откуда взять опыт":["Erfahrung importieren"],\
"Рассказать ИИ-консультанту":["Dem KI-Coach erzählen"],\
"Резюме прочитано":["Ihr Lebenslauf wurde gelesen"],\
"Читаем резюме…":["Ihr Lebenslauf wird gelesen…"],\
"Ваш статус видите только вы":["Nur Sie sehen Ihren Status"],\
"До выхода: план в «Дневнике»":["Bis zum Start: ein Plan im Tagebuch"],\
"До конца дня можно вернуть прежний статус на «Сегодня»":["Bis zum Ende des Tages können Sie Ihren vorherigen Status unter „Heute“ wiederherstellen"],\
"Загружаем статус":["Status wird geladen"],\
"История изменений":["Änderungsverlauf"],\
"История статуса":["Statusverlauf"],\
"Кто видит статус: ваш статус видите только вы":["Wer Ihren Status sieht: nur Sie"],\
"Можно сразу":["Sofort möglich"],\
"Не удалось загрузить статус.":["Ihr Status konnte nicht geladen werden."],\
"Не удалось показать, что изменится.":["Was sich ändert, konnte nicht angezeigt werden."],\
"Останется":["Bleibt"],\
"Подстроим «Сегодня» и «Карьеру» под вашу задачу":["Wir passen „Heute“ und „Karriere“ an Ihr Ziel an"],\
"Появится на «Сегодня»":["Erscheint unter „Heute“"],\
"Сменить статус и поставить паузу":["Status ändern und pausieren"],\
"Статус не сохранился":["Der Status wurde nicht gespeichert"],\
"Статус поиска":["Status der Jobsuche"],\
"Считаем, что изменится":["Wir berechnen, was sich ändert"],\
"Текущий":["Aktuell"],\
"Уйдёт":["Fällt weg"],\
"Что изменится":["Was sich ändert"],\
"resume.publications":["Veröffentlichungen"],\
"Водительские права":["Führerscheine"],\
"Волонтёрство":["Ehrenamt"],\
"Награды":["Auszeichnungen"],\
"Организации":["Organisationen"],\
"Патенты":["Patente"],\
"Публикации и выступления":["Veröffentlichungen und Vorträge"],\
"{connections, plural, one {# связь} few {# связи} many {# связей} other {# связи}}":[["connections","plural",{"one":["#"," Verbindung"],"other":["#"," Verbindungen"]}]],\
"{total} · {companies, plural, one {# в компании} few {# в компаниях} many {# в компаниях} other {# в компаниях}} из подборки":[["total"]," · ",["companies","plural",{"one":["#"," in einem Unternehmen"],"other":["#"," in Unternehmen"]}]," aus Ihren Treffern"],\
"Знакомые есть в {companies, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компаниях}} из подборки":["Sie kennen Personen bei ",["companies","plural",{"one":["#"," Unternehmen"],"other":["#"," Unternehmen"]}]," aus Ihren Treffern"],\
"Связи ещё не подключены":["Noch keine Kontakte hinzugefügt"],\
"{years, plural, one {# год} few {# года} many {# лет} other {# года}}":[["years","plural",{"one":["#"," Jahr"],"other":["#"," Jahre"]}]],\
"базовый":["Grundkenntnisse"],\
"выше среднего":["gehoben"],\
"Живу в {city}":["Wohnort: ",["city"]],\
"начальный":["Anfänger"],\
"продвинутый":["fortgeschritten"],\
"свободный":["fließend"],\
"сегодня":["heute"],\
"средний":["mittel"],\
"Окончание раньше начала":["Das Ende liegt vor dem Beginn"],\
"Укажите учебное заведение":["Geben Sie die Schule oder Hochschule ein"],\
"Должность не указана":["Keine Berufsbezeichnung"],\
"Не длиннее 1000 знаков, сейчас {count}":["Höchstens 1.000 Zeichen, jetzt ",["count"]],\
"Нет в справочнике — выберите из списка":["Nicht in unserer Liste. Wählen Sie einen Eintrag aus der Liste"],\
"Укажите начало":["Geben Sie den Beginn ein"],\
"{total, plural, one {# правка профиля} few {# правки профиля} many {# правок профиля} other {# правки профиля}}":[["total","plural",{"one":["#"," Profiländerung"],"other":["#"," Profiländerungen"]}]],\
"Дата неизвестна":["Datum unbekannt"],\
"{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}":[["count","plural",{"one":["#"," Ergebnis"],"other":["#"," Ergebnisse"]}]],\
"{count, plural, one {убрана # запись} few {убраны # записи} many {убрано # записей} other {убрано # записи}}":[["count","plural",{"one":["#"," Eintrag entfernt"],"other":["#"," Einträge entfernt"]}]],\
"инструменты {text}":["Tools: ",["text"]],\
"команда {team}":["Team: ",["team"]],\
"новое место":["neue Stelle"],\
"новый текст":["neuer Text"],\
"Сколько человек было в команде в «{employer}»?":["Wie viele Personen waren in Ihrem Team bei ",["employer"],"?"],\
"Сколько человек было в команде на месте «{title}»?":["Wie viele Personen waren in Ihrem Team als ",["title"],"?"],\
"Сколько человек было в команде на месте «без названия»?":["Wie viele Personen waren in Ihrem Team in der Stelle ohne Titel?"],\
"или":["oder"],\
"от {salary} на руки":["ab ",["salary"]," netto"],\
"{value} ₽ на руки":[["value"]," ₽ netto"],\
"{names} и {last}":[["names"]," und ",["last"]],\
"{teamSize, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["teamSize","plural",{"one":["#"," Person"],"other":["#"," Personen"]}]],\
"Команда {team}":["Team von ",["team"]],\
"Назовите проект":["Geben Sie dem Projekt einen Namen"],\
"Укажите ссылку, которая начинается с https://":["Geben Sie einen Link ein, der mit https:// beginnt"],\
"Не удалось прочитать резюме.":["Der Lebenslauf konnte nicht gelesen werden."],\
"с {from}":["seit ",["from"]],\
"Не удалось взять фото из LinkedIn.":["Das Foto konnte nicht von LinkedIn übernommen werden."],\
"Не удалось загрузить фото.":["Das Foto konnte nicht geladen werden."],\
"Не удалось открыть фото.":["Das Foto konnte nicht geöffnet werden."],\
"Не удалось сохранить «Фото в резюме».":["„Foto im Lebenslauf“ konnte nicht gespeichert werden."],\
"Не удалось убрать фото.":["Das Foto konnte nicht entfernt werden."],\
"Фото обновлено":["Foto aktualisiert"],\
"Фото убрано":["Foto entfernt"],\
"Проект добавлен":["Projekt hinzugefügt"],\
"Проект не сохранился.":["Das Projekt wurde nicht gespeichert."],\
"Проект удалён":["Projekt gelöscht"],\
"Не удалось вернуть правку.":["Die Änderung konnte nicht wiederhergestellt werden."],\
"Не удалось отменить правку.":["Die Änderung konnte nicht rückgängig gemacht werden."],\
"{total, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} за месяц по этим ролям":[["total","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," für diese Rollen im letzten Monat"],\
"не указано":["nicht angegeben"],\
"новый навык":["neue Fähigkeit"],\
"отменено":["rückgängig gemacht"],\
"Всё":["Alle"],\
"Действий пока нет":["Noch keine Aktivitäten"],\
"Не удалось загрузить ещё.":["Weitere konnten nicht geladen werden."],\
"Показать ещё {pageSize}":[["pageSize"]," weitere anzeigen"],\
"Правки профиля":["Profiländerungen"],\
"Что показать":["Was angezeigt wird"],\
"Что сделал OpenQareer":["Von OpenQareer erledigt"],\
"{actions, plural, one {# действие} few {# действия} many {# действий} other {# действия}}":[["actions","plural",{"one":["#"," Aktion"],"other":["#"," Aktionen"]}]],\
"{edits, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["edits","plural",{"one":["#"," Änderung"],"other":["#"," Änderungen"]}]],\
"Сегодня, {name}":["Heute, ",["name"]],\
"autoApply.keepRunning":["Weiterlaufen lassen"],\
"Не получилось возобновить автоотклики":["Auto-Bewerbungen konnten nicht fortgesetzt werden"],\
"Не получилось поставить на паузу":["Pausieren hat nicht geklappt"],\
"Подтвердите резюме на hh.ru в приложении OpenQareer":["Bestätigen Sie Ihren hh.ru-Lebenslauf in der OpenQareer-App"],\
"Поставить на паузу":["Pausieren"],\
"{sent} сегодня из {limit}":[["sent"]," von ",["limit"]," heute"],\
"Автоотклики не загрузились.":["Auto-Bewerbungen wurden nicht geladen."],\
"Настройки автооткликов сохранены":["Einstellungen der Auto-Bewerbungen gespeichert"],\
"Не получилось переключить автоотклики.":["Die Auto-Bewerbungen konnten nicht umgeschaltet werden."],\
"Автоотклики на Max":["Auto-Bewerbungen mit Max"],\
"Выберите хотя бы одну площадку.":["Wählen Sie mindestens ein Jobportal."],\
"Дата паузы — с завтрашнего дня и не дальше года.":["Die Pause kann frühestens morgen und spätestens in einem Jahr enden."],\
"Лимит в день":["Tageslimit"],\
"Лимит в день — от {min} до {max}.":["Das Tageslimit liegt zwischen ",["min"]," und ",["max"],"."],\
"необязательно":["optional"],\
"Оставьте хотя бы одну роль.":["Behalten Sie mindestens eine Rolle."],\
"Отметьте согласие, чтобы включить автоотклики.":["Setzen Sie das Häkchen bei der Einwilligung, um Auto-Bewerbungen einzuschalten."],\
"Отправлять сразу":["Sofort senden"],\
"Пауза до":["Pause bis"],\
"Площадки":["Jobportale"],\
"Разрешаю готовить отклики, отправлять их после моего одобрения и присылать уведомления":["Ich erlaube openqareer, Bewerbungen vorzubereiten, nach meiner Freigabe zu senden und mir Benachrichtigungen zu schicken"],\
"Разрешаю готовить отклики, отправлять подходящие без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов, и присылать уведомления":["Ich erlaube openqareer, Bewerbungen vorzubereiten, passende ohne einzelne Freigabe zu senden, im Rahmen der gewählten Regeln und der Tariflimits, und mir Benachrichtigungen zu schicken"],\
"Разрешаю отправлять подходящие отклики без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов":["Ich erlaube openqareer, passende Bewerbungen ohne einzelne Freigabe zu senden, im Rahmen der gewählten Regeln und der Tariflimits"],\
"Сначала мне на одобрение":["Zuerst mir zur Freigabe"],\
"Вы:":["Sie:"],\
"Открыть сообщение":["Nachricht öffnen"],\
"Отправить ещё раз":["Erneut senden"],\
"Отправленные ответы":["Gesendete Antworten"],\
"Переписка":["Nachrichten"],\
"Переписка не загрузилась.":["Die Nachrichten wurden nicht geladen."],\
"Подключите площадку этой вакансии, чтобы читать и отвечать здесь.":["Verbinden Sie das Jobportal dieser Stelle, um hier zu lesen und zu antworten."],\
"Пока вы не открыли сообщение, работодатель не видит, что оно прочитано.":["Solange Sie die Nachricht nicht öffnen, sieht der Arbeitgeber sie nicht als gelesen."],\
"Работодатель закрыл переписку.":["Der Arbeitgeber hat die Unterhaltung geschlossen."],\
"Работодатель:":["Arbeitgeber:"],\
"Сообщение не открылось.":["Die Nachricht konnte nicht geöffnet werden."],\
"Сообщений пока нет.":["Noch keine Nachrichten."],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["all","plural",{"one":["#"," Unternehmen"],"other":["#"," Unternehmen"]}]],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}, в {fresh} есть новые вакансии":[["all","plural",{"one":["#"," Unternehmen"],"other":["#"," Unternehmen"]}],", bei ",["fresh"]," mit neuen Stellen"],\
"{count, plural, one {# знакомый} few {# знакомых} many {# знакомых} other {# знакомых}}":[["count","plural",{"one":["#"," Kontakt"],"other":["#"," Kontakte"]}]],\
"{name} добавлена в список":[["name"]," zur Liste hinzugefügt"],\
"Вакансии на {date}. Новые появились за последние 7 дней":["Stellen Stand ",["date"],". Neue kamen in den letzten 7 Tagen dazu"],\
"Введите название компании.":["Geben Sie einen Firmennamen ein."],\
"Добавить компанию":["Unternehmen hinzufügen"],\
"жду вакансию":["warte auf Stelle"],\
"Жду вакансию":["Warte auf Stelle"],\
"знакомых нет":["keine Kontakte"],\
"ищу связи":["Kontakte suchen"],\
"Ищу связи":["Kontakte suchen"],\
"Компании не загрузились.":["Die Unternehmen wurden nicht geladen."],\
"Компаний пока нет":["Noch keine Unternehmen"],\
"Найти связи":["Kontakte finden"],\
"Например, Северсталь":["Zum Beispiel: Siemens"],\
"Не получилось добавить. Повторите.":["Hinzufügen nicht möglich. Versuchen Sie es erneut."],\
"Не получилось загрузить ещё. Повторите.":["Weitere konnten nicht geladen werden. Versuchen Sie es erneut."],\
"нет вакансий":["keine Stellen"],\
"новые вакансии":["neue Stellen"],\
"Новые вакансии в {fresh, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компании}}":["Neue Stellen bei ",["fresh","plural",{"one":["#"," Unternehmen"],"other":["#"," Unternehmen"]}]],\
"Отклики не загрузились.":["Die Bewerbungen wurden nicht geladen."],\
"Проверить письмо":["Anschreiben prüfen"],\
"С таким статусом компаний нет":["Keine Unternehmen mit diesem Status"],\
"хочу":["Wunsch"],\
"Число вакансий появится, когда подборка догрузится.":["Die Zahl der Stellen erscheint, sobald Ihre Treffer geladen sind."],\
"Подпись у галочки: {label}":["Text am Häkchen: ",["label"]],\
"Политика работодателя":["Richtlinie des Arbeitgebers"],\
"«{name}» и вся его история исчезнут навсегда.":["„",["name"],"“ und der gesamte Verlauf werden endgültig gelöscht."],\
"Не получилось удалить. Повторите.":["Löschen fehlgeschlagen. Versuchen Sie es erneut."],\
"Удалить отклик?":["Bewerbung löschen?"],\
"Вам есть 18 лет?":["Sind Sie mindestens 18 Jahre alt?"],\
"Можно присылать вам SMS об отклике?":["Darf man Ihnen SMS zu Ihrer Bewerbung schicken?"],\
"Можно проверить вашу биографию и запросить отзыв у прежних работодателей?":["Darf man Ihren Werdegang prüfen und frühere Arbeitgeber um Referenzen bitten?"],\
"Ответы для форм работодателей":["Antworten für Arbeitgeberformulare"],\
"Принимаете правила компании и неразглашение на время отбора?":["Akzeptieren Sie die Unternehmensregeln und Vertraulichkeit während des Auswahlverfahrens?"],\
"Согласны решать споры с работодателем в арбитраже, а не в суде?":["Stimmen Sie zu, Streitigkeiten mit dem Arbeitgeber vor einem Schiedsgericht statt vor Gericht zu klären?"],\
"{count, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}: что поправить":[["count","plural",{"one":["#"," Absage"],"other":["#"," Absagen"]}],": was zu verbessern ist"],\
"{offer, plural, one {Оффер} few {Оффера} many {Офферов} other {Оффера}}":[["offer","plural",{"one":["Angebot"],"other":["Angebote"]}]],\
"Автоотклики считаются отдельно: в эти числа не входят {sent, plural, one {# автоотклик} few {# автоотклика} many {# автооткликов} other {# автоотклика}} и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} на них.":["Auto-Bewerbungen werden getrennt gezählt. In diesen Zahlen fehlen ",["sent","plural",{"one":["#"," Auto-Bewerbung"],"other":["#"," Auto-Bewerbungen"]}]," und ",["answers","plural",{"one":["#"," Antwort"],"other":["#"," Antworten"]}]," darauf."],\
"Инт.":["Int."],\
"Напомнить {count, plural, one {# компании} few {# компаниям} many {# компаниям} other {# компании}}":[["count","plural",{"one":["#"," Unternehmen"],"other":["#"," Unternehmen"]}]," erinnern"],\
"Отв.":["Antw."],\
"Отклики в цифрах":["Bewerbungen in Zahlen"],\
"Отклики по площадкам":["Bewerbungen nach Jobportal"],\
"Отпр.":["Ges."],\
"По площадкам":["Nach Jobportal"],\
"Разобрать отказы":["Absagen auswerten"],\
"Что не входит в числа":["Was in den Zahlen fehlt"],\
"Другой способ":["Anderer Weg"],\
"Подготовиться к интервью":["Auf das Interview vorbereiten"],\
"Открываем…":["Wird geöffnet…"],\
"{count, plural, one {Под правило подходит # вакансия} few {Под правило подходят # вакансии} many {Под правило подходит # вакансий} other {Под правило подходит # вакансии}}":[["count","plural",{"one":["#"," Stelle passt zu Ihrer Regel"],"other":["#"," Stellen passen zu Ihrer Regel"]}]],\
"Добавить отклик":["Bewerbung hinzufügen"],\
"Добавить отклик вручную":["Bewerbung manuell hinzufügen"],\
"Откликов пока нет":["Noch keine Bewerbungen"],\
"Отправленных откликов пока нет":["Noch keine Bewerbungen gesendet"],\
"Подобрать вакансии":["Stellen finden"],\
"{company} · отказ {date}":[["company"]," · Absage ",["date"]],\
"Выберите, чего не хватило.":["Wählen Sie, was gefehlt hat."],\
"Как думаете, чего не хватило?":["Was hat Ihrer Meinung nach gefehlt?"],\
"Отметить, чего не хватило":["Fehlendes markieren"],\
"Отмечено":["Gespeichert"],\
"Что исправить":["Was zu verbessern ist"],\
"Что написали":["Was man Ihnen schrieb"],\
"Обновите согласие, без него автоотклики не отправляются":["Aktualisieren Sie die Einwilligung, sonst werden keine Auto-Bewerbungen gesendet"],\
"Ещё {count, plural, one {# событие} few {# события} many {# событий} other {# события}}":[["count","plural",{"one":["#"," weiteres Ereignis"],"other":["#"," weitere Ereignisse"]}]],\
"Ждём ответа «{company}».":["Wir warten auf eine Antwort von „",["company"],"“."],\
"Напоминание":["Erinnerung"],\
"Не доставлен · {failure}":["Nicht zugestellt · ",["failure"]],\
"Отметить ответ":["Antwort vermerken"],\
"Что было":["Verlauf"],\
"Я напомнил":["Habe erinnert"],\
"Кто нанимает · {count}":["Wer einstellt · ",["count"]],\
"Добавить заметку":["Notiz hinzufügen"],\
"Заметка не сохранилась.":["Die Notiz wurde nicht gespeichert."],\
"Заметка не удалилась.":["Die Notiz wurde nicht gelöscht."],\
"Заметка сохранена":["Notiz gespeichert"],\
"Заметка удалена":["Notiz gelöscht"],\
"Заметки":["Notizen"],\
"Изменить заметку: {body}":["Notiz bearbeiten: ",["body"]],\
"после интервью":["nach dem Interview"],\
"Удалить навсегда":["Endgültig löschen"],\
"{total, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["total","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]],\
"В этих стадиях откликов нет":["In diesen Phasen gibt es keine Bewerbungen"],\
"Загружаем отклики…":["Bewerbungen werden geladen…"],\
"Здесь будут все ваши отклики и ответы компаний.":["Hier erscheinen alle Ihre Bewerbungen und die Antworten der Unternehmen."],\
"Показать все отклики":["Alle Bewerbungen anzeigen"],\
"Стадии":["Phasen"],\
"Такого отклика нет":["Diese Bewerbung gibt es nicht"],\
"Такого отклика нет. Возможно, его удалили.":["Diese Bewerbung gibt es nicht. Vielleicht wurde sie gelöscht."],\
"{label}, сортировать":[["label"],", sortieren"],\
"авто":["auto"],\
"Действие":["Aktion"],\
"Напомнить":["Erinnern"],\
"Новое сообщение":["Neue Nachricht"],\
"Отклики: таблица с сортировкой по столбцам":["Bewerbungen: Tabelle mit sortierbaren Spalten"],\
"по возрастанию":["aufsteigend"],\
"по убыванию":["absteigend"],\
"Свернуть: {role}, {company}":["Einklappen: ",["role"],", ",["company"]],\
"Стадия":["Phase"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} из {threshold} нужных":[["count","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]," von ",["threshold"]," nötigen"],\
"Отклики {since}. Выводы делаем от {threshold} откликов.":["Bewerbungen ",["since"],". Schlüsse ziehen wir ab ",["threshold"]," Bewerbungen."],\
"Покажем, чего чаще всего не хватало, и что поправить в резюме.":["Wir zeigen, was am häufigsten gefehlt hat und was Sie im Lebenslauf verbessern können."],\
"Посмотреть вакансии":["Stellen ansehen"],\
"Считаем отправленные отклики {since}: сейчас {count}, для выводов нужно {threshold}":["Wir zählen gesendete Bewerbungen ",["since"],": jetzt ",["count"],", für Schlüsse braucht es ",["threshold"]],\
"Три проверки уже сейчас":["Drei Prüfungen für jetzt"],\
"Что будет при {threshold} откликах":["Was Sie bei ",["threshold"]," Bewerbungen bekommen"],\
"Без названия":["Ohne Titel"],\
"Открыть отклик: {name}":["Bewerbung öffnen: ",["name"]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}.":[["sent","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}],", ",["rejected","plural",{"one":["#"," Absage"],"other":["#"," Absagen"]}],"."],\
"Другие рекомендации":["Weitere Empfehlungen"],\
"Ответ не сохранился. Повторите.":["Ihre Antwort wurde nicht gespeichert. Versuchen Sie es erneut."],\
"Спасибо, ответ записан":["Danke, Ihre Antwort ist gespeichert"],\
"Считаем отклики: {sent} отправлено, {rejected} с отказом":["Gezählte Bewerbungen: ",["sent"]," gesendet, ",["rejected"]," mit Absage"],\
"Не получилось открыть резюме.":["Der Lebenslauf konnte nicht geöffnet werden."],\
"Отправлено:":["Gesendet:"],\
"резюме":["Lebenslauf"],\
"По дате отклика":["Nach Bewerbungsdatum"],\
"По компании":["Nach Unternehmen"],\
"По сроку действия":["Nach Frist"],\
"Не подходит":["Passt nicht"],\
"Отмечено: готово":["Gespeichert: erledigt"],\
"Отмечено: не подходит":["Gespeichert: passt nicht"],\
"Обновите согласие, чтобы откликаться и там, где сайт просит принять его условия":["Aktualisieren Sie die Einwilligung, um sich auch dort zu bewerben, wo die Website die Annahme ihrer Bedingungen verlangt"],\
"Укажите страны, где у вас есть право на работу":["Geben Sie die Länder an, in denen Sie arbeiten dürfen"],\
"Заметки не загрузились.":["Die Notizen wurden nicht geladen."],\
"{company}: hh.ru не подтвердил отклик, проверьте его на hh.ru":[["company"],": hh.ru hat die Bewerbung nicht bestätigt, prüfen Sie sie auf hh.ru"],\
"{company}: hh.ru принял отклик без письма, проверьте его на hh.ru":[["company"],": hh.ru hat die Bewerbung ohne Anschreiben angenommen, prüfen Sie sie auf hh.ru"],\
"{company}: LinkedIn не подтвердил отклик, проверьте его в LinkedIn":[["company"],": LinkedIn hat die Bewerbung nicht bestätigt, prüfen Sie sie auf LinkedIn"],\
"{company}: в письме есть факт, которого нет в профиле: «{fact}»":[["company"],": Im Anschreiben steht etwas, das in Ihrem Profil fehlt: „",["fact"],"“"],\
"{company}: в форме нужно ваше согласие, отклик не отправлен":[["company"],": Das Formular braucht Ihre Einwilligung, Bewerbung nicht gesendet"],\
"{company}: вакансия в другом городе, отклик не отправлен":[["company"],": Die Stelle ist in einer anderen Stadt, Bewerbung nicht gesendet"],\
"{company}: на сайте нужен вход, отклик не отправлен":[["company"],": Die Website verlangt eine Anmeldung, Bewerbung nicht gesendet"],\
"{company}: отклик не отправлен":[["company"],": Bewerbung nicht gesendet"],\
"{company}: отклик не подтверждён, hh.ru просит пройти проверку":[["company"],": Bewerbung nicht bestätigt, hh.ru verlangt eine Prüfung"],\
"{company}: отклик не подтверждён, войдите в hh.ru":[["company"],": Bewerbung nicht bestätigt, melden Sie sich bei hh.ru an"],\
"{company}: письмо ждёт вашего одобрения":[["company"],": Anschreiben wartet auf Ihre Freigabe"],\
"{company}: письмо ждёт вашего одобрения, всего писем: {count}":[["company"],": Anschreiben wartet auf Ihre Freigabe, insgesamt ",["count"]],\
"{company}: работодатель просит ответить на вопросы, отклик не отправлен":[["company"],": Der Arbeitgeber hat Fragen, Bewerbung nicht gesendet"],\
"{company}: резюме скрыто на hh.ru, отклик не отправлен":[["company"],": Ihr Lebenslauf ist auf hh.ru verborgen, Bewerbung nicht gesendet"],\
"{company}: сайт просит пройти проверку, отклик не отправлен":[["company"],": Die Website verlangt eine Prüfung, Bewerbung nicht gesendet"],\
"{company}: сайт работодателя не подтвердил отклик, проверьте его":[["company"],": Die Website des Arbeitgebers hat die Bewerbung nicht bestätigt, bitte prüfen"],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} ваших ответов для форм: {topics}":[["count","plural",{"one":["#"," Bewerbung wartet"],"other":["#"," Bewerbungen warten"]}]," auf Ihre Antworten für Formulare: ",["topics"]],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} отправки: откройте приложение на компьютере":[["count","plural",{"one":["#"," Bewerbung wartet"],"other":["#"," Bewerbungen warten"]}]," auf den Versand: Öffnen Sie die App auf Ihrem Computer"],\
"{count, plural, one {На # последний автоотклик} few {На # последних автоотклика} many {На # последних автооткликов} other {На # последних автоотклика}} пока нет ответа":[["count","plural",{"one":["Noch keine Antwort auf die letzte ","#"," Auto-Bewerbung"],"other":["Noch keine Antwort auf die letzten ","#"," Auto-Bewerbungen"]}]],\
"LinkedIn просит пройти проверку":["LinkedIn verlangt eine Prüfung"],\
"SMS об отклике":["SMS zur Bewerbung"],\
"Автоотклики доступны на тарифе Max":["Auto-Bewerbungen gibt es mit Max"],\
"Автоотклики ждут вашего согласия на отправку":["Auto-Bewerbungen warten auf Ihre Einwilligung zum Senden"],\
"Автоотклики этого месяца закончились":["Die Auto-Bewerbungen dieses Monats sind aufgebraucht"],\
"арбитраж":["Schiedsverfahren"],\
"возраст":["Alter"],\
"Войдите в hh.ru, чтобы автоотклики продолжились":["Melden Sie sich bei hh.ru an, damit die Auto-Bewerbungen weiterlaufen"],\
"Войдите в LinkedIn, чтобы автоотклики там продолжились":["Melden Sie sich bei LinkedIn an, damit die Auto-Bewerbungen dort weiterlaufen"],\
"Выберите в LinkedIn английский язык, чтобы автоотклики там продолжились":["Stellen Sie LinkedIn auf Englisch um, damit die Auto-Bewerbungen dort weiterlaufen"],\
"Обновите приложение OpenQareer, чтобы автоотклики продолжились":["Aktualisieren Sie die OpenQareer-App, damit die Auto-Bewerbungen weiterlaufen"],\
"Подтвердите резюме на hh.ru для автооткликов":["Bestätigen Sie Ihren hh.ru-Lebenslauf für Auto-Bewerbungen"],\
"правила компании":["Unternehmensregeln"],\
"проверка биографии":["Hintergrundprüfung"],\
"Сайты работодателей":["Websites der Arbeitgeber"],\
"Подтверждение сведений":["Bestätigung der Angaben"],\
"Согласие с условиями сайта":["Zustimmung zu den Bedingungen der Website"],\
"Запись из приложения есть, {duration}.":["Eine Aufnahme aus der App liegt vor, ",["duration"],"."],\
"Запись из файла есть, {duration}.":["Eine hochgeladene Aufnahme liegt vor, ",["duration"],"."],\
"Вакансия на {platform}":["Stelle auf ",["platform"]," ansehen"],\
"Вакансия на сайте компании":["Stelle auf der Firmenwebsite ansehen"],\
"на {platform}":["auf ",["platform"]],\
"на сайте компании":["auf der Firmenwebsite"],\
"с {platform}":["von ",["platform"]],\
"сайт компании":["Firmenwebsite"],\
"Хабр Карьера":["Habr Career"],\
"через {platform}":["über ",["platform"]],\
"через сайт компании":["über die Firmenwebsite"],\
"Авто":["Auto"],\
"Архив":["Archiv"],\
"В работе":["Aktiv"],\
"Доставлен":["Zugestellt"],\
"Интервью назначено":["Interview geplant"],\
"Интервью прошло":["Interview hat stattgefunden"],\
"Написали знакомому":["Bekannten angeschrieben"],\
"Написали рекрутёру":["Recruiter angeschrieben"],\
"Не доставлен":["Nicht zugestellt"],\
"Ответ работодателя":["Arbeitgeber hat geantwortet"],\
"отклик не отправлен":["Bewerbung nicht gesendet"],\
"отклик отправлен":["Bewerbung gesendet"],\
"отправка не подтверждена":["Versand nicht bestätigt"],\
"Офферы":["Angebote"],\
"Подтверждено согласие на обработку данных":["Einwilligung in die Datenverarbeitung erteilt"],\
"Попросили представить":["Um Vorstellung gebeten"],\
"Приглашение на интервью":["Einladung zum Interview"],\
"Сайт компании":["Firmenwebsite"],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} без ответа":[["count","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}]," unbeantwortet"],\
"автоотклик":["automatische Bewerbung"],\
"анкета в чате hh.ru":["Formular im hh.ru-Chat"],\
"без ответа":["keine Antwort"],\
"Без ответа":["Keine Antwort"],\
"Был оффер":["Angebot erhalten"],\
"Было интервью":["Interview hatten Sie"],\
"в архиве":["archiviert"],\
"в очереди с":["in der Warteschlange seit"],\
"вакансия закрыта":["Stelle geschlossen"],\
"Вакансия закрыта, отклик не отправлен":["Stelle geschlossen, Bewerbung nicht gesendet"],\
"Вакансия изменилась, отклик не отправлен":["Stelle geändert, Bewerbung nicht gesendet"],\
"Вакансия не найдена, отклик не отправлен":["Stelle nicht gefunden, Bewerbung nicht gesendet"],\
"готовим":["in Vorbereitung"],\
"доставлен":["zugestellt"],\
"Ждём компанию":["Warten auf das Unternehmen"],\
"Ждём ответа":["Warten auf Antwort"],\
"закрыта":["geschlossen"],\
"Заполнить анкету":["Formular ausfüllen"],\
"интервью":["Interview"],\
"интервью прошло":["Interview hat stattgefunden"],\
"Компания ответила":["Das Unternehmen hat geantwortet"],\
"Компания скрыта":["Unternehmen verborgen"],\
"молчат {days} дн.":["seit ",["days","plural",{"one":["#"," Tag"],"other":["#"," Tagen"]}]," still"],\
"не доставлен":["nicht zugestellt"],\
"не отправлен":["nicht gesendet"],\
"Не отправлен":["Nicht gesendet"],\
"Не удалось определить город вакансии, отклик не отправлен":["Ort der Stelle nicht ermittelt, Bewerbung nicht gesendet"],\
"нужна анкета":["Formular nötig"],\
"ответ":["Antwort"],\
"ответили":["geantwortet"],\
"Ответить до {until}":["Antworten bis ",["until"]],\
"Ответить на оффер":["Auf Angebot antworten"],\
"Ответьте компании":["Antworten Sie dem Unternehmen"],\
"Ответьте на оффер":["Antworten Sie auf das Angebot"],\
"отказ":["Absage"],\
"Отказ получен":["Absage erhalten"],\
"Откликнуться можно только на сайте компании":["Bewerbung nur auf der Website des Unternehmens möglich"],\
"отправлен":["gesendet"],\
"Отправьте анкету":["Senden Sie das Formular"],\
"Отправьте ещё раз":["Senden Sie es erneut"],\
"Отправьте на сайте компании":["Senden Sie auf der Firmenwebsite"],\
"письмо одобрено":["Anschreiben freigegeben"],\
"Письмо-напоминание готово":["Erinnerung ist fertig"],\
"Подготовка готова":["Vorbereitung ist fertig"],\
"Право на работу в этой стране не указано, отклик не отправлен":["Ihre Arbeitserlaubnis für dieses Land ist nicht angegeben, die Bewerbung wurde nicht gesendet"],\
"приглашение":["Einladung"],\
"причина не указана":["Grund nicht angegeben"],\
"Проверьте и отправьте":["Prüfen und senden"],\
"Проверьте новое резюме":["Prüfen Sie den neuen Lebenslauf"],\
"Уточните дату интервью":["Bestätigen Sie das Interviewdatum"],\
"черновик сохранён":["Entwurf gespeichert"],\
"{count} из {total} откликов не завершены.":[["count"]," von ",["total"]," Bewerbungen sind noch nicht abgeschlossen."],\
"{count} из {total} откликов ушли позже, чем через 10 дней после публикации.":[["count"]," von ",["total"]," Bewerbungen gingen später als 10 Tage nach Veröffentlichung raus."],\
"В {count} из {total, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансии}} верх вилки ниже ваших {floor}.":["Bei ",["count"]," von ",["total","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," liegt das Ende der Gehaltsspanne unter Ihren ",["floor"],"."],\
"Обновить статусы":["Status aktualisieren"],\
"Обновить статусы откликов":["Bewerbungsstatus aktualisieren"],\
"Откликаться на свежие вакансии":["Auf frische Stellen bewerben"],\
"Открыть вилки":["Spannen öffnen"],\
"Показать свежие":["Frische anzeigen"],\
"с {date}":["seit ",["date"]],\
"Сверить ожидания по деньгам с вилкой":["Gehaltserwartung mit den Spannen abgleichen"],\
"Сколько хотите получать? Зарплата от не указана.":["Wie viel möchten Sie verdienen? Ein Mindestgehalt ist nicht angegeben."],\
"со {date}":["seit ",["date"]],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, в профиле: {profileFact}.":[["count"]," von ",["total","plural",{"one":["#"," Absage"],"other":["#"," Absagen"]}],": Die Stelle verlangt ",["requirement"],", Ihr Profil enthält ",["profileFact"],"."],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, подтверждения в профиле не нашли.":[["count"]," von ",["total","plural",{"one":["#"," Absage"],"other":["#"," Absagen"]}],": Die Stelle verlangt ",["requirement"],", und einen Beleg in Ihrem Profil haben wir nicht gefunden."],\
"{count} из {total, plural, one {# отклика} few {# откликов} many {# откликов} other {# отклика}} без ответа.":[["count"]," von ",["total","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]," ohne Antwort."],\
"{rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}} на {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["rejected","plural",{"one":["#"," Absage"],"other":["#"," Absagen"]}]," auf ",["sent","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}}":[["total","plural",{"0":["Keine Absagen"],"1":["Eine Absage"],"2":["Zwei Absagen"],"3":["Drei Absagen"],"4":["Vier Absagen"],"5":["Fünf Absagen"],"6":["Sechs Absagen"],"7":["Sieben Absagen"],"8":["Acht Absagen"],"9":["Neun Absagen"],"10":["Zehn Absagen"],"one":["#"," Absage"],"other":["#"," Absagen"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}} за месяц":[["total","plural",{"0":["Keine Absagen"],"1":["Eine Absage"],"2":["Zwei Absagen"],"3":["Drei Absagen"],"4":["Vier Absagen"],"5":["Fünf Absagen"],"6":["Sechs Absagen"],"7":["Sieben Absagen"],"8":["Acht Absagen"],"9":["Neun Absagen"],"10":["Zehn Absagen"],"one":["#"," Absage"],"other":["#"," Absagen"]}]," im letzten Monat"],\
"Вероятно, не хватило: {requirement} (так в вакансии); в профиле: {profileFact}":["Wahrscheinlich fehlte: ",["requirement"]," (laut Stellenanzeige). In Ihrem Profil: ",["profileFact"]],\
"Вероятно, не хватило: {requirement} (так в вакансии); подтверждения в профиле не нашли":["Wahrscheinlich fehlte: ",["requirement"]," (laut Stellenanzeige). Einen Beleg in Ihrem Profil haben wir nicht gefunden"],\
"Мало данных для вывода":["Zu wenig Daten für Schlüsse"],\
"Отказы":["Absagen"],\
"Подобрать вакансии без требования «{requirement}»":["Stellen ohne die Anforderung „",["requirement"],"“ finden"],\
"Показать в резюме: {requirement}":["Im Lebenslauf zeigen: ",["requirement"]],\
"Поправить резюме":["Lebenslauf verbessern"],\
"Не получилось отменить. Повторите.":["Rückgängig nicht möglich. Versuchen Sie es erneut."],\
"Отказали":["Absage erhalten"],\
"Отклик в архиве":["Bewerbung archiviert"],\
"Отклик возвращён из архива":["Bewerbung aus dem Archiv wiederhergestellt"],\
"Отмечено: вы напомнили о себе":["Gespeichert: Erinnerung gesendet"],\
"Отмечено: интервью":["Gespeichert: Interview"],\
"Отмечено: ответили":["Gespeichert: geantwortet"],\
"Отмечено: отказ":["Gespeichert: Absage"],\
"Отмечено: оффер":["Gespeichert: Angebot"],\
"Пригласили на интервью":["Zum Interview eingeladen"],\
"Прислали оффер":["Angebot erhalten"],\
"Разделы карьеры":["Karriere-Bereiche"],\
"История разговоров":["Gesprächsverlauf"],\
"Записи":["Einträge"],\
"Итоги":["Fazit"],\
"План 30-60-90":["30-60-90-Plan"],\
"Разделы дневника":["Tagebuch-Bereiche"],\
"Журнал":["Protokoll"],\
"Лента":["Feed"],\
"Мой опыт":["Meine Erfahrung"],\
"Публикации":["Veröffentlicht"],\
"Разделы профиля":["Profil-Bereiche"],\
"Сводка":["Übersicht"],\
"Уточнение профиля":["Profilfragen"],\
"Фото":["Foto"],\
"Что о вас в сети":["Online-Präsenz"],\
"Воронка":["Trichter"],\
"Загрузка записи":["Aufnahme hochladen"],\
"Подготовка к интервью":["Interviewvorbereitung"],\
"Разбор интервью":["Interviewauswertung"],\
"Разбор отказов":["Auswertung der Absagen"],\
"Разбор откликов":["Bewerbungsanalyse"],\
"Разделы откликов":["Bewerbungs-Bereiche"],\
"Компании и люди":["Unternehmen und Personen"],\
"Подборка":["Treffer"],\
"Разделы вакансий":["Stellen-Bereiche"],\
"Сохранённые":["Gemerkt"],\
"Ещё разделы":["Weitere Bereiche"],\
"новых":["neu"],\
"Что-то пошло не так":["Etwas ist schiefgelaufen"],\
"Путь":["Pfad"],\
"{feature}: на тарифе {plan}":[["feature"],": ab Tarif ",["plan"]],\
"Эта функция открывается на тарифе {plan} и выше.":["Diese Funktion gibt es ab dem Tarif ",["plan"],"."],\
"Открыть «Сегодня»":["„Heute“ öffnen"],\
"Такой страницы нет":["Diese Seite gibt es nicht"],\
"OpenQareer, Сегодня":["OpenQareer, Heute"],\
"Загрузить снова":["Erneut hochladen"],\
"Итог разбора скрыт. Факты остались в профиле":["Ergebnis ausgeblendet. Die Angaben bleiben in Ihrem Profil"],\
"Показать":["Anzeigen"],\
"account.initial":["A"],\
"Кабинет":["Arbeitsbereich"],\
"Назад к «Сегодня»":["Zurück zu „Heute“"],\
"Общие компоненты":["Gemeinsame Komponenten"],\
"ИИ-консультант: открыть":["KI-Coach öffnen"],\
"ИИ-консультант: открыть. Есть предложение":["KI-Coach öffnen. Neuer Vorschlag"],\
"ИИ-консультант: свернуть":["KI-Coach schließen"],\
"Кто видит":["Wer sieht das"],\
"Уведомления, есть важное":["Benachrichtigungen, mit Wichtigem"],\
"Уведомления, новых: {count}":["Benachrichtigungen, ",["count"]," neu"],\
"Уведомления, новых: {count}, есть важное":["Benachrichtigungen, ",["count"]," neu, mit Wichtigem"],\
"Загрузка обновления":["Update wird geladen"],\
"Обновление приложения":["App-Update"],\
"nav.responses":["Beworben"],\
"nav.today":["Heute"],\
"Карьерный дневник":["Karriere-Tagebuch"],\
"Назад к аккаунту":["Zurück zum Konto"],\
"Назад к вакансиям":["Zurück zu den Stellen"],\
"Назад к дневнику":["Zurück zum Tagebuch"],\
"Назад к ИИ-консультанту":["Zurück zum KI-Coach"],\
"Назад к карьере":["Zurück zur Karriere"],\
"Назад к откликам":["Zurück zu Bewerbungen"],\
"Назад к профилю":["Zurück zum Profil"],\
"Назад к цифровому следу":["Zurück zur Online-Präsenz"],\
"Назад: {label}":["Zurück zu ",["label"]],\
"Открываем ИИ-консультанта…":["KI-Coach wird geöffnet…"],\
"Доступна новая версия":["Neue Version verfügbar"],\
"Доступна новая версия. Нажмите, чтобы загрузить":["Neue Version verfügbar. Klicken, um sie herunterzuladen"],\
"Доступно обновление":["Update verfügbar"],\
"Загружаем обновление · {percent} %":["Update wird geladen · ",["percent"]," %"],\
"Загружается новая версия: {percent} %":["Neue Version wird geladen: ",["percent"]," %"],\
"Загружается: {percent} %":["Wird geladen: ",["percent"]," %"],\
"Загрузить":["Herunterladen"],\
"Не загрузилось — нажмите, чтобы повторить":["Download fehlgeschlagen. Klicken, um es erneut zu versuchen"],\
"Не удалось загрузить новую версию. Нажмите, чтобы повторить":["Die neue Version konnte nicht geladen werden. Klicken, um es erneut zu versuchen"],\
"Не удалось загрузить обновление":["Update konnte nicht geladen werden"],\
"Новая версия готова — применится при перезапуске":["Neue Version ist bereit und wird beim Neustart aktiv"],\
"Новая версия готова и применится при перезапуске. Нажмите, чтобы перезапустить сейчас":["Neue Version ist bereit und wird beim Neustart aktiv. Klicken, um jetzt neu zu starten"],\
"Обновление готово":["Update ist bereit"],\
"Перезапустим, когда закончится отправка":["Wir starten neu, sobald das Senden abgeschlossen ist"],\
"Перезапустить без сохранения":["Ohne Speichern neu starten"],\
"{who} · интервью {when}":[["who"]," · Interview ",["when"]],\
"Ближайшее: {nearest}.":["Als Nächstes: ",["nearest"],"."],\
"Ещё {waiting, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} вас":[["waiting","plural",{"one":["#"," weitere Bewerbung wartet"],"other":["#"," weitere Bewerbungen warten"]}]," auf Sie"],\
"Как прошло интервью по «{role}»?":["Wie lief das Interview für ",["role"],"?"],\
"Как прошло интервью с {employer}?":["Wie lief das Interview bei ",["employer"],"?"],\
"Открыть «Отклики»":["„Bewerbungen“ öffnen"],\
"Закрыть уведомление":["Benachrichtigung schließen"],\
"Подготовиться":["Vorbereiten"],\
"Загружаем уведомления":["Benachrichtigungen werden geladen"],\
"Новое.":["Neu."],\
"Новых уведомлений нет":["Keine neuen Benachrichtigungen"],\
"Отметить всё прочитанным":["Alle als gelesen markieren"],\
"Раньше":["Früher"],\
"Важно":["Wichtig"],\
"Важно: нужно ваше действие":["Wichtig: Ihre Aktion ist nötig"],\
"Показать ещё 20":["20 weitere anzeigen"],\
"События откликов":["Neues zu Bewerbungen"],\
"В резюме город не указан.":["In Ihrem Lebenslauf steht keine Stadt."],\
"Другой город":["Andere Stadt"],\
"Не сохранилось. Нажмите ещё раз.":["Nicht gespeichert. Klicken Sie erneut."],\
"Условия поиска не загрузились.":["Ihre Suchkriterien konnten nicht geladen werden."],\
"{count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":[["count","plural",{"one":["#"," Fähigkeit"],"other":["#"," Fähigkeiten"]}]],\
"{places, plural, one {# место} few {# места} many {# мест} other {# места}}":[["places","plural",{"one":["#"," Arbeitsstelle"],"other":["#"," Arbeitsstellen"]}]],\
"Ваш опыт из резюме":["Erfahrung aus Ihrem Lebenslauf"],\
"Где ищете работу":["Wo Sie suchen"],\
"Где ищете работу: <b>{where}</b>":["Wo Sie suchen: <b>",["where"],"</b>"],\
"ещё {left}":[["left"]," weitere"],\
"Места работы":["Arbeitsstellen"],\
"Навыки и образование":["Fähigkeiten und Ausbildung"],\
"По нему найдём роли, где вы подходите лучше всего, с зарплатой и вакансиями.":["Danach finden wir die Rollen, die am besten zu Ihnen passen, mit Gehalt und Stellen."],\
"По нему нашли {count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}, где вы подходите лучше всего, с зарплатой и вакансиями.":["Danach haben wir ",["count","plural",{"one":["#"," Rolle"],"other":["#"," Rollen"]}]," gefunden, die am besten zu Ihnen passen, mit Gehalt und Stellen."],\
"Показать роли":["Rollen anzeigen"],\
"Проверить опыт":["Erfahrung prüfen"],\
"дальше":["weiter"],\
"Итог появится здесь и в уведомлениях.":["Das Ergebnis erscheint hier und in den Benachrichtigungen."],\
"Можно уйти в любой раздел.":["Sie können in jeden Bereich wechseln."],\
"Нашли {places}":[["places"]," gefunden"],\
"Разбор идёт дольше обычного. Можно подождать или загрузить файл снова.":["Das dauert länger als üblich. Sie können warten oder die Datei erneut hochladen."],\
"Читаем":["Wird gelesen"],\
"Читаем ваше резюме":["Ihr Lebenslauf wird gelesen"],\
"Выбрать другой файл":["Andere Datei wählen"],\
"Выбрать цель":["Ziel wählen"],\
"Можно уже сейчас":["Das geht schon jetzt"],\
"Начнём с того, что вам нужно сейчас. Поменять можно в любой момент.":["Wir beginnen mit dem, was Sie jetzt brauchen. Sie können es jederzeit ändern."],\
"Не удалось сохранить цель. Попробуйте ещё раз.":["Das Ziel konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"По нему покажем, кем вы можете работать и сколько за это платят.":["Danach zeigen wir, als was Sie arbeiten könnten und was das einbringt."],\
"Расскажите о своём опыте":["Erzählen Sie von Ihrer Erfahrung"],\
"Спросить ИИ-консультанта":["KI-Coach fragen"],\
"Цель поиска":["Suchziel"],\
"Что вы ищете":["Wonach Sie suchen"],\
"Что вы сейчас ищете?":["Wonach suchen Sie gerade?"],\
"Не удалось сохранить ответ. Нажмите ещё раз.":["Ihre Antwort konnte nicht gespeichert werden. Klicken Sie erneut."],\
"Отменить ответ":["Antwort rückgängig machen"],\
"Почему мы так думаем":["Warum wir das denken"],\
"Предложение сменить статус":["Vorschlag, den Status zu ändern"],\
"Хорошо, оставляем «{statusTitle}»":["Gut, wir behalten „",["statusTitle"],"“"],\
"Не удалось вернуть прежний статус.":["Der vorherige Status konnte nicht wiederhergestellt werden."],\
"Сменить":["Ändern"],\
"Статус возвращён: {revertedTitle}":["Status wiederhergestellt: ",["revertedTitle"]],\
"Статус сменён":["Status geändert"],\
"Статус: <b>{title}</b>":["Status: <b>",["title"],"</b>"],\
"«Сегодня» не загрузилось.":["„Heute“ wurde nicht geladen."],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новые вакансии}}":[["count","plural",{"one":["#"," neue Stelle"],"other":["#"," neue Stellen"]}]],\
"Загружаем «Сегодня»":["„Heute“ wird geladen"],\
"Не удалось загрузить «Сегодня».":["„Heute“ konnte nicht geladen werden."],\
"{day} в {time}":[["day"]," um ",["time"]],\
"{count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}}":[["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]],\
"Ближе всего — роль «{label}»":["Am nächsten liegt die Rolle ",["label"]],\
"Вилка — по {sample} с указанной зарплатой. {label}.":["Spanne auf Basis von ",["sample"]," mit Gehaltsangabe. ",["label"],"."],\
"Отклик не дошёл":["Bewerbung nicht zugestellt"],\
"Посмотреть находку":["Fund ansehen"],\
"{interviews, plural, one {# интервью} few {# интервью} many {# интервью} other {# интервью}}":[["interviews","plural",{"one":["#"," Interview"],"other":["#"," Interviews"]}]],\
"{offers, plural, one {# оффер} few {# оффера} many {# офферов} other {# оффера}}":[["offers","plural",{"one":["#"," Angebot"],"other":["#"," Angebote"]}]],\
"С {date}: {count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":["Seit ",["date"],": ",["count","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]],\
"Завтра":["Morgen"],\
"{unreadCount, plural, one {# новое} few {# новых} many {# новых} other {# новых}}":[["unreadCount","plural",{"one":["#"," neu"],"other":["#"," neu"]}]],\
"Новых нет":["Nichts Neues"],\
"{count, plural, one {# подключение требует входа} few {# подключения требуют входа} many {# подключений требуют входа} other {# подключения требуют входа}}":[["count","plural",{"one":["#"," Verbindung erfordert"],"other":["#"," Verbindungen erfordern"]}]," Ihre Anmeldung"],\
"другое подключение":["andere Verbindung"],\
"Ответьте на вопросы":["Beantworten Sie die Fragen"],\
"Вилка <b>{wage}</b>":["Spanne <b>",["wage"],"</b>"],\
"Есть":["Vorhanden"],\
"Загружаем вакансии":["Stellen werden geladen"],\
"Искать эту роль":["Diese Rolle suchen"],\
"Не удалось загрузить вакансии.":["Die Stellen konnten nicht geladen werden."],\
"Не удалось загрузить требования.":["Die Anforderungen konnten nicht geladen werden."],\
"Не хватает":["Fehlt"],\
"Подтвердить ещё {factsLeft, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}":["Noch ",["factsLeft","plural",{"one":["#"," Fakt"],"other":["#"," Fakten"]}]," bestätigen"],\
"Подходящих вакансий нет":["Keine passenden Stellen"],\
"совпадение":["Übereinstimmung"],\
"Считаем требования":["Anforderungen werden berechnet"],\
"Загружаем дела на сегодня":["Aufgaben für heute werden geladen"],\
"На сегодня дел нет":["Heute nichts zu tun"],\
"Напишем, как только появятся новые вакансии по вашим ролям.":["Wir benachrichtigen Sie, sobald es neue Stellen für Ihre Rollen gibt."],\
"Не удалось загрузить дела на сегодня.":["Die Aufgaben für heute konnten nicht geladen werden."],\
"Не удалось загрузить остальные дела.":["Die übrigen Aufgaben konnten nicht geladen werden."],\
"Уточнить профиль":["Profil vervollständigen"],\
"Работа, знаю кем":["Stelle, Rolle bekannt"],\
"Работа, пока не знаю кем":["Stelle, Rolle noch unklar"],\
"Работаю, присматриваюсь к предложениям":["Berufstätig, offen für Angebote"],\
"Работу, и знаю, кем хочу работать":["Eine Stelle, und ich weiß, in welcher Rolle"],\
"Работу, но пока не знаю, кем":["Eine Stelle, aber ich weiß noch nicht, in welcher Rolle"],\
"Расту на текущей работе":["Wachstum im aktuellen Job"],\
"Смена профессии":["Berufswechsel"],\
"Уже работаю, хочу расти":["Ich arbeite schon und möchte wachsen"],\
"Хочу сменить профессию":["Ich möchte den Beruf wechseln"],\
"{count} из {total, plural, one {# частого требования} few {# частых требований} many {# частых требований} other {# частых требований}} у вас уже есть":[["total","plural",{"one":["#"," häufige Anforderung"],"other":["#"," häufige Anforderungen"]}],": ",["count"]," erfüllen Sie schon"],\
"{sampleSize, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["sampleSize","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]],\
"LinkedIn · черновик готов":["LinkedIn · Entwurf bereit"],\
"Ближайшее: {place}, интервью {moment}.":["Als Nächstes: ",["place"],", Interview ",["moment"],"."],\
"Ваши отклики: {applied}":["Ihre Bewerbungen: ",["applied"]],\
"Ещё {count, plural, one {# дело} few {# дела} many {# дел} other {# дела}}":[["count","plural",{"one":["#"," weitere Aufgabe"],"other":["#"," weitere Aufgaben"]}]],\
"Частые требования — из {sample} по роли «{roleTitle}».":["Häufige Anforderungen aus ",["sample"]," für die Rolle ",["roleTitle"],"."],\
"Не удалось загрузить уведомления.":["Die Benachrichtigungen konnten nicht geladen werden."],\
"Не удалось отметить всё прочитанным.":["Es konnte nicht alles als gelesen markiert werden."],\
"Не удалось отметить уведомление прочитанным.":["Die Benachrichtigung konnte nicht als gelesen markiert werden."],\
"Все отклики":["Alle Bewerbungen"],\
"Показано {shown} из {total} дел":[["shown"]," von ",["total"]," Aufgaben angezeigt"],\
"Что ещё сделать сегодня":["Was heute sonst noch ansteht"],\
"Скрыто":["Verborgen"],\
"«{company}» прислала оффер":[["company"]," hat ein Angebot geschickt"],\
"Ближайшее интервью {day}, «{who}»":["Nächstes Interview ",["day"],", ",["who"]],\
"Как прошло интервью с «{employer}»?":["Wie lief das Interview bei ",["employer"],"?"],\
"Отклик в «{employer}» не дошёл.":["Ihre Bewerbung bei ",["employer"]," wurde nicht zugestellt."],\
"Отклик на «{role}» не дошёл.":["Ihre Bewerbung auf ",["role"]," wurde nicht zugestellt."],\
"Открыть оффер":["Angebot öffnen"],\
"Разберём ответы и подготовим письмо после встречи.":["Nach dem Interview werten wir Ihre Antworten aus und bereiten eine Nachfassnachricht vor."],\
"Сравните условия с вашими ожиданиями и другими офферами.":["Vergleichen Sie die Konditionen mit Ihren Erwartungen und anderen Angeboten."],\
"Выбрать новую роль":["Neue Rolle wählen"],\
"Какую должность хотите через год?":["Welche Position möchten Sie in einem Jahr?"],\
"Какую роль ищете?":["Welche Rolle suchen Sie?"],\
"Куда хотите перейти?":["Wohin möchten Sie wechseln?"],\
"Например, операционный директор":["Zum Beispiel: Chief Operating Officer"],\
"Например, продакт-менеджер":["Zum Beispiel: Product Manager"],\
"Нашли {found} по вашему опыту.":["Passend zu Ihrer Erfahrung: ",["found"],"."],\
"По вашему опыту нашли {found} с зарплатой и числом вакансий.":["Basierend auf Ihrer Erfahrung haben wir ",["found"]," mit Gehalt und Stellenzahl gefunden."],\
"По вашему опыту подберём роли с зарплатой и числом вакансий.":["Wir finden Rollen, die zu Ihrer Erfahrung passen, mit Gehalt und Stellenzahl."],\
"Покажем вакансии по ней и зарплату в вашем городе.":["Wir zeigen Stellen dazu und das Gehalt in Ihrer Stadt."],\
"Покажем, что из опыта уже подходит и чего не хватает. Подберём вакансии в промежуточной роли.":["Wir zeigen, was aus Ihrer Erfahrung schon passt und was fehlt, und suchen Stellen in einer Zwischenrolle."],\
"Показать {total, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":[["total","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," anzeigen"],\
"Показать вакансии":["Stellen anzeigen"],\
"Помочь выбрать":["Bei der Auswahl helfen"],\
"Посмотрите, кем вы можете работать":["Sehen Sie, als was Sie arbeiten könnten"],\
"Поставить цель":["Ziel setzen"],\
"Сравним с вашей ролью и соберём план на 90 дней в «Дневнике».":["Wir vergleichen sie mit Ihrer Rolle und erstellen im Tagebuch einen 90-Tage-Plan."],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["count","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]],\
"{count} без ответа дольше двух недель":[["count"]," seit über zwei Wochen ohne Antwort"],\
"Без ответа {silent} · можно напомнить {remind}":["Ohne Antwort ",["silent"]," · nachfassen möglich ",["remind"]],\
"В архив {count}":["Archivieren: ",["count"]],\
"В архиве {count}":["Archiviert: ",["count"]],\
"Можно напомнить о себе: {company}":["Sie können bei ",["company"]," nachfassen"],\
"Строка скрыта":["Zeile ausgeblendet"],\
"Сменим статус на «{status}» и покажем подборку.":["Wir ändern Ihren Status auf „",["status"],"“ und zeigen Ihre Treffer."],\
"Статус возвращён: «{title}»":["Status wiederhergestellt: ",["title"]],\
"Статус: «{title}»":["Status: ",["title"]],\
"Все {count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":["Alle ",["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]],\
"Напишем, когда появятся. Можно расширить условия поиска.":["Wir melden uns, sobald welche erscheinen. Sie können Ihre Suchkriterien erweitern."],\
"Новые вакансии по вашим ролям":["Neue Stellen für Ihre Rollen"],\
"{subject}, с {day}":[["subject"],", seit ",["day"]],\
"День {day} из {total}":["Tag ",["day"]," von ",["total"]],\
"Записано в профиль":["Im Profil gespeichert"],\
"Записать в профиль":["Im Profil speichern"],\
"Запишем результат в профиль":["Ergebnis im Profil festhalten"],\
"Например: запустили еженедельный релиз":["Zum Beispiel: wöchentlichen Release eingeführt"],\
"Не записалось, попробуйте ещё раз":["Nicht gespeichert. Versuchen Sie es erneut"],\
"План к цели «{goal}»":["Plan für Ihr Ziel: ",["goal"]],\
"Подготовить":["Vorbereiten"],\
"{title} готов":[["title"]," ist fertig"],\
"{title} почти готов":[["title"]," ist fast fertig"],\
"Отклик в «{company}»":["Bewerbung bei ",["company"]],\
"Отклик на «{role}»":["Bewerbung auf ",["role"]],\
"Письмо и резюме готовы к проверке":["Anschreiben und Lebenslauf zur Prüfung bereit"],\
"Письмо и резюме одобрены":["Anschreiben und Lebenslauf freigegeben"],\
"Письмо и резюме одобрены.":["Anschreiben und Lebenslauf freigegeben."],\
"Письмо и резюме собраны под вакансию. Проверьте их и откликнитесь.":["Anschreiben und Lebenslauf sind auf die Stelle zugeschnitten. Prüfen Sie beides und bewerben Sie sich."],\
"Пост «{title}»":["Beitrag: ",["title"]],\
"Пост {title}":["Beitrag: ",["title"]],\
"Проверить и откликнуться":["Prüfen und bewerben"],\
"Черновик готов":["Entwurf bereit"],\
"{company}, с {day}":[["company"],", seit ",["day"]],\
"День <n>{day}</n> из <n>{total}</n>":["Tag <n>",["day"],"</n> von <n>",["total"],"</n>"],\
"Загружаем план":["Plan wird geladen"],\
"Например: запустила еженедельный релиз":["Zum Beispiel: wöchentlichen Release eingeführt"],\
"Не удалось загрузить план.":["Der Plan konnte nicht geladen werden."],\
"Все связи":["Alle Kontakte"],\
"Знакомые в компании":["Bekannte im Unternehmen"],\
"Знакомые в компании · {count}":["Bekannte im Unternehmen · ",["count"]],\
"Откликнулся":["Bewerbung gesendet"],\
"Вакансия не найдена":["Stelle nicht gefunden"],\
"Загружаем вакансию…":["Stelle wird geladen…"],\
"Не удалось загрузить вакансию":["Die Stelle konnte nicht geladen werden"],\
"{city} и ещё {others}":[["city"]," und ",["others"]," weitere"],\
"{count, plural, one {# город} few {# города} many {# городов} other {# города}}":[["count","plural",{"one":["#"," Stadt"],"other":["#"," Städte"]}]],\
"Город вакансии":["Stadt der Stelle"],\
"<n>{count}</n> {count, plural, one {знакомый} other {знакомых}}":["<n>",["count"],"</n> ",["count","plural",{"one":["Bekannter"],"other":["Bekannte"]}]],\
"Ещё <n>{count}</n> {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":["<n>",["count"],"</n> weitere ",["count","plural",{"one":["Stelle"],"other":["Stellen"]}]],\
"Карточка компании":["Firmenprofil"],\
"Откликнуться напрямую":["Direkt bewerben"],\
"Вывод ИИ-консультанта":["Einschätzung des KI-Coachs"],\
"Деньги · {big}":["Gehalt · ",["big"]],\
"Написать {toName}":[["toName"]," schreiben"],\
"О компании и люди":["Über das Unternehmen und Personen"],\
"Открыть: вакансия":["Öffnen: Stelle"],\
"Загрузите резюме — посчитаем совпадение.":["Laden Sie Ihren Lebenslauf hoch, dann berechnen wir die Übereinstimmung."],\
"Мало требований для расчёта":["Zu wenige Anforderungen für eine Berechnung"],\
"Не удалось посчитать совпадение":["Die Übereinstimmung konnte nicht berechnet werden"],\
"Нет профиля":["Kein Profil"],\
"Совпадение {percent} %":[["percent"]," % Übereinstimmung"],\
"Совпадение <n>{percent} %</n>":["Übereinstimmung <n>",["percent"]," %</n>"],\
"Считаем совпадение…":["Übereinstimmung wird berechnet…"],\
"Текст вакансии скрыт":["Die Stellenbeschreibung ist verborgen"],\
"Почему {percent} %":["Warum ",["percent"]," %"],\
"только {area}":["nur ",["area"]],\
"{circle, plural, =1 {1-й круг} other {#-й круг}}":[["circle","plural",{"1":["1. Grad"],"2":["2. Grad"],"3":["3. Grad"],"one":["#",". Grad"],"other":["#",". Grad"]}]],\
"Вакансии и люди компании":["Stellen und Personen im Unternehmen"],\
"Кто нанимает":["Wer einstellt"],\
"Кто нанимает в {name}":["Wer bei ",["name"]," einstellt"],\
" · есть пропуски":[" · mit Lücken"],\
" · подходит":[" · passt"],\
"Общее резюме, PDF":["Allgemeiner Lebenslauf, PDF"],\
"Резюме hh.ru «{hhTitle}»{value}":["hh.ru-Lebenslauf „",["hhTitle"],"“",["value"]],\
"Резюме hh.ru не выбрано":["Kein hh.ru-Lebenslauf gewählt"],\
"ваши ожидания":["Ihre Erwartung"],\
"Ваши ожидания внутри вилки":["Ihre Erwartung liegt innerhalb der Spanne"],\
"Ваши ожидания внутри оценки рынка":["Ihre Erwartung liegt innerhalb der Marktschätzung"],\
"Ваши ожидания выше вилки":["Ihre Erwartung liegt über der Spanne"],\
"Ваши ожидания выше оценки рынка":["Ihre Erwartung liegt über der Marktschätzung"],\
"Ваши ожидания ниже вилки":["Ihre Erwartung liegt unter der Spanne"],\
"Ваши ожидания ниже оценки рынка":["Ihre Erwartung liegt unter der Marktschätzung"],\
"вилка":["Spanne"],\
"Откуда это число":["Woher diese Zahl kommt"],\
"рынок":["Markt"],\
"Загружаем вакансию":["Stelle wird geladen"],\
"Не удалось открыть вакансию":["Die Stelle konnte nicht geöffnet werden"],\
"Открыть на сайте":["Auf der Website öffnen"],\
"Сравнение с одной вакансией — не оценка рынка":["Vergleich mit einer einzelnen Stelle, keine Marktschätzung"],\
"Будет плюсом":["Wünschenswert"],\
"Проверить: {text}":["Prüfen: ",["text"]],\
"Не удалось загрузить текст":["Der Text konnte nicht geladen werden"],\
"Читаем текст вакансии":["Stellenbeschreibung wird gelesen"],\
"Как откликнуться":["So bewerben Sie sich"],\
"Написать: {name}":[["name"]," schreiben"],\
"Участник сети":["Netzwerkmitglied"],\
"{matched} из {total} требований есть в профиле":["Ihr Profil deckt ",["matched"]," von ",["total"]," Anforderungen ab"],\
"{opening}: {count}, включая «{text}».":[["opening"],": ",["count"],", darunter „",["text"],"“."],\
"{opening}: {count}, самое сильное — «{text}».":[["opening"],": ",["count"],". Stärkste Übereinstimmung: „",["text"],"“."],\
"{opening}: {count}.":[["opening"],": ",["count"],"."],\
"Можно откликаться с оговоркой":["Bewerbung lohnt sich mit Einschränkung"],\
"Скорее не стоит":["Eher nicht bewerben"],\
"Спросят про «{text}» — в профиле это есть частично, подготовьте пример.":["Man wird Sie zu „",["text"],"“ fragen. Ihr Profil deckt es nur teilweise ab, bereiten Sie ein Beispiel vor."],\
"Спросят про «{text}» — в профиле этого нет, готовьте честный ответ.":["Man wird Sie zu „",["text"],"“ fragen. Das fehlt in Ihrem Profil, bereiten Sie eine ehrliche Antwort vor."],\
"Стоит откликаться":["Bewerbung lohnt sich"],\
"Сначала проверьте страну: удалённо только из {labels}, Россия в тексте не названа.":["Prüfen Sie zuerst das Land: remote nur aus ",["labels"],", Russland wird im Text nicht genannt."],\
"{circle, plural, =1 {1 круг} other {# круг}}":[["circle","plural",{"1":["1. Grad"],"2":["2. Grad"],"3":["3. Grad"],"one":["#",". Grad"],"other":["#",". Grad"]}]],\
"Мои связи в компании · {named}":["Meine Kontakte im Unternehmen · ",["named"]],\
"Рекрутер этой вакансии":["Recruiter dieser Stelle"],\
"Не удалось загрузить вакансию.":["Die Stelle konnte nicht geladen werden."],\
"Опубликована {date}":["Veröffentlicht am ",["date"]],\
"Похожие есть в подборке.":["Ähnliche finden Sie in Ihren Treffern."],\
"Не удалось открыть вакансию.":["Die Stelle konnte nicht geöffnet werden."],\
"Сравнение с одной вакансией":["Vergleich mit einer Stelle"],\
"Это не оценка рынка: процент считаем только по этому тексту.":["Das ist keine Marktschätzung: Der Prozentwert beruht nur auf diesem Text."],\
"Загрузите резюме, и посчитаем совпадение с этой вакансией.":["Laden Sie Ihren Lebenslauf hoch, dann sehen Sie, wie gut Sie zu dieser Stelle passen."],\
"Можно, с оговоркой":["Möglich, mit Einschränkung"],\
"Не удалось посчитать совпадение.":["Die Übereinstimmung konnte nicht berechnet werden."],\
"Новые расчёты появятся {day}.":["Neue Berechnungen erscheinen ",["day"],"."],\
"Новые расчёты появятся в следующем месяце.":["Neue Berechnungen erscheinen im nächsten Monat."],\
"Появится через минуту":["Fertig in einer Minute"],\
"Расчёты на месяц закончились":["Berechnungen für diesen Monat aufgebraucht"],\
"Совет ИИ-консультанта":["Tipp des KI-Coachs"],\
"Считаем совпадение":["Übereinstimmung wird berechnet"],\
"Да, расскажу":["Ja, ich erkläre es"],\
"Есть у вас такой опыт: «{text}»?":["Haben Sie diese Erfahrung: „",["text"],"“?"],\
"Откликнулись":["Bewerbung gesendet"],\
"Откликнулись {date}":["Bewerbung gesendet ",["date"]],\
"Сохранить вакансию":["Stelle merken"],\
"Удалённо · только из ЕС":["Remote · nur aus der EU"],\
"эта вакансия":["diese Stelle"],\
"Эта вакансия":["Diese Stelle"],\
"Ещё: не подходит, скрыть, поделиться":["Mehr: passt nicht, verbergen, teilen"],\
"Не удалось скопировать ссылку":["Der Link konnte nicht kopiert werden"],\
"Поделиться":["Teilen"],\
"Скрыта из подборки":["Aus Ihren Treffern ausgeblendet"],\
"Ссылка скопирована":["Link kopiert"],\
"vacancyText.hide":["Einklappen"],\
"Не удалось загрузить текст.":["Der Text konnte nicht geladen werden."],\
"нет в опыте":["nicht in der Erfahrung"],\
"Работодатель показывает его только после отклика.":["Der Arbeitgeber zeigt sie erst nach der Bewerbung."],\
"{matched} из {total, plural, one {# требования} other {# требований}} есть в вашем опыте":[["matched"]," von ",["total","plural",{"one":["#"," Anforderung"],"other":["#"," Anforderungen"]}]," in Ihrer Erfahrung vorhanden"],\
"{opening}: сильнее всего совпадает «{text}».":[["opening"],". Stärkste Übereinstimmung: „",["text"],"“."],\
"В вакансии {count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}.":["Die Stelle nennt ",["count","plural",{"one":["#"," Anforderung"],"other":["#"," Anforderungen"]}],"."],\
"Есть: {fact}":["Vorhanden: ",["fact"]],\
"Не всё есть в опыте: «{text}». Напишите в письме, как быстро осваивали новое.":["Nicht alles steckt in Ihrer Erfahrung: „",["text"],"“. Zeigen Sie im Anschreiben, wie schnell Sie Neues gelernt haben."],\
"Неизвестно":["Unbekannt"],\
"Нет в опыте":["Nicht in Ihrer Erfahrung"],\
"Пожелания «будет плюсом» процент не снижают.":["Wünschenswerte Punkte senken den Prozentwert nicht."],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total} дают {percent} %.":["Der Prozentwert zeigt, wie viele Anforderungen der Stelle Ihre Erfahrung abdeckt: ",["matched"]," von ",["total"]," ergeben ",["percent"]," %."],\
"Спросят про «{text}».":["Erwarten Sie eine Frage zu „",["text"],"“."],\
"Сравните текст с опытом сами.":["Vergleichen Sie den Text selbst mit Ihrer Erfahrung."],\
"Частично":["Teilweise"],\
"Частично: {fact}":["Teilweise: ",["fact"]],\
"Частичное совпадение считаем за половину.":["Eine teilweise Übereinstimmung zählt halb."],\
"{amount} {sign}":[["amount"]," ",["sign"]],\
"{amount} ₽":[["amount"]," ₽"],\
"{amount} тыс. ₽":[["amount"]," Tsd. ₽"],\
"{money} в месяц по курсу ЦБ на {day}":[["money"]," pro Monat zum Wechselkurs vom ",["day"]],\
"{money} по курсу ЦБ на {day}":[["money"]," zum Wechselkurs vom ",["day"]],\
"Ваши ожидания выше: здесь платят до {sum}.":["Ihre Erwartung liegt höher: Hier werden bis zu ",["sum"]," gezahlt."],\
"Ваши ожидания: от {amount}":["Ihre Erwartung: ab ",["amount"]],\
"до вычета налога":["vor Steuern"],\
"Можно просить от {sum}.":["Sie können ab ",["sum"]," verlangen."],\
"на руки":["netto"],\
"Рынок роли в {city}: {range}":["Markt für die Rolle in ",["city"],": ",["range"]],\
"Рынок роли: {range}":["Markt für die Rolle: ",["range"]],\
"Работодатель снял её {day}.":["Der Arbeitgeber hat sie am ",["day"]," entfernt."],\
"Работодатель снял её.":["Der Arbeitgeber hat sie entfernt."],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}} в этом месяце":["Noch ",["left","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]," in diesem Monat"],\
"На тарифе выше откликов больше.":["Mit einem höheren Tarif gibt es mehr Bewerbungen."],\
"Новые появятся {day}.":["Neue gibt es ",["day"],"."],\
"Сначала проверьте страну: работодатель нанимает только жителей ЕС":["Prüfen Sie zuerst das Land: Der Arbeitgeber stellt nur Einwohner der EU ein"],\
"Сначала проверьте страну. Работодатель нанимает только здесь: {countries}.":["Prüfen Sie zuerst das Land. Der Arbeitgeber stellt nur hier ein: ",["countries"],"."],\
"Письмо готово":["Anschreiben ist fertig"],\
"резюме «{resumeTitle}»":["Lebenslauf „",["resumeTitle"],"“"],\
"резюме «{resumeTitle}» подходит":["Lebenslauf „",["resumeTitle"],"“ passt"],\
"резюме «{resumeTitle}», есть пропуски":["Lebenslauf „",["resumeTitle"],"“, mit Lücken"],\
"резюме hh.ru не выбрано":["kein hh.ru-Lebenslauf gewählt"],\
"Через ваш hh.ru":["Über Ihr hh.ru"],\
"{count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}":[["count","plural",{"one":["#"," Anforderung"],"other":["#"," Anforderungen"]}]],\
"желательно":["wünschenswert"],\
"неизвестно":["unbekannt"],\
"нет в профиле":["nicht im Profil"],\
"следует из опыта: {impliedRole}":["ergibt sich aus Ihrer Erfahrung: ",["impliedRole"]],\
"Требования · {count}":["Anforderungen · ",["count"]],\
"Требования: {matched} из {total} есть в профиле":["Anforderungen: ",["matched"]," von ",["total"]," im Profil"],\
"частично · {quote}":["teilweise · ",["quote"]],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} с зарплатой":[["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," mit Gehaltsangabe"],\
"в вакансии":["in der Stellenanzeige"],\
"в вакансии {money}, курс ЦБ на {day}":[["money"]," in der Stellenanzeige, Wechselkurs vom ",["day"]],\
"Ваши ожидания — {value}":["Ihre Erwartung: ",["value"]],\
"рынка по роли нет":["keine Marktdaten für die Rolle"],\
"Рынка по этой роли нет: мало вакансий с зарплатой.":["Keine Marktdaten für diese Rolle: zu wenige Stellen mit Gehaltsangabe."],\
"рынок {range}":["Markt ",["range"]],\
"Рынок по роли {range}":["Markt für diese Rolle: ",["range"]],\
"Шкала: {head}":["Skala: ",["head"]],\
"Шкала: {head}; ваши ожидания {mine} отмечены":["Skala: ",["head"],"; Ihre Erwartung ",["mine"]," ist markiert"],\
"Шкала: {head}; вилка вакансии и ваши ожидания {mine} отмечены":["Skala: ",["head"],"; Spanne der Stelle und Ihre Erwartung ",["mine"]," sind markiert"],\
"Шкала: {head}; вилка вакансии отмечена":["Skala: ",["head"],"; Spanne der Stelle ist markiert"],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}}":["Noch ",["left","plural",{"one":["#"," Bewerbung"],"other":["#"," Bewerbungen"]}]],\
"hh.ru — письмо и ваше резюме":["hh.ru: Anschreiben und Ihr Lebenslauf"],\
"Откликнуться на hh.ru":["Auf hh.ru bewerben"],\
"Открыть вакансию на {name}":["Stelle auf ",["name"]," öffnen"],\
"Открыть на {name}":["Auf ",["name"]," öffnen"],\
"Пост в Telegram":["Telegram-Beitrag"],\
"Сайт компании — анкета из {count, plural, one {# вопроса} other {# вопросов}}":["Firmenwebsite: Fragebogen mit ",["count","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}]],\
"Через знакомого — {name}":["Über einen Bekannten: ",["name"]],\
"Через знакомого: {name}":["Über einen Bekannten: ",["name"]],\
"{cities}, ещё {rest}":[["cities"],", ",["rest"]," weitere"],\
"{sum} в час":[["sum"]," pro Stunde"],\
"В вакансии {original}; {rates}":["Laut Stelle ",["original"],"; ",["rates"]],\
"В валюте оценки {original}; {rates}":["In der Schätzwährung ",["original"],"; ",["rates"]],\
"курс ЦБ на {date}":["Wechselkurs vom ",["date"]],\
"курс ЦБ на {date}: {pairs}":["Wechselkurs vom ",["date"],": ",["pairs"]],\
"сильное":["stark"],\
"слабое":["schwach"],\
"Удалённо · везде":["Remote · überall"],\
"хорошее":["gut"],\
"частичное":["teilweise"],\
"Вилка {caption}":["Spanne ",["caption"]],\
"Знакомый: {friend}":["Sie kennen: ",["friend"]],\
"Открыть полностью":["Ganze Stelle öffnen"],\
"Сводка: {canonicalTitle} · {company}":["Übersicht: ",["canonicalTitle"]," · ",["company"]],\
"Требования из текста вакансии сверены с опытом в профиле: есть в профиле — целиком, частично — наполовину.":["Wir gleichen die Anforderungen der Stellenanzeige mit der Erfahrung in Ihrem Profil ab. Was Sie haben, zählt voll, Teilübereinstimmungen zählen halb."],\
"Зарплата от — в условиях поиска":["Das Mindestgehalt steht in Ihren Suchkriterien"],\
"локации":["Orte"],\
"Найти: {label}":["Finden: ",["label"]],\
"Остальные":["Weitere"],\
"роли":["Rollen"],\
"Частые":["Häufig"],\
" · по возрастанию":[" · aufsteigend"],\
" · по убыванию":[" · absteigend"],\
"Дата · {date}":["Datum · ",["date"]],\
"Локации · {count}":["Orte · ",["count"]],\
"Показать {shown, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":[["shown","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," anzeigen"],\
"Показать {shown}":[["shown"]," anzeigen"],\
"Роли · {count}":["Rollen · ",["count"]],\
"Сбросить фильтры":["Filter zurücksetzen"],\
"Формат · {count}":["Arbeitsform · ",["count"]],\
"+ ещё {rest}":["+ ",["rest"]," weitere"],\
"Все фильтры":["Alle Filter"],\
"Фильтры вакансий":["Stellenfilter"],\
"Фильтры: {kind}":["Filter: ",["kind"]],\
"Показать скрытые":["Ausgeblendete anzeigen"],\
"Вернуть в подборку":["Zu den Treffern zurück"],\
"Возвращаем…":["Wird zurückgeholt…"],\
"Действия: {name}":["Aktionen: ",["name"]],\
"Скопировать ссылку":["Link kopieren"],\
"У вакансии нет ссылки":["Diese Stelle hat keinen Link"],\
"Ещё действия":["Weitere Aktionen"],\
"Загружаем скрытые…":["Ausgeblendete Stellen werden geladen…"],\
"Почему скрыто: {name}":["Warum ausgeblendet: ",["name"]],\
"скрыто":["ausgeblendet"],\
"Скрытые вакансии":["Ausgeblendete Stellen"],\
"Скрытые вакансии не загрузились":["Verborgene Stellen wurden nicht geladen"],\
"Скрытых вакансий нет":["Keine ausgeblendeten Stellen"],\
"Вакансии по опыту показаны без процента":["Stellen nach Ihrer Erfahrung werden ohne Prozentwert angezeigt"],\
"Выберите роль, и посчитаем совпадение":["Wählen Sie eine Rolle, dann berechnen wir die Übereinstimmung"],\
"Загружаем подборку…":["Treffer werden geladen…"],\
"Опыта в профиле нет":["Keine Erfahrung im Profil"],\
"Отметки «сохранено» и «откликнулись» не загрузились.":["Die Markierungen „Gespeichert“ und „Beworben“ wurden nicht geladen."],\
"Отметки «сохранено» и «откликнулся» не загрузились":["Die Markierungen „Gespeichert“ und „Beworben“ wurden nicht geladen"],\
"По фильтрам ничего":["Nichts für diese Filter"],\
"Подборка не обновилась":["Ihre Treffer wurden nicht aktualisiert"],\
"Подборка не отсортировалась":["Ihre Treffer wurden nicht sortiert"],\
"Профиль пуст":["Ihr Profil ist leer"],\
"Снять условие":["Filter entfernen"],\
"Напишем, когда появятся новые.":["Wir melden uns, sobald neue erscheinen."],\
"нет профиля":["noch kein Profil"],\
"Сортируем подборку…":["Treffer werden sortiert…"],\
"Требования из текста вакансии · {count}":["Anforderungen aus der Stellenbeschreibung · ",["count"]],\
"Вы добавили":["Von Ihnen hinzugefügt"],\
"Действия: {title}":["Aktionen: ",["title"]],\
"Сравнение с одной вакансией, не оценка рынка":["Vergleich mit einer Stelle, keine Marktschätzung"],\
"{matched} из {total}<h> требований есть в профиле</h>":[["matched"]," von ",["total"],"<h> Anforderungen im Profil</h>"],\
"ваша вакансия, видна только вам":["Ihre Stelle, nur für Sie sichtbar"],\
"Ваша вакансия: {title}":["Ihre Stelle: ",["title"]],\
"ваша<h>, видна только вам</h>":["Ihre<h>, nur für Sie sichtbar</h>"],\
"Видна только вам":["Nur für Sie sichtbar"],\
"всего {total} треб.":["insgesamt ",["total"]," Anf."],\
"Ещё действия: {ownName}":["Weitere Aktionen: ",["ownName"]],\
"мало требований":["wenige Anforderungen"],\
"по {total} треб.":["aus ",["total"]," Anf."],\
"Раскрыть":["Aufklappen"],\
"совпадение, {tier}":["Übereinstimmung, ",["tier"]],\
"считаем":["wird berechnet"],\
"считаем…":["wird berechnet…"],\
"Убрать из сохранённых":["Aus Gemerkt entfernen"],\
"Удалить: {title}":["Löschen: ",["title"]],\
"Вставить текст":["Text einfügen"],\
"Закрыть: своя вакансия":["Schließen: eigene Stelle"],\
"На странице нет текста вакансии":["Auf der Seite steht keine Stellenbeschreibung"],\
"Проверить свою вакансию":["Eigene Stelle prüfen"],\
"Своих вакансий уже {max} — это предел":["Sie haben das Limit von ",["max"]," eigenen Stellen erreicht"],\
"Своя вакансия":["Eigene Stelle"],\
"Ссылка или текст вакансии":["Link oder Text der Stelle"],\
"Страница не открылась":["Die Seite wurde nicht geöffnet"],\
"Читаем вакансию…":["Stelle wird gelesen…"],\
"Этот сайт не разрешает читать страницу":["Diese Website erlaubt das Lesen der Seite nicht"],\
"новые":["neueste"],\
"по столбцу «{column}»":["nach „",["column"],"“"],\
"с большей зарплатой":["höchstes Gehalt"],\
"с большим совпадением":["beste Übereinstimmung"],\
"В подборке одна роль":["Ihre Treffer umfassen eine Rolle"],\
"Все роли на {upgrade}":["Alle Rollen mit ",["upgrade"]],\
"Выбрано {selected} из {max} ролей":[["selected"]," von ",["max"]," Rollen gewählt"],\
"Другие роли на {upgrade}":["Andere Rollen mit ",["upgrade"]],\
"На Free роль можно менять раз в месяц":["Mit Free können Sie die Rolle einmal im Monat ändern"],\
"Сменить роль можно {day}":["Die Rolle können Sie am ",["day"]," ändern"],\
"дд.мм":["TT.MM"],\
"Когда откликнулись, дд.мм":["Bewerbungsdatum, TT.MM"],\
"Мало денег":["Zu wenig Gehalt"],\
"Назад к действиям":["Zurück zu den Aktionen"],\
"Не та компания":["Falsches Unternehmen"],\
"Не те условия":["Falsche Konditionen"],\
"Нет такой даты":["Dieses Datum gibt es nicht"],\
"Отметить":["Markieren"],\
"Скрываем…":["Wird ausgeblendet…"],\
"Скрыть вакансию":["Stelle ausblenden"],\
"Уже неактуально":["Nicht mehr aktuell"],\
"Уже откликнулись":["Schon beworben"],\
"Закрытые сохранённые вакансии":["Geschlossene gespeicherte Stellen"],\
"{count, plural, one {сохранённая вакансия} few {сохранённые вакансии} many {сохранённых вакансий} other {сохранённые вакансии}}":[["count","plural",{"one":["gespeicherte Stelle"],"other":["gespeicherte Stellen"]}]],\
"Загружаем сохранённые вакансии":["Gespeicherte Stellen werden geladen"],\
"Не удалось удалить. Попробуйте ещё раз.":["Löschen nicht möglich. Versuchen Sie es erneut."],\
"Перейти в подборку":["Zu den Treffern"],\
"Сохранённые вакансии":["Gemerkte Stellen"],\
"Сохранённые вакансии не загрузились":["Gespeicherte Stellen wurden nicht geladen"],\
"Сохранённых вакансий нет":["Keine gemerkten Stellen"],\
"Сохраните вакансию закладкой в подборке, и она появится здесь":["Speichern Sie eine Stelle mit dem Lesezeichen in den Treffern, dann erscheint sie hier"],\
"Проверить {count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":[["count","plural",{"one":["#"," Fähigkeit"],"other":["#"," Fähigkeiten"]}]," prüfen"],\
"Не скрыто вакансий: {failed}":["Nicht verborgene Stellen: ",["failed"]],\
"Не удалось разобрать подборку":["Ihre Treffer konnten nicht ausgewertet werden"],\
"Подборка слабо совпадает · подходит <n>{keep}</n> из <n>{total}</n>":["Diese Treffer passen kaum · <n>",["keep"],"</n> von <n>",["total"],"</n> passen"],\
"Разбираем <n>{total}</n> {total, plural, one {вакансию} few {вакансии} many {вакансий} other {вакансии}}…":["<n>",["total"],"</n> ",["total","plural",{"one":["Stelle wird"],"other":["Stellen werden"]}]," ausgewertet…"],\
"Разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Die ersten <n>",["total"],"</n> von <n>",["pool"],"</n> ",["pool","plural",{"one":["Stelle"],"other":["Stellen"]}]," ausgewertet"],\
"Скрывать нечего: вакансия подходит":["Nichts zu verbergen: Die Stelle passt"],\
"Скрывать нечего: все <n>{total}</n> {total, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} подходят":["Nichts zu verbergen: ",["total","plural",{"one":["die"],"other":["alle"]}]," <n>",["total"],"</n> ",["total","plural",{"one":["Stelle passt"],"other":["Stellen passen"]}]],\
"Скрывать нечего: разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Nichts zu verbergen: Die ersten <n>",["total"],"</n> von <n>",["pool"],"</n> ",["pool","plural",{"one":["Stelle"],"other":["Stellen"]}]," ausgewertet"],\
"Скрыть выбранные · <n>{count}</n>":["Ausgewählte verbergen · <n>",["count"],"</n>"],\
"Вы откликнулись":["Sie haben sich beworben"],\
"Выберите роль":["Rolle wählen"],\
"Ещё: не подходит, скрыть, поделиться. {name}":["Mehr: passt nicht, verbergen, teilen. ",["name"]],\
"Скрыть: {name}":["Ausblenden: ",["name"]],\
"Вакансии: таблица с сортировкой по столбцам":["Stellen: Tabelle mit sortierbaren Spalten"],\
"Город и формат":["Stadt und Format"],\
"Действия":["Aktionen"],\
"Как пересчитаны деньги":["So werden Gehälter umgerechnet"],\
"сортировать":["sortieren"],\
"{line}. Можно просить от {from}":[["line"],". Sie können ab ",["from"]," verlangen"],\
"{text}, вы просите от {floor}":[["text"],", Sie wünschen ab ",["floor"]],\
"В компании из «Мои связи»: <b>{name}</b>":["Im Unternehmen aus „Meine Kontakte“: <b>",["name"],"</b>"],\
"В компании из «Мои связи»: <b>{name}</b> и ещё {rest}":["Im Unternehmen aus „Meine Kontakte“: <b>",["name"],"</b> und ",["rest"]," weitere"],\
"Деньги:":["Gehalt:"],\
"Задачи:":["Aufgaben:"],\
"Не хватает: {skills}.":["Fehlt: ",["skills"],"."],\
"Требования:":["Anforderungen:"],\
"Без откликов":["Nicht beworben"],\
"в России":["in Russland"],\
"Где: {where}":["Wo: ",["where"]],\
"Дата: {dateLabel}":["Datum: ",["dateLabel"]],\
"За неделю":["Letzte Woche"],\
"за рубежом":["im Ausland"],\
"От {thousands} тыс. {sign}":["Ab ",["thousands"]," Tsd. ",["sign"]],\
"с переездом":["mit Umzug"],\
"Убрать: {drop}":["Entfernen: ",["drop"]],\
"удалённо из любой страны":["remote aus jedem Land"],\
"удалённо из России":["remote aus Russland"],\
"Формат: {formats}":["Format: ",["formats"]],\
"{total, plural, one {Все # вакансия} few {Все # вакансии} many {Все # вакансий} other {Все # вакансии}}":[["total","plural",{"one":["Alle ","#"," Stelle"],"other":["Alle ","#"," Stellen"]}]],\
"Все роли":["Alle Rollen"],\
"Добавьте опыт, и увидите, какие вакансии вам подходят.":["Fügen Sie Ihre Erfahrung hinzu, um zu sehen, welche Stellen zu Ihnen passen."],\
"Загружаем скрытые":["Ausgeblendete werden geladen"],\
"Искать по фильтрам можно уже сейчас.":["Mit Filtern können Sie schon jetzt suchen."],\
"Показано {shown} из {total}{own, plural, =0 {} =1 { и ваша вакансия} other { и ваши вакансии}}":["Angezeigt: ",["shown"]," von ",["total"],["own","plural",{"0":[],"one":[" und Ihre eigene Stelle"],"other":[" und Ihre eigenen Stellen"]}]],\
"Почему скрыто: {canonicalTitle}":["Warum verborgen: ",["canonicalTitle"]],\
"Скрытые вакансии не загрузились.":["Verborgene Stellen wurden nicht geladen."],\
"Скрытые вами":["Von Ihnen ausgeblendet"],\
"Скрытые вами · {total}":["Von Ihnen ausgeblendet · ",["total"]],\
"помогают с переездом":["Hilfe beim Umzug"],\
"Где уже откликнулись":["Schon beworben"],\
"Деньги от, в месяц":["Gehalt ab, pro Monat"],\
"За месяц":["Letzter Monat"],\
"Найти город":["Stadt finden"],\
"Найти роль":["Rolle finden"],\
"Новые":["Neueste"],\
"Открыть условия поиска":["Suchkriterien öffnen"],\
"С большей зарплатой":["Höchstes Gehalt"],\
"С большим совпадением":["Beste Übereinstimmung"],\
"С переездом":["Mit Umzug"],\
"Скрытые мной":["Von mir ausgeblendet"],\
"{verdict, select, below {ожидания ниже вилки} inside {ожидания внутри вилки} other {ожидания выше вилки}}":[["verdict","select",{"below":["Ihre Erwartung liegt unter der Spanne"],"inside":["Ihre Erwartung liegt innerhalb der Spanne"],"other":["Ihre Erwartung liegt über der Spanne"]}]],\
"{verdict, select, below {ожидания ниже оценки} inside {ожидания внутри оценки} other {ожидания выше оценки}}":[["verdict","select",{"below":["Ihre Erwartung liegt unter der Schätzung"],"inside":["Ihre Erwartung liegt innerhalb der Schätzung"],"other":["Ihre Erwartung liegt über der Schätzung"]}]],\
"{one} «{value}»":[["one"]," „",["value"],"“"],\
"30 дней":["30 Tage"],\
"7 дней":["7 Tage"],\
"90 дней":["90 Tage"],\
"дату":["Datum"],\
"деньги":["Gehalt"],\
"Деньги от {thousands} тыс. {sign}":["Gehalt ab ",["thousands"]," Tsd. ",["sign"]],\
"дирхамы":["Dirham"],\
"Локации":["Orte"],\
"Локация":["Ort"],\
"Любая":["Beliebig"],\
"от {thousands} тыс. {sign}":["ab ",["thousands"]," Tsd. ",["sign"]],\
"Роли: выбрано {count}":["Rollen: ",["count"]," gewählt"],\
"формат":["Arbeitsform"],\
"Формат «{formats}»":["Arbeitsform „",["formats"],"“"],\
"Скрыто {day}":["Ausgeblendet am ",["day"]],\
"Вакансия требует права на работу, которого нет в профиле":["Die Stelle verlangt eine Arbeitserlaubnis, die in Ihrem Profil fehlt"],\
"Регион вакансии не входит в ваши условия поиска":["Die Region der Stelle gehört nicht zu Ihren Suchkriterien"],\
"Роль вакансии не входит в ваши условия поиска":["Die Rolle der Stelle gehört nicht zu Ihren Suchkriterien"],\
"Требования в тексте не нашлись":["In der Beschreibung wurden keine Anforderungen gefunden"],\
"Уровень вакансии не входит в ваши условия поиска":["Das Level der Stelle gehört nicht zu Ihren Suchkriterien"],\
"Формат работы не входит в ваши условия поиска":["Die Arbeitsform gehört nicht zu Ihren Suchkriterien"],\
"Не удалось снять условие. Попробуйте ещё раз.":["Der Filter konnte nicht entfernt werden. Versuchen Sie es erneut."],\
"С условием «{label}» вакансий нет":["Keine Stellen mit „",["label"],"“"],\
"Не удалось вернуть вакансий: {failed}":["Nicht wiederhergestellte Stellen: ",["failed"]],\
"Не удалось добавить":["Hinzufügen nicht möglich"],\
"Не удалось изменить сохранённые. Попробуйте ещё раз.":["Ihre gespeicherten Stellen konnten nicht geändert werden. Versuchen Sie es erneut."],\
"Убрано из сохранённых":["Aus Gemerkt entfernt"],\
"{head} и {last}":[["head"]," und ",["last"]],\
"{matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требований}} есть в вашем опыте":[["matched"]," von ",["total","plural",{"one":["#"," Anforderung"],"other":["#"," Anforderungen"]}]," in Ihrer Erfahrung vorhanden"],\
"добавьте опыт":["Erfahrung hinzufügen"],\
"откройте вакансию":["Stelle öffnen"],\
"посчитаем совпадение":["wir berechnen die Übereinstimmung"],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total}{partial, plural, =0 {} other { и ещё # частично}} дают {percent} %. Пожелания «будет плюсом» процент не снижают.":["Der Prozentwert zeigt, wie viele Anforderungen der Stelle Ihre Erfahrung abdeckt: ",["matched"]," von ",["total"],["partial","plural",{"0":[],"one":[" und ","#"," teilweise"],"other":[" und ","#"," teilweise"]}]," ergeben ",["percent"]," %. Wünschenswerte Punkte senken ihn nicht."],\
"текст скрыт":["Text verborgen"],\
"Подборка ещё собирается. Обновите экран через минуту.":["Ihre Treffer werden noch zusammengestellt. Aktualisieren Sie die Seite in einer Minute."],\
"1 {sign} = {rate} ₽":["1 ",["sign"]," = ",["rate"]," ₽"],\
"Зарплата ниже ожиданий":["Gehalt unter Erwartung"],\
"Не подходят условия":["Konditionen passen nicht"],\
"Не та компания или отрасль":["Falsches Unternehmen oder falsche Branche"],\
"Не та роль":["Falsche Rolle"],\
"Неактуально или дубль":["Veraltet oder Duplikat"],\
"Открыть на сайте работодателя":["Auf der Website des Arbeitgebers öffnen"],\
"Открыть пост в Telegram":["Telegram-Beitrag öffnen"],\
"По этой вакансии уже есть отклик":["Für diese Stelle gibt es schon eine Bewerbung"],\
"Запись не началась":["Die Aufnahme wurde nicht gestartet"],\
"Не удалось распознать запись":["Die Aufnahme konnte nicht erkannt werden"],\
"Зарплата от, {currency} в месяц":["Gehalt ab, ",["currency"]," pro Monat"],\
"Сервер не подтвердил решение. Попробуйте ещё раз.":["Der Server hat die Entscheidung nicht bestätigt. Versuchen Sie es erneut."],\
"вилка не считается":["keine Spanne berechnet"],\
"до {max} тыс. ₽":["bis ",["max"]," Tsd. ₽"],\
"от {min} тыс. ₽":["ab ",["min"]," Tsd. ₽"],\
"вилка по {count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}} с зарплатой":["Spanne basiert auf ",["count","plural",{"one":["#"," Stelle"],"other":["#"," Stellen"]}]," mit Gehaltsangabe"],\
"Гипотеза консультанта: {reason}. Это вывод из профиля, пока не проверенный.":["Vorschlag Ihres KI-Coachs: ",["reason"],". Das ist eine Schlussfolgerung aus Ihrem Profil und noch nicht geprüft."],\
"Гипотеза по рынку: {vacancies} с этим названием в функциях вашего опыта{basis}. Подходит ли она вам, пока не проверено.":["Vorschlag vom Markt: ",["vacancies"]," mit diesem Titel in den Funktionen Ihrer Erfahrung",["basis"],". Ob sie zu Ihnen passt, ist noch nicht geprüft."],\
"Дозаполнить":["Ergänzen"],\
"Мало данных":["Zu wenig Daten"],\
"Профиль, Навыки":["Profil, Fähigkeiten"],\
"Роль перейдёт в «Навыки проверены», а подтверждённые навыки войдут в сопоставление с вакансиями.":["Die Rolle wechselt zu „Fähigkeiten geprüft“, und die bestätigten Fähigkeiten fließen in den Abgleich mit Stellen ein."],\
"сайты компаний":["Firmenwebsites"],\
"Сверка с требованиями {vacancies}, {date}.":["Abgeglichen mit den Anforderungen von ",["vacancies"],", ",["date"],"."],\
"Сверка с требованиями {vacancies}.":["Abgeglichen mit den Anforderungen von ",["vacancies"],"."],\
"Требования не сверены: вакансий роли пока не найдено.":["Anforderungen nicht abgeglichen: Für diese Rolle wurden noch keine Stellen gefunden."],\
"Требования не сверены: найдено только {vacancies}, нужно от {needed}.":["Anforderungen nicht abgeglichen: nur ",["vacancies"]," gefunden, nötig sind mindestens ",["needed"],"."],\
"Ответ сервиса не разобран.":["Die Antwort des Dienstes konnte nicht gelesen werden."],\
"{label} подключён. Профиль не изменился.":[["label"]," ist verbunden. Ihr Profil hat sich nicht geändert."],\
"Вход выполнен, но выбранное резюме прочитать не удалось. Повторите подключение или загрузите резюме файлом.":["Sie sind angemeldet, aber der ausgewählte Lebenslauf konnte nicht gelesen werden. Verbinden Sie erneut oder laden Sie den Lebenslauf als Datei hoch."],\
"Вход на площадку выполнен, но резюме там пока нет. Создайте резюме на площадке или загрузите файл здесь.":["Sie sind angemeldet, aber dort gibt es noch keinen Lebenslauf. Erstellen Sie einen auf dem Portal oder laden Sie hier eine Datei hoch."],\
"Вы вышли из OpenQareer. Войдите снова и повторите подключение площадки.":["Sie wurden von OpenQareer abgemeldet. Melden Sie sich erneut an und verbinden Sie das Jobportal noch einmal."],\
"Вы вышли из OpenQareer. Войдите снова, чтобы увидеть подключения.":["Sie wurden von OpenQareer abgemeldet. Melden Sie sich erneut an, um Ihre Verbindungen zu sehen."],\
"Данные с {platform} прочитаны, но сохранить не удалось. Повторите подключение.":["Die Daten von ",["platform"]," wurden gelesen, konnten aber nicht gespeichert werden. Verbinden Sie erneut."],\
"Из {label} сохранено {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Von ",["label"]," gespeichert: ",["count","plural",{"one":["#"," Fakt"],"other":["#"," Fakten"]}],"."],\
"Не удалось проверить подключения. Повторите после восстановления соединения.":["Die Verbindungen konnten nicht geprüft werden. Versuchen Sie es erneut, sobald die Internetverbindung wieder besteht."],\
"Подключённые площадки":["Verbundene Jobportale"],\
"Проверяем подключения…":["Verbindungen werden geprüft …"],\
"Профиль заменён данными с {platform}: {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Das Profil wurde durch Daten von ",["platform"]," ersetzt: ",["count","plural",{"one":["#"," Fakt"],"other":["#"," Fakten"]}],"."],\
"Резюме прочитано, но сохранить не удалось. Повторите подключение — статус площадки не изменился.":["Der Lebenslauf wurde gelesen, konnte aber nicht gespeichert werden. Verbinden Sie erneut; der Status des Jobportals hat sich nicht geändert."],\
"Войдите в открывшемся окне. Пароль вводится на странице площадки, мы его не видим.":["Melden Sie sich im geöffneten Fenster an. Das Passwort geben Sie auf der Seite des Jobportals ein, wir sehen es nicht."],\
"Ждём вход":["Warten auf die Anmeldung"],\
"Окно входа":["Anmeldefenster"],\
"Вход в hh.ru выполнен, но список резюме прочитать не удалось. Откройте окно входа ещё раз или загрузите PDF-резюме.":["Sie sind bei hh.ru angemeldet, aber die Liste Ihrer Lebensläufe konnte nicht gelesen werden. Öffnen Sie das Anmeldefenster erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"Вход выполнен — читаем список ваших резюме…":["Sie sind angemeldet. Ihre Lebensläufe werden gelesen …"],\
"Вход проходит на странице самой hh.ru, в вашей собственной сессии. После входа OpenQareer сам загрузит резюме и закроет окно. Если резюме несколько, вы выберете нужное.":["Die Anmeldung erfolgt auf der Seite von hh.ru selbst, in Ihrer eigenen Sitzung. Danach lädt OpenQareer den Lebenslauf und schließt das Fenster. Bei mehreren Lebensläufen wählen Sie den passenden aus."],\
"Выберите резюме для импорта":["Lebenslauf zum Import auswählen"],\
"Загружаем страницу hh.ru…":["Die hh.ru-Seite wird geladen …"],\
"Импортировать выбранное резюме":["Ausgewählten Lebenslauf importieren"],\
"Импортируем…":["Import läuft …"],\
"Импортируйте резюме в профиль":["Lebenslauf ins Profil importieren"],\
"Окно закрыто, вход не завершён. Подключение не изменилось.":["Das Fenster wurde geschlossen, bevor die Anmeldung abgeschlossen war. Die Verbindung hat sich nicht geändert."],\
"Открываем окно входа hh.ru…":["Das hh.ru-Anmeldefenster wird geöffnet …"],\
"Подключаем…":["Verbindung wird hergestellt …"],\
"Подключение hh.ru":["hh.ru verbinden"],\
"Резюме hh.ru для откликов":["hh.ru-Lebenslauf für Bewerbungen"],\
"Сессия hh.ru истекла. Войдите снова в открытом окне.":["Ihre hh.ru-Sitzung ist abgelaufen. Melden Sie sich im geöffneten Fenster erneut an."],\
"Войдите в LinkedIn в отдельном окне. Веб-версия не может прочитать страницу и не обновит профиль.":["Melden Sie sich bei LinkedIn in einem separaten Fenster an. Die Webversion kann diese Seite nicht lesen, daher wird Ihr Profil nicht aktualisiert."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите подключение или загрузите PDF-экспорт.":["Sie sind bei LinkedIn angemeldet, aber die Profildaten konnten nicht abgerufen werden. Verbinden Sie erneut oder laden Sie einen PDF-Export hoch."],\
"Вход выполнен — читаем ваш профиль…":["Sie sind angemeldet. Ihr Profil wird gelesen …"],\
"Вход проходит на странице самого LinkedIn, в вашей собственной сессии. После входа OpenQareer сам загрузит профиль и закроет окно.":["Die Anmeldung erfolgt auf der Seite von LinkedIn selbst, in Ihrer eigenen Sitzung. Danach lädt OpenQareer das Profil und schließt das Fenster."],\
"Загружаем страницу LinkedIn…":["Die LinkedIn-Seite wird geladen …"],\
"Открыть окно входа в LinkedIn":["LinkedIn-Anmeldefenster öffnen"],\
"Подключение LinkedIn":["LinkedIn verbinden"],\
"Подключить снова":["Erneut verbinden"],\
"Сессия LinkedIn истекла. Войдите снова в открытом окне.":["Ihre LinkedIn-Sitzung ist abgelaufen. Melden Sie sich im geöffneten Fenster erneut an."],\
"LinkedIn: импорт идёт в фоне…":["LinkedIn: Import läuft im Hintergrund …"],\
"LinkedIn: сохраняем профиль…":["LinkedIn: Profil wird gespeichert …"],\
"LinkedIn: читаем профиль в фоне…":["LinkedIn: Profil wird im Hintergrund gelesen …"],\
"LinkedIn: читаем разделы в фоне, {read} из {total}":["LinkedIn: Abschnitte werden im Hintergrund gelesen, ",["read"]," von ",["total"]],\
"{connected} подключён без импорта":[["connected"]," ist ohne Import verbunden"],\
"Заменить профиль данными с {connected}":["Profil durch Daten von ",["connected"]," ersetzen"],\
"Заменяем…":["Wird ersetzt …"],\
"Профиль собран из {source} и не изменился. {connected} работает для откликов и контактов. Если хотите строить профиль по {connected}, замените его: факты и резюме из {source} уйдут из профиля, исправленные вами факты останутся.":["Ihr Profil basiert auf ",["source"]," und hat sich nicht geändert. ",["connected"]," funktioniert für Bewerbungen und Kontakte. Wenn Sie Ihr Profil auf Basis von ",["connected"]," aufbauen möchten, ersetzen Sie es: Fakten und Lebensläufe von ",["source"]," verschwinden aus dem Profil, von Ihnen korrigierte Fakten bleiben erhalten."],\
"{label} отключён, но вход в {label} на этом устройстве забыть не удалось. Перезапустите приложение и отключите {label} ещё раз.":[["label"]," wurde getrennt, aber die Anmeldung bei ",["label"]," konnte auf diesem Gerät nicht gelöscht werden. Starten Sie die App neu und trennen Sie ",["label"]," erneut."],\
"{label} отключён. OpenQareer сессию {label} не хранит.":[["label"]," wurde getrennt. OpenQareer speichert Ihre ",["label"],"-Sitzung nicht."],\
"{label} отключён. Входы в LinkedIn и hh.ru на этом устройстве забыты.":[["label"]," wurde getrennt. Die Anmeldungen bei LinkedIn und hh.ru wurden auf diesem Gerät gelöscht."],\
"Импортированные данные остаются в вашем профиле; удалить их можно отдельно в разделе данных.":["Importierte Daten bleiben in Ihrem Profil; Sie können sie separat im Bereich „Daten“ löschen."],\
"Не удалось отключить {label}. Сохранённый снимок подключения не изменён; повторите позже.":[["label"]," konnte nicht getrennt werden. Der gespeicherte Verbindungsstand hat sich nicht geändert; versuchen Sie es später erneut."],\
"{name} недоступен с текущего сетевого маршрута — окно входа останется пустым. Загрузите PDF-резюме или смените сеть.":[["name"]," ist über Ihre aktuelle Netzwerkroute nicht erreichbar, das Anmeldefenster bleibt daher leer. Laden Sie einen Lebenslauf als PDF hoch oder wechseln Sie das Netzwerk."],\
"Адрес входа {name} не прошёл проверку безопасности. Обновите приложение до свежей версии.":["Die ",["name"],"-Anmeldeadresse hat die Sicherheitsprüfung nicht bestanden. Aktualisieren Sie die App auf die neueste Version."],\
"Браузер заблокировал окно входа {name}. Разрешите всплывающие окна для этого сайта или используйте приложение OpenQareer для компьютера.":["Der Browser hat das ",["name"],"-Anmeldefenster blockiert. Erlauben Sie Pop-ups für diese Website oder nutzen Sie die OpenQareer-Desktop-App."],\
"Защищённый EU-маршрут {name} активен":["Die geschützte EU-Route zu ",["name"]," ist aktiv"],\
"Окно входа {name} ещё не привязано к вашему кабинету. Подождите пару секунд и повторите попытку.":["Das ",["name"],"-Anmeldefenster ist noch nicht mit Ihrem Konto verknüpft. Warten Sie einige Sekunden und versuchen Sie es erneut."],\
"Окно входа {name} закрыто. Откройте его снова и завершите вход.":["Das ",["name"],"-Anmeldefenster ist geschlossen. Öffnen Sie es erneut und schließen Sie die Anmeldung ab."],\
"Окно входа {name} можно открыть только в приложении или браузере.":["Das ",["name"],"-Anmeldefenster lässt sich nur in der App oder im Browser öffnen."],\
"Окно входа {name} создалось, но приложение не получило к нему доступ. Перезапустите OpenQareer и повторите попытку или загрузите PDF-резюме.":["Das ",["name"],"-Anmeldefenster wurde erstellt, aber die App erhielt keinen Zugriff darauf. Starten Sie OpenQareer neu und versuchen Sie es erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"Открыть окно входа {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["Das ",["name"],"-Anmeldefenster konnte nicht geöffnet werden. Versuchen Sie es erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"Приложение не смогло открыть окно входа {name}. Перезапустите его и повторите попытку.":["Die App konnte das ",["name"],"-Anmeldefenster nicht öffnen. Starten Sie sie neu und versuchen Sie es erneut."],\
"Проверить маршрут до {name} не удалось. Окно входа всё равно откроется — если оно останется пустым, загрузите PDF-резюме.":["Die Route zu ",["name"]," konnte nicht geprüft werden. Das Anmeldefenster wird trotzdem geöffnet; bleibt es leer, laden Sie einen Lebenslauf als PDF hoch."],\
"Проверить маршрут до {name} не удалось. Окно входа откроется через защищённый EU-маршрут.":["Die Route zu ",["name"]," konnte nicht geprüft werden. Das Anmeldefenster wird über die geschützte EU-Route geöffnet."],\
"Проверить сессию {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["Ihre ",["name"],"-Sitzung konnte nicht geprüft werden. Versuchen Sie es erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"Проверяем доступность {name}…":["Erreichbarkeit von ",["name"]," wird geprüft …"],\
"Прямой маршрут до {name} закрыт. Окно входа откроется через защищённый EU-маршрут.":["Die direkte Route zu ",["name"]," ist gesperrt. Das Anmeldefenster wird über die geschützte EU-Route geöffnet."],\
"Прямой маршрут до {name} сейчас работает":["Die direkte Route zu ",["name"]," funktioniert gerade"],\
"Страница {name} не загрузилась в окне сессии. Проверьте соединение и повторите попытку или загрузите PDF-резюме.":["Die ",["name"],"-Seite wurde im Sitzungsfenster nicht geladen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"hh.ru запросил одноразовый код — введите его в окне входа.":["hh.ru verlangt einen Einmalcode. Geben Sie ihn im Anmeldefenster ein."],\
"hh.ru показывает проверку — пройдите её в окне входа.":["hh.ru zeigt eine Sicherheitsprüfung. Schließen Sie sie im Anmeldefenster ab."],\
"Вход выполнен, но OpenQareer не узнаёт страницу hh.ru. Откройте на hh.ru раздел «Мои резюме» или загрузите PDF-резюме.":["Sie sind angemeldet, aber OpenQareer erkennt die hh.ru-Seite nicht. Öffnen Sie auf hh.ru den Bereich „Meine Lebensläufe“ oder laden Sie einen Lebenslauf als PDF hoch."],\
"Ждём, пока вы войдёте в hh.ru в открывшемся окне.":["Wir warten, bis Sie sich im geöffneten Fenster bei hh.ru anmelden."],\
"Импортировать выбранное резюме не удалось. Повторите попытку или загрузите PDF-резюме.":["Der ausgewählte Lebenslauf konnte nicht importiert werden. Versuchen Sie es erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"Окно площадки закрылось, и открыть его заново не удалось. Закройте это окно и нажмите «Подключить hh.ru» ещё раз.":["Das Portalfenster wurde geschlossen und ließ sich nicht erneut öffnen. Schließen Sie dieses Fenster und wählen Sie erneut „hh.ru verbinden“."],\
"Проверяем, завершён ли вход…":["Es wird geprüft, ob die Anmeldung abgeschlossen ist …"],\
"Резюме прочитано, но импорт отклонён: {reason}":["Der Lebenslauf wurde gelesen, der Import wurde jedoch abgelehnt: ",["reason"]],\
"Резюме прочитано, но сервер не подтвердил сохранение в профиль. Повторите импорт или загрузите PDF-резюме.":["Der Lebenslauf wurde gelesen, aber der Server hat das Speichern im Profil nicht bestätigt. Wiederholen Sie den Import oder laden Sie einen Lebenslauf als PDF hoch."],\
"Страница выбранного резюме не прочиталась. Выберите другое резюме, повторите попытку или загрузите PDF-резюме.":["Die Seite des ausgewählten Lebenslaufs konnte nicht gelesen werden. Wählen Sie einen anderen Lebenslauf, versuchen Sie es erneut oder laden Sie einen Lebenslauf als PDF hoch."],\
"hh.ru не открывается через VPN. Выключите VPN для hh.ru и повторите.":["hh.ru lässt sich über ein VPN nicht öffnen. Schalten Sie das VPN für hh.ru aus und versuchen Sie es erneut."],\
"Открыть окно входа в hh.ru":["Anmeldefenster von hh.ru öffnen"],\
"LinkedIn не ответил. Профиль не изменился.":["LinkedIn hat nicht geantwortet. Ihr Profil hat sich nicht geändert."],\
"LinkedIn сейчас занят другим чтением. Повторите импорт через несколько минут.":["LinkedIn wird gerade für einen anderen Lesevorgang verwendet. Wiederholen Sie den Import in einigen Minuten."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите импорт или загрузите PDF-экспорт.":["Sie sind bei LinkedIn angemeldet, aber die Profildaten konnten nicht abgerufen werden. Wiederholen Sie den Import oder laden Sie einen PDF-Export hoch."],\
"Вход в LinkedIn не завершён. Профиль не изменился — повторите импорт.":["Die Anmeldung bei LinkedIn wurde nicht abgeschlossen. Ihr Profil hat sich nicht geändert; wiederholen Sie den Import."],\
"Импорт LinkedIn идёт в фоне. Окно LinkedIn откроется, только если понадобится войти.":["Der LinkedIn-Import läuft im Hintergrund. Das LinkedIn-Fenster öffnet sich nur, wenn Sie sich anmelden müssen."],\
"Не удалось открыть LinkedIn в фоне. Перезапустите приложение и повторите импорт.":["LinkedIn konnte nicht im Hintergrund geöffnet werden. Starten Sie die App neu und wiederholen Sie den Import."],\
"Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.":["Das LinkedIn-Fenster wurde geschlossen, der Import ist nicht abgeschlossen. Ihr Profil hat sich nicht geändert."],\
"Профиль LinkedIn прочитан, но сохранить его не удалось. Повторите импорт.":["Ihr LinkedIn-Profil wurde gelesen, konnte aber nicht gespeichert werden. Wiederholen Sie den Import."],\
"Профиль из LinkedIn обновлён.":["Ihr Profil wurde von LinkedIn aktualisiert."],\
"контакты":["Kontaktdaten"],\
"курсы":["Kurse"],\
"места работы":["Berufserfahrung"],\
"обо мне":["Über mich"],\
"проекты":["Projekte"],\
"рекомендации":["Empfehlungen"],\
"сертификаты":["Zertifikate"],\
"языки":["Sprachen"],\
"Защищённый EU-маршрут LinkedIn не поднялся на этом компьютере. Проверьте сеть и повторите попытку или загрузите PDF-экспорт профиля.":["Die geschützte EU-Route zu LinkedIn konnte auf diesem Computer nicht gestartet werden. Prüfen Sie Ihr Netzwerk und versuchen Sie es erneut oder laden Sie einen PDF-Export Ihres Profils hoch."],\
"Ответ сервера о защищённом маршруте LinkedIn не распознан. Обновите приложение до свежей версии или загрузите PDF-экспорт профиля.":["Die Antwort des Servers zur geschützten LinkedIn-Route wurde nicht erkannt. Aktualisieren Sie die App auf die neueste Version oder laden Sie einen PDF-Export Ihres Profils hoch."],\
"Подключиться к LinkedIn не удалось до открытия окна входа. Повторите попытку или загрузите PDF-экспорт профиля.":["Die Verbindung zu LinkedIn ließ sich vor dem Öffnen des Anmeldefensters nicht herstellen. Versuchen Sie es erneut oder laden Sie einen PDF-Export Ihres Profils hoch."],\
"Сервер OpenQareer сейчас не выдаёт доступ к защищённому маршруту LinkedIn. Повторите через минуту или загрузите PDF-экспорт профиля.":["Der OpenQareer-Server gewährt derzeit keinen Zugriff auf die geschützte LinkedIn-Route. Versuchen Sie es in einer Minute erneut oder laden Sie einen PDF-Export Ihres Profils hoch."],\
"LinkedIn запросил одноразовый код — введите его в окне входа.":["LinkedIn verlangt einen Einmalcode. Geben Sie ihn im Anmeldefenster ein."],\
"LinkedIn показывает проверку — пройдите её в окне входа.":["LinkedIn zeigt eine Sicherheitsprüfung. Schließen Sie sie im Anmeldefenster ab."],\
"Вход выполнен, но OpenQareer не узнаёт страницу LinkedIn. Откройте свой профиль в окне LinkedIn или загрузите PDF-экспорт профиля.":["Sie sind angemeldet, aber OpenQareer erkennt die LinkedIn-Seite nicht. Öffnen Sie Ihr Profil im LinkedIn-Fenster oder laden Sie einen PDF-Export Ihres Profils hoch."],\
"Ждём, пока вы войдёте в LinkedIn в открывшемся окне.":["Wir warten, bis Sie sich im geöffneten Fenster bei LinkedIn anmelden."],\
"В отклике появился новый ответ работодателя.":["Zu einer Ihrer Bewerbungen hat ein Arbeitgeber geantwortet."],\
"В подборке появились вакансии по выбранной роли.":["Unter den Treffern gibt es neue Stellen für Ihre gewählte Rolle."],\
"Ещё {count, plural, one {# новое событие} few {# новых события} many {# новых событий} other {# новых событий}}.":[["count","plural",{"one":["#"," weitere neue Meldung"],"other":["#"," weitere neue Meldungen"]}],"."],\
"Новые подходящие вакансии":["Neue passende Stellen"],\
"не удалось изменить настройку":["Einstellung konnte nicht geändert werden"],\
"не удалось подключить пункт меню":["Menüpunkt konnte nicht verbunden werden"],\
"не удалось показать тестовое уведомление: {reason}":["Testmitteilung konnte nicht angezeigt werden: ",["reason"]],\
"не удалось показать уведомление: {reason}":["Mitteilung konnte nicht angezeigt werden: ",["reason"]],\
"не удалось проверить разрешение":["Berechtigung konnte nicht geprüft werden"],\
"сбой службы уведомлений":["Fehler im Mitteilungsdienst"],\
"Уведомления OpenQareer включены":["OpenQareer-Mitteilungen sind aktiviert"],\
"Введите код из приложения-аутентификатора.":["Geben Sie den Code aus Ihrer Authentifizierungs-App ein."],\
"Не удалось получить ответ полностью. Повторите попытку.":["Die Antwort konnte nicht vollständig abgerufen werden. Bitte versuchen Sie es erneut."],\
"Не удалось связаться с сервисом. Проверьте соединение и повторите.":["OpenQareer ist nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut."],\
"Ответ ещё готовится. Откройте разговор чуть позже — генерация не повторится.":["Die Antwort wird noch erstellt. Öffnen Sie den Chat etwas später – sie wird nicht erneut erzeugt."],\
"Сервис вернул ответ неожиданной формы.":["Der Dienst hat eine unerwartete Antwort geliefert."],\
"Сервис не завершил действие. Попробуйте ещё раз.":["Das hat nicht geklappt. Versuchen Sie es erneut."],\
"Эта функция пока недоступна. Попробуйте позже.":["Diese Funktion ist noch nicht verfügbar. Versuchen Sie es später erneut."],\
"Удалённо из РФ":["Remote aus Russland"],\
"interview.company":["dem Unternehmen"],\
"interview.thisCompany":["diesem Unternehmen"],\
"Как в {company} устроен процесс принятия решений между продуктом и технической экспертизой?":["Wie treffen Produkt und Technik bei ",["company"]," gemeinsam Entscheidungen?"],\
"Как в {company} устроено взаимодействие этой роли со смежными командами?":["Wie arbeitet diese Rolle bei ",["company"]," mit benachbarten Teams zusammen?"],\
"Как в инженерной культуре {company} выстроено профессиональное развитие специалистов и обмен опытом?":["Wie entwickeln sich Engineers bei ",["company"]," weiter und tauschen ihr Wissen aus?"],\
"Как вы оцениваете качество своей работы?":["Wie bewerten Sie die Qualität Ihrer eigenen Arbeit?"],\
"Как вы принимаете решения, когда данных недостаточно?":["Wie treffen Sie Entscheidungen, wenn die Daten nicht ausreichen?"],\
"Как выстраиваете взаимодействие с коллегами и заказчиками?":["Wie gestalten Sie die Zusammenarbeit mit Kollegen und Auftraggebern?"],\
"Как менялись приоритеты команды за последний период?":["Wie haben sich die Prioritäten des Teams zuletzt verändert?"],\
"Как принимается решение о компромиссе между сроком поставки и качеством решения?":["Wie wird zwischen Liefertermin und Qualität der Lösung abgewogen?"],\
"Какие данные доступны специалисту для оценки результата на позиции «{title}»?":["Welche Daten stehen der Person auf der Position „",["title"],"“ zur Bewertung des Ergebnisses zur Verfügung?"],\
"Какие данные и показатели используются для оценки результата?":["Welche Daten und Kennzahlen dienen zur Bewertung des Ergebnisses?"],\
"Какие инциденты или ограничения сейчас сильнее всего влияют на работу команды {company}?":["Welche Vorfälle oder Einschränkungen belasten das Team bei ",["company"]," derzeit am stärksten?"],\
"Какие ключевые цели и критерии успеха стоят перед инженером на позиции «{title}» на первые 3-6 месяцев?":["Welche Hauptziele und Erfolgskriterien hat ein Engineer auf der Position „",["title"],"“ in den ersten 3–6 Monaten?"],\
"Какие ключевые цели и критерии успеха стоят перед специалистом на позиции «{title}» на первые 3–6 месяцев?":["Welche Hauptziele und Erfolgskriterien hat die Position „",["title"],"“ in den ersten 3–6 Monaten?"],\
"Какие коллеги и данные помогают принимать решения по этой роли?":["Welche Kollegen und Daten helfen bei Entscheidungen in dieser Rolle?"],\
"Какие ограничения или риски вы учитываете в этой роли?":["Welche Einschränkungen oder Risiken berücksichtigen Sie in dieser Rolle?"],\
"Какие ожидания от взаимодействия с продуктом, дизайном и бизнесом?":["Was erwarten Sie von der Zusammenarbeit dieser Rolle mit Produkt, Design und Business?"],\
"Какие ошибки на старте считаются наиболее рискованными?":["Welche Fehler am Anfang gelten als besonders riskant?"],\
"Какие решения специалист принимает самостоятельно, а где требуется согласование?":["Welche Entscheidungen trifft die Person selbst, und wo ist eine Abstimmung nötig?"],\
"Какие ситуации в этой роли требуют наибольшей самостоятельности?":["In welchen Situationen braucht diese Rolle die meiste Eigenständigkeit?"],\
"Какие следующие шаги процесса и сроки обратной связи?":["Wie sind die nächsten Schritte, und wann ist mit Feedback zu rechnen?"],\
"Каковы текущие стандарты инженерного качества: покрытие тестами, автоматизация CI/CD и наблюдаемость в production?":["Welche Engineering-Standards gelten derzeit für Testabdeckung, CI/CD-Automatisierung und Observability in Production?"],\
"Какой навык вы развивали в последнее время и зачем?":["Welche Fähigkeit haben Sie zuletzt entwickelt, und warum?"],\
"Какой результат этой роли вы считаете самым важным в первые месяцы?":["Welches Ergebnis dieser Rolle halten Sie in den ersten Monaten für das wichtigste?"],\
"Опишите профессиональную задачу, в которой вы приняли важное решение и можете показать результат.":["Beschreiben Sie eine berufliche Aufgabe, bei der Sie eine wichtige Entscheidung getroffen haben und das Ergebnis zeigen können."],\
"Опишите сложную архитектурную задачу или проблему производительности, которую вы успешно решили.":["Beschreiben Sie eine schwierige Architektur- oder Performance-Aufgabe, die Sie erfolgreich gelöst haben."],\
"Почему вам интересна позиция «{title}» в {company}?":["Warum interessiert Sie die Position „",["title"],"“ bei ",["company"],"?"],\
"Расскажите о ситуации, когда вам пришлось согласовывать сложное решение или координировать команду.":["Erzählen Sie von einer Situation, in der Sie eine schwierige Entscheidung abstimmen oder ein Team koordinieren mussten."],\
"Расскажите о ситуации, когда пришлось менять план после обратной связи.":["Erzählen Sie von einer Situation, in der Sie nach Feedback einen Plan ändern mussten."],\
"С какими главными техническими вызовами или ограничениями сталкивается сейчас архитектура сервисов?":["Was sind derzeit die größten technischen Probleme oder Einschränkungen Ihrer Service-Architektur?"],\
"Что будет главным признаком успешного прохождения испытательного срока?":["Woran zeigt sich vor allem, dass die Probezeit gut verlaufen ist?"],\
"Аудит открытого профессионального следа":["Prüfung Ihrer öffentlichen Online-Präsenz"],\
"Верность сведений подтверждается, только если ответы взяты из моего профиля или даны мной, а письмо составлено по моему профилю.":["Die Richtigkeit der Angaben wird nur bestätigt, wenn die Antworten aus meinem Profil stammen oder von mir gegeben wurden und das Anschreiben auf meinem Profil beruht."],\
"Вы можете в любой момент отозвать согласие, что немедленно прекратит любые действия платформы от вашего имени.":["Sie können die Einwilligung jederzeit widerrufen. Die Plattform beendet dann sofort jede Handlung in Ihrem Namen."],\
"Вы можете в любой момент отозвать это согласие в настройках профиля, что немедленно остановит любую фоновую активность.":["Sie können diese Einwilligung jederzeit in den Profileinstellungen widerrufen. Jede Hintergrundaktivität wird dann sofort gestoppt."],\
"Действия от имени кандидата":["Handlungen im Namen des Kandidaten"],\
"Ищем открытые упоминания о вас: профили, публикации и выступления по имени, компаниям и городу. Что искать, вы выбираете до запуска. Так вы увидите то, что найдёт рекрутер, раньше него.":["Wir suchen öffentliche Erwähnungen von Ihnen: Profile, Veröffentlichungen und Vorträge nach Name, Unternehmen und Stadt. Was gesucht wird, wählen Sie vor dem Start. So sehen Sie vor einem Recruiter, was dieser finden würde."],\
"Мы только читаем открытые страницы: не входим в ваши аккаунты, ничего не публикуем и не просим пароли, телефон или паспортные данные. По фото из профиля в интернете не ищем.":["Wir lesen nur öffentliche Seiten: Wir melden uns nicht in Ihren Konten an, veröffentlichen nichts und fragen nicht nach Passwörtern, Telefonnummer oder Ausweisdaten. Mit Ihrem Profilfoto suchen wir nicht im Internet."],\
"На вопросы о проверке биографии, праве на работу, возрасте и других личных обязательствах сервис отвечает по моим сохранённым ответам.":["Fragen zu Hintergrundprüfung, Arbeitserlaubnis, Alter und anderen persönlichen Verpflichtungen werden anhand meiner gespeicherten Antworten beantwortet."],\
"Находки видите только вы, работодателям они не передаются без отдельного согласия. Согласие можно отозвать: проверка остановится, сохранённые находки удалятся.":["Die Funde sehen nur Sie, an Arbeitgeber geben wir sie nicht ohne gesonderte Einwilligung weiter. Die Einwilligung können Sie widerrufen: Die Prüfung stoppt, gespeicherte Funde werden gelöscht."],\
"Ни один отклик не направляется работодателю автоматически без вашего предварительного выбора вакансии и одобрения текста.":["Keine Bewerbung wird automatisch an einen Arbeitgeber gesendet, ohne dass Sie zuvor die Stelle gewählt und den Text freigegeben haben."],\
"О деньгах, городе, переезде, гражданстве и праве на работу приложение всегда сначала спрашивает меня. Так же оно поступает со всем, чего в профиле нет, и ничего не придумывает.":["Nach Geld, Stadt, Umzug, Staatsangehörigkeit und Arbeitserlaubnis fragt die App immer zuerst mich. Ebenso verfährt sie mit allem, was nicht in meinem Profil steht, und erfindet nichts."],\
"Отвечать работодателям":["Arbeitgebern antworten"],\
"Платформа действует строго в рамках предоставленных полномочий и фиксирует каждое совершённое действие в журнале событий.":["Die Plattform handelt streng im Rahmen der erteilten Befugnisse und hält jede ausgeführte Handlung im Ereignisprotokoll fest."],\
"Платформа не публикует записи, не отправляет сообщения и не направляет заявки в контакты от вашего имени без вашего прямого подтверждения.":["Die Plattform veröffentlicht keine Beiträge, sendet keine Nachrichten und verschickt keine Kontaktanfragen in Ihrem Namen ohne Ihre ausdrückliche Bestätigung."],\
"Платформа периодически проверяет актуальность данных вашего профиля в подключённой профессиональной сети по согласованному рабочему графику.":["Die Plattform prüft regelmäßig nach vereinbartem Arbeitsplan, ob die Daten Ihres Profils im verbundenen beruflichen Netzwerk aktuell sind."],\
"Платформа помогает направлять согласованные отклики на выбранные вами вакансии и обновлять дату актуальности резюме на карьерных площадках.":["Die Plattform hilft Ihnen, freigegebene Bewerbungen an die von Ihnen gewählten Stellen zu senden und das Aktualisierungsdatum Ihres Lebenslaufs auf Jobportalen zu erneuern."],\
"Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.":["Ich beauftrage OpenQareer, in meinem Namen Bewerbungen auf hh, LinkedIn und den Websites von Arbeitgebern zu senden: auf meinen Befehl und, wenn Auto-Bewerbungen eingeschaltet sind, nach den von mir festgelegten Regeln, ohne dass ich bei jeder Stelle klicke."],\
"Поручаю OpenQareer по моей команде направлять отклик выбранному работодателю и от моего имени подтверждать согласие на обработку моих данных для рассмотрения этого отклика на hh, LinkedIn и сайте работодателя; текст сохраняется и доступен мне.":["Ich beauftrage OpenQareer, auf meinen Befehl eine Bewerbung an den von mir gewählten Arbeitgeber zu senden und in meinem Namen die Einwilligung in die Verarbeitung meiner Daten zur Prüfung dieser Bewerbung auf hh, LinkedIn und der Website des Arbeitgebers zu bestätigen; der Text wird gespeichert und steht mir zur Verfügung."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и согласие с политикой конфиденциальности работодателя и ставить такие обязательные галочки в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["Ich beauftrage OpenQareer, in meinem Namen die Einwilligung in die Verarbeitung meiner Daten zur Prüfung einer Bewerbung und die Zustimmung zur Datenschutzerklärung des Arbeitgebers zu bestätigen und diese Pflichtfelder im Formular des Arbeitgebers anzukreuzen. Einwilligungen in Newsletter, Werbung und die Weitergabe von Daten an Dritte werden nicht für mich erteilt. Der Text der Einwilligung wird gespeichert und steht mir zur Verfügung."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и ставить такую обязательную галочку в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["Ich beauftrage OpenQareer, in meinem Namen die Einwilligung in die Verarbeitung meiner Daten zur Prüfung einer Bewerbung zu bestätigen und dieses Pflichtfeld im Formular des Arbeitgebers anzukreuzen. Einwilligungen in Newsletter, Werbung und die Weitergabe von Daten an Dritte werden nicht für mich erteilt. Der Text der Einwilligung wird gespeichert und steht mir zur Verfügung."],\
"Поручаю от моего имени ставить в форме отклика обязательные галочки: согласие на обработку моих данных, согласие с политикой конфиденциальности, правилами и условиями сайта, подтверждение, что сведения в отклике верны, и ставить моё имя как подпись под ними.":["Ich beauftrage OpenQareer, in meinem Namen die Pflichtfelder im Bewerbungsformular anzukreuzen: die Einwilligung in die Verarbeitung meiner Daten, die Zustimmung zur Datenschutzerklärung, zu den Regeln und Bedingungen der Website, die Bestätigung, dass die Angaben in der Bewerbung richtig sind, und meinen Namen als Unterschrift darunter zu setzen."],\
"Поручаю приложению самому отвечать на вопросы работодателя в чате по моему отклику, если точный ответ есть в моём профиле: контакты, годы опыта, уровень языка.":["Ich beauftrage die App, Fragen des Arbeitgebers im Chat zu meiner Bewerbung selbst zu beantworten, wenn die genaue Antwort in meinem Profil steht: Kontakte, Berufsjahre, Sprachniveau."],\
"Проверяем, попадала ли ваша почта в известные утечки данных, чтобы вы успели сменить пароли. Полный адрес и пароль при этом никуда не передаются.":["Wir prüfen, ob Ihre E-Mail in bekannten Datenlecks aufgetaucht ist, damit Sie rechtzeitig Ihre Passwörter ändern können. Ihre vollständige Adresse und Ihr Passwort werden dabei nirgendwohin übermittelt."],\
"Смотрим старые сохранённые версии выбранных вами страниц: в них остаётся то, что вы уже удалили или исправили.":["Wir sehen uns alte gespeicherte Versionen der von Ihnen gewählten Seiten an: Dort steht noch, was Sie inzwischen gelöscht oder korrigiert haben."],\
"Согласия на рассылки, рекламу и передачу данных для чужой рекламы за меня не даются. Текст каждой отмеченной галочки сохраняется и доступен мне. Поручение можно отозвать в любой момент.":["Einwilligungen in Newsletter, Werbung und die Weitergabe von Daten für fremde Werbung werden nicht für mich erteilt. Der Text jedes angekreuzten Feldes wird gespeichert und steht mir zur Verfügung. Ich kann den Auftrag jederzeit widerrufen."],\
"Соглашаться на встречи, предложения и условия за меня оно не может. Все отправленные ответы я вижу в отклике.":["Terminen, Angeboten und Bedingungen kann sie nicht für mich zustimmen. Alle gesendeten Antworten sehe ich in der Bewerbung."],\
"Учётные данные и сессионные параметры хранятся в зашифрованном виде и никогда не передаются третьим лицам.":["Zugangsdaten und Sitzungsparameter werden verschlüsselt gespeichert und nie an Dritte weitergegeben."],\
"Фоновая активность в подключённом профиле":["Hintergrundaktivität in Ihrem verbundenen Profil"],\
"Вход устарел. Войдите снова, один раз для всего приложения.":["Ihre Anmeldung ist abgelaufen. Melden Sie sich erneut an, einmal für die ganze App."],\
"Не удалось войти: сервер не ответил. Данные не потеряны.":["Die Anmeldung ist fehlgeschlagen: Der Server hat nicht geantwortet. Ihre Daten sind nicht verloren."],\
"Произошла непредвиденная ошибка при отображении раздела. Ваши сохранённые данные в безопасности.":["Beim Anzeigen dieses Bereichs ist ein unerwarteter Fehler aufgetreten. Ihre gespeicherten Daten sind sicher."],\
"Технические подробности":["Technische Details"],\
"Автор":["Autor"],\
"Контакты и документы":["Kontakt und Dokumente"],\
"Начать бесплатно":["Kostenlos starten"],\
"О проекте OpenQareer":["Über das Projekt OpenQareer"],\
"Пользовательское соглашение":["Nutzungsbedingungen"],\
"Почта поддержки":["Support-E-Mail"],\
"Связаться":["Kontakt aufnehmen"],\
"Согласие на обработку персональных данных":["Einwilligung in die Verarbeitung personenbezogener Daten"],\
"Аккаунт {name}":["Konto ",["name"]],\
"Войти в приложение OpenQareer на этом Mac":["In der OpenQareer-App auf diesem Mac anmelden"],\
"Вход в приложение":["Anmeldung in der App"],\
"Можно вернуться в приложение.":["Sie können zur App zurückkehren."],\
"Не удалось войти. Начните вход в приложении заново.":["Die Anmeldung ist fehlgeschlagen. Starten Sie die Anmeldung in der App neu."],\
"Открыть приложение":["App öffnen"],\
"Показать пароль":["Passwort anzeigen"],\
"Скрыть пароль":["Passwort verbergen"],\
", в том числе на передачу данных за границу.":[", einschließlich der Übermittlung der Daten ins Ausland."],\
". Мне исполнилось {age} лет.":[". Ich bin ",["age"]," Jahre alt oder älter."],\
"← Войти с другим аккаунтом":["← Mit einem anderen Konto anmelden"],\
"Email или логин":["E-Mail oder Benutzername"],\
"Без принятия оферты регистрация невозможна.":["Ohne Annahme der Nutzungsbedingungen ist keine Registrierung möglich."],\
"Без согласия на обработку персональных данных регистрация невозможна.":["Ohne Einwilligung in die Verarbeitung personenbezogener Daten ist keine Registrierung möglich."],\
"Вернуться на главную":["Zur Startseite"],\
"Войти в кабинет":["Anmelden"],\
"Вход в кабинет":["Anmeldung"],\
"Входим...":["Anmeldung läuft..."],\
"Даю":["Ich erteile meine"],\
"Длина пароля — от 8 символов":["Mindestens 8 Zeichen"],\
"Ещё нет аккаунта?":["Noch kein Konto?"],\
"Забыли пароль?":["Passwort vergessen?"],\
"Загружаем форму…":["Formular wird geladen…"],\
"Загрузите резюме: соберём профиль, проверим на ATS и покажем вакансии с процентом совпадения. Старт бесплатно.":["Laden Sie Ihren Lebenslauf hoch: Wir erstellen Ihr Profil, prüfen es auf ATS und zeigen Stellen mit Übereinstimmung in Prozent. Start kostenlos."],\
"Зарегистрироваться":["Registrieren"],\
"и":["und die"],\
"Как к вам обращаться":["Wie dürfen wir Sie nennen?"],\
"Минимум 8 символов":["Mindestens 8 Zeichen"],\
"Например, Мария":["Zum Beispiel: Maria"],\
"Не удалось войти. Проверьте данные и повторите попытку.":["Anmeldung nicht möglich. Prüfen Sie Ihre Angaben und versuchen Sie es erneut."],\
"Не удалось создать аккаунт. Попробуйте ещё раз.":["Das Konto konnte nicht erstellt werden. Versuchen Sie es erneut."],\
"оферту":["Nutzungsbedingungen"],\
"Пароль (от 8 символов)":["Passwort (ab 8 Zeichen)"],\
"политику обработки персональных данных":["Datenschutzrichtlinie"],\
"Принимаю":["Ich akzeptiere die"],\
"согласие на обработку персональных данных":["Einwilligung in die Verarbeitung personenbezogener Daten"],\
"Создаём...":["Wird erstellt..."],\
"Создать аккаунт":["Konto erstellen"],\
"Уже есть аккаунт?":["Schon ein Konto?"],\
"Укажите email или логин":["Geben Sie E-Mail oder Benutzernamen ein"],\
"Укажите корректный email":["Geben Sie eine gültige E-Mail ein"],\
"OpenQareer, главная":["OpenQareer, Startseite"],\
"Отказ от ответственности":["Haftungsausschluss"],\
"Оферта":["Nutzungsbedingungen"],\
"Право":["Rechtliches"],\
"Разделы сайта":["Bereiche der Website"],\
"Частые вопросы":["Häufige Fragen"],\
"Войти через браузер":["Per Browser anmelden"],\
"Версия":["Version"],\
"ваш адрес":["Ihre Adresse"],\
"Введите код из письма":["Geben Sie den Code aus der E-Mail ein"],\
"Вернуться к коду":["Zurück zum Code"],\
"Изменить адрес":["Adresse ändern"],\
"Код из письма":["Code aus der E-Mail"],\
"Код отправлен на {email}.":["Wir haben einen Code an ",["email"]," gesendet."],\
"Мы отправили код на {email}. Он действует 15 минут.":["Wir haben einen Code an ",["email"]," gesendet. Er ist 15 Minuten gültig."],\
"Не удалось изменить адрес. Проверьте данные.":["Die Adresse konnte nicht geändert werden. Prüfen Sie die Angaben."],\
"Не удалось отправить код. Нажмите «Отправить ещё раз».":["Der Code konnte nicht gesendet werden. Wählen Sie „Erneut senden“."],\
"Не удалось отправить код. Попробуйте отправить его ещё раз.":["Der Code konnte nicht gesendet werden. Versuchen Sie, ihn erneut zu senden."],\
"Не удалось отправить код. Попробуйте позже.":["Der Code konnte nicht gesendet werden. Versuchen Sie es später erneut."],\
"Не удалось проверить код. Попробуйте ещё раз.":["Der Code konnte nicht geprüft werden. Versuchen Sie es erneut."],\
"Новый email":["Neue E-Mail"],\
"Новый код отправлен на {email}.":["Wir haben einen neuen Code an ",["email"]," gesendet."],\
"Повторная отправка доступна через {seconds} с.":["Erneutes Senden ist in ",["seconds"]," s möglich."],\
"Подтвердить адрес":["Adresse bestätigen"],\
"После входа мы проверим адрес электронной почты.":["Nach der Anmeldung prüfen wir Ihre E-Mail-Adresse."],\
"Проверка сессии":["Sitzung wird geprüft"],\
"Проверяем аккаунт…":["Konto wird geprüft…"],\
"Проверяем…":["Wird geprüft…"],\
"Сначала войдите в аккаунт":["Melden Sie sich zuerst an"],\
"Сохранить адрес":["Adresse speichern"],\
"Укажите новый адрес и текущий пароль.":["Geben Sie die neue Adresse und Ihr aktuelles Passwort ein."],\
"указанный адрес":["die angegebene Adresse"],\
"{count, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответов}}: какую работу выбрать, как найти работу, составить резюме под вакансию и сопроводительное письмо, что писать в отклике на вакансию.":[["count","plural",{"one":["#"," Antwort"],"other":["#"," Antworten"]}],": welchen Job Sie wählen, wie Sie Arbeit finden, Lebenslauf und Anschreiben auf die Stelle zuschneiden und was Sie bei einer Bewerbung schreiben."],\
"Загрузите резюме — OpenQareer покажет, что мешает именно вам: резюме, отклик или ожидания по зарплате.":["Laden Sie Ihren Lebenslauf hoch: OpenQareer zeigt, was gerade bei Ihnen bremst: Lebenslauf, Bewerbung oder Gehaltsvorstellung."],\
"Загрузите резюме: покажем должности, на которые вы проходите, и вакансии под них.":["Laden Sie Ihren Lebenslauf hoch: Wir zeigen, für welche Positionen Sie infrage kommen, und die passenden Stellen."],\
"Какую работу выбрать и как её найти":["Welchen Job wählen und wie finden"],\
"Какую работу выбрать: ответы на вопросы":["Welchen Job wählen: Antworten auf Ihre Fragen"],\
"Кем можно работать с вашим опытом, как найти работу, почему нет ответа на отклики, что говорить на собеседовании и как не продешевить с оффером.":["Als was Sie mit Ihrer Erfahrung arbeiten können, wie Sie Arbeit finden, warum auf Bewerbungen keine Antwort kommt, was Sie im Vorstellungsgespräch sagen und wie Sie sich beim Angebot nicht unter Wert verkaufen."],\
"Найти вопрос":["Frage finden"],\
"Например: что писать в отклике":["Zum Beispiel: was in die Bewerbung schreiben"],\
"Не нашли свой вопрос?":["Ihre Frage nicht gefunden?"],\
"Ответы на {count, plural, one {# главный вопрос} few {# главных вопроса} many {# главных вопросов} other {# главных вопросов}} о поиске работы":["Antworten auf ",["count","plural",{"one":["#"," wichtige Frage"],"other":["#"," wichtige Fragen"]}]," zur Jobsuche"],\
"Темы":["Themen"],\
"Узнайте, что мешает именно вам":["Finden Sie heraus, was gerade bei Ihnen bremst"],\
"Вакансии по городам":["Stellen nach Städten"],\
"Востребованные роли":["Gefragte Rollen"],\
"Открытые вакансии":["Offene Stellen"],\
" — тренажёр с ИИ в Standard.":[" – KI-Training in Standard."],\
"«Расскажите о случае, когда…» — ответ по методу STAR":["„Erzählen Sie von einer Situation, in der …“ – Antwort mit der STAR-Methode"],\
"[i] из [n]":["[i] von [n]"],\
"{base} с ответами":[["base"]," und Antworten"],\
"{count, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["count","plural",{"one":["#"," Stellenanzeige"],"other":["#"," Stellenanzeigen"]}]],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":[["count","plural",{"one":["#"," Frage"],"other":["#"," Fragen"]}]],\
"{open} вопросов с разбором ответа открыты сразу, ещё {locked} после бесплатной регистрации.":[["open"]," Fragen mit Antworterklärung sind sofort offen, ",["locked"]," weitere nach kostenloser Registrierung."],\
"{open} вопросов с разбором ответа открыты сразу.":[["open"]," Fragen mit Antworterklärung sind sofort offen."],\
"{open} вопросов с разбором ответа.":[["open"]," Fragen mit Antworterklärung."],\
"{open} вопросов с разбором открыты сразу, ещё {locked} — после бесплатной регистрации.":[["open"]," Fragen mit Erklärung sind sofort offen, ",["locked"]," weitere nach kostenloser Registrierung."],\
"{open} вопросов с разбором открыты сразу.":[["open"]," Fragen mit Erklärung sind sofort offen."],\
"Верно [score] из [n]":["[score] von [n] richtig"],\
"Верно.":["Richtig."],\
"Вопросы и ответы о собеседовании":["Fragen und Antworten zum Vorstellungsgespräch"],\
"Вопросы на собеседовании {genitive}":[["genitive"],": Fragen im Vorstellungsgespräch"],\
"Вопросы на собеседовании {genitive} и ответы на них":[["genitive"],": Fragen im Vorstellungsgespräch und Antworten"],\
"Вопросы на собеседовании и ответы по профессиям":["Fragen im Vorstellungsgespräch und Antworten nach Beruf"],\
"Вопросы на собеседовании и ответы по профессиям · OpenQareer":["Vorstellungsgespräch: Fragen und Antworten nach Beruf · OpenQareer"],\
"Вопросы по другим профессиям":["Fragen für andere Berufe"],\
"Вопросы после регистрации":["Fragen nach der Registrierung"],\
"Вопросы составила редакция OpenQareer по темам из требований вакансий: что работодатели просят, то и проверяют на собеседовании.":["Die Redaktion von OpenQareer hat die Fragen zu den Themen aus den Stellenanforderungen formuliert: Was Arbeitgeber verlangen, prüfen sie auch im Gespräch."],\
"Вопросы составила редакция OpenQareer по темам, которые чаще всего встречаются в требованиях вакансий каталога за {days} дней: что работодатели просят, то и проверяют на собеседовании. У каждого вопроса указано, в скольких вакансиях встречается тема, у страницы — выборка и дата замера.":["Die Redaktion von OpenQareer hat die Fragen zu den Themen formuliert, die in den Anforderungen der Stellen im Katalog der letzten ",["days"]," Tage am häufigsten vorkommen: Was Arbeitgeber verlangen, prüfen sie auch im Gespräch. Bei jeder Frage steht, in wie vielen Stellen das Thema vorkommt, und auf jeder Seite Stichprobe und Messdatum."],\
"Все открытые":["Alle offenen"],\
"Все профессии":["Alle Berufe"],\
"Выберите профессию, прочитайте разборы вопросов и пройдите тест самопроверки из 5 вопросов. Для подготовки под конкретную вакансию есть тренажёр, он доступен в Standard и выше.":["Wählen Sie einen Beruf, lesen Sie die Erklärungen zu den Fragen und machen Sie den Selbsttest mit 5 Fragen. Für die Vorbereitung auf eine bestimmte Stelle gibt es das Training, verfügbar ab Standard."],\
"Выберите свою профессию":["Wählen Sie Ihren Beruf"],\
"Для каких профессий есть вопросы?":["Für welche Berufe gibt es Fragen?"],\
"Для профессий, по которым в каталоге достаточно вакансий с полным текстом требований — от {min} описаний. Список растёт по мере вычитки новых профессий.":["Für Berufe, zu denen der Katalog genügend Stellen mit vollständigem Anforderungstext enthält – ab ",["min"]," Beschreibungen. Die Liste wächst, sobald weitere Berufe geprüft sind."],\
"Ещё [questions] с разбором — после бесплатной регистрации. Тренажёр с ИИ под конкретную вакансию — в Standard.":["Noch [questions] mit Erklärung – nach kostenloser Registrierung. KI-Training für eine bestimmte Stelle gibt es in Standard."],\
"Ещё {questions} с разбором ответа":["Noch ",["questions"]," mit Antworterklärung"],\
"Знания и инструменты из требований вакансий":["Wissen und Werkzeuge aus den Stellenanforderungen"],\
"ИИ разберёт ваш ответ по тем же критериям, что и работодатель. Тренажёр — в Standard.":["Die KI prüft Ihre Antwort nach denselben Kriterien wie ein Arbeitgeber. Das Training ist in Standard enthalten."],\
"Итог":["Ergebnis"],\
"К каждому вопросу показано, что проверяет работодатель и как звучит сильный ответ.":["Bei jeder Frage steht, was der Arbeitgeber prüft und wie eine starke Antwort klingt."],\
"Как отвечать на вопросы на собеседовании?":["Wie beantwortet man Fragen im Vorstellungsgespräch?"],\
"Как подготовиться к собеседованию?":["Wie bereitet man sich auf ein Vorstellungsgespräch vor?"],\
"Какие вопросы задают на собеседовании {genitive} и как отвечать. {open} из {total} вопросов с разбором ответа открыты.":[["genitive"],": welche Fragen im Vorstellungsgespräch kommen und wie Sie antworten. ",["open"]," von ",["total"]," Fragen mit Antworterklärung sind offen."],\
"Какие вопросы задают на собеседовании и как на них отвечать. Вопросы сверены с требованиями реальных вакансий. У каждого показано, что им проверяют и как звучит сильный ответ, а в конце есть тест на 5 вопросов. Выберите профессию, и вопросы откроются сразу, без регистрации.":["Welche Fragen im Vorstellungsgespräch kommen und wie Sie darauf antworten. Die Fragen sind mit den Anforderungen echter Stellenanzeigen abgeglichen. Bei jeder steht, was geprüft wird und wie eine starke Antwort klingt, und am Ende gibt es einen Test mit 5 Fragen. Wählen Sie einen Beruf, und die Fragen öffnen sich sofort, ohne Registrierung."],\
"Какие вопросы задают на собеседовании по вашей профессии и как на них отвечать. Разбор сильного ответа, тест без регистрации. Темы сверены с вакансиями.":["Welche Fragen im Vorstellungsgespräch für Ihren Beruf kommen und wie Sie antworten. Erklärte starke Antworten und Test ohne Registrierung."],\
"Какие вопросы задают на собеседовании?":["Welche Fragen werden im Vorstellungsgespräch gestellt?"],\
"мотивация":["Motivation"],\
"Мотивация":["Motivation"],\
"Мотивация и деньги":["Motivation und Gehalt"],\
"Найти профессию":["Beruf finden"],\
"Найти профессию, например «бухгалтер»":["Beruf suchen, zum Beispiel „Buchhaltung“"],\
"Нет: первые {open} вопросов с разбором и тест самопроверки открыты. Регистрация нужна для остальных вопросов профессии; тренажёр под конкретную вакансию — в Standard и выше.":["Nein: Die ersten ",["open"]," Fragen mit Erklärung und der Selbsttest sind offen. Die Registrierung braucht man für die übrigen Fragen eines Berufs; das Training für eine bestimmte Stelle gibt es ab Standard."],\
"Нужна ли регистрация?":["Muss ich mich registrieren?"],\
"Ожидания по зарплате с опорой на рынок":["Gehaltsvorstellung mit Blick auf den Markt"],\
"Ответы проверяются сразу":["Antworten werden sofort geprüft"],\
"открываются после бесплатной регистрации. Первые {open} — на этой странице целиком.":["öffnen sich nach kostenloser Registrierung. Die ersten ",["open"]," stehen vollständig auf dieser Seite."],\
"Открыть все вопросы с разбором — бесплатно":["Alle Fragen mit Erklärung öffnen – kostenlos"],\
"Открыть ещё {count} бесплатно":["Noch ",["count"]," kostenlos öffnen"],\
"Открыть остальные вопросы":["Übrige Fragen öffnen"],\
"Откуда эти вопросы?":["Woher stammen diese Fragen?"],\
"Отрепетировать ответ":["Antwort üben"],\
"Отрепетировать ответ в тренажёре":["Antwort im Training üben"],\
"Отрепетировать ответы под вашу профессию":["Antworten für Ihren Beruf üben"],\
"Перейти к тренажёру":["Zum Training"],\
"По этой профессии":["Zu diesem Beruf"],\
"Подготовка к собеседованию под вакансию":["Vorbereitung auf das Gespräch für eine bestimmte Stelle"],\
"Показать все профессии":["Alle Berufe anzeigen"],\
"после регистрации":["nach der Registrierung"],\
"Почему уходите и почему к нам":["Warum Sie wechseln und warum zu uns"],\
"про опыт":["Erfahrung"],\
"Про опыт":["Erfahrung"],\
"Проверьте себя · без регистрации":["Testen Sie sich · ohne Registrierung"],\
"Профессиональные":["Fachfragen"],\
"профессиональный":["fachlich"],\
"Сильнее вариант [k].":["Variante [k] ist stärker."],\
"Сильный ответ":["Starke Antwort"],\
"Слабый ответ":["Schwache Antwort"],\
"Собеседование · {profession}":["Vorstellungsgespräch · ",["profession"]],\
"Собеседование · вопросы по профессиям":["Vorstellungsgespräch · Fragen nach Beruf"],\
"Составить резюме онлайн с проверкой на ATS":["Lebenslauf online erstellen mit ATS-Prüfung"],\
"Темы сверены с требованиями {vacancies}.":["Die Themen sind mit den Anforderungen von ",["vacancies"]," abgeglichen."],\
"Тип вопросов":["Art der Frage"],\
"Тренажёр задаёт вопросы из требований выбранной вакансии, разбирает ваш ответ и собирает истории по методу STAR из вашего опыта. Тренажёр — в Standard и выше.":["Das Training stellt Fragen aus den Anforderungen der gewählten Stelle, prüft Ihre Antwort und sammelt STAR-Geschichten aus Ihrer Erfahrung. Das Training gibt es ab Standard."],\
"Тренажёр задаст вопросы по требованиям любой вакансии.":["Das Training stellt Fragen nach den Anforderungen jeder Stelle."],\
"Тренажёр с ИИ разберёт ваши ответы под конкретную вакансию — в Standard.":["Das KI-Training prüft Ihre Antworten für eine bestimmte Stelle – in Standard."],\
"Тренажёр собеседования":["Interviewtraining"],\
"У каждого вопроса показано, что им проверяют, и как звучит сильный ответ; у части есть слабый ответ для сравнения. На вопросы про опыт отвечайте по методу STAR, то есть ситуация, задача, действие, результат.":["Bei jeder Frage steht, was geprüft wird und wie eine starke Antwort klingt; bei einigen gibt es zum Vergleich eine schwache Antwort. Fragen zur Erfahrung beantworten Sie mit der STAR-Methode: Situation, Aufgabe, Handlung, Ergebnis."],\
"Частые профессии из разных сфер":["Häufige Berufe aus verschiedenen Bereichen"],\
"Четыре типа. Профессиональные проверяют знания и инструменты из требований вакансий. Вопросы про опыт звучат как «Расскажите о случае, когда…». Вопросы о мотивации выясняют, почему вы уходите и почему идёте к этому работодателю. Вопросы про деньги касаются зарплатных ожиданий.":["Vier Typen. Fachfragen prüfen Wissen und Werkzeuge aus den Stellenanforderungen. Fragen zur Erfahrung klingen wie „Erzählen Sie von einer Situation, in der …“. Fragen zur Motivation klären, warum Sie wechseln und warum Sie zu diesem Arbeitgeber möchten. Fragen zum Gehalt betreffen Ihre Gehaltsvorstellung."],\
"Что проверяют:":["Was geprüft wird:"],\
"site.feed.pause":["Anhalten"],\
"site.feed.resume":["Fortsetzen"],\
"Новые вакансии из открытого каталога":["Neue Stellen aus dem offenen Katalog"],\
"Присылать новые по моей профессии":["Neue Stellen für meinen Beruf per E-Mail senden"],\
"В приложении: отклик в одно нажатие, подключение LinkedIn, посты и комментарии":["In der App: Bewerben mit einem Klick, LinkedIn verbinden, Beiträge und Kommentare"],\
"Все вопросы и ответы":["Alle Fragen und Antworten"],\
"Вы выбираете вакансии, ИИ готовит резюме, письма и ответы на анкеты. Отклик уходит из приложения в одно нажатие.":["Sie wählen die Stellen, die KI erstellt Lebensläufe, Anschreiben und Formularantworten. Die Bewerbung geht mit einem Klick aus der App raus."],\
"Выберите вакансию.":["Wählen Sie die Stelle."],\
"Загрузите резюме и посмотрите, на какие должности вы проходите прямо сейчас.":["Laden Sie Ihren Lebenslauf hoch und sehen Sie, welche Rollen Ihre Erfahrung jetzt trägt."],\
"Загрузите резюме: ИИ покажет, кем вам работать и сколько там платят, найдёт <a>свежие вакансии</a> с процентом совпадения, сделает резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик.":["Lebenslauf hochladen: Die KI zeigt, welche Rollen zu Ihnen passen und was sie zahlen, findet <a>aktuelle Stellen</a> mit Match-Wert und erstellt Lebenslauf, Anschreiben und Formularantworten. Sie klicken einmal, und die App für Mac oder Windows sendet die Bewerbung."],\
"Какую работу выбрать? Начните с резюме":["Welchen Job wählen? Starten Sie mit dem Lebenslauf"],\
"Не ищите работу. Выбирайте":["Nicht suchen, sondern wählen"],\
"Ответы на вопросы":["Antworten auf Ihre Fragen"],\
"Отклик уйдёт в одно нажатие":["Bewerben mit einem Klick"],\
"Попробуйте без регистрации":["Ohne Registrierung testen"],\
"Пять шагов от резюме до оффера":["Fünf Schritte vom Lebenslauf zum Jobangebot"],\
"Скачать для":["Download für"],\
"Сколько работы отдать нам":["Wie viel Arbeit Sie abgeben"],\
"Сравнить тарифы":["Tarife vergleichen"],\
"Сравнить тарифы подробно":["Tarife im Detail vergleichen"],\
"Вакансии из разных источников собраны вместе, повторы убраны.":["Stellen aus verschiedenen Quellen an einem Ort, Dubletten entfernt."],\
"Ещё города":["Weitere Städte"],\
"Загрузите резюме: у каждой вакансии появится процент совпадения с вашим опытом.":["Laden Sie Ihren Lebenslauf hoch: Jede Stelle erhält einen Match-Wert zu Ihrer Erfahrung."],\
"На какие вакансии вы подходите?":["Zu welchen Stellen passen Sie?"],\
"Найдите свою вакансию":["Finden Sie Ihre Stelle"],\
"Один список без дублей":["Eine Liste ohne Dubletten"],\
"По городам":["Nach Städten"],\
"По профессиям в Москве":["Nach Berufen in Moskau"],\
"У каждой вакансии видно, насколько она совпадает с вашим опытом.":["Bei jeder Stelle sehen Sie, wie gut sie zu Ihrer Erfahrung passt."],\
"Войдите, чтобы узнать процент":["Melden Sie sich an, um Ihre Übereinstimmung zu sehen"],\
"Вы подходите на":["Sie passen zu"],\
"Если резюме уже в профиле, сразу покажем совпадение с этой вакансией.":["Wenn Ihr Lebenslauf schon in Ihrem Profil ist, zeigen wir sofort, wie gut Sie zu dieser Stelle passen."],\
"Покажем, что из вашего опыта уже подходит, а чего не хватает.":["Wir zeigen, was aus Ihrer Erfahrung schon passt und was fehlt."],\
"Создайте аккаунт и загрузите резюме. Это бесплатно.":["Erstellen Sie ein Konto und laden Sie Ihren Lebenslauf hoch. Das ist kostenlos."],\
"Узнайте свой процент":["Übereinstimmung ansehen"],\
"← Назад ко входу":["← Zurück zur Anmeldung"],\
"Email аккаунта":["E-Mail des Kontos"],\
"Вернуться к форме входа":["Zurück zur Anmeldung"],\
"Восстановление доступа":["Passwort zurücksetzen"],\
"Если аккаунт существует, письмо со ссылкой отправлено на указанный email.":["Falls ein Konto existiert, haben wir einen Link zum Zurücksetzen an diese E-Mail gesendet."],\
"Запросить новую":["Neuen Link anfordern"],\
"Не удалось запросить восстановление доступа. Попробуйте ещё раз.":["Das Zurücksetzen konnte nicht angefordert werden. Versuchen Sie es erneut."],\
"Не удалось изменить пароль. Попробуйте ещё раз.":["Das Passwort konnte nicht geändert werden. Versuchen Sie es erneut."],\
"Отправить ссылку для сброса":["Link zum Zurücksetzen senden"],\
"Отправляем…":["Wird gesendet…"],\
"Пароли не совпадают.":["Die Passwörter stimmen nicht überein."],\
"Повторите пароль":["Passwort wiederholen"],\
"Придумайте новый пароль для входа в аккаунт":["Wählen Sie ein neues Passwort für Ihr Konto"],\
"Сейчас не получается отправить письмо. Напишите на support@openqareer.com":["Wir können die E-Mail gerade nicht senden. Schreiben Sie an support@openqareer.com"],\
"Сохранить новый пароль":["Neues Passwort speichern"],\
"Укажите email, привязанный к вашему аккаунту":["Geben Sie die mit Ihrem Konto verknüpfte E-Mail ein"],\
"Вопрос по аккаунту, оплате или работе кабинета: выберите удобный канал. Поддержка отвечает в течение рабочего дня. Частые ответы собраны в разделе <a>«Вопросы и ответы»</a>.":["Fragen zu Konto, Zahlung oder Ihrem Bereich: Wählen Sie den passenden Kanal. Der Support antwortet innerhalb eines Werktags. Häufige Antworten finden Sie unter <a>„Fragen und Antworten“</a>."],\
"Вступить в группу":["Der Gruppe beitreten"],\
"Группа пользователей OpenQareer: новости продукта, идеи и обсуждения.":["Die Nutzergruppe von OpenQareer: Produktneuigkeiten, Ideen und Diskussionen."],\
"Для вопросов по оплате, данным и аккаунту. Возврат денег тоже по письму. Пишите с адреса, на который зарегистрирован аккаунт.":["Für Fragen zu Zahlung, Daten und Konto. Auch Rückerstattungen laufen per E-Mail. Schreiben Sie von der Adresse, mit der Ihr Konto registriert ist."],\
"Ещё не зарегистрированы?":["Noch nicht registriert?"],\
"Как выгрузить или удалить данные":["So exportieren oder löschen Sie Ihre Daten"],\
"Как найти удалённую работу":["So finden Sie einen Remote-Job"],\
"Как отменить подписку":["So kündigen Sie Ihr Abo"],\
"Как проверить резюме на ATS":["So prüfen Sie den Lebenslauf auf ATS"],\
"Как связаться с поддержкой":["So erreichen Sie den Support"],\
"Как установить приложение на Mac":["So installieren Sie die App auf dem Mac"],\
"Не присылайте пароли и данные банковских карт: поддержка их не запрашивает.":["Senden Sie keine Passwörter oder Bankkartendaten: Der Support fragt nie danach."],\
"Опишите, что делали и что произошло, по шагам.":["Beschreiben Sie Schritt für Schritt, was Sie getan haben und was passiert ist."],\
"Открыть @openqareer_bot":["@openqareer_bot öffnen"],\
"персональные данные":["personenbezogene Daten"],\
"Поддержка OpenQareer":["OpenQareer-Support"],\
"Поддержка OpenQareer: support@openqareer.com, Telegram-бот @openqareer_bot. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["OpenQareer-Support: support@openqareer.com, Telegram-Bot @openqareer_bot. Wir antworten innerhalb eines Werktags auf Fragen zu Lebenslauf, Stellen und Tarifen."],\
"Поддержка OpenQareer: support@openqareer.com. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["OpenQareer-Support: support@openqareer.com. Wir antworten innerhalb eines Werktags auf Fragen zu Lebenslauf, Stellen und Tarifen."],\
"Поддержка OpenQareer: почта и Telegram-бот":["OpenQareer-Support: E-Mail und Telegram-Bot"],\
"Поддержка OpenQareer: почта, Telegram-бот и сообщество":["OpenQareer-Support: E-Mail, Telegram-Bot und Community"],\
"Приложите снимок экрана, если что-то выглядит не так.":["Fügen Sie einen Screenshot bei, wenn etwas nicht richtig aussieht."],\
"Соберите профиль из резюме и посмотрите подходящие вакансии.":["Erstellen Sie Ihr Profil aus dem Lebenslauf und sehen Sie passende Stellen."],\
"согласие":["Einwilligung"],\
"Сообщество":["Community"],\
"Уведомления об откликах и интервью приходят в Telegram. Вопросы поддержки пишите на почту.":["Benachrichtigungen zu Bewerbungen und Interviews kommen per Telegram. Fragen an den Support senden Sie per E-Mail."],\
"Укажите email аккаунта.":["Geben Sie die E-Mail-Adresse Ihres Kontos an."],\
"Чтобы ответ пришёл быстрее":["Damit die Antwort schneller kommt"],\
"{countries}. Если для страны нет проверенного правила, карточка так и говорит и даёт официальный источник.":[["countries"],". Gibt es für ein Land keine geprüfte Regel, steht das auf der Karte, zusammen mit der offiziellen Quelle."],\
"Вакансии в стране":["Stellen im Land"],\
"Вопросы о релокации":["Fragen zur Relocation"],\
"Документы и вакансии в стране":["Unterlagen und Stellen im Land"],\
"Зарплата на руки и сравнение двух-трёх стран рядом.":["Nettogehalt und Vergleich von zwei bis drei Ländern nebeneinander."],\
"Как найти работу за границей?":["Wie finde ich Arbeit im Ausland?"],\
"Какие страны вы оцениваете?":["Welche Länder bewerten Sie?"],\
"Нет. Мы сверяем ваши ответы с официальными правилами и показываем, какие пути открыты. Решение принимает консульство или миграционная служба страны.":["Nein. Wir gleichen Ihre Antworten mit den offiziellen Regeln ab und zeigen, welche Wege offen sind. Die Entscheidung trifft das Konsulat oder die Migrationsbehörde des Landes."],\
"Ограничения профиля":["Hürden im Profil"],\
"Ответы из шести вопросов уже будут в анкете, начинать заново не придётся.":["Ihre Antworten auf die sechs Fragen stehen schon im Fragebogen, Sie müssen nicht neu anfangen."],\
"После регистрации":["Nach der Registrierung"],\
"С релокацией и спонсорством визы, с процентом совпадения с вашим резюме.":["Mit Relocation und Visa-Sponsoring, mit Übereinstimmung zu Ihrem Lebenslauf in Prozent."],\
"Что в вашем опыте и дипломе мешает и как это обойти.":["Was in Erfahrung und Abschluss im Weg steht und wie Sie das lösen."],\
"Что нужно для вашего пути и для семьи, по официальным источникам.":["Was Ihr Weg und Ihre Familie erfordern, nach offiziellen Quellen."],\
"Экономика переезда":["Umzugsrechnung"],\
"Это гарантия, что мне дадут визу?":["Garantiert mir das ein Visum?"],\
"Как найти работу за границей":["So finden Sie Arbeit im Ausland"],\
"Как уезжают работать":["So klappt der Job im Ausland"],\
"Не рейтинг «лучших стран», а пути релокации, которые открыты именно вам, с вашим гражданством, профессией, языком и семьёй. По официальным правилам, у каждой цифры есть источник.":["Kein Ranking der „besten Länder“, sondern Relocation-Wege, die genau Ihnen offenstehen – mit Ihrer Staatsangehörigkeit, Ihrem Beruf, Ihren Sprachkenntnissen und Ihrer Familie. Nach den offiziellen Regeln, jede Zahl mit Quelle."],\
"Оценка переезда · 6 вопросов · без регистрации":["Umzugscheck · 6 Fragen · ohne Anmeldung"],\
"Работа за границей и релокация, пути по странам | OpenQareer":["Arbeiten im Ausland und Relocation: Wege je Land | OpenQareer"],\
"Работа за границей: в какую страну вы можете переехать":["Arbeiten im Ausland: In welches Land können Sie umziehen?"],\
"Хотите сравнить зарплаты после налогов?":["Gehälter nach Steuern vergleichen?"],\
"Шесть вопросов о работе за границей. По каждой стране лучший путь релокации, требования с официальным источником и зарплата до налогов.":["Sechs Fragen zur Arbeit im Ausland. Je Land der beste Relocation-Weg, Anforderungen mit offizieller Quelle und Bruttogehalt."],\
" · лучше всего подходит":[" · passt am besten"],\
", проверено {date}":[", geprüft am ",["date"]],\
"{years, plural, one {# лет опыта} few {# лет опыта} many {# лет опыта} other {# лет опыта}}":[["years","plural",{"one":["#"," Jahr Erfahrung"],"other":["#"," Jahre Erfahrung"]}]],\
"+ Добавить страну":["+ Land hinzufügen"],\
"= до налогов":["= brutto"],\
"10+ лет опыта":["10+ Jahre Erfahrung"],\
"английский {level}":["Englisch ",["level"]],\
"без английского":["ohne Englisch"],\
"без диплома":["ohne Abschluss"],\
"Ваш результат":["Ihr Ergebnis"],\
"Два пути, которые вам открыты":["Zwei Wege, die Ihnen offenstehen"],\
"Добавить страну":["Land hinzufügen"],\
"Зарплата здесь считается в {needed}.":["Das Gehalt wird hier in ",["needed"]," berechnet."],\
"Источник:":["Quelle:"],\
"Курс на {date}.":["Wechselkurs vom ",["date"],"."],\
"Можно сравнить до трёх стран":["Bis zu drei Länder vergleichbar"],\
"Налога на доход нет: на руки":["Keine Einkommensteuer: netto"],\
"Нужно проверить":["Zu prüfen"],\
"Ответы: {summary}.":["Antworten: ",["summary"],"."],\
"Полная оценка в Pro":["Volle Analyse in Pro"],\
"Полная оценка переезда с документами и ограничениями профиля доступна в Pro.":["Die vollständige Umzugsanalyse mit Unterlagen und Hürden im Profil gibt es in Pro."],\
"Посчитать в {needed}":["In ",["needed"]," berechnen"],\
"Предварительная оценка по 6 ответам":["Erste Einschätzung aus 6 Antworten"],\
"Препятствие":["Hürde"],\
"признание диплома, документы для партнёра, вакансии в стране под вашу профессию и сколько стоит жизнь. Это следующий шаг — ваши 6 ответов перенесутся в полную анкету.":["Diplomanerkennung, Unterlagen für Partner, Stellen im Land für Ihren Beruf und Lebenshaltungskosten. Das ist der nächste Schritt – Ihre 6 Antworten werden in den vollständigen Fragebogen übernommen."],\
"Пример результата":["Beispielergebnis"],\
"Проверенного пути нет":["Kein geprüfter Weg"],\
"Путь, который вам открыт":["Ein Weg, der Ihnen offensteht"],\
"с дипломом":["mit Abschluss"],\
"Скопируйте адрес страницы":["Kopieren Sie die Seitenadresse"],\
"Сравнить страны:":["Länder vergleichen:"],\
"Страны для сравнения":["Länder zum Vergleich"],\
"Сумма указана в {entered}, зарплата здесь в {needed}: курс без источника не берём.":["Betrag in ",["entered"],", Gehalt hier in ",["needed"],": Ohne Quelle nutzen wir keinen Wechselkurs."],\
"Три пути, которые вам открыты":["Drei Wege, die Ihnen offenstehen"],\
"Убрать {country}":[["country"]," entfernen"],\
"хочу {amount} на руки":["Wunsch: ",["amount"]," netto"],\
"Что ещё не учтено.":["Noch nicht berücksichtigt:"],\
"Чтобы {net} на руки, нужно до налогов в месяц (ставки {year})":["Nötiges Monatsbrutto für ",["net"]," netto (Sätze ",["year"],")"],\
"10 лет и больше":["10 Jahre und mehr"],\
"2–4 года":["2–4 Jahre"],\
"5–9 лет":["5–9 Jahre"],\
"A2 — базовый":["A2 – Grundkenntnisse"],\
"B1 — средний":["B1 – Mittelstufe"],\
"B2 — рабочий":["B2 – gute Kenntnisse"],\
"C1 и выше":["C1 und höher"],\
"IT и разработка":["IT und Softwareentwicklung"],\
"Английский: {value}":["Englisch: ",["value"]],\
"Ваши ответы":["Ihre Antworten"],\
"Вопрос {step} из {total}":["Frage ",["step"]," von ",["total"]],\
"Вы переезжаете один или с семьёй?":["Ziehen Sie allein oder mit Familie um?"],\
"Гражданство: {value}":["Staatsangehörigkeit: ",["value"]],\
"До {max} стран — по карточке на каждую.":["Bis zu ",["max"]," Länder – je eine Karte."],\
"До 2 лет":["Bis zu 2 Jahre"],\
"Другая профессия":["Anderer Beruf"],\
"Есть диплом":["Mit Abschluss"],\
"Инженерия и производство":["Ingenieurwesen und Produktion"],\
"Какие страны рассматриваете?":["Welche Länder kommen infrage?"],\
"Какое у вас гражданство?":["Welche Staatsangehörigkeit haben Sie?"],\
"Какой у вас английский?":["Wie gut ist Ihr Englisch?"],\
"Кем вы работаете?":["Was machen Sie beruflich?"],\
"Медицина":["Medizin"],\
"Назад":["Zurück"],\
"Не знаю английский":["Kein Englisch"],\
"Нет диплома":["Ohne Abschluss"],\
"Один":["Allein"],\
"около минуты":["etwa 1 Minute"],\
"Опыт в профессии":["Berufserfahrung"],\
"Пока не знаю":["Weiß ich noch nicht"],\
"Показать пути":["Wege anzeigen"],\
"Продажи и маркетинг":["Vertrieb und Marketing"],\
"Профессия: {value}":["Beruf: ",["value"]],\
"С партнёром":["Mit Partner/in"],\
"С партнёром и детьми":["Mit Partner/in und Kindern"],\
"Сколько вы хотите получать на руки?":["Wie viel möchten Sie netto verdienen?"],\
"Сумма на руки в месяц":["Nettobetrag pro Monat"],\
"Финансы и бухгалтерия":["Finanzen und Buchhaltung"],\
"{year}, проверено {date}":[["year"],", geprüft am ",["date"]],\
"Аренда":["Miete"],\
"Вопросы о расчёте зарплаты":["Fragen zur Gehaltsberechnung"],\
"Все {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":["Alle ",["count","plural",{"one":["#"," Land"],"other":["#"," Länder"]}]],\
"Вторая страна":["Zweites Land"],\
"Выбираете страну для работы?":["Suchen Sie ein Land zum Arbeiten?"],\
"дефицит":["Fehlbetrag"],\
"Зарплата до налогов":["Bruttogehalt"],\
"Зарплата до налогов в месяц":["Bruttogehalt pro Monat"],\
"Зарплата до налогов, {symbol}/мес":["Bruttogehalt, ",["symbol"],"/Monat"],\
"Из них социальные взносы":["Davon Sozialabgaben"],\
"Источник: {source}. Расчёт для найма, без ИП и digital nomad.":["Quelle: ",["source"],". Berechnung für Angestellte, nicht für Selbstständige oder digitale Nomaden."],\
"Источники для страны «{country}»":["Quellen für „",["country"],"“"],\
"Личные расходы и остаток":["Ausgaben und was übrig bleibt"],\
"На руки в месяц":["Netto pro Monat"],\
"На руки в месяц, в среднем за год":["Netto pro Monat im Jahresdurchschnitt"],\
"На руки за год":["Netto pro Jahr"],\
"Нагрузка: {rate}":["Abgabenquote: ",["rate"]],\
"Найти подходящие вакансии":["Passende Stellen finden"],\
"Налоги и взносы за год":["Steuern und Abgaben pro Jahr"],\
"НДФЛ за год":["Einkommensteuer pro Jahr"],\
"не выросла":["nicht erreicht"],\
"Основные {count}":["Wichtigste ",["count"]],\
"Остаток:":["Übrig:"],\
"Оцените пути переезда":["Umzugswege prüfen"],\
"По месяцам":["Nach Monaten"],\
"Расчёт для найма.":["Berechnung für Angestellte."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года.":["Netto-Berechnung für ",["count","plural",{"one":["#"," Land"],"other":["#"," Länder"]}]," mit den Sätzen 2026."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}}. НДФЛ России по месяцам и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}} по ставкам 2026 года. Выбираете страну для работы?":["Netto-Berechnung für ",["count","plural",{"one":["#"," Land"],"other":["#"," Länder"]}],". Russische Einkommensteuer nach Monaten und ",["rest","plural",{"one":["#"," weiteres Land"],"other":["#"," weitere Länder"]}]," mit den Sätzen 2026. Suchen Sie ein Land zum Arbeiten?"],\
"Скопировать ссылку на расчёт":["Link zur Berechnung kopieren"],\
"Сохранить страну для подбора вакансий":["Land für die Stellensuche speichern"],\
"Сравнение и источники ставок":["Vergleich und Quellen der Sätze"],\
"Ставка 15 % с месяца":["15 % ab Monat"],\
"Страховка":["Versicherung"],\
"Сумма на руки":["Nettobetrag"],\
"Считать от":["Berechnen ab"],\
"вакансий с вилкой":["Stellen mit Gehaltsspanne"],\
"Вилки по уровням":["Gehaltsspannen nach Level"],\
"Выборка":["Stichprobe"],\
"Годовые суммы в долларах США.":["Jahresbeträge in US-Dollar."],\
"Зарплата в вакансиях":["Gehalt in Stellenanzeigen"],\
"Медиана верхней границы":["Median der Obergrenze"],\
"Медиана нижней границы":["Median der Untergrenze"],\
"По странам":["Nach Ländern"],\
"Половина вакансий":["Die Hälfte der Stellen"],\
"Профессии в США":["Berufe in den USA"],\
"Профессия":["Beruf"],\
": оценка профиля и ролей, подбор вакансий и 2 отклика в месяц без срока.":[": Profil- und Rollenbewertung, Stellenauswahl und 2 Bewerbungen im Monat, zeitlich unbegrenzt."],\
"Входит":["Enthalten"],\
"Начните с Free":["Starten Sie mit Free"],\
"Не входит":["Nicht enthalten"],\
"Не уверены, что нужно платить?":["Nicht sicher, ob Sie zahlen müssen?"],\
"Роли, резюме и отклик в одно нажатие есть на всех тарифах. Standard добавляет тренировки и «Хочу в компанию», Pro все роли и подготовку к собеседованиям. Max снимает лимит на резюме, письма и тренировки, ведёт LinkedIn, разбирает интервью и помогает торговаться за оффер.":["Rollen, Lebenslauf und Bewerben mit einem Klick gibt es in allen Tarifen. Standard ergänzt Trainings und „Wunschfirmen“, Pro alle Rollen und die Gesprächsvorbereitung. Max hebt das Limit für Lebensläufe, Anschreiben und Trainings auf, betreut LinkedIn, analysiert Interviews und hilft, um das Angebot zu verhandeln."],\
"Сравнение":["Vergleich"],\
"Тариф для сравнения":["Tarif zum Vergleichen"],\
"Что входит в каждый тариф":["Was jeder Tarif enthält"],\
"Что умеет OpenQareer":["Was OpenQareer kann"],\
"Без регистрации уже доступны:":["Ohne Registrierung sofort nutzbar:"],\
"вопросы на собеседовании":["Fragen im Vorstellungsgespräch"],\
"ИИ собирает отклик, вы нажимаете один раз, приложение отправляет. Без вашего нажатия ничего не уйдёт.":["Die KI stellt die Bewerbung zusammen, Sie klicken einmal, die App sendet sie. Ohne Ihren Klick wird nichts gesendet."],\
"Как работают отклики":["So funktionieren Bewerbungen"],\
"калькулятор зарплаты на руки":["Netto-Gehaltsrechner"],\
"Начните бесплатно: должности под ваш опыт, вакансии и 2 отклика в месяц с резюме и письмом. Нужно больше откликов, ролей и тренировок? Выберите платный тариф.":["Starten Sie kostenlos: Positionen zu Ihrer Erfahrung, Stellen und 2 Bewerbungen im Monat mit Lebenslauf und Anschreiben. Mehr Bewerbungen, Rollen und Trainings? Wählen Sie einen kostenpflichtigen Tarif."],\
"Об оплате":["Zur Zahlung"],\
"От выбора роли до оффера: тарифы OpenQareer":["Von der Rollenwahl zum Jobangebot: die Tarife von OpenQareer"],\
"Отклик в одно нажатие":["Bewerben mit einem Klick"],\
"оценка переезда":["Umzugscheck"],\
"Тарифы, листаются вбок":["Tarife, seitlich wischbar"],\
"Шаги, листаются вбок":["Schritte, seitlich wischbar"],\
"Введите код":["Code eingeben"],\
"Код из приложения или резервный код":["Code aus Ihrer Authenticator-App oder ein Backup-Code"],\
"Не удалось войти. Повторите попытку.":["Anmeldung nicht möglich. Versuchen Sie es erneut."],\
"Free остаётся с вами навсегда, карта не нужна: оценка профиля, должности, подбор по одной роли, 2 отклика в месяц с резюме и письмом. Что дают платные тарифы, смотрите на странице <a>«Тарифы»</a>.":["Free bleibt Ihnen dauerhaft, ohne Karte: Profilbewertung, passende Positionen, Stellenauswahl für eine Rolle und 2 Bewerbungen im Monat mit Lebenslauf und Anschreiben. Was die kostenpflichtigen Tarife bieten, sehen Sie auf der Seite <a>„Tarife“</a>."],\
"OpenQareer ищет работу с ИИ: роли по опыту, резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Кто делает сервис и откуда данные.":["OpenQareer sucht mit KI Arbeit: Rollen nach Ihrer Erfahrung, Lebenslauf passend zur Stelle, Anschreiben und Bewerben mit einem Klick. Wer den Dienst macht und woher die Daten stammen."],\
"OpenQareer основал Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции.":["OpenQareer wurde von Alexey Denisov gegründet, der fünfzehn Jahre lang Technologie und IT-Betrieb verantwortet hat."],\
"OpenQareer по резюме показывает, кем вам работать и сколько там платят, находит вакансии и готовит отклик: резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение его отправляет.":["OpenQareer zeigt anhand Ihres Lebenslaufs, als was Sie arbeiten können und was man dort verdient, findet Stellen und bereitet die Bewerbung vor: Lebenslauf, Anschreiben und Antworten auf das Formular. Sie klicken einmal, und die App sendet sie ab."],\
"Алексей Денисов":["Alexey Denisov"],\
"Алексей Денисов, основатель OpenQareer":["Alexey Denisov, Gründer von OpenQareer"],\
"Вакансии без дублей.":["Stellen ohne Dubletten."],\
"Вакансии.":["Stellen."],\
"Вопрос о смене профессии или следующем шаге, когда нужен разговор, а не список.":["Eine Frage zum Berufswechsel oder zum nächsten Schritt, wenn Sie ein Gespräch brauchen und keine Liste."],\
"Вопросы с разбором сильного ответа, тренировки по STAR и разговор о деньгах. Объём зависит от тарифа.":["Fragen mit Analyse einer starken Antwort, STAR-Training und das Gespräch über Geld. Der Umfang hängt vom Tarif ab."],\
"Все статьи":["Alle Artikel"],\
"Всё, что обычно собираешь по пяти сайтам, в одном месте.":["Alles, was man sonst auf fünf Websites zusammensucht, an einem Ort."],\
"Вы видите резюме и письмо до отправки и можете поправить любую строку.":["Sie sehen Lebenslauf und Anschreiben vor dem Versand und können jede Zeile ändern."],\
"Вы принимаете решения. Мы готовим материалы.":["Sie entscheiden. Wir bereiten die Unterlagen vor."],\
"Выгрузите их и удалите вместе с аккаунтом в настройках.":["Exportieren und löschen Sie sie zusammen mit dem Konto in den Einstellungen."],\
"Годовой отчёт":["Jahresbericht"],\
"Да, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик. Без нажатия ничего не уходит.":["Ja, auf Ihren Klick. Die KI bereitet Lebenslauf, Anschreiben und Formularantworten vor, Sie klicken einmal, und die App für Mac oder Windows sendet die Bewerbung. Ohne Klick wird nichts gesendet."],\
"Данные ваши.":["Ihre Daten gehören Ihnen."],\
"Для тех, кто не знает, какую работу выбрать, меняет профессию или хочет новую роль, но не понимает, с чего начать.":["Für alle, die nicht wissen, welchen Job sie wählen sollen, den Beruf wechseln oder eine neue Rolle möchten, aber nicht wissen, wo sie anfangen sollen."],\
"Доски компаний, открытые ленты и LinkedIn в одном списке. У каждой процент совпадения.":["Karriereseiten von Unternehmen, offene Feeds und LinkedIn in einer Liste. Jede Stelle mit Match-Wert."],\
"Доски компаний, открытые ленты, hh.ru и LinkedIn в одном списке. У каждой процент совпадения.":["Karriereseiten von Unternehmen, offene Feeds und LinkedIn in einer Liste. Jede Stelle mit einem Match-Wert."],\
"Живой каталог.":["Lebendiger Katalog."],\
"Загрузите резюме или расскажите о себе. Первый результат бесплатно.":["Laden Sie Ihren Lebenslauf hoch oder erzählen Sie von sich. Das erste Ergebnis ist kostenlos."],\
"Зарплаты — это вилки из вакансий.":["Die Gehälter sind Spannen aus Stellenanzeigen."],\
"Зарплаты по этим ролям.":["Gehälter für diese Rollen."],\
"И размер выборки.":["Und die Stichprobengröße."],\
"Из разных источников, в одном списке, у каждой процент совпадения с вашим опытом.":["Aus verschiedenen Quellen, in einer Liste, jede mit Match-Wert zu Ihrer Erfahrung."],\
"ИИ карьерный консультант.":["KI-Karrierecoach."],\
"Источник и дата у каждой цифры":["Quelle und Datum bei jeder Zahl"],\
"Каждая вакансия называет источник и дату наблюдения.":["Jede Stelle nennt Quelle und Beobachtungsdatum."],\
"Каждая вакансия называет источник и дату наблюдения. Одна вакансия сравнивается как одна, это не анализ рынка.":["Jede Stelle nennt Quelle und Beobachtungsdatum. Eine einzelne Stelle wird als eine verglichen, das ist keine Marktanalyse."],\
"Каждая цифра в отчётах названа с источником, датой и размером выборки, метод описан на странице <a>«Как мы считаем»</a>. Одна вакансия сравнивается как одна, это не анализ рынка.":["Jede Zahl in den Berichten wird mit Quelle, Datum und Stichprobengröße genannt, die Methode ist auf der Seite <a>„So rechnen wir“</a> beschrieben. Eine einzelne Stelle wird als eine verglichen, das ist keine Marktanalyse."],\
"Как мы считаем":["So rechnen wir"],\
"Как сменить профессию в 30–35 лет":["Berufswechsel mit 30–35"],\
"Как собираем, сводим дубли и пересчитываем, и что цифры не показывают. Это срез нашего каталога, а не весь рынок.":["Wie wir sammeln, Dubletten zusammenführen und neu berechnen, und was die Zahlen nicht zeigen. Es ist ein Ausschnitt aus unserem Katalog, nicht der ganze Markt."],\
"Как это выглядит:":["So sieht es aus:"],\
"Калькулятор «на руки» считает по ставкам 2026 года, для {count} стран, со ссылками на официальные источники.":["Der Netto-Rechner arbeitet mit den Sätzen von 2026, für ",["count"]," Länder, mit Links zu offiziellen Quellen."],\
"Карта не нужна.":["Keine Karte nötig."],\
"Кем можно работать с вашим опытом":["Als was Sie mit Ihrer Erfahrung arbeiten können"],\
"Кем работать.":["Als was arbeiten."],\
"Кто делает OpenQareer?":["Wer macht OpenQareer?"],\
"Кто и для чего этот сервис?":["Für wen und wozu ist dieser Dienst?"],\
"Кто стоит за OpenQareer":["Wer hinter OpenQareer steht"],\
"Метод открыт.":["Die Methode ist offen."],\
"Можно ли доверять зарплатам и процентам совпадения?":["Kann man Gehältern und Match-Werten vertrauen?"],\
"Мы собираем вакансии, сводим дубли и пересчитываем цифры. Это срез нашего каталога, а не весь рынок.":["Wir sammeln Stellen, führen Dubletten zusammen und berechnen die Zahlen neu. Es ist ein Ausschnitt aus unserem Katalog, nicht der ganze Markt."],\
"Налоги зависят от страны.":["Steuern hängen vom Land ab."],\
"Налоги по официальным ставкам.":["Steuern nach offiziellen Sätzen."],\
"Начните с роли, которую хотите получить":["Beginnen Sie mit der Rolle, die Sie erreichen wollen"],\
"Нет источника, даты и размера выборки — нет цифры. Это правило, а не обещание на словах.":["Ohne Quelle, Datum und Stichprobengröße keine Zahl. Das ist eine Regel, kein bloßes Versprechen."],\
"Ничего не уйдёт без вашего нажатия.":["Ohne Ihren Klick wird nichts gesendet."],\
"О сервисе OpenQareer: поиск работы с ИИ и его автор":["Über OpenQareer: Jobsuche mit KI und ihr Autor"],\
"Обычно поиск работы идёт наоборот. Сначала десятки вкладок с вакансиями, потом сомнения: подхожу ли, сколько там платят, что писать в письме. Мы разворачиваем порядок. Сначала вы выбираете роль, потом получаете всё, что нужно для отклика.":["Meist läuft die Jobsuche andersherum. Erst Dutzende Tabs mit Stellen, dann Zweifel: Passe ich, was zahlt man dort, was schreibe ich ins Anschreiben. Wir drehen die Reihenfolge um. Zuerst wählen Sie die Rolle, dann erhalten Sie alles für die Bewerbung."],\
"основатель":["Gründer"],\
"Основатель Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции. Его страница и все статьи открыты: <a>Алексей Денисов</a>.":["Gegründet von Alexey Denisov, der fünfzehn Jahre lang Technologie und IT-Betrieb verantwortet hat. Seine Seite und alle Artikel sind offen zugänglich: <a>Alexey Denisov</a>."],\
"Отклик.":["Bewerbung."],\
"Откуда у нас цифры и можно ли им верить?":["Woher stammen die Zahlen und kann man ihnen vertrauen?"],\
"Отправляет ли OpenQareer отклики за меня?":["Sendet OpenQareer Bewerbungen für mich?"],\
"Подготовка к собеседованию.":["Vorbereitung aufs Vorstellungsgespräch."],\
"Покажем должности, на которые вы проходите, даже если не знаете, куда идти, и зарплаты по ним.":["Wir zeigen die Rollen, die zu Ihnen passen, auch wenn Sie nicht wissen, wohin, und die Gehälter dazu."],\
"Показываем медиану вилок, только когда данных хватает для сравнения. Размер выборки указан у каждой профессии.":["Wir zeigen den Median der Gehaltsspannen nur, wenn die Daten für einen Vergleich reichen. Die Stichprobengröße steht bei jedem Beruf."],\
"Пополняется каждый день из прямых досок компаний, открытых лент и LinkedIn.":["Wird täglich aus Karriereseiten von Unternehmen, offenen Feeds und LinkedIn ergänzt."],\
"Пополняется каждый день из прямых досок компаний, открытых лент, hh.ru и LinkedIn. Актуальное число вакансий, компаний и источников с датой обновления — в годовом отчёте.":["Wird täglich aus Karriereseiten von Unternehmen, offenen Feeds und LinkedIn aktualisiert. Die aktuelle Zahl der Stellen, Unternehmen und Quellen mit Aktualisierungsdatum steht im Jahresbericht."],\
"Проверка на ATS и текст из ваших подтверждённых фактов, без выдуманного опыта.":["ATS-Prüfung und Text aus Ihren bestätigten Fakten, ohne erfundene Erfahrung."],\
"Профиль видите только вы, работодатели его не видят. Данные можно выгрузить и удалить вместе с аккаунтом. Условия описаны в <a>документах</a>.":["Ihr Profil sehen nur Sie, Arbeitgeber sehen es nicht. Daten können Sie exportieren und mit dem Konto löschen. Die Bedingungen stehen in den <a>Dokumenten</a>."],\
"Профиль видите только вы.":["Ihr Profil sehen nur Sie."],\
"Пятнадцать лет отвечал за технологии и ИТ-операции в крупных компаниях: энергетика, облачные сервисы, корпоративное образование. Работал с компаниями Россети Цифра, VK Tech и Корпоративным университетом Сбербанка, а также в Kaspersky. Сооснователь Fishance Berhad (Малайзия). Привык к сложным сервисам, командам и поддержке клиентов, поэтому делает OpenQareer так, чтобы выбор роли опирался на данные, а не на догадки.":["Fünfzehn Jahre Verantwortung für Technologie und IT-Betrieb in großen Unternehmen: Energie, Cloud-Dienste, betriebliche Weiterbildung. Zusammenarbeit mit Rosseti Digital, VK Tech und der Corporate University der Sberbank sowie Tätigkeit bei Kaspersky. Mitgründer von Fishance Berhad (Malaysia). Vertraut mit komplexen Diensten, Teams und Kundensupport und baut OpenQareer deshalb so, dass die Rollenwahl auf Daten beruht, nicht auf Vermutungen."],\
"Работодатели его не видят, отклик получает только та компания, куда вы его отправили. Данные мы не продаём и не передаём.":["Arbeitgeber sehen es nicht, die Bewerbung erhält nur das Unternehmen, an das Sie sie gesendet haben. Wir verkaufen Ihre Daten nicht und geben sie nicht weiter."],\
"Резюме и письмо готовит ИИ.":["Lebenslauf und Anschreiben erstellt die KI."],\
"Резюме и письмо под вакансию.":["Lebenslauf und Anschreiben passend zur Stelle."],\
"Резюме или рассказ о себе.":["Lebenslauf oder ein Bericht über sich."],\
"Резюме под вакансию, письмо и ответы на анкету готовит ИИ. Отправка в одно нажатие.":["Lebenslauf zur Stelle, Anschreiben und Formularantworten erstellt die KI. Versand mit einem Klick."],\
"Решение о найме принимает компания. Мы не обещаем интервью, оффер или трудоустройство.":["Die Einstellungsentscheidung trifft das Unternehmen. Wir versprechen weder Gespräche noch Angebote oder eine Anstellung."],\
"Роли под ваш опыт.":["Rollen zu Ihrer Erfahrung."],\
"Сервис, который по резюме показывает, кем можно работать, сколько там платят и какие вакансии подходят, и готовит резюме и письмо под вакансию. Это не кадровое агентство и не работодатель: решение о найме принимает компания.":["Ein Dienst, der anhand des Lebenslaufs zeigt, als was man arbeiten kann, was man dort verdient und welche Stellen passen, und Lebenslauf und Anschreiben zur Stelle erstellt. Er ist weder Personalagentur noch Arbeitgeber: Die Einstellungsentscheidung trifft das Unternehmen."],\
"Сколько платят на вашей должности и в вашем городе, с датой и размером выборки.":["Was man in Ihrer Position und Stadt verdient, mit Datum und Stichprobengröße."],\
"Сколько стоит и что бесплатно?":["Was kostet es und was ist kostenlos?"],\
"Соберём резюме из вашего опыта и проверим его на ATS.":["Wir erstellen den Lebenslauf aus Ihrer Erfahrung und prüfen ihn mit ATS-Check."],\
"Собеседование.":["Vorstellungsgespräch."],\
"Статьи автора о том, кем работать и как сменить профессию:":["Artikel des Autors darüber, als was man arbeiten und wie man den Beruf wechseln kann:"],\
"Статьи о поиске работы:":["Artikel zur Jobsuche:"],\
"Сумму на руки проверяйте по официальным источникам своей страны.":["Prüfen Sie den Nettobetrag anhand offizieller Quellen Ihres Landes."],\
"Текст собирается только из подтверждённых вами фактов. Любую строку можно исправить или убрать.":["Der Text entsteht nur aus von Ihnen bestätigten Fakten. Jede Zeile können Sie korrigieren oder entfernen."],\
"Тренировки и подготовка к разговору о деньгах.":["Trainings und Vorbereitung auf das Gehaltsgespräch."],\
"Увидите должности, которые подтверждает ваш опыт уже сейчас, и чего не хватает до соседних.":["Sie sehen, welche Positionen Ihre Erfahrung schon jetzt belegt und was bis zu den benachbarten fehlt."],\
"Факты резюме подтверждаете вы.":["Die Fakten im Lebenslauf bestätigen Sie."],\
"Частые вопросы о сервисе":["Häufige Fragen zum Dienst"],\
"Часть инструментов работает сразу, без аккаунта.":["Ein Teil der Werkzeuge funktioniert sofort, ohne Konto."],\
"Что вы контролируете сами":["Was Sie selbst steuern"],\
"Что вы получите":["Was Sie bekommen"],\
"Что с моими данными?":["Was passiert mit meinen Daten?"],\
"Что такое OpenQareer?":["Was ist OpenQareer?"],\
"Это можно посмотреть без аккаунта.":["Das können Sie ohne Konto ansehen."],\
"ATS — система, через которую компании принимают отклики. Она разбирает резюме на поля и ищет ключевые слова из вакансии. Простая вёрстка в одну колонку и слова из требований — главное.":["Ein ATS ist das System, über das Unternehmen Bewerbungen annehmen. Es zerlegt den Lebenslauf in Felder und sucht nach Schlüsselwörtern aus der Stellenanzeige. Am wichtigsten sind ein schlichtes einspaltiges Layout und die Begriffe aus den Anforderungen."],\
"Free — бесплатно, без срока и без карты. Платные тарифы — от {price} в месяц.":["Free ist kostenlos, zeitlich unbegrenzt und ohne Karte. Kostenpflichtige Tarife ab ",["price"]," im Monat."],\
"Free остаётся с вами навсегда, карта не нужна. В нём оценка профиля, должности, на которые вы проходите, подбор вакансий по одной роли с процентом совпадения и 2 отклика в месяц с резюме и письмом под вакансию.":["Free bleibt Ihnen dauerhaft, ohne Karte. Enthalten sind eine Profilbewertung, die Rollen, die Ihre Erfahrung trägt, Stellenvorschläge für eine Rolle mit Match-Wert und 2 Bewerbungen im Monat mit angepasstem Lebenslauf und Anschreiben."],\
"site.faq.topic.apply":["Bewerbung"],\
"В кабинете, в разделе «Согласия и данные»: там можно скачать свои данные файлом и удалить аккаунт.":["In Ihrem Bereich unter „Einwilligungen und Daten“: Dort laden Sie Ihre Daten als Datei herunter und löschen Ihr Konto."],\
"В какую страну переехать работать?":["In welches Land zum Arbeiten ziehen?"],\
"В России в 2026 году НДФЛ прогрессивный: 13 % с дохода до 2,4 млн ₽ за год, 15 % — с части от 2,4 до 5 млн ₽ и выше по шкале. Точнее — в калькуляторе.":["In Russland ist die Einkommensteuer 2026 progressiv: 13 % auf Einkommen bis 2,4 Mio. ₽ im Jahr, 15 % auf den Teil von 2,4 bis 5 Mio. ₽ und darüber nach Staffel. Genaueres im Rechner."],\
"В России его часто ждут, в США и Великобритании фото лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["In Russland wird es oft erwartet, in den USA und Großbritannien lässt man das Foto besser weg. Wenn Sie eines beifügen, dann ein neutrales, geschäftliches, keine zugeschnittenen Urlaubsbilder."],\
"В тот же день — короткое письмо с благодарностью и одной мыслью из разговора. Запишите, какие вопросы застали врасплох: они повторятся.":["Noch am selben Tag: eine kurze Nachricht mit Dank und einem Gedanken aus dem Gespräch. Notieren Sie, welche Fragen Sie überrascht haben: Sie kommen wieder."],\
"Вакансии по профессиям":["Stellen nach Berufen"],\
"Вилки по профессиям":["Gehaltsspannen nach Berufen"],\
"Возьмите образец как порядок блоков, а не как готовый текст: должность, результаты с цифрами, опыт, навыки. Свои факты поставьте на место примеров, иначе резюме ничем не отличается от сотни таких же.":["Nutzen Sie das Muster als Reihenfolge der Abschnitte, nicht als fertigen Text: Position, Ergebnisse mit Zahlen, Erfahrung, Kenntnisse. Setzen Sie Ihre eigenen Fakten an die Stelle der Beispiele, sonst unterscheidet sich Ihr Lebenslauf nicht von hundert anderen."],\
"Вопросы по профессиям":["Fragen nach Berufen"],\
"Вопросы с разбором ответов":["Fragen mit Antwortanalyse"],\
"Выпишите не должности, а задачи и результаты за последние 3–5 лет. Те же задачи на рынке называются по-разному: руководитель отдела продаж, head of sales, коммерческий директор. Ищите вакансии по задачам, а не только по старому названию.":["Notieren Sie nicht Positionen, sondern Aufgaben und Ergebnisse der letzten 3–5 Jahre. Dieselben Aufgaben heißen am Markt unterschiedlich: Vertriebsleiter, Head of Sales, kaufmännischer Direktor. Suchen Sie Stellen nach Aufgaben, nicht nur nach dem alten Titel."],\
"Где искать вакансии?":["Wo finde ich Stellen?"],\
"Где искать работу, кроме hh.ru?":["Wo außer Jobportalen kann ich Arbeit suchen?"],\
"Где найти стажировку?":["Wo finde ich ein Praktikum?"],\
"Да, и это ожидаемо. Опирайтесь на рынок и на второй оффер, если он есть. Обсуждать можно не только деньги: премию, дату выхода, удалённые дни.":["Ja, und das wird erwartet. Stützen Sie sich auf den Markt und auf ein zweites Angebot, falls Sie eines haben. Verhandeln lässt sich nicht nur über Geld: Bonus, Startdatum, Remote-Tage."],\
"Да, напишите на support@openqareer.com. Если отмените платный тариф, профиль и история останутся на Free.":["Ja, schreiben Sie an support@openqareer.com. Wenn Sie einen kostenpflichtigen Tarif kündigen, bleiben Profil und Verlauf in Free erhalten."],\
"Да: частичная занятость, проектная работа и стажировки на 20 часов в неделю. Выбирайте работу, которая потом попадёт в резюме.":["Ja: Teilzeit, Projektarbeit und Praktika mit 20 Stunden pro Woche. Wählen Sie Arbeit, die später in Ihren Lebenslauf passt."],\
"Должность, которую ищете, 3–5 главных результатов с цифрами, опыт в обратном порядке и навыки словами из вакансий. Одна-две страницы, контакты и — если это принято в вашей стране — нейтральное фото.":["Die gesuchte Position, 3–5 wichtigste Ergebnisse mit Zahlen, Erfahrung in umgekehrter Reihenfolge und Kenntnisse in den Worten der Stellenanzeigen. Ein bis zwei Seiten, Kontaktdaten und, falls in Ihrem Land üblich, ein neutrales Foto."],\
"Если его просят — обязательно. Если нет — короткое письмо всё равно выделяет отклик среди сотен пустых.":["Wird eines verlangt: unbedingt. Wenn nicht, hebt ein kurzes Anschreiben Ihre Bewerbung trotzdem aus Hunderten leeren heraus."],\
"Зависит от рынка и уровня. Ориентир — не число откликов, а доля ответов: если отвечают реже чем на один из десяти, меняйте резюме или выбор вакансий, а не количество.":["Das hängt von Markt und Niveau ab. Maßstab ist nicht die Zahl der Bewerbungen, sondern die Antwortquote: Antwortet weniger als eine von zehn Firmen, ändern Sie den Lebenslauf oder die Stellenauswahl, nicht die Menge."],\
"Зависит от страны: где-то фото ждут, а в США и Великобритании его лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["Das hängt vom Land ab: Mancherorts wird ein Foto erwartet, in den USA und Großbritannien lässt man es besser weg. Wenn Sie eines beifügen, dann ein neutrales, geschäftliches, keine zugeschnittenen Urlaubsbilder."],\
"Загрузите резюме или расскажите о себе: покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Выбирать можно из них, а не из всего рынка.":["Laden Sie Ihren Lebenslauf hoch oder erzählen Sie von sich: Wir zeigen, für welche Positionen Sie schon jetzt infrage kommen, was für benachbarte fehlt und was man dort verdient. Wählen können Sie aus diesen, nicht aus dem ganzen Markt."],\
"Изучите вакансию и компанию, подготовьте 5–6 историй из опыта по схеме «ситуация — задача — действие — результат» и вопросы к работодателю.":["Informieren Sie sich über Stelle und Unternehmen, bereiten Sie 5–6 Beispiele aus Ihrer Erfahrung nach dem Schema „Situation – Aufgabe – Handlung – Ergebnis“ und Fragen an den Arbeitgeber vor."],\
"Ищите вакансии с релокацией и спонсорством визы, переводите резюме под формат страны и откликайтесь на английском. Шансы выше в профессиях, где не хватает людей.":["Suchen Sie Stellen mit Relocation und Visa-Sponsoring, passen Sie den Lebenslauf an das Format des Landes an und bewerben Sie sich auf Englisch. Die Chancen sind höher in Berufen mit Fachkräftemangel."],\
"Как выбрать из двух офферов?":["Wie wähle ich zwischen zwei Angeboten?"],\
"Как выгрузить или удалить данные?":["Wie exportiere oder lösche ich meine Daten?"],\
"Как найти работу без опыта?":["Wie finde ich Arbeit ohne Berufserfahrung?"],\
"Как найти работу?":["Wie finde ich Arbeit?"],\
"Как найти удалённую работу?":["Wie finde ich einen Remote-Job?"],\
"Как написать резюме без опыта?":["Wie schreibe ich einen Lebenslauf ohne Berufserfahrung?"],\
"Как написать сопроводительное письмо по образцу?":["Wie schreibe ich ein Anschreiben nach Muster?"],\
"Как отвечать про слабые стороны?":["Wie antworte ich auf die Frage nach Schwächen?"],\
"Как откликнуться на вакансию?":["Wie bewerbe ich mich auf eine Stelle?"],\
"Как отменить подписку?":["Wie kündige ich das Abo?"],\
"Как оформить резюме по образцу?":["Wie gestalte ich einen Lebenslauf nach Muster?"],\
"Как подготовиться к первому собеседованию?":["Wie bereite ich mich auf mein erstes Vorstellungsgespräch vor?"],\
"Как понять, на какой уровень должности я претендую?":["Woher weiß ich, für welches Positionsniveau ich infrage komme?"],\
"Как попросить повышение зарплаты?":["Wie bitte ich um eine Gehaltserhöhung?"],\
"Как посчитать зарплату на руки?":["Wie berechne ich mein Nettogehalt?"],\
"Как пройти собеседование?":["Wie bestehe ich ein Vorstellungsgespräch?"],\
"Как сменить профессию?":["Wie wechsle ich den Beruf?"],\
"Как составить резюме?":["Wie erstelle ich einen Lebenslauf?"],\
"Как установить приложение на Mac?":["Wie installiere ich die App auf dem Mac?"],\
"Какой длины должно быть резюме?":["Wie lang sollte ein Lebenslauf sein?"],\
"Какую зарплату просить без опыта?":["Welches Gehalt ohne Berufserfahrung verlangen?"],\
"Какую зарплату просить?":["Welches Gehalt verlangen?"],\
"Какую работу выбрать, если не знаю, кем работать?":["Welchen Job wählen, wenn ich nicht weiß, als was ich arbeiten will?"],\
"Калькулятор на руки":["Netto-Rechner"],\
"Кем можно работать без профильного образования?":["Als was kann man ohne Fachausbildung arbeiten?"],\
"Кем работать":["Als was arbeiten"],\
"Кем я могу работать с моим опытом?":["Welche Jobs passen zu meiner Erfahrung?"],\
"Когда написать рекрутеру повторно?":["Wann sollte ich beim Recruiter nachhaken?"],\
"Кто отправляет отклики?":["Wer verschickt die Bewerbungen?"],\
"Куда пойти работать, если надоела текущая работа?":["Wohin, wenn ich meinen jetzigen Job satt habe?"],\
"Минута-полторы: кто вы сейчас, 2–3 результата, которые важны для этой вакансии, и почему вы здесь. Биографию с детского сада не нужно.":["Eine bis anderthalb Minuten: wer Sie heute sind, 2–3 Ergebnisse, die für diese Stelle wichtig sind, und warum Sie hier sind. Keine Biografie ab dem Kindergarten."],\
"Можно ли вернуть деньги?":["Kann ich mein Geld zurückbekommen?"],\
"Можно ли одно резюме на все вакансии?":["Reicht ein Lebenslauf für alle Stellen?"],\
"Можно ли работать во время учёбы?":["Kann man während des Studiums arbeiten?"],\
"Можно ли работать удалённо из другой страны?":["Kann man aus einem anderen Land remote arbeiten?"],\
"Можно ли торговаться по офферу?":["Kann man über ein Angebot verhandeln?"],\
"Можно, но отвечать будут реже. Под каждую вакансию стоит поднять наверх те результаты, которые закрывают её требования.":["Ja, aber die Antworten werden seltener. Stellen Sie für jede Stelle die Ergebnisse nach oben, die ihre Anforderungen erfüllen."],\
"На LinkedIn, сайтах компаний и в Telegram-каналах. OpenQareer собирает вакансии с сайтов компаний, hh.ru, LinkedIn и Telegram-каналов и показывает их одним списком без дублей.":["Auf LinkedIn, Unternehmenswebsites und in Telegram-Kanälen. OpenQareer sammelt Stellen von Unternehmenswebsites, LinkedIn und Telegram-Kanälen und zeigt sie in einer Liste ohne Dubletten."],\
"На LinkedIn, сайтах компаний и досках вакансий. OpenQareer собирает вакансии с досок компаний, открытых лент и LinkedIn и показывает их одним списком без дублей.":["Auf LinkedIn, Unternehmenswebsites und Jobbörsen. OpenQareer sammelt Stellen von Karriereseiten, aus offenen Feeds und von LinkedIn und zeigt sie in einer Liste ohne Dubletten."],\
"На карьерных сайтах крупных компаний — у многих есть набор раз в год, — в вузе и в общих каталогах вакансий с фильтром «без опыта».":["Auf den Karriereseiten großer Unternehmen (viele stellen einmal im Jahr ein), an der Hochschule und in allgemeinen Jobbörsen mit dem Filter „ohne Berufserfahrung“."],\
"Назовите реальную, но не критичную для должности слабость и что вы с ней делаете. «Перфекционизм» вызывает только улыбку.":["Nennen Sie eine echte, für die Position aber unkritische Schwäche und was Sie dagegen tun. „Perfektionismus“ entlockt nur ein Lächeln."],\
"Найдите пересечение старых навыков с новой профессией, закройте недостающее коротким курсом или проектом и ищите позиции, где нужны обе части опыта. Например, бухгалтер уходит в финансовую аналитику, а не в дизайн.":["Finden Sie die Schnittmenge Ihrer bisherigen Fähigkeiten mit dem neuen Beruf, schließen Sie die Lücke mit einem kurzen Kurs oder Projekt und suchen Sie Stellen, die beide Erfahrungen brauchen. Ein Buchhalter wechselt zum Beispiel ins Financial Controlling, nicht ins Design."],\
"Налоги и взносы зависят от страны и вашего статуса. Возьмите ставки из официальных источников своей страны и считайте сумму за год, а не только за месяц.":["Steuern und Abgaben hängen vom Land und Ihrem Status ab. Nehmen Sie die Sätze aus offiziellen Quellen Ihres Landes und rechnen Sie aufs Jahr, nicht nur auf den Monat."],\
"Начните с резюме под должность, на которую вы проходите, и список вакансий с процентом совпадения. Откликайтесь на свежие вакансии с письмом под каждую, а по ответам и собеседованиям проверяйте, что менять: резюме, выбор вакансий или подготовку.":["Beginnen Sie mit einem Lebenslauf für eine Position, für die Sie infrage kommen, und einer Stellenliste mit Match-Werten. Bewerben Sie sich auf neue Stellen mit je eigenem Anschreiben und prüfen Sie anhand von Antworten und Gesprächen, was zu ändern ist: Lebenslauf, Stellenauswahl oder Vorbereitung."],\
"Начните со смежных должностей, где ваш опыт уже засчитывается: так переход не стоит потери в деньгах. Резкая смена отрасли почти всегда означает шаг вниз по уровню на 1–2 года.":["Beginnen Sie mit verwandten Positionen, in denen Ihre Erfahrung schon zählt: So kostet der Wechsel kein Geld. Ein harter Branchenwechsel bedeutet fast immer, 1–2 Jahre eine Stufe tiefer einzusteigen."],\
"Не выдумает ли ИИ мне опыт?":["Erfindet die KI Erfahrung für mich?"],\
"Не могу найти работу. Что делать?":["Ich finde keine Arbeit. Was tun?"],\
"Не обязанности, а результаты: «сократил закрытие месяца с 10 до 6 дней», а не «вёл учёт». Глагол, что сделали, цифра.":["Nicht Pflichten, sondern Ergebnisse: „Monatsabschluss von 10 auf 6 Tage verkürzt“ statt „Buchführung erledigt“. Verb, was Sie getan haben, Zahl."],\
"Нужно ли сопроводительное письмо?":["Braucht man ein Anschreiben?"],\
"Нужно ли фото в резюме?":["Gehört ein Foto in den Lebenslauf?"],\
"Об OpenQareer":["Über OpenQareer"],\
"Образец даёт форму: обращение, почему эта вакансия, один-два результата под требования, готовность созвониться. Текст пишите под конкретную вакансию, письмо из образца без правок читается как рассылка.":["Ein Muster gibt die Form vor: Anrede, warum diese Stelle, ein bis zwei Ergebnisse passend zu den Anforderungen, Bereitschaft zum Telefonat. Schreiben Sie den Text für die konkrete Stelle, ein unverändertes Muster liest sich wie eine Massenmail."],\
"Одна страница до 5 лет опыта, две — для опытных специалистов и руководителей. Всё, что старше 10–15 лет, можно сократить до строки.":["Eine Seite bis 5 Jahre Erfahrung, zwei für erfahrene Fachkräfte und Führungskräfte. Alles, was älter als 10–15 Jahre ist, lässt sich auf eine Zeile kürzen."],\
"Отключите автопродление в кабинете, в разделе «Подписка и оплата». Тариф работает до конца оплаченного месяца. Без автопродления следующий месяц не спишется.":["Deaktivieren Sie die automatische Verlängerung in Ihrem Bereich unter „Abo und Zahlung“. Der Tarif läuft bis zum Ende des bezahlten Monats. Ohne automatische Verlängerung wird der nächste Monat nicht abgebucht."],\
"Оффер и зарплата":["Angebot und Gehalt"],\
"Первая работа":["Erster Job"],\
"Переезд и удалёнка":["Umzug und Remote-Arbeit"],\
"Письменное предложение о работе: должность, зарплата, премии, дата выхода и условия. Это ещё не трудовой договор — его можно обсуждать до подписания.":["Ein schriftliches Jobangebot: Position, Gehalt, Boni, Startdatum und Bedingungen. Es ist noch kein Arbeitsvertrag: Vor der Unterschrift kann man darüber verhandeln."],\
"Посмотрите вилки для junior в вашем городе и называйте середину. Первая работа — про опыт, а торговаться проще через год.":["Sehen Sie sich die Spannen für Junior-Positionen in Ihrer Stadt an und nennen Sie die Mitte. Beim ersten Job geht es um Erfahrung, und in einem Jahr verhandelt es sich leichter."],\
"Посмотрите вилки по вашей должности и городу и назовите число у верхней границы своего уровня. Называйте одно число, а не диапазон: нижнюю границу диапазона и предложат.":["Sehen Sie sich die Spannen für Ihre Position und Stadt an und nennen Sie eine Zahl am oberen Ende Ihres Niveaus. Nennen Sie eine Zahl, keine Spanne: Sonst bietet man Ihnen die Untergrenze."],\
"Поставьте вперёд учёбу, практику, курсовые и личные проекты, описанные так же, как работа: задача, что сделали, результат.":["Stellen Sie Studium, Praktika, Seminararbeiten und eigene Projekte nach vorn, beschrieben wie Berufserfahrung: Aufgabe, was Sie getan haben, Ergebnis."],\
"Посчитайте воронку: сколько откликов, сколько ответов, сколько собеседований. Мало ответов — проблема в резюме и выборе вакансий, много собеседований без офферов — в подготовке к ним.":["Rechnen Sie Ihren Trichter nach: wie viele Bewerbungen, Antworten, Gespräche. Wenige Antworten deuten auf Lebenslauf und Stellenauswahl, viele Gespräche ohne Angebot auf die Vorbereitung."],\
"Посчитать":["Berechnen"],\
"Почему меня не берут на работу?":["Warum stellt mich niemand ein?"],\
"Почему нет ответа на отклики?":["Warum kommt keine Antwort auf Bewerbungen?"],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога).":["Bei 5.000 € brutto im Monat rund 3.130 € netto (Steuerklasse I, ohne Kinder und Kirchensteuer)."],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога). Посчитайте свою сумму.":["Bei 5.000 € brutto im Monat rund 3.130 € netto (Steuerklasse I, ohne Kinder und Kirchensteuer). Berechnen Sie Ihren Betrag."],\
"Приложение для Mac или Windows, по вашему нажатию. Резюме, письмо и ответы на анкету готовит ИИ из ваших фактов, вы их видите и можете поправить. Все отклики собраны одним списком, их число в месяц зависит от тарифа.":["Mit der App für Mac oder Windows, auf Ihren Klick. Lebenslauf, Anschreiben und Formularantworten erstellt die KI aus Ihren Fakten, Sie sehen und ändern sie. Alle Bewerbungen stehen in einer Liste, ihre Anzahl pro Monat hängt vom Tarif ab."],\
"Принесите результаты за период и рыночную вилку по вашей должности. Лучшее время — после крупного успеха или перед пересмотром бюджета.":["Bringen Sie Ergebnisse des Zeitraums und die marktübliche Spanne für Ihre Position mit. Der beste Zeitpunkt ist nach einem großen Erfolg oder vor der Budgetplanung."],\
"Про опыт и результаты, про конкретные ситуации («расскажите, когда…»), профессиональные вопросы и вопросы о мотивации и деньгах. Набор зависит от профессии.":["Zu Erfahrung und Ergebnissen, zu konkreten Situationen („Erzählen Sie, wie Sie …“), fachliche Fragen und Fragen zu Motivation und Geld. Die Auswahl hängt vom Beruf ab."],\
"Пройти оценку":["Zur Bewertung"],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на hh.ru и LinkedIn настраивается там.":["Ihr Profil in OpenQareer sehen nur Sie. Arbeitgeber erhalten nur Bewerbungen, die Sie selbst gesendet haben. Die Sichtbarkeit Ihres Lebenslaufs auf Jobportalen und LinkedIn stellen Sie dort ein."],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на LinkedIn настраивается там.":["Ihr Profil in OpenQareer sehen nur Sie. Arbeitgeber erhalten nur Bewerbungen, die Sie selbst gesendet haben. Die Sichtbarkeit Ihres Lebenslaufs auf LinkedIn stellen Sie dort ein."],\
"Прочитайте требования, поднимите в резюме подходящие результаты, добавьте короткое письмо и отправьте в первые 1–2 дня после публикации — дальше вакансия тонет в откликах. В OpenQareer резюме и письмо готовит ИИ, а отклик уходит из приложения в одно нажатие.":["Lesen Sie die Anforderungen, stellen Sie passende Ergebnisse im Lebenslauf nach oben, fügen Sie ein kurzes Anschreiben bei und senden Sie in den ersten 1–2 Tagen nach Veröffentlichung, danach geht die Stelle in Bewerbungen unter. In OpenQareer erstellt die KI Lebenslauf und Anschreiben, und die Bewerbung geht mit einem Klick aus der App raus."],\
"Работает отклик в одно нажатие: ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Одно резюме всем подряд мы не рассылаем: без вашего нажатия ничего не уходит.":["Bewerben mit einem Klick funktioniert: Die KI bereitet Lebenslauf, Anschreiben und Formularantworten vor, Sie klicken, und die App für Mac oder Windows sendet die Bewerbung. Wir verschicken nicht denselben Lebenslauf an alle: Ohne Ihren Klick wird nichts gesendet."],\
"Работают ли автоотклики?":["Funktionieren automatische Bewerbungen?"],\
"Работодатели смотрят на результаты и навыки, а не на диплом: задачи, которые вы уже решали, часто совпадают с требованиями смежных должностей. Начните со списка своих задач и найдите вакансии, где они названы по-другому.":["Arbeitgeber schauen auf Ergebnisse und Fähigkeiten, nicht auf den Abschluss: Aufgaben, die Sie schon gelöst haben, decken sich oft mit den Anforderungen verwandter Positionen. Beginnen Sie mit einer Liste Ihrer Aufgaben und finden Sie Stellen, in denen sie anders heißen."],\
"Разрешение на работу в ЕС для специалистов с дипломом и оффером от порога зарплаты. В Германии в {year} году общий порог — {general} в год, для дефицитных профессий — {reduced}.":["Eine Arbeitserlaubnis der EU für Fachkräfte mit Hochschulabschluss und einem Angebot ab einer Gehaltsschwelle. In Deutschland liegt die allgemeine Schwelle ",["year"]," bei ",["general"]," im Jahr, für Engpassberufe bei ",["reduced"],"."],\
"Расскажите о проектах так же, как опытные рассказывают о работе: задача, что сделали, результат. Подготовьте вопросы о том, чему вы научитесь.":["Erzählen Sie von Projekten so, wie Erfahrene von der Arbeit erzählen: Aufgabe, was Sie getan haben, Ergebnis. Bereiten Sie Fragen dazu vor, was Sie lernen werden."],\
"Резюме и письма собираются только из фактов вашего профиля, и вы правите текст до отправки.":["Lebensläufe und Anschreiben entstehen nur aus den Fakten Ihres Profils, und Sie bearbeiten den Text vor dem Versand."],\
"Рекрутер тратит на резюме секунды. Если в первом экране нет слов из вакансии и цифр — ответа не будет. Ещё одна причина — вакансия уже закрыта, но висит.":["Recruiter verwenden für einen Lebenslauf nur Sekunden. Fehlen im ersten Bildschirm Begriffe aus der Stellenanzeige und Zahlen, kommt keine Antwort. Ein weiterer Grund: Die Stelle ist schon besetzt, steht aber noch online."],\
"Скачайте файл для Mac, откройте его и перетащите OpenQareer в «Программы». Если macOS остановит первый запуск, откройте «Системные настройки» → «Конфиденциальность и безопасность» и нажмите «Всё равно открыть».":["Laden Sie die Mac-Datei herunter, öffnen Sie sie und ziehen Sie OpenQareer in den Ordner „Programme“. Wenn macOS den ersten Start blockiert, öffnen Sie „Systemeinstellungen“ → „Datenschutz & Sicherheit“ und klicken Sie auf „Dennoch öffnen“."],\
"Сколько остаётся на руки в Германии?":["Wie viel bleibt in Deutschland netto?"],\
"Сколько откликов нужно, чтобы найти работу?":["Wie viele Bewerbungen braucht man bis zum Job?"],\
"Сколько стоит?":["Was kostet es?"],\
"Соберите опыт из учёбы, практики, проектов и подработок, ищите стажировки и позиции уровня junior и откликайтесь первыми на свежие вакансии: на них меньше конкуренция.":["Sammeln Sie Erfahrung aus Studium, Praktika, Projekten und Nebenjobs, suchen Sie Praktika und Junior-Positionen und bewerben Sie sich als Erste auf neue Stellen: Dort ist die Konkurrenz kleiner."],\
"Собеседование":["Vorstellungsgespräch"],\
"Собрать по шаблону":["Mit Vorlage erstellen"],\
"Собрать резюме онлайн":["Lebenslauf online erstellen"],\
"Сравните полную сумму за год на руки, а не оклад: премии, бонусы, ДМС, дорога. Потом — что эта работа даст через два года.":["Vergleichen Sie die gesamte Nettosumme im Jahr, nicht das Grundgehalt: Boni, Prämien, Zusatzkrankenversicherung, Arbeitsweg. Dann: was diese Stelle in zwei Jahren bringt."],\
"Сравните свои результаты с требованиями вакансий разных уровней. Если закрываете 70–80 % требований — это ваш уровень; если 100 % — вы, скорее всего, ищете ниже своего.":["Vergleichen Sie Ihre Ergebnisse mit den Anforderungen von Stellen verschiedener Niveaus. Erfüllen Sie 70–80 %, ist das Ihr Niveau; bei 100 % suchen Sie wahrscheinlich unter Ihrem."],\
"Схема ответа на поведенческие вопросы: ситуация, задача, ваши действия, результат с цифрой. Помогает не уходить в общие слова.":["Ein Antwortschema für verhaltensbezogene Fragen: Situation, Aufgabe, Ihr Handeln, Ergebnis mit Zahl. Es hilft, nicht ins Allgemeine abzuschweifen."],\
"Три-пять предложений: почему именно эта вакансия, один-два результата с цифрами под главные требования и готовность созвониться. Не пересказывайте резюме.":["Drei bis fünf Sätze: warum gerade diese Stelle, ein bis zwei Ergebnisse mit Zahlen zu den wichtigsten Anforderungen und Bereitschaft zum Telefonat. Erzählen Sie nicht den Lebenslauf nach."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Ответьте на 6 вопросов — покажем три подходящих варианта.":["Dorthin, wo es für Ihren Beruf und Ihre Staatsangehörigkeit einen klaren Weg gibt: Angebot eines Unternehmens, Visum zur Jobsuche oder Remote-Arbeit. Beantworten Sie 6 Fragen, und wir zeigen drei passende Optionen."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Сравните требования к визе и порог зарплаты.":["Dorthin, wo es für Ihren Beruf und Ihre Staatsangehörigkeit einen klaren Weg gibt: Angebot eines Unternehmens, Visum zur Jobsuche oder Remote-Arbeit. Vergleichen Sie Visumanforderungen und Gehaltsschwelle."],\
"Удалённые вакансии":["Remote-Stellen"],\
"Узнает ли мой работодатель, что я ищу работу?":["Erfährt mein Arbeitgeber, dass ich Arbeit suche?"],\
"Узнать по своему резюме":["Mit Ihrem Lebenslauf prüfen"],\
"Фильтруйте по удалённому формату и смотрите, из каких стран разрешено работать: многие «удалённые» вакансии на деле только для резидентов одной страны.":["Filtern Sie nach Remote und prüfen Sie, aus welchen Ländern gearbeitet werden darf: Viele „Remote“-Stellen gelten tatsächlich nur für Einwohner eines Landes."],\
"Часть стран выдаёт визы для удалённых работников при подтверждённом доходе. Например, ОАЭ — от 3 500 $ в месяц.":["Manche Länder erteilen Visa für Remote-Arbeitende mit nachgewiesenem Einkommen. Die VAE zum Beispiel ab 3.500 $ im Monat."],\
"Чаще всего причина в одном из трёх мест: резюме не проходит фильтр ATS по ключевым словам, вы откликаетесь на должности не своего уровня или ожидания по зарплате выше вилки. Проверьте их по порядку.":["Meist liegt es an einem von drei Punkten: Der Lebenslauf besteht den ATS-Filter nach Schlüsselwörtern nicht, Sie bewerben sich auf Positionen außerhalb Ihres Niveaus oder Ihre Gehaltsvorstellung liegt über der Spanne. Prüfen Sie sie der Reihe nach."],\
"Через 5–7 рабочих дней после отклика, коротко и по делу. Ещё лучше — найти нанимающего руководителя и написать ему напрямую.":["5–7 Werktage nach der Bewerbung, kurz und sachlich. Noch besser: die einstellende Führungskraft finden und ihr direkt schreiben."],\
"Что делать после собеседования?":["Was tun nach dem Vorstellungsgespräch?"],\
"Что ответить на «расскажите о себе»?":["Was antworte ich auf „Erzählen Sie von sich“?"],\
"Что писать в опыте работы?":["Was schreibt man zur Berufserfahrung?"],\
"Что писать в отклике на вакансию?":["Was schreibt man bei einer Bewerbung?"],\
"Что такое ATS и как пройти её фильтр?":["Was ist ATS und wie besteht man den Filter?"],\
"Что такое Blue Card?":["Was ist eine Blue Card?"],\
"Что такое метод STAR?":["Was ist die STAR-Methode?"],\
"Что такое оффер?":["Was ist ein Jobangebot?"],\
"Что я получу бесплатно?":["Was bekomme ich kostenlos?"],\
"Free бесплатно и без срока, карта не нужна. Платные тарифы от {price} в месяц.":["Free ist kostenlos und ohne Zeitbegrenzung, ohne Karte. Kostenpflichtige Tarife ab ",["price"]," im Monat."],\
"Больше ролей и откликов":["Mehr Rollen und Bewerbungen"],\
"Вакансии из разных источников в одном списке без дублей, у каждой процент совпадения с вашим опытом.":["Stellen aus verschiedenen Quellen in einer Liste ohne Dubletten, jede mit Match-Wert zu Ihrer Erfahrung."],\
"Вопросы к собеседованиям, проверка навыков":["Interviewfragen und Fähigkeitenchecks"],\
"Всё из Free, плюс:":["Alles aus Free, dazu:"],\
"Всё из Pro, плюс:":["Alles aus Pro, dazu:"],\
"Всё из Standard, плюс:":["Alles aus Standard, dazu:"],\
"Выберите вакансии":["Stellen auswählen"],\
"Выбрать {name}":[["name"]," wählen"],\
"Да: удалённые и зарубежные вакансии и оценка путей переезда.":["Ja: Remote-Stellen und Stellen im Ausland sowie eine Einschätzung Ihrer Umzugswege."],\
"Да: удалённые и зарубежные вакансии и расчёт зарплаты на руки в {count} странах.":["Ja: Remote-Stellen und Stellen im Ausland sowie eine Netto-Gehaltsrechnung für ",["count"]," Länder."],\
"Да: удалённые и зарубежные вакансии, расчёт зарплаты на руки в {count} странах и оценка путей переезда.":["Ja: Remote-Stellen und Jobs im Ausland, Netto-Gehaltsrechnung für ",["count"]," Länder und Einschätzung Ihrer Umzugswege."],\
"Да: удалённые и зарубежные вакансии.":["Ja: Remote-Stellen und Stellen im Ausland."],\
"Загрузите резюме или расскажите о себе":["Lebenslauf hochladen oder von sich erzählen"],\
"Загрузите резюме или расскажите о себе. Покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Знать свою профессию заранее не нужно.":["Laden Sie Ihren Lebenslauf hoch oder erzählen Sie von sich. Wir zeigen die Rollen, die Ihre Erfahrung schon trägt, was für verwandte Rollen fehlt und was dort gezahlt wird. Ihren Zielberuf müssen Sie vorher nicht kennen."],\
"ИИ готовит резюме под вакансию, письмо и ответы на анкету. Вы всё видите, нажимаете один раз, и приложение отправляет отклик.":["Die KI erstellt Lebenslauf zur Stelle, Anschreiben und Formularantworten. Sie sehen alles, klicken einmal, und die App sendet die Bewerbung."],\
"ИИ карьерный консультант: 10 диалогов в месяц":["KI-Karrierecoach: 10 Gespräche im Monat"],\
"ИИ карьерный консультант: 3 диалога в месяц":["KI-Karrierecoach: 3 Gespräche im Monat"],\
"ИИ карьерный консультант: 40 диалогов в месяц":["KI-Karrierecoach: 40 Gespräche im Monat"],\
"ИИ карьерный консультант: без ограничений":["KI-Karrierecoach: unbegrenzt"],\
"Как составить резюме и почему отклики остаются без ответа.":["Wie Sie einen Lebenslauf schreiben und warum Bewerbungen unbeantwortet bleiben."],\
"Как составить резюме, если не умею?":["Und wenn ich keinen Lebenslauf schreiben kann?"],\
"Как устроены подбор вакансий, отклики и тарифы.":["Wie Stellensuche, Bewerbungen und Tarife funktionieren."],\
"Какие пути открыты с вашим паспортом и профессией.":["Welche Wege Ihnen mit Ihrem Pass und Beruf offenstehen."],\
"Конструктор резюме, подключение LinkedIn и hh.ru, усиление резюме и проверка на ATS":["Lebenslauf-Editor, LinkedIn verbinden, Lebenslauf stärken und ATS-Prüfung"],\
"конструкторе резюме":["Lebenslauf-Editor"],\
"Можно начать и с нуля в конструкторе резюме.":["Sie können auch im Lebenslauf-Editor bei null anfangen."],\
"навсегда":["dauerhaft"],\
"НДФЛ 2026 и налоги ещё в {count} странах.":["Einkommensteuer 2026 und Steuern in ",["count"]," weiteren Ländern."],\
"Откликнитесь в одно нажатие":["Mit einem Klick bewerben"],\
"оценка путей переезда":["Einschätzung Ihrer Umzugswege"],\
"Оценка соответствия вакансии: по 1 роли":["Match-Wert für Stellen: 1 Rolle"],\
"Оценка соответствия вакансии: по 3 ролям":["Match-Wert für Stellen: 3 Rollen"],\
"Оценка соответствия вакансии: по всем ролям":["Match-Wert für Stellen: alle Rollen"],\
"По городам и профессиям, удалённые тоже.":["Nach Städten und Berufen, auch remote."],\
"По профессиям, с разбором сильного ответа.":["Nach Berufen, mit Analyse einer starken Antwort."],\
"По шагам, с примерами. Скачать в PDF и DOCX.":["Schritt für Schritt, mit Beispielen. Download als PDF und DOCX."],\
"Подготовка к собеседованиям и все роли":["Interviewvorbereitung und alle Rollen"],\
"Подключите LinkedIn или hh.ru, загрузите резюме или просто расскажите о себе. ИИ задаст вопросы о ваших результатах и соберёт резюме сам.":["Verbinden Sie LinkedIn, laden Sie Ihren Lebenslauf hoch oder erzählen Sie einfach von sich. Die KI fragt nach Ihren Ergebnissen und erstellt den Lebenslauf selbst."],\
"Подходит ли, если я хочу переехать или работать удалённо?":["Passt das, wenn ich umziehen oder remote arbeiten möchte?"],\
"Приложение для Mac или Windows, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету из ваших фактов, вы их видите и можете поправить. Без вашего нажатия ничего не уйдёт. Все отклики видны одним списком.":["Mit der App für Mac oder Windows, auf Ihren Klick. Die KI erstellt Lebenslauf, Anschreiben und Formularantworten aus Ihren Fakten, Sie sehen sie und können sie ändern. Ohne Ihren Klick wird nichts gesendet. Alle Bewerbungen stehen in einer Liste."],\
"Пройдите собеседование и обсудите оффер":["Interview führen und Angebot besprechen"],\
"Профиль видите только вы. Работодатели его не видят, отклик получает только компания, куда он отправлен. Резюме и письма собираются из ваших фактов, и вы правите текст до отправки.":["Ihr Profil sehen nur Sie. Arbeitgeber sehen es nicht, eine Bewerbung erhält nur das Unternehmen, an das sie gesendet wird. Lebensläufe und Anschreiben entstehen aus Ihren Fakten, und Sie bearbeiten den Text vor dem Senden."],\
"расчёт зарплаты на руки":["Netto-Gehaltsrechnung"],\
"Резюме и письма для откликов в одно нажатие: без лимита":["Lebensläufe und Anschreiben für Ein-Klick-Bewerbungen: unbegrenzt"],\
"Резюме, письма и тренировки без лимита":["Lebenslauf, Anschreiben und Training unbegrenzt"],\
"Рекомендации по должностям и зарплатам":["Empfehlungen zu Rollen und Gehältern"],\
"Сколько останется на руки":["Was netto übrig bleibt"],\
"Сколько просить на вашей должности и в вашем городе.":["Was Sie in Ihrer Rolle und Stadt verlangen können."],\
"Собрать резюме":["Lebenslauf erstellen"],\
"Сопроводительное письмо и резюме под вакансию: 150 в месяц":["Angepasster Lebenslauf und Anschreiben: 150 im Monat"],\
"Сопроводительное письмо и резюме под вакансию: 2 в месяц":["Angepasster Lebenslauf und Anschreiben: 2 im Monat"],\
"Сопроводительное письмо и резюме под вакансию: 30 в месяц":["Angepasster Lebenslauf und Anschreiben: 30 im Monat"],\
"Статьи о поиске работы":["Artikel zur Jobsuche"],\
"Тренировки собеседований, разбор прохождения интервью и подготовка к разговору о деньгах: какую сумму назвать и как её обосновать.":["Interviewtraining, Nachbesprechung von Interviews und Vorbereitung auf das Gehaltsgespräch: welche Summe Sie nennen und wie Sie sie begründen."],\
"Тренировки собеседований: 15 в месяц":["Interviewtraining: 15 im Monat"],\
"Тренировки собеседований: 3 в месяц":["Interviewtraining: 3 im Monat"],\
"Тренировки собеседований: без лимита":["Interviewtraining: unbegrenzt"],\
"Узнайте, кем вам работать":["Finden Sie passende Rollen"],\
"Узнайте, кем и где вам работать":["Finden Sie heraus, welche Rolle und welcher Ort passen"],\
"Хочу в компанию и адаптация на новом месте":["Wunschfirmen und Start im neuen Job"],\
"Что входит в бесплатный и платные тарифы.":["Was Free und die kostenpflichtigen Tarife enthalten."],\
"Что с моим резюме и данными?":["Was passiert mit Lebenslauf und Daten?"],\
"relocation.lead.abroad":["Arbeiten im Ausland – passend zu Ihrem Profil."],\
"Вакансии с релокацией в открытом каталоге":["Stellen mit Relocation im offenen Katalog"],\
"Все вопросы о переезде":["Alle Fragen zum Umzug"],\
"Зарплаты в Германии на руки":["Nettogehälter in Deutschland"],\
"Калькулятор зарплаты на руки по странам":["Brutto-Netto-Rechner nach Ländern"],\
"Работа за границей для россиян и не только.":["Arbeiten im Ausland – für Ihre Staatsangehörigkeit und mehr."],\
"Резюме для работодателя за рубежом":["Lebenslauf für Arbeitgeber im Ausland"],\
"Тарифы и что в них входит":["Tarife und Leistungen"],\
"{blueCard} в год до налогов по общему правилу и {reduced} для IT-специалистов без диплома и отдельных категорий, которые называют правила.":[["blueCard"]," brutto pro Jahr nach der allgemeinen Regel und ",["reduced"]," für IT-Spezialisten ohne Hochschulabschluss sowie für bestimmte Gruppen, die die Vorschriften nennen."],\
"Blue Card в Германии в {blueCardYear} году — от {blueCard} в год до налогов ({reduced} для IT-специалистов без диплома и отдельных категорий); Chancenkarte по правилам {fundsYear} года — от {funds} в месяц на счёте; удалёнка из ОАЭ — от {remote} дохода в месяц. Пороги из официальных правил, проверены {date}.":["Blaue Karte EU in Deutschland ",["blueCardYear"],": ab ",["blueCard"]," brutto pro Jahr (",["reduced"]," für IT-Spezialisten ohne Hochschulabschluss und bestimmte Gruppen); Chancenkarte nach den Regeln von ",["fundsYear"],": ab ",["funds"]," pro Monat auf dem Konto; Remote-Arbeit aus den VAE ab ",["remote"]," Einkommen pro Monat. Schwellenwerte aus den offiziellen Regeln, geprüft am ",["date"],"."],\
"Виза для поиска работы":["Visum zur Arbeitssuche"],\
"Внутри ЕС разрешение на работу не нужно; Skilled Worker в Великобритании — от {skilled} в год до налогов; удалёнка из ОАЭ — от {remote} дохода в месяц. Официальные правила (europa.eu, gov.uk, u.ae), проверены {date}.":["Innerhalb der EU ist keine Arbeitserlaubnis nötig; Skilled Worker in Großbritannien ab ",["skilled"]," brutto im Jahr; Remote-Arbeit aus den VAE ab ",["remote"]," Monatseinkommen. Offizielle Regeln (europa.eu, gov.uk, u.ae), geprüft am ",["date"],"."],\
"Выберите путь переезда под ваш профиль. Внутри ЕС разрешение на работу не нужно, за пределами это оффер компании с разрешением или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Wählen Sie den Weg, der zu Ihrem Profil passt. Innerhalb der EU ist keine Arbeitserlaubnis nötig; außerhalb gibt es das Jobangebot mit Erlaubnis oder Remote-Arbeit aus einem anderen Land. Die Einschätzung zeigt, welche Wege Ihnen offenstehen."],\
"Выберите путь переезда под ваш профиль. Это оффер компании с разрешением на работу, виза для поиска работы или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Wählen Sie den Weg, der zu Ihrem Profil passt: ein Jobangebot mit Arbeitserlaubnis, ein Visum zur Arbeitssuche oder Remote-Arbeit aus einem anderen Land. Die Einschätzung zeigt, welche Wege Ihnen offenstehen."],\
"Да. Внутри ЕС можно приехать и искать работу на месте, а за пределами есть удалённая работа по визе цифрового кочевника.":["Ja. Innerhalb der EU können Sie zuerst hinziehen und vor Ort suchen, außerhalb gibt es Remote-Arbeit mit einem Visum für digitale Nomaden."],\
"Да. Есть визы для поиска работы, например Chancenkarte в Германии, и удалённая работа за границей по визе цифрового кочевника.":["Ja. Es gibt Visa zur Arbeitssuche, etwa die Chancenkarte in Deutschland, und Remote-Arbeit im Ausland mit einem Visum für digitale Nomaden."],\
"Какая зарплата нужна для Blue Card в Германии?":["Welches Gehalt braucht man für die Blaue Karte EU in Deutschland?"],\
"Можно ли переехать без оффера?":["Ist ein Umzug ohne Jobangebot möglich?"],\
"Например, с {gross} до налогов в Германии остаётся {net} на руки в месяц (ставки 2026 года). Чтобы получать {target} на руки, нужно около {needed} до налогов.":["Beispiel: Von ",["gross"]," brutto bleiben in Deutschland ",["net"]," netto pro Monat (Sätze 2026). Für ",["target"]," netto braucht man etwa ",["needed"]," brutto."],\
"Нет. Гражданин ЕС может искать работу и работать в любой стране союза без визы и разрешения на работу. Источник: europa.eu, проверено {date}.":["Nein. EU-Bürger können in jedem EU-Land ohne Visum und Arbeitserlaubnis Arbeit suchen und arbeiten. Quelle: europa.eu, geprüft am ",["date"],"."],\
"Нужна ли виза для работы в другой стране ЕС?":["Brauche ich ein Visum, um in einem anderen EU-Land zu arbeiten?"],\
"Откуда пороги зарплаты?":["Woher stammen die Gehaltsschwellen?"],\
"Оффер в стране вне ЕС":["Jobangebot außerhalb der EU"],\
"Переезд внутри ЕС":["Umzug innerhalb der EU"],\
"Приезжаете и ищете на месте. Например, Chancenkarte в Германии по правилам {year} года — от {amount} в месяц на счёте.":["Sie reisen ein und suchen vor Ort. Beispiel: Chancenkarte in Deutschland nach den Regeln von ",["year"]," – ab ",["amount"]," pro Monat auf dem Konto."],\
"Работаете на прежнего работодателя. Например, ОАЭ — от {amount} дохода в месяц.":["Sie arbeiten weiter für Ihren bisherigen Arbeitgeber. Beispiel: VAE – ab ",["amount"]," Einkommen pro Monat."],\
"Работодатель оформляет разрешение. Например, Blue Card в Германии — от {amount} в год.":["Der Arbeitgeber holt die Erlaubnis ein. Beispiel: Blaue Karte EU in Deutschland – ab ",["amount"]," pro Jahr."],\
"Работодатель оформляет разрешение. Например, Skilled Worker в Великобритании — от {amount} в год.":["Der Arbeitgeber beantragt die Erlaubnis. Zum Beispiel Skilled Worker in Großbritannien — ab ",["amount"]," im Jahr."],\
"Разрешение не нужно: гражданин ЕС ищет работу и работает в любой стране союза.":["Keine Erlaubnis nötig: EU-Bürger suchen und arbeiten in jedem EU-Land."],\
"С официальных сайтов стран: gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["Von offiziellen Länderseiten: gov.uk, u.ae und anderen. Unter jeder Karte stehen der Link und das Prüfdatum."],\
"С официальных сайтов стран: make-it-in-germany.com, gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["Von offiziellen Länderseiten: make-it-in-germany.com, gov.uk, u.ae und weiteren. Unter jeder Karte stehen Link und Prüfdatum."],\
"Сколько я буду получать на руки?":["Wie viel bleibt mir netto?"],\
"Удалёнка из другой страны":["Remote aus dem Ausland"],\
"{label}, пункт {number}":[["label"],", Punkt ",["number"]],\
"Удалить пункт {number}":["Punkt ",["number"]," löschen"],\
"3–5 пунктов: глагол, что сделали, цифра.":["3–5 Punkte: Verb, was Sie getan haben, Zahl."],\
"Главные результаты":["Wichtigste Erfolge"],\
"Год окончания":["Abschlussjahr"],\
"Добавить пункт":["Punkt hinzufügen"],\
"Добавить результат":["Erfolg hinzufügen"],\
"Добавить учёбу":["Ausbildung hinzufügen"],\
"Имя и фамилия":["Vor- und Nachname"],\
"Место работы {number}":["Station ",["number"]],\
"Навыки через запятую":["Fähigkeiten, durch Kommas getrennt"],\
"Начало, ММ.ГГГГ":["Beginn, MM.JJJJ"],\
"Одна должность, словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["Eine Position, mit den Worten der Anzeigen: „Leiterin Finanzbuchhaltung“, nicht „Spezialistin für Finanzen und Rechnungswesen“."],\
"Окончание, ММ.ГГГГ":["Ende, MM.JJJJ"],\
"Опыт в обратном порядке: последнее место — первым. Месяц и год у каждой даты.":["Berufserfahrung in umgekehrter Reihenfolge: die letzte Station zuerst. Monat und Jahr bei jedem Datum."],\
"Работаю сейчас":["Arbeite ich derzeit hier"],\
"Результат цифрой: «Перевела учёт 4 юрлиц на 1С:ERP за 7 месяцев».":["Ein Erfolg mit Zahl: „Buchhaltung von 4 Gesellschaften in 7 Monaten auf SAP S/4HANA umgestellt“."],\
"Словами из вакансии: если в требованиях «1С:ERP», не пишите «программы учёта».":["Mit den Worten der Anzeige: Steht in den Anforderungen „SAP S/4HANA“, schreiben Sie nicht „Buchhaltungssoftware“."],\
"Сократила закрытие месяца с 10 до 6 рабочих дней":["Monatsabschluss von 10 auf 6 Arbeitstage verkürzt"],\
"Степень и специальность":["Abschluss und Fachrichtung"],\
"Учёба {number}":["Ausbildung ",["number"]],\
"PDF и DOCX":["PDF und DOCX"],\
"PDF и DOCX.":["PDF und DOCX."],\
"В кабинете помощник задаст вопросы о ваших результатах, соберёт резюме и покажет вакансии, где оно подходит.":["Im Konto fragt der Assistent nach Ihren Erfolgen, erstellt den Lebenslauf und zeigt passende Stellen."],\
"в порядке":["in Ordnung"],\
"Вакансии, где подойдёт это резюме":["Stellen, zu denen dieser Lebenslauf passt"],\
"Версия под каждую вакансию на Standard и выше":["Eine Version für jede Stelle ab Standard"],\
"Вопросы на собеседовании по вашей профессии":["Interviewfragen für Ihren Beruf"],\
"Вопросы о конструкторе резюме":["Fragen zum Lebenslauf-Editor"],\
"Все вопросы о резюме":["Alle Fragen zum Lebenslauf"],\
"Гайд":["Ratgeber"],\
"Должность, результаты, опыт, образование, навыки — с примерами сильных формулировок.":["Position, Erfolge, Erfahrung, Ausbildung, Kenntnisse – mit Beispielen starker Formulierungen."],\
"Ещё {count, plural, one {# шаг} few {# шага} many {# шагов} other {# шага}}":["Noch ",["count","plural",{"one":["#"," Schritt"],"other":["#"," Schritte"]}]],\
"Загрузить готовое":["Eigenen hochladen"],\
"И сразу список вакансий, на которые с ним можно откликнуться.":["Und gleich die Stellen, auf die Sie sich damit bewerben können."],\
"Как составить резюме на работу":["So schreiben Sie einen Lebenslauf für die Bewerbung"],\
"Компании принимают отклики через ATS: система разбирает резюме и ищет слова из вакансии. Структуру, даты и формат проверяем сразу, ключевые слова — по вакансии: вставьте ссылку или текст.":["Firmen nehmen Bewerbungen über ATS an: Das System liest den Lebenslauf und sucht Wörter aus der Stellenanzeige. Aufbau, Daten und Format prüfen wir sofort, Schlüsselwörter anhand der Stelle – fügen Sie Link oder Text ein."],\
"Конструктор резюме · 3 шаблона":["Lebenslauf-Editor · 3 Vorlagen"],\
"Конструктор резюме онлайн с образцом и проверкой на ATS":["Lebenslauf-Editor mit Muster und ATS-Prüfung"],\
"нужна вакансия":["Stelle nötig"],\
"Обновите резюме за один сеанс":["Aktualisieren Sie Ihren Lebenslauf in einem Durchgang"],\
"одна колонка":["eine Spalte"],\
"поправить":["korrigieren"],\
"Проверка на ATS сразу.":["ATS-Prüfung sofort."],\
"Проверка резюме на ATS":["ATS-Prüfung des Lebenslaufs"],\
"Проверки, листаются вбок":["Prüfungen, seitlich wischen"],\
"Резюме из всех ваших фактов":["Ein Lebenslauf aus allen Ihren Fakten"],\
"Сильно":["Stark"],\
"Скачать можно после регистрации: резюме сохранится в профиле, и его не придётся заполнять заново.":["Der Download ist nach der Registrierung möglich: Der Lebenslauf wird im Profil gespeichert, Sie müssen ihn nicht neu ausfüllen."],\
"Слабо":["Schwach"],\
"Соберём резюме по вашим фактам":["Wir erstellen einen Lebenslauf aus Ihren Fakten"],\
"Собрать резюме в кабинете":["Lebenslauf im Konto erstellen"],\
"Создать резюме":["Lebenslauf anlegen"],\
"Составьте резюме онлайн по образцу прямо на этой странице. К каждому полю есть подсказка, как записать результат цифрой. Готовое резюме скачайте в PDF или DOCX.":["Erstellen Sie den Lebenslauf online anhand des Musters direkt auf dieser Seite. Zu jedem Feld gibt es einen Hinweis, wie man Erfolge in Zahlen fasst. Fertig herunterladen als PDF oder DOCX."],\
"Структура, даты и формат проверяются по ходу; вставьте ссылку или текст вакансии — проверим и ключевые слова.":["Aufbau, Daten und Format werden laufend geprüft; fügen Sie Link oder Text der Stelle ein, prüfen wir auch Schlüsselwörter."],\
"Читаем файл…":["Datei wird gelesen…"],\
"Что видит система":["Was das System sieht"],\
"Шаг за шагом.":["Schritt für Schritt."],\
"ATS: есть что поправить":["ATS: etwas zu korrigieren"],\
"ATS: структура, даты и формат в порядке":["ATS: Aufbau, Daten und Format sind in Ordnung"],\
"Вакансии, где подойдёт это резюме, — показать процент совпадения →":["Passende Stellen zu diesem Lebenslauf – Übereinstimmung in Prozent ansehen →"],\
"Ключевые слова —":["Schlüsselwörter –"],\
"по ссылке на вакансию":["über den Link zur Stelle"],\
"Резюме под каждую вакансию — в Standard":["Ein Lebenslauf für jede Stelle – im Standard-Tarif"],\
"Скачать PDF":["PDF herunterladen"],\
"Собираем…":["Wird erstellt…"],\
"Шаги резюме":["Schritte des Lebenslaufs"],\
"Имя Фамилия":["Vorname Nachname"],\
"Превью резюме":["Vorschau des Lebenslaufs"],\
"https://hh.ru/vacancy/… или текст вакансии":["https://www.linkedin.com/jobs/view/… oder der Stellentext"],\
"Вакансия из каталога: {title}":["Stelle aus dem Katalog: ",["title"]],\
"Проверить ключевые слова":["Schlüsselwörter prüfen"],\
"Проверка по вакансии":["Prüfung anhand einer Stelle"],\
"Ссылка на вакансию или её текст":["Link oder Text der Stelle"],\
"Ссылки с hh.ru и LinkedIn ищем в каталоге OpenQareer. Если вакансии там нет — вставьте её текст.":["LinkedIn-Links suchen wir im OpenQareer-Katalog. Ist die Stelle nicht dort, fügen Sie den Text ein."],\
"3–5 главных результатов наверху":["3–5 wichtigste Erfolge ganz oben"],\
"Вела бухгалтерский учёт организации":["Führte die Buchhaltung des Unternehmens"],\
"Да: заполните шаги конструктора, у каждого поля есть подсказка и пример сильной формулировки.":["Ja: Füllen Sie die Schritte des Editors aus; jedes Feld hat einen Hinweis und ein Beispiel für eine starke Formulierung."],\
"Да. Составлять резюме, менять шаблон и проверять его на ATS можно без регистрации. Регистрация нужна, чтобы скачать готовое резюме в PDF или DOCX.":["Ja. Lebenslauf schreiben, Vorlage wechseln und auf ATS prüfen geht ohne Registrierung. Die Registrierung ist nötig, um den fertigen Lebenslauf als PDF oder DOCX herunterzuladen."],\
"Для отклика через сайты и ATS — «Строгий» (классический формат Стэнфорда: одна колонка, опыт и образование с датами) или «Современный». «Компактный» — чтобы уместиться на одну страницу.":["Für Bewerbungen über Websites und ATS eignen sich „Klassisch“ (das Stanford-Format: eine Spalte, Erfahrung und Ausbildung mit Daten) oder „Modern“. „Kompakt“ passt auf eine Seite."],\
"Если в требованиях «1С:ERP», не пишите «программы учёта» — система не поймёт, что это одно и то же.":["Steht in den Anforderungen „SAP S/4HANA“, schreiben Sie nicht „Buchhaltungssoftware“ – das System erkennt nicht, dass es dasselbe ist."],\
"Заполните шаги конструктора. Он, шаблоны и проверка на ATS бесплатны. Скачать PDF и DOCX можно после регистрации на бесплатном тарифе.":["Füllen Sie die Schritte aus. Editor, Vorlagen und ATS-Prüfung sind kostenlos. PDF und DOCX gibt es nach der Registrierung im kostenlosen Tarif."],\
"Зачем регистрироваться, чтобы скачать резюме?":["Warum muss ich mich zum Herunterladen registrieren?"],\
"Как выглядит образец резюме на работу?":["Wie sieht ein Muster-Lebenslauf für eine Bewerbung aus?"],\
"Как составить резюме онлайн бесплатно?":["Wie erstellt man kostenlos online einen Lebenslauf?"],\
"Какой шаблон выбрать?":["Welche Vorlage soll ich wählen?"],\
"Конструктор резюме онлайн и образец резюме · OpenQareer":["Lebenslauf online erstellen mit Muster · OpenQareer"],\
"Можно ли начать с нуля, без старого резюме?":["Kann ich ganz neu anfangen, ohne alten Lebenslauf?"],\
"Можно ли составить резюме онлайн без регистрации?":["Kann ich online ohne Registrierung einen Lebenslauf erstellen?"],\
"Навыки словами из вакансии":["Kenntnisse in den Worten der Stellenanzeigen"],\
"Образец открыт на этой странице. Это заполненное резюме главного бухгалтера в строгом шаблоне. Выберите шаблон и замените данные своими.":["Das Muster ist auf dieser Seite geöffnet: der ausgefüllte Lebenslauf einer Leiterin der Finanzbuchhaltung in der klassischen Vorlage. Wählen Sie eine Vorlage und ersetzen Sie die Angaben durch Ihre."],\
"Одна должность в заголовке":["Eine Position in der Überschrift"],\
"Одна колонка, без таблиц и картинок с текстом. PDF для отклика, DOCX — если просят редактируемый файл.":["Eine Spalte, ohne Tabellen und Bilder mit Text. PDF für die Bewerbung, DOCX, wenn eine bearbeitbare Datei verlangt wird."],\
"Опыт в обратном порядке":["Berufserfahrung in umgekehrter Reihenfolge"],\
"Последние 10–15 лет подробно, более раннее — строкой. Месяц и год у каждой даты.":["Die letzten 10–15 Jahre ausführlich, Früheres in einer Zeile. Monat und Jahr bei jedem Datum."],\
"Простой формат и проверка":["Einfaches Format und Prüfung"],\
"Работает ли проверка на ATS без вакансии?":["Funktioniert die ATS-Prüfung ohne Stelle?"],\
"Резюме хранится в вашем профиле: его можно править, собирать версии под вакансии и откликаться, не загружая файл заново.":["Der Lebenslauf bleibt im Profil: Sie können ihn bearbeiten, Versionen für Stellen erstellen und sich bewerben, ohne die Datei erneut hochzuladen."],\
"Рекрутер смотрит первый экран секунды. Глагол, что сделали, цифра.":["Recruiter sehen die erste Seite nur Sekunden an. Verb, was Sie getan haben, Zahl."],\
"Система разбирает резюме на поля — должность, опыт, даты, навыки — и ищет слова из вакансии. Таблицы, колонки и текст на картинках она часто не читает.":["Das System zerlegt den Lebenslauf in Felder – Position, Erfahrung, Daten, Kenntnisse – und sucht Wörter aus der Stellenanzeige. Tabellen, Spalten und Text in Bildern liest es oft nicht."],\
"Составьте резюме онлайн бесплатно по образцу. Три шаблона, подсказки к полям, проверка на ATS. Составлять без регистрации, PDF и DOCX после неё.":["Erstellen Sie kostenlos online einen Lebenslauf nach Muster. Drei Vorlagen, Hinweise zu den Feldern, ATS-Prüfung. Schreiben ohne Registrierung, PDF und DOCX danach."],\
"Та, которую ищете, и словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["Die, die Sie suchen, mit den Worten der Anzeigen: „Leiterin Finanzbuchhaltung“, nicht „Spezialistin für Finanzen und Rechnungswesen“."],\
"Частично: структуру, даты и формат проверяем сразу. Ключевые слова сравниваются с требованиями, поэтому для них нужна вакансия — вставьте ссылку на неё или её текст.":["Teilweise: Aufbau, Daten und Format prüfen wir sofort. Schlüsselwörter werden mit den Anforderungen verglichen, dafür braucht es eine Stelle – fügen Sie Link oder Text ein."],\
"Что видит ATS в моём резюме?":["Was sieht ein ATS in meinem Lebenslauf?"],\
"Резюме пока не сохранилось в профиле. Попробуйте скачать ещё раз.":["Der Lebenslauf ist noch nicht im Profil gespeichert. Laden Sie ihn erneut herunter."],\
"Резюме сохранено в профиле, источник — «конструктор резюме».":["Der Lebenslauf ist im Profil gespeichert, Quelle: Lebenslauf-Editor."],\
"Браузер не дал сохранить резюме перед регистрацией. Разрешите хранение данных сайта.":["Ihr Browser hat den Lebenslauf vor der Registrierung nicht gespeichert. Erlauben Sie die Datenspeicherung für diese Website."],\
"В тексте не нашлось требований. Вставьте текст вакансии целиком, с разделом «Требования».":["Im Text wurden keine Anforderungen gefunden. Fügen Sie die ganze Stellenanzeige samt Abschnitt „Anforderungen“ ein."],\
"Места работы в файле разобрать не получилось, ваши оставили. Пустые поля заполнили из файла.":["Die Stationen aus der Datei ließen sich nicht zuordnen, Ihre sind geblieben. Leere Felder wurden aus der Datei ausgefüllt."],\
"Места работы прочитаны не полностью. Поправьте их на этом шаге, строки из файла на месте.":["Die Stationen wurden nur teilweise erkannt. Korrigieren Sie sie in diesem Schritt, die Zeilen aus der Datei sind erhalten."],\
"Опыт и учёбу в файле не нашли, ваш черновик на месте. Заполните шаги или загрузите другой файл.":["In der Datei haben wir weder Berufserfahrung noch Ausbildung gefunden, Ihr Entwurf bleibt erhalten. Füllen Sie die Schritte aus oder laden Sie eine andere Datei hoch."],\
"По этой ссылке вакансию не открыть. Вставьте текст вакансии.":["Über diesen Link lässt sich die Stelle nicht öffnen. Fügen Sie den Stellentext ein."],\
"Проверка не удалась. Вставьте текст вакансии.":["Die Prüfung ist fehlgeschlagen. Fügen Sie den Stellentext ein."],\
"Резюме прочитано. Проверьте поля: где не хватает месяца и года, проверка на ATS подскажет.":["Lebenslauf gelesen. Prüfen Sie die Felder: Die ATS-Prüfung zeigt, wo Monat und Jahr fehlen."],\
"Файл не прочитался. Загрузите PDF или DOCX либо заполните шаги.":["Die Datei ließ sich nicht lesen. Laden Sie ein PDF oder DOCX hoch oder füllen Sie die Schritte aus."],\
"Этой вакансии нет в нашей базе. Вставьте текст вакансии.":["Diese Stelle ist nicht in unserem Katalog. Fügen Sie den Stellentext ein."],\
"Вакансии от нужной суммы":["Stellen ab diesem Betrag"],\
"Вилки из вакансий по городам, с выборкой и датой.":["Gehaltsspannen aus Stellenanzeigen nach Städten, mit Stichprobe und Datum."],\
"Германия: сколько остаётся на руки":["Deutschland: Was netto bleibt"],\
"Задайте зарплату на руки, и OpenQareer покажет вакансии, где столько платят.":["Geben Sie Ihr Netto an, und OpenQareer zeigt Stellen, die so viel zahlen."],\
"Калькулятор зарплаты на руки и НДФЛ 2026 | OpenQareer":["Brutto-Netto-Rechner 2026 | OpenQareer"],\
"Калькулятор зарплаты на руки после вычета налогов":["Brutto-Netto-Rechner: Gehalt nach Steuern"],\
"Куда переехать работать":["Wohin für die Arbeit umziehen"],\
"Пути переезда, которые открыты вам, с требованиями и зарплатой после налогов.":["Die Umzugswege, die Ihnen offenstehen, mit Anforderungen und Nettogehalt."],\
"Расчёт зарплаты на руки после вычета налогов в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года. Личный бюджет расходов и сравнение двух стран.":["Netto nach Steuern für ",["count","plural",{"one":["#"," Land"],"other":["#"," Länder"]}]," mit den Sätzen 2026. Ausgabenbudget und Vergleich zweier Länder."],\
"Расчёт зарплаты на руки после вычета налогов. НДФЛ 2026 по месяцам и ещё {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}. Личный бюджет расходов и сравнение двух стран.":["Netto nach Steuern. Russische Einkommensteuer 2026 nach Monaten und ",["count","plural",{"one":["#"," weiteres Land"],"other":["#"," weitere Länder"]}],". Ausgabenbudget und Vergleich zweier Länder."],\
"Таблица от 2 000 до 10 000 € в месяц и порог Blue Card.":["Tabelle von 2.000 bis 10.000 € im Monat und Gehaltsschwelle der Blauen Karte."],\
"Что входит бесплатно и что добавляют платные тарифы.":["Was kostenlos ist und was die Tarife zusätzlich bieten."],\
"{net} в месяц на руки, налоги и взносы — {tax}.":[["net"]," netto im Monat; Steuern und Abgaben ",["tax"],"."],\
"Берётся взнос INSS или упрощённый вычет {amount} в месяц — что выгоднее. Иждивенцы и тринадцатая зарплата не учитываются.":["Abgezogen wird der INSS-Beitrag oder der vereinfachte Abzug von ",["amount"]," im Monat, je nachdem, was günstiger ist. Unterhaltsberechtigte und das 13. Gehalt sind nicht berücksichtigt."],\
"Бразилия: сколько остаётся на руки":["Brasilien: Was netto bleibt"],\
"Выберите страну, укажите сумму до налогов или нужную на руки. Калькулятор покажет налоги и взносы по ставкам 2026 года и зарплату на руки в месяц.":["Wählen Sie ein Land und geben Sie das Brutto oder das gewünschte Netto ein. Der Rechner zeigt Steuern und Abgaben mit den Sätzen 2026 und das Netto pro Monat."],\
"Вычет 10 % расходов и décote для одного человека. Семья и другие вычеты не считаются.":["Der 10-%-Abzug für Werbungskosten und die Décote für Alleinstehende. Familie und andere Abzüge werden nicht berücksichtigt."],\
"Государственная часть вместе с условной региональной: у каждого сообщества свои ставки. Применяются к годовому доходу после вычетов.":["Staatlicher Anteil plus ein angenommener regionaler Anteil, da jede autonome Gemeinschaft eigene Sätze hat. Sie gelten für das Jahreseinkommen nach Abzügen."],\
"Для одинокого налогоплательщика, после стандартного вычета. Налог штата не учтён.":["Für Alleinstehende, nach dem Standardabzug. Die Steuer des Bundesstaats ist nicht enthalten."],\
"До {amount} в месяц налог не удерживают: его отменяет скидка по закону 15.270/2025.":["Bis ",["amount"]," im Monat wird keine Steuer einbehalten: Die Ermäßigung nach Gesetz 15.270/2025 hebt sie auf."],\
"Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.":["Außerdem werden Renten-, Kranken-, Arbeitslosen- und Pflegeversicherung abgezogen. Der Rechner nutzt die Sätze 2026 für Steuerklasse I."],\
"Испания: сколько остаётся на руки":["Spanien: Was netto bleibt"],\
"Как рассчитать зарплату на руки после вычета налогов?":["Wie berechnet man das Netto nach Steuern?"],\
"Кроме IRPF из зарплаты удерживают взносы в социальное страхование: 6,5 % при постоянном договоре с суммы до {cap} в месяц, сверх неё — небольшой взнос солидарности.":["Neben der IRPF werden Sozialbeiträge vom Lohn einbehalten: 6,5 % bei unbefristetem Vertrag auf bis zu ",["cap"]," im Monat, darüber ein kleiner Solidaritätsbeitrag."],\
"Кроме IRRF удерживают взнос INSS по ступеням от 7,5 % до 14 %, но не больше чем с {cap} в месяц.":["Neben der IRRF wird der INSS-Beitrag in Stufen von 7,5 % bis 14 % abgezogen, höchstens auf ",["cap"]," im Monat."],\
"Кроме налога из зарплаты удерживают пенсионные взносы, CSG и CRDS — в сумме около пятой части зарплаты.":["Neben der Steuer werden Rentenbeiträge, CSG und CRDS abgezogen, zusammen etwa ein Fünftel des Gehalts."],\
"Кроме федерального налога удерживаются Social Security — 6,2 % с дохода до {cap} в год — и Medicare 1,45 %. Налог штата не учтён.":["Neben der Bundessteuer werden Social Security (6,2 % bis ",["cap"]," im Jahr) und Medicare (1,45 %) einbehalten. Die Steuer des Bundesstaats ist nicht enthalten."],\
"Месячная таблица IRRF. Применяется к зарплате после взноса INSS или упрощённого вычета.":["Die monatliche IRRF-Tabelle. Angewendet auf das Gehalt nach dem INSS-Beitrag oder dem vereinfachten Abzug."],\
"Откуда берутся расходы на жильё и жизнь?":["Woher kommen die Wohn- und Lebenshaltungskosten?"],\
"Почему в Германии на руки меньше, чем «минус налог»?":["Warum bleibt in Deutschland weniger als „Gehalt minus Steuer“?"],\
"Почему на руки меньше, чем «минус налог»?":["Warum bleibt weniger als „Gehalt minus Steuer“?"],\
"Расходы {expenses} в год, личный минимум {minimum} и вычеты для небольших зарплат. Семейные и региональные вычеты не считаются.":["Werbungskosten von ",["expenses"]," im Jahr, der persönliche Grundbetrag von ",["minimum"]," und die Entlastungen für niedrige Gehälter. Familien- und regionale Abzüge werden nicht berücksichtigt."],\
"С {amount} дохода после вычета в год.":["Ab ",["amount"]," Jahreseinkommen nach dem Abzug."],\
"С {amount} налогооблагаемого дохода в год.":["Ab ",["amount"]," zu versteuerndem Einkommen im Jahr."],\
"С {amount} налогооблагаемого дохода в год. Он меньше зарплаты до налогов.":["Ab ",["amount"]," zu versteuerndem Einkommen pro Jahr. Es liegt unter dem Bruttogehalt."],\
"С какой зарплаты начинается налог?":["Ab welchem Gehalt fällt Steuer an?"],\
"С какой суммы ставка 22 %?":["Ab welchem Betrag gilt der Satz von 22 %?"],\
"С какой суммы ставка 30 %?":["Ab welchem Betrag gilt der Satz von 30 %?"],\
"С какой суммы ставка 37 %?":["Ab welchem Betrag gilt der Satz von 37 %?"],\
"С какой суммы ставка 42 %?":["Ab welchem Betrag gilt der Satz von 42 %?"],\
"свыше {amount}":["über ",["amount"]],\
"Сколько будет на руки со {amount}?":["Was bleibt netto von ",["amount"],"?"],\
"Ставка применяется к годовому налогооблагаемому доходу после вычетов, а не к зарплате до налогов.":["Der Satz gilt für das zu versteuernde Jahreseinkommen nach Abzügen, nicht für das Bruttogehalt."],\
"Ставки для доходов 2025 года, по ним платят налог в 2026 году. Применяются после вычета 10 % расходов.":["Sätze für die Einkünfte 2025, versteuert im Jahr 2026. Angewendet nach dem 10-%-Abzug für Werbungskosten."],\
"Ставки налога на доходы в Бразилии 2026":["Einkommensteuersätze in Brasilien 2026"],\
"Ставки налога на доходы в Германии 2026":["Einkommensteuersätze in Deutschland 2026"],\
"Ставки налога на доходы в Испании 2026":["Einkommensteuersätze in Spanien 2026"],\
"Ставки налога на доходы во Франции 2026":["Einkommensteuersätze in Frankreich 2026"],\
"Ставки федерального налога на доходы в США 2026":["Sätze der Bundeseinkommensteuer in den USA 2026"],\
"Суммы аренды, страховки и прочих расходов вы задаёте сами. Расчёт подходит для зарплаты по найму, не для самозанятых.":["Miete, Versicherung und weitere Ausgaben geben Sie selbst ein. Die Berechnung gilt für Angestellte, nicht für Selbstständige."],\
"США: сколько остаётся на руки":["USA: Was netto bleibt"],\
"Только стандартные суммы I налогового класса. Личные вычеты не считаются: с ними на руки может быть больше.":["Nur die Pauschbeträge der Steuerklasse I. Persönliche Abzüge zählen nicht: mit ihnen kann das Netto höher sein."],\
"Только стандартный вычет {amount} для одинокого налогоплательщика. Другие вычеты и налоговые кредиты не считаются.":["Nur der Standardabzug von ",["amount"]," für Alleinstehende. Andere Abzüge und Steuergutschriften werden nicht berücksichtigt."],\
"Учитываются ли вычеты?":["Werden Abzüge berücksichtigt?"],\
"Франция: сколько остаётся на руки":["Frankreich: Was netto bleibt"],\
"Все 12 месяцев":["Alle 12 Monate"],\
"Все суммы":["Alle Beträge"],\
"До налогов в месяц":["Brutto pro Monat"],\
"Доход с начала года":["Einkommen seit Jahresbeginn"],\
"Источник ставок: {source}.":["Quelle der Sätze: ",["source"],"."],\
"На руки в месяц, в среднем":["Netto pro Monat im Durchschnitt"],\
"Налоги и взносы в месяц, в среднем":["Steuern und Abgaben pro Monat, Durchschnitt"],\
"НДФЛ":["Einkommensteuer"],\
"НДФЛ в месяц, в среднем":["Einkommensteuer pro Monat im Durchschnitt"],\
"При зарплате выше 200 000 ₽ в месяц доход за год превышает 2,4 млн ₽, и с превышения берут 15 %. Источник ставок: ФНС России.":["Bei einem Gehalt über 200.000 ₽ im Monat liegt das Jahreseinkommen über 2,4 Mio. ₽; der Teil darüber wird mit 15 % besteuert. Quelle der Sätze: russische Steuerbehörde."],\
"Ставка":["Satz"],\
"ИИ найдёт вакансии под ваш опыт, сделает резюме под вакансию и сопроводительное письмо. Отклик на вакансию уходит в одно нажатие. Начните бесплатно.":["Die KI findet Stellen passend zu Ihrer Erfahrung und erstellt Lebenslauf und Anschreiben zur Stelle. Bewerben mit einem Klick. Kostenlos starten."],\
"Какую работу выбрать и кем работать по резюме":["Welchen Job wählen? Passende Rollen laut Lebenslauf"],\
"1 роль":["1 Rolle"],\
"3 роли":["3 Rollen"],\
"Free навсегда, Standard {standard}, Pro {pro}, Max {max} в месяц. Резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Начните без карты.":["Free dauerhaft kostenlos, Standard ",["standard"],", Pro ",["pro"],", Max ",["max"]," im Monat. Lebenslauf passend zur Stelle, Anschreiben und Bewerben mit einem Klick. Starten Sie ohne Karte."],\
"Standard — когда на отклики нет ответа":["Standard: wenn auf Bewerbungen keine Antwort kommt"],\
"В какой валюте указаны цены?":["In welcher Währung sind die Preise angegeben?"],\
"В одно нажатие. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Если площадка попросит войти или пройти проверку, приложение покажет это, а материалы уже готовы.":["Mit einem Klick. Die KI bereitet Lebenslauf, Anschreiben und Formularantworten vor, Sie klicken, und die App für Mac oder Windows sendet die Bewerbung. Verlangt eine Plattform eine Anmeldung oder Prüfung, zeigt die App das an, und Ihre Unterlagen sind schon fertig."],\
"Вакансия из подборки":["Stelle aus den Treffern"],\
"Ведение аккаунта LinkedIn":["Betreuung des LinkedIn-Kontos"],\
"все роли":["alle Rollen"],\
"Вы видите резюме и письмо, правите, если нужно, и нажимаете. Приложение для Mac или Windows отправляет отклик.":["Sie sehen Lebenslauf und Anschreiben, ändern bei Bedarf etwas und klicken. Die App für Mac oder Windows sendet die Bewerbung."],\
"Вы выбираете вакансию с процентом совпадения и видите, чего не хватает.":["Sie wählen eine Stelle mit Match-Wert und sehen, was fehlt."],\
"Выбрать Max":["Max wählen"],\
"Выбрать Pro":["Pro wählen"],\
"Выбрать Standard":["Standard wählen"],\
"Да, по письму на {email}.":["Ja, per E-Mail an ",["email"],"."],\
"Если выбран русский язык, цены показаны в рублях, на других языках — в долларах США. Точную сумму вы видите до оплаты.":["Ist Russisch gewählt, werden die Preise in Rubel angezeigt, in anderen Sprachen in US-Dollar. Den genauen Betrag sehen Sie vor der Zahlung."],\
"ИИ готовит резюме под вакансию, письмо и ответы на вопросы работодателя из ваших фактов.":["Die KI erstellt aus Ihren Fakten einen Lebenslauf zur Stelle, ein Anschreiben und Antworten auf die Fragen des Arbeitgebers."],\
"ИИ карьерный консультант":["KI-Karrierecoach"],\
"Как оплатить?":["Wie bezahle ich?"],\
"Как уходит отклик?":["Wie wird die Bewerbung gesendet?"],\
"Картой, через СБП, SberPay или T-Pay. Оплата помесячная, договор не нужен.":["Per Karte, SBP, SberPay oder T-Pay. Monatliche Zahlung, kein Vertrag nötig."],\
"Карьерный рост":["Karriereentwicklung"],\
"Конструктор резюме, подключение LinkedIn, усиление резюме и проверка на ATS":["Lebenslauf-Editor, LinkedIn verbinden, Lebenslauf stärken und ATS-Prüfung"],\
"Консультант и LinkedIn":["Coach und LinkedIn"],\
"Одно нажатие":["Ein Klick"],\
"Оптимизация профиля LinkedIn":["Optimierung des LinkedIn-Profils"],\
"Оценка соответствия вакансии":["Match-Bewertung der Stelle"],\
"Оценку профиля и ролей, подбор вакансий по одной роли, консультанта и 2 отклика в месяц с резюме и письмом. Free остаётся без срока.":["Profil- und Rollenbewertung, Stellenauswahl für eine Rolle, Coach und 2 Bewerbungen im Monat mit Lebenslauf und Anschreiben. Free bleibt zeitlich unbegrenzt."],\
"Подключение к LinkedIn":["LinkedIn verbinden"],\
"Подробнее":["Mehr erfahren"],\
"Профиль, роли и история откликов остаются на Free.":["Profil, Rollen und Bewerbungsverlauf bleiben in Free erhalten."],\
"Резюме, письмо и анкета":["Lebenslauf, Anschreiben, Formular"],\
"Роли и вакансии":["Rollen und Stellen"],\
"Сопроводительное письмо и резюме под вакансию":["Anschreiben und Lebenslauf passend zur Stelle"],\
"Тарифы OpenQareer: резюме и отклик на вакансию, от {price}":["Tarife von OpenQareer: Lebenslauf und Bewerbung, ab ",["price"]],\
"Тренировки собеседований":["Interviewtrainings"],\
"Увидеть свой рынок":["Ihren Markt sehen"],\
"Что будет после отмены?":["Was passiert nach der Kündigung?"],\
"Что можно бесплатно?":["Was ist kostenlos möglich?"],\
"Шаг {step}":["Schritt ",["step"]],\
"Не удалось начать проверку.":["Die Prüfung konnte nicht gestartet werden."],\
"Не удалось отозвать. Попробуйте ещё раз.":["Das Widerrufen hat nicht geklappt. Versuchen Sie es erneut."],\
"Не удалось сохранить ответ. Попробуйте ещё раз.":["Ihre Antwort konnte nicht gespeichert werden. Versuchen Sie es erneut."],\
"Исходные данные и риск":["Ausgangsfakten und Risiko"],\
"Критерий":["Kriterium"],\
"Ограничение":["Einschränkung"],\
"Опыт в роли":["Erfahrung in der Rolle"],\
"Ответственность":["Verantwortung"],\
"Порядок действий":["Reihenfolge der Schritte"],\
"Предпочтение":["Präferenz"],\
"Пробел":["Lücke"],\
"Проверка результата":["Prüfung des Ergebnisses"],\
"В подборе доступна одна роль. Больше ролей — на тарифе Standard.":["Ihr Tarif umfasst eine Zielrolle. Standard umfasst mehr."],\
"В подборе доступно до трёх ролей. Все роли — на тарифе Pro.":["Ihr Tarif umfasst bis zu drei Zielrollen. Pro umfasst alle."],\
"Проценты этого периода посчитаны.":["Alle Prozentberechnungen dieses Zeitraums sind aufgebraucht."],\
"Проценты этого периода посчитаны. Обновится {when}.":["Alle Prozentberechnungen dieses Zeitraums sind aufgebraucht. Zurücksetzung ",["when"],"."],\
"Роль подбора можно сменить раз в месяц.":["Die Zielrolle können Sie einmal im Monat ändern."],\
"Роль подбора можно сменить с {when}.":["Die Zielrolle können Sie ab ",["when"]," ändern."],\
"без срока":["unbefristet"],\
"«{company}» ответила на отклик":[["company"]," hat auf Ihre Bewerbung geantwortet"],\
"«{company}» приглашает на интервью":[["company"]," lädt zum Interview ein"],\
"Ваш ход: {title}":["Sie sind dran: ",["title"]],\
"Вопрос от «{company}»":["Eine Frage von ",["company"]],\
"Вопрос по отклику «{role}»":["Eine Frage zur Bewerbung als ",["role"]],\
"Из подборки: {title}":["Aus Ihren Treffern: ",["title"]],\
"Напоминание компании":["Erinnerung an das Unternehmen"],\
"Напомнить {name}":["Bei ",["name"]," nachfassen"],\
"Напомнить {name} про итог интервью":[["name"]," nach dem Ergebnis des Interviews fragen"],\
"Напомнить {name} про ответ":[["name"]," nach einer Antwort fragen"],\
"Напомнить про ответ":["Nachfassen"],\
"Напомнить про ответ по «{role}»":["Nachfassen zu ",["role"]],\
"Новая вакансия: {title}":["Neue Stelle: ",["title"]],\
"Одобрить пост «{title}»":["Beitrag ",["title"]," freigeben"],\
"Одобрить пост {title}":["Beitrag ",["title"]," freigeben"],\
"Ответ на отклик «{role}»":["Antwort auf die Bewerbung als ",["role"]],\
"Отправить отклик в «{company}»":["Bewerbung bei ",["company"]," senden"],\
"Отправить отклик на «{role}»":["Bewerbung auf ",["role"]," senden"],\
"Приглашение на интервью: {role}":["Einladung zum Interview: ",["role"]],\
"Сообщение от «{company}»":["Eine Nachricht von ",["company"]],\
"Сообщение по отклику «{role}»":["Eine Nachricht zur Bewerbung als ",["role"]],\
"{places} и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["places"]," und ",["rest","plural",{"one":["#"," weiteres Land"],"other":["#"," weitere Länder"]}]],\
"{amounts} тыс.":[["amounts"]," Tsd."],\
"Работодатель открыл текст вакансии не всем соискателям — прочитайте его на площадке.":["Der Arbeitgeber hat den Stellentext nicht für alle Bewerber freigegeben. Lesen Sie ihn auf dem Jobportal."],\
"Процента нет: {caption}":["Kein Prozentwert: ",["caption"]],\
"Совпадение {percent} %, по {total} требованиям":[["percent"]," % Übereinstimmung bei ",["total"]," Anforderungen"],\
"Совпадение считается":["Übereinstimmung wird berechnet"],\
"Не удалось определить язык письма. Выберите его вручную.":["Die Sprache des Anschreibens konnte nicht erkannt werden. Wählen Sie sie manuell aus."],\
"Не удалось сохранить снимок письма.":["Die Momentaufnahme des Anschreibens konnte nicht gespeichert werden."],\
"Не удалось загрузить пути.":["Die Wege konnten nicht geladen werden."],\
"Не удалось подготовить письмо.":["Das Anschreiben konnte nicht vorbereitet werden."],\
"DOCX повреждён или не является документом Word.":["Die DOCX-Datei ist beschädigt oder kein Word-Dokument."],\
"В DOCX не найден основной текст документа.":["In der DOCX-Datei wurde kein Haupttext gefunden."],\
"В DOCX не найден читаемый текст.":["In der DOCX-Datei wurde kein lesbarer Text gefunden."],\
"Для этого формата нет текстового извлечения.":["Aus diesem Format lässt sich kein Text auslesen."],\
"PDF больше {limit} МБ. Сохраните более компактную копию.":["Die PDF-Datei ist größer als ",["limit"]," MB. Speichern Sie eine kompaktere Kopie."],\
"В PDF больше 40 страниц. Выберите именно резюме.":["Die PDF-Datei hat mehr als 40 Seiten. Wählen Sie den Lebenslauf selbst."],\
"В PDF слишком мало читаемого текста. Используйте PDF с текстовым слоем или запасной ввод.":["Die PDF-Datei enthält zu wenig lesbaren Text. Verwenden Sie ein PDF mit markierbarem Text oder geben Sie ihn von Hand ein."],\
"Выберите PDF-файл.":["Wählen Sie eine PDF-Datei."],\
"Исходный файл не был принят как полное резюме.":["Die Originaldatei wurde nicht als vollständiger Lebenslauf akzeptiert."],\
"с нераспознанным содержимым":["mit nicht erkanntem Inhalt"],\
"Структуру PDF не удалось надёжно прочитать. Нужен другой файл или ручная проверка.":["Die Struktur dieser PDF-Datei ließ sich nicht zuverlässig lesen. Verwenden Sie eine andere Datei oder prüfen Sie von Hand."],\
"Частичный текст не был принят как полное резюме.":["Der Teiltext wurde nicht als vollständiger Lebenslauf akzeptiert."],\
"Часть PDF читается, но для страниц {pageList} нужен OCR. ":["Ein Teil der PDF-Datei ist lesbar, aber für die Seiten ",["pageList"]," ist OCR nötig. "],\
"Это скан: нужен OCR для страниц {pageList}. ":["Das ist ein Scan: Für die Seiten ",["pageList"]," ist OCR nötig. "],\
"Выберите файл PDF или DOCX.":["Wählen Sie eine PDF- oder DOCX-Datei."],\
"Файл больше 10 МБ. Выберите файл меньшего размера.":["Die Datei ist größer als 10 MB. Wählen Sie eine kleinere Datei."]\
}')as Messages;
