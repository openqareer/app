/*eslint-disable*/import type{Messages}from"@lingui/core";export const messages=JSON.parse('{\
"{time} по Москве":[["time"],", hora de Moscú"],\
"Вход в приложение OpenQareer":["Inicio de sesión en la app de OpenQareer"],\
"Вход и безопасность":["Acceso y seguridad"],\
"Выполнен вход в ваш аккаунт OpenQareer: «{device}», {when}.":["Se ha iniciado sesión en tu cuenta de OpenQareer: «",["device"],"», ",["when"],"."],\
"Если это были не вы, завершите эту сессию в «Вход и безопасность» и смените пароль.":["Si no has sido tú, cierra esta sesión en «Acceso y seguridad» y cambia la contraseña."],\
"Здравствуйте, {name}!":["Hola, ",["name"],":"],\
"Здравствуйте!":["Hola:"],\
"Адрес уже подтверждён. Войдите в кабинет.":["Esta dirección ya está confirmada. Inicia sesión en tu espacio."],\
"Временные и одноразовые почтовые ящики не поддерживаются. Пожалуйста, укажите постоянный рабочий или личный email.":["No se admiten direcciones de correo temporales ni desechables. Usa un correo permanente, laboral o personal."],\
"Для смены email потребуется отдельное подтверждение нового адреса.":["Para cambiar el correo hay que confirmar la nueva dirección."],\
"Код не подходит. Проверьте письмо и попробуйте ещё раз.":["El código no es correcto. Revisa el correo y vuelve a intentarlo."],\
"Лимит отправки кода исчерпан. Попробуйте позже.":["Has alcanzado el límite de solicitudes de código. Inténtalo más tarde."],\
"Не удалось отправить письмо с кодом. Попробуйте ещё раз.":["No se pudo enviar el correo con el código. Inténtalo de nuevo."],\
"Повторно отправить код можно через {seconds} с.":["Puedes volver a pedir el código dentro de ",["seconds"]," s."],\
"Попытки закончились. Отправьте новый код.":["No quedan intentos. Solicita un código nuevo."],\
"Срок действия кода закончился. Отправьте новый код.":["El código ha caducado. Solicita uno nuevo."],\
"У этого адреса почта не принимается. Проверьте домен после @.":["Esta dirección no recibe correo. Revisa la parte después de la @."],\
"Введите email адрес.":["Introduce una dirección de correo."],\
"Некорректный формат email адреса.":["Esta dirección de correo no es válida."],\
"Политика обработки персональных данных":["Política de privacidad"],\
"Ваш код подтверждения: {code}. Он действует 15 минут. Если это были не вы, проигнорируйте письмо.":["Tu código de verificación es ",["code"],". Es válido durante 15 minutos. Si no lo has solicitado, ignora este correo."],\
"Код подтверждения email — OpenQareer":["Tu código de verificación de OpenQareer"],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID на устройстве «{device}».":["Se ha añadido el acceso con Touch ID / Face ID a tu cuenta de OpenQareer en el dispositivo «",["device"],"»."],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID.":["Se ha añadido el acceso con Touch ID / Face ID a tu cuenta de OpenQareer."],\
"Добавлен вход по Touch ID / Face ID — OpenQareer":["Acceso con Touch ID / Face ID añadido en OpenQareer"],\
"Если это были не вы, смените пароль: при сбросе пароля все ключи входа удаляются.":["Si no has sido tú, cambia la contraseña. Al restablecerla se eliminan todas las llaves de acceso."],\
"Если вы не запрашивали сброс, ничего делать не нужно.":["Si no has solicitado el cambio, no tienes que hacer nada."],\
"Задать новый пароль":["Crear una contraseña nueva"],\
"Мы получили запрос на сброс пароля. Ссылка действует один час и сработает только один раз.":["Hemos recibido una solicitud para restablecer tu contraseña. El enlace caduca en una hora y solo funciona una vez."],\
"Сброс пароля":["Restablecer la contraseña"],\
"Сброс пароля — OpenQareer":["Restablece tu contraseña de OpenQareer"],\
"Автопродление можно отключить в OpenQareer в разделе «Подписка и оплата». При отмене доступ останется до конца оплаченного периода.":["Puedes desactivar la renovación automática en OpenQareer, en la sección «Suscripción y pagos». Si cancelas, conservas el acceso hasta el final del periodo pagado."],\
"Здравствуйте.":["Hola:"],\
"Списание за тариф {plan} {chargeAt}":["Cobro del plan ",["plan"],": ",["chargeAt"]],\
"Списание за тариф {plan} запланировано на {chargeAt}. Сумма — {amount}.":["El cobro del plan ",["plan"]," está previsto para el ",["chargeAt"],". Importe: ",["amount"],"."],\
"Автопродление пока недоступно. Оплатите тариф на месяц.":["La renovación automática aún no está disponible. Paga un mes del plan."],\
"Активная подписка не найдена.":["No se encontró ninguna suscripción activa."],\
"Вы уже используете этот тариф или выше.":["Ya tienes este plan o uno superior."],\
"Выберите доступный платный тариф.":["Elige un plan de pago disponible."],\
"Дождитесь подтверждения текущего платежа.":["Espera a que se confirme el pago actual."],\
"Заказ не найден.":["No se encontró el pedido."],\
"История платежей временно недоступна.":["El historial de pagos no está disponible por ahora."],\
"Не удалось создать ссылку на оплату.":["No se pudo crear el enlace de pago."],\
"Нужна действующая сессия кандидата.":["Inicia sesión en tu cuenta para continuar."],\
"Оплата временно недоступна.":["El pago no está disponible por ahora."],\
"Оплата не началась. Создайте новый заказ.":["El pago no se inició. Crea un pedido nuevo."],\
"Передайте корректный Idempotency-Key.":["Indica un Idempotency-Key válido."],\
"Подтвердите email перед оплатой.":["Confirma tu correo antes de pagar."],\
"Пробный Pro временно недоступен. Попробуйте позже.":["La prueba de Pro no está disponible por ahora. Inténtalo más tarde."],\
"Пробный период больше не предоставляется":["El periodo de prueba ya no está disponible"],\
"Проверьте номер заказа.":["Revisa el número de pedido."],\
"Проверьте параметры списка чеков.":["Revisa los parámetros de la lista de recibos."],\
"Создание ссылки на оплату ещё выполняется.":["El enlace de pago aún se está creando."],\
"Состояние оплаты временно недоступно.":["El estado del pago no está disponible por ahora."],\
"Управление подпиской временно недоступно.":["La gestión de la suscripción no está disponible por ahora."],\
"Управление тарифом временно недоступно.":["La gestión del plan no está disponible por ahora."],\
"Цена изменилась. Проверьте новую и нажмите ещё раз.":["El precio ha cambiado. Revisa el nuevo y pulsa otra vez."],\
"Этот ключ уже использован для другого тарифа.":["Esta clave ya se usó para otro plan."],\
"Оплата тарифа {plan}":["Pago del plan ",["plan"]],\
"{feature}: доступно на тарифе {plan} и выше.":[["feature"],": disponible en el plan ",["plan"]," y superiores."],\
"Адаптация на новом месте":["Incorporación a un nuevo puesto"],\
"Ведение аккаунта и оптимизация профиля LinkedIn":["Gestión de tu cuenta y perfil de LinkedIn"],\
"Вопросы к собеседованиям":["Preguntas de entrevista"],\
"Помощь в торге по офферу":["Ayuda para negociar la oferta de trabajo"],\
"Проверка навыков":["Comprobación de competencias"],\
"Разбор прохождения интервью":["Análisis de entrevistas"],\
"Хочу в компанию: поиск связей для рекомендаций":["Buscar personas que te recomienden en las empresas objetivo"],\
"Цели и KPI в карьерном дневнике":["Objetivos e indicadores en tu diario profesional"],\
"{label} не входят в ваш тариф.":[["label"],": no incluido en tu plan."],\
"{label}: без лимита.":[["label"],": sin límite."],\
"{label}: квота месяца исчерпана ({limit}).":[["label"],": límite mensual alcanzado (",["limit"],")."],\
"Автоотклики":["Candidaturas automáticas"],\
"Больше — на тарифе {plan}.":["Consigue más con el plan ",["plan"],"."],\
"Диалоги консультанта":["Conversaciones con el coach de IA"],\
"Отклики с резюме и письмом":["Candidaturas con currículum y carta"],\
"Тренировки интервью":["Práctica de entrevistas"],\
"Черновики LinkedIn":["Borradores de LinkedIn"],\
"Действия требуют обязательного подтверждения кандидатом":["Las acciones requieren tu confirmación expresa."],\
"Исполнитель действий не подключён к сессии на этом устройстве. Действия не запускались.":["El ejecutor de acciones no está conectado a la sesión en este dispositivo. No se ejecutó ninguna acción."],\
"Подключите свою сессию {platform} в приложении для компьютера.":["Conecta tu sesión de ",["platform"]," en la aplicación de escritorio."],\
"Сессия площадки не совпадает с аккаунтом кандидата.":["La sesión de la plataforma no coincide con tu cuenta."],\
"Ссылка действия должна вести на выбранную площадку по защищённому соединению.":["El enlace de la acción debe llevar a la plataforma elegida mediante una conexión segura."],\
"Суточный лимит действий исчерпан или сейчас действуют тихие часы.":["Se alcanzó el límite diario de acciones o ahora rigen las horas de silencio."],\
"Требуется согласие кандидата на действия от его имени (actions_on_behalf)":["Se necesita tu consentimiento para actuar en tu nombre (actions_on_behalf)."],\
"Вернуть прежний статус можно до конца дня, в который вы его сменили.":["Puedes deshacer el cambio de estado hasta el final del día en que lo hiciste."],\
"Этот статус уже выбран.":["Este estado ya está seleccionado."],\
"Навыки: {skills}":["Competencias: ",["skills"]],\
"по настоящее время":["actualidad"],\
"Целевая роль: {role}":["Puesto objetivo: ",["role"]],\
"Сначала добавьте в профиль опыт.":["Primero añade experiencia a tu perfil."],\
"Фото из LinkedIn нет.":["No hay foto en LinkedIn."],\
"Отменить ответ можно до конца дня, в который вы ответили.":["Puedes deshacer una respuesta hasta el final del día en que la diste."],\
"Этот вопрос уже неактуален.":["Esta pregunta ya no es relevante."],\
"{sender} (через OpenQareer)":[["sender"]," (a través de OpenQareer)"],\
"Вам пришло письмо":["Tienes un correo nuevo"],\
"Код для доступа к письмам":["Código para acceder a tus correos"],\
"Код: {code}. Он действует 15 минут. Если вы его не запрашивали, никому его не сообщайте.":["Código: ",["code"],". Es válido durante 15 minutos. Si no lo has solicitado, no lo compartas con nadie."],\
"На ваш адрес {address} пришло письмо. Прочитайте его в кабинете: {url}":["Ha llegado un correo a tu dirección ",["address"],". Léelo en tu cuenta: ",["url"]],\
"Письмо от {sender} пришло на ваш адрес {address}.":["Este correo de ",["sender"]," llegó a tu dirección ",["address"],"."],\
"Письмо от работодателя":["Correo de una empresa"],\
"Эти вложения не пересланы, в них могут быть программы: {names}.":["Estos archivos adjuntos no se han reenviado porque pueden contener programas: ",["names"],"."],\
"Войти снова":["Iniciar sesión de nuevo"],\
"Вход в hh.ru истёк":["Tu sesión de hh.ru ha caducado"],\
"Есть находки для проверки":["Hallazgos por revisar"],\
"Есть ответ работодателя":["Hay respuesta de la empresa"],\
"ИИ-консультант предложил правки":["Tu coach de IA propuso cambios"],\
"Импорт профиля завершён":["Importación del perfil terminada"],\
"Как прошло интервью?":["¿Cómo fue la entrevista?"],\
"Напомнить за день":["Recordármelo un día antes"],\
"Напомнить рекрутеру":["Escribir al reclutador"],\
"Новые вакансии по вашей роли":["Ofertas nuevas para tu puesto"],\
"Ответить":["Responder"],\
"Отклик не доставлен":["Candidatura no entregada"],\
"Открыть комментарий":["Abrir el comentario"],\
"Открыть отклик":["Abrir candidatura"],\
"Открыть письмо":["Abrir la carta"],\
"Открыть подписку":["Abrir suscripción"],\
"Открыть пост":["Abrir la publicación"],\
"Открыть профиль":["Abrir perfil"],\
"Письмо ждёт одобрения":["Una carta espera tu aprobación"],\
"Подписка {plan} подключена":["Suscripción ",["plan"]," activada"],\
"Подписка подключена":["Suscripción activada"],\
"Подтвердить находки":["Confirmar hallazgos"],\
"Пора опубликовать пост":["Es hora de publicar tu post"],\
"Пора оставить комментарий":["Es hora de dejar un comentario"],\
"Посмотреть правки":["Ver cambios"],\
"Пост ждёт одобрения":["Una publicación espera tu aprobación"],\
"Работодатель задал вопрос":["La empresa te ha hecho una pregunta"],\
"Работодатель открыл письмо":["Una empresa abrió tu carta"],\
"Разобрать":["Analizar"],\
"Скоро интервью":["Entrevista próxima"],\
"Смотреть вакансии":["Ver ofertas"],\
"Аудит условий и ожиданий":["Revisión de condiciones y expectativas"],\
"Банк":["Banco"],\
"Внедрение долгосрочных практик":["Implantar prácticas a largo plazo"],\
"Вопросы к первой встрече с руководителем":["Preguntas para la primera reunión con tu responsable"],\
"Встреча: {who}":["Reunión: ",["who"]],\
"Встречи один на один":["Reuniones individuales"],\
"Встречи один на один: первые 4":["Reuniones individuales: las primeras 4"],\
"Дата и время выхода, куда прийти":["Fecha y hora de incorporación, adónde ir"],\
"Диагностика процессов и метрик":["Diagnóstico de procesos y métricas"],\
"Документы":["Documentos"],\
"Доступы":["Accesos"],\
"Есть ли согласованный штат и бюджет найма?":["¿Están aprobados el equipo y el presupuesto de contratación?"],\
"Жильё и дорога до работы":["Vivienda y trayecto al trabajo"],\
"Жильё и налоговое резидентство":["Vivienda y residencia fiscal"],\
"Завершить осязаемое улучшение процесса или продукта для подтверждения доверия.":["Terminar una mejora visible en un proceso o producto para ganar confianza."],\
"Закрепить утверждённые регламенты разработки, грейдирования или релизов.":["Documentar las normas aprobadas de desarrollo, niveles profesionales o lanzamientos."],\
"Закрыть дела на старой работе":["Cerrar asuntos en tu trabajo anterior"],\
"Зарплатная карта":["Cuenta bancaria para el salario"],\
"Зафиксировать критические уязвимости и узкие места в инфраструктуре или продукте.":["Registrar las vulnerabilidades críticas y los cuellos de botella en la infraestructura o el producto."],\
"Защита дорожной карты":["Presentar la hoja de ruta"],\
"Заявление и отработка: дата последнего дня":["Carta de renuncia y preaviso: fecha de tu último día"],\
"Заявление на вычеты по НДФЛ":["Solicitud de deducciones del impuesto sobre la renta"],\
"Знакомство с командой":["Conocer al equipo"],\
"Знакомство с командой и порядок работы":["Conocer al equipo y su forma de trabajar"],\
"Изучить открытые архитектурные решения, релизные циклы и продукты компании.":["Estudiar las decisiones de arquitectura públicas, los ciclos de lanzamiento y los productos de la empresa."],\
"Испытательный срок: что в нём оценивают":["Periodo de prueba: qué se evalúa"],\
"Итоги испытательного срока":["Resultados del periodo de prueba"],\
"Как сейчас идёт основной процесс: по шагам":["Cómo funciona hoy el proceso principal, paso a paso"],\
"Какие решения принимаю я, а какие нужно согласовать?":["¿Qué decisiones tomo yo y cuáles hay que consultar?"],\
"Карта ключевых лиц":["Mapa de personas clave"],\
"Карта рисков и технического долга":["Mapa de riesgos y deuda técnica"],\
"Когда выдадут пропуск, ноутбук и доступы":["Cuándo te darán la tarjeta de acceso, el portátil y los accesos"],\
"Кто и по каким критериям принимает решение по испытательному сроку, записаны ли критерии?":["¿Quién decide sobre el periodo de prueba, con qué criterios y están por escrito?"],\
"Налоговое резидентство: не изменилось ли":["Residencia fiscal: comprueba si ha cambiado"],\
"Обсудить прогресс со стейкхолдерами и скорректировать курс при необходимости.":["Comentar el avance con las partes interesadas y corregir el rumbo si hace falta."],\
"Общая встреча: кто чем занят":["Reunión de equipo: quién hace qué"],\
"Определить кадровые дефициты, перегруженные роли и потребности в найме.":["Identificar carencias de personal, puestos sobrecargados y necesidades de contratación."],\
"Ответить другим работодателям с благодарностью":["Responder y dar las gracias a otras empresas"],\
"Оценить текущий Time-to-Market, частоту релизов и уровень инцидентов.":["Evaluar el time to market actual, la frecuencia de lanzamientos y el nivel de incidencias."],\
"Оценка команды и компетенций":["Evaluación del equipo y sus competencias"],\
"Первый замер главного показателя":["Primera medición del indicador principal"],\
"Перевести автоплатежи со старой карты":["Pasar los pagos automáticos de la tarjeta antigua"],\
"План первой недели":["Plan de la primera semana"],\
"Повторять раз в 2 недели":["Repetir cada 2 semanas"],\
"Подготовить драфт дорожной карты развития подразделения на 6–12 месяцев.":["Preparar un borrador de hoja de ruta de tu área a 6–12 meses."],\
"Почему ушёл предшественник?":["¿Por qué se fue la persona anterior?"],\
"Почта, мессенджер, календарь":["Correo, mensajería, calendario"],\
"Презентовать стратегию и OKR на следующий год руководству компании.":["Presentar a la dirección la estrategia y los OKR del próximo año."],\
"Провести вводные беседы со всеми прямыми подчинёнными: боли, ожидания, сильные стороны.":["Tener una primera conversación con todos tus subordinados directos: problemas, expectativas, puntos fuertes."],\
"Провести формальный обзор результатов 30-60-90 и зафиксировать прохождение.":["Hacer una revisión formal de los 30-60-90 días y dejar constancia de que la superaste."],\
"Промежуточный синк 60 дней":["Seguimiento intermedio a los 60 días"],\
"Пропуск и доступ в помещения":["Tarjeta de acceso y entrada a las instalaciones"],\
"Рабочие системы команды":["Sistemas de trabajo del equipo"],\
"Реализация первой быстрой победы":["Lograr la primera victoria rápida"],\
"С каждым по 45 минут: что мешает, чего ждут от меня":["45 minutos con cada persona: qué les estorba y qué esperan de mí"],\
"Сверка ожиданий с руководителем":["Alinear expectativas con tu responsable"],\
"Серия встреч 1:1 с командой":["Serie de reuniones 1:1 con el equipo"],\
"Скрыть резюме на hh.ru":["Ocultar tu currículum en hh.ru"],\
"Согласовать с нанимающим менеджером критерии успешности испытательного срока.":["Acordar con el responsable de contratación los criterios para superar el periodo de prueba."],\
"Составить предварительный список руководителей и стейкхолдеров для вводных встреч.":["Hacer una lista previa de responsables y partes interesadas para las primeras reuniones."],\
"Технический и продуктовый экспресс-анализ":["Análisis rápido de la tecnología y del producto"],\
"Трудовой договор и испытательный срок":["Contrato de trabajo y periodo de prueba"],\
"Уточнить приоритеты первых 30 дней и согласовать первые быстрые победы (quick wins).":["Aclarar las prioridades de los primeros 30 días y acordar las primeras victorias rápidas (quick wins)."],\
"Уточнить у HR":["Preguntar a RR. HH."],\
"Формирование проекта стратегии":["Elaboración del borrador de estrategia"],\
"Что в команде нельзя ломать в первый месяц?":["¿Qué no se debe cambiar en el equipo durante el primer mes?"],\
"Что для вас успех к 90-му дню и как он измеряется?":["¿Qué sería un éxito para ti al día 90 y cómo se mide?"],\
"Нет данных о вилке для этой роли — укажите свою":["No tenemos datos del rango salarial de este puesto. Indica el tuyo."],\
"Ожидания из вашего профиля":["Expectativas salariales de tu perfil"],\
"от {amount} {sign}":["desde ",["amount"]," ",["sign"]],\
"общий знакомый: {via}":["contacto en común: ",["via"]],\
"работали вместе в «{company}»":["trabajaron juntos en «",["company"],"»"],\
"работали вместе в «{company}», {when}":["trabajaron juntos en «",["company"],"», ",["when"]],\
"с {year}":["desde ",["year"]],\
"{company} задаёт вопрос":[["company"]," te hace una pregunta"],\
"{company} ответил на отклик":[["company"]," respondió a tu candidatura"],\
"{company} приглашает на интервью":[["company"]," te invita a una entrevista"],\
"{company} прислал оффер":[["company"]," te envió una oferta de trabajo"],\
"{company} просит заполнить анкету":[["company"]," te pide rellenar un formulario"],\
"{company} прочитал отклик":[["company"]," leyó tu candidatura"],\
"{company}: письмо ждёт одобрения":[["company"],": una carta espera tu aprobación"],\
"{role} и ещё {count}":[["role"]," y ",["count"]," más"],\
"Вас приглашают на интервью":["Te invitan a una entrevista"],\
"Как прошло интервью с {company}?":["¿Cómo fue la entrevista con ",["company"],"?"],\
"Отклик не доставлен · {company}":["Candidatura no entregada · ",["company"]],\
"Пришёл оффер":["Has recibido una oferta de trabajo"],\
"Просят заполнить анкету":["Te piden rellenar un formulario"],\
"Скоро интервью · {company}":["Entrevista próxima · ",["company"]],\
"Цифровой след: {count, plural, one {# новая находка} few {# новые находки} many {# новых находок} other {# новой находки}}":["Huella digital: ",["count","plural",{"one":["#"," hallazgo nuevo"],"other":["#"," hallazgos nuevos"]}]],\
"Цифровой след: новые находки":["Huella digital: hallazgos nuevos"],\
"{lead} — на «Сегодня»":[["lead"]," en Hoy"],\
"Ближайшая встреча":["Próxima reunión"],\
"В профиль: результат":["Al perfil: un resultado"],\
"Вакансии новой профессии":["Ofertas de la nueva profesión"],\
"Вакансии новой профессии: {profession}":["Ofertas de la nueva profesión: ",["profession"]],\
"Вакансии по этой роли":["Ofertas para este puesto"],\
"Ваши отклики":["Tus candidaturas"],\
"Ваши отклики и сохранённые вакансии":["Tus candidaturas y ofertas guardadas"],\
"Меню и все разделы":["El menú y todas las secciones"],\
"Новое за неделю":["Novedades de la semana"],\
"Новые вакансии за неделю":["Ofertas nuevas esta semana"],\
"Один вопрос о профиле":["Una pregunta sobre tu perfil"],\
"План 30-60-90 и цели":["Plan de 30-60-90 días y objetivos"],\
"План на первые 90 дней":["Plan para tus primeros 90 días"],\
"Поставить автоотклики на паузу":["Pausar las candidaturas automáticas"],\
"Почему вы меняете профессию":["Por qué cambias de profesión"],\
"Присылать подборку в своей роли раз в неделю":["Enviarme una vez por semana las ofertas recomendadas para mi puesto"],\
"Профиль, проверки навыков и история изменений":["Tu perfil, comprobaciones de competencias e historial de cambios"],\
"Путь в профессию в «Карьере»":["Tu camino hacia la profesión, en «Carrera»"],\
"Роли по вашему опыту":["Puestos según tu experiencia"],\
"Роль поиска и соседние роли — в «Карьере»":["Tu puesto objetivo y puestos similares, en «Carrera»"],\
"Рост в роли в «Карьере»":["Crecimiento en tu puesto, en «Carrera»"],\
"С первого места на «Сегодня» уйдёт: {lead}":["Dejará de ser lo primero en Hoy: ",["lead"]],\
"Следующее действие":["Siguiente paso"],\
"Следующее действие по откликам и интервью":["Tu próximo paso en candidaturas y entrevistas"],\
"Сравнение ролей и проверка навыков — в «Карьере»":["Compara puestos y comprueba tus competencias, en «Carrera»"],\
"Цена вашей роли на рынке — в «Карьере»":["Cuánto paga el mercado por tu puesto, en «Carrera»"],\
"Что подходит и чего не хватает":["Qué encaja y qué falta"],\
"{count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," persona"],"other":["#"," personas"]}]],\
"{line}, цель — {target}":[["line"],", objetivo: ",["target"]],\
"{title} отстаёт от плана":[["title"]," va con retraso sobre el plan"],\
"{title}: за первые 90 дней — {results}.":[["title"],". En mis primeros 90 días: ",["results"],"."],\
"30 минут на этой неделе?":["¿Tienes 30 minutos esta semana?"],\
"Без встречи — {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":["Sin reunión: ",["count","plural",{"one":["#"," persona"],"other":["#"," personas"]}]],\
"Встречи с {met} из {total, plural, one {# человека} few {# человек} many {# человек} other {# человека}}":["Reuniones con ",["met"]," de ",["total","plural",{"one":["#"," persona"],"other":["#"," personas"]}]],\
"За 90 дней {done} из {total} целей достигнуто, {behind} в работе.":["En 90 días se han cumplido ",["done"]," de ",["total"]," objetivos y ",["behind"]," están en curso."],\
"За 90 дней {done} из {total} целей достигнуто.":["En 90 días se han cumplido ",["done"]," de ",["total"]," objetivos."],\
"Задачи первого месяца: {done} из {total}":["Tareas del primer mes: ",["done"]," de ",["total"]],\
"задачи: {done} из {total}":["tareas: ",["done"]," de ",["total"]],\
"замеров нет":["sin mediciones"],\
"Как вы оцениваете мой старт?":["¿Cómo valoras mi arranque?"],\
"Команда":["Equipo"],\
"Не закрыто задач первого месяца — {count}":["Tareas del primer mes sin cerrar: ",["count"]],\
"Нужен ваш совет: {signal}.":["Me gustaría tu consejo sobre esto: ",["signal"],"."],\
"План":["Plan"],\
"Подвожу итоги первого месяца: {facts}.":["Hago balance de mi primer mes: ",["facts"],"."],\
"Прошу зафиксировать критерии итоговой оценки и обсудить ожидания на следующий квартал.":["Quisiera acordar los criterios de mi evaluación final y hablar de las expectativas del próximo trimestre."],\
"Результат":["Resultado"],\
"с {from} до {to}":["de ",["from"]," a ",["to"]],\
"Внести замер":["Añadir una medición"],\
"Разобрать, что мешает":["Averiguar qué lo impide"],\
"Сделать следующий шаг":["Dar el siguiente paso"],\
"Правка готова ниже: в профиль она встанет после «Применить».":["La corrección está lista abajo: se añadirá al perfil después de «Aplicar»."],\
"Сам профиль я не меняю: поправьте запись в «Профиле».":["Yo no modifico tu perfil: corrige la entrada en «Perfil»."],\
"YouTube не ответил, проверьте снова позже":["YouTube no respondió. Vuelve a comprobarlo más tarde"],\
"В последнюю проверку не входил":["No entró en la última comprobación"],\
"Нет ника или ссылки на канал":["Falta el nombre de usuario o el enlace del canal"],\
"{field}: «{value}»":[["field"],": ",["value"]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["total","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, {toRemove} стоит убрать":[["total","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}],", conviene quitar ",["toRemove"]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, ничего рискового":[["total","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}],", nada arriesgado"],\
"база контактов показывает вашу почту или телефон":["una base de contactos muestra tu correo o teléfono"],\
"в открытом коде виден ключ доступа":["hay una clave de acceso visible en código público"],\
"В профиль":["Añadir al perfil"],\
"в файле остались служебные данные":["el archivo conserva datos ocultos"],\
"Ваша почта":["Tu correo"],\
"заброшенный профиль ещё открыт":["un perfil abandonado sigue público"],\
"Закрыть аккаунты":["Cerrar cuentas"],\
"Ключ доступа в открытом коде":["Clave de acceso en código público"],\
"Находка":["Hallazgo"],\
"Ничего рискового":["Nada arriesgado"],\
"подтверждает ваш опыт":["respalda tu experiencia"],\
"Попросить исправить":["Pedir que lo corrijan"],\
"Почта и телефон в базе контактов":["Correo y teléfono en una base de contactos"],\
"Почта или телефон":["Correo o teléfono"],\
"Проверить":["Comprobar"],\
"расходится с резюме":["no coincide con tu currículum"],\
"Расхождение с резюме":["No coincide con tu currículum"],\
"Скрыть":["Ocultar"],\
"Служебные данные файла":["Datos ocultos del archivo"],\
"совпадение по имени не подтверждено":["el nombre coincide, pero puede que no seas tú"],\
"старая копия страницы ещё открыта":["una copia antigua de la página sigue abierta"],\
"старые аккаунты на эту почту ещё открыты":["siguen abiertas cuentas antiguas con este correo"],\
"страницу находят по нику, чья она — неизвестно":["se encuentra por nombre de usuario, se desconoce el titular"],\
"Это не моё":["No es mío"],\
"Адрес найден в записи об утечке; пароль не передавался.":["Esta dirección aparece en una filtración de datos. La contraseña no se filtró."],\
"Архивная копия профиля":["Copia archivada de un perfil"],\
"В архиве найден снимок от {date}.":["El archivo guarda una copia del ",["date"],"."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}), дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["El documento tiene comentarios del revisor ",["name"]," (iniciales: ",["initials"],"), fecha: ",["date"],". Revelan quién participó en una revisión interna. Riesgo: medio."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}). Это раскрывает участников внутренней рецензии. Риск: средний.":["El documento tiene comentarios del revisor ",["name"]," (iniciales: ",["initials"],"). Revelan quién participó en una revisión interna. Riesgo: medio."],\
"В документе найдены комментарии рецензента «{name}», дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["El documento tiene comentarios del revisor ",["name"],", fecha: ",["date"],". Revelan quién participó en una revisión interna. Riesgo: medio."],\
"В документе найдены комментарии рецензента «{name}». Это раскрывает участников внутренней рецензии. Риск: средний.":["El documento tiene comentarios del revisor ",["name"],". Revelan quién participó en una revisión interna. Riesgo: medio."],\
"В корне репозитория «{repo}» обнаружен файл окружения: {file}. Публикация .env файлов создаёт прямую угрозу компрометации конфигурации. Риск: критический.":["En la raíz del repositorio ",["repo"]," hay un archivo de entorno: ",["file"],". Publicar archivos .env pone en riesgo tu configuración. Riesgo: crítico."],\
"В репозитории «{repo}» найден {what} в {file}, строка {line}. Риск: {risk}.":["En el repositorio ",["repo"],": ",["what"]," en ",["file"],", línea ",["line"],". Riesgo: ",["risk"],"."],\
"В файле найден внутренний путь к файловой системе: «{path}». Это раскрывает структуру каталогов и имя пользователя. Риск: средний.":["El archivo contiene una ruta interna del sistema de archivos: ",["path"],". Revela la estructura de carpetas y el nombre de usuario. Riesgo: medio."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}, высота {altitude}м. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["El archivo contiene coordenadas GPS exactas: latitud ",["latitude"],", longitud ",["longitude"],", altitud ",["altitude"]," m. Revelan dónde se hizo la foto (casa, oficina). Riesgo: alto."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["El archivo contiene coordenadas GPS exactas: latitud ",["latitude"],", longitud ",["longitude"],". Revelan dónde se hizo la foto (casa, oficina). Riesgo: alto."],\
"В файле содержится история правок ({parts}). Рекрутёр сможет проследить процесс подготовки документа. Риск: средний.":["El archivo contiene su historial de cambios (",["parts"],"). Un reclutador puede seguir cómo se preparó el documento. Riesgo: medio."],\
"В файле указан автор: «{author}». Рекрутёр увидит реальное имя создателя в свойствах файла. Риск: средний.":["El archivo indica su autor: ",["author"],". Un reclutador verá quién lo creó en las propiedades del archivo. Riesgo: medio."],\
"В файле указана компания: «{company}». Рекрутёр увидит корпоративную принадлежность или лицензиата. Риск: высокий.":["El archivo indica una empresa: ",["company"],". Un reclutador verá a qué empresa pertenece o a quién está licenciado. Riesgo: alto."],\
"В файле указана программа создания: «{app}». Риск: низкий.":["El archivo indica la aplicación con la que se creó: ",["app"],". Riesgo: bajo."],\
"внутренний корпоративный домен":["dominio corporativo interno"],\
"высокий":["alto"],\
"Дата окончания: {company}":["Fecha de fin: ",["company"]],\
"Добавить пояснение о перерыве в работе (обучение, саббатикал, пет-проекты)":["Explicar la pausa laboral (estudios, año sabático, proyectos personales)"],\
"Должность и грейд: {company}":["Cargo y nivel: ",["company"]],\
"изменён: {date}":["modificado: ",["date"]],\
"История правок: редакция документа":["Historial de cambios: revisión del documento"],\
"История правок: рецензент":["Historial de cambios: revisor"],\
"Канал YouTube":["Canal de YouTube"],\
"Канал YouTube {name}":["Canal de YouTube ",["name"]],\
"Канал по вашей ссылке существует.":["Existe el canal de tu enlace."],\
"Канал с вашим ником существует.":["Existe un canal con tu nombre de usuario."],\
"ключ AWS":["clave de AWS"],\
"критический":["crítico"],\
"Метаданные документа: автор":["Metadatos del documento: autor"],\
"Метаданные документа: локальный путь к файлу":["Metadatos del documento: ruta local del archivo"],\
"Метаданные документа: организация/компания":["Metadatos del documento: organización o empresa"],\
"Метаданные документа: программное обеспечение":["Metadatos del documento: software"],\
"Метаданные изображения: геолокация (GPS)":["Metadatos de la imagen: ubicación (GPS)"],\
"Наложение с {start} по {end}":["Coinciden del ",["start"]," al ",["end"]],\
"Обнаружен секрет в публичном коде: {what}":["Secreto encontrado en código público: ",["what"]],\
"Обнаружен файл переменных окружения: .env":["Archivo de variables de entorno encontrado: .env"],\
"Открытая страница найдена по нику.":["Página pública encontrada por nombre de usuario."],\
"Параллельная занятость: {before} и {after}":["Empleos simultáneos: ",["before"]," y ",["after"]],\
"Параллельные роли":["Puestos simultáneos"],\
"Перерыв более 6 месяцев":["Pausa de más de 6 meses"],\
"приватный криптографический ключ":["clave criptográfica privada"],\
"Разрыв в стаже: {before} -> {after}":["Hueco en la trayectoria: ",["before"]," -> ",["after"]],\
"ревизия: {number}":["revisión: ",["number"]],\
"ревизия: {number}, {rest}":["revisión: ",["number"],", ",["rest"]],\
"редактор: «{first}», {rest}":["editor: ",["first"],", ",["rest"]],\
"редактор: «{name}»":["editor: ",["name"]],\
"секретный ключ API (sk-*)":["clave secreta de API (sk-*)"],\
"Синхронизировать дату окончания работы в {platform} с основным резюме":["Igualar la fecha de fin en ",["platform"]," con la de tu currículum principal"],\
"Совпадение по имени не подтверждено; проверьте открытую страницу.":["El nombre coincide, pero puede que no seas tú. Revisa la página pública."],\
"создан: {date}":["creado: ",["date"]],\
"создан: {date}, {rest}":["creado: ",["date"],", ",["rest"]],\
"Страница с вашим ником существует.":["Existe una página con tu nombre de usuario."],\
"токен GitHub":["token de GitHub"],\
"токен Slack":["token de Slack"],\
"Указать формат занятости (совместительство, парт-тайм, консультации)":["Indicar el tipo de empleo (segundo trabajo, media jornada, consultoría)"],\
"Уточнить формулировку должности и грейда в профиле {platform}":["Aclarar el cargo y el nivel en tu perfil de ",["platform"]],\
"выполнено {done} из {total, plural, one {# задачи} other {# задач}}":[["done"]," de ",["total","plural",{"one":["#"," tarea"],"other":["#"," tareas"]}]," hechas"],\
"Дневник, {day}":["Diario, ",["day"]],\
"до {day}":["hasta el ",["day"]],\
"из плана 30-60-90":["de tu plan de 30-60-90 días"],\
"План 90 дней":["Plan de 90 días"],\
"План 90 дней закрыт":["Plan de 90 días completado"],\
"срок прошёл {day}":["venció el ",["day"]],\
"цель в дневнике от {day}":["objetivo del diario del ",["day"]],\
"В истории «{title}» опишите ситуацию, задачу, личные действия и проверяемый результат.":["En tu historia «",["title"],"», describe la situación, la tarea, lo que hiciste tú y un resultado que se pueda comprobar."],\
"Выбор и компромисс объяснены.":["La elección y el equilibrio entre alternativas están explicados."],\
"Для вакансии «{vacancy}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para la oferta «",["vacancy"],"», diseña con ",["skill"]," un servicio de notificaciones con reenvío y protección contra duplicados."],\
"Для вакансии «{vacancy}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para la oferta «",["vacancy"],"», diseña un servicio de notificaciones con reenvío y protección contra duplicados."],\
"Для роли «{role}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para el puesto «",["role"],"», diseña con ",["skill"]," un servicio de notificaciones con reenvío y protección contra duplicados."],\
"Для роли «{role}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para el puesto «",["role"],"», diseña un servicio de notificaciones con reenvío y protección contra duplicados."],\
"Добавьте наблюдаемый результат.":["Añade un resultado que otros puedan ver."],\
"Добавьте отказоустойчивость и мониторинг.":["Añade tolerancia a fallos y monitorización."],\
"Добавьте показатели и риски.":["Añade indicadores y riesgos."],\
"Задача и критерий успеха обозначены.":["La tarea y el criterio de éxito están indicados."],\
"Компоненты решения обозначены.":["Los componentes están indicados."],\
"Контекст ситуации описан.":["La situación está descrita."],\
"Контроль результата учтён.":["La comprobación del resultado está contemplada."],\
"Личные действия описаны конкретно.":["Tus propias acciones están descritas con detalle."],\
"Назовите границы компонентов и потоки данных.":["Indica los límites de los componentes y los flujos de datos."],\
"Назовите этапы и ответственных.":["Indica las etapas y los responsables."],\
"Начните с требований и ограничений.":["Empieza por los requisitos y las limitaciones."],\
"Не выделены ваши действия.":["Tus acciones no destacan."],\
"Не обозначена задача.":["No se indica la tarea."],\
"Не объяснён выбор.":["No se explica la elección."],\
"Не описан контекст ситуации.":["No se describe la situación."],\
"Не описано решение.":["No se describe la solución."],\
"Не описаны компоненты решения.":["No se describen los componentes."],\
"Не рассмотрена эксплуатация.":["No se trata la operación."],\
"Не сказано, как проверить результат.":["No se dice cómo comprobar el resultado."],\
"Не указан результат.":["No se indica el resultado."],\
"Не уточнены требования.":["No se aclaran los requisitos."],\
"Не уточнены цели.":["No se aclaran los objetivos."],\
"Расскажите о профессиональной ситуации, где вы решили сложную задачу. Опишите ситуацию, цель, свои действия и результат из собственного опыта.":["Cuéntame una situación laboral en la que resolviste un problema difícil. Describe la situación, el objetivo, lo que hiciste y el resultado, desde tu propia experiencia."],\
"Результат описан.":["El resultado está descrito."],\
"Решение описано по шагам.":["La solución está descrita paso a paso."],\
"Сравните выбранный вариант с альтернативой.":["Compara tu elección con una alternativa."],\
"Требования и ограничения названы.":["Los requisitos y las limitaciones están indicados."],\
"Указан числовой результат.":["El resultado incluye una cifra."],\
"Уточните ваш личный вклад.":["Concreta tu aportación personal."],\
"Уточните контекст и ограничения.":["Concreta el contexto y las limitaciones."],\
"Уточните объём и ограничения.":["Aclara el volumen y las limitaciones."],\
"Уточните ограничения и обоснуйте выбранный подход.":["Aclara las limitaciones y explica por qué elegiste este enfoque."],\
"Уточните сроки и ограничения.":["Aclara los plazos y las limitaciones."],\
"Уточните цель и критерий успеха.":["Aclara el objetivo y el criterio de éxito."],\
"Цели и ограничения названы.":["Los objetivos y las limitaciones están indicados."],\
"Эксплуатация учтена.":["La operación está contemplada."],\
"Из раздела «Языки» вашего профиля":["De la sección «Idiomas» de tu perfil"],\
"дата проверки":["fecha de comprobación"],\
"источник":["fuente"],\
"Навык {name}":["Competencia: ",["name"]],\
"Навык {name} — {details}":["Competencia: ",["name"],", ",["details"]],\
"начало":["inicio"],\
"окончание":["fin"],\
"проверкой":["por comprobación"],\
"статус":["estado"],\
"уровень":["nivel"],\
"уровень {level}":["nivel ",["level"]],\
"{amounts} ₽":[["amounts"]," ₽"],\
"без фото":["sin foto"],\
"Возврат прежнего статуса":["Se restauró el estado anterior"],\
"Доход сейчас":["Ingresos actuales"],\
"Не подтверждено вами":["No confirmado por ti"],\
"новое фото":["foto nueva"],\
"Ожидания по доходу":["Ingresos esperados"],\
"подтверждён":["confirmado"],\
"Подтверждено вами":["Confirmado por ti"],\
"прежнее фото":["foto anterior"],\
"Пример из опыта":["Ejemplo de tu experiencia"],\
"Профиль":["Perfil"],\
"Статус":["Estado"],\
"фото":["foto"],\
"фото из LinkedIn":["foto de LinkedIn"],\
"Фото профиля":["Foto de perfil"],\
"Подойдёт фото в JPEG или PNG.":["Usa una foto en JPEG o PNG."],\
"Файл не открылся как фото.":["No se pudo abrir el archivo como foto."],\
"Фото больше 5 МБ.":["La foto pesa más de 5 MB."],\
"Фото меньше 64 пикселей по стороне.":["La foto mide menos de 64 píxeles por lado."],\
"Фото слишком большое: уменьшите его до 1400 пикселей по стороне.":["La foto es demasiado grande. Redúcela a 1400 píxeles en el lado más largo."],\
"Из контактов вашего профиля":["De los datos de contacto de tu perfil"],\
"Из условий поиска в вашем профиле":["De las preferencias de búsqueda de tu perfil"],\
"Если предложенный текст не подходит, рядом есть «Другой вариант».":["Si el texto propuesto no te encaja, al lado tienes «Otra versión»."],\
"Она встанет в резюме после «Применить».":["Se añadirá al currículum después de «Aplicar»."],\
"{amounts} тыс. {code}":[["amounts"]," mil ",["code"]],\
"{amounts} тыс. ₽":[["amounts"]," mil ₽"],\
"{count} выше {sum}":[["count"]," por encima de ",["sum"]],\
"{sign}{amounts} тыс.":[["sign"],["amounts"]," mil"],\
"выше {sum}":["más de ",["sum"]],\
"Вакансия «{vacancy}» не относится к вашим ролям; кейсы по вакансиям выбранной роли «{selected}».":[["vacancy"]," no es uno de tus puestos, así que los casos vienen de ofertas de tu puesto elegido, ",["selected"],"."],\
"Какие ограничения, команда или решение повлияли на этот результат?":["¿Qué limitaciones, equipo o decisión influyeron en ese resultado?"],\
"Какой результат вашей работы можно подтвердить наблюдаемым фактом или показателем?":["¿Qué resultado de tu trabajo puedes respaldar con un hecho o una cifra?"],\
"Какую часть работы в этой роли вы брали на себя?":["¿Qué parte del trabajo asumías en este puesto?"],\
"Кейс пропущен. Навык остался непроверенным; это не означает отсутствия опыта.":["Omitiste este caso, así que la competencia sigue sin comprobar. Esto no significa que no tengas experiencia."],\
"Кейсы по вакансиям роли «{role}» из ваших гипотез; результат относится к выбранной роли «{selected}».":["Los casos vienen de ofertas de ",["role"],", otro puesto de tu lista. El resultado cuenta para tu puesto elegido, ",["selected"],"."],\
"Мало данных по {skill}: навык есть в {count} из нужных {needed} вакансий роли.":["Faltan datos sobre ",["skill"],": ",["count"]," ofertas de este puesto la mencionan y se necesitan ",["needed"],"."],\
"Навык ещё не проверен.":["Esta competencia aún no está comprobada."],\
"Расскажите о практической ситуации, в которой вы применяли «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Describe una situación real en la que usaste esta competencia: ",["skill"],". ¿Cómo decidiste qué hacer, gestionaste los riesgos y comprobaste el resultado?"],\
"Расскажите о практической ситуации, в которой вы применяли требование «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Describe una situación real en la que cumpliste este requisito: ",["skill"],". ¿Cómo decidiste qué hacer, gestionaste los riesgos y comprobaste el resultado?"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} {role}":[["count","plural",{"one":["#"," oferta nueva"],"other":["#"," ofertas nuevas"]}]," de ",["role"]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашей роли":[["count","plural",{"one":["#"," oferta nueva"],"other":["#"," ofertas nuevas"]}]," para tu puesto"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашим ролям":[["count","plural",{"one":["#"," oferta nueva"],"other":["#"," ofertas nuevas"]}]," para tus puestos"],\
"{source}, курс ЦБ на {date}":[["source"],", tipo de cambio del ",["date"]],\
"в год":["al año"],\
"в месяц":["al mes"],\
"в час":["por hora"],\
"Вилка вакансии {range}, {source}, {date}":["Rango salarial de la oferta ",["range"],", ",["source"],", ",["date"]],\
"до {amount}":["hasta ",["amount"]],\
"от {amount}":["desde ",["amount"]],\
". Верно?":[". ¿Es correcto?"],\
". Хотите сменить профессию?":[". ¿Quieres cambiar de profesión?"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} за неделю, раньше {earlier}":[["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," esta semana, ",["earlier"]," antes"],\
"За 3 недели сохранили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} этого направления":["Guardaste ",["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]," de este ámbito en 3 semanas"],\
"начали искать работу":["empezado a buscar trabajo"],\
"Откликнулись на {count} из них":["Te postulaste a ",["count"]," de ellas"],\
"Отправили сами, не автооткликами":["Las enviaste tú, sin candidaturas automáticas"],\
"Похоже, вы ":["Parece que has "],\
"Пропустили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} с причиной «не та роль»":["Descartaste ",["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]," por «puesto equivocado»"],\
"Смотрите вакансии по направлению ":["Estás viendo ofertas de "],\
"База данных":["Base de datos"],\
"Балансировщик":["Balanceador de carga"],\
"Воркер":["Worker"],\
"Клиент":["Cliente"],\
"Кэш":["Caché"],\
"Мониторинг":["Monitorización"],\
"Очередь":["Cola"],\
"Поисковый индекс":["Índice de búsqueda"],\
"Сервис":["Servicio"],\
"Сервис {name}":["Servicio ",["name"]],\
"Хранилище":["Almacenamiento"],\
"Шлюз API":["API gateway"],\
"Используйте стек из вакансии: {stack}.":["Usa el stack de la oferta: ",["stack"],"."],\
"Компоненты: {components}.":["Componentes: ",["components"],"."],\
"Компромисс: {tradeoff}.":["Equilibrio entre alternativas: ",["tradeoff"],"."],\
"Контроль: показатели и риски; {operations}.":["Control: indicadores y riesgos; ",["operations"],"."],\
"Начните с вопросов о нагрузке: {requirements}.":["Empieza por preguntas sobre la carga: ",["requirements"],"."],\
"Начните с вопросов: {requirements}.":["Empieza por preguntas: ",["requirements"],"."],\
"Начните с целей и ограничений.":["Empieza por los objetivos y las limitaciones."],\
"Предложите {service} для «{vacancy}» в «{company}»: {scope}.":["Propón ",["service"]," para el puesto «",["vacancy"],"» en ",["company"],": ",["scope"],"."],\
"Предложите {service} для «{vacancy}»: {scope}.":["Propón ",["service"]," para el puesto «",["vacancy"],"»: ",["scope"],"."],\
"Решение по этапам: {components}.":["Solución por etapas: ",["components"],"."],\
"Спроектируйте {service} для «{vacancy}» в «{company}»: {scope}.":["Diseña ",["service"]," para el puesto «",["vacancy"],"» en ",["company"],": ",["scope"],"."],\
"Спроектируйте {service} для «{vacancy}»: {scope}.":["Diseña ",["service"]," para el puesto «",["vacancy"],"»: ",["scope"],"."],\
"Требования: {requirements}; нагрузка и SLO по задержке фиксирую до выбора решения.":["Requisitos: ",["requirements"],"; fijo la carga y el SLO de latencia antes de elegir una solución."],\
"Цели и ограничения: {requirements}.":["Objetivos y limitaciones: ",["requirements"],"."],\
"Эксплуатация: мониторинг, метрики и алерты на ошибки; {operations}.":["Operación: monitorización, métricas y alertas de errores; ",["operations"],"."],\
"API заказов, база с журналом статусов, очередь событий для оплаты и склада":["una API de pedidos, una base de datos con un registro de estados, una cola de eventos para el pago y el almacén"],\
"API приёма платежа, журнал операций в базе, очередь событий для банка и сверки":["una API de pagos, un registro de operaciones en la base de datos, una cola de eventos para el banco y la conciliación"],\
"API приёма, очередь по каналам, воркеры отправки, таблица статусов доставки":["una API de recepción, una cola por canal, workers de envío, una tabla de estados de entrega"],\
"CI-конвейер, реестр образов, кластер Kubernetes, сбор метрик и логов":["un pipeline de CI, un registro de imágenes, un clúster de Kubernetes, recogida de métricas y logs"],\
"автоматический откат по алертам, резервный кластер, учёт ресурсов по командам":["reversión automática ante alertas, un clúster de respaldo, consumo de recursos contabilizado por equipo"],\
"Авторизация и версии API":["Autorización y versiones de la API"],\
"Ассистент на LLM по базе знаний компании":["Asistente con LLM sobre la base de conocimiento de la empresa"],\
"ассистента на LLM по базе знаний компании":["un asistente con LLM sobre la base de conocimiento de la empresa"],\
"большая модель точнее, но дороже и медленнее; простые вопросы отдаю малой модели":["un modelo grande es más preciso pero más lento y caro, así que las preguntas sencillas van a uno pequeño"],\
"Быстрая витрина в пики распродаж":["Un escaparate rápido en los picos de rebajas"],\
"Быстрый откат неудачной версии":["Reversión rápida de una versión defectuosa"],\
"Быстрый первый экран на слабой сети":["Una primera pantalla rápida con red débil"],\
"быстрый первый экран, работа без сети и синхронизация изменений":["una primera pantalla rápida, trabajo sin conexión y sincronización de cambios"],\
"витрина читает из кэша и может показать старый остаток; при заказе остаток проверяется в базе":["el escaparate lee de la caché y puede mostrar existencias antiguas, así que al hacer un pedido las existencias se comprueban en la base de datos"],\
"Возвраты и сверка с банком":["Reembolsos y conciliación con el banco"],\
"Выбор решения при нехватке данных и времени":["Elegir una solución cuando faltan datos y tiempo"],\
"выбрал сначала то, без чего результата не будет; альтернатива полнее, но не успеть к сроку":["elegí empezar por lo que condiciona el resultado; la alternativa es más completa pero no llegaría al plazo"],\
"Выкат без простоя для десятков сервисов":["Lanzamientos sin interrupciones para decenas de servicios"],\
"выкат десятков сервисов без простоя, наблюдаемость и откат":["lanzamientos sin interrupciones para decenas de servicios, observabilidad y reversión"],\
"Выкат обновлений и мониторинг ошибок у клиентов":["Despliegue de actualizaciones y monitorización de errores en los clientes"],\
"Главная задача роли: план на первый месяц":["La tarea principal del puesto: un plan para el primer mes"],\
"диагностика, приоритеты, роли и зоны ответственности, план по этапам":["un diagnóstico, prioridades, roles y responsabilidades, un plan por etapas"],\
"Допустимая задержка доставки":["Retraso de entrega aceptable"],\
"Допустимая задержка отчётов":["Retraso aceptable de los informes"],\
"доставка «хотя бы один раз» плюс ключ дедупликации вместо дорогой «ровно один раз»":["entrega «al menos una vez» más una clave de deduplicación en lugar de la costosa entrega «exactamente una vez»"],\
"Доставка push, email и SMS":["Envío de push, correo y SMS"],\
"доставка push, email и SMS с повторной отправкой и защитой от дублей":["envío de push, correo y SMS con reintentos y protección contra duplicados"],\
"Доставка сообщений в реальном времени":["Entrega de mensajes en tiempo real"],\
"ежечасная пакетная загрузка дешевле потоковой; поток только для витрин, где важны минуты":["la carga por lotes cada hora es más barata que el flujo continuo, así que solo uso flujo en los data marts donde importan los minutos"],\
"загрузка и разбиение документов, векторный индекс, сервис ответов с моделью, журнал оценок":["carga y división de documentos, un índice vectorial, un servicio de respuestas con el modelo, un registro de valoraciones"],\
"Загрузка из десятков источников":["Carga desde decenas de fuentes"],\
"загрузка из источников, витрины для аналитиков и данные для моделей":["carga desde las fuentes, data marts para analistas y datos para modelos"],\
"Загрузка фидов продавцов с повторами":["Carga de feeds de vendedores con reintentos"],\
"Задержка и стоимость вызовов модели":["Latencia y coste de las llamadas al modelo"],\
"заказов в секунду в пике, допустимая задержка, какие сервисы рядом":["pedidos por segundo en el pico, latencia aceptable, servicios vecinos"],\
"заказов в час, число курьеров, как часто обновляются координаты":["pedidos por hora, número de repartidores, frecuencia de actualización de las coordenadas"],\
"Защита от дублей при повторной отправке":["Protección contra duplicados al reenviar"],\
"Изоляция команд и стоимость ресурсов":["Aislamiento de equipos y coste de recursos"],\
"индекс отстаёт от базы на секунды, зато запросы не нагружают основную базу":["el índice va unos segundos por detrás de la base de datos, pero las consultas no cargan la base de datos principal"],\
"индексатор из очереди изменений, поисковый индекс, API запросов с кэшем популярных":["un indexador alimentado por una cola de cambios, un índice de búsqueda, una API de consultas con caché de las más populares"],\
"История и доставка после переподключения":["Historial y entrega tras reconectarse"],\
"Как быстро изменения видны в поиске":["Con qué rapidez se ven los cambios en la búsqueda"],\
"Как проверить качество и что делать при сбое":["Cómo comprobar la calidad y qué hacer ante un fallo"],\
"карточки товаров, цены и остатки продавцов, быстрый показ покупателям":["fichas de producto, precios y existencias de los vendedores, visualización rápida para los compradores"],\
"Карточки, цены и остатки продавцов":["Fichas de producto, precios y existencias de los vendedores"],\
"каталог товаров маркетплейса":["un catálogo de productos de un marketplace"],\
"Каталог товаров маркетплейса":["Catálogo de productos de un marketplace"],\
"Качество и полнота данных":["Calidad e integridad de los datos"],\
"Качество ответов: оценка и защита от выдумок":["Calidad de las respuestas: evaluación y protección contra invenciones"],\
"клиент с локальным хранилищем, API синхронизации, CDN для статики, сбор ошибок":["un cliente con almacenamiento local, una API de sincronización, una CDN para los archivos estáticos, recogida de errores"],\
"клиентское приложение с офлайн-режимом":["una aplicación cliente con modo sin conexión"],\
"Клиентское приложение с офлайн-режимом":["Aplicación cliente con modo sin conexión"],\
"конвейер аналитических данных":["un pipeline de datos analíticos"],\
"Конвейер аналитических данных":["Pipeline de datos analíticos"],\
"коннекторы к источникам, сырой слой, преобразования, витрины и каталог данных":["conectores a las fuentes, una capa en bruto, transformaciones, data marts y un catálogo de datos"],\
"Конфликты правок с разных устройств":["Conflictos de ediciones entre dispositivos"],\
"Кто клиенты и какие операции самые частые":["Quiénes son los clientes y qué operaciones son las más frecuentes"],\
"кто клиенты, какие операции чаще всего, объём данных":["quiénes son los clientes, qué operaciones son las más frecuentes, volumen de datos"],\
"Кэш для частых чтений без устаревших данных":["Una caché para lecturas frecuentes sin datos obsoletos"],\
"кэш ускоряет чтение, но данные в нём могут отставать; для изменений читаю из базы":["la caché acelera las lecturas pero sus datos pueden ir con retraso, así que para los cambios leo de la base de datos"],\
"личные и групповые чаты, доставка в реальном времени и история":["chats directos y de grupo, entrega en tiempo real e historial"],\
"масштабирование чтения репликами, повтор загрузки фидов продавцов":["escalado de lecturas con réplicas, reintentos en la carga de feeds de vendedores"],\
"Метрики успеха для бизнеса":["Métricas de éxito que importan al negocio"],\
"Миллионы постоянных соединений":["Millones de conexiones persistentes"],\
"Наблюдаемость: метрики, логи, алерты":["Observabilidad: métricas, logs, alertas"],\
"набор контрольных вопросов для регресса, лимиты расходов, запасная модель при отказе":["un conjunto de preguntas de control para regresión, límites de gasto, un modelo de respaldo para los fallos"],\
"Нагрузка запросов без давления на основную базу":["Carga de consultas sin presionar la base de datos principal"],\
"назначение «почти лучшего» курьера за секунды вместо точной оптимизации за минуты":["asignar un repartidor casi óptimo en segundos en lugar de una optimización exacta en minutos"],\
"Назначение курьера за секунды":["Asignar repartidor en segundos"],\
"назначение курьера, статусы заказа и время прибытия для клиента":["asignación de repartidor, estados del pedido y hora de llegada para el cliente"],\
"новые сервисы рядом со старой системой, шлюз для переключения трафика, общая очередь событий":["servicios nuevos junto al sistema antiguo, un gateway para cambiar el tráfico, una cola de eventos compartida"],\
"нужен результат к сроку, а данных, времени и помощи смежных коллег мало":["hay que entregar un resultado en una fecha, con pocos datos, poco tiempo y poca ayuda de otros equipos"],\
"объём данных в сутки, число источников, допустимая задержка витрин":["volumen de datos al día, número de fuentes, retraso aceptable de los data marts"],\
"объём индекса, запросов в секунду, как быстро изменения видны в поиске":["tamaño del índice, consultas por segundo, con qué rapidez se ven los cambios en la búsqueda"],\
"одновременных подключений, сообщений в секунду, срок хранения истории":["conexiones simultáneas, mensajes por segundo, cuánto tiempo se conserva el historial"],\
"основной API продукта":["la API principal del producto"],\
"Основной API продукта":["La API principal del producto"],\
"Остаток при заказе без продажи лишнего":["Comprobar existencias al pedir sin vender de más"],\
"ответы сотрудникам по внутренним документам со ссылками на источники":["respuestas a los empleados a partir de documentos internos, con enlaces a las fuentes"],\
"Отказ канала и очередь ошибок":["Fallo de un canal y cola de errores"],\
"Отказоустойчивость в пиковые часы":["Tolerancia a fallos en horas punta"],\
"пакетная загрузка дешевле потоковой, но отчёты отстают; выбор по допустимой задержке":["la carga por lotes es más barata que el flujo continuo pero los informes van con retraso, así que decide el retraso aceptable"],\
"Переиндексация без простоя":["Reindexación sin interrupciones"],\
"переиндексация без простоя через второй индекс, резервная реплика":["reindexación sin interrupciones mediante un segundo índice, una réplica de respaldo"],\
"переключение трафика по долям, мониторинг ошибок на каждом шаге, план отката":["cambio de tráfico por porcentajes, monitorización de errores en cada paso, un plan de reversión"],\
"перенос ключевой системы на новую архитектуру":["la migración de un sistema clave a una nueva arquitectura"],\
"Перенос ключевой системы на новую архитектуру":["Migración de un sistema clave a una nueva arquitectura"],\
"перенос по частям дольше, чем замена целиком, но каждый шаг можно откатить":["migrar por partes lleva más tiempo que reemplazarlo todo de golpe, pero cada paso se puede revertir"],\
"Перестроить работу направления за 90 дней":["Reorganizar el trabajo de un área en 90 días"],\
"Переход без остановки продукта":["Migración sin detener el producto"],\
"переход без остановки продукта силами нескольких команд":["una migración hecha por varios equipos sin detener el producto"],\
"план перестройки работы направления на 90 дней":["un plan de 90 días para reorganizar el trabajo del área"],\
"план работы по главной задаче роли на первый месяц":["un plan de primer mes para la tarea principal del puesto"],\
"Платформа выката сервисов для команд":["Plataforma de despliegue de servicios para equipos"],\
"Платформа данных для отчётов и моделей":["Plataforma de datos para informes y modelos"],\
"платформу выката сервисов для команд разработки":["una plataforma de despliegue de servicios para equipos de desarrollo"],\
"платформу данных для отчётов и моделей":["una plataforma de datos para informes y modelos"],\
"повтор вызова банка с идемпотентным ключом, ежедневная сверка, резерв базы":["reintentos de la llamada al banco con clave de idempotencia, conciliación diaria, copia de seguridad de la base de datos"],\
"повтор доставки после переподключения, резервные копии истории":["reintentos de entrega tras reconectarse, copias de seguridad del historial"],\
"повтор загрузки по партициям, контроль полноты данных, резерв хранилища":["reintentos de carga por partición, comprobaciones de integridad de los datos, copia de seguridad del almacén"],\
"повтор запросов с идемпотентным ключом, резервная копия базы":["reintentos de solicitudes con clave de idempotencia, copia de seguridad de la base de datos"],\
"повтор назначения при отказе курьера, резервный ручной режим диспетчера":["reasignación cuando un repartidor rechaza el pedido, un modo manual del despachador como respaldo"],\
"повтор с паузой при отказе канала, отдельная очередь для ошибок":["reintentos con pausa cuando falla un canal, una cola aparte para los errores"],\
"повтор событий с идемпотентным ключом, мониторинг очереди, резерв базы":["reintentos de eventos con clave de idempotencia, monitorización de la cola, copia de seguridad de la base de datos"],\
"Повторы запросов и резервная копия базы":["Reintentos de solicitudes y copia de seguridad de la base de datos"],\
"Повторы запросов к банку и идемпотентность":["Reintentos de solicitudes al banco e idempotencia"],\
"Повторы и отказ соседнего сервиса":["Reintentos y fallos de un servicio vecino"],\
"Поиск по документам (RAG) и свежесть индекса":["Búsqueda en documentos (RAG) y actualidad del índice"],\
"показатели раз в неделю, риски с владельцами, запасной план и точки пересмотра":["indicadores semanales, riesgos con responsables, un plan de respaldo y puntos de revisión"],\
"Показатели, риски и что делать, если план не сработал":["Indicadores, riesgos y qué hacer si el plan falla"],\
"Полнота данных и повторная загрузка":["Integridad de los datos y recarga"],\
"Полнотекстовый поиск с фильтрами":["Búsqueda de texto completo con filtros"],\
"полнотекстовый поиск с фильтрами и свежими данными":["búsqueda de texto completo con filtros y datos recientes"],\
"Порядок переноса и точки отката":["Orden de migración y puntos de reversión"],\
"Порядок сообщений внутри чата":["Orden de los mensajes dentro de un chat"],\
"порядок сообщений гарантирую внутри чата, а не глобально, — так проще масштабировать":["garantizo el orden de los mensajes dentro de cada chat, no de forma global, porque así es más fácil escalar"],\
"постепенный выкат версий, сбор ошибок и метрик скорости у клиентов":["despliegue gradual de versiones, métricas de errores y de velocidad recogidas de los clientes"],\
"постепенный выкат на часть трафика медленнее, зато ошибка затрагивает немногих":["un despliegue gradual sobre parte del tráfico es más lento, pero un error afecta a pocos"],\
"Поток координат курьеров":["El flujo de coordenadas de los repartidores"],\
"Права доступа и стоимость хранения":["Permisos de acceso y coste de almacenamiento"],\
"Права доступа к документам и защита данных":["Permisos de acceso a los documentos y protección de datos"],\
"правки пишу локально и отправляю позже — интерфейс быстрый, но нужна обработка конфликтов":["guardo las ediciones en local y las envío después; la interfaz sigue rápida, pero hay que gestionar los conflictos"],\
"Приём оплаты без двойного списания":["Cobrar sin cargos duplicados"],\
"приём оплаты, возвраты и сверка с банком без двойного списания":["cobros, reembolsos y conciliación con el banco sin cargos duplicados"],\
"приём событий в очередь, потоковая обработка, колоночное хранилище, слой отчётов":["recepción de eventos en una cola, procesamiento en flujo, almacenamiento en columnas, una capa de informes"],\
"Приоритеты при ограниченном бюджете":["Prioridades con un presupuesto limitado"],\
"проверка показателей на каждом этапе, риски и запасной план":["comprobación de indicadores en cada etapa, riesgos y un plan de respaldo"],\
"проверки качества на каждом шаге, повтор загрузки партиций, резерв хранилища":["comprobaciones de calidad en cada paso, recargas de particiones, copia de seguridad del almacén"],\
"Работа без сети и синхронизация":["Trabajo sin conexión y sincronización"],\
"Работа нескольких команд над общими сервисами":["Varios equipos trabajando en servicios compartidos"],\
"Роли, ответственность и работа со смежными командами":["Roles, responsabilidades y trabajo con equipos vecinos"],\
"Ручной режим диспетчера при сбое":["Modo manual del despachador durante un fallo"],\
"Сбор событий из всех продуктов":["Recoger eventos de todos los productos"],\
"сбор событий из продуктов, обработка и отчёты для бизнеса":["recoger eventos de los productos, procesarlos y generar informes para el negocio"],\
"Свежесть витрин для бизнеса":["Actualidad de los data marts para el negocio"],\
"Связь с оплатой и складом через события":["Enlace con el pago y el almacén mediante eventos"],\
"сервис доставки заказов":["un servicio de entrega de pedidos"],\
"Сервис доставки заказов":["Servicio de entrega de pedidos"],\
"сервис заказов под высокой нагрузкой":["un servicio de pedidos de alta carga"],\
"Сервис заказов под высокой нагрузкой":["Servicio de pedidos de alta carga"],\
"сервис заказов, сервис назначения, приём координат через очередь, кэш позиций":["un servicio de pedidos, un servicio de asignación, recepción de coordenadas mediante una cola, una caché de posiciones"],\
"сервис карточек, сервис цен и остатков, очередь изменений, кэш для витрины":["un servicio de fichas, un servicio de precios y existencias, una cola de cambios, una caché para el escaparate"],\
"сервис платежей":["un servicio de pagos"],\
"Сервис платежей":["Servicio de pagos"],\
"сервис поиска":["un servicio de búsqueda"],\
"Сервис поиска":["Servicio de búsqueda"],\
"сервис уведомлений":["un servicio de notificaciones"],\
"Сервис уведомлений":["Servicio de notificaciones"],\
"сервис чатов":["un servicio de chat"],\
"Сервис чатов":["Servicio de chat"],\
"склад и оплата получают события асинхронно — быстрее ответ, но нужна сверка":["el almacén y el pago reciben los eventos de forma asíncrona; las respuestas son más rápidas, pero hace falta conciliación"],\
"сколько документов и пользователей, допустимая задержка ответа, бюджет на вызовы модели":["cuántos documentos y usuarios, latencia de respuesta aceptable, presupuesto para las llamadas al modelo"],\
"сколько команд и сервисов, нагрузка, сроки и допустимый риск простоя":["cuántos equipos y servicios, carga, plazos y riesgo aceptable de interrupción"],\
"сколько команд и сервисов, частота выкатов, допустимое время простоя":["cuántos equipos y servicios, frecuencia de lanzamientos, interrupción aceptable"],\
"сколько пользователей и устройств, какая сеть, допустимое время первого экрана":["cuántos usuarios y dispositivos, qué red, tiempo aceptable hasta la primera pantalla"],\
"сколько сообщений в сутки, допустимая задержка доставки, каналы":["mensajes al día, retraso de entrega aceptable, canales"],\
"сначала одно-два изменения с быстрым результатом, остальное позже — почему: команда одна":["elegí primero uno o dos cambios con resultado rápido y el resto después, porque solo hay un equipo"],\
"событий в сутки, допустимая задержка отчётов, срок хранения":["eventos al día, retraso aceptable de los informes, plazo de conservación"],\
"создание и статусы заказов, оплата и уведомления без потерь":["creación y estados de los pedidos, pago y notificaciones sin pérdidas"],\
"сроки срываются, показатели ниже плана, а бюджет и состав команды ограничены":["los plazos se incumplen, los resultados están por debajo del plan y el presupuesto y la plantilla son limitados"],\
"Статусы заказа без потерь и дублей":["Estados del pedido sin pérdidas ni duplicados"],\
"Статусы заказа и время прибытия":["Estados del pedido y hora de llegada"],\
"Стоимость хранения и срок хранения":["Coste y plazo de almacenamiento"],\
"строгая согласованность журнала важнее скорости; уведомления клиенту идут асинхронно":["la consistencia estricta del registro importa más que la velocidad; las notificaciones al cliente salen de forma asíncrona"],\
"Тысячи заказов в секунду в пиках":["Miles de pedidos por segundo en los picos"],\
"цели собственника, сроки, бюджет, состав команды и ограничения":["los objetivos del propietario, los plazos, el presupuesto, el equipo y las limitaciones"],\
"цель, срок, ограничения и признак готового результата":["el objetivo, el plazo, las limitaciones y cómo es un resultado terminado"],\
"число платежей в секунду, пиковые часы, срок сверки с банком":["pagos por segundo, horas punta, plazo de conciliación con el banco"],\
"число товаров и продавцов, частота смены цен, пики распродаж":["número de productos y de vendedores, frecuencia de cambio de precios, picos de rebajas"],\
"чтение и запись данных клиентами, авторизация и версии API":["lecturas y escrituras de los clientes, autorización y versiones de la API"],\
"Что выяснить в первые недели и у кого":["Qué averiguar las primeras semanas y con quién"],\
"Что уточнить до начала работы":["Qué aclarar antes de empezar"],\
"шлюз постоянных соединений, сервис сообщений, очередь доставки, хранилище истории":["un gateway de conexiones persistentes, un servicio de mensajes, una cola de entrega, un almacén de historial"],\
"шлюз с авторизацией, сервис бизнес-логики, база данных и кэш для частых чтений":["un gateway con autorización, un servicio de lógica de negocio, una base de datos y una caché para lecturas frecuentes"],\
"Этапы и порядок действий":["Etapas y orden del trabajo"],\
"этапы работы, ответственность участников, порядок согласований":["etapas del trabajo, quién responde de qué, el orden de las aprobaciones"],\
"{company} — {days, plural, one {# день} few {# дня} many {# дней} other {# дня}} тишины":[["company"],": ",["days","plural",{"one":["#"," día"],"other":["#"," días"]}]," sin respuesta"],\
"{count, plural, one {# вакансия закрылась} few {# вакансии закрылись} many {# вакансий закрылись} other {# вакансии закрылись}} без ответа":[["count","plural",{"one":["#"," oferta cerrada"],"other":["#"," ofertas cerradas"]}]," sin respuesta"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}}":[["count","plural",{"one":["#"," oferta nueva"],"other":["#"," ofertas nuevas"]}]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по роли {role}":[["count","plural",{"one":["#"," oferta nueva"],"other":["#"," ofertas nuevas"]}]," de ",["role"]],\
"{count, plural, one {# событие от компаний} few {# события от компаний} many {# событий от компаний} other {# события от компаний}}":[["count","plural",{"one":["#"," novedad"],"other":["#"," novedades"]}]," de empresas"],\
"Вакансия":["Oferta"],\
"ответа нет {days, plural, one {# день} few {# дня} many {# дней} other {# дня}}":["sin respuesta desde hace ",["days","plural",{"one":["#"," día"],"other":["#"," días"]}]],\
"Письмо одобрено, ничего не отправлено":["Carta aprobada, aún no se ha enviado nada"],\
"сам не опубликуется":["no se publicará sola"],\
"черновик":["borrador"],\
"Рабочая задача":["Tarea práctica"],\
"Управленческий кейс":["Caso de gestión"],\
"География поиска кампании":["Zona de búsqueda de la campaña"],\
"Местоположение: {location}":["Ubicación: ",["location"]],\
"работа на месте: {cities}":["trabajo presencial: ",["cities"]],\
"работа только из страны {country} («{phrase}»)":["trabajo solo desde ",["country"]," («",["phrase"],"»)"],\
"{left} или {right}":[["left"]," o ",["right"]],\
"Высшее образование":["Educación superior"],\
"Гибридный формат":["Formato híbrido"],\
"Лицензия или допуск":["Licencia o habilitación"],\
"Опыт от {years, plural, =1 {# года} other {# лет}}":[["years","plural",{"one":["Experiencia desde ","#"," año"],"other":["Experiencia desde ","#"," años"]}]],\
"Право на работу":["Permiso de trabajo"],\
"Работа в офисе":["Trabajo presencial"],\
"Удалённая работа":["Trabajo remoto"],\
"ещё {rest}":[["rest"]," más"],\
"родной":["nativo"],\
"Все уведомления":["Todas las notificaciones"],\
"Откройте уведомление в аккаунте":["Abre la notificación en tu cuenta"],\
"Отписаться от необязательных писем":["Darte de baja de los correos opcionales"],\
"Уведомление в OpenQareer":["Nueva notificación en OpenQareer"],\
"Уведомления OpenQareer за день":["Tus notificaciones de OpenQareer del día"],\
"Уведомления OpenQareer за неделю":["Tus notificaciones de OpenQareer de la semana"],\
"«{role}»":[["role"]],\
"добавил в профиль найденное о вас в сети":["añadió a tu perfil lo que encontramos sobre ti en internet"],\
"отправил отклик на вакансию {name}":["envió tu candidatura a la oferta ",["name"]],\
"подготовил письмо на вакансию {name}":["preparó una carta para la oferta ",["name"]],\
"прочитал ваше резюме":["leyó tu currículum"],\
"прочитал профиль LinkedIn":["leyó tu perfil de LinkedIn"],\
"собрал резюме под вакансию {name}":["adaptó tu currículum a la oferta ",["name"]],\
"Для этой команды нет правки профиля.":["Este comando no tiene ningún cambio de perfil."],\
"Правка уже откатана.":["Este cambio ya se deshizo."],\
"Профиль изменился после подготовки. Обновите предложение перед повтором.":["Tu perfil cambió después de preparar la propuesta. Actualiza la propuesta antes de repetir."],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["count","plural",{"one":["#"," cambio"],"other":["#"," cambios"]}]],\
"Изменение не найдено.":["No se encontró el cambio."],\
"Рассказ об опыте":["Relato de tu experiencia"],\
"С тех пор это место изменилось. Вернуть прежнее значение нельзя.":["Esta entrada ha cambiado desde entonces, así que no se puede restaurar el valor anterior."],\
"Эта правка сейчас действует: возвращать нечего.":["Este cambio ya está en vigor. No hay nada que restaurar."],\
"Это изменение уже возвращено.":["Este cambio ya se deshizo."],\
"Искать имя и город «{city}»":["Buscar por nombre y ciudad: ",["city"]],\
"Искать имя и работодателя «{employer}»":["Buscar por nombre y empresa: ",["employer"]],\
"Искать открытые профили по имени «{fullName}»":["Buscar perfiles públicos por nombre: ",["fullName"]],\
"Проверить архив публичной страницы {link}":["Comprobar el archivo de la página pública ",["link"]],\
"Проверить открытые профили под ником «{username}»":["Comprobar perfiles públicos con el nombre de usuario ",["username"]],\
"Проверить утечки по почте (нужно согласие)":["Comprobar filtraciones del correo (requiere tu consentimiento)"],\
"Проверить утечки по почте {email} (нужно согласие)":["Comprobar filtraciones del correo ",["email"]," (requiere tu consentimiento)"],\
"Выберите хотя бы один пункт плана проверки.":["Elige al menos un punto para comprobar."],\
"Для запуска цифрового следа требуется утверждённое согласие кандидата.":["Necesitamos tu consentimiento para comprobar tu huella digital."],\
"План проверки изменился. Обновите страницу.":["La lista de comprobaciones ha cambiado. Actualiza la página."],\
"Запроса на удаление нет.":["No hay ninguna solicitud de eliminación."],\
"Нужны права администратора.":["Se necesitan permisos de administrador."],\
"Удаление данных запрашивает только сам владелец аккаунта.":["Solo el titular de la cuenta puede solicitar la eliminación de datos."],\
"Запись дневника не найдена.":["No pudimos encontrar esta entrada del diario."],\
"Войдите на сайте.":["Inicia sesión en el sitio web."],\
"Начните вход в приложении заново.":["Vuelve a empezar el inicio de sesión en la aplicación."],\
"Не удалось войти. Попробуйте ещё раз.":["No se pudo iniciar sesión. Inténtalo de nuevo."],\
"Переписка не прочиталась.":["No se pudieron leer los mensajes."],\
"Отклик не найден.":["No se encontró la candidatura."],\
"Отправленный отклик не удаляется. Его можно убрать в архив.":["Una candidatura enviada no se elimina. Puede moverla al archivo."],\
"Интервью не найдено.":["No se encontró la entrevista."],\
"Заметка не найдена.":["No se encontró la nota."],\
"Для следующего шага нужен текст":["Escribe el texto del siguiente paso"],\
"Для смены статуса нужен статус":["Elige un estado"],\
"Количество записей изменилось после предпросмотра":["El número de elementos cambió después de la vista previa"],\
"Метка не найдена.":["No se encontró la etiqueta."],\
"Период задан в обратном порядке":["La fecha de fin es anterior a la de inicio"],\
"Список компаний временно недоступен.":["La lista de empresas no está disponible por ahora."],\
"Очередь изменилась. Обновите экран и попробуйте ещё раз.":["Tu lista ha cambiado. Actualiza la página e inténtalo de nuevo."],\
"Для отклика от вашего имени нужно ваше согласие.":["Necesitamos tu consentimiento para postularnos en tu nombre."],\
"Некорректный запрос.":["Hay algún problema con esta solicitud."],\
"Отклик уже отправлен.":["Esta candidatura ya se ha enviado."],\
"Результат отклика не записался.":["No pudimos guardar el resultado de esta candidatura."],\
"Согласие по отклику не записалось.":["No pudimos guardar tu consentimiento para esta candidatura."],\
"Такая запись уже есть.":["Este registro ya existe."],\
"Такой записи нет.":["No pudimos encontrar este registro."],\
"К отклику приложено другое резюме. Откройте шаг «Резюме» ещё раз.":["Esta candidatura tiene adjunto otro currículum. Abre de nuevo el paso «Currículum»."],\
"Не удалось собрать файл. Попробуйте ещё раз.":["No se pudo crear el archivo. Inténtalo de nuevo."],\
"Профиль изменился, проверьте новое резюме":["Tu perfil ha cambiado, revisa el nuevo currículum"],\
"Сначала одобрите резюме":["Aprueba primero el currículum"],\
"Данные аккаунта изменились. Запросите новый код.":["Los datos de tu cuenta han cambiado. Solicita un código nuevo."],\
"Код не подошёл.":["Ese código no funcionó."],\
"Неверный логин или пароль.":["Correo, usuario o contraseña incorrectos."],\
"Некорректный идентификатор сессии.":["ID de sesión no válido."],\
"Нельзя завершить сессию, с которой вы сейчас работаете.":["No puedes cerrar la sesión que estás usando ahora."],\
"Нет ожидающей проверки смены адреса.":["No hay ningún cambio de correo pendiente de confirmación."],\
"Нужна действующая сессия.":["Inicia sesión para continuar."],\
"Проверьте заполненные поля.":["Revisa los campos marcados."],\
"Сессия не найдена.":["No se encontró la sesión."],\
"Слишком много запросов. Повторите действие через {seconds} с.":["Demasiadas solicitudes. Inténtalo de nuevo dentro de ",["seconds"]," s."],\
"Слишком много попыток. Попробуйте через 15 минут.":["Demasiados intentos. Inténtalo de nuevo dentro de 15 minutos."],\
"Слишком много регистраций из вашей сети. Пожалуйста, подождите или обратитесь в поддержку.":["Demasiados registros desde tu red. Espera o contacta con soporte."],\
"Слишком много регистраций из вашей сети. Попробуйте через {seconds} с.":["Demasiados registros desde tu red. Inténtalo de nuevo dentro de ",["seconds"]," s."],\
"Смена адреса временно недоступна.":["El cambio de dirección no está disponible por el momento."],\
"Ссылка недействительна. Запросите новую.":["Este enlace ya no es válido. Solicita uno nuevo."],\
"Текущий пароль указан неверно.":["La contraseña actual no es correcta."],\
"Этот email уже связан с другим аккаунтом.":["Este correo ya está vinculado a otra cuenta."],\
"Проверьте роли, совпадение и площадки.":["Revisa los puestos, la compatibilidad y los portales de empleo."],\
"Исход отклика не записался.":["No se registró el resultado de la candidatura."],\
"Исход отклика уже записан.":["El resultado de esta candidatura ya está guardado."],\
"Неверный запрос.":["Solicitud no válida."],\
"Отклик на эту вакансию уже отправляется.":["Ya se está enviando una candidatura a esta oferta."],\
"Отклик не подтверждён":["Candidatura sin confirmar"],\
"Отклик отправлен":["Candidatura enviada"],\
"Настройка не сохранилась.":["No se guardó el ajuste."],\
"реестр компаний":["registro de empresas"],\
"добавлено вами":["añadido por ti"],\
"Знаком с участником платформы — тот согласен представлять кандидатов":["Conoce a un miembro de la plataforma que acepta presentar candidatos"],\
"импорт контактов LinkedIn":["importación de contactos de LinkedIn"],\
"импорт контактов LinkedIn, {date}":["importación de contactos de LinkedIn, ",["date"]],\
"Компания не найдена в текущей подборке.":["Esta empresa no está en tus ofertas recomendadas actuales."],\
"Проверьте параметры списка людей.":["Revisa los ajustes de la lista de personas."],\
"Рекрутер вакансии «{title}»":["Reclutador de la oferta «",["title"],"»"],\
"Проверьте параметры списка компаний.":["Revisa los ajustes de la lista de empresas."],\
"Неверные параметры списка связей.":["La solicitud de la lista de contactos no es válida."],\
"Неверные параметры сообщения.":["Hay algún problema con la solicitud del mensaje."],\
"Нужен контакт.":["Elige un contacto."],\
"Нужна вакансия.":["Elige una oferta."],\
"Отметку уже нельзя отменить.":["Ya es tarde para deshacer esto."],\
"Получатель не найден.":["No pudimos encontrar a este destinatario."],\
"Сначала одобрите сообщение.":["Primero aprueba el mensaje."],\
"Сообщение не найдено.":["No pudimos encontrar este mensaje."],\
"Сообщение уже отмечено отправленным.":["Este mensaje ya está marcado como enviado."],\
"Текст сообщения пуст или слишком длинный.":["El mensaje está vacío o es demasiado largo."],\
"Вариант уже собирается.":["Ya se está escribiendo una versión nueva."],\
"Проверьте пожелание.":["Revisa tu petición."],\
"Контакт не найден.":["No se encontró el contacto."],\
"Неверные параметры списка контактов.":["Los ajustes de la lista de contactos no son válidos."],\
"Неверный статус контакта.":["El estado del contacto no es válido."],\
"Настройка временно недоступна.":["Este ajuste no está disponible por ahora."],\
"Проверьте настройку уведомлений.":["Revisa el ajuste de notificaciones."],\
"Выберите от 1 до {max} разных черновиков.":["Elige de 1 a ",["max"]," borradores distintos."],\
"Не получилось сохранить черновик. Попробуйте позже.":["No se pudo guardar el borrador. Inténtalo más tarde."],\
"Нужна ссылка на пост linkedin.com или текст поста до 3000 знаков.":["Añade un enlace a una publicación de linkedin.com o el texto de la publicación (hasta 3000 caracteres)."],\
"Проверьте параметры списка.":["Revisa los ajustes de la lista."],\
"Проверьте черновик.":["Revisa el borrador."],\
"Черновик не найден.":["No se encontró el borrador."],\
"Черновик уже готовится. Дождитесь результата.":["Ya se está preparando un borrador. Espera el resultado."],\
"Этот комментарий уже в очереди или опубликован.":["Este comentario ya está en la cola o publicado."],\
"hh.ru не подключён.":["hh.ru no está conectado."],\
"Войдите в hh.ru заново.":["Vuelve a iniciar sesión en hh.ru."],\
"Запрос заполнен неверно.":["La solicitud no está bien rellenada."],\
"Исход не записался.":["El resultado no se guardó."],\
"Повторять нечего.":["No hay nada que repetir."],\
"Поднятие приостановлено.":["La subida está en pausa."],\
"Резюме можно поднимать раз в 4 часа.":["El currículum se puede subir una vez cada 4 horas."],\
"Такого резюме нет.":["Ese currículum no existe."],\
"Это задание закрыто или чужое.":["Esta tarea está cerrada o es de otra persona."],\
"В схеме слишком много связей.":["El diagrama tiene demasiadas conexiones."],\
"Вопрос не найден.":["No se encontró la pregunta."],\
"Правка не подходит к схеме.":["Este cambio no encaja con el diagrama."],\
"Проверьте запрос разбора.":["Revisa la solicitud de análisis."],\
"Проверьте правку схемы.":["Revisa tu cambio en el diagrama."],\
"Сначала ответьте на вопрос.":["Primero responde la pregunta."],\
"Схема есть только у задачи System Design.":["Solo las tareas de System Design tienen diagrama."],\
"Схемы по ответу нет: ответ слишком короткий.":["La respuesta es demasiado corta para dibujar un diagrama."],\
"Тренировка не найдена.":["No se encontró la sesión de práctica."],\
"Укажите, помог ли разбор.":["Dinos si el análisis te ayudó."],\
"Черновики LinkedIn доступны на тарифе Max.":["Los borradores de LinkedIn están disponibles en el plan Max."],\
"Проверьте параметры журнала.":["Revisa los ajustes del diario."],\
"Других вариантов больше не будет.":["No habrá más variantes."],\
"Другой вариант уже готовится.":["Ya se está preparando otra variante."],\
"Не получилось предложить другой вариант. Попробуйте ещё раз.":["No se pudo proponer otra variante. Inténtalo de nuevo."],\
"Не получилось предложить другой вариант. Попробуйте позже.":["No se pudo proponer otra variante. Inténtalo más tarde."],\
"Не те предложения для отметки.":["Estas sugerencias no se pueden marcar."],\
"Нет такого предложения.":["No existe esa sugerencia."],\
"В ближайшие месяцы нет свободного слота ритма.":["No hay ningún hueco libre en tu ritmo en los próximos meses."],\
"В очередь ставится только одобренный и ещё не опубликованный черновик.":["Solo se puede poner en la cola un borrador aprobado y aún sin publicar."],\
"Запись очереди не найдена.":["No se encontró el elemento de la cola."],\
"Запись очереди сейчас в другом состоянии.":["Este elemento de la cola está ahora en otro estado."],\
"Проверьте время или ссылку на публикацию.":["Revisa la hora o el enlace de la publicación."],\
"Проверьте параметры очереди.":["Revisa los ajustes de la cola."],\
"Проверьте ритм: посты в неделю, дни, время и пояс.":["Revisa el ritmo: publicaciones por semana, días, hora y zona horaria."],\
"Проверьте черновик и время: оно должно быть в будущем.":["Revisa el borrador y la hora: debe ser futura."],\
"Черновик уже в очереди или опубликован.":["El borrador ya está en la cola o publicado."],\
"Проверьте настройку приглашений.":["Revisa el ajuste de invitaciones."],\
"Проверьте параметры ленты уведомлений.":["Revisa los parámetros del feed de notificaciones."],\
"Уведомления временно недоступны.":["Las notificaciones no están disponibles por ahora."],\
"Оффер по этому отклику не найден.":["No encontramos una oferta de trabajo para esta candidatura."],\
"Проверьте введённые значения.":["Revisa los valores que has introducido."],\
"Вакансия не найдена.":["No se encontró la oferta."],\
"Вставьте ссылку или текст вакансии.":["Pega el enlace de la oferta o su texto."],\
"Проверка вакансии сейчас недоступна.":["Ahora no se puede comprobar una oferta."],\
"Слишком много проверок подряд. Попробуйте через несколько минут.":["Demasiadas comprobaciones seguidas. Inténtalo de nuevo en unos minutos."],\
"Языки не сохранились.":["Los idiomas no se guardaron."],\
"Проверьте запрос.":["Revisa la solicitud."],\
"роль отклика":["el puesto al que te postulaste"],\
"Вакансия снята с площадки.":["Esta oferta ya no está en el portal de empleo."],\
"Неверные параметры запроса вакансий.":["Parámetros de la consulta de ofertas no válidos."],\
"Неверные фильтры подборки для разбора.":["Los filtros de este análisis no son válidos."],\
"Неверный список вакансий для разбора.":["La lista de ofertas para analizar no es válida."],\
"В подборе уже десять ролей. Уберите одну, чтобы добавить новую.":["Tus ofertas recomendadas ya cubren diez puestos. Quita uno para añadir otro."],\
"Для действий от вашего имени требуется действующее согласие.":["Para actuar en tu nombre se necesita un consentimiento vigente."],\
"Не удалось выполнить действия. Попробуйте позже.":["No se pudieron ejecutar las acciones. Inténtalo más tarde."],\
"Некорректные параметры kill-switch.":["Los ajustes del kill-switch no son válidos."],\
"Некорректный формат пакета действий.":["El formato del lote de acciones no es válido."],\
"Подтвердите, что вы проверили действия и тексты писем.":["Confirma que has revisado las acciones y los textos de los correos."],\
"Автоматическая отправка доступна только на тарифе Max.":["El envío automático solo está disponible con el plan Max."],\
"Автоматическая отправка требует согласия и тарифа Max.":["El envío automático requiere tu consentimiento y el plan Max."],\
"Выберите режим с одобрением перед отправкой.":["Elige el modo que pide tu aprobación antes de enviar."],\
"Для автоматической отправки нужно отдельное согласие.":["El envío automático requiere un consentimiento aparte."],\
"Для включения нужны три согласия из окна.":["Para activarlo, da los tres consentimientos."],\
"Для отправки нужно действующее согласие.":["Para enviar hace falta tu consentimiento vigente."],\
"Запись очереди уже изменилась.":["Este elemento de la cola ya ha cambiado."],\
"Не удалось обновить очередь. Попробуйте позже.":["No se pudo actualizar la cola. Inténtalo más tarde."],\
"Неизвестное согласие.":["Consentimiento desconocido."],\
"Некорректная запись очереди.":["Elemento de la cola no válido."],\
"Очередь на паузе. Снимите паузу, чтобы продолжить.":["La cola está en pausa. Reanúdala para continuar."],\
"Пауза должна быть от 1 до 365 дней.":["La pausa debe durar de 1 a 365 días."],\
"Передайте до 100 своих карточек с отказом.":["Envía hasta 100 de tus candidaturas rechazadas."],\
"Проверьте действие очереди.":["Revisa la acción de la cola."],\
"Проверьте режим и обязательные согласия.":["Revisa el modo y los consentimientos obligatorios."],\
"Проверьте список вакансий и материалы.":["Revisa la lista de ofertas y los materiales."],\
"Проверьте текст письма.":["Revisa el texto de la carta."],\
"Проверьте фильтр и массовое действие.":["Revisa el filtro y la acción masiva."],\
"Проверьте фильтр очереди.":["Revisa el filtro de la cola."],\
"Публикацию в LinkedIn подтверждает и запускает кандидат (PRB-003).":["Tú confirmas y lanzas la publicación en LinkedIn."],\
"Сначала включите режим и сохраните согласия.":["Primero activa el modo y guarda tus consentimientos."],\
"Сузьте фильтр очереди до 500 записей.":["Reduce el filtro de la cola a 500 elementos."],\
"Укажите название компании.":["Escribe el nombre de la empresa."],\
"Это письмо уже нельзя изменить из очереди.":["Esta carta ya no se puede editar desde la cola."],\
"LinkedIn не подключён":["LinkedIn no está conectado"],\
"Время,Компания,Канал,Результат,Квитанция,Код ошибки":["Hora,Empresa,Canal,Resultado,Acuse de recibo,Código de error"],\
"Доставлено":["Entregado"],\
"Исполнитель доступен только на устройстве кандидата.":["El envío automático se ejecuta solo en tu propio dispositivo."],\
"Лимит дня достигнут":["Límite diario alcanzado"],\
"Не удалось обработать расписание.":["No se pudo procesar el calendario."],\
"Ошибка":["Error"],\
"Ошибка отправки":["Error de envío"],\
"Пауза":["En pausa"],\
"По расписанию":["Según el calendario"],\
"Подготовлено":["Preparado"],\
"Проверьте лимиты, паузы и окна отправки.":["Revisa los límites, las pausas y las horas de envío."],\
"Проверьте фильтры журнала.":["Revisa los filtros del registro."],\
"Сайт работодателя":["Sitio de la empresa"],\
"Снято вами":["Retirado por ti"],\
"Требуется новое одобрение":["Hace falta una nueva aprobación"],\
"Требуется согласие на автоотклики":["Hace falta consentimiento para las candidaturas automáticas"],\
"Требуется согласие на действия от вашего имени":["Hace falta consentimiento para actuar en tu nombre"],\
"В списке есть компания не из текущей подборки.":["La lista incluye una empresa que no está en tus ofertas recomendadas actuales."],\
"В текущей подборке нет вакансии компании, по которой можно искать рекрутёра.":["Tus ofertas recomendadas actuales no incluyen ninguna oferta de la empresa para buscar a un reclutador."],\
"Название компании не указано.":["Falta el nombre de la empresa."],\
"Нужен список от 1 до {limit} компаний.":["Se necesita una lista de 1 a ",["limit"]," empresas."],\
"Нужно включить режим «Вы в поиске», чтобы искать контакты рекрутёров.":["Activa «Abierto a ofertas» para buscar contactos de reclutadores."],\
"Объявление вакансии":["Anuncio de la oferta"],\
"Поиск рекрутёра временно недоступен.":["La búsqueda de reclutadores no está disponible por el momento."],\
"Проверьте параметры вакансий компании.":["Revisa los ajustes de las ofertas de la empresa."],\
"Публичный профиль":["Perfil público"],\
"Публичный профиль LinkedIn":["Perfil público de LinkedIn"],\
"Сначала добавьте компанию в «Хочу».":["Primero añade la empresa a Empresas objetivo."],\
"Укажите следующий шаг и проверьте дату.":["Indica el siguiente paso y revisa la fecha."],\
"Вакансия не найдена в текущей подборке.":["Esta oferta no está en tus ofertas recomendadas actuales."],\
"Достигнут предел сохранённых контактов.":["Has alcanzado el límite de contactos guardados."],\
"Импорт превысит предел сохранённых контактов.":["Esta importación superaría el límite de contactos guardados."],\
"Импортированный контакт нельзя редактировать отдельно.":["Un contacto importado no se puede editar por separado."],\
"Импортированный контакт удаляется повторным импортом списка.":["Para quitar un contacto importado, vuelve a importar la lista."],\
"Кандидат":["Candidato"],\
"Список контактов временно недоступен.":["La lista de contactos no está disponible por ahora."],\
"Беседа не найдена.":["No se encontró la conversación."],\
"Не удалось прочитать эту страницу истории.":["No se pudo cargar esta página del historial."],\
"Проверьте идентификатор беседы.":["Revisa el identificador de la conversación."],\
"Проверьте параметры истории.":["Revisa los ajustes del historial."],\
"Продолжить беседу из истории нельзя.":["No se puede continuar una conversación del historial."],\
"Документ не найден.":["No se encontró el documento."],\
"Загрузка не собрана: часть файла не дошла. Повторите отправку.":["Subida incompleta: una parte del archivo no llegó. Vuelve a enviarlo."],\
"Предыдущая версия документа недоступна.":["La versión anterior del documento no está disponible."],\
"Срок хранения должен быть в будущем и не дальше десяти лет.":["El plazo de conservación debe ser futuro y no superar los diez años."],\
"Файл не прошёл проверку формата или размера.":["El archivo no pasó la comprobación de formato o tamaño."],\
"Часть файла не принята.":["Una parte del archivo no se aceptó."],\
"Количество черновиков — от 1 до 50.":["El número de borradores debe estar entre 1 y 50."],\
"Комментарий не может быть длиннее 600 символов.":["Un comentario no puede tener más de 600 caracteres."],\
"На сегодня черновиков больше нет: лимит {limit} в день":["Hoy no quedan más borradores: el límite es de ",["limit"]," al día."],\
"Не получилось подготовить черновик. Попробуйте позже.":["No se pudo preparar el borrador. Inténtalo más tarde."],\
"Не удалось обновить темы. Попробуйте позже.":["No se pudieron actualizar los temas. Inténtalo más tarde."],\
"Не удалось обновить черновик. Попробуйте позже.":["No se pudo actualizar el borrador. Inténtalo más tarde."],\
"Опубликованный черновик нельзя изменить.":["Un borrador publicado no se puede modificar."],\
"Подтверждённый факт профиля":["Dato del perfil confirmado"],\
"Проверьте количество тем.":["Revisa el número de temas."],\
"Проверьте статус или текст черновика.":["Revisa el estado o el texto del borrador."],\
"Проверьте тему и текст поста.":["Revisa el tema y el texto de la publicación."],\
"Проверьте тему.":["Revisa el tema."],\
"Профиль удалён. Черновик не сохранён.":["El perfil se eliminó. El borrador no se guardó."],\
"Резюме":["Currículum"],\
"Следующий пост можно отметить опубликованным не раньше {date}.":["La próxima publicación se puede marcar como publicada no antes del ",["date"],"."],\
"Сначала одобрите черновик.":["Primero aprueba el borrador."],\
"Тема не найдена.":["No se encontró el tema."],\
"Черновик уже отмечен опубликованным.":["El borrador ya está marcado como publicado."],\
"Эта тема уже использована или скрыта.":["Este tema ya se usó o se ocultó."],\
"Место работы изменилось. Обновите профиль и повторите.":["Este puesto ha cambiado. Actualiza tu perfil e inténtalo de nuevo."],\
"Позиция опыта изменилась. Обновите профиль и повторите.":["Esta entrada de experiencia ha cambiado. Actualiza tu perfil e inténtalo de nuevo."],\
"В профиль переносятся только ваши доклады, код и публикации.":["Solo tus charlas, tu código y tus publicaciones se pueden añadir a tu perfil."],\
"Выберите отметку для пункта.":["Elige una marca para este punto."],\
"Находка больше недоступна.":["Este resultado ya no está disponible."],\
"Эта находка не в профиле.":["Este resultado no está en tu perfil."],\
"Эта находка уже в профиле.":["Este resultado ya está en tu perfil."],\
"Эта отметка не подходит к находке.":["Esta marca no se aplica a este resultado."],\
"Выберите одно из действий для находки.":["Elige una de las acciones para este resultado."],\
"Находки можно отметить после проверки.":["Podrás marcar los resultados cuando termine la comprobación."],\
"Нужна сессия кандидата.":["Inicia sesión para continuar."],\
"Один из выбранных источников не подключён.":["Una de las fuentes que elegiste no está conectada."],\
"Подтвердите, что выбранные данные ваши, и выберите запросы.":["Confirma que los datos que elegiste son tuyos y elige qué buscar."],\
"Скоро: ждёт утверждения текста согласия.":["Próximamente: el texto del consentimiento está pendiente de aprobación."],\
"Сначала выдайте согласие на цифровой след.":["Primero da tu consentimiento para comprobar tu huella digital."],\
"Согласие было отозвано. Обновите страницу.":["Se retiró tu consentimiento. Actualiza la página."],\
"Сохранение результата временно недоступно.":["No se puede guardar el resultado ahora mismo."],\
"Удаление результатов временно недоступно.":["No se pueden eliminar los resultados ahora mismo."],\
"Код не подошёл. Запросите новый.":["El código no es válido. Solicita uno nuevo."],\
"Код уже отправлен. Новый можно запросить позже.":["Ya se ha enviado un código. Podrás solicitar otro más tarde."],\
"Обновите согласие, чтобы создавать аккаунты на сайтах.":["Actualiza tu consentimiento para crear cuentas en sitios web."],\
"Откройте приложение OpenQareer на Mac.":["Abre la aplicación OpenQareer en tu Mac."],\
"Письма видит только владелец аккаунта.":["Solo el titular de la cuenta puede ver estos correos."],\
"Письмо или аккаунт не найдены.":["No se ha encontrado el correo o la cuenta."],\
"Подтвердите доступ к письмам кодом с личной почты.":["Confirma el acceso a tus correos con el código enviado a tu correo personal."],\
"Подтвердите почту в аккаунте.":["Confirma tu correo electrónico en tu cuenta."],\
"Файл не найден.":["No se encontró el archivo."],\
"Версия изменилась. Обновите её и повторите действие.":["Esta versión ha cambiado. Actualízala e inténtalo de nuevo."],\
"Версия резюме не найдена.":["No se encontró la versión del currículum."],\
"Ключ запроса уже использован для другой версии резюме.":["Esta clave de solicitud ya se usa en otra versión del currículum."],\
"Мастер-резюме изменилось. Обновите список версий и повторите действие.":["Tu currículum principal ha cambiado. Actualiza la lista de versiones e inténtalo de nuevo."],\
"Некорректный курсор.":["Cursor no válido."],\
"Нужен заголовок Idempotency-Key с UUID запроса.":["Hace falta una cabecera Idempotency-Key con el UUID de la solicitud."],\
"Передайте либо версию резюме, либо требования для проверки.":["Envía una versión del currículum o los requisitos que comprobar."],\
"Проверьте введённые данные.":["Revisa los datos que has introducido."],\
"Снимок в этом статусе нельзя изменить.":["Una instantánea con este estado no se puede cambiar."],\
"Сохранённая вакансия":["Oferta guardada"],\
"Требования, указанные кандидатом":["Requisitos indicados por el candidato"],\
"В документе не нашлось ни одного факта для профиля. Проверьте файл или добавьте опыт вручную.":["No encontramos ningún dato para tu perfil en el documento. Revisa el archivo o añade tu experiencia manualmente."],\
"Обновите приложение, чтобы сохранить резюме.":["Actualiza la aplicación para guardar tu currículum."],\
"Один из фактов не найден — обновите страницу и повторите.":["No se encontró uno de los datos. Actualiza la página y vuelve a intentarlo."],\
"Элемент памяти не найден.":["No se encontró el elemento de memoria."],\
"Выберите один из пяти статусов.":["Elige uno de los cinco estados."],\
"Версия согласия устарела или не существует.":["Esta versión del consentimiento está desactualizada o no existe."],\
"Неизвестная возможность профиля.":["Función de perfil desconocida."],\
"Отзыв согласия временно недоступен.":["No puedes retirar el consentimiento ahora mismo."],\
"Поле versionId обязательно.":["El campo versionId es obligatorio."],\
"Согласие не сохранилось":["No se guardó el consentimiento"],\
"Сохранение согласия временно недоступно.":["No se puede guardar el consentimiento ahora mismo."],\
"Текст согласия находится на согласовании и пока не может быть принят.":["Este texto de consentimiento está en revisión y aún no se puede aceptar."],\
"В предложении нет проверяемого раздела профиля и новой формулировки.":["La sugerencia no incluye una sección del perfil verificable ni una redacción nueva."],\
"Диспетчер карьерных команд недоступен.":["El despachador de comandos de carrera no está disponible."],\
"Команда не найдена.":["No se encontró el comando."],\
"Предложение было отклонено.":["La sugerencia fue rechazada."],\
"Профиль изменился после подготовки. Обновите предложение перед применением.":["Tu perfil cambió después de prepararse la sugerencia. Actualízala antes de aplicarla."],\
"Раздел профиля изменился. Обновите предложение ИИ-консультанта.":["La sección del perfil ha cambiado. Actualiza la sugerencia del coach de IA."],\
"Такого предложения нет в сохранённом карьерном ходе.":["Esa sugerencia no está en el turno de carrera guardado."],\
"Для создания записи передайте Idempotency-Key в формате UUID.":["Para crear una entrada, envía un Idempotency-Key en formato UUID."],\
"Ключ идемпотентности уже использован с другими данными.":["Esta clave de idempotencia ya se usó con otros datos."],\
"Проверьте данные карьерного дневника.":["Revisa los datos del diario."],\
"Такой задачи в плане нет.":["Esta tarea no está en el plan."],\
"Такой цели нет.":["No pudimos encontrar este objetivo."],\
"В дневнике слишком много записей.":["El diario tiene demasiadas entradas."],\
"Запись не из этой недели.":["Esta entrada no es de esta semana."],\
"Проверьте дату.":["Revisa la fecha."],\
"Проверьте поле.":["Revisa el campo."],\
"Место работы в профиле изменилось. Обновите страницу и выберите его снова.":["Este puesto ha cambiado en tu perfil. Actualiza la página y elígelo de nuevo."],\
"Проверьте строку для профиля.":["Revisa la línea para tu perfil."],\
"Уберите из строки внутренние цифры работодателя.":["Quita de la línea las cifras internas de tu empresa."],\
"Цель ещё не достигнута.":["El objetivo aún no se ha cumplido."],\
"Цель не найдена.":["No se encontró el objetivo."],\
"Вес в сумме — {sum} %, нужно 100 %.":["Los pesos suman ",["sum"]," %. Deben sumar 100 %."],\
"Загрузка не найдена.":["No se encontró la carga."],\
"На сегодня разборов достаточно, продолжите завтра.":["Has alcanzado el límite de cargas de hoy. Continúa mañana."],\
"Не нашли показатели.":["No encontramos ningún indicador."],\
"Не получилось прочитать файл.":["No pudimos leer el archivo."],\
"Не получилось разобрать KPI.":["No pudimos procesar los indicadores."],\
"Показатели уже принимаются.":["Los indicadores ya se están añadiendo."],\
"Проверьте загруженные данные.":["Revisa los datos subidos."],\
"Архивное место работы доступно только для чтения.":["Este puesto está archivado, así que solo puedes verlo."],\
"В плане уже 100 задач.":["El plan ya tiene 100 tareas."],\
"На карте уже 100 строк.":["El mapa ya tiene 100 entradas."],\
"План адаптации закрыт.":["Este plan de incorporación está cerrado."],\
"Повторите действие.":["Inténtalo de nuevo."],\
"Место работы в профиле изменилось. Обновите страницу.":["Este puesto ha cambiado en tu perfil. Actualiza la página."],\
"Место работы не найдено.":["No se encontró el empleo."],\
"Напишите результат.":["Escribe el resultado."],\
"Название роли не прочиталось.":["No se pudo leer el nombre del puesto."],\
"Неизвестный исход.":["Resultado desconocido."],\
"Переписка изменилась.":["La conversación ha cambiado."],\
"Проверьте ответ.":["Revisa la respuesta."],\
"Прошлый ответ ещё не ушёл.":["Tu respuesta anterior aún no se ha enviado."],\
"Запросите ответ заново.":["Solicita la respuesta de nuevo."],\
"Не удалось завершить ответ. Повторите действие.":["No se pudo completar la respuesta. Repite la acción."],\
"Ответ не найден.":["No se encontró la respuesta."],\
"Объект не найден.":["No se encontró el elemento."],\
"Откройте обсуждение из карьерного дневника.":["Abre la conversación desde tu diario profesional."],\
"Сократите вопрос до 7000 символов.":["Acorta la pregunta a 7000 caracteres."],\
"Компания не найдена в реестре":["No se encontró la empresa en el registro"],\
"Источник неизвестен":["Fuente desconocida"],\
"Публичный источник":["Fuente pública"],\
"Защищённый маршрут LinkedIn сейчас не настроен.":["La ruta segura de LinkedIn no está configurada ahora mismo."],\
"Неверная настройка.":["Ajuste no válido."],\
"Неверное состояние обхода.":["Estado de recorrido no válido."],\
"Площадка не подключена.":["El portal de empleo no está conectado."],\
"Запись не найдена.":["No se encontró la grabación."],\
"По этой записи уже есть решение.":["Esta entrada ya tiene una decisión."],\
"Проверьте запись.":["Revisa la grabación."],\
"Проверьте раздел.":["Revisa la sección."],\
"Диалог стал слишком длинным. Начните новый.":["La conversación se ha hecho demasiado larga. Empieza una nueva."],\
"Диалоги этого месяца закончились.":["Se acabaron las conversaciones de este mes."],\
"Слишком много запросов. Попробуйте позже.":["Demasiadas solicitudes. Inténtalo más tarde."],\
"Тариф сейчас не удалось проверить. Попробуйте ещё раз через минуту.":["No pudimos comprobar tu plan ahora. Inténtalo de nuevo en un minuto."],\
"Профиль ограничений заполнен неверно":["El perfil de restricciones está mal rellenado"],\
"Отклик ещё не отправлен.":["La candidatura aún no se ha enviado."],\
"ИИ-консультант не успел подготовить формулировки. Попробуйте ещё раз.":["El coach de IA no llegó a preparar las redacciones. Inténtalo de nuevo."],\
"ИИ-консультант сейчас недоступен.":["El coach de IA no está disponible ahora mismo."],\
"Пункт пустой или слишком длинный, либо все пункты убраны. Поправьте и примите снова.":["Un punto está vacío o es demasiado largo, o se quitaron todos. Corrígelo y acepta de nuevo."],\
"Факты или места работы изменились. Обновите профиль, и ИИ-консультант предложит заново.":["Los datos o los empleos han cambiado. Actualiza el perfil y el coach de IA volverá a sugerir."],\
"Эта правка уже отменена.":["Esta edición ya se deshizo."],\
"Запись изменилась. Откройте её снова.":["Esta entrada ha cambiado. Ábrela de nuevo."],\
"Исправить не получилось, запись прежняя.":["La corrección no funcionó. La entrada sigue igual."],\
"Правка не прошла проверку.":["El cambio no superó la validación."],\
"Не получилось подготовить правку. Попробуйте ещё раз.":["No pudimos preparar el cambio. Inténtalo de nuevo."],\
"Проверьте место работы.":["Revisa el empleo."],\
"Проценты этого месяца посчитаны. Обновление — в начале следующего месяца.":["Has usado los porcentajes de compatibilidad de este mes. Se renuevan al comenzar el próximo mes."],\
"Проценты этого периода посчитаны. Обновление — в начале следующего периода.":["Has usado los porcentajes de compatibilidad de este periodo. Se renuevan al comenzar el próximo periodo."],\
"Сейчас не получилось начать расчёт. Попробуйте ещё раз через минуту.":["No se pudo iniciar el cálculo. Inténtalo de nuevo en un minuto."],\
"Это не адрес страницы.":["Esto no es la dirección de una página web."],\
"Впишите ответ сайта.":["Escribe la respuesta del sitio."],\
"У этой находки нет адреса для проверки.":["Este resultado no tiene dirección que comprobar."],\
"Не удалось подготовить резюме. Подготовьте его, чтобы одобрить письмо.":["No pudimos preparar tu currículum. Prepáralo para aprobar la carta."],\
"Выберите одну из целей.":["Elige uno de los objetivos."],\
"Сначала добавьте место работы.":["Primero añade tu lugar de trabajo."],\
"Запрос отклонён: источник страницы не подтверждён.":["Solicitud rechazada: no se confirma el origen de la página."],\
"Подтвердите email, чтобы открыть кабинет.":["Confirma tu correo para abrir tu cuenta."],\
"Анкета не найдена.":["No pudimos encontrar este formulario."],\
"Вопросы анкеты не прочитались.":["No pudimos leer las preguntas del formulario."],\
"Проверьте ответы.":["Revisa tus respuestas."],\
"Выберите резюме hh.ru.":["Elige un currículum de hh.ru."],\
"Резюме hh.ru не прочитались. Повторите.":["No pudimos leer tus currículums de hh.ru. Inténtalo de nuevo."],\
"Выберите резюме hh.ru ещё раз: его разделы не прочитаны.":["Elige de nuevo tu currículum de hh.ru. No pudimos leer sus secciones."],\
"Другой вариант не собрался. Попробуйте позже.":["No pudimos escribir otra versión. Inténtalo más tarde."],\
"Проверьте правку.":["Revisa tu cambio."],\
"Такой правки больше нет. Откройте разбор заново.":["Este cambio ya no está disponible. Abre el análisis de nuevo."],\
"hh.ru не подтвердил отклик. Проверьте его на hh.ru.":["hh.ru no confirmó tu candidatura. Compruébala en hh.ru."],\
"hh.ru просил проверку. Следующий отклик через hh.ru — через час.":["hh.ru pidió una verificación. Podrás volver a postularte por hh.ru dentro de una hora."],\
"Вы уже откликнулись на эту вакансию через hh.ru.":["Ya te has postulado a esta oferta a través de hh.ru."],\
"Исход этого отклика уже записан.":["El resultado de esta candidatura ya está registrado."],\
"На hh.ru по этому адресу другая вакансия. Отклик не отправлен.":["Este enlace de hh.ru lleva a otra oferta. Tu candidatura no se envió."],\
"На сегодня отклики через hh.ru закончились. Завтра можно продолжить.":["Has usado las candidaturas de hoy a través de hh.ru. Puedes continuar mañana."],\
"Не указана вакансия.":["No se indicó la oferta."],\
"Отправить отклик":["Enviar candidatura"],\
"Подтвердите отклик и выберите резюме.":["Confirma la candidatura y elige un currículum."],\
"Резюме под вакансию ещё не готово. Повторите его создание.":["El currículum adaptado aún no está listo. Intenta crearlo de nuevo."],\
"Резюме под вакансию не создано. Повторите.":["No se creó el currículum adaptado. Inténtalo de nuevo."],\
"Сначала выберите резюме hh.ru.":["Primero elige un currículum de hh.ru."],\
"Такого отклика нет.":["No pudimos encontrar esta candidatura."],\
"Этого резюме нет среди ваших резюме на hh.ru. Выберите его заново.":["Este currículum no está entre tus currículums de hh.ru. Elígelo de nuevo."],\
"Такого API-маршрута нет.":["Esa ruta de la API no existe."],\
"Голоса ещё не разделены.":["Las voces aún no se han separado."],\
"Неверные данные разбора.":["Los datos del análisis no son válidos."],\
"Обновите список записей.":["Actualiza la lista de grabaciones."],\
"Проверьте тренировку.":["Revisa la sesión de práctica."],\
"OpenQareer: вопросы на собеседовании с разбором ответов":["OpenQareer: preguntas de entrevista con análisis de las respuestas"],\
"Вопросы на собеседовании":["Preguntas de entrevista"],\
"Вопросы на собеседовании по профессиям":["Preguntas de entrevista por profesión"],\
"Главная":["Inicio"],\
"Неверные данные завершения записи.":["No se pudo terminar la grabación: algunos datos no son válidos."],\
"Неверный источник записи.":["La fuente de la grabación no es válida."],\
"Ключ записи недействителен.":["La clave de la grabación no es válida."],\
"Расшифровка занята, повторите.":["La transcripción está ocupada. Inténtalo de nuevo."],\
"Сегмент больше 25 МБ.":["El segmento pesa más de 25 MB."],\
"Сегмент записи не принят: проверьте поля и файл.":["No se aceptó el segmento de la grabación. Revisa los campos y el archivo."],\
"Выберите роль для тренировки.":["Elige un puesto para el que practicar."],\
"Для мок-интервью нужен платный тариф.":["Las entrevistas de prueba requieren un plan de pago."],\
"Обновите состояние тренировки и повторите действие.":["Actualiza la sesión de práctica e inténtalo de nuevo."],\
"Ответ уже записан. Выберите «Ответить ещё раз», чтобы заменить его.":["Esta pregunta ya tiene respuesta. Elige «Responder de nuevo» para sustituirla."],\
"Откройте текущий вопрос.":["Abre la pregunta actual."],\
"Подтвердите начало новой тренировки.":["Confirma que quieres empezar una nueva sesión de práctica."],\
"Проверьте действие тренировки.":["Revisa la acción de la práctica."],\
"Проверьте идентификатор тренировки.":["Revisa el identificador de la sesión de práctica."],\
"Проверьте ответ и номер вопроса.":["Revisa la respuesta y el número de pregunta."],\
"Проверьте параметры тренировки.":["Revisa los ajustes de la práctica."],\
"Продолжите или остановите текущую тренировку.":["Continúa o detén la sesión de práctica actual."],\
"Тренировка уже изменилась. Обновите экран.":["La sesión de práctica ha cambiado. Actualiza la pantalla."],\
"Это действие недоступно для текущего вопроса.":["Esta acción no está disponible para la pregunta actual."],\
"Не удалось сохранить стратегию. Попробуйте позже.":["No se pudo guardar la estrategia. Inténtalo más tarde."],\
"Проверьте стратегию: от 3 до 5 тем, частота — раз в неделю или раз в 2 недели.":["Revisa la estrategia: de 3 a 5 temas, con una frecuencia de una vez por semana o cada 2 semanas."],\
"Хлебные крошки":["Ruta de navegación"],\
"Отклик уже отправляется через hh.ru.":["Esta candidatura ya se está enviando a través de hh.ru."],\
"Проверьте вакансию.":["Revisa la oferta."],\
"Сначала отправьте отклики из очереди.":["Primero envía las candidaturas de tu cola."],\
"Неизвестное значение фильтра вакансий":["Valor desconocido del filtro de ofertas"],\
"Участник OpenQareer":["Miembro de OpenQareer"],\
"Готово — OpenQareer":["Listo — OpenQareer"],\
"Запрос не принят.":["No se aceptó la solicitud."],\
"Настройки писем — OpenQareer":["Ajustes del correo — OpenQareer"],\
"Настройки писем обновлены":["Ajustes del correo actualizados"],\
"Не удалось продолжить этот список. Обновите страницу.":["No se pudo cargar más de esta lista. Actualiza la página."],\
"Необязательные письма отключены. Обязательные сообщения останутся включены.":["Los correos opcionales están desactivados. Seguirás recibiendo los mensajes esenciales."],\
"Обязательные сообщения о безопасности и платежах останутся включены.":["Seguirás recibiendo los mensajes esenciales sobre seguridad y pagos."],\
"Отписаться":["Darme de baja"],\
"Отписаться от необязательных писем?":["¿Darte de baja de los correos opcionales?"],\
"Подключение Telegram пока недоступно.":["Conectar Telegram aún no está disponible."],\
"Проверьте настройки события.":["Revisa los ajustes del evento."],\
"Проверьте параметры списка уведомлений.":["Revisa los parámetros de la lista de notificaciones."],\
"Проверьте уведомление.":["Revisa la notificación."],\
"Ссылка недействительна или устарела.":["Este enlace no es válido o ha caducado."],\
"Уведомление не найдено.":["No se encontró la notificación."],\
"Уведомления OpenQareer подключены. Управлять ими можно в настройках аккаунта.":["Las notificaciones de OpenQareer están conectadas. Puedes gestionarlas en los ajustes de tu cuenta."],\
"Резюме прочиталось не полностью, профиль не менялся. Повторите.":["El currículum no se leyó por completo y el perfil no cambió. Inténtalo de nuevo."],\
"Не удалось войти. Войдите по паролю.":["No se pudo iniciar sesión. Entra con tu contraseña."],\
"Введите код из приложения.":["Introduce el código de tu aplicación."],\
"Введите пароль.":["Introduce tu contraseña."],\
"Пароль указан неверно.":["La contraseña es incorrecta."],\
"Ключ не найден.":["No se encontró la clave."],\
"Начните добавление заново.":["Empieza de nuevo a añadir el dispositivo."],\
"Не удалось добавить устройство. Попробуйте ещё раз.":["No se pudo añadir el dispositivo. Inténtalo de nuevo."],\
"Это устройство уже добавлено.":["Este dispositivo ya está añadido."],\
"Выберите тариф для заявки.":["Elige un plan para tu solicitud."],\
"Заявки временно не принимаются.":["Las solicitudes no están disponibles por ahora."],\
"Выберите один из ответов.":["Elige una de las respuestas."],\
"Сначала выберите профессию.":["Primero elige una profesión."],\
"Не удалось сохранить.":["No se pudo guardar."],\
"С тех пор это место изменилось. Вернуть правку нельзя.":["Esta entrada ha cambiado desde entonces, así que no se puede restaurar el cambio."],\
"Слишком много загрузок фото. Попробуйте через час.":["Demasiadas fotos subidas. Inténtalo de nuevo dentro de una hora."],\
"Укажите сумму в рублях целым числом.":["Indica la cantidad en rublos como número entero."],\
"Правки не найдены.":["No se encontraron los cambios."],\
"Проверьте текст правок.":["Revisa el texto de los cambios."],\
"Эти правки уже изменились. Обновите беседу.":["Estos cambios ya no están vigentes. Actualice la conversación."],\
"Для этой записи действие недоступно.":["Esta acción no está disponible para este elemento."],\
"Сначала подготовьте письмо.":["Primero prepara la carta."],\
"Слишком много запросов. Повторите действие позже.":["Demasiadas solicitudes. Inténtalo de nuevo más tarde."],\
"Слишком много запросов. Повторите действие через {minutes, plural, one {# минуту} few {# минуты} many {# минут} other {# минут}}.":["Demasiadas solicitudes. Inténtalo de nuevo dentro de ",["minutes","plural",{"one":["#"," minuto"],"other":["#"," minutos"]}],"."],\
"Вакансия не найдена в серверном пуле.":["No se encontró la oferta en el grupo del servidor."],\
"Вакансия снята или обновилась — обновите список.":["Esta oferta se retiró o se actualizó. Actualiza la lista."],\
"Данные вакансии должны поступать из серверного пула.":["Los datos de la oferta deben proceder del grupo del servidor."],\
"Нужно согласие «Вы в поиске» в Профиле, чтобы искать контакт нанимающего.":["Para buscar un contacto de contratación, necesitas el consentimiento «Abierto a ofertas» en Perfil."],\
"Поиск контактов временно недоступен. Попробуйте ещё раз позже.":["La búsqueda de contactos no está disponible temporalmente. Inténtalo de nuevo más tarde."],\
"Контакт нельзя менять после отправки запроса":["No puedes cambiar el contacto después de enviar la solicitud"],\
"Недопустимый переход":["Este paso no está disponible ahora mismo"],\
"Отклик не найден":["No pudimos encontrar esta candidatura"],\
"Питч содержит давление или выдаёт знакомство за личную работу вместе":["El mensaje es demasiado insistente o dice que trabajaste con esa persona cuando solo la conoces"],\
"Сначала выберите контакт":["Primero elige un contacto"],\
"Выберите причину из списка.":["Elige un motivo de la lista."],\
"Ответьте «да» или «нет».":["Responde sí o no."],\
"Отметка не распознана.":["Marca desconocida."],\
"Причину отмечают у отказа.":["Solo puedes añadir un motivo a un rechazo."],\
"По этой стране расчёта нет.":["No hay cálculo para este país."],\
"Укажите страну или город.":["Indica un país o una ciudad."],\
"Города не прочитались.":["No se pudieron cargar las ciudades."],\
"Подтвердите согласие на данные о переезде перед сохранением.":["Confirma tu consentimiento para los datos de reubicación antes de guardar."],\
"Проверьте список мест.":["Revisa la lista de lugares."],\
"Анкета изменилась. Загрузите актуальную версию.":["El cuestionario ha cambiado. Carga la versión más reciente."],\
"В импортированном профиле нет распознанных языков.":["No se reconoció ningún idioma en el perfil importado."],\
"Версия анкеты имеет неверный формат.":["La versión del cuestionario tiene un formato no válido."],\
"Версия согласия устарела.":["Esta versión del consentimiento está desactualizada."],\
"Не удалось прочитать анкету.":["No pudimos cargar el cuestionario."],\
"Не удалось прочитать запрос импорта.":["No pudimos leer la solicitud de importación."],\
"Не удалось сохранить анкету.":["No pudimos guardar el cuestionario."],\
"Обновите анкету перед сохранением.":["Actualiza el cuestionario antes de guardar."],\
"Проверьте версию согласия.":["Revisa la versión del consentimiento."],\
"Проверьте поля шага анкеты.":["Revisa los campos de este paso del cuestionario."],\
"Проверьте текущий шаг анкеты.":["Revisa el paso actual del cuestionario."],\
"Сначала импортируйте профиль LinkedIn с языками.":["Primero importa un perfil de LinkedIn con idiomas."],\
"Сначала предоставьте отдельное согласие на анкету релокации.":["Primero da tu consentimiento por separado para el cuestionario de reubicación."],\
"Такого шага анкеты нет.":["Este paso del cuestionario no existe."],\
"Текст согласия ожидает проверки и пока не может быть принят.":["El texto del consentimiento está pendiente de revisión y aún no se puede aceptar."],\
"Включите раздел «Страны и релокация» и подтвердите согласие перед сохранением.":["Activa la sección «Países y reubicación» y confirma tu consentimiento antes de guardar."],\
"Не удалось сохранить расчёт. Повторите запрос.":["No pudimos guardar el cálculo. Inténtalo de nuevo."],\
"Проверьте параметры страницы.":["Revisa los parámetros de la página."],\
"Проверьте поля расчёта и повторите сохранение.":["Revisa los campos del cálculo y guarda de nuevo."],\
"Расчёт не найден.":["No encontramos este cálculo."],\
"Сохранено 50 расчётов. Удалите ненужный перед добавлением.":["Tienes 50 cálculos guardados. Elimina uno que no necesites antes de añadir otro."],\
"Этот запрос уже сохранил другой расчёт. Создайте новую версию.":["Esta solicitud ya guardó otro cálculo. Crea una versión nueva."],\
"Перед запуском проверьте план запросов цифрового следа.":["Antes de empezar, revisa el plan de consultas de tu huella digital."],\
"Вставьте ссылку на вакансию или её текст.":["Pega el enlace de la oferta o su texto."],\
"Не удалось посчитать страницы.":["No se pudieron contar las páginas."],\
"Резюме не прошло проверку полей.":["Algunos campos del currículum no son válidos."],\
"Не помещается на две страницы. Сначала уберите другой пункт.":["No cabe en dos páginas. Quite antes otro punto."],\
"Перевод не собрался. Повторите.":["La traducción no funcionó. Inténtalo de nuevo."],\
"Резюме изменилось. Откройте его снова.":["Tu currículum ha cambiado. Ábrelo de nuevo."],\
"Этого числа нет в профиле.":["Este número no está en tu perfil."],\
"Ожидается hidden: true или false.":["Se esperaba hidden: true o false."],\
"Резюме ещё не загружено.":["Aún no has subido ningún currículum."],\
"Кейс не найден.":["No pudimos encontrar este caso."],\
"Проверка не найдена.":["No pudimos encontrar esta comprobación."],\
"Сначала завершите оценку кейса.":["Primero termina de evaluar el caso."],\
"«{skill}» нет среди требований этой вакансии.":[["skill"]," no está entre los requisitos de esta oferta."],\
"Требования этой вакансии ещё не разобраны.":["Aún no hemos leído los requisitos de esta oferta."],\
"Не удалось получить оценку. Ваш ответ сохранён; повторите попытку.":["No se pudo evaluar tu respuesta. Está guardada, así que puedes volver a intentarlo."],\
"Проверка изменилась. Обновите экран и повторите действие.":["La comprobación ha cambiado. Actualiza la página e inténtalo de nuevo."],\
"Нет активных принятых предложений для отмены.":["No hay sugerencias aceptadas que deshacer."],\
"Список предложений изменился. Обновите экран.":["Las sugerencias han cambiado. Actualiza la página."],\
"Список фактов изменился.":["La lista de datos ha cambiado."],\
"Фактов для добавления нет.":["No hay datos que añadir."],\
"Вы запросили удаление данных: вход закрыт, {day} они сотрутся. Чтобы вернуть аккаунт, напишите на privacy@openqareer.com.":["Has pedido que eliminemos tus datos: el acceso está cerrado y los datos se borrarán el ",["day"],". Para recuperar la cuenta, escribe a privacy@openqareer.com."],\
"Проверьте формат и длину переданных данных.":["Revisa el formato y la longitud de los datos introducidos."],\
"Сервис не завершил запрос. Повторите попытку позже.":["No hemos podido completar la solicitud. Inténtalo de nuevo más tarde."],\
"Хранилище занято обновлением вакансий. Повторите через несколько секунд.":["Estamos actualizando las ofertas. Inténtalo de nuevo en unos segundos."],\
"Список вакансий не распознан.":["No se pudo leer la lista de ofertas."],\
"Введите 6 цифр из письма.":["Escribe los 6 dígitos del correo."],\
"Документы обновились, пока была открыта страница. Обновите страницу и примите действующую редакцию.":["Los documentos se actualizaron mientras la página estaba abierta. Recarga la página y acepta la versión vigente."],\
"Неверный часовой пояс IANA":["Zona horaria IANA no válida"],\
"Нужен либо файл целиком, либо идентификатор собранной загрузки.":["Envía el archivo completo o el ID de una carga ya ensamblada."],\
"Примите пользовательское соглашение, политику обработки персональных данных и согласие — без этого регистрация невозможна.":["Acepta los términos de uso, la política de privacidad y el consentimiento. Sin ellos no es posible registrarse."],\
"Поле granted должно быть true или false.":["El campo granted debe ser true o false."],\
"Сохранение согласия временно недоступно. Попробуйте ещё раз позже.":["No se puede guardar el consentimiento ahora mismo. Inténtalo más tarde."],\
"Такого раздела нет.":["Esta sección no existe."],\
"Не получилось":["No funcionó"],\
"Навык уже подтверждён, неудачная попытка его не меняет.":["Esta habilidad ya está confirmada y un intento fallido no la cambia."],\
"не подтверждено":["sin confirmar"],\
"Попытка не найдена.":["No encontramos este intento."],\
"Результат этой попытки уже записан или ещё не получен.":["El resultado de este intento ya está registrado o aún no está listo."],\
"Такого навыка нет в профиле.":["Esta habilidad no está en tu perfil."],\
"Тест сейчас не собрать. Попробуйте позже.":["Ahora mismo no podemos preparar la prueba. Inténtalo más tarde."],\
"Тест уже собирается. Подождите несколько секунд.":["La prueba ya se está preparando. Espera unos segundos."],\
"Эта попытка уже сдана.":["Este intento ya se envió."],\
"Этот навык тестом не проверить. Разберите его в беседе с ИИ-консультантом.":["Esta habilidad no se puede comprobar con una prueba. Repásala en una conversación con tu coach de IA."],\
"Квиз не найден.":["No encontramos este cuestionario."],\
"Абзац этого поля уже есть в вопросе":["Esta pregunta ya tiene un párrafo para este campo"],\
"У абзаца нет факта-источника":["El párrafo no tiene un dato de origen"],\
"STAR-история не найдена.":["No encontramos esta historia STAR."],\
"Выберите подтверждённый факт из своего профиля.":["Elige un dato confirmado de tu perfil."],\
"Достигнут предел в {count} STAR-историй. Измените уже сохранённую историю.":["Has alcanzado el límite de ",["count"]," historias STAR. Edita una que ya hayas guardado."],\
"История уже изменилась. Обновите список.":["Esta historia ya cambió. Actualiza la lista."],\
"Числа в результате должны совпадать с выбранным подтверждённым фактом.":["Los números del resultado deben coincidir con el dato confirmado que elegiste."],\
"Выберите один из ответов: «Верно», «Нет» или «Не сейчас».":["Elige una de las respuestas: Sí, No o Ahora no."],\
"Не получилось сохранить. Попробуйте ещё раз через несколько минут.":["No se ha podido guardar. Inténtalo de nuevo en unos minutos."],\
"В профиле не нашлось ни одного факта для резюме.":["No encontramos nada en el perfil que usar en un currículum."],\
"Слишком много откликов за сутки. Попробуйте завтра.":["Demasiadas candidaturas en un día. Inténtalo mañana."],\
"Не удалось подготовить другой вариант. Попробуйте ещё раз.":["No pudimos preparar otra variante. Inténtalo de nuevo."],\
"Проверьте текст.":["Revisa el texto."],\
"У этого текста уже {count} других варианта.":["Este texto ya tiene ",["count"]," variantes más."],\
"Задача уже изменилась. Обновите очередь дня.":["Esta tarea ha cambiado. Actualiza la lista de hoy."],\
"Войдите заново.":["Inicia sesión de nuevo."],\
"Двухфакторная защита выключена.":["La verificación en dos pasos está desactivada."],\
"Двухфакторная защита уже включена.":["La verificación en dos pasos ya está activada."],\
"Начните подключение заново.":["Empieza de nuevo la configuración."],\
"Это может сделать только сам кандидат.":["Esto solo lo puede hacer el candidato."],\
"Вакансии в городах: {cities}. С сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Empleos en estos lugares: ",["cities"],". De webs de empresas y portales de empleo abiertos, cada uno con su fuente, fecha y enlace para postularte."],\
"С релокацией":["Con reubicación"],\
"У каждой вакансии работодатель, источник и дата публикации. Отклик подаётся на сайте работодателя.":["Cada vacante muestra la empresa, la fuente y la fecha de publicación. La candidatura se envía en la web de la empresa."],\
"Расчёт пока недоступен.":["El porcentaje de compatibilidad aún no está disponible."],\
"Не удалось подготовить письмо. Попробуйте ещё раз.":["No pudimos redactar la carta. Inténtalo de nuevo."],\
"Проверьте текст письма и повторите одобрение.":["Revisa la carta y apruébala de nuevo."],\
"Резюме в профиле изменилось. Письмо подготовлено заново: проверьте его и одобрите.":["El currículum de tu perfil ha cambiado. Hemos reescrito la carta. Revísala y apruébala."],\
"Убрали из письма, где вы живёте и как работаете. Проверьте текст и одобрите его.":["Hemos quitado de la carta dónde vives y cómo trabajas. Revisa el texto y apruébalo."],\
"Факты письма изменились. Подготовьте письмо ещё раз.":["Los datos de la carta han cambiado. Redacta la carta otra vez."],\
"Факты профиля изменились. Письмо подготовлено заново: проверьте его и одобрите.":["Los datos de tu perfil han cambiado. Hemos reescrito la carta. Revísala y apruébala."],\
"hh.ru закрыл поиск вакансий без авторизации. Пока официальный доступ не получен, выборку с hh.ru продукт не показывает.":["hh.ru ha cerrado la búsqueda de ofertas sin iniciar sesión. Hasta que tengamos acceso oficial, no mostramos resultados de hh.ru."],\
"hh.ru не вернул выборку. Попробуйте позже или добавьте вакансию вручную.":["hh.ru no devolvió resultados. Inténtalo más tarde o añade la oferta manualmente."],\
"Поисковое направление не найдено.":["No encontramos esta dirección de búsqueda."],\
"Пока профиль не подтверждён, выбирать роль не из чего.":["Hasta que tu perfil esté confirmado, no hay puestos entre los que elegir."],\
"Смена роли обнуляет накопленную воронку — назовите причину, чтобы она осталась в истории.":["Cambiar de puesto reinicia tu embudo. Indica el motivo para que quede en el historial."],\
"Завершение настройки временно недоступно.":["Finalizar la configuración no está disponible por ahora."],\
"{count, plural, one {{shown} вакансия} few {{shown} вакансии} many {{shown} вакансий} other {{shown} вакансии}}":[["count","plural",{"one":[["shown"]," vacante"],"many":[["shown"]," vacantes"],"other":[["shown"]," vacantes"]}]],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["count","plural",{"one":["oferta"],"other":["ofertas"]}]],\
"Гибрид":["Híbrido"],\
"Место не указано":["Lugar no indicado"],\
"На месте":["Presencial"],\
"Не указан":["Sin indicar"],\
"Работодатель не указан":["Empresa no indicada"],\
"Удалённо":["Remoto"],\
"Удалённо · {place}":["Remoto · ",["place"]],\
"Частный работодатель":["Particular"],\
"{count, plural, one {{shown} вакансия в городах из списка: с открытых площадок и сайтов работодателей.} few {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.} many {{shown} вакансий в городах из списка: с открытых площадок и сайтов работодателей.} other {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," vacante en las ciudades de la lista, de portales de empleo abiertos y webs de empresas."],"many":[["shown"]," vacantes en las ciudades de la lista, de portales de empleo abiertos y webs de empresas."],"other":[["shown"]," vacantes en las ciudades de la lista, de portales de empleo abiertos y webs de empresas."]}]],\
"{count, plural, one {{shown} вакансия с открытых площадок и сайтов работодателей.} few {{shown} вакансии с открытых площадок и сайтов работодателей.} many {{shown} вакансий с открытых площадок и сайтов работодателей.} other {{shown} вакансии с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," vacante de portales de empleo abiertos y webs de empresas."],"many":[["shown"]," vacantes de portales de empleo abiertos y webs de empresas."],"other":[["shown"]," vacantes de portales de empleo abiertos y webs de empresas."]}]],\
"{count, plural, one {# вопрос на собеседовании {role}} few {# вопроса на собеседовании {role}} many {# вопросов на собеседовании {role}} other {# вопроса на собеседовании {role}}}":[["count","plural",{"one":["#"," pregunta de entrevista para ",["role"]],"many":["#"," preguntas de entrevista para ",["role"]],"other":["#"," preguntas de entrevista para ",["role"]]}]],\
"Вопросы":["Preguntas"],\
"Зарплата указана в {count} вакансиях.":["El salario aparece en ",["count"]," vacantes."],\
"Как откликнуться?":["¿Cómo envío la candidatura?"],\
"Какие вопросы зададут на собеседовании?":["¿Qué preguntas harán en la entrevista?"],\
"Медиана вилок — {median} {period}, по {sample} вакансиям.":["La mediana de las horquillas salariales es de ",["median"]," ",["period"],", según ",["sample"]," vacantes."],\
"Медиана вилок — {median} ₽ в месяц, по {sample} вакансиям.":["Mediana de rangos: ",["median"]," ₽ al mes, sobre ",["sample"]," vacantes."],\
"О вакансиях {role} в {place}":["Sobre las vacantes de ",["role"]," en ",["place"]],\
"О вакансиях этого раздела":["Sobre las vacantes de esta sección"],\
"Отклик подаётся на сайте работодателя по ссылке из вакансии. В OpenQareer ИИ собирает резюме, письмо и ответы на анкету под вакансию, а приложение для Mac и Windows отправляет отклик в одно нажатие.":["La candidatura se envía en la web de la empresa desde el enlace de la vacante. En OpenQareer, la IA prepara el currículum, la carta y las respuestas al formulario para la vacante, y la app para Mac y Windows envía la candidatura con un clic."],\
"Подробнее по городам":["Más por ciudad"],\
"с разбором сильного ответа и тем, что проверяет работодатель.":["con una buena respuesta de ejemplo y lo que evalúa la empresa."],\
"Сколько вакансий {role} сейчас в {place}?":["¿Cuántas vacantes de ",["role"]," hay ahora en ",["place"],"?"],\
"Сколько вакансий сейчас в этом разделе?":["¿Cuántas vacantes hay ahora en esta sección?"],\
"Сколько платят {role} в {place}?":["¿Cuánto gana un ",["role"]," en ",["place"],"?"],\
"Сколько платят в этих вакансиях?":["¿Cuánto pagan estas vacantes?"],\
"Вакансии {place} в цифрах":["Vacantes de ",["place"]," en cifras"],\
"Вакансии в цифрах":["Ofertas en cifras"],\
"Зарплаты по городам":["Salarios por ciudad"],\
"Как работают":["Cómo trabajan"],\
"Кто больше нанимает":["Quién contrata más"],\
"Медиана зарплат":["Mediana salarial"],\
"У половины вакансий":["La mitad de las ofertas paga"],\
"{count, plural, one {вакансия в городах из списка} few {вакансии в городах из списка} many {вакансий в городах из списка} other {вакансии в городах из списка}}":[["count","plural",{"one":["oferta en las ciudades de la lista"],"many":["ofertas en las ciudades de la lista"],"other":["ofertas en las ciudades de la lista"]}]],\
"{role} в других городах":[["role"]," en otras ciudades"],\
"OpenQareer соберёт свежие вакансии {role} и подготовит резюме под каждую.":["OpenQareer reunirá vacantes recientes de ",["role"]," y preparará un currículum para cada una."],\
"OpenQareer соберёт свежие вакансии и подготовит резюме под каждую.":["OpenQareer reunirá vacantes recientes y preparará un currículum para cada una."],\
"В этом разделе сейчас нет вакансий":["Ahora mismo no hay vacantes en esta sección"],\
"Вакансии":["Empleos"],\
"Вакансии {role} в {place}":["Empleos de ",["role"]," en ",["place"]],\
"Вопросы на собеседовании {role}":["Preguntas de entrevista para ",["role"]],\
"Все":["Todas"],\
"Другие вакансии в {place}":["Otras vacantes en ",["place"]],\
"Загрузить резюме":["Subir currículum"],\
"Зарплаты {role} по городам":["Salarios de ",["role"]," por ciudad"],\
"Зарплаты по профессиям":["Salarios"],\
"Здесь пока мало вакансий":["Todavía hay pocas ofertas aquí"],\
"из них {count} с вилкой «от — до»":[["count"]," con rango «de – a»"],\
"медиана вилок":["mediana de rangos"],\
"Новые вакансии каждый день":["Vacantes nuevas cada día"],\
"Подготовьтесь к отклику":["Prepara tu candidatura"],\
"Подписка на вакансии":["Suscripción a ofertas"],\
"Подпишитесь, и мы пришлём новые. А пока посмотрите свежие вакансии из других разделов.":["Suscríbete y te enviaremos las nuevas. Mientras tanto, mira vacantes recientes de otras secciones."],\
"Получать новые вакансии":["Recibir ofertas nuevas"],\
"Резюме {role} по шаблону":["Plantilla de currículum de ",["role"]],\
"Резюме по шаблону":["Plantilla de currículum"],\
"с зарплатой":["con salario"],\
"Свежие вакансии":["Ofertas recientes"],\
"Сейчас в этом списке {count}. Он пополняется, когда площадки публикуют новые; ниже — списки рядом, где выбор больше.":["Esta lista tiene ahora ",["count"],". Crece cuando los portales publican nuevas; abajo hay listas cercanas con más opciones."],\
"Эта роль":["Este puesto"],\
"Загружаем…":["Cargando…"],\
"Зарплата":["Salario"],\
"и ещё {count}":["y ",["count"]," más"],\
"Компания":["Empresa"],\
"Насколько вам подходит эта вакансия?":["¿Cuánto encaja contigo esta vacante?"],\
"Не удалось загрузить вакансии":["No se pudieron cargar las vacantes"],\
"Не указана":["No indicado"],\
"Повторить":["Reintentar"],\
"Показать ещё":["Mostrar más"],\
"Проверьте интернет и попробуйте ещё раз.":["Revisa tu conexión e inténtalo de nuevo."],\
"Регион":["Región"],\
"Совпадение":["Compatibilidad"],\
"Среди свежих вакансий таких не нашлось":["No hay ninguna entre las vacantes recientes"],\
"Узнать совпадение":["Ver mi compatibilidad"],\
"Формат":["Formato"],\
"Формат работы":["Modalidad de trabajo"],\
"Город":["Ciudad"],\
"Города":["Ciudades"],\
"Должности":["Puestos"],\
"Должность":["Cargo"],\
"Зарплата от":["Salario mínimo"],\
"Любой":["Cualquiera"],\
"Найти":["Buscar"],\
"Например, {sum}":["Por ejemplo, ",["sum"]],\
"Например, 100 000":["Por ejemplo, 100 000"],\
"Например, бухгалтер":["Por ejemplo, contador"],\
"Например, Москва":["Por ejemplo, Madrid"],\
"от":["desde"],\
"Показать все":["Ver todo"],\
"Свернуть":["Cerrar"],\
"Такого города нет в каталоге":["No hay esa ciudad en el catálogo"],\
"Фильтры":["Filtros"],\
"в день":["al día"],\
"в неделю":["a la semana"],\
"{title} — {employer}, вакансия в архиве · OpenQareer":[["title"]," — ",["employer"],", vacante archivada · OpenQareer"],\
"OpenQareer не кадровое агентство: вакансия из открытого источника, отклик у работодателя.":["OpenQareer no es una agencia de colocación: la vacante viene de una fuente pública y la candidatura se envía a la empresa."],\
"В архиве":["Archivada"],\
"В архиве с":["Archivada desde"],\
"Вакансии по этому городу или роли закрылись или ещё не появились. Откройте вакансии из каталога ниже или загрузите резюме: подберём похожие.":["Las vacantes de esta ciudad o puesto se han cerrado o aún no han aparecido. Abre las vacantes de abajo o sube tu currículum y buscaremos otras parecidas."],\
"Вакансии с процентом совпадения":["Ofertas con tu compatibilidad"],\
"Вакансий по этому городу или роли сейчас нет. Откройте актуальные вакансии каталога и откликайтесь на сайте работодателя.":["Ahora mismo no hay vacantes para esta ciudad o puesto. Mira las vacantes actuales y envía tu candidatura en la web de la empresa."],\
"Вакансия в архиве: {title}, {employer}, {place}.":["Vacante archivada: ",["title"],", ",["employer"],", ",["place"],"."],\
"Вакансия снята · OpenQareer":["Vacante retirada · OpenQareer"],\
"весь каталог":["todas las ofertas"],\
"вопросы интервью":["preguntas de entrevista"],\
"Все вакансии открыты бесплатно. После регистрации OpenQareer покажет процент совпадения с вашим резюме, проверит резюме на ATS и подготовит отклик, который вы одобрите.":["Todas las ofertas están abiertas gratis. Al registrarte, OpenQareer muestra la compatibilidad con tu currículum, revisa el currículum para ATS y prepara la candidatura que tú apruebas."],\
"Все открытые вакансии этой роли и города":["Todas las vacantes abiertas de este puesto y ciudad"],\
"Где":["Dónde"],\
"Загрузить резюме бесплатно":["Subir currículum gratis"],\
"зарплаты":["salarios"],\
"Источник":["Fuente"],\
"Источник не передал полный текст. Условия и требования — на сайте работодателя, кнопка «Открыть у работодателя».":["La fuente no envió el texto completo. Las condiciones y los requisitos están en la web de la empresa: botón «Abrir en la web de la empresa»."],\
"К содержимому":["Ir al contenido"],\
"Каталог пока пуст: ни одной вакансии с публичным адресом в пуле сейчас нет. Это состояние данных, а не ошибка страницы.":["La lista de vacantes está vacía ahora mismo. Vuelve más tarde."],\
"Навигационная цепочка":["Ruta de navegación"],\
"Ниже открытые вакансии в том же городе.":["Abajo hay vacantes abiertas en la misma ciudad."],\
"Ниже открытые вакансии той же роли в том же городе.":["Abajo hay vacantes abiertas del mismo puesto en la misma ciudad."],\
"О вакансии":["Sobre la oferta"],\
"Описание вакансии":["Descripción de la oferta"],\
"Опубликована":["Publicada"],\
"Отклик закрыт":["Candidatura cerrada"],\
"Откликнуться уже нельзя, рядом открытые вакансии той же роли.":["Ya no puedes enviar la candidatura; al lado hay vacantes abiertas del mismo puesto."],\
"Открытые вакансии в этом городе":["Vacantes abiertas en esta ciudad"],\
"Открыть у работодателя":["Abrir en la web de la empresa"],\
"Площадка сняла вакансию, а карточку без подтверждения источником мы не показываем. Откройте актуальные вакансии из каталога ниже или загрузите резюме: подберём похожие.":["El portal retiró la vacante. Abre las vacantes actuales de abajo o sube tu currículum y buscaremos otras parecidas."],\
"Площадок с этой вакансией":["Portales que la publican"],\
"Похожие открытые вакансии":["Vacantes abiertas parecidas"],\
"Похожих открытых вакансий сейчас нет. Откройте {link}.":["Ahora mismo no hay vacantes parecidas. Mira ",["link"],"."],\
"Проверена":["Comprobada"],\
"Проверить резюме на ATS":["Revisar tu currículum para ATS"],\
"Работодатель":["Empresa"],\
"Работодатель закрыл вакансию {date}, откликнуться на неё уже нельзя.":["La empresa cerró la vacante el ",["date"],"; ya no puedes enviar la candidatura."],\
"Раздел каталога пуст · OpenQareer":["Sección vacía · OpenQareer"],\
"Этой вакансии больше нет":["Esta oferta ya no está disponible"],\
"Эту вакансию сняли с площадки, и в каталоге её больше нет. Откройте актуальные вакансии и откликайтесь на сайте работодателя.":["Esta vacante se retiró del portal y ya no está en la lista. Mira las vacantes actuales y envía tu candidatura en la web de la empresa."],\
"catalog.filters.roles":["Puestos"],\
"Другие места":["Otros lugares"],\
"Другие роли":["Otros puestos"],\
"Другие роли — {place}":["Otros puestos — ",["place"]],\
"Места":["Lugares"],\
"Роли — {place}":["Puestos — ",["place"]],\
"Та же роль в других местах":["El mismo puesto en otros lugares"],\
"{heading} — страница {page} · OpenQareer":[["heading"]," — página ",["page"]," · OpenQareer"],\
"{role} — вакансии, {place}":["Empleos de ",["role"]," en ",["place"]],\
"{role} — удалённые вакансии":["Empleos remotos de ",["role"]],\
"Вакансии — {place}":["Empleos en ",["place"]],\
"Вакансии — страница {page} · OpenQareer":["Empleos — página ",["page"]," · OpenQareer"],\
"Вакансии в OpenQareer":["Ofertas en OpenQareer"],\
"Вакансии с релокацией":["Ofertas con reubicación"],\
"Каталог вакансий OpenQareer: сейчас в нём нет ни одной записи с публичным адресом.":["Catálogo de vacantes de OpenQareer: ahora mismo no hay ninguna."],\
"Работа с релокацией. {count}, где работодатель пишет о помощи с переездом.":["Trabajo con reubicación. ",["count"]," en las que la empresa menciona ayuda para mudarse."],\
"Свежие вакансии и удалённая работа · OpenQareer":["Vacantes recientes y trabajo remoto · OpenQareer"],\
"Свежие вакансии и удалённая работа. {count} с сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Vacantes recientes y trabajo remoto. ",["count"]," de webs de empresas y portales abiertos, cada una con fuente, fecha y enlace para postular."],\
"Удалённая работа и вакансии":["Trabajo remoto y vacantes"],\
"Удалённая работа: {count} на удалёнку. Отбор по должности и зарплате, отдельно вакансии без опыта. У каждой источник, дата и ссылка на отклик.":["Trabajo remoto: ",["count"]," a distancia. Filtra por cargo y salario; cada una con fuente, fecha y enlace para postular."],\
"Email не должен содержать символ «+»":["El correo no debe contener el carácter «+»"],\
"Email слишком длинный":["El correo es demasiado largo"],\
"Введите email":["Introduce tu correo"],\
"Введите имя":["Introduce tu nombre"],\
"Введите корректный email":["Introduce un correo válido"],\
"Введите пароль":["Introduce tu contraseña"],\
"Имя может содержать только буквы, пробелы, дефисы, апострофы и точки":["Un nombre solo puede contener letras, espacios, guiones, apóstrofos y puntos"],\
"Имя слишком длинное (максимум {max} символов)":["El nombre es demasiado largo (máximo ",["max"]," caracteres)"],\
"Пароль должен быть не короче {min} символов":["La contraseña debe tener al menos ",["min"]," caracteres"],\
"Пароль из одного повторяющегося символа слишком простой":["Una contraseña de un solo carácter repetido es demasiado sencilla"],\
"Пароль слишком длинный":["La contraseña es demasiado larga"],\
"В своей роли, активно":["Búsqueda activa en mi campo"],\
"Ищу работу":["Busco trabajo"],\
"Ищу, кем работать":["Buscando mi camino"],\
"Меняю профессию":["Cambio de profesión"],\
"Не знаю, какая роль мне подходит, или ищу первую работу":["No sé qué puesto me conviene, o busco mi primer trabajo"],\
"Осваиваюсь на новом месте, расту, меняю роль внутри компании":["Me estoy adaptando a un nuevo puesto, creciendo o cambiando de rol dentro de la empresa"],\
"Присматриваюсь":["Abierto a ofertas"],\
"Работаю":["Empleado"],\
"Работаю, смотрю предложения без спешки":["Trabajo y miro ofertas sin prisa"],\
"Хочу перейти в другую профессию":["Quiero pasar a otra profesión"],\
"Chancenkarte: балльная система":["Chancenkarte: sistema de puntos"],\
"Chancenkarte: признанная квалификация":["Chancenkarte: cualificación reconocida"],\
"EU Blue Card для IT-специалиста без диплома":["EU Blue Card para especialistas en IT sin título"],\
"EU Blue Card: общий порог":["EU Blue Card: umbral general"],\
"EU Blue Card: сниженный порог по предусмотренному основанию":["EU Blue Card: umbral reducido por un supuesto previsto"],\
"Skilled Worker: общий маршрут":["Skilled Worker: vía general"],\
"Армения":["Armenia"],\
"Безвизовый въезд не равен общему праву на работу":["La entrada sin visado no equivale a un derecho general a trabajar"],\
"Беларусь":["Bielorrusia"],\
"Великобритания":["Reino Unido"],\
"Виза для поиска работы: квалифицированный специалист":["Visado para buscar empleo: profesional cualificado"],\
"Виза для поиска работы: недавний выпускник рейтингового университета":["Visado para buscar empleo: titulados recientes de universidades de prestigio"],\
"Выпуск не более двух лет назад из университета из утверждённого списка 500 лучших.":["Titulación obtenida hace dos años como máximo en una universidad de la lista aprobada de las 500 mejores."],\
"Германия":["Alemania"],\
"Годовая виртуальная резиденция для удалённой работы":["Residencia virtual de un año para teletrabajar"],\
"Грузия":["Georgia"],\
"Для балльного маршрута нужен немецкий A1 или английский B2.":["La vía por puntos exige alemán A1 o inglés B2."],\
"Для местной работы иностранцу требуется оформленный единый ВНЖ и разрешение на работу.":["Para un empleo local, un extranjero necesita el permiso único de residencia y trabajo ya tramitado."],\
"Единый ВНЖ и разрешение на работу":["Permiso único de residencia y trabajo"],\
"Зарплата должна также достигать going rate по коду профессии.":["El salario debe alcanzar además el «going rate» del código de la ocupación."],\
"Испания":["España"],\
"Казахстан":["Kazajistán"],\
"Канада":["Canadá"],\
"Кипр":["Chipre"],\
"Код профессии должен подходить для Skilled Worker.":["El código de ocupación debe ser apto para Skilled Worker."],\
"Кыргызстан":["Kirguistán"],\
"Маршрут действует для IT-профессии, требующей навыков уровня высшего образования.":["La vía se aplica a profesiones IT que requieren competencias de nivel universitario."],\
"Минимум средств на проживание за месяц в {year} году.":["Fondos mínimos de manutención por mes en ",["year"],"."],\
"Минимум шесть баллов по официальной системе.":["Al menos seis puntos en el sistema oficial."],\
"Нужна полностью признанная профессиональная или академическая квалификация.":["Se requiere una cualificación profesional o académica plenamente reconocida."],\
"Нужна сопоставимая квалификация; работа должна соответствовать квалификации.":["Se requiere una cualificación comparable; el trabajo debe corresponder a ella."],\
"Нужно выполнить установленное требование к финансовой гарантии.":["Debes cumplir el requisito establecido de garantía económica."],\
"Нужно завершённое профессиональное или академическое обучение.":["Se requiere una formación profesional o académica completa."],\
"Нужно не менее трёх лет релевантного IT-опыта за последние семь лет.":["Se requieren al menos tres años de experiencia IT relevante en los últimos siete."],\
"Нужно подтвердить доход не ниже $3 500 в месяц.":["Debes acreditar ingresos de al menos 3.500 $ al mes."],\
"Нужно предложение квалифицированной работы не менее чем на шесть месяцев.":["Necesitas una oferta de empleo cualificado de al menos seis meses."],\
"Нужно предложение работы в IT не менее чем на шесть месяцев.":["Necesitas una oferta de empleo en IT de al menos seis meses."],\
"Нужно предложение работы от одобренного работодателя.":["Necesitas una oferta de un empleador autorizado."],\
"Нужно соответствовать профессиональному уровню 1–3 по классификации MOHRE.":["Debes cumplir el nivel profesional 1–3 de la clasificación de MOHRE."],\
"ОАЭ":["EAU"],\
"Общий порог валовой годовой зарплаты на {year} год.":["Umbral general de salario bruto anual para ",["year"],"."],\
"Обычно нужна зарплата не ниже £41 700 и ставки для конкретной профессии — применяется большая из них.":["Normalmente se exige un salario de al menos 41.700 £ y la tarifa de la ocupación concreta: se aplica la cifra más alta."],\
"Португалия":["Portugal"],\
"После подписания договора работодатель оформляет разрешение на работу, затем рабочую визу.":["Tras firmar el contrato, el empleador tramita el permiso de trabajo y después el visado de trabajo."],\
"Работа для граждан государств ЕАЭС":["Trabajo para la ciudadanía de los países de la Unión Económica Euroasiática"],\
"Работа должна выполняться для компании за пределами ОАЭ.":["El trabajo debe realizarse para una empresa de fuera de los EAU."],\
"Работодатель должен иметь разрешение Home Office на спонсорство.":["El empleador debe tener autorización del Home Office para patrocinar."],\
"Работодатель подаёт заявление на разрешение на работу после оформленного предложения.":["El empleador solicita el permiso de trabajo una vez formalizada la oferta."],\
"Рабочее разрешение по предложению работодателя":["Permiso de trabajo con oferta del empleador"],\
"Россия":["Rusia"],\
"Свободное передвижение граждан ЕС":["Libre circulación de la ciudadanía de la UE"],\
"Сербия":["Serbia"],\
"Сербия не входит в ЕАЭС. Для местной работы нужно подтвердить единый ВНЖ/разрешение или конкретное краткосрочное исключение по виду работы и сроку пребывания.":["Serbia no pertenece a la Unión Económica Euroasiática. Para un empleo local hay que acreditar el permiso único o una excepción concreta de corta duración según el tipo de trabajo y la estancia."],\
"Сингапур":["Singapur"],\
"Сниженный валовой годовой порог Blue Card на {year} год.":["Umbral reducido de salario bruto anual de la Blue Card para ",["year"],"."],\
"Сниженный порог применяется только к предусмотренным категориям.":["El umbral reducido solo se aplica a las categorías previstas."],\
"США":["EE. UU."],\
"Требуется медицинская страховка.":["Se requiere seguro médico."],\
"Требуется степень бакалавра или эквивалент.":["Se requiere un título de grado o equivalente."],\
"Турция":["Turquía"],\
"Узбекистан":["Uzbekistán"],\
"Черногория":["Montenegro"],\
"Global Talent: лидер в науке, искусстве или цифровых технологиях":["Global Talent: líder en ciencia, arte o tecnología digital"],\
"Graduate visa: после учёбы в Великобритании":["Graduate visa: tras estudiar en el Reino Unido"],\
"High Potential Individual: выпускник университета из списка":["High Potential Individual: titulados de universidades de la lista"],\
"Английский не ниже B2.":["Inglés mínimo B2."],\
"Безвизовое пребывание и удалённая работа на зарубежную компанию":["Estancia sin visado y teletrabajo para una empresa extranjera"],\
"Безвизовый въезд не даёт права работать в Грузии":["La entrada sin visado no da derecho a trabajar en Georgia"],\
"Безвизовый въезд не даёт права работать в ОАЭ":["La entrada sin visado no da derecho a trabajar en los EAU"],\
"Безвизовый въезд позволяет жить в Грузии, но с 1 марта 2026 года для работы на грузинского работодателя или своего дела там нужно право на работу.":["La entrada sin visado permite vivir en Georgia, pero desde el 1 de marzo de 2026 necesitas derecho a trabajar para emplearte en una empresa georgiana o montar allí tu negocio."],\
"Вместо диплома подходит опыт на похожей должности не меньше 2 лет.":["En lugar del título vale una experiencia de al menos 2 años en un puesto similar."],\
"Высококвалифицированный специалист в аккредитованной ИТ-компании":["Especialista altamente cualificado en una empresa IT acreditada"],\
"Высококвалифицированный специалист: общий порог":["Especialista altamente cualificado: umbral general"],\
"Граждане России въезжают без визы и могут находиться в Грузии 1 год.":["Los ciudadanos rusos entran sin visado y pueden quedarse 1 año en Georgia."],\
"Граждане России въезжают в ОАЭ без визы, но работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Los ciudadanos rusos entran en los EAU sin visado, pero está prohibido trabajar con visado de visitante o turista: hacen falta permiso de trabajo y visado de trabajo."],\
"Диплом университета из официального списка, полученный не более 5 лет назад; британские вузы не подходят.":["Título de una universidad de la lista oficial, obtenido hace 5 años como máximo; las universidades británicas no cuentan."],\
"Диплом уровня британского бакалавра, магистра или доктора.":["Título equivalente a un grado, máster o doctorado británico."],\
"Для удалённых сотрудников зарубежных компаний отдельного разрешения нет. Фрилансеру свободной профессии выдают ВНЖ до 3 лет; если для профессии нужен допуск, он должен быть получен; после 45 лет нужна достаточная пенсионная обеспеченность.":["No hay un permiso específico para quienes teletrabajan para empresas extranjeras. A los freelance de profesiones liberales se les concede residencia de hasta 3 años; si la profesión exige habilitación, debes tenerla; a partir de los 45 años hace falta una previsión de pensión suficiente."],\
"Закон о трудовой миграции не применяется к услугам для нерезидента, связанным с его деятельностью за пределами Грузии; работа на грузинские компании требует права на работу.":["La ley de migración laboral no se aplica a los servicios prestados a un no residente para su actividad fuera de Georgia; trabajar para empresas georgianas exige derecho a trabajar."],\
"Зарплата не ниже €2 500 в месяц до налогов.":["Salario de al menos 2.500 € brutos al mes."],\
"Зарплата не ниже 750 000 ₽ за квартал.":["Salario de al menos 750.000 ₽ por trimestre."],\
"Зарплата не ниже 83 500 ₽ в месяц.":["Salario de al menos 83.500 ₽ al mes."],\
"Компания должна быть внесена в реестр компаний иностранного капитала.":["La empresa debe figurar en el registro de empresas de capital extranjero."],\
"Компания должна иметь государственную аккредитацию в области информационных технологий.":["La empresa debe tener acreditación estatal en tecnologías de la información."],\
"Компания иностранного капитала: опыт от 2 лет":["Empresa de capital extranjero: experiencia de 2 años o más"],\
"Компания иностранного капитала: профильное образование":["Empresa de capital extranjero: formación específica"],\
"Минимум €3 500 чистого дохода в месяц; +20% для партнёра и +15% на каждого ребёнка.":["Ingresos netos de al menos 3.500 € al mes; +20 % por la pareja y +15 % por cada hijo."],\
"Не меньше £1 270 на счёте 28 дней подряд перед подачей.":["Al menos 1.270 £ en cuenta durante 28 días seguidos antes de solicitarlo."],\
"Нужен оффер от ИТ-компании.":["Necesitas una oferta de una empresa IT."],\
"Нужен работодатель в России, который приглашает специалиста.":["Necesitas un empleador en Rusia que invite al especialista."],\
"Нужен трудовой договор с компанией иностранного капитала не менее чем на 2 года.":["Necesitas un contrato de trabajo de al menos 2 años con una empresa de capital extranjero."],\
"Нужна медицинская страховка с амбулаторным и стационарным лечением.":["Necesitas un seguro médico con atención ambulatoria y hospitalaria."],\
"Нужна рекомендация уполномоченной организации или признанная премия.":["Necesitas la recomendación de una entidad autorizada o un premio reconocido."],\
"Нужно высшее образование, подходящее к должности.":["Necesitas estudios superiores acordes con el puesto."],\
"Нужно разрешение на работу или патент; граждан ЕАЭС это не касается.":["Se necesita permiso de trabajo o patente; no se aplica a la ciudadanía de la Unión Económica Euroasiática."],\
"Общая зона передвижения для граждан Ирландии":["Zona de libre circulación para la ciudadanía irlandesa"],\
"Подать можно, находясь в Великобритании по студенческой визе и окончив британскую программу; виза на 2 года при подаче до 31.12.2026, на 18 месяцев — с 01.01.2027.":["Puedes solicitarlo si estás en el Reino Unido con visado de estudiante y has terminado un programa británico; el visado dura 2 años si lo pides hasta el 31.12.2026 y 18 meses desde el 01.01.2027."],\
"Право на работу через грузинского работодателя":["Derecho a trabajar a través de un empleador georgiano"],\
"Работа на компанию, зарегистрированную за рубежом, или на зарубежных клиентов.":["Trabajo para una empresa registrada en el extranjero o para clientes extranjeros."],\
"Работать можно у работодателя, получившего разрешение на привлечение иностранных работников.":["Puedes trabajar para un empleador con autorización para contratar extranjeros."],\
"Работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Está prohibido trabajar con visado de visitante o turista: necesitas permiso de trabajo y visado de trabajo."],\
"Разрешение для свободной профессии (фриланс)":["Permiso para profesiones liberales (freelance)"],\
"Разрешение на работу или патент":["Permiso de trabajo o patente"],\
"С 1 марта 2026 года иностранцу для работы в Грузии нужно право на работу. Его оформляет местный работодатель, затем выдаётся рабочая виза D1 или рабочий ВНЖ.":["Desde el 1 de marzo de 2026, un extranjero necesita derecho a trabajar para emplearse en Georgia. Lo tramita el empleador local y después se expide el visado de trabajo D1 o la residencia por trabajo."],\
"IT-виза для специалистов в сфере ИТ":["Visado IT para especialistas en tecnologías de la información"],\
"IT-виза до трёх лет выдаётся специалистам в сфере ИТ, инвесторам и учредителям резидентов IT-парка.":["El visado IT de hasta tres años se concede a especialistas en tecnologías de la información, inversores y fundadores de empresas residentes del IT Park."],\
"Без визы можно находиться не более 180 дней в году. Отдельной визы или ВНЖ для удалённой работы нет: для более долгого пребывания нужен ВНЖ по другому основанию.":["Sin visado puedes estar como máximo 180 días al año. No hay un visado ni permiso de residencia específico para teletrabajar: para quedarte más tiempo necesitas un permiso por otro motivo."],\
"Безвизовый въезд не даёт права работать":["La entrada sin visado no da derecho a trabajar"],\
"Безвизовый въезд не даёт права работать: работать в Турции можно только по разрешению на работу.":["La entrada sin visado no da derecho a trabajar: en Turquía solo puedes trabajar con permiso de trabajo."],\
"Безвизовый въезд не даёт права работать: работать в Черногории можно только на должности, на которую выдано разрешение.":["La entrada sin visado no da derecho a trabajar: en Montenegro solo puedes trabajar en el puesto para el que se ha concedido el permiso."],\
"Виза Neo Nomad для удалённой работы":["Visado Neo Nomad para teletrabajo"],\
"Виза для удалённой работы; работать по найму в Казахстане по ней нельзя.":["Visado para teletrabajar; no permite trabajar contratado en Kazajistán."],\
"Виза и временное проживание выдаются на срок разрешения, полученного работодателем.":["El visado y la residencia temporal duran lo mismo que la autorización obtenida por el empleador."],\
"Виза цифрового кочевника":["Visado de nómada digital"],\
"ВНЖ на 9 месяцев для поиска работы после учёбы или исследований в Черногории":["Permiso de residencia de 9 meses para buscar empleo tras estudiar o investigar en Montenegro"],\
"ВНЖ по работе через армянского работодателя":["Residencia por trabajo con un empleador armenio"],\
"ВНЖ цифрового кочевника на срок до двух лет":["Permiso de residencia para nómadas digitales de hasta dos años"],\
"Граждане России въезжают в Армению без визы.":["Los ciudadanos rusos entran en Armenia sin visado."],\
"Запрос на ВНЖ по работе подаёт работодатель через систему workpermit.am.":["El empleador solicita la residencia por trabajo a través de workpermit.am."],\
"Заявление оценивается по государственной политике в отношении иностранной рабочей силы.":["La solicitud se evalúa según la política estatal sobre mano de obra extranjera."],\
"Иностранец может работать по найму только при подтверждении права на трудовую деятельность, полученном работодателем.":["Un extranjero solo puede trabajar contratado si el empleador obtiene la confirmación del derecho a trabajar."],\
"Медицинская страховка на весь срок с покрытием не меньше 30 000 €.":["Seguro médico para toda la estancia con cobertura de al menos 30.000 €."],\
"Найм иностранца на вакансию подтверждает Министерство труда и социальных дел.":["El Ministerio de Trabajo y Asuntos Sociales confirma la contratación de un extranjero para el puesto."],\
"Нужен диплом о высшем образовании.":["Se requiere un título universitario."],\
"Нужен договор или документ о работе в электронном виде на зарубежную компанию или свою компанию, зарегистрированную в другой стране.":["Necesitas un contrato o documento electrónico de trabajo con una empresa extranjera o con tu propia empresa registrada en otro país."],\
"Нужен договор с компанией или письмо о проекте, если вы работаете на себя.":["Necesitas un contrato con una empresa o una carta del proyecto si trabajas por tu cuenta."],\
"Нужна медицинская страховка.":["Necesitas un seguro médico."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет; граждане России въезжают без визы без ограничения срока.":["Se necesita la recomendación de la dirección del IT Park. No hay un visado específico para teletrabajo; los ciudadanos rusos entran sin visado y sin límite de estancia."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет.":["Necesitas la recomendación de la dirección del IT Park. No hay un visado específico para teletrabajo."],\
"Нужно письменное предложение работодателя на конкретную должность.":["Necesitas una propuesta por escrito del empleador para un puesto concreto."],\
"Нужны документы об образовании и квалификации.":["Necesitas documentos de estudios y cualificación."],\
"Нужны образование, квалификация и опыт для предстоящей работы, справка о несудимости и медстраховка.":["Necesitas estudios, cualificación y experiencia para el trabajo, certificado de antecedentes penales y seguro médico."],\
"Общего ВНЖ для поиска работы нет. После окончания учёбы или исследований в Черногории можно получить ВНЖ на 9 месяцев для поиска работы.":["No hay un permiso general para buscar empleo. Tras estudiar o investigar en Montenegro puedes obtener un permiso de residencia de 9 meses para buscarlo."],\
"Подтверждение для иностранного работника получает работодатель в Агентстве миграции.":["El empleador obtiene la confirmación para el trabajador extranjero en la Agencia de Migración."],\
"Подтверждение права на трудовую деятельность через работодателя":["Confirmación del derecho a trabajar a través del empleador"],\
"Постоянный доход из зарубежных источников не меньше $3 000 в месяц.":["Ingresos estables de fuentes extranjeras de al menos 3.000 $ al mes."],\
"Работать без разрешения нельзя; заявление подают в министерство или через консульство.":["No se puede trabajar sin permiso; la solicitud se presenta en el ministerio o a través del consulado."],\
"Работать можно только по трудовому договору и специальному разрешению, которое получает наниматель.":["Solo se puede trabajar con contrato laboral y un permiso especial que obtiene el empleador."],\
"Разрешение выдают с учётом заключения областного комитета по труду, если вакансию не могут занять граждане и постоянно проживающие.":["El permiso se concede teniendo en cuenta el dictamen del comité regional de trabajo, si el puesto no puede cubrirse con nacionales o residentes permanentes."],\
"Разрешение на временное проживание и работу":["Permiso de residencia temporal y trabajo"],\
"Разрешение на работу по предложению работодателя":["Permiso de trabajo con oferta del empleador"],\
"Разрешение работодателю на привлечение иностранного работника":["Permiso al empleador para contratar a un trabajador extranjero"],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка, Россия в нём есть.":["Primero se necesita un certificado del Ministerio de Cultura y Turismo en digitalnomads.goturkiye.com; el visado es para las nacionalidades de una lista, y Rusia figura en ella."],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка.":["Primero necesitas un certificado del Ministerio de Cultura y Turismo en digitalnomads.goturkiye.com; el visado es para las nacionalidades de una lista."],\
"Специальное разрешение нанимателю":["Permiso especial para el empleador"],\
"Справка выдаётся по профессиям из перечня востребованных в приоритетных отраслях; с ней можно искать работу самому.":["El certificado se expide para profesiones de la lista de las demandadas en sectores prioritarios; con él puedes buscar empleo por tu cuenta."],\
"Справка для самостоятельного трудоустройства":["Certificado para buscar empleo por cuenta propia"],\
"Также проверяются средства на проживание и жильё; размер средств закон не называет. ВНЖ выдаётся до двух лет и продлевается ещё на два.":["También se comprueban los medios de vida y el alojamiento; la ley no fija la cuantía. El permiso se concede por hasta dos años y se prorroga otros dos."],\
"Также проверяются средства на проживание и жильё.":["También se comprueban los medios de vida y el alojamiento."],\
"Безвизовый въезд и региональные права на работу":["Entrada sin visado y derechos de trabajo regionales"],\
"Гражданство или право на работу в стране":["Nacionalidad o derecho a trabajar en el país"],\
"Домашний рынок":["Tu mercado local"],\
"Международная удалёнка":["Teletrabajo internacional"],\
"Переезд под оффер компании":["Mudanza con oferta de empresa"],\
"Право на работу проверяется по гражданству и стране назначения.":["El derecho a trabajar se comprueba según la nacionalidad y el país de destino."],\
"Самостоятельный поиск работы":["Búsqueda de empleo por tu cuenta"],\
"GDRFA Dubai: виртуальная рабочая резиденция — работа на компанию вне ОАЭ, доход от $3 500 в месяц":["GDRFA Dubai: residencia virtual de trabajo — empleo en una empresa de fuera de los EAU, ingresos desde 3.500 $ al mes"],\
"GOV.UK: Common Travel Area — граждане Ирландии живут и работают без разрешения (ред. 01.01.2026)":["GOV.UK: Common Travel Area — la ciudadanía irlandesa vive y trabaja sin permiso (vers. 01.01.2026)"],\
"GOV.UK: Global Talent — лидеры науки, искусства и цифровых технологий":["GOV.UK: Global Talent — líderes en ciencia, arte y tecnología digital"],\
"GOV.UK: Graduate visa — после британской программы по студенческой визе":["GOV.UK: Graduate visa — tras un programa británico con visado de estudiante"],\
"GOV.UK: High Potential Individual — £1 270 на счёте 28 дней подряд":["GOV.UK: High Potential Individual — 1.270 £ en cuenta durante 28 días seguidos"],\
"GOV.UK: High Potential Individual — английский не ниже B2":["GOV.UK: High Potential Individual — inglés mínimo B2"],\
"GOV.UK: High Potential Individual — диплом университета из списка за последние 5 лет":["GOV.UK: High Potential Individual — título de una universidad de la lista en los últimos 5 años"],\
"GOV.UK: гостевая виза — разрешённые деловые действия, для другой работы нужна рабочая виза":["GOV.UK: visado de visitante — actividades de negocios permitidas; para otro trabajo hace falta visado de trabajo"],\
"GOV.UK: требования Skilled Worker, минимальная зарплата и ставка профессии":["GOV.UK: requisitos de Skilled Worker, salario mínimo y tarifa de la ocupación"],\
"Migration Department of Cyprus: Digital Nomad Visa — кто может подать":["Migration Department of Cyprus: Digital Nomad Visa — quién puede solicitarlo"],\
"Migration Department of Cyprus: документы Digital Nomad — доход, надбавки за семью, страховка (v.19.03.2025)":["Migration Department of Cyprus: documentos de Digital Nomad — ingresos, suplementos por familia, seguro (v.19.03.2025)"],\
"Migration Department of Cyprus: компании иностранного капитала — от €2 500 в месяц, контракт от 2 лет":["Migration Department of Cyprus: empresas de capital extranjero — desde 2.500 € al mes, contrato de al menos 2 años"],\
"Migration Department of Cyprus: основания для работы иностранцев":["Migration Department of Cyprus: supuestos para el empleo de extranjeros"],\
"Визовые правила Беларуси (постановление Совмина № 464 от 14.09.2026), п. 12: категории въездных виз":["Normas de visados de Bielorrusia (decreto del Consejo de Ministros n.º 464 de 14.09.2026), punto 12: categorías de visados de entrada"],\
"Генконсульство Турции в Нью-Йорке: виза цифрового кочевника, диплом вуза (2026)":["Consulado General de Turquía en Nueva York: visado de nómada digital, título universitario (2026)"],\
"Генконсульство Турции в Хьюстоне: виза цифрового кочевника, список гражданств и документы (2026)":["Consulado General de Turquía en Houston: visado de nómada digital, lista de nacionalidades y documentos (2026)"],\
"Договор о Евразийском экономическом союзе, статья 97":["Tratado de la Unión Económica Euroasiática, artículo 97"],\
"Европейский союз: право граждан ЕС работать в другой стране ЕС":["Unión Europea: derecho de la ciudadanía de la UE a trabajar en otro país de la UE"],\
"Единая контактная точка Черногории: разрешение на временное проживание и работу":["Punto de contacto único de Montenegro: permiso de residencia temporal y trabajo"],\
"Закон Беларуси «О внешней трудовой миграции» в редакции Закона № 233-З, ст. 25 и 28: специальное разрешение нанимателю":["Ley de Bielorrusia «Sobre la migración laboral exterior», en la redacción de la Ley n.º 233-Z, arts. 25 y 28: permiso especial para el empleador"],\
"Закон Германии о пребывании (AufenthG), § 21: разрешение для свободных профессий":["Ley de Residencia de Alemania (AufenthG), § 21: permiso para profesiones liberales"],\
"Закон Грузии «О правовом статусе иностранцев и лиц без гражданства» (ред. от 25.06.2026): виды виз и ВНЖ":["Ley de Georgia «Sobre el estatuto jurídico de extranjeros y apátridas» (vers. de 25.06.2026): tipos de visado y residencia"],\
"Закон Грузии «О трудовой миграции» (ред. от 25.06.2026): право на работу с 1 марта 2026 года":["Ley de Georgia «Sobre la migración laboral» (vers. de 25.06.2026): derecho a trabajar desde el 1 de marzo de 2026"],\
"Закон РК «О миграции населения», ст. 1, 35–37: разрешение работодателю и справка для самостоятельного трудоустройства":["Ley de Kazajistán «Sobre la migración de la población», arts. 1 y 35–37: permiso para el empleador y certificado para buscar empleo por cuenta propia"],\
"Закон Турции № 6458 об иностранцах, ст. 30–31: виды вида на жительство":["Ley de Turquía n.º 6458 sobre extranjeros, arts. 30–31: tipos de permiso de residencia"],\
"Закон Турции № 6735 о международной рабочей силе, ст. 6–7: работа только по разрешению":["Ley de Turquía n.º 6735 sobre la mano de obra internacional, arts. 6–7: solo se trabaja con permiso"],\
"Закон Узбекистана «О занятости населения», ст. 107 и 111: подтверждение права на трудовую деятельность":["Ley de Uzbekistán «Sobre el empleo de la población», arts. 107 y 111: confirmación del derecho a trabajar"],\
"Закон Черногории об иностранцах (Sl. list CG 12/2018), ст. 38: цели временного проживания и ВНЖ на 9 месяцев для поиска работы после учёбы или исследований":["Ley de Extranjería de Montenegro (Sl. list CG 12/2018), art. 38: fines de la residencia temporal y permiso de 9 meses para buscar empleo tras estudiar o investigar"],\
"Изменения Закона Черногории об иностранцах (Sl. list CG 3/2026), ст. 18 и 60a: виза D и ВНЖ цифрового кочевника":["Reformas de la Ley de Extranjería de Montenegro (Sl. list CG 3/2026), arts. 18 y 60a: visado D y residencia para nómadas digitales"],\
"МВД Германии: пороги зарплаты EU Blue Card на {year} год":["Ministerio del Interior de Alemania: umbrales salariales de la EU Blue Card para ",["year"]],\
"МИД Армении: граждане России въезжают без визы по всем видам паспортов":["Ministerio de Asuntos Exteriores de Armenia: los ciudadanos rusos entran sin visado con cualquier tipo de pasaporte"],\
"МИД Армении: при безвизовом режиме — не более 180 дней в году":["Ministerio de Asuntos Exteriores de Armenia: en régimen sin visado, máximo 180 días al año"],\
"МИД Грузии: граждане России въезжают без визы и пребывают 1 год (постановление № 255)":["Ministerio de Asuntos Exteriores de Georgia: los ciudadanos rusos entran sin visado y permanecen 1 año (decreto n.º 255)"],\
"МИД Казахстана: виза Neo Nomad (B12-1) для удалённой работы, доход от $3 000 в месяц":["Ministerio de Asuntos Exteriores de Kazajistán: visado Neo Nomad (B12-1) para teletrabajo, ingresos desde 3.000 $ al mes"],\
"МИД ОАЭ: перечень стран с безвизовым въездом":["Ministerio de Asuntos Exteriores de los EAU: lista de países con entrada sin visado"],\
"Официальный портал ОАЭ: виза для поиска работы и критерии образования/квалификации":["Portal oficial de los EAU: visado para buscar empleo y criterios de estudios y cualificación"],\
"Официальный портал ОАЭ: оффер, договор, разрешение на работу и рабочая виза":["Portal oficial de los EAU: oferta, contrato, permiso de trabajo y visado de trabajo"],\
"Официальный портал ОАЭ: работа по гостевой или туристической визе запрещена":["Portal oficial de los EAU: prohibido trabajar con visado de visitante o turista"],\
"Посольство Германии: средства на проживание для Chancenkarte":["Embajada de Alemania: fondos de manutención para la Chancenkarte"],\
"Постановление Кабмина Узбекистана № 408, приложения 4 и 5: категории виз, IT-виза и безвизовый режим":["Decreto del Gabinete de Ministros de Uzbekistán n.º 408, anexos 4 y 5: categorías de visados, visado IT y régimen sin visado"],\
"Правительство Германии: Chancenkarte, условия и баллы":["Gobierno de Alemania: Chancenkarte, requisitos y puntos"],\
"Правительство Германии: требования EU Blue Card":["Gobierno de Alemania: requisitos de la EU Blue Card"],\
"Правительство Сербии: виза D выдаётся под найденную работу":["Gobierno de Serbia: el visado D se concede con un empleo ya encontrado"],\
"Правительство Сербии: единый ВНЖ и разрешение на работу для иностранцев":["Gobierno de Serbia: permiso único de residencia y trabajo para extranjeros"],\
"Правительство Сербии: цифровые кочевники — налоговые льготы без отдельного ВНЖ":["Gobierno de Serbia: nómadas digitales — ventajas fiscales sin permiso de residencia específico"],\
"Служба миграции и гражданства Армении, workpermit.am: ВНЖ по работе оформляет работодатель, граждане ЕАЭС освобождены":["Servicio de Migración y Ciudadanía de Armenia, workpermit.am: el empleador tramita la residencia por trabajo; la ciudadanía de la Unión Económica Euroasiática está exenta"],\
"Служба миграции и гражданства Армении: основания временного вида на жительство":["Servicio de Migración y Ciudadanía de Armenia: motivos del permiso de residencia temporal"],\
"Федеральный закон № 114-ФЗ (ред. от 26.06.2026), статья 25.6: виды обыкновенных виз":["Ley Federal n.º 114-FZ (vers. de 26.06.2026), artículo 25.6: tipos de visado ordinario"],\
"Федеральный закон № 115-ФЗ (ред. от 26.07.2026), статьи 13 и 13.2: разрешение на работу, патент, ВКС":["Ley Federal n.º 115-FZ (vers. de 26.07.2026), artículos 13 y 13.2: permiso de trabajo, patente, especialistas altamente cualificados"],\
"Безвизовый въезд для вашего гражданства не проверен: уточните на официальном сайте страны.":["La entrada sin visado para tu nacionalidad no está comprobada: consúltalo en la web oficial del país."],\
"Вы гражданин страны: разрешение на работу не нужно.":["Tienes la nacionalidad de este país: no necesitas permiso de trabajo."],\
"Для вашего гражданства проверенного пути на работу нет: правила по остальным путям мы ещё не сверили с официальными источниками.":["No hay una vía verificada para trabajar con tu nacionalidad: aún no hemos contrastado las demás vías con fuentes oficiales."],\
"Официальные правила не дают иностранцу пути на работу в этой стране по вашим ответам.":["Según tus respuestas, la normativa oficial no ofrece a un extranjero ninguna vía para trabajar en este país."],\
"По вашим ответам есть препятствие.":["Según tus respuestas, hay un obstáculo."],\
"Порог: {amount} в год.":["Umbral: ",["amount"]," al año."],\
"Порог: {amount} в месяц.":["Umbral: ",["amount"]," al mes."],\
"Порог: {amount} на счёте.":["Umbral: ",["amount"]," en cuenta."],\
"приложение OpenQareer":["app de OpenQareer"],\
"Приложение OpenQareer":["App de OpenQareer"],\
"Яндекс Браузер":["Yandex Browser"],\
"важно":["importante"],\
"высокий риск":["riesgo alto"],\
"Личные данные открыты":["Datos personales públicos"],\
"низкий риск":["riesgo bajo"],\
"Нужно проверить сейчас":["Revisar ahora"],\
"полезно":["útil"],\
"Полезные доказательства":["Pruebas útiles"],\
"Расхождения с резюме":["No coincide con tu currículum"],\
"Устаревшие профили":["Perfiles desactualizados"],\
"{count, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["count","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"{source} Города: {cities}.":[["source"]," Ciudades: ",["cities"],"."],\
"Бразилия":["Brasil"],\
"Вакансии, открытые сейчас в крупных городах: сколько их и сколько из них удалённых.":["Vacantes abiertas ahora en las grandes ciudades: cuántas hay y cuántas son remotas."],\
"Вакансии, открытые сейчас в крупных городах: сколько их, где они и на какие роли.":["Vacantes abiertas ahora en las grandes ciudades: cuántas hay, dónde están y para qué puestos."],\
"Зарплаты в вакансиях":["Salarios en las ofertas"],\
"Источник: открытый каталог OpenQareer. Выборка: {sample} с вилкой «от — до», {date}.":["Fuente: catálogo abierto de empleo de OpenQareer. Muestra: ",["sample"]," con rango salarial, ",["date"],"."],\
"Источник: открытый каталог OpenQareer. Выборка: {sample}, {date}.":["Fuente: catálogo abierto de empleo de OpenQareer. Muestra: ",["sample"],", ",["date"],"."],\
"Медиана вилок {per} до налогов. Половина вилок лежит между {low} и {high}.":["Mediana de los rangos salariales, en bruto ",["per"],". La mitad de los rangos está entre ",["low"]," y ",["high"],"."],\
"Обновлено {date}":["Actualizado el ",["date"]],\
"открыто в крупных городах на {date}":["abiertas en las grandes ciudades a ",["date"]],\
"Отчёты о рынке":["Informes de mercado"],\
"Посчитать зарплату на руки":["Calcular el sueldo neto"],\
"Рынок труда в Бразилии в {year} году":["Mercado laboral en Brasil en ",["year"]],\
"Рынок труда в Германии в {year} году":["Mercado laboral en Alemania en ",["year"]],\
"Рынок труда в Испании в {year} году":["Mercado laboral en España en ",["year"]],\
"Рынок труда в США и Великобритании в {year} году":["Mercado laboral en EE. UU. y Reino Unido en ",["year"]],\
"Рынок труда во Франции в {year} году":["Mercado laboral en Francia en ",["year"]],\
"Составить резюме под вакансию":["Adaptar el currículum a una oferta"],\
"Франция":["Francia"],\
"Цифры обновляются, загляните через пару минут.":["Las cifras se están actualizando. Vuelve en un par de minutos."],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"{lower} – {upper} в год":[["lower"]," – ",["upper"]," al año"],\
"{role}: зарплата в США в {year} году":[["role"],": sueldo en Estados Unidos en ",["year"]],\
"Берём вакансии с вилкой за год в долларах. Отдельно считаем медиану нижней и верхней границы. Уровень, где вакансий с вилкой меньше {minimum}, не показываем. Пересчёт каждый день.":["Usamos las ofertas con un rango salarial anual en dólares. Calculamos por separado la mediana del límite inferior y del superior. No mostramos los niveles con menos de ",["minimum"]," ofertas con rango salarial. Se recalcula cada día."],\
"Вакансий с вилкой «от — до» пока меньше {minimum}, поэтому медиану не публикуем.":["Por ahora hay menos de ",["minimum"]," ofertas con un rango «desde – hasta», así que no publicamos la mediana."],\
"Вилки из открытых вакансий: у каждой цифры есть выборка, валюта и дата.":["Rangos salariales de ofertas abiertas: cada cifra indica su muestra, moneda y fecha."],\
"Вопросы на собеседовании по профессии":["Preguntas de entrevista para esta profesión"],\
"Все зарплаты по профессиям и странам":["Todos los salarios por profesión y país"],\
"Все уровни":["Todos los niveles"],\
"Выборка: {sample} с вилкой за 90 дней":["Muestra: ",["sample"]," con rango salarial en los últimos 90 días"],\
"Где больше всего вакансий в Великобритании?":["¿Dónde hay más ofertas de empleo en el Reino Unido?"],\
"Где больше всего вакансий в Германии?":["¿Dónde hay más ofertas de empleo en Alemania?"],\
"Где больше всего вакансий в Испании?":["¿Dónde hay más ofertas de empleo en España?"],\
"Где больше всего вакансий в США?":["¿Dónde hay más ofertas de empleo en Estados Unidos?"],\
"Где больше всего вакансий во Франции?":["¿Dónde hay más ofertas de empleo en Francia?"],\
"Где искать: города с вакансиями":["Dónde buscar: ciudades con ofertas"],\
"Дата: {date}":["Fecha: ",["date"]],\
"до налогов. Половина вакансий платит":["brutos. La mitad de las ofertas paga"],\
"Зарплаты":["Salarios"],\
"Зарплаты · обновлено {date}":["Salarios · actualizado el ",["date"]],\
"Зарплаты в Великобритании в вакансиях":["Salarios en las ofertas de empleo del Reino Unido"],\
"Зарплаты в Германии в вакансиях":["Salarios en las ofertas de empleo de Alemania"],\
"Зарплаты в Испании в вакансиях":["Salarios en las ofertas de empleo de España"],\
"Зарплаты в США в вакансиях":["Salarios en las ofertas de empleo de Estados Unidos"],\
"Зарплаты во Франции в вакансиях":["Salarios en las ofertas de empleo de Francia"],\
"Зарплаты по профессиям и странам":["Salarios por profesión y país"],\
"Зарплаты по странам · по вакансиям":["Salarios por país · según las ofertas"],\
"Источник: {source}. Выборка: {sample} с вилкой «от — до». Данные на {date}.":["Fuente: ",["source"],". Muestra: ",["sample"]," con rango «desde – hasta». Datos a ",["date"],"."],\
"Источник: вакансии открытого каталога OpenQareer, в которых названы США":["Fuente: ofertas del catálogo abierto de OpenQareer que mencionan Estados Unidos"],\
"Как считаются эти цифры?":["¿Cómo se calculan estas cifras?"],\
"Какую зарплату предлагают вакансии в Великобритании?":["¿Qué sueldo ofrecen las ofertas de empleo en el Reino Unido?"],\
"Какую зарплату предлагают вакансии в Германии?":["¿Qué sueldo ofrecen las ofertas de empleo en Alemania?"],\
"Какую зарплату предлагают вакансии в Испании?":["¿Qué sueldo ofrecen las ofertas de empleo en España?"],\
"Какую зарплату предлагают вакансии в США?":["¿Qué sueldo ofrecen las ofertas de empleo en Estados Unidos?"],\
"Какую зарплату предлагают вакансии во Франции?":["¿Qué sueldo ofrecen las ofertas de empleo en Francia?"],\
"Коротко:":["En resumen:"],\
"Медиана вилок":["Mediana de los rangos publicados"],\
"Медиана вилок в вакансиях — {median} {per} до налогов, половина вакансий платит {range}. Выборка: {sample} с вилкой «от — до», {source}, {date}.":["La mediana de los rangos publicados en las ofertas es de ",["median"]," ",["per"]," brutos; la mitad de las ofertas paga ",["range"],". Muestra: ",["sample"]," con rango «desde – hasta», ",["source"],", ",["date"],"."],\
"Налоги в вакансиях не указаны.":["Las ofertas no indican si es antes o después de impuestos."],\
"Открытый каталог OpenQareer, {date}.":["Catálogo abierto de OpenQareer, ",["date"],"."],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}":["catálogo abierto de ofertas de OpenQareer, principales ciudades: ",["cities"]],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}; доски: {boards}":["catálogo abierto de ofertas de OpenQareer, principales ciudades: ",["cities"],"; portales: ",["boards"]],\
"Сколько зарабатывают в Великобритании по вакансиям в {year} году":["Cuánto se gana en el Reino Unido según las ofertas de empleo de ",["year"]],\
"Сколько зарабатывают в Германии по вакансиям в {year} году":["Cuánto se gana en Alemania según las ofertas de empleo de ",["year"]],\
"Сколько зарабатывают в Испании по вакансиям в {year} году":["Cuánto se gana en España según las ofertas de empleo de ",["year"]],\
"Сколько зарабатывают в США по вакансиям в {year} году":["Cuánto se gana en Estados Unidos según las ofertas de empleo de ",["year"]],\
"Сколько зарабатывают во Франции по вакансиям в {year} году":["Cuánto se gana en Francia según las ofertas de empleo de ",["year"]],\
"Сколько платят по профессии {role} в США?":["¿Cuánto se paga a un ",["role"]," en Estados Unidos?"],\
"Суммы в долларах США за год":["Importes anuales en dólares estadounidenses"],\
"Типичная вилка в вакансиях США по профессии {role}: от {lower} до {upper} в год. {taxes} Выборка: {sample} с вилкой, {date}.":["Rango habitual en las ofertas de EE. UU. para ",["role"],": de ",["lower"]," a ",["upper"]," al año. ",["taxes"]," Muestra: ",["sample"]," con rango, ",["date"],"."],\
"Уровень не указан":["Nivel no indicado"],\
"Частые вопросы о зарплате в Великобритании":["Preguntas frecuentes sobre el sueldo en el Reino Unido"],\
"Частые вопросы о зарплате в Германии":["Preguntas frecuentes sobre el sueldo en Alemania"],\
"Частые вопросы о зарплате в Испании":["Preguntas frecuentes sobre el sueldo en España"],\
"Частые вопросы о зарплате в США":["Preguntas frecuentes sobre el sueldo en Estados Unidos"],\
"Частые вопросы о зарплате во Франции":["Preguntas frecuentes sobre el sueldo en Francia"],\
"Это суммы до налогов.":["Son importes brutos."],\
"Это суммы на руки.":["Son importes netos."],\
"В задачах роли — «{quote}». Какой результат здесь ждут в первые месяцы?":["El puesto incluye «",["quote"],"». ¿Qué resultado esperas aquí en los primeros meses?"],\
"В задачах роли — «{quote}». Расскажите о похожей задаче: что сделали вы и чем она закончилась?":["El puesto incluye «",["quote"],"». Cuéntame una tarea parecida. ¿Qué hiciste y cómo terminó?"],\
"В описании вакансии — «{quote}». Какой ваш опыт ближе всего к этому?":["La descripción de la oferta dice «",["quote"],"». ¿Qué parte de tu experiencia se acerca más a esto?"],\
"В описании вакансии — «{quote}». Что в этом сейчас главное для команды?":["La descripción de la oferta dice «",["quote"],"». ¿Qué es lo más importante ahora mismo para el equipo en esto?"],\
"В требованиях — «{quote}». В каких задачах это понадобится в первую очередь?":["Los requisitos mencionan «",["quote"],"». ¿Qué tareas lo necesitarán primero?"],\
"В требованиях — «{quote}». На каком примере вы покажете этот опыт?":["Los requisitos mencionan «",["quote"],"». ¿Qué ejemplo muestra esta experiencia?"],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} в каталоге":[["count","plural",{"one":["oferta"],"other":["ofertas"]}]," en el catálogo"],\
"{count, plural, one {источник} few {источника} many {источников} other {источника}}":[["count","plural",{"one":["fuente"],"other":["fuentes"]}]],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}}":[["count","plural",{"one":["empresa"],"other":["empresas"]}]],\
"{count, plural, one {новая вакансия за сутки} few {новые вакансии за сутки} many {новых вакансий за сутки} other {новой вакансии за сутки}}":[["count","plural",{"one":["oferta nueva en las últimas 24 horas"],"other":["ofertas nuevas en las últimas 24 horas"]}]],\
"активных вакансий":["ofertas activas"],\
"за сутки":["en 24 horas"],\
"млн":["M"],\
"Новые вакансии":["Ofertas nuevas"],\
"с сайтов работодателей":["de sitios de empleadores"],\
"тыс.":["k"],\
"комментарий":["comentario"],\
"письмо":["carta"],\
"пост":["publicación"],\
"Раз в 2 недели":["Cada 2 semanas"],\
"Раз в неделю":["Una vez por semana"],\
"Нужен аккаунт на {host}":["Necesitas una cuenta en ",["host"]],\
"Нужен вход в hh.ru":["Hace falta iniciar sesión en hh.ru"],\
"Нужен вход на {host}":["Hace falta iniciar sesión en ",["host"]],\
"Отправить в LinkedIn":["Enviar por LinkedIn"],\
"Отправить в Telegram":["Enviar por Telegram"],\
"Отправить на сайте":["Postularme en el sitio"],\
"Отправить письмом":["Enviar por correo"],\
"Проверка на сайте":["Verificación en el sitio"],\
"Оценка OpenQareer":["Estimación de OpenQareer"],\
"Оценка OpenQareer, {date}":["Estimación de OpenQareer, ",["date"]],\
"до {money}":["hasta ",["money"]],\
"от {money}":["desde ",["money"]],\
"Free навсегда":["Free para siempre"],\
"OpenQareer — на главную":["OpenQareer, inicio"],\
"site.faq":["Preguntas"],\
"site.legal":["Legal"],\
"site.pricing":["Planes"],\
"Telegram-бот":["Bot de Telegram"],\
"Администрирование":["Administración"],\
"Блог":["Blog"],\
"В какую страну переехать":["A qué país mudarte"],\
"Вакансии с прямых досок компаний без дублей, резюме под каждую вакансию по вашим фактам, отклики и подготовка к офферу.":["Ofertas de las páginas de empleo de las empresas en una sola lista, un currículum para cada oferta hecho con tus datos, candidaturas y práctica de entrevistas."],\
"Войти":["Iniciar sesión"],\
"Вопросы и ответы":["Preguntas y respuestas"],\
"Все вакансии":["Todas las ofertas"],\
"Дисклеймер":["Exención de responsabilidad (en inglés)"],\
"Для Mac":["Para Mac"],\
"Для Windows":["Para Windows"],\
"Инструменты":["Herramientas"],\
"Как это работает":["Cómo funciona"],\
"Калькулятор зарплаты на руки":["Calculadora de salario neto"],\
"Каталог вакансий":["Ofertas de empleo"],\
"Конструктор резюме":["Creador de currículum"],\
"Материалы для кандидата":["Guías para candidatos"],\
"Меню разделов":["Menú"],\
"Настройки cookie":["Ajustes de cookies"],\
"О проекте":["Quiénes somos"],\
"Открыть кабинет":["Abrir mi espacio"],\
"Персональные данные":["Privacidad (en inglés)"],\
"Поддержка":["Soporte"],\
"Помощь":["Ayuda"],\
"Приложение для Mac":["App para Mac"],\
"Приложение для Windows":["App para Windows"],\
"Разделы":["Secciones"],\
"резюме, должности и вакансии со всего рынка":["currículum, puestos y ofertas de todo el mercado"],\
"Скачать":["Descargar"],\
"Согласие":["Consentimiento (en inglés)"],\
"Соглашение":["Términos (en inglés)"],\
"Список инструментов":["Lista de herramientas"],\
"Ссылки для скачивания":["Enlaces de descarga"],\
"Тарифы и что в них входит →":["Planes y qué incluyen →"],\
"до {value}":["hasta ",["value"]],\
"от {value}":["desde ",["value"]],\
"Число":["Número"],\
"шаг {value}":["paso ",["value"]],\
"Деньги":["Salario"],\
"Другое":["Otro"],\
"Не ответили":["Sin respuesta"],\
"Опыт":["Experiencia"],\
"Уровень":["Nivel"],\
"Азия и Океания":["Asia y Oceanía"],\
"Америка":["América"],\
"Ближний Восток":["Oriente Medio"],\
"Европа":["Europa"],\
"Евросоюз":["Unión Europea"],\
"Латинская Америка":["Latinoamérica"],\
"Северная Америка":["Norteamérica"],\
"СНГ":["CEI"],\
"Удалённо из любой страны":["Remoto desde cualquier país"],\
"Удалённо, {place}":["Remoto, ",["place"]],\
"Удалённо, только {place}":["Remoto, solo ",["place"]],\
"Удалённо: {shown}":["Remoto: ",["shown"]],\
"Удалённо: {shown} и ещё {hidden}":["Remoto: ",["shown"]," y ",["hidden"]," más"],\
"Все {count} слов из требований есть в резюме.":["Las ",["count"]," palabras de los requisitos están en tu currículum."],\
"Вставьте ссылку или текст вакансии — покажем, каких слов из требований нет в резюме.":["Pega el enlace o el texto de la oferta y te mostramos qué palabras de los requisitos faltan en tu currículum."],\
"Даты":["Fechas"],\
"Добавьте опыт с месяцем и годом начала и окончания.":["Añade experiencia con mes y año de inicio y fin."],\
"Есть {present} из {total}. Нет: {list}.":["Hay ",["present"]," de ",["total"],". Faltan: ",["list"],"."],\
"заголовок":["encabezado"],\
"Ключевые слова":["Palabras clave"],\
"место работы":["empleo"],\
"навыки":["competencias"],\
"Не хватает разделов: {list}.":["Faltan secciones: ",["list"],"."],\
"Нет месяца и года (ММ.ГГГГ): {list}.":["Falta mes y año (MM/AAAA): ",["list"],"."],\
"образование":["formación"],\
"Одна колонка, без таблиц и картинок с текстом.":["Una columna, sin tablas ni imágenes con texto."],\
"опыт":["experiencia"],\
"Разделы читаются системой: заголовок, опыт, образование, навыки.":["El sistema lee las secciones: encabezado, experiencia, formación, habilidades."],\
"Структура":["Estructura"],\
"У каждого места работы есть месяц и год начала и окончания.":["Cada puesto tiene mes y año de inicio y fin."],\
"Компактный":["Compacto"],\
"Современный":["Moderno"],\
"Строгий":["Clásico"],\
"I налоговый класс, без церковного налога, медстраховка со средней надбавкой 2,9 %, без детей.":["Clase fiscal I, sin impuesto religioso, seguro de salud con el recargo medio del 2,9 %, sin hijos."],\
"Август":["agosto"],\
"Англия, Уэльс и Северная Ирландия (2026–27), National Insurance категории A.":["Inglaterra, Gales e Irlanda del Norte (2026–27), National Insurance categoría A."],\
"Апрель":["abril"],\
"Без вычетов на детей, ФСЗН 1 % в пределах лимита по Белстату.":["Sin deducciones por hijos, 1 % al fondo de protección social dentro del límite de Belstat."],\
"Без накопительной пенсии.":["Sin pensión de capitalización."],\
"Без статуса cadre и дополнительной медстраховки, один налоговый пай. Налог на высокие доходы (CEHR) не учтён.":["Sin categoría de cadre ni seguro médico complementario, una parte fiscal. No incluye el impuesto sobre las rentas altas (CEHR)."],\
"ВНЖ по работе: подоходный налог, накопительная пенсия и военный взнос.":["Residencia por trabajo: impuesto sobre la renta, pensión de capitalización y contribución militar."],\
"Декабрь":["diciembre"],\
"Иностранный работник: подоходного налога и обязательных взносов нет.":["Trabajador extranjero: sin impuesto sobre la renta ni cotizaciones obligatorias."],\
"Июль":["julio"],\
"Июнь":["junio"],\
"Май":["mayo"],\
"Март":["marzo"],\
"Наёмный работник: SGK, страхование от безработицы и гербовый сбор.":["Asalariado: SGK, seguro de desempleo e impuesto del timbre."],\
"Налоговый резидент РФ, без вычетов.":["Residente fiscal en Rusia, sin deducciones."],\
"Налоговый резидент: ОПВ, ОСМС и базовый вычет 30 МРП в месяц.":["Residente fiscal: cotizaciones de pensión y salud y deducción básica de 30 índices de cálculo al mes."],\
"Налоговый резидент: ставка 12 %, пенсионный взнос включён в налог.":["Residente fiscal: tipo del 12 %, la cotización de pensión va incluida en el impuesto."],\
"Ноябрь":["noviembre"],\
"Октябрь":["octubre"],\
"Подгорица, надбавка к налогу 15 %, предел пенсионного взноса за 2025 г.":["Podgorica, recargo fiscal del 15 %, tope de la cotización de pensión de 2025"],\
"Постоянный договор, без детей, 12 выплат в год; региональная часть налога взята по одной условной шкале.":["Contrato indefinido, sin hijos, 12 pagas al año; el tramo autonómico se calcula con una escala supuesta."],\
"Сентябрь":["septiembre"],\
"Соцстрахование вычтено из базы, GeSY не вычитается, без индивидуальных вычетов.":["La seguridad social se deduce de la base; GeSY no; sin deducciones individuales."],\
"Только федеральный налог и FICA, налог штата не учтён. Одинокий работник, стандартный вычет.":["Solo impuesto federal y FICA, sin el impuesto del estado. Trabajador soltero, deducción estándar."],\
"Трудовой договор (CLT), без иждивенцев и тринадцатой зарплаты.":["Contrato laboral (CLT), sin personas a cargo ni 13.º salario."],\
"Февраль":["febrero"],\
"Штатный работник, без годового налога на высокий доход.":["Asalariado, sin el impuesto anual sobre rentas altas."],\
"Январь":["enero"],\
"Чтобы найти, кто ведёт вакансию, включите режим «Вы в поиске»: мы будем искать контакты нанимающих по вашим вакансиям.":["Para saber quién lleva una vacante, activa «Abierto a ofertas»: buscaremos los contactos de quienes contratan para tus vacantes."],\
"Bundesgesundheitsministerium: средняя дополнительная ставка и предел 2026":["Bundesgesundheitsministerium: recargo medio adicional y tope de 2026"],\
"Bundesregierung: страховые пределы 2026; Arbeitnehmeranteil по ставке 2,6%":["Bundesregierung: topes de cotización de 2026; parte del empleado al 2,6 %"],\
"Deutsche Rentenversicherung: взносы в социальное страхование 2026":["Deutsche Rentenversicherung: cotizaciones a la seguridad social 2026"],\
"Deutsche Rentenversicherung: значения пенсионного страхования 2026":["Deutsche Rentenversicherung: valores del seguro de pensiones 2026"],\
"Deutsche Rentenversicherung: надбавка для бездетных работников":["Deutsche Rentenversicherung: recargo para trabajadores sin hijos"],\
"Einkommensteuergesetz, § 32a: тариф налога на доходы за 2026 год":["Einkommensteuergesetz, § 32a: tarifa del impuesto sobre la renta de 2026"],\
"Pension and Disability Insurance Fund: максимальная база взноса 2026 года":["Fondo de seguro de pensiones e invalidez: base máxima de cotización de 2026"],\
"Pension Fund of Georgia: размер взноса участника":["Fondo de Pensiones de Georgia: tasa de aportación del afiliado"],\
"Social Insurance Services: максимум страхуемого заработка за 2026 год":["Social Insurance Services: ingresos máximos asegurables de 2026"],\
"Tax Administration: необлагаемая часть зарплаты с 1 января 2026 года":["Administración tributaria: parte exenta del salario desde el 1 de enero de 2026"],\
"Tax Administration: ставки взносов и минимальная база за 2026 год":["Administración tributaria: tipos de cotización y base mínima de 2026"],\
"Tax Department: взносы GeSY и максимальный доход €180 000":["Departamento de Impuestos: cotizaciones GeSY e ingreso máximo de 180.000 €"],\
"Tax Department: налоговые шкалы физических лиц с 2026 года":["Departamento de Impuestos: tramos del impuesto sobre la renta de personas físicas desde 2026"],\
"Закон о взносах на обязательное социальное страхование, статья 44":["Ley de cotizaciones obligatorias a la seguridad social, artículo 44"],\
"Налоговый кодекс Грузии, статья 81: ставка подоходного налога":["Código Tributario de Georgia, artículo 81: tipo del impuesto sobre la renta"],\
"Официальный портал ОАЭ: подоходный налог с физических лиц не взимается":["Portal oficial de los EAU: no se cobra impuesto sobre la renta de las personas"],\
"ФНС России: ставки НДФЛ по основной налоговой базе в 2026 году":["Servicio Federal de Impuestos de Rusia: tipos del impuesto sobre la renta de la base principal en 2026"],\
"GİB: тариф подоходного налога 2026, шкала для зарплаты":["GİB: tarifa del impuesto sobre la renta 2026, escala para salarios"],\
"GOV.UK: пороги и ставки National Insurance для работодателей 2026–27":["GOV.UK: umbrales y tipos de National Insurance para empleadores 2026–27"],\
"GOV.UK: ставки и необлагаемый минимум подоходного налога 2026–27":["GOV.UK: tipos del impuesto sobre la renta y mínimo exento 2026–27"],\
"SGK: минимальная и максимальная база взносов на 2026 год":["SGK: base mínima y máxima de cotización de 2026"],\
"БелТА со ссылкой на Белстат: средняя зарплата в августе 2026 года 3 135,9 рубля (потолок взноса — пять средних зарплат)":["BelTA citando a Belstat: el salario medio en agosto de 2026 fue de 3135,9 rublos (el tope de cotización es de cinco salarios medios)"],\
"Главный город Подгорица: решение о надбавке к подоходному налогу, ставка 15% (Sl. list CG — opštinski propisi 31/2019)":["Capital Podgorica: decisión sobre el recargo del impuesto sobre la renta, tipo del 15 % (Sl. list CG — opštinski propisi 31/2019)"],\
"Закон Армении о возмещении вреда военнослужащим, ст. 11–12: дрошманишаин вчар":["Ley de Armenia sobre la indemnización a militares, arts. 11–12: contribución militar"],\
"Закон Армении о накопительных пенсиях, ст. 5–6: социальный платёж":["Ley de Armenia sobre pensiones de capitalización, arts. 5–6: pago social"],\
"Закон Беларуси о взносах в ФСЗН, ст. 5: 1% работающего гражданина":["Ley de Bielorrusia sobre cotizaciones al fondo de protección social, art. 5: 1 % del trabajador"],\
"Закон РК об обязательном социальном медицинском страховании, ст. 28: взнос работника и предел дохода":["Ley de Kazajistán sobre el seguro médico social obligatorio, art. 28: cotización del trabajador y tope de ingresos"],\
"Закон Турции о гербовом сборе № 488: ставка 7,59‰ на зарплату и освобождение минимальной зарплаты":["Ley turca del timbre n.º 488: 7,59 ‰ sobre el salario, salario mínimo exento"],\
"Закон Черногории о взносах, ст. 18: взнос работника на страхование от безработицы 0,5%":["Ley de cotizaciones de Montenegro, art. 18: 0,5 % de seguro de desempleo del trabajador"],\
"Министерство финансов Черногории: наибольшая годовая база пенсионного взноса 75 453 € (за 2025 год, за 2026 год ещё не опубликована)":["Ministerio de Finanzas de Montenegro: base anual máxima de la cotización de pensión de 75.453 € (de 2025; la de 2026 aún no se ha publicado)"],\
"Налоговый кодекс Армении, ст. 150: ставка подоходного налога":["Código Tributario de Armenia, art. 150: tipo del impuesto sobre la renta"],\
"Налоговый кодекс Беларуси (Особенная часть), ст. 209 и 214: вычет и ставки подоходного налога":["Código Tributario de Bielorrusia (parte especial), arts. 209 y 214: deducción y tipos del impuesto sobre la renta"],\
"Налоговый кодекс РК, ст. 363, 402, 403: ставки ИПН и вычеты":["Código Tributario de Kazajistán, arts. 363, 402 y 403: tipos y deducciones del impuesto sobre la renta"],\
"Налоговый кодекс Узбекистана, ст. 381 и 385: ставка 12% и пенсионный взнос из налога":["Código Tributario de Uzbekistán, arts. 381 y 385: tipo del 12 % y cotización de pensión incluida en el impuesto"],\
"Службени лист Черногории 160/2025: ставки налога на доход с 1 января 2026 года":["Boletín Oficial de Montenegro 160/2025: tipos del impuesto sobre la renta desde el 1 de enero de 2026"],\
"Службени лист Черногории 94/2024: пенсионный взнос работника 10%":["Boletín Oficial de Montenegro 94/2024: cotización de pensión del trabajador del 10 %"],\
"Социальный кодекс РК, ст. 249: ставка и предел обязательных пенсионных взносов":["Código Social de Kazajistán, art. 249: tipo y tope de las cotizaciones obligatorias de pensión"],\
"BOE, Ley 35/2006: налог на доходы физических лиц (IRPF)":["BOE, Ley 35/2006: Impuesto sobre la Renta de las Personas Físicas (IRPF)"],\
"BOE, Orden PJC/297/2026: взносы в социальное страхование 2026 года":["BOE, Orden PJC/297/2026: cotizaciones a la Seguridad Social de 2026"],\
"BOE, Real Decreto-ley 5/2026: вычет при низкой зарплате в 2026 году":["BOE, Real Decreto-ley 5/2026: deducción por rentas bajas del trabajo en 2026"],\
"INSS: таблица взносов работника 2026 года":["INSS: tabla de cotizaciones del trabajador de 2026"],\
"IRS, Publication 505: ставки и стандартный вычет 2026 года":["IRS, Publication 505: tipos impositivos y deducción estándar de 2026"],\
"IRS, Tax Topic 560: дополнительный взнос Medicare":["IRS, Tax Topic 560: cotización adicional a Medicare"],\
"IRS, Tax Topic 751: взносы Social Security и Medicare":["IRS, Tax Topic 751: cotizaciones a Social Security y Medicare"],\
"Planalto, Lei 15.270/2025: уменьшение налога на доходы":["Planalto, Lei 15.270/2025: reducción del impuesto sobre la renta"],\
"Receita Federal: таблицы налога на доходы 2026 года":["Receita Federal: tablas del impuesto sobre la renta de 2026"],\
"Service-public.fr: décote и порог взимания налога":["Service-public.fr: décote y umbral de cobro del impuesto"],\
"Service-public.fr: взносы из зарплаты в частном секторе":["Service-public.fr: cotizaciones salariales en el sector privado"],\
"Service-public.fr: вычет 10 % профессиональных расходов":["Service-public.fr: deducción del 10 % por gastos profesionales"],\
"Service-public.fr: шкала налога на доходы 2026 года за 2025 год":["Service-public.fr: escala del impuesto sobre la renta 2026 para los ingresos de 2025"],\
"Больше цифр":["Más cifras"],\
"Короче":["Más corto"],\
"Официальнее":["Más formal"],\
"Теплее":["Más cálido"],\
"Алматы":["Almaty"],\
"Амстердам":["Ámsterdam"],\
"Бангкок":["Bangkok"],\
"Берлин":["Berlín"],\
"Владивосток":["Vladivostok"],\
"Дубай":["Dubái"],\
"Екатеринбург":["Ekaterimburgo"],\
"Ереван":["Ereván"],\
"Иркутск":["Irkutsk"],\
"Каир":["El Cairo"],\
"Калининград":["Kaliningrado"],\
"Киев":["Kiev"],\
"Красноярск":["Krasnoyarsk"],\
"Лиссабон":["Lisboa"],\
"Лондон":["Londres"],\
"Лос-Анджелес":["Los Ángeles"],\
"Минск":["Minsk"],\
"Москва":["Moscú"],\
"Новосибирск":["Novosibirsk"],\
"Нью-Йорк":["Nueva York"],\
"Самара":["Samara"],\
"Стамбул":["Estambul"],\
"Ташкент":["Taskent"],\
"Тбилиси":["Tiflis"],\
"RSS-лента":["Feed RSS"],\
"Telegram-каналы":["Canales de Telegram"],\
"Открытый API":["API abierta"],\
"Страница вакансий":["Página de empleo"],\
"ТрудВсем":["TrudVsem"],\
"гибрид":["híbrido"],\
"на месте":["presencial"],\
"удалённо":["remoto"],\
"Подпись обновления не прошла проверку. Установка отменена.":["No se pudo verificar la firma de la actualización. Se canceló la instalación."],\
"Есть несохранённый текст":["Hay texto sin guardar"],\
"Загрузка прервалась. Работа продолжается на текущей версии, ничего не потеряно.":["La descarga se interrumpió. Puedes seguir trabajando con la versión actual y no se ha perdido nada."],\
"Новое":["Nuevo"],\
"Перезапустить не получилось":["No se pudo reiniciar"],\
"Сервис вернул ответ неожиданной формы. Повторите запрос.":["Recibimos una respuesta inesperada. Inténtalo de nuevo."],\
"Напомнить компании {company} про ответ":["Preguntar a ",["company"]," por la respuesta"],\
"Напомнить компании про ответ":["Preguntar a la empresa por la respuesta"],\
"К содержанию":["Saltar al contenido"],\
"Автоотклики и публикации по расписанию остановятся сразу.":["Las candidaturas automáticas y las publicaciones programadas se detendrán de inmediato."],\
"Аккаунт":["Cuenta"],\
"Аккаунт не удалён":["La cuenta no se eliminó"],\
"Аккаунт удалится {deadline}":["Tu cuenta se eliminará el ",["deadline"]],\
"Вернуть аккаунт до конца срока: {address}.":["Para restaurar tu cuenta antes de esa fecha, escribe a ",["address"],"."],\
"Вход закроется сразу, на всех устройствах.":["Se cerrará tu sesión de inmediato en todos los dispositivos."],\
"Вход закрыт. Вернуть: {address}":["El acceso está cerrado. Para restaurarlo: ",["address"]],\
"Выйти":["Cerrar sesión"],\
"Данные сотрутся через 30 дней":["Tus datos se borrarán en 30 días"],\
"Оставить":["Conservar"],\
"Профиль, отклики и дневник сотрутся через 30 дней.":["Tu perfil, candidaturas y diario se borrarán en 30 días."],\
"Удаление аккаунта":["Eliminación de la cuenta"],\
"Удалить аккаунт":["Eliminar cuenta"],\
"Удалить аккаунт?":["¿Eliminar la cuenta?"],\
"Выйти из аккаунта":["Cerrar sesión"],\
"Выйти не получилось":["No se pudo cerrar la sesión"],\
"Подключения":["Cuentas conectadas"],\
"Подписка и оплата":["Suscripción y pagos"],\
"Приложение":["Aplicación"],\
"Разделы аккаунта":["Secciones de la cuenta"],\
"Согласия и данные":["Consentimientos y datos"],\
"Уведомления":["Notificaciones"],\
"app.theme":["Tema"],\
"Валюта зарплат":["Moneda del salario"],\
"Другой часовой пояс":["Otra zona horaria"],\
"Интерфейс":["Interfaz"],\
"Как в системе":["Como el sistema"],\
"Не загрузилось":["No se cargó"],\
"Не сохранилось":["No se guardó"],\
"Русский":["Ruso"],\
"Светлая":["Claro"],\
"Тёмная":["Oscuro"],\
"Часовой пояс":["Zona horaria"],\
"Язык":["Idioma"],\
"Версия {next} установится при перезапуске":["La versión ",["next"]," se instalará al reiniciar"],\
"Версия {version}":["Versión ",["version"]],\
"Есть версия {next}":["Hay una versión ",["next"]," disponible"],\
"Загружаем версию {next} · {percent} %":["Descargando la versión ",["next"]," · ",["percent"]," %"],\
"Не удалось проверить обновления":["No se pudo buscar actualizaciones"],\
"Обновить":["Actualizar"],\
"Обновление не установилось":["La actualización no se instaló"],\
"Перезапустить":["Reiniciar"],\
"Проверить обновления":["Buscar actualizaciones"],\
"У вас последняя версия":["Tienes la última versión"],\
"{line}. Включить снова можно только новой оплатой.":[["line"],". Para volver a activarla, tendrás que hacer un pago nuevo."],\
"Автопродление":["Renovación automática"],\
"Выбрать тариф":["Elegir un plan"],\
"Живой консультант":["Coach humano"],\
"Не отключилось":["No se pudo desactivar"],\
"Отключить":["Desactivar"],\
"Отключить автопродление":["Desactivar la renovación automática"],\
"Отключить автопродление?":["¿Desactivar la renovación automática?"],\
"Платежей нет":["No hay pagos"],\
"Платежи и чеки":["Pagos y recibos"],\
"Платежи не загрузились":["Los pagos no se cargaron"],\
"Подписка":["Suscripción"],\
"Продлить":["Renovar"],\
"Раздел не загрузился":["Esta sección no se cargó"],\
"Сменить тариф":["Cambiar de plan"],\
"Чек":["Recibo"],\
"Чек: {line}":["Recibo: ",["line"]],\
"plan.activated":[["name"]," está activo"],\
"Банк отклонил платёж":["El banco rechazó el pago"],\
"Деньги не списаны.":["No se te ha cobrado nada."],\
"Оплата ещё не пришла":["El pago aún no ha llegado"],\
"Оплачивая, вы принимаете <a>пользовательское соглашение</a>":["Al pagar, aceptas los <a>términos de uso</a>"],\
"Остаться на {name}":["Quedarme con ",["name"]],\
"Открыть":["Abrir"],\
"Открыть страницу оплаты":["Abrir la página de pago"],\
"Перейти к оплате":["Continuar al pago"],\
"Перейти к оплате {name}":["Continuar al pago de ",["name"]],\
"Переход к оплате":["Pago"],\
"Проверить оплату":["Comprobar pago"],\
"Проверить оплату не получилось":["No se pudo comprobar el pago"],\
"Сначала подтвердите почту":["Confirma primero tu correo"],\
"Согласен на автоматическое списание {price} раз в месяц. Отключить можно в любой момент в разделе «Подписка и оплата».":["Acepto que se me cobren ",["price"]," automáticamente una vez al mes. Puedo desactivarlo en cualquier momento en «Suscripción y pagos»."],\
"Сумма":["Importe"],\
"Счёт не создался":["No se creó la factura"],\
"Импортировать данные из профиля":["Importar datos del perfil"],\
"Импортировать данные из резюме":["Importar datos del currículum"],\
"connection.disconnect":["Desconectar"],\
"вход истёк":["sesión caducada"],\
"данные загружены":["datos importados"],\
"не подключено":["no conectado"],\
"не подтверждена":["sin confirmar"],\
"Обновить сейчас":["Actualizar ahora"],\
"Отключить {name}":["Desconectar ",["name"]],\
"Отключить {name}?":["¿Desconectar ",["name"],"?"],\
"подключён":["conectado"],\
"подключено":["conectado"],\
"Подключить":["Conectar"],\
"подтверждена":["confirmado"],\
"Почта":["Correo"],\
"Сменить резюме":["Cambiar currículum"],\
"{name}: отключено":[["name"],": desconectado"],\
"вход выполнен":["sesión iniciada"],\
"Ещё действия: {name}":["Más acciones: ",["name"]],\
"На hh.ru у вас нет резюме":["No tienes un currículum en hh.ru"],\
"Подключения не загрузились":["No se cargaron las conexiones"],\
"Подключено {connected} из {total}":[["connected"]," de ",["total"]," conectados"],\
"Подключить {name}":["Conectar ",["name"]],\
"Подключить Telegram":["Conectar Telegram"],\
"Автоотклики и публикации в LinkedIn":["Candidaturas automáticas y publicaciones en LinkedIn"],\
"Ваши данные":["Tus datos"],\
"Возобновить":["Reanudar"],\
"Выгрузка готовится":["Preparando tu exportación"],\
"Выгрузка данных":["Exportación de datos"],\
"Выгрузка не получилась":["La exportación falló"],\
"Действия от вашего имени":["Acciones en tu nombre"],\
"На что вы дали согласие":["Lo que has aceptado"],\
"Настроить":["Configurar"],\
"Настроить автоотклики":["Configurar candidaturas automáticas"],\
"Остановить всё":["Detener todo"],\
"Остановить всё?":["¿Detener todo?"],\
"Остановить не получилось":["No se pudo detener"],\
"Остановятся автоотклики на hh.ru и публикации в LinkedIn.":["Se detendrán las candidaturas automáticas en hh.ru y las publicaciones en LinkedIn."],\
"Остановятся публикации в LinkedIn.":["Se detendrán las publicaciones en LinkedIn."],\
"Отмена":["Cancelar"],\
"Отозвать":["Retirar"],\
"Скачать ещё раз":["Descargar de nuevo"],\
"Скачать мои данные":["Descargar mis datos"],\
"Согласие не отозвано":["No se retiró el consentimiento"],\
"Файл JSON":["Archivo JSON"],\
"Файл JSON со всеми данными профиля, откликов и дневника":["Un archivo JSON con todos los datos de tu perfil, candidaturas y diario"],\
"Файл сохранён":["Archivo guardado"],\
"Файл сохранён: {file}":["Archivo guardado: ",["file"]],\
"Как присылать":["Forma de envío"],\
"Как часто":["Con qué frecuencia"],\
"На заблокированном экране и в письме будет «Ответ работодателя».":["En la pantalla bloqueada y en el correo aparecerá «Respuesta de la empresa»."],\
"Настройка не сохранилась":["No se guardó el ajuste"],\
"Настройки не загрузились":["No se cargaron los ajustes"],\
"Не показывать название компании":["Ocultar el nombre de la empresa"],\
"Раз в день":["Una vez al día"],\
"Сразу":["De inmediato"],\
"Что увидят вместо названия":["Qué se muestra en lugar del nombre"],\
"Запуск при входе в систему":["Abrir al iniciar sesión"],\
"Значок в области уведомлений":["Icono en el área de notificaciones"],\
"Значок в строке меню":["Icono en la barra de menús"],\
"Обновления":["Actualizaciones"],\
"Обновлять автоматически":["Actualizar automáticamente"],\
"Работа приложения":["Comportamiento de la app"],\
"Не сейчас":["Ahora no"],\
"Поручаю":["Lo encargo"],\
"Поручение":["Encargo"],\
"Само ответит о контактах, опыте и языках. О деньгах, переезде и остальном спросит вас":["Responde sola sobre contactos, experiencia e idiomas. Sobre dinero, traslado y lo demás le preguntará"],\
"Изменилось, подтвердите заново":["Ha cambiado, confírmalo de nuevo"],\
"Не подтверждено для автооткликов":["No confirmado para las candidaturas automáticas"],\
"Подтвердить для автооткликов":["Confirmar para las candidaturas automáticas"],\
"Подтверждено для автооткликов":["Confirmado para las candidaturas automáticas"],\
"Показать текст":["Mostrar texto"],\
"Резюме не прочиталось":["No pudimos leer el currículum"],\
"Резюме не сохранилось":["No se guardó el currículum"],\
"Скрыть текст":["Ocultar texto"],\
"Снять подтверждение":["Retirar la confirmación"],\
"Читаем резюме на hh.ru…":["Leyendo tu currículum de hh.ru…"],\
"Подключить hh.ru":["Conectar hh.ru"],\
"hh.ru не открывается из вашей сети. Смените сеть или загрузите PDF-резюме.":["hh.ru no se abre desde tu red. Cambia de red o sube tu currículum en PDF."],\
"Войдите в hh.ru в отдельном окне. Веб-версия не может прочитать страницу и не обновит резюме.":["Inicia sesión en hh.ru en una ventana aparte. La versión web no puede leer esa página, así que tu currículum no se actualizará."],\
"Вход в hh.ru":["Inicio de sesión en hh.ru"],\
"Окно входа не найдено. Нажмите «Отмена» и подключитесь снова.":["No se encontró la ventana de inicio de sesión. Selecciona «Cancelar» y conéctate de nuevo."],\
"Показать окно":["Mostrar ventana"],\
"hh.ru просит пройти проверку":["hh.ru te pide superar una verificación"],\
"Войти в hh.ru":["Iniciar sesión en hh.ru"],\
"Выбрать резюме":["Elegir currículum"],\
"Какое резюме hh.ru взять":["Qué currículum de hh.ru usar"],\
"Нужен вход в LinkedIn":["Primero inicia sesión en LinkedIn"],\
"Открыть окно":["Abrir ventana"],\
"Открыть окно hh.ru":["Abrir la ventana de hh.ru"],\
"Профиль из hh.ru не обновился":["No se actualizó el perfil de hh.ru"],\
"Профиль из LinkedIn не обновился":["No se actualizó el perfil de LinkedIn"],\
"Профиль обновлён из hh.ru":["Perfil actualizado desde hh.ru"],\
"Резюме hh.ru не прочитались":["No se pudieron leer tus currículums de hh.ru"],\
"Резюме для откликов: {title}":["Currículum para candidaturas: ",["title"]],\
"Резюме на hh.ru":["Currículums en hh.ru"],\
"Скрыто на hh.ru":["Oculto en hh.ru"],\
"Читаем профиль в LinkedIn…":["Leyendo tu perfil de LinkedIn…"],\
"Заявка не отправилась":["No pudimos enviar tu solicitud"],\
"Заявка отправлена":["Solicitud enviada"],\
"Оставить заявку":["Enviar una solicitud"],\
"{label}: Telegram — подключить Telegram":[["label"],": conectar Telegram"],\
"Telegram не ответил":["Telegram no respondió"],\
"Telegram подключён":["Telegram conectado"],\
"Ждём подтверждения в Telegram":["Esperando la confirmación en Telegram"],\
"Настройки уведомлений":["Ajustes de notificaciones"],\
"Отвязать":["Desvincular"],\
"Открыть бота":["Abrir el bot"],\
"Получить новую":["Obtener uno nuevo"],\
"Ссылка устарела":["El enlace ha caducado"],\
"Что и куда присылать":["Qué enviar y dónde"],\
"включено на этом {device}":["activado en este ",["device"]],\
"включено на этом устройстве":["activado en este dispositivo"],\
"Вход по Touch ID / Face ID":["Inicio de sesión con Touch ID / Face ID"],\
"выключено":["desactivado"],\
"Добавить":["Añadir"],\
"Добавить устройство":["Añadir un dispositivo"],\
"ключей: {count}":["claves: ",["count"]],\
"Код из приложения-аутентификатора":["Código de tu app de autenticación"],\
"Не удалось добавить устройство":["No se pudo añadir el dispositivo"],\
"Текущий пароль":["Contraseña actual"],\
"Платёж не прошёл":["El pago falló"],\
"Дать согласие":["Dar consentimiento"],\
"Согласия, выгрузка, удаление":["Consentimientos, exportación, eliminación"],\
"Тема, язык, часовой пояс, валюта":["Tema, idioma, zona horaria, moneda"],\
"Вход":["Inicio de sesión"],\
"Выйти на других устройствах":["Cerrar sesión en los demás dispositivos"],\
"ждёт кода: {email}":["esperando un código: ",["email"]],\
"Завершить":["Cerrar sesión"],\
"Завершить сеанс: {device}, {line}":["Cerrar sesión: ",["device"],", ",["line"]],\
"Изменить":["Cambiar"],\
"Имя":["Nombre"],\
"Имя сохранено":["Nombre guardado"],\
"Пароль":["Contraseña"],\
"Пароль изменён":["Contraseña cambiada"],\
"Пароль изменён. Ключи входа удалены — добавьте Touch ID заново":["Contraseña cambiada. Se eliminaron tus claves de acceso, así que añade Touch ID de nuevo"],\
"Почта для входа":["Correo de inicio de sesión"],\
"Почта и имя":["Correo y nombre"],\
"Почта изменена":["Correo cambiado"],\
"Сеанс не завершился":["No se pudo cerrar la sesión de ese dispositivo"],\
"сейчас · этот сеанс":["ahora · esta sesión"],\
"Сменить пароль":["Cambiar contraseña"],\
"Устройства":["Dispositivos"],\
"{note} Отключить в <a>Аккаунте</a>":[["note"]," Desactívalo en <a>Cuenta</a>"],\
"{price} в месяц":[["price"]," al mes"],\
"ваш":["el tuyo"],\
"Входит в любой тариф":["Incluido en todos los planes"],\
"Перейти на {name}":["Cambiar a ",["name"]],\
"Сравнение тарифов":["Comparar planes"],\
"Ваш тариф":["Tu plan"],\
"Тарифы не загрузились":["No se cargaron los planes"],\
"Включить":["Activar"],\
"Готово":["Listo"],\
"Защита не включилась":["No se pudo activar"],\
"Ключ для ввода вручную":["Clave para introducir a mano"],\
"Коды скопированы":["Códigos copiados"],\
"Резервные коды · {count}":["Códigos de respaldo · ",["count"]],\
"Скопировать ключ":["Copiar clave"],\
"Скопировать коды":["Copiar códigos"],\
"QR-код для приложения-аутентификатора":["Código QR para tu app de autenticación"],\
"включена":["activada"],\
"выключена":["desactivada"],\
"Двухфакторная защита":["Verificación en dos pasos"],\
"Двухфакторная защита · включена":["Verificación en dos pasos · activada"],\
"Для входа останется только пароль.":["Para iniciar sesión solo quedará la contraseña."],\
"Защита не отключилась":["No se pudo desactivar"],\
"Коды не обновились":["No se actualizaron los códigos"],\
"Новые коды":["Nuevos códigos"],\
"Отключить двухфакторную защиту?":["¿Desactivar la verificación en dos pasos?"],\
"Отключить защиту":["Desactivar la verificación"],\
"Подключение не началось":["No se pudo iniciar la conexión"],\
"Показать новые коды":["Mostrar nuevos códigos"],\
"Резервные коды: осталось {count}":["Códigos de respaldo restantes: ",["count"]],\
"сборка {sha}":["compilación ",["sha"]],\
"{applicationsLine} · подключён без оплаты":[["applicationsLine"]," · activo sin pago"],\
"{limit, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} в месяц":[["limit","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," al mes"],\
"{name} действует до {until}":[["name"]," está activo hasta el ",["until"]],\
"{price} в месяц · до {until}":[["price"]," al mes · hasta el ",["until"]],\
"без лимита":["sin límite"],\
"Больше писем под вакансии и пробные интервью":["Más cartas a medida y entrevistas de prueba"],\
"Вопросы к интервью":["Preguntas de entrevista"],\
"Для активного поиска сразу в нескольких ролях":["Para una búsqueda activa en varios puestos a la vez"],\
"Месяц с даты оплаты":["Un mes desde la fecha de pago"],\
"Начало поиска без оплаты":["Empieza tu búsqueda gratis"],\
"Отклики без лимита":["Candidaturas sin límite"],\
"Период":["Periodo"],\
"Подготовка ответов":["Preparación de respuestas"],\
"Процент совпадения":["Porcentaje de compatibilidad"],\
"Работает по всем ролям, больше откликов и тренировок":["Cubre todos los puestos, con más candidaturas y práctica"],\
"Резюме под вакансию":["Currículum para la oferta"],\
"Следующее списание {next}":["Próximo cargo: ",["next"]],\
"Тариф":["Plan"],\
"{title}: текст согласия":[["title"],": texto del consentimiento"],\
"Обновить согласие":["Actualizar consentimiento"],\
"Текст согласия":["Texto del consentimiento"],\
"«Вы в поиске»":["Abierto a ofertas"],\
"автоотклики ждут обновления согласия":["las candidaturas automáticas esperan que actualices el consentimiento"],\
"выключены":["desactivadas"],\
"идут":["en marcha"],\
"Каждую просьбу о знакомстве вы подтверждаете сами":["Tú apruebas cada solicitud de presentación"],\
"остановлены":["detenidas"],\
"Отклики":["Candidaturas"],\
"Отозвать согласие на цифровой след?":["¿Retirar el consentimiento sobre la huella digital?"],\
"Отправлять отклики от вашего имени":["Enviar candidaturas en tu nombre"],\
"Подключённый профиль":["Perfil conectado"],\
"Показывать знакомого у вакансии и в «Хочу в компанию»":["Mostrar tus contactos en las ofertas y en «Empresas objetivo»"],\
"Посредник для других кандидатов":["Presentaciones para otros candidatos"],\
"Проверять, что данные профиля на площадке не устарели":["Comprobar que los datos de tu perfil en el portal están al día"],\
"Проверять, что о вас видно в открытом доступе":["Comprobar qué es visible públicamente sobre ti"],\
"публикации идут, автоотклики ждут обновления согласия":["las publicaciones siguen, las candidaturas automáticas esperan que actualices el consentimiento"],\
"Разрешает искать рекрутеров и тёплые пути":["Nos permite buscar reclutadores y vías de contacto cercanas"],\
"Связи для рекомендаций":["Contactos para recomendaciones"],\
"Сохранённые проверки и находки удалятся.":["Se eliminarán las comprobaciones y los hallazgos guardados."],\
"Цифровой след":["Huella digital"],\
"Тарифы":["Planes"],\
"{account} · подключено":[["account"]," · conectado"],\
"{first} и {last} подключены":[["first"]," y ",["last"]," conectados"],\
"{join} и {last}":[["join"]," y ",["last"]],\
"{name} подключён":[["name"]," conectado"],\
"notify.replies":["Respuestas"],\
"в Telegram":["en Telegram"],\
"в приложении":["en la app"],\
"Вакансии нужных компаний":["Ofertas de empresas objetivo"],\
"вчера, {time}":["ayer, ",["time"]],\
"Выключены":["Desactivadas"],\
"давно":["hace tiempo"],\
"данные загружены, вход не выполнен":["datos importados, sin iniciar sesión"],\
"Другое устройство":["Otro dispositivo"],\
"Итоги недели":["Resumen semanal"],\
"на почту":["por correo"],\
"Напоминания":["Recordatorios"],\
"Обновлено {when}":["Actualizado ",["when"]],\
"Пароль, двухфакторная защита, {devices, plural, one {# устройство} few {# устройства} many {# устройств} other {# устройства}}":["Contraseña, verificación en dos pasos, ",["devices","plural",{"one":["#"," dispositivo"],"other":["#"," dispositivos"]}]],\
"Письмо на одобрение":["Carta pendiente de aprobar"],\
"Площадки не подключены":["Sin cuentas conectadas"],\
"Приглашения":["Invitaciones"],\
"Сбой отклика":["Fallo en la candidatura"],\
"сегодня, {time}":["hoy, ",["time"]],\
"сейчас · эта сессия":["ahora · esta sesión"],\
"Устройства · {devices}":["Dispositivos · ",["devices"]],\
"Это устройство":["Este dispositivo"],\
"Имя не сохранилось":["No se guardó el nombre"],\
"Код из письма на {email}":["Código del correo enviado a ",["email"]],\
"Код не подошёл":["Ese código no funcionó"],\
"Новая почта":["Correo nuevo"],\
"Новый пароль":["Contraseña nueva"],\
"Пароли не совпадают":["Las contraseñas no coinciden"],\
"Пароль не сохранился":["No se guardó la contraseña"],\
"Повторите новый пароль":["Repite la contraseña nueva"],\
"Подтвердить почту":["Confirmar correo"],\
"Получить код":["Obtener un código"],\
"Почта не сохранилась":["No se guardó el correo"],\
"Сохранить имя":["Guardar nombre"],\
"Сохранить пароль":["Guardar contraseña"],\
"10 диалогов":["10 chats"],\
"15 в месяц":["15 al mes"],\
"150 в месяц":["150 al mes"],\
"2 в месяц":["2 al mes"],\
"3 в месяц":["3 al mes"],\
"3 диалога в месяц":["3 chats al mes"],\
"30 в месяц":["30 al mes"],\
"40 диалогов":["40 chats"],\
"plan.included":["incluido"],\
"plan.notIncluded":["no"],\
"Без лимитов на отклики и тренировки":["Candidaturas y entrenamientos de entrevista sin límite"],\
"без ограничений":["sin límite"],\
"Действует до {until}.":["Activo hasta el ",["until"],"."],\
"Диалогом считается один разговор с консультантом. Он идёт, пока вы не начнёте новый, не смените раздел или не замолчите на полчаса.":["Una conversación es un diálogo con el coach de IA. Dura hasta que empiezas otra, cambias de sección o pasas media hora sin escribir."],\
"Консультант":["Coach de IA"],\
"Находит вакансии по одной роли":["Encuentra ofertas para un puesto"],\
"Отклик в одно нажатие в приложении для Mac и Windows":["Candidatura con un clic en la aplicación para Mac y Windows"],\
"Оценка переезда":["Valoración de mudanza"],\
"Подбирает по трём ролям, готовит отклики, тренирует интервью":["Selecciona ofertas para tres puestos, prepara candidaturas y practica entrevistas"],\
"Подготовка отклика на сайтах работодателей и ATS":["Preparación de candidaturas en sitios de empresas y ATS"],\
"Подключение к LinkedIn и hh.ru":["Importación desde LinkedIn"],\
"Продлится {next}, {price}.":["Se renueva el ",["next"],", ",["price"],"."],\
"Рекомендации по должностям":["Recomendaciones de puestos"],\
"Сколько откликов на подходящие роли OpenQareer берёт на себя":["Cuántas candidaturas a puestos adecuados gestiona OpenQareer por ti"],\
"Тренировки":["Práctica"],\
"Усиление резюме и проверка на ATS":["Mejoras del currículum y comprobación de ATS"],\
"Загружаем план адаптации":["Cargando tu plan de incorporación"],\
"План адаптации не загрузился":["No se cargó tu plan de incorporación"],\
"Задача":["Tarea"],\
"Задача не добавилась, попробуйте ещё раз":["No pudimos añadir la tarea. Inténtalo de nuevo."],\
"Напишите задачу":["Escribe una tarea"],\
"Например: встреча с командой эксплуатации":["Por ejemplo: reunirme con el equipo de operaciones"],\
"Новая задача":["Nueva tarea"],\
"Срок":["Fecha límite"],\
"Укажите срок":["Indica una fecha límite"],\
"Компании из откликов":["Empresas a las que te postulaste"],\
"Не скопировалось — выделите текст вручную":["No se pudo copiar. Selecciona el texto a mano."],\
"Скопировано":["Copiado"],\
"Скопировать":["Copiar"],\
"Добавьте замеры целей и людей на новом месте":["Añade mediciones de objetivos y personas de tu nuevo empleo"],\
"Не скопировалось. Выделите текст письма вручную":["No se pudo copiar. Selecciona el texto del correo a mano."],\
"Отменить":["Deshacer"],\
"Отметить, что отправили":["Marcar como enviado"],\
"Отметка не сохранилась":["No pudimos guardar esto"],\
"Первый месяц":["Primer mes"],\
"Письмо отправлено {day}":["Correo enviado ",["day"]],\
"Письмо скопировано":["Carta copiada"],\
"Попросить встречу":["Pedir una reunión"],\
"Проверка ИИ-консультанта":["Revisión del coach de IA"],\
"Проверка на 30‑й день":["Revisión del día 30"],\
"Проверка на 30‑й день: всё по плану":["Revisión del día 30: todo según el plan"],\
"Проверка на 30‑й день: один сигнал":["Revisión del día 30: una señal de alerta"],\
"Проверка не загрузилась":["No se cargó la revisión"],\
"Собираем проверку":["Preparando la revisión"],\
"Сохраняем отметку":["Guardando"],\
"Черновик письма руководителю":["Borrador del correo a tu jefe"],\
"Встречи":["Reuniones"],\
"День встречи":["Fecha de la reunión"],\
"Изменить итоги":["Editar notas"],\
"Итоги встречи":["Notas de la reunión"],\
"Итоги встречи · {day}":["Notas de la reunión · ",["day"]],\
"Итоги не сохранились, попробуйте ещё раз":["No pudimos guardar tus notas. Inténtalo de nuevo."],\
"Как измеряем":["Cómo se mide"],\
"Карта людей":["Mapa de personas"],\
"Например: Ирина Лаврова, директор по технологиям":["Por ejemplo: Irene Lavrov, directora de tecnología"],\
"Ожидания":["Expectativas"],\
"Первая встреча с руководителем":["Primera reunión con tu jefe"],\
"Подготовка":["Preparación"],\
"Руководитель":["Jefe"],\
"Сделать цели и KPI":["Definir objetivos e indicadores"],\
"Сохранить итоги":["Guardar notas"],\
"Успех к 90-му дню":["Éxito al día 90"],\
"Что менять только с согласования":["Qué requiere aprobación"],\
"Что решаю сам":["Qué decido yo"],\
"Время":["Hora"],\
"Встреча не сохранилась, попробуйте ещё раз":["No pudimos guardar la reunión. Inténtalo de nuevo."],\
"День":["Día"],\
"Добавить встречу":["Añadir una reunión"],\
"Новая встреча":["Nueva reunión"],\
"Следующие встречи":["Próximas reuniones"],\
"Убрать":["Quitar"],\
"Что":["Qué"],\
"Встреча не назначилась, попробуйте ещё раз":["No pudimos programar la reunión. Inténtalo de nuevo."],\
"Группа":["Grupo"],\
"Ещё {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," persona más"],"other":["#"," personas más"]}]],\
"Как часто встречаться":["Con qué frecuencia reunirse"],\
"Когда":["Cuándo"],\
"Назначить":["Programar"],\
"Назначить встречу":["Programar una reunión"],\
"Напишите имя или роль":["Escribe un nombre o un puesto"],\
"Например: ведущий разработчик":["Por ejemplo: desarrollador principal"],\
"Например: Илья":["Por ejemplo: Álex"],\
"Например: цели года":["Por ejemplo: objetivos del año"],\
"Не сохранилось, попробуйте ещё раз":["No pudimos guardarlo. Inténtalo de nuevo."],\
"Новый человек":["Persona nueva"],\
"по запросу":["cuando haga falta"],\
"Последняя встреча":["Última reunión"],\
"раз в 2 недели":["cada 2 semanas"],\
"раз в месяц":["mensual"],\
"раз в неделю":["semanal"],\
"Роль":["Puesto"],\
"С кем":["Con quién"],\
"Сколько человек":["Cuántas personas"],\
"Соседние команды":["Otros equipos"],\
"Сохранить":["Guardar"],\
"Тема":["Tema"],\
"Удалить":["Eliminar"],\
"Удалить с карты? Назначенная встреча уйдёт из плана.":["¿Quitarla del mapa? La reunión programada se quitará de tu plan."],\
"Укажите день":["Indica una fecha"],\
"Человек на карте":["Persona en el mapa"],\
"{count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}":[["count","plural",{"one":["#"," puesto"],"other":["#"," puestos"]}]],\
"без встречи":["sin reunión"],\
"Встреча {day} · Перенести":["Reunión ",["day"]," · Reprogramar"],\
"Встреча: {nextName} · {day}":["Reunión: ",["nextName"]," · ",["day"]],\
"Добавить человека":["Añadir una persona"],\
"Изменить: {personName}":["Editar: ",["personName"]],\
"Карта людей: с кем и как часто":["Mapa de personas: con quién y con qué frecuencia reunirte"],\
"На карте пока никого":["Aún no hay nadie en el mapa"],\
"не встречались":["aún sin reunión"],\
"Перенести":["Reprogramar"],\
"Перенести встречу {day}":["Reprogramar la reunión del ",["day"]],\
"последняя {day}":["última: ",["day"]],\
"Адаптация по шагам":["Incorporación paso a paso"],\
"Готово: {title}":["Hecho: ",["title"]],\
"Добавить задачу":["Añadir una tarea"],\
"Задачи: {title}":["Tareas: ",["title"]],\
"Запись: {day}":["Entrada: ",["day"]],\
"с {day}":["desde el ",["day"]],\
"Без переезда":["Sin mudanza"],\
"Был переезд":["Con mudanza"],\
"Ответ не сохранился":["No se guardó la respuesta"],\
"Открыть релокацию":["Abrir Mudanza"],\
"Переезд ради этой работы":["Mudanza por este trabajo"],\
"В профиль: {title}":["Añadir al perfil: ",["title"]],\
"Задать цели":["Definir objetivos"],\
"отстаёт":["con retraso"],\
"Перенесено":["Reprogramada"],\
"Целей с замерами за 90 дней нет":["No hay objetivos medidos en estos 90 días"],\
"Для разговора об итоговой оценке":["Para tu evaluación final"],\
"Для резюме":["Para tu currículum"],\
"Итоги 90 дней":["Resultados de los 90 días"],\
"Итоги не загрузились":["No se cargaron los resultados"],\
"Подготовить разговор":["Preparar la conversación"],\
"Собираем итоги":["Reuniendo tus resultados"],\
"Цели на год вперёд":["Objetivos para el próximo año"],\
"Что дальше":["Qué sigue"],\
"Что дальше в роли":["Qué sigue en este puesto"],\
"Добавить в профиль":["Añadir al perfil"],\
"Добавить в профиль все подтверждённые":["Añadir al perfil todo lo confirmado"],\
"Перед добавлением записи проверяются на внутренние данные работодателя; в профиль идёт только то, что вы записали.":["Revisamos las entradas por si contienen datos confidenciales de la empresa antes de añadirlas. Solo pasa a tu perfil lo que tú escribiste."],\
"Проверка записей":["Revisar los datos importados"],\
"День выхода":["Fecha de inicio"],\
"Куда вы выходите?":["¿Dónde empiezas?"],\
"Начать план":["Empezar el plan"],\
"План не создался, попробуйте ещё раз":["No pudimos crear el plan. Inténtalo de nuevo."],\
"План первых 90 дней на новом месте":["Tus primeros 90 días en el nuevo trabajo"],\
"Собрать план":["Crear el plan"],\
"Укажите день выхода":["Indica tu fecha de inicio"],\
"Укажите должность":["Indica el cargo"],\
"Укажите компанию":["Indica la empresa"],\
"Что от вас ждут":["Qué esperan de ti"],\
"Чтобы собрать план, укажите, куда вы выходите":["Para crear el plan, indica dónde empiezas"],\
"Запись {day}":["Entrada del ",["day"]],\
"Из записей":["De tus entradas"],\
"Встреча с руководителем":["Reunión con tu jefe"],\
"Выход {day}":["Empiezas el ",["day"]],\
"Ещё {count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} к HR о роли и испытательном сроке":[["count","plural",{"one":["#"," pregunta más"],"other":["#"," preguntas más"]}]," para RR. HH. sobre el puesto y el periodo de prueba"],\
"Ещё {count}":[["count"]," más"],\
"Задач в этом шаге нет":["No hay tareas en este paso"],\
"План адаптации":["Plan de incorporación"],\
"{withoutMeeting} без встречи":[["withoutMeeting"]," sin reunión"],\
"1 сигнал":["1 señal de alerta"],\
"был переезд":["con mudanza"],\
"в работе":["en curso"],\
"вопросы HR и руководителю, план первой недели":["preguntas a RR. HH. y a tu jefe, plan de la primera semana"],\
"впереди":["pendiente"],\
"Выход завтра":["Empiezas mañana"],\
"готово":["hecho"],\
"День {day} из 90":["Día ",["day"]," de 90"],\
"День {day} из 90. Цель: {title}":["Día ",["day"]," de 90. Objetivo: ",["title"]],\
"До выхода":["Antes de empezar"],\
"До выхода {days} дн.":["Faltan ",["days"]," días para empezar"],\
"До выхода: что уточнить и с чем прийти":["Antes de empezar: qué preguntar y qué llevar"],\
"документы и банк":["trámites y banco"],\
"доступы, знакомство, встречи один на один":["accesos, presentaciones, reuniones individuales"],\
"есть сигнал":["señal de alerta"],\
"Задачи · {tasksDone} из {tasksTotal}":["Tareas · ",["tasksDone"]," de ",["tasksTotal"]],\
"идёт":["en curso"],\
"К 30-му дню":["Al día 30"],\
"К 60-му дню":["Al día 60"],\
"К 90-му дню":["Al día 90"],\
"Обустройство":["Instalación"],\
"Обустройство: документы и банк":["Instalación: trámites y banco"],\
"ожидания и критерии 90 дней":["expectativas y criterios para tus 90 días"],\
"Первые две недели":["Primeras dos semanas"],\
"Первые две недели: доступы, команда, встречи":["Primeras dos semanas: accesos, equipo, reuniones"],\
"переезда не было":["sin mudanza"],\
"Проверка на 30-й день":["Revisión del día 30"],\
"пройдено":["completado"],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}; оценивает {reviewer}.":["Decisión sobre el periodo de prueba (",["months","plural",{"one":["#"," mes"],"other":["#"," meses"]}],"): ",["day"],", evalúa ",["reviewer"],"."],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}.":["Decisión sobre el periodo de prueba (",["months","plural",{"one":["#"," mes"],"other":["#"," meses"]}],"): ",["day"],"."],\
"Решение по испытательному сроку: {day}; оценивает {reviewer}.":["Decisión sobre el periodo de prueba: ",["day"],", evalúa ",["reviewer"],"."],\
"Решение по испытательному сроку: {day}.":["Decisión sobre el periodo de prueba: ",["day"],"."],\
"с кем и как часто встречаться":["con quién y con qué frecuencia reunirte"],\
"Дневник":["Diario"],\
"отклик {day}":["candidatura ",["day"]],\
"оффер":["oferta de trabajo"],\
"Отклик":["Candidatura"],\
"Отклик в {company}":["Candidatura a ",["company"]],\
"Текст вакансии":["Descripción del puesto"],\
"Загружаем отклик":["Cargando tu candidatura"],\
"Загружаем отклик…":["Cargando candidatura…"],\
"Закончились отклики":["Sin candidaturas disponibles"],\
"К откликам":["Volver a candidaturas"],\
"Отклик не загрузился.":["No se cargó tu candidatura."],\
"Открыть: отклик":["Abrir candidatura"],\
"Резюме не собралось.":["No pudimos crear el currículum."],\
"У этого отклика нет вакансии из подбора: письмо собрать не из чего":["Esta candidatura no está vinculada a una oferta, así que no hay base para escribir una carta"],\
"Если работодатель спросит что-то ещё, отклик подождёт вас":["Si la empresa pregunta algo más, la candidatura te esperará"],\
"Контакты":["Datos de contacto"],\
"Контакты не загрузились":["Los datos de contacto no se han cargado"],\
"Сайт":["Sitio web"],\
"Согласие на обработку данных":["Consentimiento para el tratamiento de datos"],\
"Телефон":["Teléfono"],\
"Электронная почта":["Correo electrónico"],\
"<b>{answered} из {total}</b> {answered, plural, one {готов} few {готовы} many {готово} other {готовы}}":["<b>",["answered"]," de ",["total"],"</b> ",["answered","plural",{"one":["lista"],"other":["listas"]}]],\
"Анкета":["Preguntas"],\
"Анкета отправлена в чат hh.ru":["Respuestas enviadas al chat de hh.ru"],\
"В чате hh.ru нет анкеты":["No hay preguntas en el chat de hh.ru"],\
"Ваш ответ":["Tu respuesta"],\
"Готовность анкеты":["Avance del formulario"],\
"Загружаем анкету":["Cargando el formulario"],\
"Ответ не отправлен":["Respuesta sin enviar"],\
"Ответ отправлен":["Respuesta enviada"],\
"Ответ работодателю":["Respuesta a la empresa"],\
"Ответьте работодателю":["Responda a la empresa"],\
"Отправить":["Enviar"],\
"Отправить анкету":["Enviar respuestas"],\
"Отправка":["Envío"],\
"отправляется":["enviando"],\
"Письмо":["Carta de presentación"],\
"Работодатель прислал анкету в чат hh.ru":["La empresa envió preguntas en el chat de hh.ru"],\
"Ваш ответ: {text}":["Tu respuesta: ",["text"]],\
"Найти вариант":["Buscar una opción"],\
"Найти вариант: {text}":["Buscar una opción: ",["text"]],\
"Ничего не нашлось":["No se encontró nada"],\
"{host} не принял ответ":[["host"]," no aceptó esta respuesta"],\
"<b>{answered} из {total}</b> готовы":["<b>",["answered"]," de ",["total"],"</b> listas"],\
"Анкета на сайте ↗":["Formulario en el sitio ↗"],\
"Анкета отмечена как отправленная":["Formulario marcado como enviado"],\
"Анкета отправлена":["Formulario enviado"],\
"Вернулись с hh.ru?":["¿Vuelves de hh.ru?"],\
"Вернулись с сайта компании?":["¿Vuelves del sitio de la empresa?"],\
"на обязательные":["a las obligatorias"],\
"Не получилось скопировать":["No se pudo copiar"],\
"необязательный":["opcional"],\
"нужно ответить":["falta responder"],\
"Ответы не сохранились. Повторите.":["No se guardaron tus respuestas. Inténtalo de nuevo."],\
"Ответы скопированы":["Respuestas copiadas"],\
"Ответьте":["Responde"],\
"Откуда ответ":["De dónde sale esta respuesta"],\
"Отметка не сохранилась.":["No se guardó el cambio."],\
"Отправить отклик с анкетой":["Enviar candidatura con respuestas"],\
"Скопировать ответы":["Copiar respuestas"],\
"{number} из {total}":[["number"]," de ",["total"]],\
"Варианты правки":["Versiones de la edición"],\
"Другой вариант":["Otra versión"],\
"Предыдущий вариант":["Versión anterior"],\
"Следующий вариант":["Versión siguiente"],\
"Выбрать другое":["Elegir otro"],\
"На основе резюме":["Basado en el currículum"],\
"Не выбрано":["Sin seleccionar"],\
"Резюме hh.ru":["Currículum de hh.ru"],\
"Резюме hh.ru не выбралось. Повторите.":["No pudimos seleccionar el currículum de hh.ru. Inténtalo de nuevo."],\
"Читаем резюме в hh.ru":["Leyendo tus currículums de hh.ru"],\
"Вернуть прежний":["Deshacer"],\
"Одобрить письмо":["Aprobar carta"],\
"Скопировать письмо":["Copiar carta"],\
"Что поменять":["Pedir cambios"],\
"* обязательные":["* obligatorias"],\
"Вопросы работодателя":["Preguntas de la empresa"],\
"Ещё {rest}":[["rest"]," más"],\
"Изменить ответ: {text}":["Editar respuesta: ",["text"]],\
"Письмо одобрено":["Carta de presentación aprobada"],\
"Прежнее письмо не вернулось":["No pudimos restaurar la carta anterior"],\
"Уйдёт в этом виде":["Se enviará tal cual"],\
"верно":["correcto"],\
"Верно":["Sí"],\
"Исправить":["Corregir"],\
"Исправленный факт":["Dato corregido"],\
"Не получилось сохранить. Повторите.":["No se pudo guardar. Inténtalo de nuevo."],\
"Пересобрать письмо":["Reescribir carta"],\
"Проверьте факты":["Revisa los datos"],\
"Факты не загрузились.":["No se cargaron los datos."],\
"«{text}»":["«",["text"],"»"],\
"В письме есть факт, которого нет в профиле:":["La carta incluye un dato que no está en tu perfil:"],\
"В письме есть факты, которых нет в профиле:":["La carta incluye datos que no están en tu perfil:"],\
"Оставить как есть":["Dejar como está"],\
"английский":["inglés"],\
"Деловой":["Formal"],\
"Изменить письмо":["Editar carta"],\
"К отправке":["Revisar y enviar"],\
"Кому":["Para"],\
"Одобрить":["Aprobar"],\
"Определить по вакансии":["Igual que la oferta"],\
"Пересобираем письмо…":["Reescribiendo la carta…"],\
"Письмо не собралось":["No se creó la carta de presentación"],\
"Письмо не собралось.":["No pudimos escribir la carta."],\
"по вакансии":["como la oferta"],\
"Подготовить письмо":["Preparar una carta de presentación"],\
"Правка не сохранилась":["No se guardó la edición"],\
"Приложить общее резюме":["Adjuntar el currículum general"],\
"Проверьте письмо":["Revisa la carta"],\
"Резюме под эту вакансию не собралось":["No pudimos crear un currículum para esta oferta"],\
"Резюме под эту вакансию не собралось.":["No pudimos crear un currículum para esta oferta."],\
"русский":["ruso"],\
"Собираем письмо…":["Escribiendo la carta…"],\
"Сообщения":["Mensajes"],\
"Текст письма":["Texto de la carta"],\
"Тёплый":["Cercano"],\
"Технический":["Técnico"],\
"Тон":["Tono"],\
"Факты профиля изменились":["Los datos de tu perfil han cambiado"],\
"PDF или DOCX":["PDF o DOCX"],\
"Готовим письмо…":["Preparando la carta…"],\
"Готовим резюме…":["Preparando el currículum…"],\
"К отклику":["Ir a la candidatura"],\
"К письму":["Ir a la carta"],\
"Куда отправить":["Adónde enviar"],\
"Написать":["Escribir"],\
"Не откликаюсь":["No me postulo"],\
"Отклик отмечен как отправленный":["Candidatura marcada como enviada"],\
"Открыть вакансию":["Abrir oferta"],\
"Отметка не сохранилась. Повторите.":["No se guardó la marca. Inténtalo de nuevo."],\
"Отправил":["Ya lo envié"],\
"Отправлено":["Enviado"],\
"Резюме, письмо и ответы":["Currículum, carta y respuestas"],\
"Сопроводительное письмо":["Carta de presentación"],\
"На основе резюме: {baseResume}":["Basado en el currículum: ",["baseResume"]],\
"Не подготовлено":["Sin preparar"],\
"Одобрено":["Aprobado"],\
"Осталось одобрить письмо":["Solo falta aprobar la carta"],\
"Осталось одобрить письмо и резюме":["Solo falta aprobar la carta y el currículum"],\
"Откликнуться":["Postularme"],\
"Письмо и резюме":["Carta y currículum"],\
"Резюме и письмо вставьте в форму на сайте":["Añade tu currículum y tu carta al formulario del sitio"],\
"Резюме под эту вакансию":["Currículum para esta oferta"],\
"Сначала подготовим письмо":["Primero prepararemos la carta"],\
"Закрыть":["Cerrar"],\
"{answered, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":[["answered","plural",{"one":["#"," respuesta"],"other":["#"," respuestas"]}]],\
"{interview, plural, other {# интервью}}":[["interview","plural",{"one":["#"," entrevista"],"other":["#"," entrevistas"]}]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"Ваши итоги":["Tus resultados"],\
"Выбрать тариф с откликами":["Elegir un plan con candidaturas"],\
"Отклики закончились":["Sin candidaturas disponibles"],\
"Отложить":["Hacerlo luego"],\
"Перейти на {plan}":["Pasar a ",["plan"]],\
"Посмотреть тарифы":["Ver planes"],\
"Что остаётся бесплатно":["Qué sigue siendo gratis"],\
"Вы → {name}":["Tú → ",["name"]],\
"Где пересеклись":["Dónde coincidieron"],\
"Не отправлять":["No enviar"],\
"Цепочка знакомств":["Cadena de contactos"],\
"Параметры файла":["Opciones del archivo"],\
"Скачать PDF или DOCX":["Descargar PDF o DOCX"],\
"Шаблон":["Plantilla"],\
"Шаблон резюме":["Plantilla de currículum"],\
"Шаблон: {name}":["Plantilla: ",["name"]],\
"Язык резюме":["Idioma del currículum"],\
"Вернуть":["Restaurar"],\
"Вернуть как было":["Deshacer los cambios"],\
"Курсы":["Cursos"],\
"Навыки":["Competencias"],\
"Не вошло · {count}":["No incluido · ",["count"]],\
"Правка не сохранилась. Повторите.":["No se guardó la edición. Inténtalo de nuevo."],\
"Проекты":["Proyectos"],\
"Сертификаты":["Certificados"],\
"Состав резюме":["Contenido del currículum"],\
"Убрано, чтобы хватило места":["Quitado para hacer espacio"],\
"Даты в «{name}»":["Fechas en «",["name"],"»"],\
"Уточнить даты":["Corregir fechas"],\
"Правки под вакансию":["Cambios para esta oferta"],\
"Текст правки":["Texto de la edición"],\
"Что изменено · {count}":["Qué cambió · ",["count"]],\
"Страница резюме":["Página del currículum"],\
"В профиле нет мест работы.":["Tu perfil no tiene experiencia laboral."],\
"Ваше общее резюме":["Tu currículum general"],\
"Не удалось сохранить. Повторите.":["No se pudo guardar. Inténtalo de nuevo."],\
"Одобрить резюме":["Aprobar currículum"],\
"Пояснение":["Detalles"],\
"Проверить факты":["Revisar los datos"],\
"Резюме не из чего собрать":["No hay de dónde crear un currículum"],\
"Резюме не одобрилось. Повторите.":["No pudimos aprobar el currículum. Inténtalo de nuevo."],\
"Резюме одобрено":["Currículum aprobado"],\
"Резюме переводится":["Traduciendo el currículum"],\
"Резюме собирается":["Creando el currículum"],\
"Файл резюме, который вы загрузили.":["El archivo de currículum que subiste."],\
"К резюме":["Ir al currículum"],\
"одобрено":["aprobada"],\
"одобрено {day}":["aprobada el ",["day"]],\
"Ответы анкеты":["Respuestas del formulario"],\
"Открыть вакансию на сайте":["Abrir la oferta en el sitio"],\
"Отправлен {via}":["Enviada ",["via"]],\
"Отправлять из приложения":["Enviar desde la app"],\
"Отправьте отклик":["Envía tu candidatura"],\
"Отправьте отклик {from}":["Envía tu candidatura ",["from"]],\
"Отправьте отклик на сайте":["Envía tu candidatura en el sitio"],\
"Письмо для отклика":["Carta de la candidatura"],\
"Письмо скопировано. {next} и отметьте здесь":["Carta copiada. ",["next"]," y márcalo aquí"],\
"Сначала одобрите письмо":["Aprueba primero la carta"],\
"Текст скопирован":["Texto copiado"],\
"Я откликнулся":["Ya me postulé"],\
"Отправлено {date}, {time}":["Enviado el ",["date"],", ",["time"]],\
"Вакансия скрыта":["Oferta oculta"],\
"Не удалось вернуть вакансию":["No se pudo restaurar la oferta"],\
"Не удалось скрыть вакансию":["No se pudo ocultar la oferta"],\
"Почему не подходит?":["¿Por qué no te encaja?"],\
"Причина":["Motivo"],\
"Загружаем текст вакансии…":["Cargando la oferta…"],\
"Текст вакансии не загрузился":["No se cargó la oferta"],\
"{count} из {VARIANT_WISH_MAX_LENGTH}":[["count"]," de ",["VARIANT_WISH_MAX_LENGTH"]],\
"{done} из {total}":[["done"]," de ",["total"]],\
"Варианты письма":["Versiones de la carta"],\
"Например, начать с результата":["Por ejemplo, empezar por el resultado"],\
"Например, упомянуть 1С:ERP":["Por ejemplo, mencionar SAP"],\
"Переписать с ИИ":["Reescribir con IA"],\
"Своё пожелание":["Tu propia petición"],\
"Сделать вариант":["Crear una versión"],\
"{host} не подтвердил отклик. Проверьте его на {host}.":[["host"]," no confirmó tu candidatura. Compruébala en ",["host"],"."],\
"Не получилось. Повторите.":["No funcionó. Inténtalo de nuevo."],\
"Не ушёл":["No se envió"],\
"Отклик точно не ушёл?":["¿Seguro que no se envió la candidatura?"],\
"Отправить снова":["Enviar de nuevo"],\
"Код":["Código"],\
"Код из письма на почте":["Código del correo"],\
"Код не отправлен. Повторите.":["No se envió el código. Inténtalo de nuevo."],\
"Неверный код":["Código incorrecto"],\
"Подтвердить":["Confirmar"],\
"{host} не принял отклик.":[["host"]," no aceptó tu candidatura."],\
"{host} не принял письмо. Повторите.":[["host"]," no aceptó la carta. Inténtalo de nuevo."],\
"{host} не принял резюме. Повторите.":[["host"]," no aceptó el currículum. Inténtalo de nuevo."],\
"Анкета не загрузилась":["No se cargó el formulario"],\
"Вакансию сняли, отправлять некуда":["Retiraron la oferta, no hay dónde enviar la candidatura"],\
"Вакансия закрыта":["Esta oferta está cerrada"],\
"Вакансия на сайте":["Oferta en el sitio"],\
"Всё одобрено — можно отправлять":["Todo está aprobado y listo para enviar"],\
"Ждём ответа {host}":["Esperando a ",["host"]],\
"Ждём ответа {host} · {time}":["Esperando a ",["host"]," · ",["time"]],\
"Загружаем анкету…":["Cargando el formulario…"],\
"На {host} нет поля для письма, отклик уйдёт без него":[["host"]," no tiene campo para la carta, tu candidatura se enviará sin ella"],\
"На {host} нет поля для резюме, отклик уйдёт без него":[["host"]," no tiene campo para el currículum, tu candidatura se enviará sin él"],\
"На почту пришёл код":["Necesitamos el código de tu correo"],\
"Ответы":["Respuestas"],\
"Ответы · {count}":["Respuestas · ",["count"]],\
"Отклик не отправлен: кнопка отправки на {host} не сработала. Повторите.":["No se envió tu candidatura: el botón de envío de ",["host"]," no funcionó. Inténtalo de nuevo."],\
"Отклик не отправлен. Повторите.":["No se envió tu candidatura. Inténtalo de nuevo."],\
"Открыть форму":["Abrir el formulario"],\
"Отправлено · {host}":["Enviada · ",["host"]],\
"Отправлено {day}, {time} · {host}":["Enviada el ",["day"],", ",["time"]," · ",["host"]],\
"Письмо · {approvedLabel}":["Carta · ",["approvedLabel"]],\
"Письмо не приложилось, отклик не отправлен. Повторите.":["La carta no se adjuntó y tu candidatura no se envió. Inténtalo de nuevo."],\
"Попробовать снова":["Intentar de nuevo"],\
"Проверка на {host}":["Verificación en ",["host"]],\
"Пройдите проверку":["Completa la verificación"],\
"Сайт работодателя не открылся из вашей сети. Отклик не отправлен.":["El sitio del empleador no se abrió desde tu red. Tu candidatura no se envió."],\
"Форма заполнена. Откройте её, пройдите проверку и отправьте отклик.":["El formulario está completo. Ábrelo, pasa la verificación y envía tu candidatura."],\
"Что уйдёт в отклике":["Qué se enviará"],\
"Я уже откликнулся":["Ya me postulé"],\
"Да":["Sí"],\
"Нет":["No"],\
"Не удалось открыть ваше резюме на hh.ru":["No se pudo abrir tu CV en hh.ru"],\
"Правки к резюме hh.ru готовит приложение OpenQareer":["La aplicación OpenQareer prepara los cambios de tu CV de hh.ru"],\
"Скачать приложение":["Descargar la aplicación"],\
"Выбрано":["Seleccionado"],\
"Выбрать":["Elegir"],\
"Оптимизировать":["Adaptarlo"],\
"Рекомендуем":["Recomendado"],\
"Вакансия в другой стране. Всё равно откликнуться":["La oferta es de otro país. Postularme igualmente"],\
"Вместе с откликом, {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":["Con tu candidatura, ",["answers","plural",{"one":["#"," respuesta"],"other":["#"," respuestas"]}]],\
"Второй отклик hh.ru не примет":["hh.ru no aceptará una segunda candidatura"],\
"Вы уже откликнулись":["Ya te postulaste"],\
"Вы уже откликнулись {date}":["Ya te postulaste el ",["date"]],\
"Не отправлен: hh.ru спрашивает перед откликом":["No enviada: hh.ru tiene una pregunta antes"],\
"Показать резюме работодателям из другой страны":["Mostrar mi currículum a empresas de otro país"],\
"Согласен на обработку персональных данных работодателем":["Acepto que la empresa trate mis datos personales"],\
"Чтобы отправить отклик, войдите в hh.ru в окне приложения":["Para enviar tu candidatura, inicia sesión en hh.ru en la ventana de la app"],\
"О себе":["Sobre ti"],\
"Опыт по местам":["Experiencia laboral"],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}} под эту вакансию":[["count","plural",{"one":["#"," cambio"],"other":["#"," cambios"]}]," para esta oferta"],\
"Без правок":["Sin cambios"],\
"Изменено на hh.ru":["Actualizado en hh.ru"],\
"Предложение: ":["Propuesta: "],\
"Применить":["Aplicar"],\
"Применить все на hh.ru":["Aplicar todo en hh.ru"],\
"Применить все на hh.ru?":["¿Aplicar todos los cambios en hh.ru?"],\
"Резюме «{resumeTitle}»":["Currículum «",["resumeTitle"],"»"],\
"Резюме «{resumeTitle}» · {edits}":["Currículum «",["resumeTitle"],"» · ",["edits"]],\
"Резюме «{resumeTitle}» изменится на hh.ru для всех работодателей.":["El currículum «",["resumeTitle"],"» cambiará en hh.ru para todas las empresas."],\
"Сейчас: ":["Ahora: "],\
"Есть в резюме: {matched}.":["En tu currículum: ",["matched"],"."],\
"Каким резюме откликаться":["Elige con qué currículum postularte"],\
"не хватает: {missing}":["falta: ",["missing"]],\
"Нет в резюме: {missing}.":["No está en tu currículum: ",["missing"],"."],\
"подходит":["buena compatibilidad"],\
"Продолжить":["Continuar"],\
"Прочитать снова":["Leer de nuevo"],\
"Сверка с вакансией":["Comparado con la oferta"],\
"Создать резюме под вакансию":["Crear un currículum para esta oferta"],\
"Требований вакансии в резюме нет.":["Ninguno de los requisitos de la oferta está en este currículum."],\
"Вакансия закрыта на hh.ru":["Esta oferta está cerrada en hh.ru"],\
"Выбрать резюме hh.ru":["Elegir un currículum de hh.ru"],\
"Готовим правки":["Preparando cambios"],\
"Изменить основное резюме вместо нового":["Editar mi currículum principal en lugar de crear uno nuevo"],\
"К подборке":["Volver a recomendadas"],\
"Копия под вакансию":["Copia para esta oferta"],\
"Куда внести правки":["Dónde hacer los cambios"],\
"Не хватает: {missing}":["Falta: ",["missing"]],\
"Правки в текущее":["Editar el actual"],\
"Правки под вакансию не подготовились.":["No pudimos preparar cambios para esta oferta."],\
"Продолжить создание":["Seguir creando"],\
"Резюме hh.ru не загрузились.":["No se cargaron tus currículums de hh.ru."],\
"Резюме hh.ru не прочиталось":["No pudimos leer el currículum de hh.ru"],\
"Создано под вакансию, на hh.ru не видно никому":["Creado para esta oferta, oculto para todos en hh.ru"],\
"Читаем резюме hh.ru":["Leyendo tu currículum de hh.ru"],\
"Вакансия на hh.ru":["Oferta en hh.ru"],\
"Вы уже откликнулись на hh.ru":["Ya te postulaste en hh.ru"],\
"Ждём ответа hh.ru · {seconds} с":["Esperando a hh.ru · ",["seconds"]," s"],\
"Не отправлен · {text}":["No enviada · ",["text"]],\
"Не отправлен · нужен вход в hh.ru":["No enviada · inicia sesión en hh.ru"],\
"Не отправлен · работодатель просит анкету":["No enviada · la empresa tiene preguntas"],\
"Отклик на «{title}» уйдёт от вашего имени из вашего входа в hh.ru.":["Tu candidatura a «",["title"],"» se enviará en tu nombre desde tu cuenta de hh.ru."],\
"Отклик отправлен · работодатель просит заполнить анкету на hh.ru":["Candidatura enviada · la empresa te pide rellenar un formulario en hh.ru"],\
"Отклик отправлен на hh.ru":["Candidatura enviada en hh.ru"],\
"Отправить отклик на hh.ru?":["¿Enviar tu candidatura en hh.ru?"],\
"Резюме hh.ru «{title}»":["Currículum de hh.ru «",["title"],"»"],\
"hh.ru не загрузился, отклик не отправлен. Повторите.":["hh.ru no cargó, así que no se envió tu candidatura. Inténtalo de nuevo."],\
"hh.ru не открыл окно отклика. Повторите.":["hh.ru no abrió la ventana de la candidatura. Inténtalo de nuevo."],\
"hh.ru не принял отклик.":["hh.ru no aceptó tu candidatura."],\
"hh.ru не сохранил ответы анкеты, отклик не отправлен. Повторите.":["hh.ru no guardó tus respuestas, así que no se envió tu candidatura. Inténtalo de nuevo."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить и откликнуться?":["hh.ru mostrará tu currículum a empresas de otro país. ¿Permitirlo y postularte?"],\
"hh.ru просит пройти проверку. Пройдите её в окне hh.ru и отправьте снова.":["hh.ru te pide superar una verificación. Complétala en la ventana de hh.ru y envía de nuevo."],\
"Вакансия в другой стране или городе. Всё равно откликнуться?":["Esta oferta es de otro país o ciudad. ¿Postularte igualmente?"],\
"Вакансия снята с hh.ru, отклик не отправлен.":["La oferta se retiró de hh.ru, así que no se envió tu candidatura."],\
"Другой отклик через hh.ru ещё отправляется.":["Todavía se está enviando otra candidatura a través de hh.ru."],\
"Окно hh.ru закрылось, отклик не отправлен. Повторите.":["La ventana de hh.ru se cerró, así que no se envió tu candidatura. Inténtalo de nuevo."],\
"Окно hh.ru не открылось, отклик не отправлен. Повторите.":["La ventana de hh.ru no se abrió, así que no se envió tu candidatura. Inténtalo de nuevo."],\
"Работодатель просит согласие на обработку персональных данных. Согласиться и откликнуться?":["La empresa pide tu consentimiento para tratar tus datos personales. ¿Aceptar y postularte?"],\
"Разрешить":["Permitir"],\
"Согласиться":["Aceptar"],\
"Страница вакансии на hh.ru не догрузилась, отклик не отправлен. Повторите.":["La página de la oferta en hh.ru no terminó de cargarse, así que no se envió tu candidatura. Inténtalo de nuevo."],\
"Этого резюме нет в отклике на hh.ru. Выберите другое.":["hh.ru no ofrece este currículum para la candidatura. Elige otro."],\
"Анкета не загрузилась.":["No se cargó el formulario."],\
"Ответ не отправлен. Текст сохранён.":["No se envió tu respuesta. El texto está guardado."],\
"Ответы не отправились. Повторите.":["No se enviaron tus respuestas. Inténtalo de nuevo."],\
"hh.ru не даёт менять резюме под вакансию.":["hh.ru no te deja editar el currículum para esta oferta."],\
"hh.ru не ответил, создано ли резюме.":["hh.ru no confirmó si se creó el currículum."],\
"hh.ru не открыл меню резюме. Нажмите «Повторить».":["hh.ru no abrió el menú del currículum. Selecciona «Reintentar»."],\
"hh.ru не принял текст правки.":["hh.ru no aceptó el texto editado."],\
"hh.ru просит подтвердить, что вы не робот. Копия может быть видна работодателям.":["hh.ru quiere que confirmes que no eres un robot. Es posible que las empresas vean la copia."],\
"Заполняем резюме: {done} из {total}":["Rellenando el currículum: ",["done"]," de ",["total"]],\
"Копию не удалось скрыть, она удалена с hh.ru.":["No pudimos ocultar la copia, así que se eliminó de hh.ru."],\
"Копия на hh.ru может быть видна работодателям. Скройте или удалите её на hh.ru.":["Es posible que las empresas vean la copia en hh.ru. Ocúltala o elimínala en hh.ru."],\
"На hh.ru появились новые резюме, копия среди них не определилась. Удалите лишнее на hh.ru и повторите.":["Han aparecido currículums nuevos en hh.ru y no pudimos saber cuál es la copia. Elimina los sobrantes en hh.ru e inténtalo de nuevo."],\
"На hh.ru уже 20 резюме. Удалите ненужное на hh.ru и повторите.":["Ya tienes 20 currículums en hh.ru. Elimina uno allí e inténtalo de nuevo."],\
"Резюме под вакансию на hh.ru — неопубликованный черновик без должности.":["El currículum para esta oferta en hh.ru es un borrador sin publicar y sin cargo."],\
"Резюме под вакансию на hh.ru не опубликовано. Нужна публикация скрытого резюме.":["El currículum para esta oferta no está publicado en hh.ru. Publícalo allí como currículum oculto."],\
"Резюме под вакансию не готово: hh.ru не принял изменения.":["El currículum para esta oferta no está listo: hh.ru no aceptó los cambios."],\
"Резюме под вакансию не нашлось в списке hh.ru.":["No encontramos el currículum para esta oferta en tu lista de hh.ru."],\
"Резюме под вакансию не прочиталось на hh.ru.":["No pudimos leer el currículum para esta oferta en hh.ru."],\
"Резюме под вакансию не создано: выбранное резюме — исходное, его не правим.":["No se creó el currículum para esta oferta. Elegiste el original y ese no lo editamos."],\
"Скрываем резюме на hh.ru":["Ocultando el currículum en hh.ru"],\
"Создаём резюме на hh.ru":["Creando el currículum en hh.ru"],\
"Этого резюме нет на hh.ru. Выберите другое.":["Este currículum no está en hh.ru. Elige otro."],\
"hh.ru не даёт менять этот раздел сейчас. Скопируйте текст и вставьте на hh.ru.":["hh.ru no te deja editar esta sección ahora mismo. Copia el texto y pégalo en hh.ru."],\
"hh.ru не даёт убрать прежнее место из этого резюме. Скопируйте текст и вставьте на hh.ru.":["hh.ru no nos deja quitar el puesto anterior de este currículum. Copia el texto y pégalo en hh.ru."],\
"hh.ru не загрузился. Нажмите ещё раз.":["hh.ru no cargó. Inténtalo de nuevo."],\
"hh.ru не принял текст. Скопируйте его и поправьте на hh.ru.":["hh.ru no aceptó el texto. Cópialo y edítalo en hh.ru."],\
"hh.ru просит подтвердить, что вы не робот: откройте окно hh.ru, подтвердите и нажмите ещё раз.":["hh.ru quiere que confirmes que no eres un robot. Abre la ventana de hh.ru, confírmalo e inténtalo de nuevo."],\
"hh.ru сохранил правку, но проверить её не получилось. Откройте резюме на hh.ru и посмотрите раздел.":["hh.ru guardó el cambio, pero no pudimos comprobarlo. Abre el currículum en hh.ru y revisa la sección."],\
"В этом резюме на hh.ru уже две версии этого места. Оставьте отмеченной одну и нажмите ещё раз.":["Este currículum de hh.ru ya tiene dos versiones de este puesto. Deja una marcada y vuelve a pulsar."],\
"Войдите в hh.ru в окне приложения и нажмите ещё раз.":["Inicia sesión en hh.ru en la ventana de la app e inténtalo de nuevo."],\
"На hh.ru это место работы отмечено и другими резюме: изменение задело бы их. Скопируйте текст и вставьте на hh.ru.":["Otros currículums de hh.ru usan también este puesto, así que el cambio los modificaría igualmente. Copia el texto y pégalo en hh.ru."],\
"Не получилось изменить резюме на hh.ru. Скопируйте текст и вставьте на hh.ru.":["No pudimos editar el currículum en hh.ru. Copia el texto y pégalo allí."],\
"Новое место добавилось в резюме, а прежнее место осталось. Откройте резюме на hh.ru и снимите у прежнего места галочку этого резюме.":["Se añadió el puesto nuevo, pero el anterior sigue ahí. Abre el currículum en hh.ru y desmarca la casilla de este currículum en el puesto anterior."],\
"Окно hh.ru закрылось. Нажмите ещё раз.":["La ventana de hh.ru se cerró. Inténtalo de nuevo."],\
"Окно hh.ru занято другим действием. Нажмите ещё раз через минуту.":["La ventana de hh.ru está ocupada. Inténtalo de nuevo en un minuto."],\
"Окно hh.ru не открылось. Нажмите ещё раз.":["La ventana de hh.ru no se abrió. Inténtalo de nuevo."],\
"У этого места на hh.ru свой текст, приложение его не заменяет. Скопируйте новый текст и вставьте на hh.ru.":["Este puesto tiene en hh.ru tu propio texto y la aplicación no lo sustituye. Copia el texto nuevo y pégalo en hh.ru."],\
"Резюме не прочиталось. Выберите его ещё раз.":["No pudimos leer el currículum. Selecciónalo de nuevo."],\
"Список резюме hh.ru не прочитался. Повторите.":["No pudimos leer tus currículums de hh.ru. Inténtalo de nuevo."],\
"LinkedIn приложит «{file}», а не одобренное вами резюме":["LinkedIn adjuntará «",["file"],"», no el currículum que aprobaste"],\
"Какой файл резюме уйдёт, проверьте в окне LinkedIn":["Comprueba en la ventana de LinkedIn qué archivo de currículum se enviará"],\
"Ответить в LinkedIn":["Responder en LinkedIn"],\
"Ответы в форме LinkedIn. {resume}. Проверьте всё в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Tus respuestas están en el formulario de LinkedIn. ",["resume"],". Revisa todo en la ventana de LinkedIn y selecciona «Enviar en LinkedIn»"],\
"Ответы в форме LinkedIn. Осталось {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} — ответьте в окне LinkedIn и отправьте":["Tus respuestas están en el formulario de LinkedIn. ",["missing","plural",{"one":["Queda ","#"," pregunta"],"other":["Quedan ","#"," preguntas"]}],": responde en la ventana de LinkedIn y envía"],\
"Ответы в форме LinkedIn. Проверьте их в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Tus respuestas están en el formulario de LinkedIn. Revísalas en la ventana de LinkedIn y selecciona «Enviar en LinkedIn»"],\
"Отклик отправлен в LinkedIn":["Candidatura enviada en LinkedIn"],\
"Открыть LinkedIn":["Abrir LinkedIn"],\
"Резюме в форме — «{file}», одобренное вами":["El formulario tiene «",["file"],"», el currículum que aprobaste"],\
"Резюме под вакансию не одобрено: LinkedIn приложит «{file}»":["No has aprobado un currículum para esta oferta, así que LinkedIn adjuntará «",["file"],"»"],\
"LinkedIn не открылся. Проверьте интернет и нажмите «Ответить в LinkedIn» ещё раз":["LinkedIn no se abrió. Revisa tu conexión a internet y pulsa «Responder en LinkedIn» otra vez"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Ответить в LinkedIn» ещё раз":["LinkedIn pide una verificación. Complétala y pulsa «Responder en LinkedIn» otra vez"],\
"Вакансия в LinkedIn закрыта и больше не принимает отклики":["Esta oferta de LinkedIn está cerrada y ya no acepta candidaturas"],\
"Войдите в LinkedIn и нажмите «Ответить в LinkedIn» ещё раз":["Inicia sesión en LinkedIn y pulsa «Responder en LinkedIn» otra vez"],\
"Войдите в OpenQareer заново и повторите":["Vuelve a iniciar sesión en OpenQareer e inténtalo de nuevo"],\
"Выберите в LinkedIn английский язык и нажмите «Ответить в LinkedIn» ещё раз":["Pon LinkedIn en inglés y pulsa «Responder en LinkedIn» otra vez"],\
"На эту вакансию откликаются на сайте компании. Откройте вакансию и отправьте отклик там":["Para esta oferta hay que postularse en la web de la empresa. Abre la oferta y postúlate allí"],\
"Не удалось собрать резюме. Попробуйте ещё раз.":["No se pudo crear el currículum. Inténtalo de nuevo."],\
"Не удалось убедиться, что отклик отправлен. Проверьте в окне LinkedIn":["No pudimos confirmar que se envió la candidatura. Compruébalo en la ventana de LinkedIn"],\
"Отклик не отправился. Откройте вакансию и отправьте в ней":["No se envió tu candidatura. Abre la oferta y postúlate allí"],\
"Отклик не отправлен: в форме другое резюме. Выберите своё и отправьте в окне LinkedIn":["No se envió: el formulario tiene otro currículum. Elige el tuyo y envíalo en la ventana de LinkedIn"],\
"Предыдущий отклик в LinkedIn ещё заполняется. Подождите минуту":["Tu candidatura anterior en LinkedIn aún se está completando. Espera un minuto"],\
"Сегодня уже открыто много страниц LinkedIn. Откройте вакансию и отправьте отклик в ней":["Hoy ya se han abierto muchas páginas de LinkedIn. Abre la oferta y postúlate allí"],\
"Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней":["No pudimos rellenar el formulario de LinkedIn. Abre la oferta y responde allí"],\
"Форма заполнена не до конца. Проверьте ответы в окне LinkedIn и отправьте там":["El formulario no está completo. Revisa las respuestas en la ventana de LinkedIn y envíalo allí"],\
"Контакт в Telegram":["Contacto en Telegram"],\
"Почта для отклика":["Correo para la candidatura"],\
"{name} · знакомый":[["name"]," · contacto"],\
"{whom} — попросить познакомить: {target}":[["whom"],": pedir una presentación a ",["target"]],\
"Работодателю":["Empresa"],\
"Работодателю · через {source}":["Empresa · a través de ",["source"]],\
"анкета в чате hh.ru {received}":["preguntas en el chat de hh.ru ",["received"]],\
"Ответьте на {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Responde ",["missing","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}]],\
"отклик {applied}":["candidatura ",["applied"]],\
"отклик {applied}, {where}":["candidatura ",["applied"],", ",["where"]],\
"{answered, plural, one {# ответ из {total} готов} few {# ответа из {total} готовы} many {# ответов из {total} готовы} other {# ответа из {total} готовы}}":[["answered","plural",{"one":["#"," respuesta de ",["total"]," lista"],"other":["#"," respuestas de ",["total"]," listas"]}]],\
"{answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":[["answers","plural",{"one":["#"," respuesta"],"other":["#"," respuestas"]}]," del formulario"],\
"{edits, plural, one {# правка готова} few {# правки готовы} many {# правок готово} other {# правки готовы}} для hh.ru":[["edits","plural",{"one":["#"," cambio listo"],"other":["#"," cambios listos"]}]," para hh.ru"],\
"{questions, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}, ответы готовы":[["questions","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}],", respuestas listas"],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":[["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["invited","plural",{"one":["#"," invitación"],"other":["#"," invitaciones"]}],"."],\
"Есть пропуски: нет {missing}":["Faltan datos: ",["missing"]],\
"Ответить · {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Responder · ",["missing","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}]],\
"Ответьте на обязательные: {questions}":["Responde las obligatorias: ",["questions"]],\
"Письмо и резюме «{resumeTitle}»":["Carta y currículum «",["resumeTitle"],"»"],\
"Письмо, резюме «{resumeTitle}» и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Carta, currículum «",["resumeTitle"],"» y ",["answers","plural",{"one":["#"," respuesta"],"other":["#"," respuestas"]}]," del formulario"],\
"Письмо, резюме и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Carta, currículum y ",["answers","plural",{"one":["#"," respuesta"],"other":["#"," respuestas"]}]," del formulario"],\
"Подходит: {matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требования}}":["Cumples ",["matched"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"За месяц: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["Este mes: ",["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["invited","plural",{"one":["#"," invitación"],"other":["#"," invitaciones"]}],"."],\
"За период: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["Este periodo: ",["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["invited","plural",{"one":["#"," invitación"],"other":["#"," invitaciones"]}],"."],\
"Отклики на {month} закончились":["Sin candidaturas disponibles en ",["month"]],\
"Отклики на этот период закончились":["Sin candidaturas disponibles en este periodo"],\
"{whom} — попросить познакомить с {target}":[["whom"],": pedir una presentación a ",["target"]],\
"{whom} — рекомендовать вас":[["whom"],": pedir una recomendación"],\
"{whom} — рекомендовать вас {target}":[["whom"],": pedir que te recomiende a ",["target"]],\
"Вы":["Tú"],\
"Есть право на работу в стране вакансии?":["¿Tienes permiso de trabajo en el país de la oferta?"],\
"Есть право на работу: {country}?":["¿Tienes permiso de trabajo en ",["country"],"?"],\
"Когда можете выйти на работу?":["¿Cuándo puedes empezar?"],\
"Нужна рабочая виза в стране вакансии?":["¿Necesitas visado de trabajo para el país de la oferta?"],\
"Нужна рабочая виза: {country}?":["¿Necesitas visado de trabajo para ",["country"],"?"],\
"Ожидаемая зарплата":["Salario esperado"],\
"Полное имя":["Nombre completo"],\
"Сколько лет опыта: {skill}?":["¿Cuántos años de experiencia tienes con ",["skill"],"?"],\
"Через hh.ru":["Por hh.ru"],\
"Другой вариант не собрался. Повторите.":["No pudimos crear otra versión. Inténtalo de nuevo."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить?":["hh.ru mostrará tu currículum a empresas de otro país. ¿Permitirlo?"],\
"Отметить отправленным":["Marcar como enviada"],\
"Где ваша роль нужна и как переехать":["Dónde se necesita tu puesto y cómo mudarte"],\
"Другой город или страна":["Otra ciudad u otro país"],\
"Загружаем условия":["Cargando preferencias"],\
"Изменить условия":["Editar preferencias de búsqueda"],\
"по желанию":["opcional"],\
"Подтверждённые навыки работодатель увидит в вашем резюме.":["Las empresas verán tus competencias verificadas en tu currículum."],\
"Проверить навыки":["Comprobar competencias"],\
"Проверку навыков больше не предлагаем":["No volveremos a sugerir la comprobación de competencias"],\
"Релокация":["Mudanza"],\
"Скрыть предложение":["Ocultar sugerencia"],\
"Условия поиска":["Preferencias de búsqueda"],\
"Искать":["Buscar"],\
"Искать в роли «{label}»":["Buscar «",["label"],"»"],\
"Назвать свою":["Indicar el tuyo"],\
"Назовите её, посчитаем так же":["Dinos cuál es y haremos los mismos cálculos"],\
"Не можете выбрать?":["¿No te decides?"],\
"Нет вашей роли?":["¿No ves tu puesto?"],\
"Поможет выбрать роль за пару вопросов":["Unas preguntas te ayudan a elegir un puesto"],\
"Спросить":["Preguntar"],\
"Искать в этой роли: {label}":["Buscar este puesto: ",["label"]],\
"Кем вы можете работать":["En qué podrías trabajar"],\
"нет данных о зарплатах":["sin datos salariales"],\
"Ничего важного":["Nada importante"],\
"Почему подходит":["Por qué encaja"],\
"Проверить вторую роль":["Comprobar un segundo puesto"],\
"Раскрыть: {label}":["Desplegar: ",["label"]],\
"Роли":["Puestos objetivo"],\
"Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.":["Estos puestos encajan mejor con tu experiencia. Selecciona los que te gusten y mira las ofertas."],\
"Чего может не хватать":["Qué puede faltar"],\
"Ближе всего к вашему опыту":["Lo más cercano a tu experiencia"],\
"Вилка и число вакансий — по открытым вакансиям; вилка — по вакансиям с указанной зарплатой.":["El rango y el número de ofertas cubren las ofertas abiertas. El rango usa ofertas con salario indicado."],\
"Искать в этой роли":["Buscar este puesto"],\
"Как посчитано":["Cómo se calcula"],\
"Роль по опыту":["Puesto según tu experiencia"],\
"В офисе":["Presencial"],\
"Деньги от, {currency} в месяц на руки":["Mínimo, ",["currency"]," al mes netos"],\
"Карьера":["Carrera"],\
"Не сохранилось.":["No se pudo guardar."],\
"Не указано":["Sin añadir"],\
"Показывать вакансии без зарплаты":["Mostrar ofertas sin salario"],\
"Сохранить условия":["Guardar preferencias"],\
"Увидите только вакансии, которые подходят вам по деньгам, городу и формату.":["Solo verás ofertas que encajen con tu salario, tu ciudad y tu formato de trabajo."],\
"Не удалось загрузить условия поиска.":["No se pudieron cargar tus preferencias de búsqueda."],\
"Вернуть прежнее":["Deshacer"],\
"Загружаем условия поиска":["Cargando preferencias de búsqueda"],\
"Сохранено. Подборка обновится":["Guardado. Tus ofertas recomendadas se actualizarán"],\
"Компании":["Empresas"],\
"Например, Ладога Банк":["Por ejemplo, Banco Acme"],\
"Стоп-лист":["Empresas bloqueadas"],\
"В России":["En Rusia"],\
"Где работать":["Dónde trabajar"],\
"За рубежом":["En el extranjero"],\
"Из любой страны":["Desde cualquier país"],\
"Из России":["Desde Rusia"],\
"Найденные места":["Lugares encontrados"],\
"Найти: {what}":["Buscar: ",["what"]],\
"Список городов и стран не загрузился.":["No se pudo cargar la lista de ciudades y países."],\
"Страна":["País"],\
"Страны":["Países"],\
"Только где помогают с переездом":["Solo con ayuda para mudarme"],\
"Удалённо, откуда работаете":["Remoto: desde dónde trabajas"],\
"Не сохранилось. Значение осталось в поле — попробуйте ещё раз.":["No se pudo guardar. Tu valor sigue en el campo. Inténtalo de nuevo."],\
"Редактирование: {label}":["Editando: ",["label"]],\
"География":["Ubicación"],\
"Город, страна или удалённо":["Ciudad, país o remoto"],\
"Например, Казань":["Por ejemplo, Madrid"],\
"Справочник мест не загрузился. Обновите страницу.":["No se pudo cargar la lista de lugares. Actualiza la página."],\
"Цель на следующий шаг":["Objetivo para el siguiente paso"],\
"Цель не сохранилась. Попробуйте ещё раз.":["No se pudo guardar el objetivo. Inténtalo de nuevo."],\
"{count, plural, one {# запись о результатах из итогов недели.} few {# записи о результатах из итогов недели.} many {# записей о результатах из итогов недели.} other {# записи о результатах из итогов недели.}} Из них соберём аргументы, когда выберете цель.":[["count","plural",{"one":["#"," entrada sobre resultados de sus balances semanales."],"other":["#"," entradas sobre resultados de sus balances semanales."]}]," Con ellas prepararemos argumentos cuando elija un objetivo."],\
"{role} в «{company}»":[["role"]," en ",["company"]],\
"В дневнике пока нет записанных результатов.":["Aún no hay resultados en tu diario."],\
"Ваши результаты за год":["Tus resultados de este año"],\
"Где вы работаете сейчас?":["¿Dónde trabajas ahora?"],\
"Дневник за год":["Tu año en el diario"],\
"Другая роль":["Otro puesto"],\
"Изменить роль":["Cambiar puesto"],\
"Кем хотите стать":["¿Qué puesto quieres tener?"],\
"Мало данных, вакансий с зарплатой <b>{count}</b>":["Pocos datos. Ofertas con salario: <b>",["count"],"</b>"],\
"Назвать роль":["Indicar un puesto"],\
"Например, Операционный директор":["Por ejemplo, director de operaciones"],\
"Не удалось загрузить цель роста.":["No se pudo cargar tu objetivo de crecimiento."],\
"Остаюсь":["Me quedo"],\
"Открыть дневник":["Abrir diario"],\
"Открыть запись":["Abrir entrada"],\
"Открыть план":["Abrir el plan"],\
"Повышение":["Ascenso"],\
"Прибавка":["Aumento"],\
"Проверить навык":["Comprobar competencia"],\
"Роль не сохранилась. Попробуйте ещё раз.":["No se pudo guardar el puesto. Inténtalo de nuevo."],\
"Сейчас {amount}":["Ahora ",["amount"]],\
"Собираем шаги к цели":["Reuniendo los pasos hacia tu objetivo"],\
"Цель":["Objetivo"],\
"цель выбрана {day}":["objetivo fijado el ",["day"]],\
"Цель роста ставится для нынешнего места работы из дневника.":["El objetivo de crecimiento se define para tu trabajo actual del diario."],\
"Чего хотите через год":["¿Qué quieres dentro de un año?"],\
"Что для вас дальше в компании «{company}»?":["¿Qué sigue para ti en ",["company"],"?"],\
"Шаги к цели":["Pasos hacia tu objetivo"],\
"Шагов к цели нет. Они берутся из плана на 90 дней и целей дневника.":["Aún no hay pasos. Salen de tu plan de 90 días y de los objetivos del diario."],\
"Добавить роль":["Añadir puesto"],\
"Добавление роли":["Añadiendo un puesto"],\
"Назвать свою роль":["Indicar tu propio puesto"],\
"Например, руководитель проектного офиса":["Por ejemplo, responsable de la oficina de proyectos"],\
"Роль «{title}» добавлена в поиск":[["title"]," se añadió a tu búsqueda"],\
"Роль не добавилась. Название осталось в поле.":["No se pudo añadir el puesto. El nombre sigue en el campo."],\
"Роль не убралась из поиска. Попробуйте ещё раз.":["No se pudo quitar el puesto de tu búsqueda. Inténtalo de nuevo."],\
"Своя роль":["Añadir un puesto"],\
"{count, plural, one {# вакансия профессии за 30 дней} few {# вакансии профессии за 30 дней} many {# вакансий профессии за 30 дней} other {# вакансии профессии за 30 дней}}":[["count","plural",{"one":["#"," oferta de este campo en los últimos 30 días"],"other":["#"," ofertas de este campo en los últimos 30 días"]}]],\
"{owned} из {total} требований уже есть в вашем опыте.":["Tu experiencia ya cubre ",["owned"]," de ",["total"]," requisitos."],\
"Вакансии промежуточной роли":["Ofertas del puesto intermedio"],\
"Все {count}":["Todos (",["count"],")"],\
"Есть в {count} из {total} вакансий":["Aparece en ",["count"]," de ",["total"]," ofertas"],\
"Новая роль":["Puesto nuevo"],\
"Одна история для письма и интервью":["Una historia para tu carta y tu entrevista"],\
"Пример из вашего опыта":["Un ejemplo de tu experiencia"],\
"Рассказать":["Contar"],\
"Сменить роль":["Cambiar puesto"],\
"Сначала: {role}":["Primer paso: ",["role"]],\
"Чего не хватает":["Qué falta"],\
"Готовы на время перехода к доходу на {range} % ниже?":["¿Aceptarías cobrar un ",["range"]," % menos mientras haces el cambio?"],\
"Доход при переходе":["Salario durante el cambio"],\
"Мало данных: вакансий с зарплатой {count}":["Pocos datos. Ofertas con salario: ",["count"]],\
"Промежуточная роль":["Puesto intermedio"],\
"Сейчас":["Ahora"],\
"{count, plural, one {# вакансия за месяц} few {# вакансии за месяц} many {# вакансий за месяц} other {# вакансии за месяц}}":[["count","plural",{"one":["#"," oferta este mes"],"other":["#"," ofertas este mes"]}]],\
"{owned} из {total} требований уже есть.":["Ya cumples ",["owned"]," de ",["total"]," requisitos."],\
"{total, plural, one {Есть в {count} из # вакансии{whose}} other {Есть в {count} из # вакансий{whose}}}":[["total","plural",{"one":["Aparece en ",["count"]," de ","#"," oferta",["whose"]],"other":["Aparece en ",["count"]," de ","#"," ofertas",["whose"]]}]],\
"Проверить навык: {name}":["Comprobar competencia: ",["name"]],\
"Зависит":["Depende"],\
"Ответ":["Respuesta"],\
"Ответ не сохранился. Попробуйте ещё раз.":["No se pudo guardar tu respuesta. Inténtalo de nuevo."],\
"Отклики в новой роли":["Candidaturas al nuevo puesto"],\
"Открыть отклики":["Abrir candidaturas"],\
"Отправлено <b>{sent}</b>, приглашений <b>{invited}</b>":["<b>",["sent"],"</b> enviadas, <b>",["invited"],"</b> con invitación a entrevista"],\
"Отправлено <b>{sent}</b>, приглашений пока нет":["<b>",["sent"],"</b> enviadas, aún sin invitaciones a entrevista"],\
"Вакансии профессии не прочитались.":["No se pudieron cargar las ofertas de este campo."],\
"Выбрать похожую роль":["Elegir un puesto parecido"],\
"Выбрать профессию":["Elegir un campo"],\
"Какую профессию вы осваиваете?":["¿A qué campo te mudas?"],\
"Мало вакансий для разбора":["Hay pocas ofertas para analizar"],\
"Мало вакансий, чтобы назвать требования. Посмотрите похожую роль.":["Hay pocas ofertas para listar los requisitos. Prueba con un puesto parecido."],\
"Назовите роль иначе, например «продакт-менеджер», а не «продакт».":["Nombra el puesto de otra forma, por ejemplo «product manager» en lugar de «product»."],\
"Не удалось загрузить путь в профессию.":["No se pudo cargar tu camino hacia el nuevo campo."],\
"По этой роли мало данных":["Hay pocos datos para este puesto"],\
"Сменить профессию":["Cambiar de campo"],\
"Собираем путь в профессию":["Preparando tu camino hacia el nuevo campo"],\
"{label}, {currency} в месяц":[["label"],", ",["currency"]," al mes"],\
"{label}, {currency} разово":[["label"],", ",["currency"]," pago único"],\
"Не про меня":["No me aplica"],\
"Раздел":["Categoría"],\
"Сумма не сохранилась. Попробуйте ещё раз.":["No se guardó el importe. Inténtalo de nuevo."],\
"{amount} в месяц":[["amount"]," al mes"],\
"Добавить расходы · <n>{missing}</n>":["Añadir gastos · <n>",["missing"],"</n>"],\
"Итог трат":["Total de gastos"],\
"Кто едет: {who}":["Quién viaja: ",["who"]],\
"Нужно на старте":["Necesario al inicio"],\
"Остаётся на жизнь":["Te queda para vivir"],\
"Расходы":["Gastos"],\
"Траты: {countryName}":["Gastos: ",["countryName"]],\
"Города России":["Ciudades de Rusia"],\
"Другие страны":["Otros países"],\
"Куда смотреть":["Dónde buscar"],\
"Места не сохранились. Попробуйте ещё раз.":["No se guardaron los lugares. Inténtalo de nuevo."],\
"Доход до налогов — середина вилок {sampleSize} вакансий города.{rate}":["El ingreso antes de impuestos es el punto medio de los rangos de ",["sampleSize"]," ofertas de la ciudad.",["rate"]],\
"Доход до налогов — середина вилок {sampleSize} вакансий страны.{rate}":["El ingreso antes de impuestos es el punto medio de los rangos de ",["sampleSize"]," ofertas del país.",["rate"]],\
"Зарплаты не прочитались":["No se cargaron los salarios"],\
"Зарплаты: мало данных":["Salarios: faltan datos"],\
"Курс ЦБ на {date}.":["Tipo de cambio a ",["date"],"."],\
"На руки":["Neto"],\
"на руки {net}":["neto ",["net"]],\
"Налоги и взносы":["Impuestos y cotizaciones"],\
"Расчёт: {name}":["Cálculo: ",["name"]],\
"В другие страны":["A otros países"],\
"Внутри страны":["Dentro del país"],\
"Доход до налогов — середина вилок вакансий страны или города, число вакансий — у строки «Доход до налогов». Налог и взносы — по шкалам страны на текущий год. Траты по разделам вводите вы; раздел «Не про меня» в остаток не входит. Это не юридическая консультация.":["El ingreso antes de impuestos es el punto medio de los rangos salariales de las ofertas del país o la ciudad; el número de ofertas aparece en la línea «Ingreso antes de impuestos». Los impuestos y las cotizaciones siguen las escalas del país para el año en curso. Tú introduces los gastos por categoría; la categoría «No me aplica» no cuenta en lo que te queda. Esto no es asesoramiento jurídico."],\
"Загрузка":["Carga"],\
"Изменить места":["Cambiar lugares"],\
"Компании, которые оплачивают релокацию":["Empresas que pagan la reubicación"],\
"Не удалось посчитать страны.":["No se pudieron calcular los países."],\
"Смотреть компании · <n>{count}</n>":["Ver empresas · <n>",["count"],"</n>"],\
"Считаем страну…":["Calculando el país…"],\
"Уточнить: кто едет и бюджет":["Precisar: quién viaja y presupuesto"],\
"Даю согласие на обработку данных о мобильности для раздела «Релокация»: видите только вы, отзыв согласия удаляет данные.":["Doy mi consentimiento para tratar mis datos de movilidad en la sección «Reubicación»: solo tú los ves y, si retiras el consentimiento, se borran."],\
"Детей":["Hijos"],\
"Кто едет":["Quién viaja"],\
"Не сохранилось. Попробуйте ещё раз.":["No se guardó. Inténtalo de nuevo."],\
"Только я":["Solo yo"],\
"Я и партнёр":["Mi pareja y yo"],\
"вакансий":["ofertas"],\
"Не удалось загрузить роли.":["No se pudieron cargar los puestos."],\
"Отметьте роли":["Selecciona puestos"],\
"Подбираем роли":["Buscando puestos"],\
"Роли поиска":["Puestos objetivo"],\
"Сравнить роли":["Comparar puestos"],\
"Заменить роль":["Reemplazar puesto"],\
"Вакансии по роли «{label}»":["Ofertas de ",["label"]],\
"Вилка — по открытым вакансиям с указанной зарплатой; число вакансий с зарплатой — у каждой роли. Где таких вакансий нет, вилку не показываем.":["El rango sale de las ofertas abiertas con salario indicado. Cada puesto muestra cuántas lo tienen. Si no hay ninguna, no mostramos rango."],\
"Ролей пока нет — добавьте опыт в профиль":["Aún no hay puestos. Añade tu experiencia al perfil"],\
"Роли по вашему опыту · {count}":["Puestos según tu experiencia · ",["count"]],\
"Роли по вашему профилю":["Puestos que encajan con tu perfil"],\
"Город, деньги, формат":["Ciudad, salario, formato de trabajo"],\
"Добавить опыт":["Añadir experiencia"],\
"По резюме покажем три роли с зарплатой. Если роль уже знаете, назовите её.":["Con tu currículum te mostraremos tres puestos con salario. Si ya sabes cuál buscas, nómbralo."],\
"Работа в другом городе или стране":["Trabajo en otra ciudad u otro país"],\
"Роли появятся после опыта":["Los puestos aparecen cuando añades tu experiencia"],\
"Уже открыто":["Ya disponible"],\
"Вы ещё не подтвердили, что мы прочитали ваш опыт верно.":["Todavía no has confirmado que leímos bien tu experiencia."],\
"По вашему опыту роли не нашлись.":["No encontramos puestos que encajen con tu experiencia."],\
"Проверить профиль":["Revisar tu perfil"],\
"Ролей пока нет":["Aún no hay puestos"],\
"Ваши роли":["Tus puestos"],\
"Выбрать роли":["Elegir puestos"],\
"Подбираем роли по вашему опыту":["Buscando puestos que encajen con tu experiencia"],\
"Роли не загрузились.":["No se cargaron los puestos."],\
"Роль не выбрана":["Sin puesto seleccionado"],\
"Роль поиска не выбрана":["Sin puesto objetivo seleccionado"],\
"Сменить роли":["Cambiar puestos"],\
"Запись · {time}":["Grabando · ",["time"]],\
"Надиктовать":["Dictar"],\
"Нет доступа к микрофону":["Sin acceso al micrófono"],\
"Нет доступа к микрофону. Разрешите его или напишите ответ.":["El acceso al micrófono está desactivado. Permítelo o escribe tu respuesta."],\
"Остановить запись":["Detener grabación"],\
"Расшифровываем…":["Transcribiendo…"],\
"Добавить в профиль · {count}":["Añadir al perfil · ",["count"]],\
"Пропустить":["Omitir"],\
"Что добавить в профиль":["Qué añadir a tu perfil"],\
"Добавлено в профиль · {count}":["Añadido al perfil · ",["count"]],\
"Загружаем кейс":["Cargando el caso"],\
"Загружаем проверку":["Cargando la comprobación de competencias"],\
"Не удалось загрузить проверку навыков.":["No se pudo cargar la comprobación de competencias."],\
"Не удалось перейти к кейсам.":["No se pudo pasar a los casos."],\
"Вопрос {number} из {total}":["Pregunta ",["number"]," de ",["total"]],\
"Завершить и посмотреть итог":["Terminar y ver los resultados"],\
"К ролям":["Volver a puestos"],\
"Навыки видны работодателям в резюме.":["Las empresas ven estas competencias en tu currículum."],\
"Навыки роли · {count}":["Competencias del puesto · ",["count"]],\
"Не отправилось. Попробуйте ещё раз.":["No se pudo enviar. Inténtalo de nuevo."],\
"Ответ видите только вы. В опыт попадёт только итог проверки.":["Solo tú ves tu respuesta. Tu perfil recibe únicamente el resultado de la comprobación."],\
"Оцениваем ответ":["Evaluando tu respuesta"],\
"Оценим ответ по пунктам:":["Qué miramos en tu respuesta:"],\
"Оценим ответ по трём пунктам:":["Miramos tres cosas en tu respuesta:"],\
"Подтвердить «{skill}»":["Confirmar «",["skill"],"»"],\
"подтверждено":["confirmada"],\
"Проверить «{name}»":["Comprobar «",["name"],"»"],\
"Проверить ответ":["Comprobar mi respuesta"],\
"Проверка по желанию. Вакансии и отклики открыты и без неё.":["La comprobación es opcional. Puedes ver ofertas y postularte sin ella."],\
"Проверка роли пройдена":["Comprobación de competencias del puesto completada"],\
"Продолжить позже":["Continuar más tarde"],\
"Пройти ещё раз":["Intentarlo de nuevo"],\
"Следующий вопрос":["Siguiente pregunta"],\
"Ещё":["Más"],\
"Оценка не получилась.":["No se pudo evaluar tu respuesta."],\
"Оценка не получилась":["No se pudo evaluar tu respuesta"],\
"Исправить оценку":["Corregir la evaluación"],\
"Не согласны с оценкой?":["¿No estás de acuerdo con la evaluación?"],\
"Ответ отправлен на пересмотр. Итог придёт сюда":["Tu respuesta se envió a revisión. El resultado aparecerá aquí"],\
"Отправить на пересмотр":["Enviar a revisión"],\
"Оценка верна?":["¿Es correcta la evaluación?"],\
"Результат по критериям":["Resultados por criterio"],\
"Что оценка упустила":["Qué pasó por alto la evaluación"],\
"Выбрать другую роль":["Elegir otro puesto"],\
"Выбрать роль":["Elegir un puesto"],\
"Готовим первый вопрос":["Preparando la primera pregunta"],\
"Для этой роли нет проверки":["No hay comprobación de competencias para este puesto"],\
"Начать проверку":["Empezar la comprobación"],\
"По роли «{label}» в вакансиях мало требований для проверки.":["Las ofertas de ",["label"]," listan muy pocos requisitos para una comprobación."],\
"Проверка навыков роли «{title}»":["Comprobación de competencias de ",["title"]],\
"Проверка не началась. Попробуйте ещё раз.":["No empezó la comprobación. Inténtalo de nuevo."],\
"Сначала выберите роль поиска":["Primero elige un puesto objetivo"],\
"Сначала выберите роль поиска.":["Primero elige un puesto objetivo."],\
"Считаем вакансии роли…":["Contando las ofertas del puesto…"],\
"Требования роли «{label}» ещё собираются из вакансий.":["Aún estamos reuniendo los requisitos de ",["label"]," a partir de las ofertas."],\
"Требования роли ещё собираются":["Aún estamos reuniendo los requisitos del puesto"],\
"Дальше без изменений":["Seguir sin cambios"],\
"Не сохранилось. Отметки остались — попробуйте ещё раз.":["No se pudo guardar. Tu selección sigue aquí. Inténtalo de nuevo."],\
"Не удалось собрать факты из ответов":["No se pudieron reunir datos de tus respuestas"],\
"Перейти к кейсам":["Ir a los casos"],\
"Факты из ответов":["Datos de tus respuestas"],\
"Где у вас есть право на работу":["Dónde tienes derecho a trabajar"],\
"Больше вакансий":["Más ofertas"],\
"Выше зарплата":["Mayor salario"],\
"{salary} на руки":[["salary"]," netos"],\
"Введите сумму цифрами":["Escribe el importe con cifras"],\
"Введите сумму цифрами, например 250 000":["Escribe el importe con cifras, por ejemplo 250 000"],\
"офис":["presencial"],\
"Слишком большая сумма":["El importe es demasiado grande"],\
"Слишком большая сумма. Проверьте число нулей":["El importe es demasiado grande. Revisa el número de ceros"],\
"Сохранено · подборка обновится":["Guardado · tus ofertas recomendadas se actualizarán"],\
"Указать":["Añadir"],\
"Условия не заданы":["Sin preferencias definidas"],\
"{count, plural, one {# вакансия с указанной зарплатой.} few {# вакансии с указанной зарплатой.} many {# вакансий с указанной зарплатой.} other {# вакансии с указанной зарплатой.}}":[["count","plural",{"one":["#"," oferta con salario indicado."],"other":["#"," ofertas con salario indicado."]}]],\
"Аргументы к разговору о переходе":["Qué decir al hablar de un cambio de puesto"],\
"Аргументы к разговору о повышении":["Qué decir al hablar de un ascenso"],\
"Аргументы к разговору о прибавке":["Qué decir al hablar de un aumento"],\
"Другая роль в компании «{company}»":["Otro puesto en ",["company"]],\
"Другая роль внутри компании":["Otro puesto en la misma empresa"],\
"не начато":["sin empezar"],\
"Остаюсь в компании «{company}»":["Me quedo en ",["company"]],\
"Повышение в должности":["Un ascenso"],\
"Повышение в компании «{company}»":["Ascenso en ",["company"]],\
"Пока остаюсь как есть":["Por ahora me quedo como estoy"],\
"Прибавка в компании «{company}»":["Aumento en ",["company"]],\
"Прибавка в той же роли":["Un aumento en el mismo puesto"],\
"сделано":["hecho"],\
"Цель выбрана {day}.":["Objetivo fijado el ",["day"],"."],\
"{min}–{max} тыс. ₽":[["min"],"–",["max"]," mil ₽"],\
"{missing, plural, one {Не хватает # навыка и одной истории.} other {Не хватает # навыков и одной истории.}}":[["missing","plural",{"one":["Te falta ","#"," competencia y una historia."],"other":["Te faltan ","#"," competencias y una historia."]}]],\
"{owned} из {total, plural, one {# требования} other {# требований}}":[["owned"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"Не хватает одной истории.":["Te falta una historia."],\
"от {low} % до {high} % больше, чем сейчас":["entre un ",["low"]," % y un ",["high"]," % más que ahora"],\
"от {low} % до {high} % меньше, чем сейчас":["entre un ",["low"]," % y un ",["high"]," % menos que ahora"],\
"от {low} % меньше до {high} % больше, чем сейчас":["de un ",["low"]," % menos a un ",["high"]," % más que ahora"],\
"Проверка навыков {genitive}":["Comprobación de competencias para ",["genitive"]],\
"Проверка навыков профессии":["Comprobación de competencias del nuevo campo"],\
"Путь в {toBecome}":["Tu camino hacia ",["toBecome"]],\
"Путь в профессию «{target}»":["Tu camino hacia ",["target"]],\
"Что уже есть для {genitive}":["Lo que ya tienes para ",["genitive"]],\
"Что уже есть для новой профессии":["Lo que ya tienes para el nuevo campo"],\
"{children, plural, one {# ребёнок} few {# ребёнка} many {# детей} other {# ребёнка}}":[["children","plural",{"one":["#"," hijo"],"other":["#"," hijos"]}]],\
"вы и {kids}":["tú y ",["kids"]],\
"вы и партнёр":["tú y tu pareja"],\
"вы, партнёр и {kids}":["tú, tu pareja y ",["kids"]],\
"Дети и учёба":["Hijos y estudios"],\
"Еда и быт":["Comida y hogar"],\
"Жильё":["Vivienda"],\
"Залог за жильё":["Fianza de la vivienda"],\
"Здоровье":["Salud"],\
"Коммунальные":["Suministros"],\
"Переезд, разово":["Mudanza, pago único"],\
"Прочее":["Otros"],\
"только вы":["solo tú"],\
"Транспорт":["Transporte"],\
"{cities}, куда можно уехать":[["cities"]," a las que puedes mudarte"],\
"{count, plural, one {# город России} few {# города России} many {# городов России} other {# города России}}":[["count","plural",{"one":["#"," ciudad de Rusia"],"other":["#"," ciudades de Rusia"]}]],\
"{count, plural, one {# место} few {# места} many {# мест} other {# места}}":[["count","plural",{"one":["#"," puesto"],"other":["#"," puestos"]}]],\
"{count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["count","plural",{"one":["#"," país"],"other":["#"," países"]}]],\
"{countries}, куда можно уехать":[["countries"]," a los que puedes mudarte"],\
"{places}, куда можно уехать: {countries} и {cities}":[["places"]," a los que puedes mudarte: ",["countries"]," y ",["cities"]],\
"{total} {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["total"]," ",["count","plural",{"one":["oferta"],"other":["ofertas"]}]],\
"без визы":["sin visado"],\
"виза для поиска работы":["visado para buscar empleo"],\
"Вилка в городе: {low}–{high} тыс. ₽":["Rango salarial en la ciudad: ",["low"],"–",["high"]," mil ₽"],\
"въезд без визы":["entrada sin visado"],\
"Доход до налогов":["Ingreso antes de impuestos"],\
"Налог на доход":["Impuesto sobre la renta"],\
"Права работать нет":["Sin derecho a trabajar"],\
"Право работать: есть · {mode}":["Derecho a trabajar: sí · ",["mode"]],\
"Право работать: есть · без визы":["Derecho a trabajar: sí · sin visado"],\
"Право работать: неизвестно · виза не проверена":["Derecho a trabajar: desconocido · visado sin comprobar"],\
"Право работать: с условиями · {mode}":["Derecho a trabajar: con condiciones · ",["mode"]],\
"работа по найму на месте":["empleo por cuenta ajena en el lugar"],\
"релокация от работодателя":["reubicación por parte de la empresa"],\
"удалённая работа из страны":["trabajo remoto desde el país"],\
"National Insurance: 2% свыше £50 270":["National Insurance: 2 % por encima de 50.270 £"],\
"National Insurance: 8% от £12 570 до £50 270":["National Insurance: 8 % de 12.570 £ a 50.270 £"],\
"Взнос в систему здравоохранения GeSY":["Cotización al sistema de salud GeSY"],\
"Взнос в фонд страхования военнослужащих":["Cotización al fondo de seguro de militares"],\
"Взносы на медицинское страхование":["Cotizaciones del seguro médico"],\
"Гербовый сбор":["Impuesto de timbre"],\
"Медицинское страхование":["Seguro médico"],\
"Надбавка по уходу для бездетных":["Recargo del seguro de dependencia para quienes no tienen hijos"],\
"Накопительная пенсионная схема работника":["Plan de pensiones de capitalización del trabajador"],\
"Накопительная пенсия: 10% сверх 500 000 ֏":["Pensión de capitalización: 10 % por encima de 500 000 ֏"],\
"Накопительная пенсия: 5% до 500 000 ֏":["Pensión de capitalización: 5 % hasta 500 000 ֏"],\
"Обязательные пенсионные взносы":["Cotizaciones obligatorias de pensiones"],\
"Пенсионное и инвалидное страхование":["Seguro de pensiones e invalidez"],\
"Пенсионное страхование":["Seguro de pensiones"],\
"Социальное страхование":["Seguridad social"],\
"Социальное страхование (SGK)":["Seguridad social (SGK)"],\
"Страхование от безработицы":["Seguro de desempleo"],\
"Страхование по уходу":["Seguro de dependencia"],\
"{count, plural, one {Выбрано # роль} few {Выбрано # роли} many {Выбрано # ролей} other {Выбрано # роли}}":[["count","plural",{"one":["#"," puesto seleccionado"],"other":["#"," puestos seleccionados"]}]],\
"{count, plural, one {Ещё # роль по вашему профилю} few {Ещё # роли по вашему профилю} many {Ещё # ролей по вашему профилю} other {Ещё # роли по вашему профилю}}":[["count","plural",{"one":["#"," puesto más que encaja con tu perfil"],"other":["#"," puestos más que encajan con tu perfil"]}]],\
"{count, plural, one {Ещё # роль} few {Ещё # роли} many {Ещё # ролей} other {Ещё # роли}}":[["count","plural",{"one":["#"," puesto más"],"other":["#"," puestos más"]}]],\
"Все роли на Pro":["Todos los puestos con Pro"],\
"Другие роли на Standard":["Más puestos con Standard"],\
"Роли не сохранились. Отметки остались — попробуйте ещё раз.":["No se guardaron los puestos. Tu selección sigue aquí. Inténtalo de nuevo."],\
"Роли не сохранились. Отметки остались.":["No se guardaron los puestos. Tu selección sigue aquí."],\
"{count, plural, one {# вопрос по роли.} few {# вопроса по роли.} many {# вопросов по роли.} other {# вопроса по роли.}}":[["count","plural",{"one":["#"," pregunta sobre el puesto."],"other":["#"," preguntas sobre el puesto."]}]],\
"{first} и ещё {more}":[["first"]," y ",["more"]," más"],\
"Вопросы по роли.":["Preguntas sobre el puesto."],\
"вы добавили":["añadido por ti"],\
"не начата":["sin empezar"],\
"по вашему опыту":["según tu experiencia"],\
"пройдена":["completada"],\
"пройдена · {confirmed} из {total}":["completada · ",["confirmed"]," de ",["total"]],\
"роль поиска":["puesto objetivo"],\
"{done, plural, =1 {Раскрыт # пункт из {total}} one {Раскрыто # пункт из {total}} few {Раскрыто # пункта из {total}} many {Раскрыто # пунктов из {total}} other {Раскрыто # пункта из {total}}}":[["done","plural",{"one":["#"," de ",["total"]," puntos cubierto"],"other":["#"," de ",["total"]," puntos cubiertos"]}]],\
"{total, plural, one {Раскрыты все # пункт} few {Раскрыты все # пункта} many {Раскрыты все # пунктов} other {Раскрыты все # пункта}}":[["total","plural",{"one":["Cubierto el único punto"],"other":["Cubiertos los ","#"," puntos"]}]],\
"Не подтверждено":["Sin confirmar"],\
"Не подтверждено: {reason}":["Sin confirmar: ",["reason"]],\
"Не проверяли":["Sin comprobar"],\
"Не хватило: {head} и {last}.":["Faltó: ",["head"]," y ",["last"],"."],\
"Не хватило: {last}.":["Faltó: ",["last"],"."],\
"О вашем опыте":["Sobre tu experiencia"],\
"Ответ засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Respuesta aceptada: ",["done"]," de ",["total","plural",{"one":["#"," punto"],"other":["#"," puntos"]}]],\
"Ответ не засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Respuesta no aceptada: ",["done"]," de ",["total","plural",{"one":["#"," punto"],"other":["#"," puntos"]}]],\
"Подтверждено {confirmed, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}} из {total}":[["confirmed"]," de ",["total","plural",{"one":["#"," competencia confirmada"],"other":["#"," competencias confirmadas"]}]],\
"Пункты не раскрыты":["Ningún punto cubierto"],\
"Искать в {count} ролях":["Buscar en ",["count"]," puestos"],\
"Искать в роли {role}":["Buscar ",["role"]],\
"Все компании":["Todas las empresas"],\
"Хочу в компанию":["Empresas objetivo"],\
"Без имени":["Sin nombre"],\
"Знакомых в компании не нашли":["No se encontraron contactos en la empresa"],\
"имя скрыто":["nombre oculto"],\
"Ищем знакомых в компании…":["Buscando contactos en la empresa…"],\
"круг {circle}":["grado ",["circle"]],\
"Круг 1 — вы знакомы, круг 2 — вас может представить общий контакт, круг 3 — холодный отклик.":["1.er grado: se conocen. 2.º grado: un conocido puede presentarte. 3.er grado: un mensaje en frío."],\
"Люди компании из вашей сети":["Personas de la empresa en tu red"],\
"Найти рекрутера":["Encontrar un reclutador"],\
"Написать знакомому":["Escribir a un contacto"],\
"Не удалось загрузить людей компании":["No se pudo cargar a las personas de la empresa"],\
"Откликнуться на вакансию":["Postularme a una oferta"],\
"Попросить представить":["Pedir una presentación"],\
"Участник платформы":["Miembro de la plataforma"],\
"Холодный отклик":["Candidatura en frío"],\
"Что значат круги":["Qué significan los grados"],\
"В списке «Хочу»":["En tus empresas objetivo"],\
"Загружаем компанию":["Cargando la empresa"],\
"К списку компаний":["A la lista de empresas"],\
"Компания не загрузилась.":["La empresa no se cargó."],\
"Не удалось сохранить отметку":["No se pudo guardar la marca"],\
"О компании":["Sobre la empresa"],\
"Подходящих вакансий в этой компании нет":["No hay ofertas adecuadas en esta empresa"],\
"У неё нет вакансий по вашим ролям и условиям.":["No tiene ofertas para tus puestos y preferencias."],\
"Вакансии по вашим ролям · <n>{total}</n>":["Ofertas para tus puestos · <n>",["total"],"</n>"],\
"Другие вакансии компании · {total}":["Otras ofertas de la empresa · ",["total"]],\
"Не удалось загрузить. Нажмите ещё раз.":["No se pudo cargar. Inténtalo de nuevo."],\
"Подходящих вакансий сейчас нет":["Ahora no hay ofertas adecuadas"],\
"Показать ещё {step}":["Mostrar ",["step"]," más"],\
"Совпадение требований вакансии с подтверждённым опытом профиля.":["Cuánto coinciden los requisitos de la oferta con la experiencia confirmada de tu perfil."],\
"Отметку не удалось отменить.":["No se pudo deshacer la marca."],\
"Отмечено: письмо {to} отправлено":["Marcado: mensaje a ",["to"]," enviado"],\
"Отмечено: письмо отправлено":["Marcado: mensaje enviado"],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}} в подборке":[["count","plural",{"one":["empresa"],"other":["empresas"]}]," en tus recomendadas"],\
"Город: {location}":["Ciudad: ",["location"]],\
"Интервью":["Entrevistas"],\
"Ответили":["Respondieron"],\
"Отказ":["Rechazada"],\
"Отрасль: {industry}":["Sector: ",["industry"]],\
"Оффер":["Oferta de trabajo"],\
"Сохранена":["Guardada"],\
"Быстрые фильтры":["Filtros rápidos"],\
"В подборке пока нет компаний":["Aún no hay empresas en tus recomendadas"],\
"В этом городе компаний с релокацией не нашли":["No se encontraron empresas con reubicación en esta ciudad"],\
"Вакансий по вашим ролям":["Ofertas para tus puestos"],\
"ещё {count} в этой порции":[["count"]," más en este bloque"],\
"Загружаем компании…":["Cargando empresas…"],\
"Знакомые":["Contactos"],\
"Компании в подборке":["Empresas en tus recomendadas"],\
"Компании подборки":["Empresas de tus recomendadas"],\
"Компании с релокацией":["Empresas con reubicación"],\
"Компаний с релокацией в подборке не нашли":["No se encontraron empresas con reubicación en tus recomendadas"],\
"Не удалось загрузить компании":["No se pudieron cargar las empresas"],\
"Не удалось сохранить отметку: {name}":["No se pudo guardar la marca: ",["name"]],\
"Поиск среди {all}":["Buscar entre ",["all"]],\
"Поиск среди {all} компаний":["Buscar entre ",["all"]," empresas"],\
"Поиск среди компаний":["Buscar entre empresas"],\
"Показать ещё {step} · осталось <n>{left}</n>":["Mostrar ",["step"]," más · quedan <n>",["left"],"</n>"],\
"Посмотреть удалённую работу":["Ver trabajo remoto"],\
"Сортировка":["Orden"],\
"Таких компаний в подборке нет":["No hay empresas así en tus recomendadas"],\
"в сети":["en tu red"],\
"нет знакомых":["sin contactos"],\
"Хочу":["Objetivo"],\
"Хочу в компанию: {name}":["Añadir a empresas objetivo: ",["name"]],\
"Выбранные фильтры":["Filtros seleccionados"],\
"Любой город":["Cualquier ciudad"],\
"Показать компании":["Mostrar empresas"],\
"Помогают с релокацией":["Ayudan con la reubicación"],\
"Сбросить":["Restablecer"],\
"Сбросить всё":["Restablecer todo"],\
"Убрать: {label}":["Quitar: ",["label"]],\
"Фильтры · {count}":["Filtros · ",["count"]],\
"Есть контакты в сети":["Con contactos en tu red"],\
"По алфавиту":["Alfabético"],\
"По вакансиям":["Por ofertas"],\
"По контактам в сети":["Por contactos en tu red"],\
"Рекрутер известен":["Reclutador conocido"],\
"{name} в списке «Хочу»":[["name"]," añadida a empresas objetivo"],\
"{name} убрана из «Хочу»":[["name"]," quitada de empresas objetivo"],\
"Не удалось сохранить отметку «Хочу».":["No se pudo guardar la marca de empresa objetivo."],\
"Новые вакансии по вашим ролям появятся здесь.":["Las nuevas ofertas para tus puestos aparecerán aquí."],\
"{count} в связях":[["count"]," en conexiones"],\
"В этом городе компаний с переездом не нашли":["No se encontraron empresas que ayuden con la mudanza en esta ciudad"],\
"где больше вакансий":["más ofertas"],\
"где больше связей":["más conexiones"],\
"Есть мои связи":["Con mis conexiones"],\
"Загружаем компании":["Cargando empresas"],\
"Загрузить ещё {step}":["Cargar ",["step"]," más"],\
"Изменить роли":["Cambiar puestos"],\
"Компании появятся вместе с вакансиями по вашим ролям":["Las empresas aparecerán junto con las ofertas para tus puestos"],\
"Компаний, которые помогают с переездом, не нашли":["No se encontraron empresas que ayuden con la mudanza"],\
"Не удалось загрузить компании.":["No se pudieron cargar las empresas."],\
"Не удалось загрузить следующие {step}.":["No se pudieron cargar las ",["step"]," siguientes."],\
"нет связей":["sin conexiones"],\
"Открыть: {name}":["Abrir: ",["name"]],\
"по алфавиту":["alfabético"],\
"поиск":["búsqueda"],\
"Показано {shown} из {total}":["Mostrando ",["shown"]," de ",["total"]],\
"Помогают с переездом":["Ayudan con la mudanza"],\
"Порядок":["Orden"],\
"с вакансиями по вашим ролям":["con ofertas para tus puestos"],\
"Сначала":["Ordenar por"],\
"Снять все фильтры":["Quitar todos los filtros"],\
"Снять: {label}":["Quitar: ",["label"]],\
"Фильтры компаний":["Filtros de empresas"],\
"Показать {count} {companyWord}":["Mostrar ",["count"]," ",["companyWord"]],\
"Показывать":["Mostrar"],\
"{circle} круг":[["circle","selectordinal",{"one":["#",".er"],"other":["#",".º"]}]," grado"],\
"1 круг — вы знакомы; 2 круг — знакомый вашего знакомого; 3 круг — знакомый через двоих":["1.er grado: os conocéis; 2.º: conocido de un contacto; 3.º: a través de dos personas"],\
"Имя скрыто":["Nombre oculto"],\
"Ищем знакомых в компании":["Buscando contactos en la empresa"],\
"круги знакомства":["grados de relación"],\
"Люди не загрузились.":["No se cargaron las personas."],\
"Можно откликнуться напрямую.":["Puedes postularte directamente."],\
"Мои связи в компании":["Mis contactos en la empresa"],\
"Написать рекрутеру":["Escribir al reclutador"],\
"Что значат круги: {circles}":["Qué significan los grados: ",["circles"]],\
"Написать {name}":["Escribir a ",["name"]],\
"Я написал":["Escribí"],\
"Я написал {name}":["Escribí a ",["name"]],\
"Все разговоры":["Todos los chats"],\
"Записи на проверку":["Entradas por revisar"],\
"ИИ-консультант · Резюме":["Coach de IA · Currículum"],\
"К разговору":["Volver a la conversación"],\
"Новый разговор":["Nueva conversación"],\
"Новый разговор не начался":["La nueva conversación no se inició"],\
"Ваш вопрос ИИ-консультанту":["Tu pregunta al coach de IA"],\
"Диалог заполнен":["La conversación está llena"],\
"до <num>{date}</num>":["hasta el <num>",["date"],"</num>"],\
"Лимит диалогов исчерпан":["Límite de conversaciones alcanzado"],\
"Начать новый":["Empezar una nueva"],\
"обновится <num>{date}</num>":["se renueva el <num>",["date"],"</num>"],\
"Ответ не пришёл":["No llegó la respuesta"],\
"Разговор не загрузился":["La conversación no se cargó"],\
"Спросите своими словами":["Pregunta con tus propias palabras"],\
"Записано в профиль: {statement}":["Añadido a tu perfil: ",["statement"]],\
"Записать в профиль: {statement}":["Añadir a tu perfil: ",["statement"]],\
"Запись в профиль":["Entrada del perfil"],\
"Запись в профиль, нужно ваше решение":["Entrada del perfil: necesita tu decisión"],\
"Не нужно":["No hace falta"],\
"Открыть в профиле":["Abrir en el perfil"],\
"Было":["Antes"],\
"Отклонить":["Rechazar"],\
"Показать, что было":["Mostrar el original"],\
"Правка не применилась":["La edición no se aplicó"],\
"Правка резюме: {place}":["Edición del currículum: ",["place"]],\
"Применено":["Aplicado"],\
"Станет":["Después"],\
"Начать":["Empezar"],\
"Продолжить разговор":["Continuar la conversación"],\
"Разговор не продолжился":["La conversación no se reanudó"],\
"Разговоров пока нет":["Aún no hay conversaciones"],\
"Разговоры не загрузились":["Las conversaciones no se cargaron"],\
"Разговоры, последние сверху":["Conversaciones, las más recientes primero"],\
"consultant.package.toProfile":["Ver perfil"],\
"Внесено: {count}":["Añadidos: ",["count"]],\
"Внести в профиль":["Añadir al perfil"],\
"Готовлю правки профиля":["Preparando cambios del perfil"],\
"Не внеслось":["No se ha añadido"],\
"Не удалось подготовить правки":["No se han podido preparar los cambios"],\
"Правка профиля":["Cambio del perfil"],\
"Правки отменены":["Cambios cancelados"],\
"Правки профиля · {count}":["Cambios del perfil · ",["count"]],\
"Исправить: {text}":["Editar: ",["text"]],\
"«{statement}» — из беседы {day}, запись вы подтвердили: «Верно».":["«",["statement"],"» — de la conversación del ",["day"],"; confirmaste la entrada: «Sí»."],\
"«{statement}» — из беседы {day}.":["«",["statement"],"» — de la conversación del ",["day"],"."],\
"«{statement}» — из беседы, запись вы подтвердили: «Верно».":["«",["statement"],"» — de la conversación; confirmaste la entrada: «Sí»."],\
"«{statement}» — из беседы.":["«",["statement"],"» — de la conversación."],\
"«{statement}».":["«",["statement"],"»."],\
"{place} · первая строка":[["place"]," · primera línea"],\
"Не получилось подготовить правку":["No se pudo preparar la edición"],\
"Новая строка: «{place}».":["Línea nueva: «",["place"],"»."],\
"Новая строка.":["Línea nueva."],\
"Попробовать ещё раз":["Intentar de nuevo"],\
"Причина правки":["Motivo de la edición"],\
"Готовлю другой вариант…":["Preparando otra versión…"],\
"{shown} из {total}":[["shown"]," de ",["total"]],\
"Все записи проверены":["Todas las entradas revisadas"],\
"Записи не загрузились":["Las entradas no se cargaron"],\
"Показать ещё {count}":["Mostrar ",["count"]," más"],\
"ИИ-консультант":["Coach de IA"],\
"{count, plural, one {# запись ждёт проверки} few {# записи ждут проверки} many {# записей ждут проверки} other {# записи ждут проверки}}":[["count","plural",{"one":["#"," entrada espera revisión"],"other":["#"," entradas esperan revisión"]}]],\
"{left, plural, one {Остался # диалог} few {Осталось # диалога} many {Осталось # диалогов} other {Осталось # диалога}}":[["left","plural",{"one":["Queda ","#"," conversación"],"other":["Quedan ","#"," conversaciones"]}]],\
"Вчера, {time}":["Ayer, ",["time"]],\
"ИИ-консультант · {stage}":["Coach de IA · ",["stage"]],\
"Разговор без темы":["Conversación sin tema"],\
"Сегодня":["Hoy"],\
"Сегодня, {time}":["Hoy, ",["time"]],\
"{group} · инструменты":[["group"]," · herramientas"],\
"{group} · команда":[["group"]," · equipo"],\
"{group} · новое место":[["group"]," · nuevo empleo"],\
"{group} · результаты":[["group"]," · resultados"],\
"{group} · убрать":[["group"]," · eliminar"],\
"{named} и ещё {count}":[["named"]," y ",["count"]," más"],\
"В «О себе» больше нет места, туда не вошло: {left}. Сократите раздел и напишите мне об этом ещё раз.":["La sección «Sobre ti» está completa y esto no cupo: ",["left"],". Acorta la sección y vuelve a contármelo."],\
"В карточке больше нет места, в неё не вошло: {left}. Внесите эти правки и напишите мне об остальном ещё раз.":["La tarjeta está completa y esto no cupo: ",["left"],". Añade estos cambios al perfil y vuelve a contarme el resto."],\
"В описании проекта «{group}» больше нет места, туда не вошло: {left}. Сократите описание и напишите мне об этом ещё раз.":["La descripción de «",["group"],"» está completa y esto no cupo: ",["left"],". Acórtala y vuelve a contármelo."],\
"Не внесено: «{asked}». Должность, название и даты места работы исправьте в «Профиле», в разделе «Опыт».":["No se ha aplicado: «",["asked"],"». Corrige el cargo, el nombre de la empresa y las fechas en «Perfil», sección «Experiencia»."],\
"Не внесено: «{asked}». Исправьте это в «Профиле».":["No se ha aplicado: «",["asked"],"». Corrígelo en «Perfil»."],\
"Пожелания":["Preferencias"],\
"ИИ-консультант печатает":["El coach de IA está escribiendo"],\
"Открыть «Карьеру»":["Abrir Carrera"],\
"Открыть вакансии":["Abrir Empleos"],\
"{now} — из ваших записей":[["now"],", según tus entradas"],\
"Из записи {longDate}: «{quote}».":["De tu entrada del ",["longDate"],": «",["quote"],"»."],\
"Откуда {now}":["De dónde sale ",["now"]],\
"Подставить {now} в «Сейчас»?":["¿Usar ",["now"]," como valor actual?"],\
"{date} · срок цели «{title}»":[["date"]," · vence el objetivo «",["title"],"»"],\
"Ближайшее":["Lo próximo"],\
"Загружаем записи":["Cargando entradas"],\
"Записей такого типа пока нет.":["Todavía no hay entradas de este tipo."],\
"Не удалось загрузить":["No se pudo cargar"],\
"Подготовить цели":["Preparar objetivos"],\
"Фильтр по типу записи":["Filtrar por tipo de entrada"],\
"Адаптация":["Incorporación"],\
"день {number}":["día ",["number"]],\
"Добавить план":["Añadir un plan"],\
"Задать цель":["Fijar un objetivo"],\
"Начать с плана адаптации":["Empezar con un plan de incorporación"],\
"Первая запись":["Primera entrada"],\
"Первый рабочий день. С чего начнём дневник?":["Es tu primer día. ¿Cómo quieres empezar el diario?"],\
"С чего начнём дневник?":["¿Cómo quieres empezar el diario?"],\
"Цели":["Objetivos"],\
"Без цели":["Sin objetivo"],\
"Запись":["Entrada"],\
"Запись не сохранилась":["La entrada no se guardó"],\
"Изменить запись":["Editar entrada"],\
"Тип":["Tipo"],\
"Тип записи":["Tipo de entrada"],\
"Запись не удалилась":["La entrada no se eliminó"],\
"{who} · до {date}":[["who"]," · hasta el ",["date"]],\
"Загружаем цель":["Cargando el objetivo"],\
"Как считается":["Cómo se calcula"],\
"не внесено":["sin introducir"],\
"Показатели рядом":["Indicadores relacionados"],\
"Почему отстаёт":["Por qué va con retraso"],\
"Такой цели нет: возможно, её удалили.":["No encontramos este objetivo. Puede que se haya eliminado."],\
"Цели и показатели":["Objetivos e indicadores"],\
"Цель не загрузилась":["El objetivo no se cargó"],\
"Записи по цели · {count}":["Entradas del objetivo · ",["count"]],\
"Горизонт":["Plazo"],\
"Изменить цель":["Editar objetivo"],\
"Коротко, для заголовка":["Un nombre corto para el encabezado"],\
"Кто поставил":["Quién lo fijó"],\
"Название":["Nombre"],\
"Например: найм":["Por ejemplo: contratación"],\
"Например: сократить простой судна":["Por ejemplo: reducir el tiempo de inactividad del buque"],\
"Новая цель":["Nuevo objetivo"],\
"Сохранить цель":["Guardar objetivo"],\
"Цель добавлена":["Objetivo añadido"],\
"Цель не сохранилась":["El objetivo no se guardó"],\
"Цель сохранена":["Objetivo guardado"],\
"Дата":["Fecha"],\
"Загружаем замеры":["Cargando mediciones"],\
"Замеры · {count}":["Historial · ",["count"]],\
"Замеры не загрузились":["Las mediciones no se cargaron"],\
"Значение":["Valor"],\
"История замеров":["Historial de mediciones"],\
"Комментарий":["Comentario"],\
"diary.moveToResults":["Pasar"],\
"Внести":["Añadir"],\
"Достигнута, перенесём в Итоги и профиль":["Conseguido. Pásalo a Logros y a tu perfil"],\
"В архив":["Archivar"],\
"Вернуть из архива":["Restaurar del archivo"],\
"Ещё действия: цель":["Más acciones: objetivo"],\
"Например: отменена директором, банк меняет платформу":["Por ejemplo: cancelado por la dirección, el banco cambia de plataforma"],\
"Почему":["Motivo"],\
"Убрать цель в архив?":["¿Archivar este objetivo?"],\
"Цель в архиве":["Objetivo archivado"],\
"Цель не вернулась":["El objetivo no se restauró"],\
"Задача не добавилась, повторите":["La tarea no se añadió. Inténtalo de nuevo"],\
"Задач по цели нет.":["Este objetivo no tiene tareas."],\
"Задачи":["Tareas"],\
"Задачи не загрузились":["Las tareas no se cargaron"],\
"Отметка не сохранилась, повторите":["Tu cambio no se guardó. Inténtalo de nuevo"],\
"Выберите место работы":["Elige un empleo"],\
"Напишите строку для профиля":["Escribe una línea para tu perfil"],\
"Строка в «Моём опыте»: {title}":["Línea en «Mi experiencia»: ",["title"]],\
"Строка в профиль":["Añadir una línea a tu perfil"],\
"Строка не добавилась. Повторите.":["La línea no se añadió. Inténtalo de nuevo."],\
"Добавить цель":["Añadir objetivo"],\
"Ещё действия: цели":["Más acciones: objetivos"],\
"Загрузить KPI":["Subir KPI"],\
"встреча":["reunión"],\
"встреча: {personName}":["reunión: ",["personName"]],\
"Подготовить встречу":["Preparar la reunión"],\
"% от плана":["% del plan"],\
"Архив · {count}":["Archivo · ",["count"]],\
"Выполнить план квартала":["Cumplir el plan del trimestre"],\
"Горизонт целей":["Plazo de los objetivos"],\
"дней от начала до результата":["días desde el inicio hasta el resultado"],\
"Загружаем примеры":["Cargando ejemplos"],\
"Загружаем цели":["Cargando objetivos"],\
"закрыто по плану найма":["cubiertas según el plan de contratación"],\
"Закрыть вакансии в команду":["Cubrir las ofertas abiertas del equipo"],\
"Значения вносите вы: в итоге недели или в карточке цели; рядом — дата замера. «Отстаёт» — если по последнему замеру цель не успевает к сроку при равномерном темпе.":["Los valores los introduces tú en el resumen semanal o en la página del objetivo, y junto a cada uno se muestra la fecha. Un objetivo va «con retraso» cuando, a ritmo constante, no llegará a la meta en el plazo."],\
"Какие у вас цели на этот квартал?":["¿Cuáles son tus objetivos para este trimestre?"],\
"Какие цели в роли «{label}» в первом квартале?":["¿Cuáles son tus objetivos del primer trimestre como ",["label"],"?"],\
"На этот срок целей нет.":["No hay objetivos para este plazo."],\
"Откуда цифры":["De dónde salen las cifras"],\
"Почему в архиве":["Por qué está archivado"],\
"Пример":["Ejemplo"],\
"Пример для роли «{label}»":["Ejemplo para ",["label"]],\
"Пример целей":["Ejemplo de objetivos"],\
"Пример целей для роли":["Ejemplo de objetivos para el puesto"],\
"Разобрать {name}":["Revisar ",["name"]],\
"Сократить срок ключевого процесса":["Acortar un proceso clave"],\
"Цели не загрузились":["Los objetivos no se cargaron"],\
"Цели обычно ставит руководитель. Спросите на первой встрече, как будет измеряться успех к 90-му дню.":["Normalmente los objetivos los fija tu responsable. En la primera reunión, pregunta cómo se medirá el éxito al día 90."],\
"diary.target":["Meta"],\
"Например: оборот, часов":["Por ejemplo: rotación, horas"],\
"Показатели · {count} из {max}":["Indicadores · ",["count"]," de ",["max"]],\
"Показатель":["Indicador"],\
"diary.period":["Plazo"],\
"Важность, %":["Peso, %"],\
"Верно: {name}":["Correcto: ",["name"]],\
"Загрузить заново":["Subir de nuevo"],\
"Откуда показатели":["De dónde salen los indicadores"],\
"показатель":["indicador"],\
"Проверьте, как мы поняли":["Comprueba lo que entendimos"],\
"Добавлено целей: {count}":["Objetivos añadidos: ",["count"]],\
"Загружаем показатели":["Cargando indicadores"],\
"Показателей: {count}.":["Indicadores: ",["count"],"."],\
"Показатели не загрузились":["Los indicadores no se cargaron"],\
"Принять {chosen}":["Aceptar ",["chosen"]],\
"Цели не добавились":["Los objetivos no se añadieron"],\
"Загруженный {what} удалён":[["what"]," subido eliminado"],\
"Не удалилось":["No se eliminó"],\
"Строки на проверке и принятые цели останутся.":["Las filas en revisión y los objetivos aceptados se quedarán."],\
"текст":["texto"],\
"Удалить загруженный {what}":["Eliminar ",["what"]," subido"],\
"Удалить загруженный {what}?":["¿Eliminar ",["what"]," subido?"],\
"файл":["archivo"],\
"diary.correct":["Correcto"],\
"diary.nextQuarterLower":["siguiente"],\
"diary.review":["Revisión"],\
"Важность":["Peso"],\
"Важность, %: {name}":["Peso, %: ",["name"]],\
"вы":["tú"],\
"год":["año"],\
"квартал":["trimestre"],\
"команда":["equipo"],\
"Кто поставил: {name}":["Quién lo fijó: ",["name"]],\
"Показатели из KPI":["Indicadores de tus KPI"],\
"Показатель: {name}":["Indicador: ",["name"]],\
"руководитель":["responsable"],\
"Срок: {name}":["Plazo: ",["name"]],\
"Цель: {name}":["Meta: ",["name"]],\
"diary.readKpi":["Convertir en objetivos"],\
"Берём только то, что написано: показатель, цель, срок, вес и кто поставил. Файл хранится зашифрованным, удалить его можно на проверке.":["Tomamos solo lo que está escrito: el indicador, la meta, el plazo, el peso y quién lo fijó. El archivo se guarda cifrado y puedes eliminarlo en la pantalla de revisión."],\
"Ввести вручную":["Introducir a mano"],\
"Вставьте текст KPI или выберите файл":["Pega el texto de tus KPI o elige un archivo"],\
"Загрузите KPI":["Sube tus KPI"],\
"Загрузите KPI, разберём на цели":["Sube tus KPI y los convertiremos en objetivos"],\
"Загрузить другой файл":["Subir otro archivo"],\
"Например: релиз — не дольше недели к концу января, вес 30 %":["Por ejemplo: lanzamiento en una semana o menos a finales de enero, peso del 30 %"],\
"Не нашли показатели":["No encontramos indicadores"],\
"Не получилось прочитать файл":["No pudimos leer el archivo"],\
"Не получилось разобрать":["No pudimos procesarlo"],\
"Разбираем KPI":["Procesando tus KPI"],\
"Текст":["Texto"],\
"Файл больше 4 МБ":["El archivo supera los 4 MB"],\
"Файл таблицы":["Archivo de hoja de cálculo"],\
"Фото слайда":["Foto de una diapositiva"],\
"Введите число":["Introduce un número"],\
"да или нет":["sí o no"],\
"День замера":["Fecha de la medición"],\
"Замер не сохранился. Повторите.":["La medición no se guardó. Inténtalo de nuevo."],\
"Например: 12 откликов, 3 интервью":["Por ejemplo: 12 candidaturas, 3 entrevistas"],\
"Сохранить замер":["Guardar medición"],\
"Быстрая запись":["Entrada rápida"],\
"Записать":["Añadir entrada"],\
"Новая запись":["Nueva entrada"],\
"Остановить диктовку":["Detener el dictado"],\
"Что произошло?":["¿Qué ha pasado?"],\
"В профиле нет мест работы":["Tu perfil aún no tiene empleos"],\
"Загружаем места работы":["Cargando tus empleos"],\
"Места работы не загрузились":["Tus empleos no se cargaron"],\
"Место работы":["Experiencia laboral"],\
"Например: убрали очередь":["Por ejemplo: eliminamos la cola"],\
"Убрать из итога":["Quitar del resumen"],\
"Что ещё получилось":["Qué más ha salido bien"],\
"Что получилось":["Qué ha salido bien"],\
"Итог не сохранился":["El resumen no se guardó"],\
"Итог недели":["Resumen semanal"],\
"Итог недели сохранён":["Resumen semanal guardado"],\
"Неделя":["Semana"],\
"Неделя {number}":["Semana ",["number"]],\
"Неделя не загрузилась":["La semana no se cargó"],\
"Собираем неделю":["Preparando la semana"],\
"Сохранить итог":["Guardar resumen"],\
"Изменить итог":["Editar resumen"],\
"Подвести итог":["Resumir la semana"],\
"Замеры":["Mediciones"],\
"Откуда план":["De dónde sale el plan"],\
"План на неделю":["Plan de la semana"],\
"Что мешает":["Qué lo dificulta"],\
"Дневник виден только вам: работодатель его не видит.":["Solo tú puedes ver tu diario. Las empresas no."],\
"answer.no":["no"],\
"да":["sí"],\
"Назовите цель":["Ponle nombre al objetivo"],\
"Не больше трёх слов":["Tres palabras como máximo"],\
"У показателя нужны название и цель":["Un indicador necesita nombre y meta"],\
"до {shortDate}":["hasta el ",["shortDate"]],\
"{count, plural, =1 {{names} отстаёт, {first} идёт по плану} other {{names} отстают, {first} идёт по плану}}":[["count","plural",{"one":[["names"]," va con retraso, ",["first"]," va según el plan"],"other":[["names"]," van con retraso, ",["first"]," va según el plan"]}]],\
"{count, plural, =1 {{names} отстаёт} other {{names} отстают}}":[["count","plural",{"one":[["names"]," va con retraso"],"other":[["names"]," van con retraso"]}]],\
"{count, plural, one {# показатель} few {# показателя} many {# показателей} other {# показателя}}":[["count","plural",{"one":["#"," indicador"],"other":["#"," indicadores"]}]],\
"{count, plural, one {Отстают # цель} few {Отстают # цели} many {Отстают # целей} other {Отстают # цели}}":[["count","plural",{"one":["#"," objetivo va con retraso"],"other":["#"," objetivos van con retraso"]}]],\
"{quarter} — {value}":[["quarter"],": ",["value"]],\
"{quarter} квартал {year}":[["quarter"]," ",["year"]],\
"{shown} из {target}":[["shown"]," de ",["target"]],\
"{shown} из {target} и меньше":[["shown"]," (meta ≤ ",["target"],")"],\
"diary.nextQuarter":["Siguiente"],\
"было {was}":["era ",["was"]],\
"Вклад кварталов: {list}":["Por trimestre: ",["list"]],\
"внесите в итоге недели":["añádelo en el resumen semanal"],\
"Внесите первые замеры":["Añade tus primeras mediciones"],\
"Год":["Año"],\
"до {date}":["hasta el ",["date"]],\
"договорились {date}":["acordado el ",["date"]],\
"достигнута":["conseguido"],\
"из {target}":["de ",["target"]],\
"из {target} в {quarter} кв.":["de ",["target"]," en ",["quarter"]],\
"из {target} и меньше":["(meta ≤ ",["target"],")"],\
"Квартал":["Trimestre"],\
"не сделано":["sin hacer"],\
"нет замера":["sin medición"],\
"Отстаёт «{title}»":["«",["title"],"» va con retraso"],\
"по плану":["según el plan"],\
"Последний замер {weeks, plural, one {# неделю} few {# недели} many {# недель} other {# недели}} назад":["Última medición hace ",["weeks","plural",{"one":["#"," semana"],"other":["#"," semanas"]}]],\
"Убрана в архив {day}. Причина: {cause}":["Archivado el ",["day"],". Motivo: ",["cause"]],\
"Убрана в архив. Причина: {cause}":["Archivado. Motivo: ",["cause"]],\
"Цели идут по плану":["Tus objetivos van según el plan"],\
"{source}, загружено {day}.":[["source"],", subido el ",["day"],"."],\
"вес {weight} %":["peso del ",["weight"]," %"],\
"Вес в сумме — {sum} %":["Peso total: ",["sum"]," %"],\
"Вес в сумме — {sum} %, нужно 100 %":["Los pesos suman ",["sum"]," %. Tienen que sumar 100 %"],\
"Замеры вносятся в карточке цели; вес в сумме — {sum} %.":["Añade las mediciones en la página del objetivo. Peso total: ",["sum"]," %."],\
"Замеры вносятся в карточке цели.":["Añade las mediciones en la página del objetivo."],\
"Из таблицы":["De una hoja de cálculo"],\
"Из текста":["De un texto"],\
"Из фото":["De una foto"],\
"Укажите показатель":["Introduce el indicador"],\
"Укажите цель":["Introduce la meta"],\
"Укажите цель и срок":["Introduce la meta y el plazo"],\
"Укажите, кто ставит цель":["Elige quién fija el objetivo"],\
"Встреча":["Reunión"],\
"заметка":["nota"],\
"Заметка":["Nota"],\
"Итог недели подведён":["Resumen semanal hecho"],\
"Итог недели: {first}":["Resumen de la semana: ",["first"]],\
"Мешает: {text}":["Dificulta: ",["text"]],\
"Помогло: {text}":["Ayudó: ",["text"]],\
"проблема":["problema"],\
"Проблема":["Problema"],\
"результат":["resultado"],\
"{title}: с {from} до {to}":[["title"],": de ",["from"]," a ",["to"]],\
"Запись не вернулась":["La entrada no se restauró"],\
"Запись удалена":["Entrada eliminada"],\
"Невыполненное обещание прошлой недели перенесено в план.":["Un pendiente de la semana pasada se pasó al plan."],\
"Предложено по вашим целям: сначала отстающие и те, где давно не было замера.":["Sugerido según tus objetivos: primero los que van con retraso o llevan tiempo sin medirse."],\
"В профиле уже 20 ссылок":["Tu perfil ya tiene 20 enlaces"],\
"Добавить ссылку":["Añadir un enlace"],\
"Ссылка":["Enlace"],\
"Ссылка не сохранилась":["El enlace no se guardó"],\
"Это не адрес страницы":["Esto no es la dirección de una página web"],\
"Другие способы":["Otras opciones"],\
"Открыть находку {position}":["Abrir resultado ",["position"]],\
"Открыть страницу":["Abrir la página"],\
"Отметьте здесь, что письмо ушло":["Marca aquí que enviaste el correo"],\
"Отправьте его со своей почты.":["Envíala desde tu propio correo."],\
"Отправьте письмо сайту":["Escribe al sitio"],\
"Письмо сайту об удалении":["Solicitud de eliminación al sitio"],\
"Следующая находка":["Siguiente resultado"],\
"Через 30 дней проверьте здесь, исчезла ли страница":["Dentro de 30 días, comprueba aquí si la página ya no existe"],\
"Не удалось отметить письмо.":["No se pudo marcar el correo."],\
"Не удалось проверить находку.":["No se pudo comprobar el resultado."],\
"Не удалось сохранить ответ сайта.":["No se pudo guardar la respuesta del sitio."],\
"Ответ сайта":["Respuesta del sitio"],\
"Письмо отправлено":["Correo enviado"],\
"Проверено <n>{checked}</n>":["Comprobado <n>",["checked"],"</n>"],\
"Проверить находку":["Comprobar el resultado"],\
"Проверить снова":["Comprobar de nuevo"],\
"Сайт отказал":["El sitio se negó"],\
"Удалено · проверено <n>{done}</n>":["Eliminado · comprobado <n>",["done"],"</n>"],\
"в пользу вас":["te favorece"],\
"Добавить в опыт":["Añadir a la experiencia"],\
"Добавлено в профиль":["Añadido al perfil"],\
"жалоба отправлена {asked}":["solicitud enviada ",["asked"]],\
"Находка убрана из сводки":["Resultado quitado del resumen"],\
"не совпадает с резюме":["no coincide con tu currículum"],\
"Не удалось добавить. Повторите.":["No se pudo añadir. Inténtalo de nuevo."],\
"Отмечено: не проблема":["Marcado como no problemática"],\
"Отмечено: это не ваша страница":["Marcado como página que no es tuya"],\
"разобрано":["revisado"],\
"Уже в профиле":["Ya está en tu perfil"],\
"Это не проблема":["No es un problema"],\
"{field}: «{foundValue}», в профиле — «{profileValue}»":[["field"],": «",["foundValue"],"»; tu perfil dice «",["profileValue"],"»"],\
"{title} · отказ":[["title"]," · rechazado"],\
"Google: «Результаты с вашими данными», откроется в новой вкладке":["Google: «Resultados sobre ti», se abre en una pestaña nueva"],\
"К сводке":["Volver al resumen"],\
"Находка {number} из {total}":["Resultado ",["number"]," de ",["total"]],\
"Находки больше нет":["Este resultado ya no está"],\
"Не удалось скопировать. Выделите текст вручную.":["No se pudo copiar. Selecciona el texto a mano."],\
"Ответ сайта <n>{date}</n>":["Respuesta del sitio <n>",["date"],"</n>"],\
"Открыть страницу {title}, откроется в новой вкладке":["Abrir ",["title"],", se abre en una pestaña nueva"],\
"Отмечено: это ваша страница":["Marcado como tu página"],\
"Письмо сайту":["Correo al sitio"],\
"Риск":["Riesgo"],\
"Форма Google":["Formulario de Google"],\
"Форма Яндекса":["Formulario de Yandex"],\
"Что видно":["Qué se ve"],\
"Это моё":["Es mía"],\
"Яндекс: удаление по запросам с именем, откроется в новой вкладке":["Yandex: eliminación de las búsquedas por nombre, se abre en una pestaña nueva"],\
"В проверенных источниках ничего не нашли":["No encontramos nada en las fuentes comprobadas"],\
"Искать со ссылками":["Buscar con enlaces"],\
"Полезное · {count}":["Útil · ",["count"]],\
"Проверено {checked}.":["Comprobado ",["checked"],"."],\
"Рискового не нашли: {checked, plural, one {# категория} few {# категории} many {# категорий} other {# категории}}":["No encontramos nada de riesgo: ",["checked","plural",{"one":["#"," categoría"],"other":["#"," categorías"]}]],\
"Что увидит работодатель":["Lo que verá una empresa"],\
"Не удалось загрузить цифровой след.":["No se pudo cargar tu huella digital."],\
"Найдено":["Encontrado"],\
"Не найдено":["No encontrado"],\
"Не проверено":["Sin comprobar"],\
"Открыть {site}, откроется в новой вкладке":["Abrir ",["site"],", se abre en una pestaña nueva"],\
"Проверьте сами":["Compruébalo tú"],\
"Ссылка {link} убрана":["Enlace ",["link"]," quitado"],\
"Ссылка не вернулась":["El enlace no se restauró"],\
"Ссылка не убрана":["El enlace no se quitó"],\
"Ссылка убрана":["Enlace quitado"],\
"Убрать {link}":["Quitar ",["link"]],\
"Данные для поиска":["Datos de búsqueda"],\
"Данные для поиска не отмечены":["No hay datos de búsqueda seleccionados"],\
"Ищем по: {line}":["Buscando por: ",["line"]],\
"Ищем только по данным, которые вы отметили. Не пишем от вашего имени.":["Solo buscamos con los datos que selecciones. Nunca escribimos en tu nombre."],\
"Начать поиск":["Iniciar búsqueda"],\
"Проверено категорий":["Categorías comprobadas"],\
"Разрешаю проверить, что обо мне видно в открытом доступе":["Permito que OpenQareer compruebe qué es público sobre mí"],\
"Что ищем и что не делаем":["Qué buscamos y qué no hacemos"],\
"{title} — сайту {date}":[["title"],": al sitio ",["date"]],\
"Жалоба отправлена":["Solicitud enviada"],\
"Ищем только с вашего согласия":["Solo buscamos con tu consentimiento"],\
"Находки":["Resultados"],\
"Не удалось отозвать. Повторите.":["No se pudo retirar. Inténtalo de nuevo."],\
"Отозвать согласие?":["¿Retirar el consentimiento?"],\
"Отозвать согласие? Проверки и находки удалятся.":["¿Retirar el consentimiento? Se eliminarán las comprobaciones y los resultados."],\
"Последняя проверка":["Última comprobación"],\
"Проверки и запросы":["Comprobaciones y solicitudes"],\
"Разобрать {count}":["Revisar ",["count"]],\
"Согласие дано":["Consentimiento dado"],\
"Согласие дано {since}":["Consentimiento dado ",["since"]],\
"{count, plural, =1 {имя} one {# имя} few {# имени} many {# имён} other {# имени}}":[["count","plural",{"1":["nombre"],"one":["#"," nombre"],"other":["#"," nombres"]}]],\
"{count, plural, =1 {место работы} one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"1":["empresa"],"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"{count, plural, =1 {ник} one {# ник} few {# ника} many {# ников} other {# ника}}":[["count","plural",{"1":["alias"],"one":["#"," alias"],"other":["#"," alias"]}]],\
"{count, plural, =1 {почта} one {# почта} few {# почты} many {# почт} other {# почты}}":[["count","plural",{"1":["correo"],"one":["#"," correo"],"other":["#"," correos"]}]],\
"{count, plural, =1 {ссылка} one {# ссылка} few {# ссылки} many {# ссылок} other {# ссылки}}":[["count","plural",{"1":["enlace"],"one":["#"," enlace"],"other":["#"," enlaces"]}]],\
"{count, plural, one {# категория не проверена} few {# категории не проверены} many {# категорий не проверены} other {# категории не проверены}}":[["count","plural",{"one":["#"," categoría sin comprobar"],"other":["#"," categorías sin comprobar"]}]],\
"{count, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["count","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}]],\
"город":["ciudad"],\
"ждёт вашего решения":["espera tu decisión"],\
"Здравствуйте! Прошу удалить мою учётную запись и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["¡Hola! Solicito que se elimine mi cuenta y todos los datos asociados. Ya no uso el servicio y retiro mi consentimiento para el tratamiento de mis datos personales."],\
"Здравствуйте! Прошу удалить мою учётную запись на странице {url} и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["¡Hola! Solicito que se elimine mi cuenta en ",["url"]," y todos los datos asociados. Ya no uso el servicio y retiro mi consentimiento para el tratamiento de mis datos personales."],\
"Здравствуйте. На вашем сайте опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Hola. En este sitio aparecen mis datos personales",["what"],". Solicito que se eliminen y que se responda a este correo."],\
"Здравствуйте. На вашем сайте указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Hola. En este sitio figura: ",["field"]," «",["foundValue"],"». Es incorrecto. El valor correcto es «",["profileValue"],"». Solicito que se corrija y que se responda a este correo."],\
"Здравствуйте. На странице {url} опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Hola. En la página ",["url"]," aparecen mis datos personales",["what"],". Solicito que se eliminen y que se responda a este correo."],\
"Здравствуйте. На странице {url} указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Hola. En la página ",["url"]," figura: ",["field"]," «",["foundValue"],"». Es incorrecto. El valor correcto es «",["profileValue"],"». Solicito que se corrija y que se responda a este correo."],\
"Прошу исправить данные":["Solicitud para corregir mis datos"],\
"Прошу удалить мои данные":["Solicitud para eliminar mis datos"],\
"стоит убрать":["conviene quitarlo"],\
"{result} · проверено {checked}":[["result"]," · comprobado ",["checked"]],\
"Ещё на месте":["Sigue ahí"],\
"Письмо отправлено {requested}":["Correo enviado ",["requested"]],\
"Сайт не ответил":["El sitio no respondió"],\
"Удалено":["Eliminado"],\
"Не удалось начать поиск.":["No se pudo iniciar la búsqueda."],\
"Отметьте хотя бы одни данные для поиска.":["Selecciona al menos un dato para buscar."],\
"{count}, разобрано {resolved}":[["count"],", ",["resolved"]," revisados"],\
"Вернуть {title}":["Restaurar ",["title"]],\
"дано {since}":["dado ",["since"]],\
"Жалоба отправлена {date}":["Solicitud enviada el ",["date"]],\
"на рассмотрении":["en revisión"],\
"Не удалось вернуть. Повторите.":["No se pudo restaurar. Inténtalo de nuevo."],\
"Отозвать согласие":["Retirar el consentimiento"],\
"Проверки и находки удалятся.":["Se eliminarán las comprobaciones y los resultados."],\
"Прошлая проверка":["Comprobación anterior"],\
"скрыт":["oculto"],\
"удалено":["eliminado"],\
"{limit, plural, one {{count} из # ссылки} few {{count} из # ссылок} many {{count} из # ссылок} other {{count} из # ссылок}}":[["limit","plural",{"one":[["count"]," de ","#"," enlace"],"other":[["count"]," de ","#"," enlaces"]}]],\
"Где ещё искать":["Dónde más buscar"],\
"нет находок":["sin resultados"],\
"Проверено источников":["Fuentes comprobadas"],\
"Проверка":["Qué comprobamos"],\
"Соцсети":["Redes sociales"],\
"Ссылка на страницу о вас":["Enlace a una página sobre ti"],\
"Увидите то же, что найдёт работодатель по вашему имени ":["Verás lo mismo que encuentra una empresa al buscar tu nombre "],\
"{found}. {toRemove} стоит убрать до откликов":[["found"],". ",["toRemove"]," conviene quitar antes de postularte"],\
"Нашли {total, plural, one {# упоминание} few {# упоминания} many {# упоминаний} other {# упоминания}}":["Encontramos ",["total","plural",{"one":["#"," mención"],"other":["#"," menciones"]}]],\
"{size, plural, one {# ссылке} few {# ссылкам} many {# ссылкам} other {# ссылкам}}":[["size","plural",{"one":["#"," enlace"],"other":["#"," enlaces"]}]],\
"имени":["nombre"],\
"нику":["alias"],\
"По {head} и {last}":["Por ",["head"]," y ",["last"]],\
"По {last}":["Por ",["last"]],\
"почте":["correo"],\
"Далее":["Siguiente"],\
"Шаг {step} из {total}":["Paso ",["step"]," de ",["total"]],\
"В подборке останутся вакансии, куда вы готовы идти.":["Solo verás ofertas a las que de verdad irías."],\
"Вакансии подберутся под них, число видно сразу.":["Las ofertas recomendadas se ajustarán a ellos y verás enseguida cuántas hay."],\
"Возвращайтесь сюда за ответами":["Vuelve aquí a ver las respuestas"],\
"Выберите роль для поиска":["Elige un puesto objetivo"],\
"Добавьте место работы":["Añade un empleo a tu perfil"],\
"Добавьте опыт в профиль":["Añade tu experiencia al perfil"],\
"Задайте город, формат и деньги":["Indica tu ciudad, modalidad y salario"],\
"Закройте дела из списка":["Resuelve tu lista"],\
"Нажмите «Вакансии» у роли и увидите, что на неё есть сейчас.":["Pulsa «Empleos» junto a un puesto para ver qué hay abierto ahora."],\
"Нажмите «Изменить»: результаты и деньги попадут в резюме и письма.":["Pulsa «Editar» para añadir resultados y cifras. Irán a tu currículum y a tus cartas de presentación."],\
"Нажмите на процент":["Pulsa el porcentaje"],\
"Опыт добавится оттуда, и вы увидите, что в профиле LinkedIn поправить.":["Añadiremos tu experiencia desde allí y te mostraremos qué corregir en tu perfil de LinkedIn."],\
"Отклик появится здесь со статусом, и вы увидите ответ работодателя.":["Aquí verás su estado y la respuesta de la empresa."],\
"Отклик уйдёт работодателю, а статус обновится в строке.":["Se envía a la empresa y el estado se actualiza en tu lista."],\
"Отклик уйдёт с готовым письмом и резюме.":["Tu candidatura saldrá con carta de presentación y currículum."],\
"Откликнитесь из строки":["Postúlate desde la lista"],\
"Откликнитесь на вакансию":["Postúlate a una oferta"],\
"Откройте вакансии по роли":["Abre las ofertas de un puesto"],\
"Откройте новую вакансию":["Abre una oferta nueva"],\
"Письма и подбор вакансий станут точнее.":["Tus cartas de presentación y las ofertas recomendadas serán más precisas."],\
"Письмо и резюме соберутся под вакансию, отклик появится в «Откликах».":["Adaptaremos tu carta de presentación y tu currículum. Encontrarás la candidatura en Candidaturas."],\
"Подготовьтесь к интервью":["Prepara tu entrevista"],\
"Подключите LinkedIn":["Conecta LinkedIn"],\
"Позвали на интервью? Откройте подготовку":["¿Te han llamado a una entrevista? Abre tu preparación"],\
"Получите вопросы и пробное интервью.":["Recibirás preguntas y una entrevista de prueba."],\
"Получите подборку вакансий с деньгами и совпадением.":["Recibirás ofertas recomendadas con salario y porcentaje de compatibilidad."],\
"Получите подборку с деньгами и процентом совпадения.":["Recibirás ofertas recomendadas con salario y porcentaje de compatibilidad."],\
"Поправьте место работы":["Edita tu experiencia laboral"],\
"Проверьте письмо и откликнитесь":["Revisa tu carta de presentación y postúlate"],\
"Проверьте письмо и отправьте":["Revisa tu carta de presentación y envíala"],\
"Проверьте роли и город":["Revisa tus puestos objetivo y tu ciudad"],\
"Пройдите проверку навыков":["Haz una comprobación de competencias"],\
"Результаты и деньги попадут в резюме и письма.":["Tus resultados y cifras irán a tu currículum y a tus cartas de presentación."],\
"Сравните деньги по ролям":["Compara salarios por puesto"],\
"Статус каждого отклика обновится в его строке.":["El estado de cada candidatura se actualiza en la lista."],\
"У каждой строки готовое действие: откликнуться или открыть пост.":["Cada elemento está listo para actuar: postúlate a una oferta o abre una publicación."],\
"Увидите деньги и совпадение с профилем и откликнетесь из строки.":["Verás el salario y cuánto encaja con tu perfil, y podrás postularte desde la lista."],\
"Увидите, что совпало с вашим опытом и чего не хватает.":["Verás qué coincide con tu experiencia y qué falta."],\
"Взять пример":["Usar un ejemplo"],\
"Написать свой ответ":["Escribir mi propia respuesta"],\
"Напишите ответ":["Escribe tu respuesta"],\
"Сохранить ответ":["Guardar respuesta"],\
"Верно — в отклик":["Correcto, añadir a la candidatura"],\
"Верно, в отклик":["Correcto, añadir a la candidatura"],\
"Договорённость":["Lo acordado"],\
"Записано в отклик":["Guardado en la candidatura"],\
"Из записи":["De la grabación"],\
"К следующей встрече":["Para la próxima reunión"],\
"Не записалось. Попробуйте ещё раз.":["No se guardó. Inténtalo de nuevo."],\
"О чём договорились":["Lo que acordaron"],\
"Повторить разбор":["Analizar de nuevo"],\
"Подготовить ответ":["Preparar una respuesta"],\
"Поправить":["Corregir"],\
"Разбор вопросов не получился.":["No pudimos analizar las preguntas."],\
"Что договорились":["Lo que acordaron"],\
"Ваши заметки":["Tus notas"],\
"Внести оффер":["Añadir propuesta"],\
"Разбор не сохранился. Попробуйте ещё раз.":["No pudimos guardar el análisis. Inténtalo de nuevo."],\
"Разбор сохранён":["Análisis guardado"],\
"Сохранить разбор":["Guardar análisis"],\
"Интервью по этому отклику ещё не записано.":["Aún no hay ninguna entrevista guardada para esta candidatura."],\
"Как прошло интервью":["Cómo fue la entrevista"],\
"Как прошло интервью, своими словами":["Cómo fue la entrevista, con tus palabras"],\
"Разбор не загрузился.":["El análisis no se cargó."],\
"был готов":["preparado"],\
"было готово":["preparada"],\
"Ваша доля речи":["Tu tiempo de habla"],\
"Ваша доля речи {candidate, plural, one {# процент} few {# процента} many {# процентов} other {# процента}}":["Tu tiempo de habla: ",["candidate"]," por ciento"],\
"Ваша доля речи <strong>{candidate} %</strong> · интервьюер <b>{interviewer} %</b>":["Hablaste <strong>",["candidate"]," %</strong> · entrevistador <b>",["interviewer"]," %</b>"],\
"интервьюер <b>{percent} %</b>":["entrevistador <b>",["percent"]," %</b>"],\
"нужен ответ":["falta una respuesta"],\
"Открыть расшифровку на {at}":["Abrir la transcripción en ",["at"]],\
"Пауз дольше 3 с":["Pausas de más de 3 s"],\
"Расшифровка · {duration}":["Transcripción · ",["duration"]],\
"слов в минуту":["palabras por minuto"],\
"Темп":["Ritmo"],\
"темп <b>{tempo}</b> слов в минуту · пауз дольше 3 с: <b>{pauses}</b>":["ritmo <b>",["tempo"],"</b> palabras por minuto · pausas de más de 3 s: <b>",["pauses"],"</b>"],\
"Что поправить: {fix}":["Qué mejorar: ",["fix"]],\
"Загружаем разбор…":["Cargando el análisis…"],\
"Загрузить файл":["Subir un archivo"],\
"Записать интервью":["Grabar entrevista"],\
"Записи этого интервью ещё нет.":["Esta entrevista aún no tiene grabación."],\
"запись {durationText}":["grabación ",["durationText"]],\
"Запись не расшифровалась.":["No pudimos transcribir la grabación."],\
"Идёт запись…":["Grabando…"],\
"интервью {when}":["entrevista ",["when"]],\
"Когда интервью?":["¿Cuándo es la entrevista?"],\
"Открыть: интервью":["Abrir entrevista"],\
"Разбираем вопросы…":["Analizando las preguntas…"],\
"Расшифровываем запись…":["Transcribiendo la grabación…"],\
"Что спросили и как прошло":["Qué te preguntaron y cómo fue"],\
"Голоса":["Voces"],\
"Запись или файл":["Grabar o subir"],\
"Разбор":["Análisis"],\
"Шаги разбора записи":["Pasos del análisis de la grabación"],\
"Загрузить запись":["Subir una grabación"],\
"Записать в приложении":["Grabar en la aplicación"],\
"Как разобрать интервью":["Cómo analizar la entrevista"],\
"Разобрать запись":["Analizar la grabación"],\
"Рассказать своими словами":["Contarlo con tus palabras"],\
"Своими словами":["Con tus palabras"],\
"Добавить отзыв":["Añadir opinión"],\
"Отзыв не сохранился. Попробуйте ещё раз.":["No pudimos guardar la opinión. Inténtalo de nuevo."],\
"Отзыв работодателя":["Opinión de la empresa"],\
"Интервью: {title}. Выбрать другое":["Entrevista: ",["title"],". Elegir otra"],\
"Список интервью не загрузился.":["Tus entrevistas no se cargaron."],\
"Напишите ответ своими словами":["Escribe la respuesta con tus palabras"],\
"Не расслышали. Скажите ещё раз или ответьте текстом.":["No te hemos oído bien. Repítelo o escribe tu respuesta."],\
"Нет доступа к микрофону. Разрешите его в настройках или ответьте текстом.":["Sin acceso al micrófono. Permítelo en los ajustes o escribe tu respuesta."],\
"interview.answer":["Enviar respuesta"],\
"Вопрос {value} из {total}":["Pregunta ",["value"]," de ",["total"]],\
"Закончить":["Terminar"],\
"Не получилось. Попробуйте ещё раз.":["No ha funcionado. Inténtalo de nuevo."],\
"Ответить ещё раз":["Responder otra vez"],\
"Разбираем ответ…":["Analizando tu respuesta…"],\
"Готовим вопросы…":["Preparando las preguntas…"],\
"Закончить его и начать это":["Terminar esa y empezar esta"],\
"Интервью пока не назначено ни по одному отклику.":["Aún no hay entrevistas programadas."],\
"К подготовке":["Ir a la preparación"],\
"Не закончено пробное интервью «{value}».":["Tienes una entrevista de prueba sin terminar: «",["value"],"»."],\
"Не получилось закончить прошлое интервью. Попробуйте ещё раз.":["No pudimos terminar la entrevista anterior. Inténtalo de nuevo."],\
"Пробное интервью — на платном тарифе.":["Las entrevistas de prueba forman parte de los planes de pago."],\
"Пробное интервью закончено.":["Entrevista de prueba terminada."],\
"Пробное интервью на платном тарифе.":["Las entrevistas de prueba forman parte de los planes de pago."],\
"Пробное интервью не открылось.":["La entrevista de prueba no se abrió."],\
"Закончить и разобрать":["Terminar y analizar"],\
"Критерии":["Criterios"],\
"Не получилось сохранить ответ. Попробуйте ещё раз.":["No pudimos guardar tu respuesta. Inténtalo de nuevo."],\
"Подсказка":["Consejo"],\
" Расшифровываем…":[" Transcribiendo…"],\
"Ваш ответ, расшифровка по мере речи":["Tu respuesta, transcrita mientras hablas"],\
"Не получилось сохранить схему. Попробуйте ещё раз.":["No pudimos guardar el esquema. Inténtalo de nuevo."],\
"Открыть памятку":["Abrir la guía rápida"],\
"Пример сильного ответа":["Ejemplo de una buena respuesta"],\
"Разбор не открылся.":["El análisis no se abrió."],\
"Разбор помог?":["¿Te ha servido el análisis?"],\
"Сохранить схему в подготовку":["Guardar el esquema en la preparación"],\
"Схема из вашего ответа":["Esquema de tu respuesta"],\
"Схема сохранена в подготовку.":["Esquema guardado en la preparación."],\
"Вернуться к ответу":["Volver a la respuesta"],\
"Готовим задачу…":["Preparando tu tarea…"],\
"Пробные интервью на этом тарифе закончились.":["Has usado todas las entrevistas de prueba de este plan."],\
"Тренировка не началась. Попробуйте ещё раз.":["La práctica no empezó. Inténtalo de nuevo."],\
"Тренировка не открылась.":["La práctica no se abrió."],\
"Шаги тренировки":["Pasos de la práctica"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}} на ответ":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["minuto"],"other":["minutos"]}]," para responder"],\
"Голосом":["Por voz"],\
"Как отвечать":["Cómo responder"],\
"По должности из отклика.":["Según el puesto de tu candidatura."],\
"По должности: в сохранённом описании вакансии нет деталей о системе.":["Según el puesto: la descripción guardada no da detalles del sistema."],\
"Пробные интервью: без лимита":["Entrevistas de prueba: sin límite"],\
"Пробные интервью: осталось {remaining} из {limit}":["Entrevistas de prueba: quedan ",["remaining"]," de ",["limit"]],\
"Текстом":["Escribiendo"],\
"Что важно в задаче":["Qué importa en esta tarea"],\
"Данных о компании нет.":["No hay información de la empresa."],\
"Не удалось скопировать":["No se pudo copiar"],\
"Памятка к интервью":["Guía rápida de entrevista"],\
"Памятка скопирована":["Guía rápida copiada"],\
"Что известно о компании":["Sobre la empresa"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}}":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["minuto"],"other":["minutos"]}]],\
"Вопросы общие, по должности.":["Son preguntas generales para este puesto."],\
"Ещё к интервью":["Más para la entrevista"],\
"Запись интервью для разбора":["Grabación de la entrevista para analizar"],\
"Интервью пока не назначено":["Aún no hay entrevista programada"],\
"Интервью пока не назначено ни по одному отклику":["Aún no hay entrevistas programadas en ninguna candidatura"],\
"Как записать":["Cómo grabar"],\
"Ожидания по зарплате":["Expectativas salariales"],\
"от {amount} {sign}":["desde ",["amount"]," ",["sign"]],\
"Подготовка не загрузилась.":["La preparación de la entrevista no se cargó."],\
"Пробное интервью":["Entrevista de prueba"],\
"Пробное интервью · тема {label}":["Entrevista de prueba · tema: ",["label"]],\
"Спросите сами":["Pregúntales tú"],\
"Тренировка":["Práctica"],\
"Дата не указана":["Sin fecha"],\
"Шаги":["Pasos"],\
"Записать интервью для разбора":["Grabar la entrevista para analizarla"],\
"Запись интервью":["Grabación de la entrevista"],\
"Начать запись":["Empezar a grabar"],\
"Отметьте обе галочки, чтобы начать запись.":["Marca las dos casillas para empezar a grabar."],\
"Скопировать фразу":["Copiar la frase"],\
"Собеседник предупреждён":["He avisado a quien me entrevista"],\
"Фраза скопирована":["Frase copiada"],\
"Я записываю разговор для себя, чтобы потом разобрать ответы":["Grabo esta conversación para mí, para revisar después mis respuestas"],\
"Во время звонка":["Durante la llamada"],\
"Запись звонка есть в приложении для macOS 15 и новее.":["La grabación de llamadas está disponible en la aplicación para macOS 15 o posterior."],\
"Запись звонка есть в приложении для macOS 15 и новее. Здесь можно загрузить файл записи.":["La grabación de llamadas está disponible en la aplicación para macOS 15 o posterior. Aquí puedes subir una grabación."],\
"Запись не открылась.":["La grabación no se abrió."],\
"Запись остановилась · сохранено {duration}":["La grabación se detuvo · se guardaron ",["duration"]],\
"Запись остановилась, сохранено {duration}":["La grabación se detuvo, se guardaron ",["duration"]],\
"Идёт запись · <b>{time}</b>":["Grabando · <b>",["time"],"</b>"],\
"Окно звонка остаётся у вас на экране":["La ventana de la llamada se queda en tu pantalla"],\
"Остановить":["Detener"],\
"После звонка":["Después de la llamada"],\
"Продолжить запись":["Reanudar la grabación"],\
"Что будет в разборе":["Qué incluye el análisis"],\
"Другой файл":["Elegir otro archivo"],\
"Расшифровка":["Transcripción"],\
"Расшифровываем":["Transcribiendo"],\
"Расшифровываем · {percent} %":["Transcribiendo · ",["percent"]," %"],\
"Блоки появятся, когда вы назовёте части системы.":["Los bloques aparecen cuando nombras las partes del sistema."],\
"Выше":["Subir"],\
"Добавить блок":["Añadir bloque"],\
"Название блока":["Nombre del bloque"],\
"Ниже":["Bajar"],\
"Новый блок":["Bloque nuevo"],\
"Переименовать":["Cambiar nombre"],\
"Схема по вашему ответу":["Esquema de tu respuesta"],\
"Схема по вашему ответу, блоки по порядку":["Esquema de tu respuesta, bloques en orden"],\
"Пробные интервью":["Entrevistas de prueba"],\
"Пробные интервью — с {plan} · <b>{count}</b> в месяц":["Las entrevistas de prueba empiezan con ",["plan"]," · <b>",["count"],"</b> al mes"],\
"Пробные интервью с {plan} · <b>{count}</b> в месяц":["Entrevistas de prueba desde ",["plan"]," · <b>",["count"],"</b> al mes"],\
"interview.upload.sending":["Subiendo"],\
"Загружаем":["Subiendo"],\
"Выбрать файл":["Elegir un archivo"],\
"Голоса не разделились.":["No pudimos distinguir las voces."],\
"Загружаем запись…":["Subiendo la grabación…"],\
"Загрузите запись интервью":["Sube la grabación de una entrevista"],\
"Загрузка не открылась.":["La subida no se abrió."],\
"Запись загружена":["Grabación subida"],\
"Запись загружена. Отметьте, кто говорит":["Grabación subida. Marca quién habla"],\
"Имя не сохранилось. Попробуйте ещё раз.":["No pudimos guardar el nombre. Inténtalo de nuevo."],\
"Имя собеседника":["Nombre del entrevistador"],\
"К разбору":["Volver al análisis"],\
"Отметьте, кто говорит":["Marca quién habla"],\
"Собеседник":["Entrevistador"],\
"«{quote}»":["«",["quote"],"»"],\
"<b>{percent} %</b> речи":["<b>",["percent"]," %</b> del tiempo de habla"],\
"Голос 1 — это вы?":["¿La voz 1 eres tú?"],\
"Голос 1: это вы?":["Voz 1: ¿eres tú?"],\
"Голос 2":["Voz 2"],\
"Голос 2 — интервьюер":["La voz 2 es el entrevistador"],\
"Голос 2 — это вы":["La voz 2 eres tú"],\
"Голос 2: интервьюер":["Voz 2: entrevistador"],\
"Голос 2: это вы":["Voz 2: tú"],\
"Голоса не сохранились. Попробуйте ещё раз.":["No pudimos guardar las voces. Inténtalo de nuevo."],\
"Да, это я":["Sí, soy yo"],\
"Подтвердить голоса":["Confirmar voces"],\
"Чей голос":["De quién es la voz"],\
"· необязательно":["· opcional"],\
"Готовиться":["Prepararme"],\
"Дата и время":["Fecha y hora"],\
"Интервью не записалось. Попробуйте ещё раз.":["No pudimos guardar la entrevista. Inténtalo de nuevo."],\
"Интервью уже было":["La entrevista ya tuvo lugar"],\
"Например, {example}":["Por ejemplo, ",["example"]],\
"Например, видеозвонок":["Por ejemplo, videollamada"],\
"Например, видеозвонок с техническим директором":["Por ejemplo, videollamada con el director técnico"],\
"Запись длиннее трёх часов. Загрузите файл одного интервью.":["La grabación dura más de tres horas. Sube un archivo con una sola entrevista."],\
"Запись не загрузилась. Проверьте связь и загрузите файл ещё раз.":["La grabación no se subió. Comprueba tu conexión y vuelve a subir el archivo."],\
"Файл не открылся. Подойдёт запись в m4a, mp3, wav или ogg.":["No pudimos abrir el archivo. Usa una grabación en m4a, mp3, wav u ogg."],\
"Запись звонка работает на macOS 15 и новее.":["La grabación de llamadas necesita macOS 15 o posterior."],\
"Запись не началась. Попробуйте ещё раз.":["La grabación no empezó. Inténtalo de nuevo."],\
"Разрешите приложению доступ к микрофону.":["Permite que la aplicación use tu micrófono."],\
"Разрешите приложению запись звука с экрана.":["Permite que la aplicación grabe el audio de la pantalla."],\
"В вакансии":["En la oferta"],\
"Кто ведёт":["Quién lleva el proceso"],\
"Чем занята":["A qué se dedica"],\
"{max} КБ":[["max"]," KB"],\
"{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}":[["minutes","plural",{"one":["#"," minuto"],"other":["#"," minutos"]}]],\
"{minutes} мин":[["minutes"]," min"],\
"{minutes} мин {rest} с":[["minutes"]," min ",["rest"]," s"],\
"{round} МБ":[["round"]," MB"],\
"{seconds} с":[["seconds"]," s"],\
"интервью {day}":["entrevista ",["day"]],\
"Интервьюер":["Entrevistador"],\
"собеседник: {name}":["con ",["name"]],\
"Считаем по расшифровке записи от {day}: {duration}, голоса не разделены. Только слова, паузы и темп":["Según la transcripción de la grabación del ",["day"],": ",["duration"],", voces sin separar. Solo contamos palabras, pausas y ritmo"],\
"Считаем по расшифровке записи от {day}: {duration}, два голоса. Только слова, паузы и темп":["Según la transcripción de la grabación del ",["day"],": ",["duration"],", dos voces. Solo contamos palabras, pausas y ritmo"],\
"Ответа пока нет":["Aún no hay respuesta"],\
"вопрос {value} из {total}":["pregunta ",["value"]," de ",["total"]],\
"Выбор объяснён":["Elección explicada"],\
"добавить":["añadir"],\
"есть":["cubierto"],\
"Работа под нагрузкой и сбои":["Carga y fallos"],\
"Результат назван":["Resultado indicado"],\
"Ситуация и ваша роль":["Situación y tu papel"],\
"Требования уточнены":["Requisitos aclarados"],\
"уточнить":["aclarar"],\
"Части системы":["Partes del sistema"],\
"Что сделали вы":["Qué hiciste tú"],\
"{count, plural, =1 {Один блок} =2 {Два блока} =3 {Три блока} =4 {Четыре блока} =5 {Пять блоков} =6 {Шесть блоков} =7 {Семь блоков} =8 {Восемь блоков} =9 {Девять блоков} =10 {Десять блоков} one {# блок} few {# блока} many {# блоков} other {# блока}}":[["count","plural",{"one":["#"," bloque"],"other":["#"," bloques"]}]],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: {closed, plural, =1 {один закрыт} =2 {два закрыты} =3 {три закрыты} other {# закрыты}}, {open, plural, =1 {один} =2 {два} =3 {три} other {#}} — не полностью":[["total","plural",{"one":["#"," criterio"],"other":["#"," criterios"]}],": ",["closed"]," cumplidos, ",["open"]," no del todo"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все — не полностью":[["total","plural",{"one":["#"," criterio"],"other":["#"," criterios"]}],": ninguno cumplido del todo"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все закрыты":[["total","plural",{"one":["#"," criterio"],"other":["#"," criterios"]}],": todos cumplidos"],\
"Архитектура":["Arquitectura"],\
"Из ответа: «{shortQuote}»":["De tu respuesta: «",["shortQuote"],"»"],\
"Компромиссы":["Compromisos"],\
"Контроль":["Control"],\
"не звучало":["no se mencionó"],\
"не хватило":["falta"],\
"Пока не звучало":["Aún no se ha mencionado"],\
"прозвучало":["se mencionó"],\
"Решение":["Decisión"],\
"Требования":["Requisitos"],\
"Цели и ограничения":["Objetivos y límites"],\
"частично":["en parte"],\
"Эксплуатация":["Operación"],\
"{pay} на руки":[["pay"]," netos"],\
"{pay} на руки, вилка вакансии {vacancyPay}":[["pay"]," netos, rango de la oferta: ",["vacancyPay"]],\
"{ready, plural, one {Готов ответ} few {Готовы ответы} many {Готовы ответы} other {Готовы ответы}} на {ready} из {total, plural, one {# вопроса} few {# вопросов} many {# вопросов} other {# вопроса}}":[["ready"]," de ",["total","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}]," respondidas"],\
"Вопросы из описания вакансии, на которую вы откликнулись":["Preguntas basadas en la descripción de la oferta a la que te postulaste"],\
"не указана":["no indicado"],\
"Ожидания из вашего профиля. В вакансии вилка не указана. Текущий доход в ответ не входит":["Según las expectativas de tu perfil. La oferta no indica rango salarial. Tu sueldo actual no forma parte de la respuesta"],\
"Ожидания из вашего профиля. Текущий доход в ответ не входит":["Según las expectativas de tu perfil. Tu sueldo actual no forma parte de la respuesta"],\
"Описания этой вакансии нет, поэтому вопросы общие, по должности.":["Esta oferta no tiene descripción, así que las preguntas son generales para el puesto."],\
"Ответ готов":["Respuesta lista"],\
"Пример: {example}":["Ejemplo: ",["example"]],\
"дата не указана":["sin fecha"],\
"интервью {when}, прошло":["entrevista ",["when"],", pasada"],\
"Дата и время в виде {example}":["Escribe la fecha y la hora así: ",["example"]],\
"Укажите дату и время":["Indica la fecha y la hora"],\
"Эта дата ещё не наступила":["Esta fecha aún no ha llegado"],\
"Эта дата уже прошла":["Esta fecha ya pasó"],\
"Слушаю…":["Escuchando…"],\
"дд.мм.гггг":["dd/mm/aaaa"],\
"action.undo":["Deshacer"],\
"Дата в виде дд.мм.гггг":["Escribe la fecha como dd/mm/aaaa"],\
"Не позже {date}":["No más tarde del ",["date"]],\
"<b>Попросить передать резюме</b> в «{company}»":["<b>Pedir que pasen tu currículum</b> a ",["company"]],\
"<b>Попросить представить</b> в «{company}»":["<b>Pedir una presentación</b> en ",["company"]],\
"Варианты сообщения":["Versiones del mensaje"],\
"Поправьте письмо, отправьте в LinkedIn и нажмите «{sentLabel}».":["Edita el mensaje, envíalo en LinkedIn y pulsa «",["sentLabel"],"»."],\
"Скопировать и открыть LinkedIn":["Copiar y abrir LinkedIn"],\
"Готовим черновик…":["Preparando un borrador…"],\
"Одобрить и отправить":["Aprobar y enviar"],\
"Письмо: {recipientName}":["Mensaje: ",["recipientName"]],\
"Черновик":["Borrador"],\
"Резюме под вакансию, PDF":["Currículum adaptado a la oferta, PDF"],\
"Адреса профиля нет.":["No hay enlace al perfil."],\
"Не получилось подготовить сообщение: {recipientName}.":["No se pudo preparar el mensaje: ",["recipientName"],"."],\
"Текст не скопировался — выделите и скопируйте его.":["El texto no se copió. Selecciónalo y cópialo."],\
"Текст скопирован — отправьте в LinkedIn.":["Texto copiado. Envíalo en LinkedIn."],\
"Черновик не убран.":["El borrador no se quitó."],\
"Валюта денег":["Moneda del salario"],\
"доллары":["dólares estadounidenses"],\
"евро":["euros"],\
"Как в вакансии":["Como en la oferta"],\
"Курс ЦБ на {day}: 1 $ = {usd} ₽, 1 € = {eur} ₽. Нет курса: исходная сумма без «≈»":["Tipo de cambio del ",["day"],": 1 $ = ",["usd"]," ₽, 1 € = ",["eur"]," ₽. Sin tipo de cambio, ves el importe original sin «≈»"],\
"Курса ЦБ нет. Суммы показаны в исходной валюте, без «≈».":["El tipo de cambio no está disponible. Los importes se muestran en la moneda original, sin «≈»."],\
"Пересчёт по курсу ЦБ на {date}: {pairs}. Нет курса — исходная сумма без «≈».":["Convertido al tipo de cambio del ",["date"],": ",["pairs"],". Si no hay tipo, se muestra el importe original sin «≈»."],\
"рубли":["rublos"],\
"Оклад":["Salario"],\
"Подготовить встречное":["Preparar una contraoferta"],\
"Разобрать торг с живым консультантом":["Planifica tu negociación con un coach humano"],\
"Указать налог":["Indicar el impuesto"],\
"{months} мес. по {probationPay} и {rest} мес. по {basePay}":[["months"]," meses a ",["probationPay"]," y ",["rest"]," meses a ",["basePay"]],\
"Бонус":["Bonus"],\
"в среднем {amount} в месяц":[["amount"]," al mes de media"],\
"Год = оклад за год + бонус. Месяц = год ÷ 12. Если на испытательном другой оклад, он учтён за его месяцы. Пересчитывается, пока вы вносите числа.":["Año = salario anual + bonus. Mes = año ÷ 12. Si tu salario es distinto durante el periodo de prueba, esos meses usan esa cantidad. El total se actualiza mientras escribes."],\
"Доход за год по формуле":["Ingresos anuales estimados"],\
"Оклад за год":["Salario anual"],\
"Считаем по формуле":["Cómo lo calculamos"],\
"offer.accepted":["Aceptar"],\
"Думаю":["Lo estoy pensando"],\
"Отказываюсь":["Rechazar"],\
"Перейти в «Работаю»":["Cambiar a «Empleado»"],\
"Решение записано":["Decisión guardada"],\
"Решение не записалось":["No pudimos guardar tu decisión"],\
"Решение по офферу: {company}":["Decisión sobre la oferta de trabajo: ",["company"]],\
"Бенефиты (через запятую)":["Beneficios (separados por comas)"],\
"В год":["Al año"],\
"В месяц":["Al mes"],\
"Валюта":["Moneda"],\
"Годовой бонус / премия":["Bonus anual"],\
"ДМС со стоматологией, оплата спорта, техника":["Seguro médico y dental, gimnasio, equipo"],\
"Если отличается от оклада":["Si es distinto de tu salario"],\
"из письма, проверьте":["del correo, compruébalo"],\
"Испытательный срок (мес.)":["Periodo de prueba (meses)"],\
"Налог, %":["Impuesto, %"],\
"Например, 13":["Por ejemplo, 13"],\
"Например, 300000":["Por ejemplo, 300000"],\
"Например, 500000":["Por ejemplo, 500000"],\
"Например, Вектор Банк":["Por ejemplo, Vector Bank"],\
"Например, руководитель разработки":["Por ejemplo, responsable de ingeniería"],\
"Оклад на испытательном":["Salario durante el periodo de prueba"],\
"Период оклада":["Periodo del salario"],\
"Риски и нюансы (через запятую)":["Riesgos y matices (separados por comas)"],\
"Серая премия, частые переработки, обязательный офис":["Bonus no oficial, horas extra frecuentes, oficina obligatoria"],\
"Срок ответа":["Plazo de respuesta"],\
"Укажите срок от 0 до 12 месяцев":["Indica de 0 a 12 meses"],\
"В письме не нашли условий. Заполните поля сами.":["No encontramos condiciones en el correo. Rellena los campos tú."],\
"Вставить текст письма с оффером":["Pegar el correo con la oferta de trabajo"],\
"Вставьте текст письма с оффером.":["Pega el texto del correo con la oferta de trabajo."],\
"Найденное в письме подставим в поля ниже. Проверьте каждое.":["Rellenaremos los campos de abajo con lo que encontremos en el correo. Revisa cada uno."],\
"Подставили из письма. Проверьте поля в рамке.":["Rellenado desde el correo. Revisa los campos resaltados."],\
"Проверьте каждое поле.":["Revisa cada campo."],\
"Разобрать текст":["Leer el texto"],\
"Текст остаётся у вас. Что нашли в письме, подставим в поля ниже — проверьте каждое.":["El texto se queda contigo. Rellenaremos los campos de abajo con lo que encontremos en el correo. Revisa cada uno."],\
"Что будет с текстом":["Qué pasa con el texto"],\
"{text} на руки":[["text"]," netos"],\
"Загружаем оффер…":["Cargando la oferta de trabajo…"],\
"К офферам":["Volver a las ofertas de trabajo"],\
"Новый оффер":["Nueva oferta de trabajo"],\
"ответ до {due}":["responder antes del ",["due"]],\
"Оффер не загрузился.":["La oferta de trabajo no se cargó."],\
"Оффер принят?":["¿Aceptaste la oferta de trabajo?"],\
"Поля оффера":["Campos de la oferta de trabajo"],\
"Принял оффер, перейти в «Работаю»":["La acepté, cambiar a «Empleado»"],\
"Решение не записалось. Попробуйте ещё раз.":["No pudimos guardar tu decisión. Inténtalo de nuevo."],\
"Такого оффера нет":["No encontramos esta oferta de trabajo"],\
"Условия":["Condiciones"],\
"Условия не сохранились":["No pudimos guardar las condiciones"],\
"Условия оффера":["Condiciones de la oferta de trabajo"],\
"Все 6 условий рядом":["Las 6 condiciones, lado a lado"],\
"Добавить оффер":["Añadir una oferta de trabajo"],\
"Загружаем офферы…":["Cargando tus ofertas de trabajo…"],\
"Оклад на руки":["Salario neto"],\
"Откуда берутся офферы":["De dónde vienen las ofertas de trabajo"],\
"Оффер из отклика появится сам, когда вы отметите ответ работодателя. Пришёл вне откликов — добавьте вручную или вставьте текст письма: поля заполним, вы проверите.":["Una oferta de trabajo aparece aquí cuando marcas la respuesta de la empresa en tu candidatura. Si llegó por otra vía, añádela a mano o pega el correo. Rellenaremos los campos para que los revises."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя.":["Aquí aparece una oferta de trabajo cuando marcas la respuesta de la empresa en tu candidatura."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя. Другой оффер добавьте вручную или вставьте текст письма.":["Aquí aparece una oferta de trabajo cuando marcas la respuesta de la empresa en tu candidatura. Añade cualquier otra a mano o pega el correo."],\
"Офферов нет":["No hay ofertas de trabajo"],\
"Офферы не загрузились.":["Tus ofertas de trabajo no se cargaron."],\
"Указать налог, пересчитаем на руки":["Indica tu impuesto para ver el salario neto"],\
"Условие":["Condición"],\
"Условия сохранены":["Condiciones guardadas"],\
"Налог от 0 до {max} %":["El impuesto debe estar entre 0 y ",["max"]," %"],\
"От 0 до 12 месяцев":["De 0 a 12 meses"],\
"{amount} в год":[["amount"]," al año"],\
"{amount} до налога":[["amount"]," antes de impuestos"],\
"{company} ниже вашей планки":[["company"]," está por debajo de tu mínimo"],\
"{company} платит больше":[["company"]," paga más"],\
"{count, plural, one {# оклад} few {# оклада} many {# окладов} other {# оклада}} в год":[["count","plural",{"one":["#"," sueldo mensual"],"other":["#"," sueldos mensuales"]}]," al año"],\
"{day} {year}":[["day"]," ",["year"]],\
"{value} {code}":[["value"]," ",["code"]],\
"{value} {unit}":[["value"]," ",["unit"]],\
"{value} млн {unit}":[["value"]," M ",["unit"]],\
"{value} тыс. {unit}":[["value"]," mil ",["unit"]],\
"Все {count} выше вашей планки":["Los ",["count"]," están por encima de tu mínimo"],\
"Выход":["Incorporación"],\
"Выше вашей планки":["Por encima de tu mínimo"],\
"Испытательный срок {months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}":[["months","plural",{"one":["#"," mes"],"other":["#"," meses"]}]," de periodo de prueba"],\
"Компания не указана":["Empresa sin indicar"],\
"не указан":["sin indicar"],\
"нет":["ninguno"],\
"Оба выше вашей планки":["Las dos están por encima de tu mínimo"],\
"Ответить до":["Responder antes del"],\
"Оффер: {company}":["Oferta de trabajo: ",["company"]],\
"Риски":["Riesgos"],\
"Сравните офферы":["Compara tus ofertas de trabajo"],\
"Автоподнятие резюме":["Subir el currículum automáticamente"],\
"Аналитика резюме":["Analítica del currículum"],\
"Мои связи":["Mis contactos"],\
"Оптимизация профиля":["Optimización del perfil"],\
"Посты и комментарии":["Publicaciones y comentarios"],\
"Работает в приложении":["Funciona en la app"],\
"Скачать для macOS":["Descargar para macOS"],\
"Скачать для Windows":["Descargar para Windows"],\
"Что вас ждёт в приложении":["Qué te espera en la app"],\
"Показать {total} {count, plural, one {контакт} few {контакта} many {контактов} other {контакта}}":["Mostrar ",["total"]," ",["count","plural",{"one":["contacto"],"other":["contactos"]}]],\
"Фильтр: {kind}":["Filtro: ",["kind"]],\
"Фильтры контактов":["Filtros de contactos"],\
"Найти компанию":["Buscar empresa"],\
"общих знакомых нет":["sin contactos en común"],\
"Закрыть фильтры":["Cerrar filtros"],\
"Сортировка · {sortLabel}":["Orden · ",["sortLabel"]],\
"Имя, компания, должность":["Nombre, empresa, cargo"],\
"Поиск по контактам":["Buscar contactos"],\
"{count, plural, one {<num>#</num> человек, который нанимает} few {<num>#</num> человека, которые нанимают} many {<num>#</num> человек, которые нанимают} other {<num>#</num> человека, которые нанимают}}":[["count","plural",{"one":["<num>","#","</num> persona que contrata"],"other":["<num>","#","</num> personas que contratan"]}]],\
"Загружаем контакты…":["Cargando contactos…"],\
"Никого не нашли":["No encontramos a nadie"],\
"Обновить из LinkedIn":["Actualizar desde LinkedIn"],\
"Связей пока нет":["Aún no hay contactos"],\
"Связи не загрузились":["Los contactos no se cargaron"],\
"{label} · {count}":[["label"]," · ",["count"]],\
"Знакомы":["Los conoces"],\
"не писали":["sin contactar"],\
"Не писали":["Sin contactar"],\
"Нет общих":["Nadie en común"],\
"ответил":["respondió"],\
"писали":["contactado"],\
"Писали":["Contactados"],\
"писали {value}":["contactado ",["value"]],\
"Связь":["Conexión"],\
"Сначала: компании из подборки":["Primero: empresas de tus ofertas recomendadas"],\
"Сначала: по имени":["Primero: por nombre"],\
"Сначала: по последнему контакту":["Primero: por último contacto"],\
"Через знакомого":["A través de un conocido"],\
" не подключён":[" no conectado"],\
"Площадка":["Portal"],\
"Загружаем состояние поднятия":["Cargando el estado de la subida"],\
"Не получилось, попробуйте ещё раз":["No ha funcionado. Inténtalo de nuevo"],\
"Состояние поднятия не загрузилось":["El estado de la subida no se cargó"],\
"Аналитика":["Analítica"],\
"Данных по резюме пока нет":["Aún no hay datos del currículum"],\
"Загружаем hh.ru…":["Cargando hh.ru…"],\
"Не удалось загрузить hh.ru":["No se pudo cargar hh.ru"],\
"Откуда данные":["De dónde salen los datos"],\
"hh.ru, список резюме, прочитан {read}.":["hh.ru, lista de currículums, leída ",["read"],"."],\
"hh.ru, страница резюме «{title}», прочитана {read}.":["hh.ru, página del currículum «",["title"],"», leída ",["read"],"."],\
"Подключение hh.ru и журнал действий OpenQareer.":["Conexión con hh.ru y registro de acciones de OpenQareer."],\
"Поднятий сегодня":["Subidas hoy"],\
"Последнее поднятие":["Última subida"],\
"Профиль загружен с hh.ru":["Perfil cargado desde hh.ru"],\
"Резюме прочитаны":["Currículums leídos"],\
"Войдите в hh.ru заново":["Vuelve a iniciar sesión en hh.ru"],\
"Не поднято":["No se subió"],\
"Не поднято: у этого резюме на hh.ru нет кнопки «Поднять в поиске»":["No se subió: hh.ru no muestra el botón para subirlo para este currículum"],\
"Не поднято: этого резюме нет в вашем списке на hh.ru":["No se subió: este currículum no está en tu lista de hh.ru"],\
"Пауза до {time}: hh.ru попросил капчу":["En pausa hasta las ",["time"],": hh.ru pidió un captcha"],\
"Резюме будет поднято":["Se subirá el currículum"],\
"Резюме будет поднято · первое ≈ {time}":["Se subirá el currículum · primera ≈ ",["time"]],\
"Резюме будет поднято · следующее ≈ {time}":["Se subirá el currículum · siguiente ≈ ",["time"]],\
"Резюме поднято · {time}":["Currículum subido · ",["time"]],\
"Резюме поднято · {time}, следующее ≈ {next}":["Currículum subido · ",["time"],", siguiente ≈ ",["next"]],\
"{name} ответил":[["name"]," respondió"],\
"Журнал LinkedIn":["Registro de LinkedIn"],\
"Загружаем журнал…":["Cargando registro de actividad…"],\
"Написать {recipient}":["Escribir a ",["recipient"]],\
"Не удалось загрузить журнал":["No se pudo cargar el registro de actividad"],\
"Событий LinkedIn пока нет":["Aún no hay actividad en LinkedIn"],\
"platforms.journal.month":["Del mes"],\
"platforms.journal.replies":["Respuestas"],\
"За {name}":["De ",["name"]],\
"Комментарии":["Comentarios"],\
"Комментарий опубликован":["Comentario publicado"],\
"Контакт ответил":["Un contacto respondió"],\
"опубликован":["publicado"],\
"Пост опубликован":["Publicación compartida"],\
"Посты":["Publicaciones"],\
"убран":["quitado"],\
"Убрано из очереди":["Quitado de la cola"],\
"Ссылка на пост, если есть":["Enlace a la publicación, si lo hay"],\
"Текст поста":["Texto de la publicación"],\
"Не удалось скопировать. Выделите текст и скопируйте вручную":["No se pudo copiar. Selecciona el texto y cópialo a mano"],\
"Скопировать: {label}":["Copiar: ",["label"]],\
"Не удалось сохранить":["No se pudo guardar"],\
"Сохранено":["Guardado"],\
"Сохраняем…":["Guardando…"],\
"Загружаем темы…":["Cargando temas…"],\
"Из вашего профиля":["De tu perfil"],\
"Из ваших тем":["De tus temas"],\
"Или своя тема":["O un tema propio"],\
"Например, итоги года на складе":["Por ejemplo, el balance del año en el almacén"],\
"Не удалось загрузить темы":["No se pudieron cargar los temas"],\
"О чём пост":["De qué trata la publicación"],\
"Перейти на Max":["Pasar a Max"],\
"Подготовить черновик":["Preparar borrador"],\
"Темы для постов":["Temas para publicaciones"],\
"Ваши посты: осталось {remaining} из {limit} в этом месяце.":["Tus publicaciones: quedan ",["remaining"]," de ",["limit"]," este mes."],\
"О посте":["Sobre la publicación"],\
"Готовим тексты для «О себе» и опыта…":["Preparando textos para «Sobre ti» y la experiencia…"],\
"Загружаем LinkedIn…":["Cargando LinkedIn…"],\
"Не удалось загрузить LinkedIn":["No se pudo cargar LinkedIn"],\
"Ещё действия: комментарий {text}":["Más acciones: comentario ",["text"]],\
"Не перенеслось. Попробуйте ещё раз":["No se pudo reprogramar. Inténtalo de nuevo"],\
"Не снялось с очереди. Попробуйте ещё раз":["No se pudo quitar de la cola. Inténtalo de nuevo"],\
"Перенести комментарий":["Reprogramar comentario"],\
"Снять с очереди":["Quitar de la cola"],\
"Укажите день и время в будущем":["Indica un día y una hora futuros"],\
"linkedin.rhythm.from":["de"],\
"linkedin.rhythm.to":["a"],\
"В день":["Por día"],\
"Выберите хотя бы один день":["Elige al menos un día"],\
"Дни":["Días"],\
"До какого времени":["Hasta qué hora"],\
"Настроить ритм":["Configurar ritmo"],\
"Ритм не сохранился":["No se guardó el ritmo"],\
"Ритм публикации":["Ritmo de publicación"],\
"С какого времени":["Desde qué hora"],\
"Варианты: {label}":["Versiones: ",["label"]],\
"Выполнено":["Hecho"],\
"Выполнено: {label}":["Hecho: ",["label"]],\
"Не получилось предложить другой вариант":["No se pudo proponer otra versión"],\
"Ваш голос":["Tu voz"],\
"Для кого пишете":["Para quién escribes"],\
"Добавить текст":["Añadir texto"],\
"Добавить тему":["Añadir tema"],\
"Добавьте три своих текста":["Añade tres textos tuyos"],\
"Добавьте три своих текста, и посты будут звучать как вы":["Añade tres textos tuyos y tus publicaciones sonarán como tú"],\
"Загружаем стратегию…":["Cargando estrategia…"],\
"К постам":["A las publicaciones"],\
"Как часто публиковать":["Con qué frecuencia publicar"],\
"Название текста":["Título del texto"],\
"Не удалось загрузить стратегию":["No se pudo cargar la estrategia"],\
"Не удалось сохранить стратегию":["No se pudo guardar la estrategia"],\
"Не чаще одного поста в неделю: так мы бережём ваш аккаунт":["Como máximo una publicación por semana: así cuidamos tu cuenta"],\
"О чём писать":["Sobre qué escribir"],\
"От 3 до 5 тем":["De 3 a 5 temas"],\
"Своя тема":["Tema propio"],\
"Сохранить стратегию":["Guardar estrategia"],\
"Стратегия":["Estrategia"],\
"Стратегия сохранена":["Estrategia guardada"],\
"Убрать тему: {topic}":["Quitar tema: ",["topic"]],\
"Убрать: {title}":["Quitar: ",["title"]],\
"Что это":["Tipo"],\
"linkedin.apply":["Aplicar"],\
"Вносим текст в LinkedIn, это займёт до минуты":["Estamos poniendo el texto en LinkedIn, tarda hasta un minuto"],\
"Обновить импорт":["Actualizar importación"],\
"Обновлено в LinkedIn":["Actualizado en LinkedIn"],\
"Применить: {label}":["Aplicar: ",["label"]],\
"Ещё действия: комментарии":["Más acciones: comentarios"],\
"Загружаем комментарии…":["Cargando comentarios…"],\
"Изменить темы":["Cambiar temas"],\
"Не удалось загрузить комментарии":["No se pudieron cargar los comentarios"],\
"Новые посты":["Publicaciones nuevas"],\
"Новых постов нет":["No hay publicaciones nuevas"],\
"Одобрить все":["Aprobar todos"],\
"Отправленные":["Enviados"],\
"Подготовить комментарий":["Preparar comentario"],\
"Сегодня осталось {left} из {total}":["Hoy quedan ",["left"]," de ",["total"]],\
"Следующий: {when}":["Siguiente: ",["when"]],\
"Варианты комментария":["Versiones del comentario"],\
"Готовим комментарий…":["Preparando comentario…"],\
"Добавить пост":["Añadir publicación"],\
"Комментарий к посту":["Comentario a la publicación"],\
"Открыть в LinkedIn":["Abrir en LinkedIn"],\
"Черновик от ИИ":["Borrador de la IA"],\
"в очереди":["en cola"],\
"Варианты поста":["Versiones de la publicación"],\
"Загружаем посты…":["Cargando publicaciones…"],\
"Настроить стратегию":["Configurar estrategia"],\
"Не публиковать":["No publicar"],\
"Не удалось загрузить посты":["No se pudieron cargar las publicaciones"],\
"Новый пост":["Nueva publicación"],\
"Одобрить и поставить в план":["Aprobar y programar"],\
"Поставили в план: {when}":["Programado: ",["when"]],\
"Постов пока нет":["Aún no hay publicaciones"],\
"скопирован":["copiado"],\
"В импорте LinkedIn этого раздела нет":["Esta sección no está en la importación de LinkedIn"],\
"Все предложения выполнены":["Todas las sugerencias están hechas"],\
"Ещё {count, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"one":["#"," empleo más"],"other":["#"," empleos más"]}]],\
"Не удалось сохранить отметки":["No se pudieron guardar las marcas"],\
"Отметить все выполненными":["Marcar todo como hecho"],\
"Переписать с ИИ: {label} · осталось {left}":["Reescribir con IA: ",["label"]," · quedan ",["left"]],\
"Подключите профиль, и мы предложим, что изменить в каждом разделе.":["Conecta tu perfil y te sugeriremos qué cambiar en cada sección."],\
"Подключить LinkedIn":["Conectar LinkedIn"],\
"В очереди":["En cola"],\
"В очереди пусто":["La cola está vacía"],\
"Загружаем очередь…":["Cargando cola…"],\
"Не удалось загрузить очередь":["No se pudo cargar la cola"],\
"Не удалось загрузить ещё":["No se pudo cargar más"],\
"Последний: {title}":["Último: ",["title"]],\
"Пост из ленты":["Publicación del feed"],\
"Не удалось пропустить пост":["No se pudo omitir la publicación"],\
"Не удалось сохранить правку":["No se pudo guardar el cambio"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Применить» ещё раз":["LinkedIn pide una verificación. Complétala y pulsa «Aplicar» otra vez"],\
"LinkedIn сейчас занят. Нажмите «Применить» ещё раз чуть позже":["LinkedIn está ocupado ahora. Pulsa «Aplicar» otra vez un poco más tarde"],\
"В LinkedIn открыт другой профиль, не тот, что в вашем импорте":["En LinkedIn hay abierto otro perfil, distinto del de tu importación"],\
"В LinkedIn этот раздел уже другой. Импортируйте профиль заново":["Esta sección ya es distinta en LinkedIn. Importa el perfil de nuevo"],\
"Войдите в LinkedIn и нажмите «Применить» ещё раз":["Inicia sesión en LinkedIn y pulsa «Aplicar» otra vez"],\
"Закройте окно LinkedIn и нажмите «Применить» ещё раз":["Cierra la ventana de LinkedIn y pulsa «Aplicar» otra vez"],\
"Изменений за сегодня достаточно. Продолжите позже":["Ya hay suficientes cambios por hoy. Continúa más tarde"],\
"Не получилось внести текст. Скопируйте его и вставьте в LinkedIn":["No se pudo poner el texto. Cópialo y pégalo en LinkedIn"],\
"Не удалось убедиться, что текст сохранился. Проверьте раздел в LinkedIn":["No se pudo confirmar que el texto se guardó. Revisa la sección en LinkedIn"],\
"После проверки LinkedIn подождите до завтра или вставьте текст сами":["Tras la verificación de LinkedIn, espera hasta mañana o pega el texto por tu cuenta"],\
"Текст длиннее, чем принимает LinkedIn":["El texto es más largo de lo que admite LinkedIn"],\
"{count, plural, one {# пост} few {# поста} many {# постов} other {# поста}}":[["count","plural",{"one":["#"," publicación"],"other":["#"," publicaciones"]}]],\
"Не удалось завершить действие":["No se pudo completar la acción"],\
"Заголовок":["Titular"],\
"Изменить {pending, plural, one {# раздел} few {# раздела} many {# разделов} other {# раздела}} из {total}":["Cambiar ",["pending","plural",{"one":["#"," sección"],"other":["#"," secciones"]}]," de ",["total"]],\
"Курсы и сертификаты":["Cursos y certificaciones"],\
"Образование":["Formación"],\
"Предложений пока нет":["Aún no hay sugerencias"],\
"Языки":["Idiomas"],\
"«С» должно быть раньше «до»":["La hora inicial debe ser anterior a la final"],\
"{weekday}, {date}, в {time}":[["weekday"],", ",["date"],", a las ",["time"]],\
"Время — в виде 09:00":["Escribe la hora con el formato 09:00"],\
"Вс":["Dom"],\
"Вт":["Mar"],\
"завтра в {time}":["mañana a las ",["time"]],\
"Завтра, {time}":["Mañana, ",["time"]],\
"Пн":["Lun"],\
"Пт":["Vie"],\
"Сб":["Sáb"],\
"сегодня в {time}":["hoy a las ",["time"]],\
"Ср":["Mié"],\
"Чт":["Jue"],\
"Выберите от {min} до {max} тем":["Elige de ",["min"]," a ",["max"]," temas"],\
"Не всё поставлено в очередь: {reasons}":["No todo se puso en cola: ",["reasons"]],\
"Не удалось одобрить. Попробуйте ещё раз":["No se pudo aprobar. Inténtalo de nuevo"],\
"нет свободного слота ритма":["no hay hueco libre en el ritmo"],\
"уже в очереди":["ya está en cola"],\
"уже опубликован":["ya publicado"],\
"черновик не найден":["borrador no encontrado"],\
"Черновик не получился":["No se pudo crear el borrador"],\
"не больше {count, plural, =1 {# поста} other {# постов}} в неделю":["como máximo ",["count","plural",{"one":["#"," publicación"],"other":["#"," publicaciones"]}]," por semana"],\
"form.cancel":["Cancelar"],\
"Изменить: О себе":["Editar: Sobre mí"],\
"Напишите хотя бы одну строку.":["Escribe al menos una línea."],\
"Не удалось отменить правку":["No se pudo deshacer la edición"],\
"Не удалось сохранить. Нажмите ещё раз.":["No se pudo guardar. Púlsalo de nuevo."],\
"Правка отменена":["Edición deshecha"],\
"Правка: О себе":["Editando: Sobre mí"],\
"Где вы ищете работу?":["¿Dónde buscas trabajo?"],\
"Город не сохранился":["La ciudad no se guardó"],\
"Изменить город":["Cambiar ciudad"],\
"Указать город":["Añadir ciudad"],\
"{vacancies, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["vacancies","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"Связи по компаниям":["Contactos por empresa"],\
"1 круг: вы знакомы. 2 круг: вас может представить общий знакомый":["1.er grado: se conocen. 2.º grado: un conocido puede presentarte"],\
"Загружаем связи":["Cargando contactos"],\
"Имя или компания":["Nombre o empresa"],\
"Не удалось загрузить ещё связи.":["No se pudieron cargar más contactos."],\
"Не удалось загрузить связи.":["No se pudieron cargar los contactos."],\
"Поиск по связям":["Buscar contactos"],\
"Показать ещё {count} · осталось":["Mostrar ",["count"]," más · quedan:"],\
"Только компании из подборки":["Solo empresas de tus ofertas recomendadas"],\
"Масштаб":["Zoom"],\
"Фото профиля, обрезка кругом":["Foto de perfil, recortada en círculo"],\
"Доход сейчас, {currency} в месяц на руки":["Ingresos actuales, ",["currency"]," al mes netos"],\
"Только число":["Solo números"],\
"Готовые резюме":["Tus currículums"],\
"Ещё {more}":[["more"]," más"],\
"Открыть: {title}":["Abrir: ",["title"]],\
"Откуда опыт":["De dónde sale tu experiencia"],\
"перенесено":["importado"],\
"Под вакансии · {total}":["Adaptados · ",["total"]],\
"Подключить: {title}":["Conectar: ",["title"]],\
"прочитан":["leído"],\
"Резюме под вакансии не загрузились":["Los currículums adaptados no se cargaron"],\
"Улучшить с ИИ-консультантом":["Mejorar con el coach de IA"],\
"Файл резюме":["Archivo del currículum"],\
"Город не указан":["Sin ciudad"],\
"Город, где живёте":["Ciudad donde vives"],\
"Живу в <b>{city}</b>":["Vivo en <b>",["city"],"</b>"],\
"Сохранить город":["Guardar ciudad"],\
"Направление":["Especialidad"],\
"Образование не сохранилось.":["La formación no se guardó."],\
"Правка образования":["Editando formación"],\
"Сохранить образование":["Guardar formación"],\
"Учебное заведение":["Centro de estudios"],\
"PDF или DOCX, до 10 МБ":["PDF o DOCX, hasta 10 MB"],\
"Добавьте опыт, чтобы увидеть, кем вы можете работать":["Añade tu experiencia para ver de qué podrías trabajar"],\
"Импортировать из hh.ru":["Importar de hh.ru"],\
"Импортировать из LinkedIn":["Importar de LinkedIn"],\
"По опыту покажем подходящие роли, зарплаты и вакансии.":["Con ella te mostraremos puestos que encajan, con salarios y ofertas."],\
"Проверить записи":["Revisar entradas"],\
"Расскажу сам":["Lo describo yo"],\
"Добавить место работы":["Añadir un empleo"],\
"Изменить запись: {place}":["Editar entrada: ",["place"]],\
"Не указан размер команды":["Sin tamaño de equipo"],\
"Стек:":["Tecnologías:"],\
"Такой записи в профиле нет":["Esta entrada no está en tu perfil"],\
"Ваши результаты появятся в резюме и письмах: работодатель сразу увидит, чем вы сильны.":["Tus resultados aparecerán en tu currículum y tus cartas de presentación, para que las empresas vean enseguida tus puntos fuertes."],\
"Изменить фото":["Cambiar foto"],\
"Имя не указано":["Sin nombre"],\
"Ищу работу как":["Busco trabajo como"],\
"Расскажите, чего вы добились на работе":["Cuéntanos qué has logrado en el trabajo"],\
"Роли не выбраны":["No hay puestos elegidos"],\
"Сменить статус":["Cambiar estado"],\
"{current} ₽ в месяц":[["current"]," ₽ al mes"],\
"Видите только вы.":["Solo tú puedes verlo."],\
"видно только вам":["solo tú puedes verlo"],\
"Доход сейчас, {currency} в месяц":["Ingresos actuales, ",["currency"]," al mes"],\
"Место работы не сохранилось.":["El empleo no se guardó."],\
"Место работы сохранено":["Empleo guardado"],\
"Новое место работы":["Nuevo empleo"],\
"Правка: {title}":["Editando: ",["title"]],\
"Сохранить место работы":["Guardar empleo"],\
"Добавить:":["Añadir:"],\
"Изменить: {title}":["Editar: ",["title"]],\
"Навык не сохранился":["La competencia no se guardó"],\
"Награды и публикации":["Premios y publicaciones"],\
"Например, Primavera":["Por ejemplo, Primavera"],\
"Новый навык":["Nueva competencia"],\
"Организации и волонтёрство":["Organizaciones y voluntariado"],\
"Остальное в резюме":["El resto de tu currículum"],\
"Рекомендации":["Recomendaciones"],\
"Ещё учусь здесь":["Sigo estudiando aquí"],\
"Загружаем запись":["Cargando la entrada"],\
"Начало":["Inicio"],\
"Не удалось загрузить запись.":["No se pudo cargar la entrada."],\
"Окончание":["Fin"],\
"Период учёбы":["Periodo de estudios"],\
"Место работы возвращено":["Empleo restaurado"],\
"Место работы удалено":["Empleo eliminado"],\
"Не удалось вернуть место работы":["No se pudo restaurar el empleo"],\
"Не удалось удалить. Нажмите ещё раз.":["No se pudo eliminar. Púlsalo de nuevo."],\
"Удалить место работы":["Eliminar empleo"],\
"Правка места работы":["Editando empleo"],\
"Добавить навык":["Añadir una competencia"],\
"Добавить систему или инструмент":["Añadir un sistema o herramienta"],\
"Ещё работаю здесь":["Sigo trabajando aquí"],\
"Офис":["Presencial"],\
"Период работы":["Periodo de empleo"],\
"Системы и инструменты":["Sistemas y herramientas"],\
"Убрать: {skill}":["Quitar: ",["skill"]],\
"Например: план продаж 112 %":["Por ejemplo: 112 % del objetivo de ventas"],\
"Результаты":["Resultados"],\
"Что делали":["Qué hacías"],\
"Вернуть: {what}, {day}":["Restaurar: ",["what"],", ",["day"]],\
"Загружаем историю":["Cargando el historial"],\
"История":["Historial"],\
"Как ведётся история":["Cómo funciona el historial"],\
"Не удалось загрузить ещё правки.":["No se pudieron cargar más ediciones."],\
"Не удалось загрузить историю.":["No se pudo cargar el historial."],\
"Отменено":["Deshecho"],\
"Отменить: {what}, {day}":["Deshacer: ",["what"],", ",["day"]],\
"Показать ещё {value}":["Mostrar ",["value"]," más"],\
"Правок пока нет":["Aún no hay ediciones"],\
"С 2 ноября. Каждая правка профиля записывается с датой. Правки ИИ-консультанта попадают в профиль только после вашего «Верно». «Отменить» возвращает прежнее значение и тоже попадает в историю.":["Desde el 2 de noviembre. Cada edición del perfil se guarda con su fecha. Las ediciones del coach de IA solo se añaden a tu perfil cuando pulsas «Correcto». «Deshacer» recupera el valor anterior y también queda en el historial."],\
"стало":["después"],\
"Например: 440 000":["Por ejemplo: 440 000"],\
"Месяц":["Mes"],\
"сейчас":["actualidad"],\
"Фото в резюме":["Foto del currículum"],\
"JPEG или PNG, до 5 МБ":["JPEG o PNG, hasta 5 MB"],\
"Взять из LinkedIn":["Usar la foto de LinkedIn"],\
"Готовим фото…":["Preparando la foto…"],\
"Загружаем фото":["Cargando la foto"],\
"Загрузить другое":["Subir otra"],\
"Загрузить фото":["Subir foto"],\
"Не удалось загрузить профиль.":["No se pudo cargar tu perfil."],\
"Передвиньте фото, чтобы лицо было в круге":["Mueve la foto para que tu cara quede dentro del círculo"],\
"Сначала добавьте в профиль опыт":["Primero añade experiencia a tu perfil"],\
"Сохранить фото":["Guardar foto"],\
"Убрать фото":["Quitar foto"],\
"«{employer}»":[["employer"]],\
"Образование · {count}":["Formación · ",["count"]],\
"Например: продакт-менеджер":["Por ejemplo: product manager"],\
"Новая профессия":["Nueva profesión"],\
"Ещё можно добавить:":["También puedes añadir:"],\
"Добавьте опыт":["Añade tu experiencia"],\
"Изменить навыки":["Editar habilidades"],\
"Стек: {stack}":["Tecnologías: ",["stack"]],\
"Файл резюме прочитан: как мы прочитали":["Hemos leído el archivo de tu currículum: mira cómo lo interpretamos"],\
"Сменить статус: {title}":["Cambiar estado: ",["title"]],\
"Загружаем профиль":["Cargando el perfil"],\
"Загружаем профиль…":["Cargando el perfil…"],\
"Профиль не загрузился":["Tu perfil no se cargó"],\
"Ещё {count, plural, one {# запись} few {# записи} many {# записей} other {# записи}}":[["count","plural",{"one":["#"," entrada más"],"other":["#"," entradas más"]}]],\
"Править: {title}":["Editar: ",["title"]],\
"Уровень: {level}":["Nivel: ",["level"]],\
"Добавить проект":["Añadir proyecto"],\
"Новый проект":["Proyecto nuevo"],\
"Правка проекта":["Editar proyecto"],\
"Сохранить проект":["Guardar proyecto"],\
"Удалить проект":["Eliminar proyecto"],\
"Компания или заказчик":["Empresa o cliente"],\
"Период проекта":["Periodo del proyecto"],\
"Проект идёт сейчас":["El proyecto sigue en curso"],\
"Что сделали":["Qué hiciste"],\
" в «{employer}»":[" en ",["employer"]],\
"question.answer":["Responder"],\
"Вопросов о профиле сейчас нет":["Ahora no hay preguntas sobre tu perfil"],\
"Загружаем вопрос":["Cargando la pregunta"],\
"Записано: команда{place} — {team}":["Guardado: equipo",["place"],", ",["team"]],\
"Не удалось загрузить вопрос.":["No se pudo cargar la pregunta."],\
"Не хочу указывать":["Prefiero no decirlo"],\
"примерно, например 9":["aproximadamente, por ejemplo 9"],\
"Уточнение профиля: один вопрос":["Detalles del perfil: una pregunta"],\
"В профиле уже {places, plural, one {# место работы, оно останется} few {# места работы, они останутся} many {# мест работы, они останутся} other {# места работы, они останутся}}. Из конструктора добавим новое и обновим совпавшее.":["Tu perfil ya tiene ",["places","plural",{"one":["#"," empleo, que se conservará"],"other":["#"," empleos, que se conservarán"]}],". Añadiremos lo nuevo del generador y actualizaremos lo que coincida."],\
"В профиле уже {places, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}.":["Tu perfil ya tiene ",["places","plural",{"one":["#"," empleo"],"other":["#"," empleos"]}],"."],\
"Данные профиля останутся. Из конструктора добавим новое и обновим совпавшее.":["Los datos de tu perfil se conservarán. Añadiremos lo nuevo del generador y actualizaremos lo que coincida."],\
"Дополнить профиль":["Completar perfil"],\
"Дополнить профиль?":["¿Completar tu perfil?"],\
"Заменить профиль":["Reemplazar perfil"],\
"Заменить профиль данными из файла?":["¿Reemplazar tu perfil con los datos del archivo?"],\
"Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.":["Tomaremos los empleos y las competencias del archivo. Tus ediciones manuales se reemplazarán."],\
"Дальше":["Siguiente"],\
"Исправить: {name}":["Corregir: ",["name"]],\
"Мест работы пока нет":["Aún no hay empleos"],\
"Не удалось загрузить записи.":["No se pudieron cargar las entradas."],\
"Не удалось подтвердить записи.":["No se pudieron confirmar las entradas."],\
"Не удалось подтвердить запись.":["No se pudo confirmar la entrada."],\
"не указаны":["sin indicar"],\
"Подтверждено":["Confirmado"],\
"Так мы прочитали ваш профиль — всё верно?":["Así hemos leído tu perfil. ¿Todo es correcto?"],\
"{line}: изменить языки резюме «{title}»":[["line"],": cambiar los idiomas del currículum «",["title"],"»"],\
"Языки в резюме":["Idiomas del currículum"],\
"Языки не сохранились. Повторите.":["Los idiomas no se guardaron. Inténtalo de nuevo."],\
"Открыть резюме «{title}»":["Abrir el currículum «",["title"],"»"],\
"Скачать резюме «{title}»":["Descargar el currículum «",["title"],"»"],\
"{count, plural, one {# страница} few {# страницы} many {# страниц} other {# страницы}}":[["count","plural",{"one":["#"," página"],"other":["#"," páginas"]}]],\
"Навык":["Competencia"],\
"Например, Terraform":["Por ejemplo, Terraform"],\
"Навык не удалился":["La competencia no se quitó"],\
"Убрать навык: {name}":["Quitar competencia: ",["name"]],\
"Загружаем источники":["Cargando fuentes"],\
"Заполнить":["Rellenar"],\
"Заполнить вручную":["Rellenar a mano"],\
"Начать разговор":["Empezar una conversación"],\
"Обновить {title}":["Actualizar ",["title"]],\
"Откуда взять опыт":["Importa tu experiencia"],\
"Рассказать ИИ-консультанту":["Contárselo al coach de IA"],\
"Резюме прочитано":["Hemos leído tu currículum"],\
"Читаем резюме…":["Leyendo tu currículum…"],\
"Ваш статус видите только вы":["Solo tú ves tu estado"],\
"До выхода: план в «Дневнике»":["Hasta tu incorporación: un plan en el Diario"],\
"До конца дня можно вернуть прежний статус на «Сегодня»":["Hasta el final del día puedes recuperar tu estado anterior en Hoy"],\
"Загружаем статус":["Cargando el estado"],\
"История изменений":["Historial de ediciones"],\
"История статуса":["Historial del estado"],\
"Кто видит статус: ваш статус видите только вы":["Quién ve tu estado: solo tú"],\
"Можно сразу":["Puedes hacerlo ya"],\
"Не удалось загрузить статус.":["No se pudo cargar tu estado."],\
"Не удалось показать, что изменится.":["No se pudo mostrar qué cambiará."],\
"Останется":["Se queda"],\
"Подстроим «Сегодня» и «Карьеру» под вашу задачу":["Adaptaremos Hoy y Carrera a tu objetivo"],\
"Появится на «Сегодня»":["Aparecerá en Hoy"],\
"Сменить статус и поставить паузу":["Cambiar el estado y pausar"],\
"Статус не сохранился":["El estado no se guardó"],\
"Статус поиска":["Estado de la búsqueda"],\
"Считаем, что изменится":["Calculando qué cambiará"],\
"Текущий":["Actual"],\
"Уйдёт":["Desaparecerá"],\
"Что изменится":["Qué cambiará"],\
"resume.publications":["Publicaciones"],\
"Водительские права":["Carnés de conducir"],\
"Волонтёрство":["Voluntariado"],\
"Награды":["Premios"],\
"Организации":["Organizaciones"],\
"Патенты":["Patentes"],\
"Публикации и выступления":["Publicaciones y charlas"],\
"{connections, plural, one {# связь} few {# связи} many {# связей} other {# связи}}":[["connections","plural",{"one":["#"," contacto"],"other":["#"," contactos"]}]],\
"{total} · {companies, plural, one {# в компании} few {# в компаниях} many {# в компаниях} other {# в компаниях}} из подборки":[["total"]," · en ",["companies","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]," de tus ofertas recomendadas"],\
"Знакомые есть в {companies, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компаниях}} из подборки":["Conoces a gente en ",["companies","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]," de tus ofertas recomendadas"],\
"Связи ещё не подключены":["Aún no hay contactos añadidos"],\
"{years, plural, one {# год} few {# года} many {# лет} other {# года}}":[["years","plural",{"one":["#"," año"],"other":["#"," años"]}]],\
"базовый":["básico"],\
"выше среднего":["intermedio alto"],\
"Живу в {city}":["Vivo en ",["city"]],\
"начальный":["principiante"],\
"продвинутый":["avanzado"],\
"свободный":["fluido"],\
"сегодня":["hoy"],\
"средний":["intermedio"],\
"Окончание раньше начала":["La fecha de fin es anterior a la de inicio"],\
"Укажите учебное заведение":["Indica el centro de estudios"],\
"Должность не указана":["Sin cargo"],\
"Не длиннее 1000 знаков, сейчас {count}":["Máximo 1000 caracteres, ahora ",["count"]],\
"Нет в справочнике — выберите из списка":["No está en nuestra lista. Elige una de la lista"],\
"Укажите начало":["Indica la fecha de inicio"],\
"{total, plural, one {# правка профиля} few {# правки профиля} many {# правок профиля} other {# правки профиля}}":[["total","plural",{"one":["#"," edición del perfil"],"other":["#"," ediciones del perfil"]}]],\
"Дата неизвестна":["Fecha desconocida"],\
"{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}":[["count","plural",{"one":["#"," resultado"],"many":["#"," resultados"],"other":["#"," resultados"]}]],\
"{count, plural, one {убрана # запись} few {убраны # записи} many {убрано # записей} other {убрано # записи}}":[["count","plural",{"one":["#"," entrada eliminada"],"many":["#"," entradas eliminadas"],"other":["#"," entradas eliminadas"]}]],\
"инструменты {text}":["herramientas: ",["text"]],\
"команда {team}":["equipo de ",["team"]],\
"новое место":["nuevo empleo"],\
"новый текст":["texto nuevo"],\
"Сколько человек было в команде в «{employer}»?":["¿Cuántas personas había en tu equipo en ",["employer"],"?"],\
"Сколько человек было в команде на месте «{title}»?":["¿Cuántas personas había en tu equipo como ",["title"],"?"],\
"Сколько человек было в команде на месте «без названия»?":["¿Cuántas personas había en tu equipo en el puesto sin título?"],\
"или":["o"],\
"от {salary} на руки":["desde ",["salary"]," netos"],\
"{value} ₽ на руки":[["value"]," ₽ netos"],\
"{names} и {last}":[["names"]," y ",["last"]],\
"{teamSize, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["teamSize","plural",{"one":["#"," persona"],"other":["#"," personas"]}]],\
"Команда {team}":["Equipo de ",["team"]],\
"Назовите проект":["Ponga nombre al proyecto"],\
"Укажите ссылку, которая начинается с https://":["Indique un enlace que empiece por https://"],\
"Не удалось прочитать резюме.":["No se pudo leer el currículum."],\
"с {from}":["desde ",["from"]],\
"Не удалось взять фото из LinkedIn.":["No se pudo obtener la foto de LinkedIn."],\
"Не удалось загрузить фото.":["No se pudo cargar la foto."],\
"Не удалось открыть фото.":["No se pudo abrir la foto."],\
"Не удалось сохранить «Фото в резюме».":["No se pudo guardar «Foto del currículum»."],\
"Не удалось убрать фото.":["No se pudo quitar la foto."],\
"Фото обновлено":["Foto actualizada"],\
"Фото убрано":["Foto quitada"],\
"Проект добавлен":["Proyecto añadido"],\
"Проект не сохранился.":["El proyecto no se ha guardado."],\
"Проект удалён":["Proyecto eliminado"],\
"Не удалось вернуть правку.":["No se pudo restaurar la edición."],\
"Не удалось отменить правку.":["No se pudo deshacer la edición."],\
"{total, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} за месяц по этим ролям":[["total","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]," en el último mes para estos puestos"],\
"не указано":["sin indicar"],\
"новый навык":["nueva competencia"],\
"отменено":["deshecho"],\
"Всё":["Todo"],\
"Действий пока нет":["Aún no hay actividad"],\
"Не удалось загрузить ещё.":["No se pudo cargar más."],\
"Показать ещё {pageSize}":["Mostrar ",["pageSize"]," más"],\
"Правки профиля":["Ediciones del perfil"],\
"Что показать":["Qué mostrar"],\
"Что сделал OpenQareer":["Qué hizo OpenQareer"],\
"{actions, plural, one {# действие} few {# действия} many {# действий} other {# действия}}":[["actions","plural",{"one":["#"," acción"],"other":["#"," acciones"]}]],\
"{edits, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["edits","plural",{"one":["#"," cambio"],"other":["#"," cambios"]}]],\
"Сегодня, {name}":["Hoy, ",["name"]],\
"autoApply.keepRunning":["Seguir"],\
"Не получилось возобновить автоотклики":["No se pudieron reanudar las candidaturas automáticas"],\
"Не получилось поставить на паузу":["No se pudo pausar"],\
"Подтвердите резюме на hh.ru в приложении OpenQareer":["Confirma tu currículum de hh.ru en la aplicación OpenQareer"],\
"Поставить на паузу":["Pausar"],\
"{sent} сегодня из {limit}":[["sent"]," de ",["limit"]," hoy"],\
"Автоотклики не загрузились.":["Las candidaturas automáticas no se cargaron."],\
"Настройки автооткликов сохранены":["Ajustes de candidaturas automáticas guardados"],\
"Не получилось переключить автоотклики.":["No se pudieron cambiar las candidaturas automáticas."],\
"Автоотклики на Max":["Candidaturas automáticas en Max"],\
"Выберите хотя бы одну площадку.":["Elige al menos un portal de empleo."],\
"Дата паузы — с завтрашнего дня и не дальше года.":["La pausa puede terminar desde mañana y como máximo dentro de un año."],\
"Лимит в день":["Límite diario"],\
"Лимит в день — от {min} до {max}.":["El límite diario va de ",["min"]," a ",["max"],"."],\
"необязательно":["opcional"],\
"Оставьте хотя бы одну роль.":["Deja al menos un puesto."],\
"Отметьте согласие, чтобы включить автоотклики.":["Marca el consentimiento para activar las candidaturas automáticas."],\
"Отправлять сразу":["Enviar de inmediato"],\
"Пауза до":["Pausa hasta"],\
"Площадки":["Portales"],\
"Разрешаю готовить отклики, отправлять их после моего одобрения и присылать уведомления":["Permito preparar candidaturas, enviarlas después de mi aprobación y recibir notificaciones"],\
"Разрешаю готовить отклики, отправлять подходящие без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов, и присылать уведомления":["Permito preparar candidaturas, enviar las adecuadas sin aprobar cada una, dentro de las reglas elegidas y los límites de mi plan, y recibir notificaciones"],\
"Разрешаю отправлять подходящие отклики без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов":["Permito enviar las candidaturas adecuadas sin aprobar cada una, dentro de las reglas elegidas y los límites de mi plan"],\
"Сначала мне на одобрение":["Pedirme aprobación antes"],\
"Вы:":["Tú:"],\
"Открыть сообщение":["Abrir mensaje"],\
"Отправить ещё раз":["Enviar de nuevo"],\
"Отправленные ответы":["Respuestas enviadas"],\
"Переписка":["Mensajes"],\
"Переписка не загрузилась.":["Los mensajes no se cargaron."],\
"Подключите площадку этой вакансии, чтобы читать и отвечать здесь.":["Conecta el portal de esta oferta para leer y responder aquí."],\
"Пока вы не открыли сообщение, работодатель не видит, что оно прочитано.":["Hasta que abras el mensaje, la empresa no verá que lo has leído."],\
"Работодатель закрыл переписку.":["La empresa cerró la conversación."],\
"Работодатель:":["Empresa:"],\
"Сообщение не открылось.":["El mensaje no se abrió."],\
"Сообщений пока нет.":["Aún no hay mensajes."],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["all","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}, в {fresh} есть новые вакансии":[["all","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}],", ",["fresh"]," con ofertas nuevas"],\
"{count, plural, one {# знакомый} few {# знакомых} many {# знакомых} other {# знакомых}}":[["count","plural",{"one":["#"," contacto"],"other":["#"," contactos"]}]],\
"{name} добавлена в список":[["name"]," se añadió a la lista"],\
"Вакансии на {date}. Новые появились за последние 7 дней":["Ofertas a fecha de ",["date"],". Las nuevas aparecieron en los últimos 7 días"],\
"Введите название компании.":["Escribe el nombre de la empresa."],\
"Добавить компанию":["Añadir empresa"],\
"жду вакансию":["esperando"],\
"Жду вакансию":["Esperando"],\
"знакомых нет":["sin contactos"],\
"ищу связи":["buscando contactos"],\
"Ищу связи":["Buscando contactos"],\
"Компании не загрузились.":["Las empresas no se cargaron."],\
"Компаний пока нет":["Aún no hay empresas"],\
"Найти связи":["Buscar contactos"],\
"Например, Северсталь":["Por ejemplo, Siemens"],\
"Не получилось добавить. Повторите.":["No se pudo añadir. Inténtalo de nuevo."],\
"Не получилось загрузить ещё. Повторите.":["No se pudo cargar más. Inténtalo de nuevo."],\
"нет вакансий":["sin ofertas"],\
"новые вакансии":["ofertas nuevas"],\
"Новые вакансии в {fresh, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компании}}":["Ofertas nuevas en ",["fresh","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"Отклики не загрузились.":["Las candidaturas no se cargaron."],\
"Проверить письмо":["Revisar la carta"],\
"С таким статусом компаний нет":["No hay empresas con este estado"],\
"хочу":["objetivo"],\
"Число вакансий появится, когда подборка догрузится.":["El número de ofertas aparecerá cuando terminen de cargarse tus ofertas recomendadas."],\
"Подпись у галочки: {label}":["Texto junto a la casilla: ",["label"]],\
"Политика работодателя":["Política de la empresa"],\
"«{name}» и вся его история исчезнут навсегда.":["«",["name"],"» y todo su historial se eliminarán para siempre."],\
"Не получилось удалить. Повторите.":["No se pudo eliminar. Inténtelo de nuevo."],\
"Удалить отклик?":["¿Eliminar la candidatura?"],\
"Вам есть 18 лет?":["¿Tiene 18 años o más?"],\
"Можно присылать вам SMS об отклике?":["¿Se le pueden enviar SMS sobre su candidatura?"],\
"Можно проверить вашу биографию и запросить отзыв у прежних работодателей?":["¿Se pueden verificar sus antecedentes y pedir referencias a sus empleadores anteriores?"],\
"Ответы для форм работодателей":["Respuestas para formularios de empresas"],\
"Принимаете правила компании и неразглашение на время отбора?":["¿Acepta las normas de la empresa y la confidencialidad durante la selección?"],\
"Согласны решать споры с работодателем в арбитраже, а не в суде?":["¿Acepta resolver los conflictos con el empleador por arbitraje y no en los tribunales?"],\
"{count, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}: что поправить":[["count","plural",{"one":["#"," rechazo"],"other":["#"," rechazos"]}],": qué corregir"],\
"{offer, plural, one {Оффер} few {Оффера} many {Офферов} other {Оффера}}":[["offer","plural",{"one":["Oferta de trabajo"],"other":["Ofertas de trabajo"]}]],\
"Автоотклики считаются отдельно: в эти числа не входят {sent, plural, one {# автоотклик} few {# автоотклика} many {# автооткликов} other {# автоотклика}} и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} на них.":["Las candidaturas automáticas se cuentan aparte. Estas cifras no incluyen ",["sent","plural",{"one":["#"," candidatura automática"],"other":["#"," candidaturas automáticas"]}]," ni ",["answers","plural",{"one":["#"," respuesta"],"other":["#"," respuestas"]}]," a ellas."],\
"Инт.":["Ent."],\
"Напомнить {count, plural, one {# компании} few {# компаниям} many {# компаниям} other {# компании}}":["Recordar a ",["count","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"Отв.":["Resp."],\
"Отклики в цифрах":["Candidaturas en cifras"],\
"Отклики по площадкам":["Candidaturas por portal"],\
"Отпр.":["Env."],\
"По площадкам":["Por portal"],\
"Разобрать отказы":["Analizar los rechazos"],\
"Что не входит в числа":["Qué no incluyen las cifras"],\
"Другой способ":["Otra forma"],\
"Подготовиться к интервью":["Prepararme para la entrevista"],\
"Открываем…":["Abriendo…"],\
"{count, plural, one {Под правило подходит # вакансия} few {Под правило подходят # вакансии} many {Под правило подходит # вакансий} other {Под правило подходит # вакансии}}":[["count","plural",{"one":["#"," oferta cumple su regla"],"other":["#"," ofertas cumplen su regla"]}]],\
"Добавить отклик":["Añadir candidatura"],\
"Добавить отклик вручную":["Añadir candidatura manualmente"],\
"Откликов пока нет":["Aún no hay candidaturas"],\
"Отправленных откликов пока нет":["Aún no hay candidaturas enviadas"],\
"Подобрать вакансии":["Buscar ofertas"],\
"{company} · отказ {date}":[["company"]," · rechazo ",["date"]],\
"Выберите, чего не хватило.":["Elige qué faltó."],\
"Как думаете, чего не хватило?":["¿Qué crees que faltó?"],\
"Отметить, чего не хватило":["Marcar qué faltó"],\
"Отмечено":["Marcado"],\
"Что исправить":["Qué corregir"],\
"Что написали":["Qué escribieron"],\
"Обновите согласие, без него автоотклики не отправляются":["Actualiza el consentimiento: sin él no se envían las candidaturas automáticas"],\
"Ещё {count, plural, one {# событие} few {# события} many {# событий} other {# события}}":[["count","plural",{"one":["#"," evento más"],"other":["#"," eventos más"]}]],\
"Ждём ответа «{company}».":["Esperamos respuesta de «",["company"],"»."],\
"Напоминание":["Recordatorio"],\
"Не доставлен · {failure}":["No entregada · ",["failure"]],\
"Отметить ответ":["Registrar una respuesta"],\
"Что было":["Historial"],\
"Я напомнил":["Ya lo envié"],\
"Кто нанимает · {count}":["Quién contrata · ",["count"]],\
"Добавить заметку":["Añadir nota"],\
"Заметка не сохранилась.":["La nota no se guardó."],\
"Заметка не удалилась.":["La nota no se eliminó."],\
"Заметка сохранена":["Nota guardada"],\
"Заметка удалена":["Nota eliminada"],\
"Заметки":["Notas"],\
"Изменить заметку: {body}":["Editar nota: ",["body"]],\
"после интервью":["después de la entrevista"],\
"Удалить навсегда":["Eliminar definitivamente"],\
"{total, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["total","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"В этих стадиях откликов нет":["No hay candidaturas en estas etapas"],\
"Загружаем отклики…":["Cargando candidaturas…"],\
"Здесь будут все ваши отклики и ответы компаний.":["Aquí estarán todas tus candidaturas y las respuestas de las empresas."],\
"Показать все отклики":["Mostrar todas las candidaturas"],\
"Стадии":["Etapas"],\
"Такого отклика нет":["Esa candidatura no existe"],\
"Такого отклика нет. Возможно, его удалили.":["Esa candidatura no existe. Puede que se haya eliminado."],\
"{label}, сортировать":[["label"],", ordenar"],\
"авто":["auto"],\
"Действие":["Acción"],\
"Напомнить":["Recordar"],\
"Новое сообщение":["Mensaje nuevo"],\
"Отклики: таблица с сортировкой по столбцам":["Candidaturas: tabla con columnas ordenables"],\
"по возрастанию":["ascendente"],\
"по убыванию":["descendente"],\
"Свернуть: {role}, {company}":["Contraer: ",["role"],", ",["company"]],\
"Стадия":["Etapa"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} из {threshold} нужных":[["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," de ",["threshold"]," necesarias"],\
"Отклики {since}. Выводы делаем от {threshold} откликов.":["Candidaturas ",["since"],". Sacamos conclusiones a partir de ",["threshold"]," candidaturas."],\
"Покажем, чего чаще всего не хватало, и что поправить в резюме.":["Te mostraremos qué faltó con más frecuencia y qué corregir en tu currículum."],\
"Посмотреть вакансии":["Ver ofertas"],\
"Считаем отправленные отклики {since}: сейчас {count}, для выводов нужно {threshold}":["Contamos las candidaturas enviadas ",["since"],": ahora ",["count"],", para sacar conclusiones hacen falta ",["threshold"]],\
"Три проверки уже сейчас":["Tres comprobaciones para hacer ya"],\
"Что будет при {threshold} откликах":["Qué obtendrás con ",["threshold"]," candidaturas"],\
"Без названия":["Sin título"],\
"Открыть отклик: {name}":["Abrir candidatura: ",["name"]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}.":[["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["rejected","plural",{"one":["#"," rechazo"],"other":["#"," rechazos"]}],"."],\
"Другие рекомендации":["Otras recomendaciones"],\
"Ответ не сохранился. Повторите.":["Tu respuesta no se guardó. Inténtalo de nuevo."],\
"Спасибо, ответ записан":["Gracias, tu respuesta está guardada"],\
"Считаем отклики: {sent} отправлено, {rejected} с отказом":["Candidaturas contadas: ",["sent"]," enviadas, ",["rejected"]," rechazadas"],\
"Не получилось открыть резюме.":["No se pudo abrir el currículum."],\
"Отправлено:":["Enviado:"],\
"резюме":["currículum"],\
"По дате отклика":["Por fecha de candidatura"],\
"По компании":["Por empresa"],\
"По сроку действия":["Por fecha límite"],\
"Не подходит":["No encaja"],\
"Отмечено: готово":["Marcado: hecho"],\
"Отмечено: не подходит":["Marcado: no me encaja"],\
"Обновите согласие, чтобы откликаться и там, где сайт просит принять его условия":["Actualice el consentimiento para postularse también donde el sitio pide aceptar sus condiciones"],\
"Укажите страны, где у вас есть право на работу":["Indica los países donde tienes derecho a trabajar"],\
"Заметки не загрузились.":["Las notas no se cargaron."],\
"{company}: hh.ru не подтвердил отклик, проверьте его на hh.ru":[["company"],": hh.ru no confirmó tu candidatura, compruébala en hh.ru"],\
"{company}: hh.ru принял отклик без письма, проверьте его на hh.ru":[["company"],": hh.ru aceptó la candidatura sin carta, compruébala en hh.ru"],\
"{company}: LinkedIn не подтвердил отклик, проверьте его в LinkedIn":[["company"],": LinkedIn no confirmó tu candidatura, compruébala en LinkedIn"],\
"{company}: в письме есть факт, которого нет в профиле: «{fact}»":[["company"],": la carta incluye un dato que no está en tu perfil: «",["fact"],"»"],\
"{company}: в форме нужно ваше согласие, отклик не отправлен":[["company"],": el formulario requiere tu consentimiento, candidatura no enviada"],\
"{company}: вакансия в другом городе, отклик не отправлен":[["company"],": la oferta es en otra ciudad, candidatura no enviada"],\
"{company}: на сайте нужен вход, отклик не отправлен":[["company"],": el sitio pide iniciar sesión, candidatura no enviada"],\
"{company}: отклик не отправлен":[["company"],": candidatura no enviada"],\
"{company}: отклик не подтверждён, hh.ru просит пройти проверку":[["company"],": candidatura sin confirmar, hh.ru pide pasar una verificación"],\
"{company}: отклик не подтверждён, войдите в hh.ru":[["company"],": candidatura sin confirmar, inicia sesión en hh.ru"],\
"{company}: письмо ждёт вашего одобрения":[["company"],": la carta espera tu aprobación"],\
"{company}: письмо ждёт вашего одобрения, всего писем: {count}":[["company"],": la carta espera tu aprobación, ",["count"]," en total"],\
"{company}: работодатель просит ответить на вопросы, отклик не отправлен":[["company"],": la empresa hace preguntas, candidatura no enviada"],\
"{company}: резюме скрыто на hh.ru, отклик не отправлен":[["company"],": tu currículum está oculto en hh.ru, candidatura no enviada"],\
"{company}: сайт просит пройти проверку, отклик не отправлен":[["company"],": el sitio pide pasar una verificación, candidatura no enviada"],\
"{company}: сайт работодателя не подтвердил отклик, проверьте его":[["company"],": el sitio de la empresa no confirmó tu candidatura, compruébala"],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} ваших ответов для форм: {topics}":[["count","plural",{"one":["#"," candidatura espera"],"other":["#"," candidaturas esperan"]}]," sus respuestas para formularios: ",["topics"]],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} отправки: откройте приложение на компьютере":[["count","plural",{"one":["#"," candidatura espera"],"other":["#"," candidaturas esperan"]}]," su envío: abre la aplicación en tu ordenador"],\
"{count, plural, one {На # последний автоотклик} few {На # последних автоотклика} many {На # последних автооткликов} other {На # последних автоотклика}} пока нет ответа":[["count","plural",{"one":["Aún no hay respuesta a tu última ","#"," candidatura automática"],"other":["Aún no hay respuesta a tus últimas ","#"," candidaturas automáticas"]}]],\
"LinkedIn просит пройти проверку":["LinkedIn pide pasar una verificación"],\
"SMS об отклике":["SMS sobre la candidatura"],\
"Автоотклики доступны на тарифе Max":["Las candidaturas automáticas están disponibles en Max"],\
"Автоотклики ждут вашего согласия на отправку":["Las candidaturas automáticas esperan tu consentimiento para enviarse"],\
"Автоотклики этого месяца закончились":["Se agotaron las candidaturas automáticas de este mes"],\
"арбитраж":["arbitraje"],\
"возраст":["edad"],\
"Войдите в hh.ru, чтобы автоотклики продолжились":["Inicia sesión en hh.ru para continuar las candidaturas automáticas"],\
"Войдите в LinkedIn, чтобы автоотклики там продолжились":["Inicia sesión en LinkedIn para continuar allí las candidaturas automáticas"],\
"Выберите в LinkedIn английский язык, чтобы автоотклики там продолжились":["Cambia LinkedIn a inglés para continuar allí las candidaturas automáticas"],\
"Обновите приложение OpenQareer, чтобы автоотклики продолжились":["Actualiza la aplicación OpenQareer para continuar las candidaturas automáticas"],\
"Подтвердите резюме на hh.ru для автооткликов":["Confirma tu currículum de hh.ru para las candidaturas automáticas"],\
"правила компании":["normas de la empresa"],\
"проверка биографии":["verificación de antecedentes"],\
"Сайты работодателей":["Sitios de las empresas"],\
"Подтверждение сведений":["Confirmación de los datos"],\
"Согласие с условиями сайта":["Aceptación de las condiciones del sitio"],\
"Запись из приложения есть, {duration}.":["Hay una grabación de la aplicación, ",["duration"],"."],\
"Запись из файла есть, {duration}.":["Hay una grabación subida desde un archivo, ",["duration"],"."],\
"Вакансия на {platform}":["Ver la oferta en ",["platform"]],\
"Вакансия на сайте компании":["Ver la oferta en el sitio de la empresa"],\
"на {platform}":["en ",["platform"]],\
"на сайте компании":["en el sitio de la empresa"],\
"с {platform}":["desde ",["platform"]],\
"сайт компании":["sitio de la empresa"],\
"Хабр Карьера":["Habr Career"],\
"через {platform}":["a través de ",["platform"]],\
"через сайт компании":["a través del sitio de la empresa"],\
"Авто":["Auto"],\
"Архив":["Archivo"],\
"В работе":["En curso"],\
"Доставлен":["Entregada"],\
"Интервью назначено":["Entrevista programada"],\
"Интервью прошло":["Entrevista realizada"],\
"Написали знакомому":["Escribiste a un contacto"],\
"Написали рекрутёру":["Escribiste al reclutador"],\
"Не доставлен":["No entregada"],\
"Ответ работодателя":["La empresa respondió"],\
"отклик не отправлен":["candidatura no enviada"],\
"отклик отправлен":["candidatura enviada"],\
"отправка не подтверждена":["envío sin confirmar"],\
"Офферы":["Propuestas"],\
"Подтверждено согласие на обработку данных":["Consentimiento para el tratamiento de datos confirmado"],\
"Попросили представить":["Pediste una presentación"],\
"Приглашение на интервью":["Invitación a entrevista"],\
"Сайт компании":["Sitio de la empresa"],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} без ответа":[["count","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}]," sin respuesta"],\
"автоотклик":["candidatura automática"],\
"анкета в чате hh.ru":["formulario en el chat de hh.ru"],\
"без ответа":["sin respuesta"],\
"Без ответа":["Sin respuesta"],\
"Был оффер":["Tuvo una oferta de trabajo"],\
"Было интервью":["Tuvo una entrevista"],\
"в архиве":["archivada"],\
"в очереди с":["en cola desde"],\
"вакансия закрыта":["oferta cerrada"],\
"Вакансия закрыта, отклик не отправлен":["La oferta está cerrada, candidatura no enviada"],\
"Вакансия изменилась, отклик не отправлен":["La oferta ha cambiado, candidatura no enviada"],\
"Вакансия не найдена, отклик не отправлен":["No se encontró la oferta, candidatura no enviada"],\
"готовим":["preparando"],\
"доставлен":["entregada"],\
"Ждём компанию":["Esperando a la empresa"],\
"Ждём ответа":["Esperando respuesta"],\
"закрыта":["cerrada"],\
"Заполнить анкету":["Rellenar el formulario"],\
"интервью":["entrevista"],\
"интервью прошло":["entrevista realizada"],\
"Компания ответила":["La empresa respondió"],\
"Компания скрыта":["Empresa oculta"],\
"молчат {days} дн.":["sin resp.: ",["days"]," d"],\
"не доставлен":["no entregada"],\
"не отправлен":["no enviada"],\
"Не отправлен":["No enviada"],\
"Не удалось определить город вакансии, отклик не отправлен":["No se pudo determinar la ciudad de la oferta, candidatura no enviada"],\
"нужна анкета":["falta el formulario"],\
"ответ":["respuesta"],\
"ответили":["respondieron"],\
"Ответить до {until}":["Responder antes del ",["until"]],\
"Ответить на оффер":["Responder a la oferta de trabajo"],\
"Ответьте компании":["Responde a la empresa"],\
"Ответьте на оффер":["Responde a la oferta de trabajo"],\
"отказ":["rechazada"],\
"Отказ получен":["Recibiste un rechazo"],\
"Откликнуться можно только на сайте компании":["Solo se puede enviar la candidatura en la web de la empresa"],\
"отправлен":["enviada"],\
"Отправьте анкету":["Envía el formulario"],\
"Отправьте ещё раз":["Envíalo de nuevo"],\
"Отправьте на сайте компании":["Envíala en el sitio de la empresa"],\
"письмо одобрено":["carta aprobada"],\
"Письмо-напоминание готово":["El mensaje de recordatorio está listo"],\
"Подготовка готова":["La preparación está lista"],\
"Право на работу в этой стране не указано, отклик не отправлен":["No has indicado tu derecho a trabajar en este país, la candidatura no se ha enviado"],\
"приглашение":["invitación"],\
"причина не указана":["motivo no indicado"],\
"Проверьте и отправьте":["Revisa y envía"],\
"Проверьте новое резюме":["Revisa tu nuevo currículum"],\
"Уточните дату интервью":["Confirma la fecha de la entrevista"],\
"черновик сохранён":["borrador guardado"],\
"{count} из {total} откликов не завершены.":[["count"]," de ",["total"]," candidaturas siguen abiertas."],\
"{count} из {total} откликов ушли позже, чем через 10 дней после публикации.":[["count"]," de ",["total"]," candidaturas se enviaron más de 10 días después de publicarse la oferta."],\
"В {count} из {total, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансии}} верх вилки ниже ваших {floor}.":["En ",["count"]," de ",["total","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}],", el máximo del rango salarial está por debajo de tus ",["floor"],"."],\
"Обновить статусы":["Actualizar estados"],\
"Обновить статусы откликов":["Actualizar el estado de las candidaturas"],\
"Откликаться на свежие вакансии":["Postularte a ofertas recientes"],\
"Открыть вилки":["Ver rangos salariales"],\
"Показать свежие":["Mostrar ofertas recientes"],\
"с {date}":["desde el ",["date"]],\
"Сверить ожидания по деньгам с вилкой":["Comparar tus expectativas salariales con los rangos"],\
"Сколько хотите получать? Зарплата от не указана.":["¿Cuánto quieres ganar? No has indicado un salario mínimo."],\
"со {date}":["desde el ",["date"]],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, в профиле: {profileFact}.":[["count"]," de ",["total","plural",{"one":["#"," rechazo"],"other":["#"," rechazos"]}],": la oferta pide ",["requirement"]," y tu perfil indica ",["profileFact"],"."],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, подтверждения в профиле не нашли.":[["count"]," de ",["total","plural",{"one":["#"," rechazo"],"other":["#"," rechazos"]}],": la oferta pide ",["requirement"]," y no encontramos pruebas en tu perfil."],\
"{count} из {total, plural, one {# отклика} few {# откликов} many {# откликов} other {# отклика}} без ответа.":[["count"]," de ",["total","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," sin respuesta."],\
"{rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}} на {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["rejected","plural",{"one":["#"," rechazo"],"other":["#"," rechazos"]}]," de ",["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}}":[["total","plural",{"0":["Cero rechazos"],"1":["Un rechazo"],"2":["Dos rechazos"],"3":["Tres rechazos"],"4":["Cuatro rechazos"],"5":["Cinco rechazos"],"6":["Seis rechazos"],"7":["Siete rechazos"],"8":["Ocho rechazos"],"9":["Nueve rechazos"],"10":["Diez rechazos"],"one":["#"," rechazo"],"other":["#"," rechazos"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}} за месяц":[["total","plural",{"0":["Cero rechazos"],"1":["Un rechazo"],"2":["Dos rechazos"],"3":["Tres rechazos"],"4":["Cuatro rechazos"],"5":["Cinco rechazos"],"6":["Seis rechazos"],"7":["Siete rechazos"],"8":["Ocho rechazos"],"9":["Nueve rechazos"],"10":["Diez rechazos"],"one":["#"," rechazo"],"other":["#"," rechazos"]}]," en el último mes"],\
"Вероятно, не хватило: {requirement} (так в вакансии); в профиле: {profileFact}":["Probablemente faltó: ",["requirement"]," (según la oferta). En tu perfil figura: ",["profileFact"]],\
"Вероятно, не хватило: {requirement} (так в вакансии); подтверждения в профиле не нашли":["Probablemente faltó: ",["requirement"]," (según la oferta). No encontramos pruebas en tu perfil"],\
"Мало данных для вывода":["Hay pocos datos para sacar conclusiones"],\
"Отказы":["Rechazos"],\
"Подобрать вакансии без требования «{requirement}»":["Buscar ofertas que no pidan «",["requirement"],"»"],\
"Показать в резюме: {requirement}":["Mostrar en el currículum: ",["requirement"]],\
"Поправить резюме":["Corregir el currículum"],\
"Не получилось отменить. Повторите.":["No se pudo deshacer. Inténtalo de nuevo."],\
"Отказали":["Te rechazaron"],\
"Отклик в архиве":["Candidatura archivada"],\
"Отклик возвращён из архива":["Candidatura restaurada del archivo"],\
"Отмечено: вы напомнили о себе":["Marcado: recordatorio enviado"],\
"Отмечено: интервью":["Marcado: entrevista"],\
"Отмечено: ответили":["Marcado: respondieron"],\
"Отмечено: отказ":["Marcado: rechazo"],\
"Отмечено: оффер":["Marcado: oferta de trabajo"],\
"Пригласили на интервью":["Te invitaron a una entrevista"],\
"Прислали оффер":["Te enviaron una oferta de trabajo"],\
"Разделы карьеры":["Secciones de carrera"],\
"История разговоров":["Historial de conversaciones"],\
"Записи":["Entradas"],\
"Итоги":["Resultados"],\
"План 30-60-90":["Plan 30-60-90"],\
"Разделы дневника":["Secciones del diario"],\
"Журнал":["Registro de actividad"],\
"Лента":["Feed"],\
"Мой опыт":["Mi experiencia"],\
"Публикации":["Publicadas"],\
"Разделы профиля":["Secciones del perfil"],\
"Сводка":["Resumen"],\
"Уточнение профиля":["Preguntas sobre el perfil"],\
"Фото":["Foto"],\
"Что о вас в сети":["Tu huella digital"],\
"Воронка":["Embudo"],\
"Загрузка записи":["Subir una grabación"],\
"Подготовка к интервью":["Preparación de entrevistas"],\
"Разбор интервью":["Análisis de entrevistas"],\
"Разбор отказов":["Análisis de rechazos"],\
"Разбор откликов":["Análisis de candidaturas"],\
"Разделы откликов":["Secciones de candidaturas"],\
"Компании и люди":["Empresas y personas"],\
"Подборка":["Recomendadas"],\
"Разделы вакансий":["Secciones de ofertas"],\
"Сохранённые":["Guardadas"],\
"Ещё разделы":["Más secciones"],\
"новых":["nuevas"],\
"Что-то пошло не так":["Algo salió mal"],\
"Путь":["Ruta"],\
"{feature}: на тарифе {plan}":[["feature"],": disponible en el plan ",["plan"]],\
"Эта функция открывается на тарифе {plan} и выше.":["Esta función está disponible en el plan ",["plan"]," y superiores."],\
"Открыть «Сегодня»":["Abrir Hoy"],\
"Такой страницы нет":["Página no encontrada"],\
"OpenQareer, Сегодня":["OpenQareer, Hoy"],\
"Загрузить снова":["Subir de nuevo"],\
"Итог разбора скрыт. Факты остались в профиле":["Resultados ocultos. Los datos siguen en tu perfil"],\
"Показать":["Mostrar"],\
"account.initial":["A"],\
"Кабинет":["Espacio de trabajo"],\
"Назад к «Сегодня»":["Volver a Hoy"],\
"Общие компоненты":["Componentes compartidos"],\
"ИИ-консультант: открыть":["Abrir el coach de IA"],\
"ИИ-консультант: открыть. Есть предложение":["Abrir el coach de IA. Hay una sugerencia nueva"],\
"ИИ-консультант: свернуть":["Cerrar el coach de IA"],\
"Кто видит":["Quién puede verlo"],\
"Уведомления, есть важное":["Notificaciones, hay alguna importante"],\
"Уведомления, новых: {count}":["Notificaciones, ",["count"]," nuevas"],\
"Уведомления, новых: {count}, есть важное":["Notificaciones, ",["count"]," nuevas, hay alguna importante"],\
"Загрузка обновления":["Descarga de la actualización"],\
"Обновление приложения":["Actualización de la aplicación"],\
"nav.responses":["Enviadas"],\
"nav.today":["Hoy"],\
"Карьерный дневник":["Diario profesional"],\
"Назад к аккаунту":["Volver a Cuenta"],\
"Назад к вакансиям":["Volver a Empleos"],\
"Назад к дневнику":["Volver al diario"],\
"Назад к ИИ-консультанту":["Volver al coach de IA"],\
"Назад к карьере":["Volver a Carrera"],\
"Назад к откликам":["Volver a Candidaturas"],\
"Назад к профилю":["Volver al perfil"],\
"Назад к цифровому следу":["Volver a Huella digital"],\
"Назад: {label}":["Volver a ",["label"]],\
"Открываем ИИ-консультанта…":["Abriendo el coach de IA…"],\
"Доступна новая версия":["Nueva versión disponible"],\
"Доступна новая версия. Нажмите, чтобы загрузить":["Nueva versión disponible. Haz clic para descargarla"],\
"Доступно обновление":["Actualización disponible"],\
"Загружаем обновление · {percent} %":["Descargando la actualización · ",["percent"]," %"],\
"Загружается новая версия: {percent} %":["Descargando la nueva versión: ",["percent"]," %"],\
"Загружается: {percent} %":["Descargando: ",["percent"]," %"],\
"Загрузить":["Descargar"],\
"Не загрузилось — нажмите, чтобы повторить":["No se descargó. Haz clic para reintentar"],\
"Не удалось загрузить новую версию. Нажмите, чтобы повторить":["No se pudo descargar la nueva versión. Haz clic para reintentar"],\
"Не удалось загрузить обновление":["No se pudo descargar la actualización"],\
"Новая версия готова — применится при перезапуске":["Nueva versión lista: se aplicará al reiniciar"],\
"Новая версия готова и применится при перезапуске. Нажмите, чтобы перезапустить сейчас":["Nueva versión lista: se aplicará al reiniciar. Haz clic para reiniciar ahora"],\
"Обновление готово":["Actualización lista"],\
"Перезапустим, когда закончится отправка":["Reiniciaremos cuando termine el envío"],\
"Перезапустить без сохранения":["Reiniciar sin guardar"],\
"{who} · интервью {when}":[["who"]," · entrevista ",["when"]],\
"Ближайшее: {nearest}.":["Lo próximo: ",["nearest"],"."],\
"Ещё {waiting, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} вас":[["waiting","plural",{"one":["Otra candidatura te espera"],"other":["Otras ","#"," candidaturas te esperan"]}]],\
"Как прошло интервью по «{role}»?":["¿Cómo fue la entrevista para «",["role"],"»?"],\
"Как прошло интервью с {employer}?":["¿Cómo fue la entrevista con ",["employer"],"?"],\
"Открыть «Отклики»":["Abrir Candidaturas"],\
"Закрыть уведомление":["Descartar la notificación"],\
"Подготовиться":["Prepararme"],\
"Загружаем уведомления":["Cargando notificaciones"],\
"Новое.":["Nueva."],\
"Новых уведомлений нет":["No hay notificaciones nuevas"],\
"Отметить всё прочитанным":["Marcar todo como leído"],\
"Раньше":["Antes"],\
"Важно":["Importante"],\
"Важно: нужно ваше действие":["Importante: requiere tu atención"],\
"Показать ещё 20":["Mostrar 20 más"],\
"События откликов":["Novedades de candidaturas"],\
"В резюме город не указан.":["Tu currículum no indica ninguna ciudad."],\
"Другой город":["Otra ciudad"],\
"Не сохранилось. Нажмите ещё раз.":["No se guardó. Vuelve a pulsar."],\
"Условия поиска не загрузились.":["No se pudieron cargar tus preferencias de búsqueda."],\
"{count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":[["count","plural",{"one":["#"," competencia"],"other":["#"," competencias"]}]],\
"{places, plural, one {# место} few {# места} many {# мест} other {# места}}":[["places","plural",{"one":["#"," empleo"],"other":["#"," empleos"]}]],\
"Ваш опыт из резюме":["Tu experiencia según el currículum"],\
"Где ищете работу":["Dónde buscas trabajo"],\
"Где ищете работу: <b>{where}</b>":["Dónde buscas trabajo: <b>",["where"],"</b>"],\
"ещё {left}":[["left"]," más"],\
"Места работы":["Trayectoria laboral"],\
"Навыки и образование":["Competencias y formación"],\
"По нему найдём роли, где вы подходите лучше всего, с зарплатой и вакансиями.":["Con eso encontraremos los puestos que mejor te encajan, con salarios y ofertas."],\
"По нему нашли {count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}, где вы подходите лучше всего, с зарплатой и вакансиями.":["Con eso encontramos ",["count","plural",{"one":["#"," puesto"],"other":["#"," puestos"]}]," que mejor te encajan, con salarios y ofertas."],\
"Показать роли":["Ver puestos"],\
"Проверить опыт":["Revisar la experiencia"],\
"дальше":["siguiente"],\
"Итог появится здесь и в уведомлениях.":["El resultado aparecerá aquí y en las notificaciones."],\
"Можно уйти в любой раздел.":["Puedes ir a cualquier sección."],\
"Нашли {places}":["Encontramos ",["places"]],\
"Разбор идёт дольше обычного. Можно подождать или загрузить файл снова.":["Está tardando más de lo habitual. Puedes esperar o subir el archivo de nuevo."],\
"Читаем":["Leyendo"],\
"Читаем ваше резюме":["Leyendo tu currículum"],\
"Выбрать другой файл":["Elegir otro archivo"],\
"Выбрать цель":["Elegir un objetivo"],\
"Можно уже сейчас":["Lo que puedes hacer ya"],\
"Начнём с того, что вам нужно сейчас. Поменять можно в любой момент.":["Empecemos por lo que necesitas ahora. Puedes cambiarlo en cualquier momento."],\
"Не удалось сохранить цель. Попробуйте ещё раз.":["No se pudo guardar el objetivo. Inténtalo de nuevo."],\
"По нему покажем, кем вы можете работать и сколько за это платят.":["Con eso te mostraremos en qué podrías trabajar y cuánto se paga."],\
"Расскажите о своём опыте":["Cuéntanos tu experiencia"],\
"Спросить ИИ-консультанта":["Preguntar al coach de IA"],\
"Цель поиска":["Objetivo de la búsqueda"],\
"Что вы ищете":["Qué buscas"],\
"Что вы сейчас ищете?":["¿Qué buscas ahora mismo?"],\
"Не удалось сохранить ответ. Нажмите ещё раз.":["No se pudo guardar tu respuesta. Vuelve a pulsar."],\
"Отменить ответ":["Deshacer la respuesta"],\
"Почему мы так думаем":["Por qué lo pensamos"],\
"Предложение сменить статус":["Sugerencia para cambiar tu estado"],\
"Хорошо, оставляем «{statusTitle}»":["De acuerdo, dejamos «",["statusTitle"],"»"],\
"Не удалось вернуть прежний статус.":["No se pudo restablecer el estado anterior."],\
"Сменить":["Cambiar"],\
"Статус возвращён: {revertedTitle}":["Estado restablecido: ",["revertedTitle"]],\
"Статус сменён":["Estado cambiado"],\
"Статус: <b>{title}</b>":["Estado: <b>",["title"],"</b>"],\
"«Сегодня» не загрузилось.":["Hoy no se cargó."],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новые вакансии}}":[["count","plural",{"one":["#"," oferta nueva"],"other":["#"," ofertas nuevas"]}]],\
"Загружаем «Сегодня»":["Cargando Hoy"],\
"Не удалось загрузить «Сегодня».":["No se pudo cargar Hoy."],\
"{day} в {time}":[["day"]," a las ",["time"]],\
"{count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}}":[["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"Ближе всего — роль «{label}»":["Lo más cercano: el puesto «",["label"],"»"],\
"Вилка — по {sample} с указанной зарплатой. {label}.":["Rango basado en ",["sample"]," con salario indicado. ",["label"],"."],\
"Отклик не дошёл":["Tu candidatura no se entregó"],\
"Посмотреть находку":["Ver el hallazgo"],\
"{interviews, plural, one {# интервью} few {# интервью} many {# интервью} other {# интервью}}":[["interviews","plural",{"one":["#"," entrevista"],"other":["#"," entrevistas"]}]],\
"{offers, plural, one {# оффер} few {# оффера} many {# офферов} other {# оффера}}":[["offers","plural",{"one":["#"," oferta de trabajo"],"other":["#"," ofertas de trabajo"]}]],\
"С {date}: {count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":["Desde el ",["date"],": ",["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"Завтра":["Mañana"],\
"{unreadCount, plural, one {# новое} few {# новых} many {# новых} other {# новых}}":[["unreadCount","plural",{"one":["#"," nueva"],"other":["#"," nuevas"]}]],\
"Новых нет":["Nada nuevo"],\
"{count, plural, one {# подключение требует входа} few {# подключения требуют входа} many {# подключений требуют входа} other {# подключения требуют входа}}":[["count","plural",{"one":["#"," conexión necesita"],"other":["#"," conexiones necesitan"]}]," que inicies sesión"],\
"другое подключение":["otra conexión"],\
"Ответьте на вопросы":["Responde a las preguntas"],\
"Вилка <b>{wage}</b>":["Rango <b>",["wage"],"</b>"],\
"Есть":["Tienes"],\
"Загружаем вакансии":["Cargando ofertas"],\
"Искать эту роль":["Buscar este puesto"],\
"Не удалось загрузить вакансии.":["No se pudieron cargar las ofertas."],\
"Не удалось загрузить требования.":["No se pudieron cargar los requisitos."],\
"Не хватает":["Te falta"],\
"Подтвердить ещё {factsLeft, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}":["Confirmar ",["factsLeft","plural",{"one":["#"," dato más"],"other":["#"," datos más"]}]],\
"Подходящих вакансий нет":["No hay ofertas adecuadas"],\
"совпадение":["compatibilidad"],\
"Считаем требования":["Calculando requisitos"],\
"Загружаем дела на сегодня":["Cargando las tareas de hoy"],\
"На сегодня дел нет":["Hoy no hay tareas"],\
"Напишем, как только появятся новые вакансии по вашим ролям.":["Te avisaremos cuando haya ofertas nuevas para tus puestos."],\
"Не удалось загрузить дела на сегодня.":["No se pudieron cargar las tareas de hoy."],\
"Не удалось загрузить остальные дела.":["No se pudieron cargar el resto de tareas."],\
"Уточнить профиль":["Completar el perfil"],\
"Работа, знаю кем":["Trabajo, sé de qué"],\
"Работа, пока не знаю кем":["Trabajo, aún no sé de qué"],\
"Работаю, присматриваюсь к предложениям":["Trabajo y estoy abierto a ofertas"],\
"Работу, и знаю, кем хочу работать":["Un trabajo, y sé qué quiero hacer"],\
"Работу, но пока не знаю, кем":["Un trabajo, pero aún no sé de qué"],\
"Расту на текущей работе":["Crezco en mi trabajo actual"],\
"Смена профессии":["Cambio de profesión"],\
"Уже работаю, хочу расти":["Ya trabajo y quiero crecer"],\
"Хочу сменить профессию":["Quiero cambiar de profesión"],\
"{count} из {total, plural, one {# частого требования} few {# частых требований} many {# частых требований} other {# частых требований}} у вас уже есть":["Ya cumples ",["count"]," de ",["total","plural",{"one":["#"," requisito habitual"],"other":["#"," requisitos habituales"]}]],\
"{sampleSize, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["sampleSize","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"LinkedIn · черновик готов":["LinkedIn · borrador listo"],\
"Ближайшее: {place}, интервью {moment}.":["Lo próximo: ",["place"],", entrevista ",["moment"],"."],\
"Ваши отклики: {applied}":["Tus candidaturas: ",["applied"]],\
"Ещё {count, plural, one {# дело} few {# дела} many {# дел} other {# дела}}":[["count","plural",{"one":["#"," tarea más"],"other":["#"," tareas más"]}]],\
"Частые требования — из {sample} по роли «{roleTitle}».":["Requisitos habituales según ",["sample"]," para ",["roleTitle"],"."],\
"Не удалось загрузить уведомления.":["No se pudieron cargar las notificaciones."],\
"Не удалось отметить всё прочитанным.":["No se pudo marcar todo como leído."],\
"Не удалось отметить уведомление прочитанным.":["No se pudo marcar la notificación como leída."],\
"Все отклики":["Todas las candidaturas"],\
"Показано {shown} из {total} дел":["Mostrando ",["shown"]," de ",["total"]," tareas"],\
"Что ещё сделать сегодня":["Qué más hacer hoy"],\
"Скрыто":["Oculta"],\
"«{company}» прислала оффер":[["company"]," envió una oferta de trabajo"],\
"Ближайшее интервью {day}, «{who}»":["Próxima entrevista ",["day"],", ",["who"]],\
"Как прошло интервью с «{employer}»?":["¿Cómo fue la entrevista con ",["employer"],"?"],\
"Отклик в «{employer}» не дошёл.":["Tu candidatura a ",["employer"]," no se entregó."],\
"Отклик на «{role}» не дошёл.":["Tu candidatura a ",["role"]," no se entregó."],\
"Открыть оффер":["Abrir la oferta de trabajo"],\
"Разберём ответы и подготовим письмо после встречи.":["Después de la entrevista analizaremos tus respuestas y redactaremos un mensaje de seguimiento."],\
"Сравните условия с вашими ожиданиями и другими офферами.":["Compara las condiciones con tus expectativas y con otras ofertas de trabajo."],\
"Выбрать новую роль":["Elegir un puesto nuevo"],\
"Какую должность хотите через год?":["¿Qué cargo quieres dentro de un año?"],\
"Какую роль ищете?":["¿Qué puesto buscas?"],\
"Куда хотите перейти?":["¿A qué quieres pasar?"],\
"Например, операционный директор":["Por ejemplo, director de operaciones"],\
"Например, продакт-менеджер":["Por ejemplo, product manager"],\
"Нашли {found} по вашему опыту.":["Encontramos ",["found"]," según tu experiencia."],\
"По вашему опыту нашли {found} с зарплатой и числом вакансий.":["Según tu experiencia encontramos ",["found"]," con salario y número de ofertas."],\
"По вашему опыту подберём роли с зарплатой и числом вакансий.":["Según tu experiencia buscaremos puestos con salario y número de ofertas."],\
"Покажем вакансии по ней и зарплату в вашем городе.":["Te mostraremos ofertas para él y cuánto se paga en tu ciudad."],\
"Покажем, что из опыта уже подходит и чего не хватает. Подберём вакансии в промежуточной роли.":["Te mostraremos qué de tu experiencia ya encaja y qué te falta, y buscaremos ofertas en un puesto intermedio."],\
"Показать {total, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":["Mostrar ",["total","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"Показать вакансии":["Mostrar ofertas"],\
"Помочь выбрать":["Ayúdame a elegir"],\
"Посмотрите, кем вы можете работать":["Mira en qué podrías trabajar"],\
"Поставить цель":["Fijar un objetivo"],\
"Сравним с вашей ролью и соберём план на 90 дней в «Дневнике».":["Lo compararemos con tu puesto y armaremos un plan a 90 días en tu Diario."],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"{count} без ответа дольше двух недель":[["count"]," sin respuesta desde hace más de dos semanas"],\
"Без ответа {silent} · можно напомнить {remind}":["Sin respuesta ",["silent"]," · puede insistir en ",["remind"]],\
"В архив {count}":["Archivar ",["count"]],\
"В архиве {count}":["En el archivo: ",["count"]],\
"Можно напомнить о себе: {company}":["Puede escribir de nuevo a ",["company"]],\
"Строка скрыта":["Línea oculta"],\
"Сменим статус на «{status}» и покажем подборку.":["Cambiaremos tu estado a «",["status"],"» y te mostraremos tus ofertas recomendadas."],\
"Статус возвращён: «{title}»":["Estado restablecido: ",["title"]],\
"Статус: «{title}»":["Estado: ",["title"]],\
"Все {count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":["Todas las ",["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"Напишем, когда появятся. Можно расширить условия поиска.":["Te escribiremos cuando aparezcan. Puedes ampliar tus preferencias de búsqueda."],\
"Новые вакансии по вашим ролям":["Ofertas nuevas para tus puestos"],\
"{subject}, с {day}":[["subject"],", desde el ",["day"]],\
"День {day} из {total}":["Día ",["day"]," de ",["total"]],\
"Записано в профиль":["Guardado en tu perfil"],\
"Записать в профиль":["Guardar en el perfil"],\
"Запишем результат в профиль":["Guardemos un resultado en tu perfil"],\
"Например: запустили еженедельный релиз":["Por ejemplo: lanzamos una versión semanal"],\
"Не записалось, попробуйте ещё раз":["No se guardó. Inténtalo de nuevo"],\
"План к цели «{goal}»":["Plan para tu objetivo: ",["goal"]],\
"Подготовить":["Preparar"],\
"{title} готов":[["title"]," está lista"],\
"{title} почти готов":[["title"]," casi está lista"],\
"Отклик в «{company}»":["Candidatura a ",["company"]],\
"Отклик на «{role}»":["Candidatura a ",["role"]],\
"Письмо и резюме готовы к проверке":["La carta de presentación y el currículum están listos para revisar"],\
"Письмо и резюме одобрены":["Carta de presentación y currículum aprobados"],\
"Письмо и резюме одобрены.":["Carta de presentación y currículum aprobados."],\
"Письмо и резюме собраны под вакансию. Проверьте их и откликнитесь.":["La carta de presentación y el currículum están adaptados a la oferta. Revísalos y envía tu candidatura."],\
"Пост «{title}»":["Publicación: ",["title"]],\
"Пост {title}":["Publicación ",["title"]],\
"Проверить и откликнуться":["Revisar y enviar"],\
"Черновик готов":["Borrador listo"],\
"{company}, с {day}":[["company"],", desde el ",["day"]],\
"День <n>{day}</n> из <n>{total}</n>":["Día <n>",["day"],"</n> de <n>",["total"],"</n>"],\
"Загружаем план":["Cargando el plan"],\
"Например: запустила еженедельный релиз":["Por ejemplo: lancé una versión semanal"],\
"Не удалось загрузить план.":["No se pudo cargar el plan."],\
"Все связи":["Todos los contactos"],\
"Знакомые в компании":["Personas que conoces en la empresa"],\
"Знакомые в компании · {count}":["Personas que conoces en la empresa · ",["count"]],\
"Откликнулся":["Candidatura enviada"],\
"Вакансия не найдена":["Oferta no encontrada"],\
"Загружаем вакансию…":["Cargando la oferta…"],\
"Не удалось загрузить вакансию":["No se pudo cargar la oferta"],\
"{city} и ещё {others}":[["city"]," y ",["others"]," más"],\
"{count, plural, one {# город} few {# города} many {# городов} other {# города}}":[["count","plural",{"one":["#"," ciudad"],"other":["#"," ciudades"]}]],\
"Город вакансии":["Ciudad de la oferta"],\
"<n>{count}</n> {count, plural, one {знакомый} other {знакомых}}":["<n>",["count"],"</n> ",["count","plural",{"one":["persona que conoces"],"other":["personas que conoces"]}]],\
"Ещё <n>{count}</n> {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":["<n>",["count"],"</n> ",["count","plural",{"one":["oferta"],"other":["ofertas"]}]," más"],\
"Карточка компании":["Ficha de la empresa"],\
"Откликнуться напрямую":["Postularme directamente"],\
"Вывод ИИ-консультанта":["Veredicto del coach de IA"],\
"Деньги · {big}":["Salario · ",["big"]],\
"Написать {toName}":["Escribir a ",["toName"]],\
"О компании и люди":["Sobre la empresa y su gente"],\
"Открыть: вакансия":["Abrir: oferta"],\
"Загрузите резюме — посчитаем совпадение.":["Sube tu currículum para calcular la compatibilidad."],\
"Мало требований для расчёта":["Hay muy pocos requisitos para calcular"],\
"Не удалось посчитать совпадение":["No se pudo calcular la compatibilidad"],\
"Нет профиля":["Sin perfil"],\
"Совпадение {percent} %":[["percent"]," % de compatibilidad"],\
"Совпадение <n>{percent} %</n>":["Compatibilidad <n>",["percent"]," %</n>"],\
"Считаем совпадение…":["Calculando tu compatibilidad…"],\
"Текст вакансии скрыт":["La descripción de la oferta está oculta"],\
"Почему {percent} %":["Por qué ",["percent"]," %"],\
"только {area}":["solo ",["area"]],\
"{circle, plural, =1 {1-й круг} other {#-й круг}}":[["circle","plural",{"1":["1.er grado"],"2":["2.º grado"],"3":["3.er grado"],"one":["grado ","#"],"other":["grado ","#"]}]],\
"Вакансии и люди компании":["Ofertas y personas de la empresa"],\
"Кто нанимает":["Quién contrata"],\
"Кто нанимает в {name}":["Quién contrata en ",["name"]],\
" · есть пропуски":[" · con carencias"],\
" · подходит":[" · encaja"],\
"Общее резюме, PDF":["Currículum general, PDF"],\
"Резюме hh.ru «{hhTitle}»{value}":["Currículum de hh.ru «",["hhTitle"],"»",["value"]],\
"Резюме hh.ru не выбрано":["No hay currículum de hh.ru seleccionado"],\
"ваши ожидания":["tus expectativas"],\
"Ваши ожидания внутри вилки":["Tus expectativas están dentro del rango"],\
"Ваши ожидания внутри оценки рынка":["Tus expectativas están dentro de la estimación del mercado"],\
"Ваши ожидания выше вилки":["Tus expectativas están por encima del rango"],\
"Ваши ожидания выше оценки рынка":["Tus expectativas están por encima de la estimación del mercado"],\
"Ваши ожидания ниже вилки":["Tus expectativas están por debajo del rango"],\
"Ваши ожидания ниже оценки рынка":["Tus expectativas están por debajo de la estimación del mercado"],\
"вилка":["rango salarial"],\
"Откуда это число":["De dónde sale esta cifra"],\
"рынок":["mercado"],\
"Загружаем вакансию":["Cargando la oferta"],\
"Не удалось открыть вакансию":["No se pudo abrir la oferta"],\
"Открыть на сайте":["Abrir en el sitio"],\
"Сравнение с одной вакансией — не оценка рынка":["Es una comparación con una sola oferta, no una estimación del mercado"],\
"Будет плюсом":["Se valora"],\
"Проверить: {text}":["Comprobar: ",["text"]],\
"Не удалось загрузить текст":["No se pudo cargar la descripción"],\
"Читаем текст вакансии":["Leyendo la descripción de la oferta"],\
"Как откликнуться":["Cómo postularte"],\
"Написать: {name}":["Escribir a ",["name"]],\
"Участник сети":["Miembro de la red"],\
"{matched} из {total} требований есть в профиле":["tu perfil cubre ",["matched"]," de ",["total"]," requisitos"],\
"{opening}: {count}, включая «{text}».":[["opening"],": ",["count"],", incluido «",["text"],"»."],\
"{opening}: {count}, самое сильное — «{text}».":[["opening"],": ",["count"],". Tu coincidencia más fuerte es «",["text"],"»."],\
"{opening}: {count}.":[["opening"],": ",["count"],"."],\
"Можно откликаться с оговоркой":["Puedes postularte, con una reserva"],\
"Скорее не стоит":["Probablemente no merezca la pena"],\
"Спросят про «{text}» — в профиле это есть частично, подготовьте пример.":["Te preguntarán por «",["text"],"». Tu perfil lo cubre en parte, así que prepara un ejemplo."],\
"Спросят про «{text}» — в профиле этого нет, готовьте честный ответ.":["Te preguntarán por «",["text"],"». No aparece en tu perfil, así que prepara una respuesta sincera."],\
"Стоит откликаться":["Merece la pena postularse"],\
"Сначала проверьте страну: удалённо только из {labels}, Россия в тексте не названа.":["Comprueba primero el país: remoto solo desde ",["labels"],", no se menciona Rusia."],\
"{circle, plural, =1 {1 круг} other {# круг}}":[["circle","plural",{"1":["1.er grado"],"2":["2.º grado"],"3":["3.er grado"],"one":["grado ","#"],"other":["grado ","#"]}]],\
"Мои связи в компании · {named}":["Mis contactos en la empresa · ",["named"]],\
"Рекрутер этой вакансии":["Reclutador de esta oferta"],\
"Не удалось загрузить вакансию.":["No se pudo cargar la oferta."],\
"Опубликована {date}":["Publicada el ",["date"]],\
"Похожие есть в подборке.":["Hay otras parecidas en tus ofertas recomendadas."],\
"Не удалось открыть вакансию.":["No se pudo abrir la oferta."],\
"Сравнение с одной вакансией":["Comparación con una sola oferta"],\
"Это не оценка рынка: процент считаем только по этому тексту.":["No es una estimación del mercado: el porcentaje se calcula solo con este texto."],\
"Загрузите резюме, и посчитаем совпадение с этой вакансией.":["Sube tu currículum para ver cuánto encajas con esta oferta."],\
"Можно, с оговоркой":["Posible, con una reserva"],\
"Не удалось посчитать совпадение.":["No se pudo calcular la compatibilidad."],\
"Новые расчёты появятся {day}.":["Los nuevos cálculos estarán disponibles el ",["day"],"."],\
"Новые расчёты появятся в следующем месяце.":["Los nuevos cálculos estarán disponibles el mes que viene."],\
"Появится через минуту":["Listo en un minuto"],\
"Расчёты на месяц закончились":["Te quedaste sin cálculos este mes"],\
"Совет ИИ-консультанта":["Consejo del coach de IA"],\
"Считаем совпадение":["Calculando tu compatibilidad"],\
"Да, расскажу":["Sí, te cuento"],\
"Есть у вас такой опыт: «{text}»?":["¿Tienes esta experiencia: «",["text"],"»?"],\
"Откликнулись":["Candidatura enviada"],\
"Откликнулись {date}":["Candidatura enviada el ",["date"]],\
"Сохранить вакансию":["Guardar oferta"],\
"Удалённо · только из ЕС":["Remoto · solo desde la UE"],\
"эта вакансия":["esta oferta"],\
"Эта вакансия":["Esta oferta"],\
"Ещё: не подходит, скрыть, поделиться":["Más: no encaja, ocultar, compartir"],\
"Не удалось скопировать ссылку":["No se pudo copiar el enlace"],\
"Поделиться":["Compartir"],\
"Скрыта из подборки":["Oculta de tus ofertas recomendadas"],\
"Ссылка скопирована":["Enlace copiado"],\
"vacancyText.hide":["Ocultar"],\
"Не удалось загрузить текст.":["No se pudo cargar la descripción."],\
"нет в опыте":["no está en tu experiencia"],\
"Работодатель показывает его только после отклика.":["La empresa solo la muestra después de que te postules."],\
"{matched} из {total, plural, one {# требования} other {# требований}} есть в вашем опыте":["Tu experiencia cubre ",["matched"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"{opening}: сильнее всего совпадает «{text}».":[["opening"],". Tu coincidencia más fuerte es «",["text"],"»."],\
"В вакансии {count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}.":["La oferta tiene ",["count","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}],"."],\
"Есть: {fact}":["Lo tienes: ",["fact"]],\
"Не всё есть в опыте: «{text}». Напишите в письме, как быстро осваивали новое.":["Tu experiencia no cubre «",["text"],"». En la carta de presentación muestra con qué rapidez has aprendido cosas nuevas."],\
"Неизвестно":["Desconocido"],\
"Нет в опыте":["No está en tu experiencia"],\
"Пожелания «будет плюсом» процент не снижают.":["Los requisitos que «se valoran» no bajan el porcentaje."],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total} дают {percent} %.":["El porcentaje muestra cuántos requisitos de la oferta cubre tu experiencia: ",["matched"]," de ",["total"]," dan ",["percent"]," %."],\
"Спросят про «{text}».":["Te preguntarán por «",["text"],"»."],\
"Сравните текст с опытом сами.":["Compara tú mismo la descripción con tu experiencia."],\
"Частично":["En parte"],\
"Частично: {fact}":["En parte: ",["fact"]],\
"Частичное совпадение считаем за половину.":["Una coincidencia parcial cuenta como la mitad."],\
"{amount} {sign}":[["amount"]," ",["sign"]],\
"{amount} ₽":[["amount"]," ₽"],\
"{amount} тыс. ₽":[["amount"]," k ₽"],\
"{money} в месяц по курсу ЦБ на {day}":[["money"]," al mes al tipo de cambio del ",["day"]],\
"{money} по курсу ЦБ на {day}":[["money"]," al tipo de cambio del ",["day"]],\
"Ваши ожидания выше: здесь платят до {sum}.":["Tus expectativas son más altas: aquí pagan hasta ",["sum"],"."],\
"Ваши ожидания: от {amount}":["Tus expectativas: desde ",["amount"]],\
"до вычета налога":["antes de impuestos"],\
"Можно просить от {sum}.":["Puedes pedir ",["sum"]," o más."],\
"на руки":["neto"],\
"Рынок роли в {city}: {range}":["Mercado del puesto en ",["city"],": ",["range"]],\
"Рынок роли: {range}":["Mercado del puesto: ",["range"]],\
"Работодатель снял её {day}.":["La empresa la retiró el ",["day"],"."],\
"Работодатель снял её.":["La empresa la retiró."],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}} в этом месяце":["Te ",["left","plural",{"one":["queda ","#"," candidatura"],"other":["quedan ","#"," candidaturas"]}]," este mes"],\
"На тарифе выше откликов больше.":["Un plan superior te da más candidaturas."],\
"Новые появятся {day}.":["Tendrás nuevas el ",["day"],"."],\
"Сначала проверьте страну: работодатель нанимает только жителей ЕС":["Comprueba primero el país: la empresa solo contrata a residentes de la UE"],\
"Сначала проверьте страну. Работодатель нанимает только здесь: {countries}.":["Comprueba primero el país. La empresa solo contrata aquí: ",["countries"],"."],\
"Письмо готово":["La carta de presentación está lista"],\
"резюме «{resumeTitle}»":["currículum «",["resumeTitle"],"»"],\
"резюме «{resumeTitle}» подходит":["el currículum «",["resumeTitle"],"» encaja bien"],\
"резюме «{resumeTitle}», есть пропуски":["currículum «",["resumeTitle"],"», con carencias"],\
"резюме hh.ru не выбрано":["no hay currículum de hh.ru seleccionado"],\
"Через ваш hh.ru":["A través de tu hh.ru"],\
"{count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}":[["count","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"желательно":["deseable"],\
"неизвестно":["desconocido"],\
"нет в профиле":["no está en tu perfil"],\
"следует из опыта: {impliedRole}":["se deduce de tu experiencia: ",["impliedRole"]],\
"Требования · {count}":["Requisitos · ",["count"]],\
"Требования: {matched} из {total} есть в профиле":["Requisitos: ",["matched"]," de ",["total"]," están en tu perfil"],\
"частично · {quote}":["en parte · ",["quote"]],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} с зарплатой":[["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]," con salario indicado"],\
"в вакансии":["en la oferta"],\
"в вакансии {money}, курс ЦБ на {day}":[["money"]," en la oferta, tipo de cambio del ",["day"]],\
"Ваши ожидания — {value}":["Tus expectativas: ",["value"]],\
"рынка по роли нет":["sin datos de mercado del puesto"],\
"Рынка по этой роли нет: мало вакансий с зарплатой.":["No hay datos de mercado para este puesto: pocas ofertas indican salario."],\
"рынок {range}":["mercado ",["range"]],\
"Рынок по роли {range}":["Mercado de este puesto: ",["range"]],\
"Шкала: {head}":["Escala: ",["head"]],\
"Шкала: {head}; ваши ожидания {mine} отмечены":["Escala: ",["head"],"; se marcan tus expectativas de ",["mine"]],\
"Шкала: {head}; вилка вакансии и ваши ожидания {mine} отмечены":["Escala: ",["head"],"; se marcan el rango de la oferta y tus expectativas de ",["mine"]],\
"Шкала: {head}; вилка вакансии отмечена":["Escala: ",["head"],"; se marca el rango de la oferta"],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}}":[["left","plural",{"one":["Queda ","#"," candidatura"],"other":["Quedan ","#"," candidaturas"]}]],\
"hh.ru — письмо и ваше резюме":["hh.ru: carta de presentación y tu currículum"],\
"Откликнуться на hh.ru":["Postularme en hh.ru"],\
"Открыть вакансию на {name}":["Abrir la oferta en ",["name"]],\
"Открыть на {name}":["Abrir en ",["name"]],\
"Пост в Telegram":["Publicación en Telegram"],\
"Сайт компании — анкета из {count, plural, one {# вопроса} other {# вопросов}}":["Sitio de la empresa: formulario con ",["count","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}]],\
"Через знакомого — {name}":["A través de un conocido: ",["name"]],\
"Через знакомого: {name}":["A través de un conocido: ",["name"]],\
"{cities}, ещё {rest}":[["cities"]," y ",["rest"]," más"],\
"{sum} в час":[["sum"]," por hora"],\
"В вакансии {original}; {rates}":["Indicado en la oferta como ",["original"],"; ",["rates"]],\
"В валюте оценки {original}; {rates}":["Estimado en ",["original"],"; ",["rates"]],\
"курс ЦБ на {date}":["tipo de cambio del ",["date"]],\
"курс ЦБ на {date}: {pairs}":["tipo de cambio del ",["date"],": ",["pairs"]],\
"сильное":["fuerte"],\
"слабое":["débil"],\
"Удалённо · везде":["Remoto · desde cualquier lugar"],\
"хорошее":["buena"],\
"частичное":["parcial"],\
"Вилка {caption}":["Rango ",["caption"]],\
"Знакомый: {friend}":["Conoces a: ",["friend"]],\
"Открыть полностью":["Abrir la oferta completa"],\
"Сводка: {canonicalTitle} · {company}":["Resumen: ",["canonicalTitle"]," · ",["company"]],\
"Требования из текста вакансии сверены с опытом в профиле: есть в профиле — целиком, частично — наполовину.":["Comparamos los requisitos del texto de la oferta con la experiencia de tu perfil. Lo que tienes cuenta por completo y las coincidencias parciales cuentan como la mitad."],\
"Зарплата от — в условиях поиска":["El salario mínimo está en tus preferencias de búsqueda"],\
"локации":["ubicaciones"],\
"Найти: {label}":["Buscar: ",["label"]],\
"Остальные":["Otros"],\
"роли":["puestos"],\
"Частые":["Habituales"],\
" · по возрастанию":[" · de menor a mayor"],\
" · по убыванию":[" · de mayor a menor"],\
"Дата · {date}":["Fecha · ",["date"]],\
"Локации · {count}":["Ubicaciones · ",["count"]],\
"Показать {shown, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":["Mostrar ",["shown","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"Показать {shown}":["Mostrar ",["shown"]],\
"Роли · {count}":["Puestos · ",["count"]],\
"Сбросить фильтры":["Restablecer filtros"],\
"Формат · {count}":["Modalidad · ",["count"]],\
"+ ещё {rest}":["+ ",["rest"]," más"],\
"Все фильтры":["Todos los filtros"],\
"Фильтры вакансий":["Filtros de ofertas"],\
"Фильтры: {kind}":["Filtros: ",["kind"]],\
"Показать скрытые":["Mostrar ocultas"],\
"Вернуть в подборку":["Devolver a recomendadas"],\
"Возвращаем…":["Devolviendo…"],\
"Действия: {name}":["Acciones: ",["name"]],\
"Скопировать ссылку":["Copiar enlace"],\
"У вакансии нет ссылки":["Esta oferta no tiene enlace"],\
"Ещё действия":["Más acciones"],\
"Загружаем скрытые…":["Cargando ofertas ocultas…"],\
"Почему скрыто: {name}":["Por qué está oculta: ",["name"]],\
"скрыто":["oculta"],\
"Скрытые вакансии":["Ofertas ocultas"],\
"Скрытые вакансии не загрузились":["Las ofertas ocultas no se cargaron"],\
"Скрытых вакансий нет":["No hay ofertas ocultas"],\
"Вакансии по опыту показаны без процента":["Las ofertas según tu experiencia se muestran sin porcentaje"],\
"Выберите роль, и посчитаем совпадение":["Elige un puesto para ver la compatibilidad"],\
"Загружаем подборку…":["Cargando tus ofertas recomendadas…"],\
"Опыта в профиле нет":["No hay experiencia en tu perfil"],\
"Отметки «сохранено» и «откликнулись» не загрузились.":["Las marcas de guardada y candidatura enviada no se cargaron."],\
"Отметки «сохранено» и «откликнулся» не загрузились":["Las marcas de guardada y candidatura enviada no se cargaron"],\
"По фильтрам ничего":["Ninguna oferta con estos filtros"],\
"Подборка не обновилась":["Tus ofertas recomendadas no se actualizaron"],\
"Подборка не отсортировалась":["Tus ofertas recomendadas no se ordenaron"],\
"Профиль пуст":["Tu perfil está vacío"],\
"Снять условие":["Quitar este filtro"],\
"Напишем, когда появятся новые.":["Te avisaremos cuando aparezcan nuevas."],\
"нет профиля":["aún sin perfil"],\
"Сортируем подборку…":["Ordenando tus ofertas recomendadas…"],\
"Требования из текста вакансии · {count}":["Requisitos de la descripción de la oferta · ",["count"]],\
"Вы добавили":["Añadida por ti"],\
"Действия: {title}":["Acciones: ",["title"]],\
"Сравнение с одной вакансией, не оценка рынка":["Comparación con una sola oferta, no con el mercado"],\
"{matched} из {total}<h> требований есть в профиле</h>":[["matched"]," de ",["total"],"<h> requisitos están en tu perfil</h>"],\
"ваша вакансия, видна только вам":["tu oferta, solo la ves tú"],\
"Ваша вакансия: {title}":["Tu oferta: ",["title"]],\
"ваша<h>, видна только вам</h>":["tuya<h>, solo la ves tú</h>"],\
"Видна только вам":["Solo la ves tú"],\
"всего {total} треб.":[["total"]," req. en total"],\
"Ещё действия: {ownName}":["Más acciones: ",["ownName"]],\
"мало требований":["pocos requisitos"],\
"по {total} треб.":["de ",["total"]," req."],\
"Раскрыть":["Desplegar"],\
"совпадение, {tier}":["compatibilidad, ",["tier"]],\
"считаем":["calculando"],\
"считаем…":["calculando…"],\
"Убрать из сохранённых":["Quitar de guardadas"],\
"Удалить: {title}":["Eliminar: ",["title"]],\
"Вставить текст":["Pegar el texto"],\
"Закрыть: своя вакансия":["Cerrar: tu propia oferta"],\
"На странице нет текста вакансии":["La página no tiene descripción de la oferta"],\
"Проверить свою вакансию":["Revisar tu propia oferta"],\
"Своих вакансий уже {max} — это предел":["Has llegado al límite de ",["max"]," ofertas propias"],\
"Своя вакансия":["Tu propia oferta"],\
"Ссылка или текст вакансии":["Enlace o texto de la oferta"],\
"Страница не открылась":["La página no se abrió"],\
"Читаем вакансию…":["Leyendo la oferta…"],\
"Этот сайт не разрешает читать страницу":["Este sitio no permite leer la página"],\
"новые":["más recientes"],\
"по столбцу «{column}»":["por la columna «",["column"],"»"],\
"с большей зарплатой":["con mejor salario"],\
"с большим совпадением":["más compatibles"],\
"В подборке одна роль":["Tus ofertas recomendadas cubren un puesto"],\
"Все роли на {upgrade}":["Todos los puestos en ",["upgrade"]],\
"Выбрано {selected} из {max} ролей":[["selected"]," de ",["max"]," puestos seleccionados"],\
"Другие роли на {upgrade}":["Otros puestos en ",["upgrade"]],\
"На Free роль можно менять раз в месяц":["Con Free puedes cambiar de puesto una vez al mes"],\
"Сменить роль можно {day}":["Podrás cambiar de puesto el ",["day"]],\
"дд.мм":["dd.mm"],\
"Когда откликнулись, дд.мм":["Fecha de candidatura, dd.mm"],\
"Мало денег":["Salario demasiado bajo"],\
"Назад к действиям":["Volver a las acciones"],\
"Не та компания":["Otra empresa"],\
"Не те условия":["Otras condiciones"],\
"Нет такой даты":["Esa fecha no existe"],\
"Отметить":["Marcar"],\
"Скрываем…":["Ocultando…"],\
"Скрыть вакансию":["Ocultar oferta"],\
"Уже неактуально":["Ya no está vigente"],\
"Уже откликнулись":["Ya me postulé"],\
"Закрытые сохранённые вакансии":["Ofertas guardadas ya cerradas"],\
"{count, plural, one {сохранённая вакансия} few {сохранённые вакансии} many {сохранённых вакансий} other {сохранённые вакансии}}":[["count","plural",{"one":["oferta guardada"],"other":["ofertas guardadas"]}]],\
"Загружаем сохранённые вакансии":["Cargando ofertas guardadas"],\
"Не удалось удалить. Попробуйте ещё раз.":["No se pudo eliminar. Inténtalo de nuevo."],\
"Перейти в подборку":["Ir a recomendadas"],\
"Сохранённые вакансии":["Ofertas guardadas"],\
"Сохранённые вакансии не загрузились":["Las ofertas guardadas no se cargaron"],\
"Сохранённых вакансий нет":["Sin ofertas guardadas"],\
"Сохраните вакансию закладкой в подборке, и она появится здесь":["Guarda una oferta con el marcador en tus ofertas recomendadas y aparecerá aquí"],\
"Проверить {count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":["Comprobar ",["count","plural",{"one":["#"," competencia"],"other":["#"," competencias"]}]],\
"Не скрыто вакансий: {failed}":["Ofertas sin ocultar: ",["failed"]],\
"Не удалось разобрать подборку":["No se pudieron analizar tus ofertas recomendadas"],\
"Подборка слабо совпадает · подходит <n>{keep}</n> из <n>{total}</n>":["Estas ofertas encajan poco · encajan <n>",["keep"],"</n> de <n>",["total"],"</n>"],\
"Разбираем <n>{total}</n> {total, plural, one {вакансию} few {вакансии} many {вакансий} other {вакансии}}…":["Analizando <n>",["total"],"</n> ",["total","plural",{"one":["oferta"],"other":["ofertas"]}],"…"],\
"Разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Se analizaron las primeras <n>",["total"],"</n> de <n>",["pool"],"</n> ",["pool","plural",{"one":["oferta"],"other":["ofertas"]}]],\
"Скрывать нечего: вакансия подходит":["Nada que ocultar: la oferta encaja"],\
"Скрывать нечего: все <n>{total}</n> {total, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} подходят":["Nada que ocultar: <n>",["total"],"</n> ",["total","plural",{"one":["oferta encaja"],"other":["ofertas encajan"]}]],\
"Скрывать нечего: разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Nada que ocultar: se analizaron las primeras <n>",["total"],"</n> de <n>",["pool"],"</n> ",["pool","plural",{"one":["oferta"],"other":["ofertas"]}]],\
"Скрыть выбранные · <n>{count}</n>":["Ocultar seleccionadas · <n>",["count"],"</n>"],\
"Вы откликнулись":["Te postulaste"],\
"Выберите роль":["Elige un puesto"],\
"Ещё: не подходит, скрыть, поделиться. {name}":["Más: no encaja, ocultar, compartir. ",["name"]],\
"Скрыть: {name}":["Ocultar: ",["name"]],\
"Вакансии: таблица с сортировкой по столбцам":["Ofertas: tabla con columnas ordenables"],\
"Город и формат":["Ciudad y modalidad"],\
"Действия":["Acciones"],\
"Как пересчитаны деньги":["Cómo se convierten los salarios"],\
"сортировать":["ordenar"],\
"{line}. Можно просить от {from}":[["line"],". Puedes pedir ",["from"]],\
"{text}, вы просите от {floor}":[["text"],", quieres ",["floor"]," o más"],\
"В компании из «Мои связи»: <b>{name}</b>":["En la empresa, de Mis contactos: <b>",["name"],"</b>"],\
"В компании из «Мои связи»: <b>{name}</b> и ещё {rest}":["En la empresa, de Mis contactos: <b>",["name"],"</b> y ",["rest"]," más"],\
"Деньги:":["Salario:"],\
"Задачи:":["Tareas:"],\
"Не хватает: {skills}.":["Falta: ",["skills"],"."],\
"Требования:":["Requisitos:"],\
"Без откликов":["Sin candidatura"],\
"в России":["en Rusia"],\
"Где: {where}":["Dónde: ",["where"]],\
"Дата: {dateLabel}":["Fecha: ",["dateLabel"]],\
"За неделю":["Última semana"],\
"за рубежом":["en el extranjero"],\
"От {thousands} тыс. {sign}":["Desde ",["thousands"]," k ",["sign"]],\
"с переездом":["con reubicación"],\
"Убрать: {drop}":["Quitar: ",["drop"]],\
"удалённо из любой страны":["remoto desde cualquier país"],\
"удалённо из России":["remoto desde Rusia"],\
"Формат: {formats}":["Modalidad: ",["formats"]],\
"{total, plural, one {Все # вакансия} few {Все # вакансии} many {Все # вакансий} other {Все # вакансии}}":[["total","plural",{"one":["#"," oferta en total"],"other":["#"," ofertas en total"]}]],\
"Все роли":["Todos los puestos"],\
"Добавьте опыт, и увидите, какие вакансии вам подходят.":["Añade tu experiencia y verás qué ofertas te encajan."],\
"Загружаем скрытые":["Cargando ofertas ocultas"],\
"Искать по фильтрам можно уже сейчас.":["Ya puedes buscar con filtros."],\
"Показано {shown} из {total}{own, plural, =0 {} =1 { и ваша вакансия} other { и ваши вакансии}}":["Mostrando ",["shown"]," de ",["total"],["own","plural",{"0":[],"one":[" y tu oferta"],"other":[" y tus ofertas"]}]],\
"Почему скрыто: {canonicalTitle}":["Por qué está oculta: ",["canonicalTitle"]],\
"Скрытые вакансии не загрузились.":["Las ofertas ocultas no se cargaron."],\
"Скрытые вами":["Ocultas por ti"],\
"Скрытые вами · {total}":["Ocultas por ti · ",["total"]],\
"помогают с переездом":["ayudan con la reubicación"],\
"Где уже откликнулись":["Ya enviadas"],\
"Деньги от, в месяц":["Salario mensual desde"],\
"За месяц":["Último mes"],\
"Найти город":["Buscar una ciudad"],\
"Найти роль":["Buscar un puesto"],\
"Новые":["Más recientes"],\
"Открыть условия поиска":["Abrir preferencias de búsqueda"],\
"С большей зарплатой":["Mejor salario"],\
"С большим совпадением":["Más compatibles"],\
"С переездом":["Con reubicación"],\
"Скрытые мной":["Ocultas por mí"],\
"{verdict, select, below {ожидания ниже вилки} inside {ожидания внутри вилки} other {ожидания выше вилки}}":[["verdict","select",{"below":["esperas menos que el rango"],"inside":["tus expectativas están dentro del rango"],"other":["esperas más que el rango"]}]],\
"{verdict, select, below {ожидания ниже оценки} inside {ожидания внутри оценки} other {ожидания выше оценки}}":[["verdict","select",{"below":["esperas menos que la estimación"],"inside":["tus expectativas coinciden con la estimación"],"other":["esperas más que la estimación"]}]],\
"{one} «{value}»":[["one"]," «",["value"],"»"],\
"30 дней":["30 días"],\
"7 дней":["7 días"],\
"90 дней":["90 días"],\
"дату":["fecha"],\
"деньги":["salario"],\
"Деньги от {thousands} тыс. {sign}":["Salario desde ",["thousands"]," k ",["sign"]],\
"дирхамы":["dírhams"],\
"Локации":["Ubicaciones"],\
"Локация":["Ubicación"],\
"Любая":["Cualquier fecha"],\
"от {thousands} тыс. {sign}":["desde ",["thousands"]," k ",["sign"]],\
"Роли: выбрано {count}":["Puestos: ",["count"]," seleccionados"],\
"формат":["modalidad"],\
"Формат «{formats}»":["Modalidad «",["formats"],"»"],\
"Скрыто {day}":["Oculta el ",["day"]],\
"Вакансия требует права на работу, которого нет в профиле":["La oferta exige un permiso de trabajo que no figura en tu perfil"],\
"Регион вакансии не входит в ваши условия поиска":["La región de la oferta queda fuera de tus preferencias de búsqueda"],\
"Роль вакансии не входит в ваши условия поиска":["El puesto de la oferta queda fuera de tus preferencias de búsqueda"],\
"Требования в тексте не нашлись":["No se encontraron requisitos en la descripción"],\
"Уровень вакансии не входит в ваши условия поиска":["El nivel de la oferta queda fuera de tus preferencias de búsqueda"],\
"Формат работы не входит в ваши условия поиска":["La modalidad de trabajo queda fuera de tus preferencias de búsqueda"],\
"Не удалось снять условие. Попробуйте ещё раз.":["No se pudo quitar el filtro. Inténtalo de nuevo."],\
"С условием «{label}» вакансий нет":["No hay ofertas con «",["label"],"»"],\
"Не удалось вернуть вакансий: {failed}":["Ofertas que no se pudieron devolver: ",["failed"]],\
"Не удалось добавить":["No se pudo añadir la oferta"],\
"Не удалось изменить сохранённые. Попробуйте ещё раз.":["No se pudieron actualizar tus ofertas guardadas. Inténtalo de nuevo."],\
"Убрано из сохранённых":["Quitada de guardadas"],\
"{head} и {last}":[["head"]," y ",["last"]],\
"{matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требований}} есть в вашем опыте":["Tu experiencia cubre ",["matched"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"добавьте опыт":["añade tu experiencia"],\
"откройте вакансию":["abre la oferta"],\
"посчитаем совпадение":["calcularemos tu compatibilidad"],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total}{partial, plural, =0 {} other { и ещё # частично}} дают {percent} %. Пожелания «будет плюсом» процент не снижают.":["El porcentaje muestra cuántos requisitos de la oferta cubre tu experiencia: ",["matched"]," de ",["total"],["partial","plural",{"0":[],"one":[" y ","#"," más en parte"],"other":[" y ","#"," más en parte"]}]," dan ",["percent"]," %. Los requisitos que «se valoran» no lo bajan."],\
"текст скрыт":["texto oculto"],\
"Подборка ещё собирается. Обновите экран через минуту.":["Tus ofertas recomendadas aún se están preparando. Actualiza la página en un minuto."],\
"1 {sign} = {rate} ₽":["1 ",["sign"]," = ",["rate"]," ₽"],\
"Зарплата ниже ожиданий":["Salario por debajo de lo esperado"],\
"Не подходят условия":["Las condiciones no me convienen"],\
"Не та компания или отрасль":["Otra empresa o sector"],\
"Не та роль":["Otro puesto"],\
"Неактуально или дубль":["Ya no está vigente o está duplicada"],\
"Открыть на сайте работодателя":["Abrir en el sitio de la empresa"],\
"Открыть пост в Telegram":["Abrir la publicación de Telegram"],\
"По этой вакансии уже есть отклик":["Ya tienes una candidatura para esta oferta"],\
"Запись не началась":["La grabación no se inició"],\
"Не удалось распознать запись":["No se pudo reconocer la grabación"],\
"Зарплата от, {currency} в месяц":["Salario desde, ",["currency"]," al mes"],\
"Сервер не подтвердил решение. Попробуйте ещё раз.":["No se pudo confirmar que el cambio se guardó. Inténtalo de nuevo."],\
"вилка не считается":["aún sin rango"],\
"до {max} тыс. ₽":["hasta ",["max"]," k ₽"],\
"от {min} тыс. ₽":["desde ",["min"]," k ₽"],\
"вилка по {count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}} с зарплатой":["rango basado en ",["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]," con salario indicado"],\
"Гипотеза консультанта: {reason}. Это вывод из профиля, пока не проверенный.":["Sugerido por tu coach de IA: ",["reason"],". Se deduce de tu perfil y aún no está confirmado."],\
"Гипотеза по рынку: {vacancies} с этим названием в функциях вашего опыта{basis}. Подходит ли она вам, пока не проверено.":["Sugerido por el mercado: ",["vacancies"]," con este título en las funciones en las que has trabajado",["basis"],". Aún no está confirmado que te encaje."],\
"Дозаполнить":["Completar"],\
"Мало данных":["Pocos datos"],\
"Профиль, Навыки":["Perfil, Competencias"],\
"Роль перейдёт в «Навыки проверены», а подтверждённые навыки войдут в сопоставление с вакансиями.":["El puesto pasará a «Competencias comprobadas» y las competencias confirmadas se usarán para compararte con las ofertas."],\
"сайты компаний":["sitios de empresas"],\
"Сверка с требованиями {vacancies}, {date}.":["Comparado con los requisitos de ",["vacancies"],", ",["date"],"."],\
"Сверка с требованиями {vacancies}.":["Comparado con los requisitos de ",["vacancies"],"."],\
"Требования не сверены: вакансий роли пока не найдено.":["Requisitos sin comparar: aún no hay ofertas para este puesto."],\
"Требования не сверены: найдено только {vacancies}, нужно от {needed}.":["Requisitos sin comparar: solo se encontraron ",["vacancies"],", hacen falta al menos ",["needed"],"."],\
"Ответ сервиса не разобран.":["No se pudo leer la respuesta del servicio."],\
"{label} подключён. Профиль не изменился.":[["label"]," está conectado. Tu perfil no ha cambiado."],\
"Вход выполнен, но выбранное резюме прочитать не удалось. Повторите подключение или загрузите резюме файлом.":["Has iniciado sesión, pero no se pudo leer el currículum seleccionado. Vuelve a conectar o sube el currículum como archivo."],\
"Вход на площадку выполнен, но резюме там пока нет. Создайте резюме на площадке или загрузите файл здесь.":["Has iniciado sesión, pero aún no hay ningún currículum en ese portal. Crea uno allí o sube un archivo aquí."],\
"Вы вышли из OpenQareer. Войдите снова и повторите подключение площадки.":["Has cerrado sesión en OpenQareer. Inicia sesión de nuevo y vuelve a conectar el portal."],\
"Вы вышли из OpenQareer. Войдите снова, чтобы увидеть подключения.":["Has cerrado sesión en OpenQareer. Inicia sesión de nuevo para ver tus conexiones."],\
"Данные с {platform} прочитаны, но сохранить не удалось. Повторите подключение.":["Se leyeron los datos de ",["platform"],", pero no se pudieron guardar. Vuelve a conectar."],\
"Из {label} сохранено {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Se guardó desde ",["label"],": ",["count","plural",{"one":["#"," dato"],"other":["#"," datos"]}],"."],\
"Не удалось проверить подключения. Повторите после восстановления соединения.":["No se pudieron comprobar las conexiones. Vuelve a intentarlo cuando se restablezca la conexión."],\
"Подключённые площадки":["Portales de empleo conectados"],\
"Проверяем подключения…":["Comprobando las conexiones…"],\
"Профиль заменён данными с {platform}: {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Perfil reemplazado con datos de ",["platform"],": ",["count","plural",{"one":["#"," dato"],"other":["#"," datos"]}],"."],\
"Резюме прочитано, но сохранить не удалось. Повторите подключение — статус площадки не изменился.":["Se leyó el currículum, pero no se pudo guardar. Vuelve a conectar; el estado del portal no ha cambiado."],\
"Войдите в открывшемся окне. Пароль вводится на странице площадки, мы его не видим.":["Inicia sesión en la ventana que se ha abierto. La contraseña se introduce en la página del portal y nosotros no la vemos."],\
"Ждём вход":["Esperando el inicio de sesión"],\
"Окно входа":["Ventana de inicio de sesión"],\
"Вход в hh.ru выполнен, но список резюме прочитать не удалось. Откройте окно входа ещё раз или загрузите PDF-резюме.":["Has iniciado sesión en hh.ru, pero no se pudo leer tu lista de currículums. Abre de nuevo la ventana de inicio de sesión o sube un currículum en PDF."],\
"Вход выполнен — читаем список ваших резюме…":["Has iniciado sesión. Leyendo tu lista de currículums…"],\
"Вход проходит на странице самой hh.ru, в вашей собственной сессии. После входа OpenQareer сам загрузит резюме и закроет окно. Если резюме несколько, вы выберете нужное.":["El inicio de sesión se hace en la propia página de hh.ru, en tu propia sesión. Después, OpenQareer carga tu currículum y cierra la ventana. Si tienes varios currículums, eliges el que necesites."],\
"Выберите резюме для импорта":["Elige un currículum para importar"],\
"Загружаем страницу hh.ru…":["Cargando la página de hh.ru…"],\
"Импортировать выбранное резюме":["Importar el currículum seleccionado"],\
"Импортируем…":["Importando…"],\
"Импортируйте резюме в профиль":["Importa tu currículum a tu perfil"],\
"Окно закрыто, вход не завершён. Подключение не изменилось.":["Se cerró la ventana antes de terminar el inicio de sesión. La conexión no ha cambiado."],\
"Открываем окно входа hh.ru…":["Abriendo la ventana de inicio de sesión de hh.ru…"],\
"Подключаем…":["Conectando…"],\
"Подключение hh.ru":["Conectar hh.ru"],\
"Резюме hh.ru для откликов":["Currículum de hh.ru para candidaturas"],\
"Сессия hh.ru истекла. Войдите снова в открытом окне.":["Tu sesión de hh.ru ha caducado. Vuelve a iniciar sesión en la ventana abierta."],\
"Войдите в LinkedIn в отдельном окне. Веб-версия не может прочитать страницу и не обновит профиль.":["Inicia sesión en LinkedIn en una ventana aparte. La versión web no puede leer esa página, así que tu perfil no se actualizará."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите подключение или загрузите PDF-экспорт.":["Has iniciado sesión en LinkedIn, pero no se pudieron obtener los datos de tu perfil. Vuelve a conectar o sube una exportación en PDF."],\
"Вход выполнен — читаем ваш профиль…":["Has iniciado sesión. Leyendo tu perfil…"],\
"Вход проходит на странице самого LinkedIn, в вашей собственной сессии. После входа OpenQareer сам загрузит профиль и закроет окно.":["El inicio de sesión se hace en la propia página de LinkedIn, en tu propia sesión. Después, OpenQareer carga tu perfil y cierra la ventana."],\
"Загружаем страницу LinkedIn…":["Cargando la página de LinkedIn…"],\
"Открыть окно входа в LinkedIn":["Abrir la ventana de inicio de sesión de LinkedIn"],\
"Подключение LinkedIn":["Conectar LinkedIn"],\
"Подключить снова":["Volver a conectar"],\
"Сессия LinkedIn истекла. Войдите снова в открытом окне.":["Tu sesión de LinkedIn ha caducado. Vuelve a iniciar sesión en la ventana abierta."],\
"LinkedIn: импорт идёт в фоне…":["LinkedIn: importando en segundo plano…"],\
"LinkedIn: сохраняем профиль…":["LinkedIn: guardando tu perfil…"],\
"LinkedIn: читаем профиль в фоне…":["LinkedIn: leyendo tu perfil en segundo plano…"],\
"LinkedIn: читаем разделы в фоне, {read} из {total}":["LinkedIn: leyendo secciones en segundo plano, ",["read"]," de ",["total"]],\
"{connected} подключён без импорта":[["connected"]," está conectado sin importar datos"],\
"Заменить профиль данными с {connected}":["Reemplazar el perfil con datos de ",["connected"]],\
"Заменяем…":["Reemplazando…"],\
"Профиль собран из {source} и не изменился. {connected} работает для откликов и контактов. Если хотите строить профиль по {connected}, замените его: факты и резюме из {source} уйдут из профиля, исправленные вами факты останутся.":["Tu perfil se creó a partir de ",["source"]," y no ha cambiado. ",["connected"]," funciona para candidaturas y contactos. Si quieres crear tu perfil con ",["connected"],", reemplázalo: los datos y currículums de ",["source"]," saldrán del perfil, y los datos que corregiste se mantendrán."],\
"{label} отключён, но вход в {label} на этом устройстве забыть не удалось. Перезапустите приложение и отключите {label} ещё раз.":[["label"]," se ha desconectado, pero no se pudo olvidar el inicio de sesión de ",["label"]," en este dispositivo. Reinicia la app y desconecta ",["label"]," de nuevo."],\
"{label} отключён. OpenQareer сессию {label} не хранит.":[["label"]," se ha desconectado. OpenQareer no guarda tu sesión de ",["label"],"."],\
"{label} отключён. Входы в LinkedIn и hh.ru на этом устройстве забыты.":[["label"]," se ha desconectado. Se han olvidado los inicios de sesión de LinkedIn y hh.ru en este dispositivo."],\
"Импортированные данные остаются в вашем профиле; удалить их можно отдельно в разделе данных.":["Los datos importados permanecen en tu perfil; puedes eliminarlos por separado en la sección de datos."],\
"Не удалось отключить {label}. Сохранённый снимок подключения не изменён; повторите позже.":["No se pudo desconectar ",["label"],". La copia guardada de la conexión no ha cambiado; inténtalo más tarde."],\
"{name} недоступен с текущего сетевого маршрута — окно входа останется пустым. Загрузите PDF-резюме или смените сеть.":[["name"]," no está disponible desde tu ruta de red actual, así que la ventana de inicio de sesión se quedará en blanco. Sube un currículum en PDF o cambia de red."],\
"Адрес входа {name} не прошёл проверку безопасности. Обновите приложение до свежей версии.":["La dirección de inicio de sesión de ",["name"]," no superó la comprobación de seguridad. Actualiza la app a la última versión."],\
"Браузер заблокировал окно входа {name}. Разрешите всплывающие окна для этого сайта или используйте приложение OpenQareer для компьютера.":["El navegador ha bloqueado la ventana de inicio de sesión de ",["name"],". Permite las ventanas emergentes en este sitio o usa la app de OpenQareer para ordenador."],\
"Защищённый EU-маршрут {name} активен":["La ruta protegida de la UE hacia ",["name"]," está activa"],\
"Окно входа {name} ещё не привязано к вашему кабинету. Подождите пару секунд и повторите попытку.":["La ventana de inicio de sesión de ",["name"]," aún no está vinculada a tu cuenta. Espera unos segundos e inténtalo de nuevo."],\
"Окно входа {name} закрыто. Откройте его снова и завершите вход.":["La ventana de inicio de sesión de ",["name"]," está cerrada. Ábrela de nuevo y termina de iniciar sesión."],\
"Окно входа {name} можно открыть только в приложении или браузере.":["La ventana de inicio de sesión de ",["name"]," solo se puede abrir en la app o en un navegador."],\
"Окно входа {name} создалось, но приложение не получило к нему доступ. Перезапустите OpenQareer и повторите попытку или загрузите PDF-резюме.":["Se creó la ventana de inicio de sesión de ",["name"],", pero la app no pudo acceder a ella. Reinicia OpenQareer e inténtalo de nuevo, o sube un currículum en PDF."],\
"Открыть окно входа {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["No se pudo abrir la ventana de inicio de sesión de ",["name"],". Inténtalo de nuevo o sube un currículum en PDF."],\
"Приложение не смогло открыть окно входа {name}. Перезапустите его и повторите попытку.":["La app no pudo abrir la ventana de inicio de sesión de ",["name"],". Reiníciala e inténtalo de nuevo."],\
"Проверить маршрут до {name} не удалось. Окно входа всё равно откроется — если оно останется пустым, загрузите PDF-резюме.":["No se pudo comprobar la ruta hacia ",["name"],". La ventana de inicio de sesión se abrirá de todos modos; si se queda en blanco, sube un currículum en PDF."],\
"Проверить маршрут до {name} не удалось. Окно входа откроется через защищённый EU-маршрут.":["No se pudo comprobar la ruta hacia ",["name"],". La ventana de inicio de sesión se abrirá a través de la ruta protegida de la UE."],\
"Проверить сессию {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["No se pudo comprobar tu sesión de ",["name"],". Inténtalo de nuevo o sube un currículum en PDF."],\
"Проверяем доступность {name}…":["Comprobando si ",["name"]," está disponible…"],\
"Прямой маршрут до {name} закрыт. Окно входа откроется через защищённый EU-маршрут.":["La ruta directa hacia ",["name"]," está bloqueada. La ventana de inicio de sesión se abrirá a través de la ruta protegida de la UE."],\
"Прямой маршрут до {name} сейчас работает":["La ruta directa hacia ",["name"]," funciona ahora"],\
"Страница {name} не загрузилась в окне сессии. Проверьте соединение и повторите попытку или загрузите PDF-резюме.":["La página de ",["name"]," no se cargó en la ventana de la sesión. Comprueba tu conexión e inténtalo de nuevo, o sube un currículum en PDF."],\
"hh.ru запросил одноразовый код — введите его в окне входа.":["hh.ru ha pedido un código de un solo uso. Introdúcelo en la ventana de inicio de sesión."],\
"hh.ru показывает проверку — пройдите её в окне входа.":["hh.ru está mostrando una verificación. Complétala en la ventana de inicio de sesión."],\
"Вход выполнен, но OpenQareer не узнаёт страницу hh.ru. Откройте на hh.ru раздел «Мои резюме» или загрузите PDF-резюме.":["Has iniciado sesión, pero OpenQareer no reconoce la página de hh.ru. Abre «Mis currículums» en hh.ru o sube un currículum en PDF."],\
"Ждём, пока вы войдёте в hh.ru в открывшемся окне.":["Esperando a que inicies sesión en hh.ru en la ventana que se ha abierto."],\
"Импортировать выбранное резюме не удалось. Повторите попытку или загрузите PDF-резюме.":["No se pudo importar el currículum seleccionado. Inténtalo de nuevo o sube un currículum en PDF."],\
"Окно площадки закрылось, и открыть его заново не удалось. Закройте это окно и нажмите «Подключить hh.ru» ещё раз.":["La ventana del portal se cerró y no se pudo volver a abrir. Cierra esta ventana y selecciona «Conectar hh.ru» de nuevo."],\
"Проверяем, завершён ли вход…":["Comprobando si el inicio de sesión ha terminado…"],\
"Резюме прочитано, но импорт отклонён: {reason}":["Se leyó el currículum, pero se rechazó la importación: ",["reason"]],\
"Резюме прочитано, но сервер не подтвердил сохранение в профиль. Повторите импорт или загрузите PDF-резюме.":["Se leyó el currículum, pero el servidor no confirmó que se guardara en tu perfil. Repite la importación o sube un currículum en PDF."],\
"Страница выбранного резюме не прочиталась. Выберите другое резюме, повторите попытку или загрузите PDF-резюме.":["No se pudo leer la página del currículum seleccionado. Elige otro currículum, inténtalo de nuevo o sube un currículum en PDF."],\
"hh.ru не открывается через VPN. Выключите VPN для hh.ru и повторите.":["hh.ru no se abre con una VPN. Desactiva la VPN para hh.ru e inténtalo de nuevo."],\
"Открыть окно входа в hh.ru":["Abrir la ventana de inicio de sesión de hh.ru"],\
"LinkedIn не ответил. Профиль не изменился.":["LinkedIn no ha respondido. Tu perfil no ha cambiado."],\
"LinkedIn сейчас занят другим чтением. Повторите импорт через несколько минут.":["LinkedIn está ocupado con otra lectura ahora mismo. Repite la importación dentro de unos minutos."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите импорт или загрузите PDF-экспорт.":["Has iniciado sesión en LinkedIn, pero no se pudieron obtener los datos de tu perfil. Repite la importación o sube una exportación en PDF."],\
"Вход в LinkedIn не завершён. Профиль не изменился — повторите импорт.":["No se completó el inicio de sesión en LinkedIn. Tu perfil no ha cambiado; repite la importación."],\
"Импорт LinkedIn идёт в фоне. Окно LinkedIn откроется, только если понадобится войти.":["La importación de LinkedIn se está ejecutando en segundo plano. La ventana de LinkedIn solo se abrirá si necesitas iniciar sesión."],\
"Не удалось открыть LinkedIn в фоне. Перезапустите приложение и повторите импорт.":["No se pudo abrir LinkedIn en segundo plano. Reinicia la app y repite la importación."],\
"Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.":["Se cerró la ventana de LinkedIn y la importación no terminó. Tu perfil no ha cambiado."],\
"Профиль LinkedIn прочитан, но сохранить его не удалось. Повторите импорт.":["Se leyó tu perfil de LinkedIn, pero no se pudo guardar. Repite la importación."],\
"Профиль из LinkedIn обновлён.":["Tu perfil se ha actualizado desde LinkedIn."],\
"контакты":["datos de contacto"],\
"курсы":["cursos"],\
"места работы":["experiencia laboral"],\
"обо мне":["acerca de"],\
"проекты":["proyectos"],\
"рекомендации":["recomendaciones"],\
"сертификаты":["certificaciones"],\
"языки":["idiomas"],\
"Защищённый EU-маршрут LinkedIn не поднялся на этом компьютере. Проверьте сеть и повторите попытку или загрузите PDF-экспорт профиля.":["La ruta protegida de la UE hacia LinkedIn no se inició en este ordenador. Comprueba tu red e inténtalo de nuevo, o sube una exportación de tu perfil en PDF."],\
"Ответ сервера о защищённом маршруте LinkedIn не распознан. Обновите приложение до свежей версии или загрузите PDF-экспорт профиля.":["No se reconoció la respuesta del servidor sobre la ruta protegida de LinkedIn. Actualiza la app a la última versión o sube una exportación de tu perfil en PDF."],\
"Подключиться к LinkedIn не удалось до открытия окна входа. Повторите попытку или загрузите PDF-экспорт профиля.":["No se pudo conectar con LinkedIn antes de abrir la ventana de inicio de sesión. Inténtalo de nuevo o sube una exportación de tu perfil en PDF."],\
"Сервер OpenQareer сейчас не выдаёт доступ к защищённому маршруту LinkedIn. Повторите через минуту или загрузите PDF-экспорт профиля.":["El servidor de OpenQareer no está dando acceso a la ruta protegida de LinkedIn en este momento. Inténtalo de nuevo en un minuto o sube una exportación de tu perfil en PDF."],\
"LinkedIn запросил одноразовый код — введите его в окне входа.":["LinkedIn ha pedido un código de un solo uso. Introdúcelo en la ventana de inicio de sesión."],\
"LinkedIn показывает проверку — пройдите её в окне входа.":["LinkedIn está mostrando una verificación. Complétala en la ventana de inicio de sesión."],\
"Вход выполнен, но OpenQareer не узнаёт страницу LinkedIn. Откройте свой профиль в окне LinkedIn или загрузите PDF-экспорт профиля.":["Has iniciado sesión, pero OpenQareer no reconoce la página de LinkedIn. Abre tu perfil en la ventana de LinkedIn o sube una exportación de tu perfil en PDF."],\
"Ждём, пока вы войдёте в LinkedIn в открывшемся окне.":["Esperando a que inicies sesión en LinkedIn en la ventana que se ha abierto."],\
"В отклике появился новый ответ работодателя.":["Una empresa respondió a una de tus candidaturas."],\
"В подборке появились вакансии по выбранной роли.":["Hay ofertas nuevas para tu puesto entre las recomendadas."],\
"Ещё {count, plural, one {# новое событие} few {# новых события} many {# новых событий} other {# новых событий}}.":[["count","plural",{"one":["#"," novedad más"],"other":["#"," novedades más"]}],"."],\
"Новые подходящие вакансии":["Ofertas nuevas para ti"],\
"не удалось изменить настройку":["no se pudo cambiar el ajuste"],\
"не удалось подключить пункт меню":["no se pudo activar la opción del menú"],\
"не удалось показать тестовое уведомление: {reason}":["no se pudo mostrar la notificación de prueba: ",["reason"]],\
"не удалось показать уведомление: {reason}":["no se pudo mostrar la notificación: ",["reason"]],\
"не удалось проверить разрешение":["no se pudo comprobar el permiso"],\
"сбой службы уведомлений":["error del servicio de notificaciones"],\
"Уведомления OpenQareer включены":["Las notificaciones de OpenQareer están activadas"],\
"Введите код из приложения-аутентификатора.":["Introduce el código de tu aplicación de autenticación."],\
"Не удалось получить ответ полностью. Повторите попытку.":["No se pudo obtener la respuesta completa. Inténtalo de nuevo."],\
"Не удалось связаться с сервисом. Проверьте соединение и повторите.":["No se pudo conectar con OpenQareer. Comprueba tu conexión e inténtalo de nuevo."],\
"Ответ ещё готовится. Откройте разговор чуть позже — генерация не повторится.":["La respuesta aún se está preparando. Abre la conversación un poco más tarde: no se generará de nuevo."],\
"Сервис вернул ответ неожиданной формы.":["El servicio devolvió una respuesta inesperada."],\
"Сервис не завершил действие. Попробуйте ещё раз.":["No se pudo completar la acción. Inténtalo de nuevo."],\
"Эта функция пока недоступна. Попробуйте позже.":["Esta función aún no está disponible. Inténtalo más tarde."],\
"Удалённо из РФ":["Remoto desde Rusia"],\
"interview.company":["la empresa"],\
"interview.thisCompany":["esta empresa"],\
"Как в {company} устроен процесс принятия решений между продуктом и технической экспертизой?":["¿Cómo toman decisiones juntos producto e ingeniería en ",["company"],"?"],\
"Как в {company} устроено взаимодействие этой роли со смежными командами?":["¿Cómo trabaja este puesto con los equipos vecinos en ",["company"],"?"],\
"Как в инженерной культуре {company} выстроено профессиональное развитие специалистов и обмен опытом?":["¿Cómo crecen y comparten lo que saben los ingenieros en ",["company"],"?"],\
"Как вы оцениваете качество своей работы?":["¿Cómo valoras la calidad de tu propio trabajo?"],\
"Как вы принимаете решения, когда данных недостаточно?":["¿Cómo tomas decisiones cuando no tienes datos suficientes?"],\
"Как выстраиваете взаимодействие с коллегами и заказчиками?":["¿Cómo trabajas con colegas y clientes?"],\
"Как менялись приоритеты команды за последний период?":["¿Cómo han cambiado las prioridades del equipo últimamente?"],\
"Как принимается решение о компромиссе между сроком поставки и качеством решения?":["¿Cómo se decide entre una fecha de entrega y la calidad de una solución?"],\
"Какие данные доступны специалисту для оценки результата на позиции «{title}»?":["¿Qué datos puede usar la persona en el puesto de «",["title"],"» para valorar los resultados?"],\
"Какие данные и показатели используются для оценки результата?":["¿Qué datos e indicadores se usan para valorar los resultados?"],\
"Какие инциденты или ограничения сейчас сильнее всего влияют на работу команды {company}?":["¿Qué incidentes o limitaciones afectan más ahora mismo al equipo de ",["company"],"?"],\
"Какие ключевые цели и критерии успеха стоят перед инженером на позиции «{title}» на первые 3-6 месяцев?":["¿Cuáles son los objetivos principales y los criterios de éxito para un ingeniero en el puesto de «",["title"],"» en los primeros 3–6 meses?"],\
"Какие ключевые цели и критерии успеха стоят перед специалистом на позиции «{title}» на первые 3–6 месяцев?":["¿Cuáles son los objetivos principales y los criterios de éxito del puesto de «",["title"],"» en los primeros 3–6 meses?"],\
"Какие коллеги и данные помогают принимать решения по этой роли?":["¿Qué colegas y datos ayudan a tomar decisiones en este puesto?"],\
"Какие ограничения или риски вы учитываете в этой роли?":["¿Qué limitaciones o riesgos tienes en cuenta en este puesto?"],\
"Какие ожидания от взаимодействия с продуктом, дизайном и бизнесом?":["¿Qué se espera de la colaboración de este puesto con producto, diseño y negocio?"],\
"Какие ошибки на старте считаются наиболее рискованными?":["¿Qué errores al comienzo se consideran más arriesgados?"],\
"Какие решения специалист принимает самостоятельно, а где требуется согласование?":["¿Qué decisiones toma la persona por sí sola y cuáles requieren aprobación?"],\
"Какие ситуации в этой роли требуют наибольшей самостоятельности?":["¿Qué situaciones de este puesto exigen más autonomía?"],\
"Какие следующие шаги процесса и сроки обратной связи?":["¿Cuáles son los siguientes pasos y cuándo puedo esperar una respuesta?"],\
"Каковы текущие стандарты инженерного качества: покрытие тестами, автоматизация CI/CD и наблюдаемость в production?":["¿Cuáles son los estándares actuales de calidad de ingeniería: cobertura de pruebas, automatización de CI/CD y observabilidad en producción?"],\
"Какой навык вы развивали в последнее время и зачем?":["¿Qué competencia has desarrollado últimamente y por qué?"],\
"Какой результат этой роли вы считаете самым важным в первые месяцы?":["¿Qué resultado consideras más importante en este puesto durante los primeros meses?"],\
"Опишите профессиональную задачу, в которой вы приняли важное решение и можете показать результат.":["Describe una tarea profesional en la que tomaste una decisión importante y puedes mostrar el resultado."],\
"Опишите сложную архитектурную задачу или проблему производительности, которую вы успешно решили.":["Describe un problema difícil de arquitectura o de rendimiento que hayas resuelto."],\
"Почему вам интересна позиция «{title}» в {company}?":["¿Por qué te interesa el puesto de «",["title"],"» en ",["company"],"?"],\
"Расскажите о ситуации, когда вам пришлось согласовывать сложное решение или координировать команду.":["Cuéntame un caso en el que tuviste que acordar una decisión difícil o coordinar a un equipo."],\
"Расскажите о ситуации, когда пришлось менять план после обратной связи.":["Cuéntame un caso en el que tuviste que cambiar un plan tras recibir comentarios."],\
"С какими главными техническими вызовами или ограничениями сталкивается сейчас архитектура сервисов?":["¿Cuáles son ahora los principales problemas o limitaciones técnicas de la arquitectura de los servicios?"],\
"Что будет главным признаком успешного прохождения испытательного срока?":["¿Qué indicará que el periodo de prueba ha ido bien?"],\
"Аудит открытого профессионального следа":["Revisión de tu presencia profesional pública"],\
"Верность сведений подтверждается, только если ответы взяты из моего профиля или даны мной, а письмо составлено по моему профилю.":["La veracidad de los datos se confirma solo si las respuestas proceden de mi perfil o las he dado yo y la carta se ha redactado a partir de mi perfil."],\
"Вы можете в любой момент отозвать согласие, что немедленно прекратит любые действия платформы от вашего имени.":["Puedes retirar este consentimiento en cualquier momento. La plataforma dejará de actuar en tu nombre de inmediato."],\
"Вы можете в любой момент отозвать это согласие в настройках профиля, что немедленно остановит любую фоновую активность.":["Puedes retirar este consentimiento en cualquier momento en los ajustes del perfil. Toda actividad en segundo plano se detendrá de inmediato."],\
"Действия от имени кандидата":["Acciones en nombre del candidato"],\
"Ищем открытые упоминания о вас: профили, публикации и выступления по имени, компаниям и городу. Что искать, вы выбираете до запуска. Так вы увидите то, что найдёт рекрутер, раньше него.":["Buscamos menciones públicas tuyas: perfiles, publicaciones y charlas, por nombre, empresas y ciudad. Tú eliges qué buscar antes de empezar. Así ves lo que encontraría un reclutador antes de que lo haga él."],\
"Мы только читаем открытые страницы: не входим в ваши аккаунты, ничего не публикуем и не просим пароли, телефон или паспортные данные. По фото из профиля в интернете не ищем.":["Solo leemos páginas públicas. No iniciamos sesión en tus cuentas, no publicamos nada y no pedimos contraseñas, teléfono ni datos de identidad. No buscamos en internet con la foto de tu perfil."],\
"На вопросы о проверке биографии, праве на работу, возрасте и других личных обязательствах сервис отвечает по моим сохранённым ответам.":["Las preguntas sobre verificación de antecedentes, derecho a trabajar, edad y otros compromisos personales se responden con mis respuestas guardadas."],\
"Находки видите только вы, работодателям они не передаются без отдельного согласия. Согласие можно отозвать: проверка остановится, сохранённые находки удалятся.":["Solo tú ves los hallazgos. No los compartimos con empresas sin un consentimiento aparte. Puedes retirar este consentimiento: la comprobación se detendrá y se eliminarán los hallazgos guardados."],\
"Ни один отклик не направляется работодателю автоматически без вашего предварительного выбора вакансии и одобрения текста.":["Ninguna candidatura se envía a una empresa de forma automática sin que antes hayas elegido la oferta y aprobado el texto."],\
"О деньгах, городе, переезде, гражданстве и праве на работу приложение всегда сначала спрашивает меня. Так же оно поступает со всем, чего в профиле нет, и ничего не придумывает.":["Sobre dinero, ciudad, traslado, nacionalidad y permiso de trabajo la aplicación siempre me pregunta primero. Hace lo mismo con todo lo que no esté en mi perfil, y no inventa nada."],\
"Отвечать работодателям":["Responder a las empresas"],\
"Платформа действует строго в рамках предоставленных полномочий и фиксирует каждое совершённое действие в журнале событий.":["La plataforma actúa estrictamente dentro de las facultades que le has dado y registra cada acción que realiza en el registro de eventos."],\
"Платформа не публикует записи, не отправляет сообщения и не направляет заявки в контакты от вашего имени без вашего прямого подтверждения.":["La plataforma no publica entradas, no envía mensajes ni envía solicitudes de conexión en tu nombre sin tu confirmación expresa."],\
"Платформа периодически проверяет актуальность данных вашего профиля в подключённой профессиональной сети по согласованному рабочему графику.":["La plataforma comprueba periódicamente que los datos de tu perfil en la red profesional conectada estén al día, según un horario de trabajo acordado."],\
"Платформа помогает направлять согласованные отклики на выбранные вами вакансии и обновлять дату актуальности резюме на карьерных площадках.":["La plataforma te ayuda a enviar candidaturas aprobadas a las ofertas que elijas y a actualizar la fecha de tu currículum en los portales de empleo."],\
"Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.":["Autorizo a OpenQareer a enviar candidaturas en mi nombre en hh, LinkedIn y los sitios de las empresas: por orden mía y, cuando las candidaturas automáticas estén activadas, según las reglas que yo establezca, sin que yo pulse un botón en cada vacante."],\
"Поручаю OpenQareer по моей команде направлять отклик выбранному работодателю и от моего имени подтверждать согласие на обработку моих данных для рассмотрения этого отклика на hh, LinkedIn и сайте работодателя; текст сохраняется и доступен мне.":["Autorizo a OpenQareer, por orden mía, a enviar una candidatura a la empresa que yo elija y a confirmar en mi nombre el consentimiento para el tratamiento de mis datos con el fin de revisar esa candidatura en hh, LinkedIn y el sitio de la empresa; el texto se guarda y está a mi disposición."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и согласие с политикой конфиденциальности работодателя и ставить такие обязательные галочки в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["Autorizo a OpenQareer a confirmar en mi nombre el consentimiento para el tratamiento de mis datos con el fin de revisar una candidatura y la aceptación de la política de privacidad de la empresa, y a marcar esas casillas obligatorias en el formulario de la empresa. No se da en mi nombre consentimiento para envíos, publicidad ni cesión de datos a terceros. El texto del consentimiento se guarda y está a mi disposición."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и ставить такую обязательную галочку в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["Autorizo a OpenQareer a confirmar en mi nombre el consentimiento para el tratamiento de mis datos con el fin de revisar una candidatura y a marcar esa casilla obligatoria en el formulario de la empresa. No se da en mi nombre consentimiento para envíos, publicidad ni cesión de datos a terceros. El texto del consentimiento se guarda y está a mi disposición."],\
"Поручаю от моего имени ставить в форме отклика обязательные галочки: согласие на обработку моих данных, согласие с политикой конфиденциальности, правилами и условиями сайта, подтверждение, что сведения в отклике верны, и ставить моё имя как подпись под ними.":["Autorizo a OpenQareer a marcar en mi nombre las casillas obligatorias del formulario de candidatura: el consentimiento para el tratamiento de mis datos, la aceptación de la política de privacidad, las normas y las condiciones del sitio, la confirmación de que los datos de la candidatura son correctos, y a poner mi nombre como firma al pie."],\
"Поручаю приложению самому отвечать на вопросы работодателя в чате по моему отклику, если точный ответ есть в моём профиле: контакты, годы опыта, уровень языка.":["Encargo a la aplicación que responda por sí sola a las preguntas de la empresa en el chat de mi candidatura cuando la respuesta exacta esté en mi perfil: contactos, años de experiencia, nivel de idioma."],\
"Проверяем, попадала ли ваша почта в известные утечки данных, чтобы вы успели сменить пароли. Полный адрес и пароль при этом никуда не передаются.":["Comprobamos si tu correo ha aparecido en filtraciones de datos conocidas, para que puedas cambiar tus contraseñas a tiempo. Tu dirección completa y tu contraseña no se envían a ningún sitio."],\
"Смотрим старые сохранённые версии выбранных вами страниц: в них остаётся то, что вы уже удалили или исправили.":["Miramos versiones antiguas guardadas de las páginas que elijas: conservan lo que ya has borrado o corregido."],\
"Согласия на рассылки, рекламу и передачу данных для чужой рекламы за меня не даются. Текст каждой отмеченной галочки сохраняется и доступен мне. Поручение можно отозвать в любой момент.":["No se da en mi nombre consentimiento para envíos, publicidad ni cesión de datos para publicidad de terceros. El texto de cada casilla marcada se guarda y está a mi disposición. Puedo revocar esta autorización en cualquier momento."],\
"Соглашаться на встречи, предложения и условия за меня оно не может. Все отправленные ответы я вижу в отклике.":["No puede aceptar en mi nombre reuniones, ofertas ni condiciones. Veo todas las respuestas enviadas en la candidatura."],\
"Учётные данные и сессионные параметры хранятся в зашифрованном виде и никогда не передаются третьим лицам.":["Las credenciales y los datos de sesión se guardan cifrados y nunca se comparten con terceros."],\
"Фоновая активность в подключённом профиле":["Actividad en segundo plano en tu perfil conectado"],\
"Вход устарел. Войдите снова, один раз для всего приложения.":["Tu sesión ha caducado. Vuelve a iniciar sesión, una sola vez para toda la app."],\
"Не удалось войти: сервер не ответил. Данные не потеряны.":["No se pudo iniciar sesión: el servidor no respondió. Tus datos no se han perdido."],\
"Произошла непредвиденная ошибка при отображении раздела. Ваши сохранённые данные в безопасности.":["Ocurrió un error inesperado al mostrar esta sección. Tus datos guardados están a salvo."],\
"Технические подробности":["Detalles técnicos"],\
"Автор":["Autor"],\
"Контакты и документы":["Contactos y documentos"],\
"Начать бесплатно":["Empezar gratis"],\
"О проекте OpenQareer":["Sobre el proyecto OpenQareer"],\
"Пользовательское соглашение":["Condiciones de uso"],\
"Почта поддержки":["Correo de soporte"],\
"Связаться":["Contactar"],\
"Согласие на обработку персональных данных":["Consentimiento para el tratamiento de datos personales"],\
"Аккаунт {name}":["Cuenta ",["name"]],\
"Войти в приложение OpenQareer на этом Mac":["Inicia sesión en la app OpenQareer en este Mac"],\
"Вход в приложение":["Inicio de sesión en la app"],\
"Можно вернуться в приложение.":["Ya puedes volver a la app."],\
"Не удалось войти. Начните вход в приложении заново.":["No se pudo iniciar sesión. Vuelve a empezar desde la app."],\
"Открыть приложение":["Abrir la app"],\
"Показать пароль":["Mostrar contraseña"],\
"Скрыть пароль":["Ocultar contraseña"],\
", в том числе на передачу данных за границу.":[", incluida la transferencia de mis datos al extranjero."],\
". Мне исполнилось {age} лет.":[". Tengo ",["age"]," años o más."],\
"← Войти с другим аккаунтом":["← Iniciar sesión con otra cuenta"],\
"Email или логин":["Correo o usuario"],\
"Без принятия оферты регистрация невозможна.":["Necesitas aceptar las condiciones del servicio para registrarte."],\
"Без согласия на обработку персональных данных регистрация невозможна.":["Necesitas dar tu consentimiento al tratamiento de datos personales para registrarte."],\
"Вернуться на главную":["Volver al inicio"],\
"Войти в кабинет":["Iniciar sesión"],\
"Вход в кабинет":["Iniciar sesión"],\
"Входим...":["Entrando..."],\
"Даю":["Doy mi"],\
"Длина пароля — от 8 символов":["Usa al menos 8 caracteres"],\
"Ещё нет аккаунта?":["¿Aún no tienes cuenta?"],\
"Забыли пароль?":["¿Olvidaste tu contraseña?"],\
"Загружаем форму…":["Cargando el formulario…"],\
"Загрузите резюме: соберём профиль, проверим на ATS и покажем вакансии с процентом совпадения. Старт бесплатно.":["Sube tu currículum y crearemos tu perfil, lo revisaremos para ATS y te mostraremos ofertas con su porcentaje de compatibilidad. Empezar es gratis."],\
"Зарегистрироваться":["Crear cuenta"],\
"и":["y la"],\
"Как к вам обращаться":["¿Cómo quieres que te llamemos?"],\
"Минимум 8 символов":["Al menos 8 caracteres"],\
"Например, Мария":["Por ejemplo, María"],\
"Не удалось войти. Проверьте данные и повторите попытку.":["No se pudo iniciar sesión. Comprueba tus datos e inténtalo de nuevo."],\
"Не удалось создать аккаунт. Попробуйте ещё раз.":["No se pudo crear la cuenta. Inténtalo de nuevo."],\
"оферту":["condiciones del servicio"],\
"Пароль (от 8 символов)":["Contraseña (8 caracteres o más)"],\
"политику обработки персональных данных":["política de tratamiento de datos personales"],\
"Принимаю":["Acepto las"],\
"согласие на обработку персональных данных":["consentimiento al tratamiento de datos personales"],\
"Создаём...":["Creando..."],\
"Создать аккаунт":["Crear cuenta"],\
"Уже есть аккаунт?":["¿Ya tienes una cuenta?"],\
"Укажите email или логин":["Escribe tu correo o usuario"],\
"Укажите корректный email":["Escribe un correo válido"],\
"OpenQareer, главная":["Inicio de OpenQareer"],\
"Отказ от ответственности":["Descargo de responsabilidad"],\
"Оферта":["Condiciones del servicio"],\
"Право":["Aviso legal"],\
"Разделы сайта":["Secciones"],\
"Частые вопросы":["FAQ"],\
"Войти через браузер":["Iniciar sesión con el navegador"],\
"Версия":["Versión"],\
"ваш адрес":["tu dirección"],\
"Введите код из письма":["Escribe el código del correo"],\
"Вернуться к коду":["Volver al código"],\
"Изменить адрес":["Cambiar correo"],\
"Код из письма":["Código del correo"],\
"Код отправлен на {email}.":["Enviamos un código a ",["email"],"."],\
"Мы отправили код на {email}. Он действует 15 минут.":["Enviamos un código a ",["email"],". Es válido durante 15 minutos."],\
"Не удалось изменить адрес. Проверьте данные.":["No se pudo cambiar el correo. Comprueba los datos."],\
"Не удалось отправить код. Нажмите «Отправить ещё раз».":["No se pudo enviar el código. Selecciona «Enviar de nuevo»."],\
"Не удалось отправить код. Попробуйте отправить его ещё раз.":["No se pudo enviar el código. Prueba a enviarlo de nuevo."],\
"Не удалось отправить код. Попробуйте позже.":["No se pudo enviar el código. Inténtalo más tarde."],\
"Не удалось проверить код. Попробуйте ещё раз.":["No se pudo comprobar el código. Inténtalo de nuevo."],\
"Новый email":["Correo nuevo"],\
"Новый код отправлен на {email}.":["Enviamos un código nuevo a ",["email"],"."],\
"Повторная отправка доступна через {seconds} с.":["Podrás volver a enviarlo en ",["seconds"]," s."],\
"Подтвердить адрес":["Confirmar correo"],\
"После входа мы проверим адрес электронной почты.":["Cuando inicies sesión, comprobaremos tu correo electrónico."],\
"Проверка сессии":["Comprobando la sesión"],\
"Проверяем аккаунт…":["Comprobando tu cuenta…"],\
"Проверяем…":["Comprobando…"],\
"Сначала войдите в аккаунт":["Primero inicia sesión"],\
"Сохранить адрес":["Guardar correo"],\
"Укажите новый адрес и текущий пароль.":["Escribe el correo nuevo y tu contraseña actual."],\
"указанный адрес":["la dirección que indicaste"],\
"{count, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответов}}: какую работу выбрать, как найти работу, составить резюме под вакансию и сопроводительное письмо, что писать в отклике на вакансию.":[["count","plural",{"one":["#"," respuesta"],"many":["#"," de respuestas"],"other":["#"," respuestas"]}],": qué trabajo elegir, cómo encontrar empleo, cómo adaptar el currículum y la carta de presentación a una oferta y qué escribir al postularte."],\
"Загрузите резюме — OpenQareer покажет, что мешает именно вам: резюме, отклик или ожидания по зарплате.":["Sube tu currículum: OpenQareer te mostrará qué te frena a ti, si es el currículum, las candidaturas o tus expectativas salariales."],\
"Загрузите резюме: покажем должности, на которые вы проходите, и вакансии под них.":["Sube tu currículum: te mostraremos los puestos para los que cumples y las ofertas correspondientes."],\
"Какую работу выбрать и как её найти":["Qué trabajo elegir y cómo encontrarlo"],\
"Какую работу выбрать: ответы на вопросы":["Qué trabajo elegir: respuestas a tus preguntas"],\
"Кем можно работать с вашим опытом, как найти работу, почему нет ответа на отклики, что говорить на собеседовании и как не продешевить с оффером.":["En qué puedes trabajar con tu experiencia, cómo encontrar empleo, por qué no responden a tus candidaturas, qué decir en la entrevista y cómo no venderte barato al recibir una oferta."],\
"Найти вопрос":["Buscar una pregunta"],\
"Например: что писать в отклике":["Por ejemplo: qué escribir al postularte"],\
"Не нашли свой вопрос?":["¿No encontraste tu pregunta?"],\
"Ответы на {count, plural, one {# главный вопрос} few {# главных вопроса} many {# главных вопросов} other {# главных вопросов}} о поиске работы":["Respuestas a ",["count","plural",{"one":["#"," pregunta clave"],"many":["#"," de preguntas clave"],"other":["#"," preguntas clave"]}]," sobre la búsqueda de empleo"],\
"Темы":["Temas"],\
"Узнайте, что мешает именно вам":["Descubre qué te frena a ti"],\
"Вакансии по городам":["Vacantes por ciudad"],\
"Востребованные роли":["Puestos más demandados"],\
"Открытые вакансии":["Vacantes abiertas"],\
" — тренажёр с ИИ в Standard.":[" — práctica con IA en Standard."],\
"«Расскажите о случае, когда…» — ответ по методу STAR":["«Cuéntame una ocasión en la que…»: respuesta con el método STAR"],\
"[i] из [n]":["[i] de [n]"],\
"{base} с ответами":[["base"]," y respuestas"],\
"{count, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["count","plural",{"one":["#"," oferta"],"other":["#"," ofertas"]}]],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":[["count","plural",{"one":["#"," pregunta"],"other":["#"," preguntas"]}]],\
"{open} вопросов с разбором ответа открыты сразу, ещё {locked} после бесплатной регистрации.":[["open"]," preguntas con análisis de la respuesta están abiertas ya, y ",["locked"]," más tras registrarte gratis."],\
"{open} вопросов с разбором ответа открыты сразу.":[["open"]," preguntas con análisis de la respuesta están abiertas ya."],\
"{open} вопросов с разбором ответа.":[["open"]," preguntas con análisis de la respuesta."],\
"{open} вопросов с разбором открыты сразу, ещё {locked} — после бесплатной регистрации.":[["open"]," preguntas con análisis están abiertas ya, y ",["locked"]," más tras registrarte gratis."],\
"{open} вопросов с разбором открыты сразу.":[["open"]," preguntas con análisis están abiertas ya."],\
"Верно [score] из [n]":["[score] de [n] correctas"],\
"Верно.":["Correcto."],\
"Вопросы и ответы о собеседовании":["Preguntas y respuestas sobre la entrevista"],\
"Вопросы на собеседовании {genitive}":[["genitive"],": preguntas de entrevista"],\
"Вопросы на собеседовании {genitive} и ответы на них":[["genitive"],": preguntas de entrevista y respuestas"],\
"Вопросы на собеседовании и ответы по профессиям":["Preguntas de entrevista y respuestas por profesión"],\
"Вопросы на собеседовании и ответы по профессиям · OpenQareer":["Preguntas de entrevista y respuestas por profesión · OpenQareer"],\
"Вопросы по другим профессиям":["Preguntas de otras profesiones"],\
"Вопросы после регистрации":["Preguntas disponibles tras el registro"],\
"Вопросы составила редакция OpenQareer по темам из требований вакансий: что работодатели просят, то и проверяют на собеседовании.":["La redacción de OpenQareer preparó las preguntas a partir de los temas de los requisitos de las ofertas: lo que piden las empresas es lo que comprueban en la entrevista."],\
"Вопросы составила редакция OpenQareer по темам, которые чаще всего встречаются в требованиях вакансий каталога за {days} дней: что работодатели просят, то и проверяют на собеседовании. У каждого вопроса указано, в скольких вакансиях встречается тема, у страницы — выборка и дата замера.":["La redacción de OpenQareer preparó las preguntas a partir de los temas que más aparecen en los requisitos de las ofertas del catálogo en ",["days"]," días: lo que piden las empresas es lo que comprueban en la entrevista. Cada pregunta indica en cuántas ofertas aparece el tema, y cada página muestra la muestra y la fecha de medición."],\
"Все открытые":["Todas las abiertas"],\
"Все профессии":["Todas las profesiones"],\
"Выберите профессию, прочитайте разборы вопросов и пройдите тест самопроверки из 5 вопросов. Для подготовки под конкретную вакансию есть тренажёр, он доступен в Standard и выше.":["Elige una profesión, lee los análisis de las preguntas y haz el test de 5 preguntas. Para prepararte para una oferta concreta está el simulador, disponible en Standard y planes superiores."],\
"Выберите свою профессию":["Elige tu profesión"],\
"Для каких профессий есть вопросы?":["¿Para qué profesiones hay preguntas?"],\
"Для профессий, по которым в каталоге достаточно вакансий с полным текстом требований — от {min} описаний. Список растёт по мере вычитки новых профессий.":["Para las profesiones con suficientes ofertas con el texto completo de requisitos en el catálogo: a partir de ",["min"]," descripciones. La lista crece a medida que se revisan nuevas profesiones."],\
"Ещё [questions] с разбором — после бесплатной регистрации. Тренажёр с ИИ под конкретную вакансию — в Standard.":["[questions] más con análisis, tras registrarte gratis. La práctica con IA para una oferta concreta está en Standard."],\
"Ещё {questions} с разбором ответа":[["questions"]," más con análisis de la respuesta"],\
"Знания и инструменты из требований вакансий":["Conocimientos y herramientas de los requisitos de las ofertas"],\
"ИИ разберёт ваш ответ по тем же критериям, что и работодатель. Тренажёр — в Standard.":["La IA revisa tu respuesta con los mismos criterios que una empresa. El simulador está en Standard."],\
"Итог":["Resultado"],\
"К каждому вопросу показано, что проверяет работодатель и как звучит сильный ответ.":["En cada pregunta se indica qué comprueba la empresa y cómo suena una buena respuesta."],\
"Как отвечать на вопросы на собеседовании?":["¿Cómo responder a las preguntas de una entrevista?"],\
"Как подготовиться к собеседованию?":["¿Cómo prepararse para una entrevista?"],\
"Какие вопросы задают на собеседовании {genitive} и как отвечать. {open} из {total} вопросов с разбором ответа открыты.":[["genitive"],": qué preguntan en la entrevista y cómo responder. ",["open"]," de ",["total"]," preguntas con análisis de la respuesta están abiertas."],\
"Какие вопросы задают на собеседовании и как на них отвечать. Вопросы сверены с требованиями реальных вакансий. У каждого показано, что им проверяют и как звучит сильный ответ, а в конце есть тест на 5 вопросов. Выберите профессию, и вопросы откроются сразу, без регистрации.":["Qué preguntan en las entrevistas y cómo responder. Las preguntas se contrastan con los requisitos de ofertas reales. Cada una indica qué se comprueba y cómo suena una buena respuesta, y al final hay un test de 5 preguntas. Elige una profesión y las preguntas se abren al instante, sin registro."],\
"Какие вопросы задают на собеседовании по вашей профессии и как на них отвечать. Разбор сильного ответа, тест без регистрации. Темы сверены с вакансиями.":["Qué preguntan en las entrevistas de tu profesión y cómo responder. Análisis de buenas respuestas y test sin registro."],\
"Какие вопросы задают на собеседовании?":["¿Qué preguntas se hacen en una entrevista?"],\
"мотивация":["motivación"],\
"Мотивация":["Motivación"],\
"Мотивация и деньги":["Motivación y salario"],\
"Найти профессию":["Buscar profesión"],\
"Найти профессию, например «бухгалтер»":["Busca una profesión, por ejemplo «contable»"],\
"Нет: первые {open} вопросов с разбором и тест самопроверки открыты. Регистрация нужна для остальных вопросов профессии; тренажёр под конкретную вакансию — в Standard и выше.":["No: las primeras ",["open"]," preguntas con análisis y el test de autoevaluación están abiertos. El registro hace falta para el resto de preguntas de la profesión; la práctica para una oferta concreta está en Standard y planes superiores."],\
"Нужна ли регистрация?":["¿Hace falta registrarse?"],\
"Ожидания по зарплате с опорой на рынок":["Expectativas salariales apoyadas en el mercado"],\
"Ответы проверяются сразу":["Las respuestas se comprueban al instante"],\
"открываются после бесплатной регистрации. Первые {open} — на этой странице целиком.":["se abren tras registrarte gratis. Las primeras ",["open"]," están completas en esta página."],\
"Открыть все вопросы с разбором — бесплатно":["Abrir todas las preguntas con análisis, gratis"],\
"Открыть ещё {count} бесплатно":["Abrir ",["count"]," más gratis"],\
"Открыть остальные вопросы":["Abrir las preguntas restantes"],\
"Откуда эти вопросы?":["¿De dónde salen estas preguntas?"],\
"Отрепетировать ответ":["Practicar la respuesta"],\
"Отрепетировать ответ в тренажёре":["Practicar la respuesta en el simulador"],\
"Отрепетировать ответы под вашу профессию":["Practica respuestas para tu profesión"],\
"Перейти к тренажёру":["Ir al simulador"],\
"По этой профессии":["Sobre esta profesión"],\
"Подготовка к собеседованию под вакансию":["Preparación para la entrevista de una oferta concreta"],\
"Показать все профессии":["Ver todas las profesiones"],\
"после регистрации":["tras el registro"],\
"Почему уходите и почему к нам":["Por qué dejas tu puesto y por qué aquí"],\
"про опыт":["experiencia"],\
"Про опыт":["Experiencia"],\
"Проверьте себя · без регистрации":["Ponte a prueba · sin registro"],\
"Профессиональные":["Técnicas"],\
"профессиональный":["técnica"],\
"Сильнее вариант [k].":["La opción [k] es mejor."],\
"Сильный ответ":["Buena respuesta"],\
"Слабый ответ":["Respuesta floja"],\
"Собеседование · {profession}":["Entrevista · ",["profession"]],\
"Собеседование · вопросы по профессиям":["Entrevista · preguntas por profesión"],\
"Составить резюме онлайн с проверкой на ATS":["Crea tu currículum online con revisión ATS"],\
"Темы сверены с требованиями {vacancies}.":["Los temas se contrastan con los requisitos de ",["vacancies"],"."],\
"Тип вопросов":["Tipo de pregunta"],\
"Тренажёр задаёт вопросы из требований выбранной вакансии, разбирает ваш ответ и собирает истории по методу STAR из вашего опыта. Тренажёр — в Standard и выше.":["El simulador hace preguntas según los requisitos de la oferta elegida, revisa tu respuesta y reúne historias STAR de tu experiencia. El simulador está en Standard y planes superiores."],\
"Тренажёр задаст вопросы по требованиям любой вакансии.":["El simulador hace preguntas según los requisitos de cualquier oferta."],\
"Тренажёр с ИИ разберёт ваши ответы под конкретную вакансию — в Standard.":["La práctica con IA revisa tus respuestas para una oferta concreta, en Standard."],\
"Тренажёр собеседования":["Simulador de entrevistas"],\
"У каждого вопроса показано, что им проверяют, и как звучит сильный ответ; у части есть слабый ответ для сравнения. На вопросы про опыт отвечайте по методу STAR, то есть ситуация, задача, действие, результат.":["Cada pregunta indica qué se comprueba y cómo suena una buena respuesta; algunas incluyen una respuesta floja para comparar. Responde las preguntas de experiencia con el método STAR: situación, tarea, acción y resultado."],\
"Частые профессии из разных сфер":["Profesiones frecuentes de distintos sectores"],\
"Четыре типа. Профессиональные проверяют знания и инструменты из требований вакансий. Вопросы про опыт звучат как «Расскажите о случае, когда…». Вопросы о мотивации выясняют, почему вы уходите и почему идёте к этому работодателю. Вопросы про деньги касаются зарплатных ожиданий.":["Cuatro tipos. Las técnicas comprueban conocimientos y herramientas de los requisitos de las ofertas. Las de experiencia suenan como «Cuéntame una ocasión en la que…». Las de motivación averiguan por qué dejas tu puesto y por qué quieres esta empresa. Las de dinero tratan tus expectativas salariales."],\
"Что проверяют:":["Qué comprueban:"],\
"site.feed.pause":["Pausar"],\
"site.feed.resume":["Reanudar"],\
"Новые вакансии из открытого каталога":["Ofertas nuevas del catálogo abierto"],\
"Присылать новые по моей профессии":["Enviarme por correo las nuevas de mi profesión"],\
"В приложении: отклик в одно нажатие, подключение LinkedIn, посты и комментарии":["En la aplicación: postúlate en un clic, conecta LinkedIn, publica y comenta"],\
"Все вопросы и ответы":["Todas las preguntas y respuestas"],\
"Вы выбираете вакансии, ИИ готовит резюме, письма и ответы на анкеты. Отклик уходит из приложения в одно нажатие.":["Tú eliges las ofertas; la IA prepara currículums, cartas y respuestas a los formularios. La candidatura sale desde la aplicación en un clic."],\
"Выберите вакансию.":["Elige la oferta."],\
"Загрузите резюме и посмотрите, на какие должности вы проходите прямо сейчас.":["Sube tu currículum y mira qué puestos respalda hoy tu experiencia."],\
"Загрузите резюме: ИИ покажет, кем вам работать и сколько там платят, найдёт <a>свежие вакансии</a> с процентом совпадения, сделает резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик.":["Sube tu currículum: la IA te muestra en qué puedes trabajar y cuánto se paga, encuentra <a>ofertas recientes</a> con su porcentaje de compatibilidad y prepara el currículum, la carta y las respuestas al formulario. Pulsas una vez y la aplicación para Mac o Windows envía la candidatura."],\
"Какую работу выбрать? Начните с резюме":["¿Qué trabajo elegir? Empieza por tu currículum"],\
"Не ищите работу. Выбирайте":["Deja de buscar. Empieza a elegir"],\
"Ответы на вопросы":["Respuestas a tus preguntas"],\
"Отклик уйдёт в одно нажатие":["Postúlate en un clic"],\
"Попробуйте без регистрации":["Prueba sin registrarte"],\
"Пять шагов от резюме до оффера":["Cinco pasos del currículum a la oferta"],\
"Скачать для":["Descargar para"],\
"Сколько работы отдать нам":["Cuánto trabajo quieres delegar"],\
"Сравнить тарифы":["Comparar planes"],\
"Сравнить тарифы подробно":["Comparar planes en detalle"],\
"Вакансии из разных источников собраны вместе, повторы убраны.":["Ofertas de distintas fuentes reunidas, sin repeticiones."],\
"Ещё города":["Más ciudades"],\
"Загрузите резюме: у каждой вакансии появится процент совпадения с вашим опытом.":["Sube tu currículum: cada oferta mostrará su compatibilidad con tu experiencia."],\
"На какие вакансии вы подходите?":["¿Con qué ofertas encajas?"],\
"Найдите свою вакансию":["Encuentra tu oferta"],\
"Один список без дублей":["Una lista sin duplicados"],\
"По городам":["Por ciudad"],\
"По профессиям в Москве":["Por profesión en Moscú"],\
"У каждой вакансии видно, насколько она совпадает с вашим опытом.":["En cada oferta ves cuánto encaja con tu experiencia."],\
"Войдите, чтобы узнать процент":["Inicia sesión para ver tu compatibilidad"],\
"Вы подходите на":["Eres compatible en un"],\
"Если резюме уже в профиле, сразу покажем совпадение с этой вакансией.":["Si tu currículum ya está en tu perfil, te mostraremos al instante cómo encajas con esta oferta."],\
"Покажем, что из вашего опыта уже подходит, а чего не хватает.":["Te mostraremos qué parte de tu experiencia ya encaja y qué falta."],\
"Создайте аккаунт и загрузите резюме. Это бесплатно.":["Crea una cuenta y sube tu currículum. Es gratis."],\
"Узнайте свой процент":["Descubre tu compatibilidad"],\
"← Назад ко входу":["← Volver a iniciar sesión"],\
"Email аккаунта":["Correo de la cuenta"],\
"Вернуться к форме входа":["Volver a iniciar sesión"],\
"Восстановление доступа":["Restablece tu contraseña"],\
"Если аккаунт существует, письмо со ссылкой отправлено на указанный email.":["Si la cuenta existe, enviamos un enlace de restablecimiento a ese correo."],\
"Запросить новую":["Pedir un enlace nuevo"],\
"Не удалось запросить восстановление доступа. Попробуйте ещё раз.":["No se pudo solicitar el restablecimiento de la contraseña. Inténtalo de nuevo."],\
"Не удалось изменить пароль. Попробуйте ещё раз.":["No se pudo cambiar la contraseña. Inténtalo de nuevo."],\
"Отправить ссылку для сброса":["Enviar enlace de restablecimiento"],\
"Отправляем…":["Enviando…"],\
"Пароли не совпадают.":["Las contraseñas no coinciden."],\
"Повторите пароль":["Repite la contraseña"],\
"Придумайте новый пароль для входа в аккаунт":["Elige una contraseña nueva para tu cuenta"],\
"Сейчас не получается отправить письмо. Напишите на support@openqareer.com":["Ahora mismo no podemos enviar el correo. Escribe a support@openqareer.com"],\
"Сохранить новый пароль":["Guardar la contraseña nueva"],\
"Укажите email, привязанный к вашему аккаунту":["Escribe el correo vinculado a tu cuenta"],\
"Вопрос по аккаунту, оплате или работе кабинета: выберите удобный канал. Поддержка отвечает в течение рабочего дня. Частые ответы собраны в разделе <a>«Вопросы и ответы»</a>.":["¿Una pregunta sobre tu cuenta, el pago o el espacio de trabajo? Elige el canal que prefieras. Soporte responde en el transcurso de un día hábil. Las respuestas frecuentes están en <a>«Preguntas y respuestas»</a>."],\
"Вступить в группу":["Unirte al grupo"],\
"Группа пользователей OpenQareer: новости продукта, идеи и обсуждения.":["Grupo de usuarios de OpenQareer: novedades del producto, ideas y debates."],\
"Для вопросов по оплате, данным и аккаунту. Возврат денег тоже по письму. Пишите с адреса, на который зарегистрирован аккаунт.":["Para dudas sobre pagos, datos y tu cuenta. Los reembolsos también se piden por correo. Escribe desde la dirección con la que registraste la cuenta."],\
"Ещё не зарегистрированы?":["¿Aún no te has registrado?"],\
"Как выгрузить или удалить данные":["Cómo descargar o eliminar tus datos"],\
"Как найти удалённую работу":["Cómo encontrar trabajo en remoto"],\
"Как отменить подписку":["Cómo cancelar la suscripción"],\
"Как проверить резюме на ATS":["Cómo revisar tu currículum para un ATS"],\
"Как связаться с поддержкой":["Cómo contactar con soporte"],\
"Как установить приложение на Mac":["Cómo instalar la aplicación en Mac"],\
"Не присылайте пароли и данные банковских карт: поддержка их не запрашивает.":["No envíes contraseñas ni datos de tarjetas bancarias: soporte no los pide."],\
"Опишите, что делали и что произошло, по шагам.":["Describe paso a paso qué hiciste y qué pasó."],\
"Открыть @openqareer_bot":["Abrir @openqareer_bot"],\
"персональные данные":["datos personales"],\
"Поддержка OpenQareer":["Soporte de OpenQareer"],\
"Поддержка OpenQareer: support@openqareer.com, Telegram-бот @openqareer_bot. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["Soporte de OpenQareer: support@openqareer.com y el bot de Telegram @openqareer_bot. Respondemos en el transcurso de un día hábil a preguntas sobre currículum, ofertas y planes."],\
"Поддержка OpenQareer: support@openqareer.com. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["Soporte de OpenQareer: support@openqareer.com. Respondemos en el transcurso de un día hábil a preguntas sobre currículum, ofertas y planes."],\
"Поддержка OpenQareer: почта и Telegram-бот":["Soporte de OpenQareer: correo y bot de Telegram"],\
"Поддержка OpenQareer: почта, Telegram-бот и сообщество":["Soporte de OpenQareer: correo, bot de Telegram y comunidad"],\
"Приложите снимок экрана, если что-то выглядит не так.":["Adjunta una captura de pantalla si algo no se ve bien."],\
"Соберите профиль из резюме и посмотрите подходящие вакансии.":["Crea tu perfil a partir del currículum y mira las ofertas que encajan."],\
"согласие":["consentimiento"],\
"Сообщество":["Comunidad"],\
"Уведомления об откликах и интервью приходят в Telegram. Вопросы поддержки пишите на почту.":["Las notificaciones de candidaturas y entrevistas llegan por Telegram. Las preguntas a soporte, por correo."],\
"Укажите email аккаунта.":["Indica el email de tu cuenta."],\
"Чтобы ответ пришёл быстрее":["Para recibir respuesta antes"],\
"{countries}. Если для страны нет проверенного правила, карточка так и говорит и даёт официальный источник.":[["countries"],". Si no hay una norma verificada para un país, la tarjeta lo dice y enlaza a la fuente oficial."],\
"Вакансии в стране":["Ofertas en el país"],\
"Вопросы о релокации":["Preguntas sobre reubicación"],\
"Документы и вакансии в стране":["Documentos y ofertas en el país"],\
"Зарплата на руки и сравнение двух-трёх стран рядом.":["Salario neto y comparación de dos o tres países."],\
"Как найти работу за границей?":["¿Cómo encontrar trabajo en el extranjero?"],\
"Какие страны вы оцениваете?":["¿Qué países evaluáis?"],\
"Нет. Мы сверяем ваши ответы с официальными правилами и показываем, какие пути открыты. Решение принимает консульство или миграционная служба страны.":["No. Contrastamos tus respuestas con la normativa oficial y mostramos qué vías tienes abiertas. La decisión la toma el consulado o el servicio de migración del país."],\
"Ограничения профиля":["Limitaciones del perfil"],\
"Ответы из шести вопросов уже будут в анкете, начинать заново не придётся.":["Tus respuestas a las seis preguntas ya estarán en el formulario: no tendrás que empezar de cero."],\
"После регистрации":["Tras registrarte"],\
"С релокацией и спонсорством визы, с процентом совпадения с вашим резюме.":["Con reubicación y patrocinio de visado, y el porcentaje de coincidencia con tu currículum."],\
"Что в вашем опыте и дипломе мешает и как это обойти.":["Qué frena en tu experiencia y tu título, y cómo resolverlo."],\
"Что нужно для вашего пути и для семьи, по официальным источникам.":["Qué exigen tu vía y tu familia, según fuentes oficiales."],\
"Экономика переезда":["Las cuentas de la mudanza"],\
"Это гарантия, что мне дадут визу?":["¿Me garantiza esto que me darán el visado?"],\
"Как найти работу за границей":["Cómo encontrar trabajo en el extranjero"],\
"Как уезжают работать":["Cómo se va la gente a trabajar fuera"],\
"Не рейтинг «лучших стран», а пути релокации, которые открыты именно вам, с вашим гражданством, профессией, языком и семьёй. По официальным правилам, у каждой цифры есть источник.":["No es un ranking de «los mejores países», sino las vías de reubicación abiertas para ti, con tu nacionalidad, profesión, idioma y familia. Según la normativa oficial, y cada cifra tiene su fuente."],\
"Оценка переезда · 6 вопросов · без регистрации":["Estimación de mudanza · 6 preguntas · sin registro"],\
"Работа за границей и релокация, пути по странам | OpenQareer":["Trabajar en el extranjero y reubicación: vías por país | OpenQareer"],\
"Работа за границей: в какую страну вы можете переехать":["Trabajar en el extranjero: a qué país puedes mudarte"],\
"Хотите сравнить зарплаты после налогов?":["¿Quieres comparar sueldos después de impuestos?"],\
"Шесть вопросов о работе за границей. По каждой стране лучший путь релокации, требования с официальным источником и зарплата до налогов.":["Seis preguntas sobre trabajar en el extranjero. Para cada país, la mejor vía de reubicación, requisitos con fuente oficial y salario bruto."],\
" · лучше всего подходит":[" · la mejor opción"],\
", проверено {date}":[", comprobado el ",["date"]],\
"{years, plural, one {# лет опыта} few {# лет опыта} many {# лет опыта} other {# лет опыта}}":[["years","plural",{"one":["#"," año de experiencia"],"many":["#"," años de experiencia"],"other":["#"," años de experiencia"]}]],\
"+ Добавить страну":["+ Añadir país"],\
"= до налогов":["= bruto"],\
"10+ лет опыта":["10+ años de experiencia"],\
"английский {level}":["inglés ",["level"]],\
"без английского":["sin inglés"],\
"без диплома":["sin título"],\
"Ваш результат":["Tu resultado"],\
"Два пути, которые вам открыты":["Dos vías abiertas para ti"],\
"Добавить страну":["Añadir país"],\
"Зарплата здесь считается в {needed}.":["Aquí el sueldo se calcula en ",["needed"],"."],\
"Источник:":["Fuente:"],\
"Курс на {date}.":["Tipo de cambio a ",["date"],"."],\
"Можно сравнить до трёх стран":["Puedes comparar hasta tres países"],\
"Налога на доход нет: на руки":["Sin impuesto sobre la renta: neto"],\
"Нужно проверить":["Por comprobar"],\
"Ответы: {summary}.":["Respuestas: ",["summary"],"."],\
"Полная оценка в Pro":["Estimación completa en Pro"],\
"Полная оценка переезда с документами и ограничениями профиля доступна в Pro.":["La estimación completa de tu mudanza, con documentos y limitaciones del perfil, está disponible en Pro."],\
"Посчитать в {needed}":["Calcular en ",["needed"]],\
"Предварительная оценка по 6 ответам":["Estimación preliminar con 6 respuestas"],\
"Препятствие":["Obstáculo"],\
"признание диплома, документы для партнёра, вакансии в стране под вашу профессию и сколько стоит жизнь. Это следующий шаг — ваши 6 ответов перенесутся в полную анкету.":["homologación del título, documentos para tu pareja, ofertas en el país para tu profesión y cuánto cuesta vivir. Es el siguiente paso: tus 6 respuestas pasarán al formulario completo."],\
"Пример результата":["Ejemplo de resultado"],\
"Проверенного пути нет":["No hay vía verificada"],\
"Путь, который вам открыт":["La vía abierta para ti"],\
"с дипломом":["con título"],\
"Скопируйте адрес страницы":["Copia la dirección de la página"],\
"Сравнить страны:":["Comparar países:"],\
"Страны для сравнения":["Países para comparar"],\
"Сумма указана в {entered}, зарплата здесь в {needed}: курс без источника не берём.":["Indicaste el importe en ",["entered"]," y aquí el sueldo es en ",["needed"],": no usamos tipos de cambio sin fuente."],\
"Три пути, которые вам открыты":["Tres vías abiertas para ti"],\
"Убрать {country}":["Quitar ",["country"]],\
"хочу {amount} на руки":["quiero ",["amount"]," netos"],\
"Что ещё не учтено.":["Lo que aún no está incluido."],\
"Чтобы {net} на руки, нужно до налогов в месяц (ставки {year})":["Para ",["net"]," netos necesitas al mes en bruto (tipos de ",["year"],")"],\
"10 лет и больше":["10 años o más"],\
"2–4 года":["2–4 años"],\
"5–9 лет":["5–9 años"],\
"A2 — базовый":["A2 — básico"],\
"B1 — средний":["B1 — intermedio"],\
"B2 — рабочий":["B2 — profesional"],\
"C1 и выше":["C1 o superior"],\
"IT и разработка":["IT y desarrollo"],\
"Английский: {value}":["Inglés: ",["value"]],\
"Ваши ответы":["Tus respuestas"],\
"Вопрос {step} из {total}":["Pregunta ",["step"]," de ",["total"]],\
"Вы переезжаете один или с семьёй?":["¿Te mudas por tu cuenta o en familia?"],\
"Гражданство: {value}":["Nacionalidad: ",["value"]],\
"До {max} стран — по карточке на каждую.":["Hasta ",["max"]," países, con una tarjeta para cada uno."],\
"До 2 лет":["Hasta 2 años"],\
"Другая профессия":["Otra profesión"],\
"Есть диплом":["Tengo título"],\
"Инженерия и производство":["Ingeniería y producción"],\
"Какие страны рассматриваете?":["¿Qué países te interesan?"],\
"Какое у вас гражданство?":["¿Cuál es tu nacionalidad?"],\
"Какой у вас английский?":["¿Qué nivel de inglés tienes?"],\
"Кем вы работаете?":["¿A qué te dedicas?"],\
"Медицина":["Sanidad"],\
"Назад":["Atrás"],\
"Не знаю английский":["No sé inglés"],\
"Нет диплома":["No tengo título"],\
"Один":["Solo yo"],\
"около минуты":["alrededor de un minuto"],\
"Опыт в профессии":["Experiencia en la profesión"],\
"Пока не знаю":["Aún no lo sé"],\
"Показать пути":["Ver vías"],\
"Продажи и маркетинг":["Ventas y marketing"],\
"Профессия: {value}":["Profesión: ",["value"]],\
"С партнёром":["Con mi pareja"],\
"С партнёром и детьми":["Con mi pareja e hijos"],\
"Сколько вы хотите получать на руки?":["¿Cuánto quieres cobrar neto?"],\
"Сумма на руки в месяц":["Importe neto mensual"],\
"Финансы и бухгалтерия":["Finanzas y contabilidad"],\
"{year}, проверено {date}":[["year"],", comprobado el ",["date"]],\
"Аренда":["Alquiler"],\
"Вопросы о расчёте зарплаты":["Preguntas sobre el cálculo del salario"],\
"Все {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":["Los ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}]],\
"Вторая страна":["Segundo país"],\
"Выбираете страну для работы?":["¿Estás eligiendo país para trabajar?"],\
"дефицит":["déficit"],\
"Зарплата до налогов":["Salario bruto"],\
"Зарплата до налогов в месяц":["Salario bruto mensual"],\
"Зарплата до налогов, {symbol}/мес":["Salario bruto, ",["symbol"],"/mes"],\
"Из них социальные взносы":["De ello, cotizaciones sociales"],\
"Источник: {source}. Расчёт для найма, без ИП и digital nomad.":["Fuente: ",["source"],". Cálculo para asalariados, no para autónomos ni nómadas digitales."],\
"Источники для страны «{country}»":["Fuentes de «",["country"],"»"],\
"Личные расходы и остаток":["Gastos personales y remanente"],\
"На руки в месяц":["Neto al mes"],\
"На руки в месяц, в среднем за год":["Neto al mes, promedio anual"],\
"На руки за год":["Neto anual"],\
"Нагрузка: {rate}":["Carga fiscal: ",["rate"]],\
"Найти подходящие вакансии":["Encontrar empleos adecuados"],\
"Налоги и взносы за год":["Impuestos y cotizaciones al año"],\
"НДФЛ за год":["Impuesto sobre la renta al año"],\
"не выросла":["no se alcanza"],\
"Основные {count}":["Principales ",["count"]],\
"Остаток:":["Queda:"],\
"Оцените пути переезда":["Evalúa tus vías de reubicación"],\
"По месяцам":["Por meses"],\
"Расчёт для найма.":["Cálculo para asalariados."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года.":["Cálculo del salario neto en ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}]," con los tipos de 2026."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}}. НДФЛ России по месяцам и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}} по ставкам 2026 года. Выбираете страну для работы?":["Cálculo del salario neto en ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}],". El impuesto ruso por meses y ",["rest","plural",{"one":["#"," país más"],"other":["#"," países más"]}]," con los tipos de 2026. ¿Estás eligiendo país para trabajar?"],\
"Скопировать ссылку на расчёт":["Copiar enlace del cálculo"],\
"Сохранить страну для подбора вакансий":["Guardar el país para buscar ofertas"],\
"Сравнение и источники ставок":["Comparación y fuentes de los tipos"],\
"Ставка 15 % с месяца":["Tipo del 15 % desde el mes"],\
"Страховка":["Seguro"],\
"Сумма на руки":["Importe neto"],\
"Считать от":["Calcular desde"],\
"вакансий с вилкой":["ofertas con rango salarial"],\
"Вилки по уровням":["Rangos salariales por nivel"],\
"Выборка":["Muestra"],\
"Годовые суммы в долларах США.":["Importes anuales en dólares estadounidenses."],\
"Зарплата в вакансиях":["Sueldo en las ofertas"],\
"Медиана верхней границы":["Mediana del límite superior"],\
"Медиана нижней границы":["Mediana del límite inferior"],\
"По странам":["Por país"],\
"Половина вакансий":["La mitad de las ofertas"],\
"Профессии в США":["Profesiones en Estados Unidos"],\
"Профессия":["Profesión"],\
": оценка профиля и ролей, подбор вакансий и 2 отклика в месяц без срока.":[": evaluación de tu perfil y puestos, selección de ofertas y 2 candidaturas al mes, sin límite de tiempo."],\
"Входит":["Incluido"],\
"Начните с Free":["Empieza con Free"],\
"Не входит":["No incluido"],\
"Не уверены, что нужно платить?":["¿No sabes si te hace falta pagar?"],\
"Роли, резюме и отклик в одно нажатие есть на всех тарифах. Standard добавляет тренировки и «Хочу в компанию», Pro все роли и подготовку к собеседованиям. Max снимает лимит на резюме, письма и тренировки, ведёт LinkedIn, разбирает интервью и помогает торговаться за оффер.":["Puestos, currículum y candidatura en un clic están en todos los planes. Standard añade práctica y «Empresas objetivo»; Pro, todos los puestos y preparación de entrevistas. Max elimina el límite de currículums, cartas y práctica, gestiona LinkedIn, analiza entrevistas y ayuda a negociar la oferta de trabajo."],\
"Сравнение":["Comparación"],\
"Тариф для сравнения":["Plan para comparar"],\
"Что входит в каждый тариф":["Qué incluye cada plan"],\
"Что умеет OpenQareer":["Qué sabe hacer OpenQareer"],\
"Без регистрации уже доступны:":["Ya disponibles sin registro:"],\
"вопросы на собеседовании":["preguntas de entrevista"],\
"ИИ собирает отклик, вы нажимаете один раз, приложение отправляет. Без вашего нажатия ничего не уйдёт.":["La IA prepara la candidatura, haces un clic y la aplicación la envía. Sin tu clic no se envía nada."],\
"Как работают отклики":["Cómo funcionan las candidaturas"],\
"калькулятор зарплаты на руки":["calculadora de salario neto"],\
"Начните бесплатно: должности под ваш опыт, вакансии и 2 отклика в месяц с резюме и письмом. Нужно больше откликов, ролей и тренировок? Выберите платный тариф.":["Empieza gratis: puestos según tu experiencia, ofertas y 2 candidaturas al mes con currículum y carta. ¿Necesitas más candidaturas, puestos y práctica? Elige un plan de pago."],\
"Об оплате":["Sobre los pagos"],\
"От выбора роли до оффера: тарифы OpenQareer":["De elegir el puesto a la oferta de trabajo: planes de OpenQareer"],\
"Отклик в одно нажатие":["Candidatura en un clic"],\
"оценка переезда":["evaluación de reubicación"],\
"Тарифы, листаются вбок":["Planes, desliza hacia los lados"],\
"Шаги, листаются вбок":["Pasos, desliza hacia los lados"],\
"Введите код":["Escribe el código"],\
"Код из приложения или резервный код":["Código de tu app de autenticación o código de respaldo"],\
"Не удалось войти. Повторите попытку.":["No se pudo iniciar sesión. Inténtalo de nuevo."],\
"Free остаётся с вами навсегда, карта не нужна: оценка профиля, должности, подбор по одной роли, 2 отклика в месяц с резюме и письмом. Что дают платные тарифы, смотрите на странице <a>«Тарифы»</a>.":["Free es tuyo para siempre y no hace falta tarjeta: evaluación del perfil, puestos, selección para un puesto y 2 candidaturas al mes con currículum y carta. Lo que ofrecen los planes de pago está en la página <a>«Planes»</a>."],\
"OpenQareer ищет работу с ИИ: роли по опыту, резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Кто делает сервис и откуда данные.":["OpenQareer busca empleo con IA: puestos según tu experiencia, currículum para la oferta, carta de presentación y candidatura en un clic. Quién crea el servicio y de dónde salen los datos."],\
"OpenQareer основал Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции.":["OpenQareer fue fundado por Alexey Denisov, responsable de tecnología y operaciones de TI durante quince años."],\
"OpenQareer по резюме показывает, кем вам работать и сколько там платят, находит вакансии и готовит отклик: резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение его отправляет.":["A partir de tu currículum, OpenQareer te muestra en qué puedes trabajar y cuánto se paga, encuentra ofertas y prepara la candidatura: currículum, carta y respuestas al cuestionario. Haces un clic y la aplicación la envía."],\
"Алексей Денисов":["Alexey Denisov"],\
"Алексей Денисов, основатель OpenQareer":["Alexey Denisov, fundador de OpenQareer"],\
"Вакансии без дублей.":["Ofertas sin duplicados."],\
"Вакансии.":["Ofertas."],\
"Вопрос о смене профессии или следующем шаге, когда нужен разговор, а не список.":["Una duda sobre cambiar de profesión o sobre el siguiente paso, cuando necesitas una conversación y no una lista."],\
"Вопросы с разбором сильного ответа, тренировки по STAR и разговор о деньгах. Объём зависит от тарифа.":["Preguntas con el análisis de una buena respuesta, práctica con STAR y conversación sobre dinero. El alcance depende del plan."],\
"Все статьи":["Todos los artículos"],\
"Всё, что обычно собираешь по пяти сайтам, в одном месте.":["Todo lo que sueles reunir en cinco sitios, en un solo lugar."],\
"Вы видите резюме и письмо до отправки и можете поправить любую строку.":["Ves el currículum y la carta antes del envío y puedes corregir cualquier línea."],\
"Вы принимаете решения. Мы готовим материалы.":["Tú decides. Nosotros preparamos los materiales."],\
"Выгрузите их и удалите вместе с аккаунтом в настройках.":["Descárgalos y bórralos junto con tu cuenta en los ajustes."],\
"Годовой отчёт":["Informe anual"],\
"Да, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик. Без нажатия ничего не уходит.":["Sí, cuando haces clic. La IA prepara el currículum, la carta y las respuestas al cuestionario, haces un solo clic y la aplicación para Mac o Windows envía la candidatura. Sin tu clic no se envía nada."],\
"Данные ваши.":["Los datos son tuyos."],\
"Для тех, кто не знает, какую работу выбрать, меняет профессию или хочет новую роль, но не понимает, с чего начать.":["Para quienes no saben qué trabajo elegir, cambian de profesión o quieren un nuevo puesto pero no saben por dónde empezar."],\
"Доски компаний, открытые ленты и LinkedIn в одном списке. У каждой процент совпадения.":["Páginas de empleo de empresas, fuentes abiertas y LinkedIn en una sola lista. Cada oferta con su porcentaje de compatibilidad."],\
"Доски компаний, открытые ленты, hh.ru и LinkedIn в одном списке. У каждой процент совпадения.":["Páginas de empleo de empresas, fuentes abiertas y LinkedIn en una sola lista. Cada oferta con su porcentaje de compatibilidad."],\
"Живой каталог.":["Catálogo vivo."],\
"Загрузите резюме или расскажите о себе. Первый результат бесплатно.":["Sube tu currículum o cuéntanos sobre ti. El primer resultado es gratis."],\
"Зарплаты — это вилки из вакансий.":["Los salarios son rangos de las ofertas."],\
"Зарплаты по этим ролям.":["Salarios de estos puestos."],\
"И размер выборки.":["Y el tamaño de la muestra."],\
"Из разных источников, в одном списке, у каждой процент совпадения с вашим опытом.":["De distintas fuentes, en una sola lista, cada una con su compatibilidad con tu experiencia."],\
"ИИ карьерный консультант.":["Coach de carrera con IA."],\
"Источник и дата у каждой цифры":["Fuente y fecha en cada cifra"],\
"Каждая вакансия называет источник и дату наблюдения.":["Cada oferta indica la fuente y la fecha de observación."],\
"Каждая вакансия называет источник и дату наблюдения. Одна вакансия сравнивается как одна, это не анализ рынка.":["Cada oferta indica la fuente y la fecha de observación. Una sola oferta se compara como una sola; no es un análisis de mercado."],\
"Каждая цифра в отчётах названа с источником, датой и размером выборки, метод описан на странице <a>«Как мы считаем»</a>. Одна вакансия сравнивается как одна, это не анализ рынка.":["Cada cifra de los informes indica fuente, fecha y tamaño de la muestra, y el método se describe en la página <a>«Cómo calculamos»</a>. Una sola oferta se compara como una sola; no es un análisis de mercado."],\
"Как мы считаем":["Cómo calculamos"],\
"Как сменить профессию в 30–35 лет":["Cómo cambiar de profesión a los 30 o 35 años"],\
"Как собираем, сводим дубли и пересчитываем, и что цифры не показывают. Это срез нашего каталога, а не весь рынок.":["Cómo recopilamos, eliminamos duplicados y recalculamos, y qué no muestran las cifras. Es una foto de nuestro catálogo, no de todo el mercado."],\
"Как это выглядит:":["Así funciona:"],\
"Калькулятор «на руки» считает по ставкам 2026 года, для {count} стран, со ссылками на официальные источники.":["La calculadora de salario neto usa los tipos de 2026 para ",["count"]," países, con enlaces a fuentes oficiales."],\
"Карта не нужна.":["No hace falta tarjeta."],\
"Кем можно работать с вашим опытом":["En qué puedes trabajar con tu experiencia"],\
"Кем работать.":["En qué trabajar."],\
"Кто делает OpenQareer?":["¿Quién crea OpenQareer?"],\
"Кто и для чего этот сервис?":["¿Para quién es este servicio y para qué sirve?"],\
"Кто стоит за OpenQareer":["Quién está detrás de OpenQareer"],\
"Метод открыт.":["El método es público."],\
"Можно ли доверять зарплатам и процентам совпадения?":["¿Se puede confiar en los salarios y los porcentajes de compatibilidad?"],\
"Мы собираем вакансии, сводим дубли и пересчитываем цифры. Это срез нашего каталога, а не весь рынок.":["Recopilamos ofertas, eliminamos duplicados y recalculamos las cifras. Es una foto de nuestro catálogo, no de todo el mercado."],\
"Налоги зависят от страны.":["Los impuestos dependen del país."],\
"Налоги по официальным ставкам.":["Impuestos según los tipos oficiales."],\
"Начните с роли, которую хотите получить":["Empieza por el puesto que quieres conseguir"],\
"Нет источника, даты и размера выборки — нет цифры. Это правило, а не обещание на словах.":["Sin fuente, fecha y tamaño de la muestra no hay cifra. Es una regla, no una promesa de palabra."],\
"Ничего не уйдёт без вашего нажатия.":["Nada se envía sin tu clic."],\
"О сервисе OpenQareer: поиск работы с ИИ и его автор":["Sobre OpenQareer: búsqueda de empleo con IA y su autor"],\
"Обычно поиск работы идёт наоборот. Сначала десятки вкладок с вакансиями, потом сомнения: подхожу ли, сколько там платят, что писать в письме. Мы разворачиваем порядок. Сначала вы выбираете роль, потом получаете всё, что нужно для отклика.":["La búsqueda de empleo suele ir al revés. Primero decenas de pestañas con ofertas, luego las dudas: si encajas, cuánto pagan, qué escribir en la carta. Nosotros invertimos el orden. Primero eliges el puesto y después recibes todo lo que necesitas para postularte."],\
"основатель":["fundador"],\
"Основатель Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции. Его страница и все статьи открыты: <a>Алексей Денисов</a>.":["Fundado por Alexey Denisov, responsable de tecnología y operaciones de TI durante quince años. Su página y todos sus artículos son públicos: <a>Alexey Denisov</a>."],\
"Отклик.":["Candidatura."],\
"Откуда у нас цифры и можно ли им верить?":["¿De dónde salen nuestras cifras y son fiables?"],\
"Отправляет ли OpenQareer отклики за меня?":["¿OpenQareer envía candidaturas por mí?"],\
"Подготовка к собеседованию.":["Preparación para la entrevista."],\
"Покажем должности, на которые вы проходите, даже если не знаете, куда идти, и зарплаты по ним.":["Te mostramos los puestos que respalda tu experiencia, aunque no sepas hacia dónde ir, y sus sueldos."],\
"Показываем медиану вилок, только когда данных хватает для сравнения. Размер выборки указан у каждой профессии.":["Mostramos la mediana de los rangos solo cuando hay datos suficientes para comparar. El tamaño de la muestra aparece en cada profesión."],\
"Пополняется каждый день из прямых досок компаний, открытых лент и LinkedIn.":["Se actualiza cada día desde las páginas de empleo de empresas, fuentes abiertas y LinkedIn."],\
"Пополняется каждый день из прямых досок компаний, открытых лент, hh.ru и LinkedIn. Актуальное число вакансий, компаний и источников с датой обновления — в годовом отчёте.":["Se actualiza cada día desde las páginas de empleo de empresas, fuentes abiertas y LinkedIn. El número actual de ofertas, empresas y fuentes, con su fecha de actualización, está en el informe anual."],\
"Проверка на ATS и текст из ваших подтверждённых фактов, без выдуманного опыта.":["Revisión ATS y texto basado en tus datos confirmados, sin experiencia inventada."],\
"Профиль видите только вы, работодатели его не видят. Данные можно выгрузить и удалить вместе с аккаунтом. Условия описаны в <a>документах</a>.":["Solo tú ves tu perfil; las empresas no lo ven. Puedes descargar tus datos y eliminarlos junto con la cuenta. Las condiciones se describen en los <a>documentos</a>."],\
"Профиль видите только вы.":["Solo tú ves tu perfil."],\
"Пятнадцать лет отвечал за технологии и ИТ-операции в крупных компаниях: энергетика, облачные сервисы, корпоративное образование. Работал с компаниями Россети Цифра, VK Tech и Корпоративным университетом Сбербанка, а также в Kaspersky. Сооснователь Fishance Berhad (Малайзия). Привык к сложным сервисам, командам и поддержке клиентов, поэтому делает OpenQareer так, чтобы выбор роли опирался на данные, а не на догадки.":["Durante quince años fue responsable de tecnología y operaciones de TI en grandes empresas: energía, servicios en la nube y formación corporativa. Trabajó con Rosseti Digital, VK Tech y la Universidad Corporativa de Sberbank, así como en Kaspersky. Cofundador de Fishance Berhad (Malasia). Su experiencia con servicios complejos, equipos y atención al cliente guía OpenQareer para que la elección del puesto se base en datos y no en suposiciones."],\
"Работодатели его не видят, отклик получает только та компания, куда вы его отправили. Данные мы не продаём и не передаём.":["Las empresas no lo ven; la candidatura solo la recibe la empresa a la que la enviaste. No vendemos ni compartimos tus datos."],\
"Резюме и письмо готовит ИИ.":["La IA prepara el currículum y la carta."],\
"Резюме и письмо под вакансию.":["Currículum y carta para la oferta."],\
"Резюме или рассказ о себе.":["Currículum o un relato sobre ti."],\
"Резюме под вакансию, письмо и ответы на анкету готовит ИИ. Отправка в одно нажатие.":["La IA prepara el currículum para la oferta, la carta y las respuestas al cuestionario. Envío en un clic."],\
"Решение о найме принимает компания. Мы не обещаем интервью, оффер или трудоустройство.":["La decisión de contratar es de la empresa. No prometemos entrevistas, ofertas de trabajo ni empleo."],\
"Роли под ваш опыт.":["Puestos según tu experiencia."],\
"Сервис, который по резюме показывает, кем можно работать, сколько там платят и какие вакансии подходят, и готовит резюме и письмо под вакансию. Это не кадровое агентство и не работодатель: решение о найме принимает компания.":["Un servicio que, a partir de tu currículum, muestra en qué puedes trabajar, cuánto se paga y qué ofertas encajan, y prepara el currículum y la carta para la oferta. No es una agencia de empleo ni un empleador: la decisión de contratar es de la empresa."],\
"Сколько платят на вашей должности и в вашем городе, с датой и размером выборки.":["Cuánto se paga en tu puesto y en tu ciudad, con fecha y tamaño de la muestra."],\
"Сколько стоит и что бесплатно?":["¿Cuánto cuesta y qué es gratis?"],\
"Соберём резюме из вашего опыта и проверим его на ATS.":["Armamos un currículum con tu experiencia y lo revisamos para ATS."],\
"Собеседование.":["Entrevista."],\
"Статьи автора о том, кем работать и как сменить профессию:":["Artículos del autor sobre en qué trabajar y cómo cambiar de profesión:"],\
"Статьи о поиске работы:":["Artículos sobre la búsqueda de empleo:"],\
"Сумму на руки проверяйте по официальным источникам своей страны.":["Comprueba el importe neto en las fuentes oficiales de tu país."],\
"Текст собирается только из подтверждённых вами фактов. Любую строку можно исправить или убрать.":["El texto se crea solo con los datos que confirmaste. Puedes corregir o quitar cualquier línea."],\
"Тренировки и подготовка к разговору о деньгах.":["Práctica y preparación para hablar de dinero."],\
"Увидите должности, которые подтверждает ваш опыт уже сейчас, и чего не хватает до соседних.":["Verás los puestos que tu experiencia ya respalda y lo que te falta para los cercanos."],\
"Факты резюме подтверждаете вы.":["Tú confirmas los datos del currículum."],\
"Частые вопросы о сервисе":["Preguntas frecuentes sobre el servicio"],\
"Часть инструментов работает сразу, без аккаунта.":["Algunas herramientas funcionan de inmediato, sin cuenta."],\
"Что вы контролируете сами":["Lo que controlas tú"],\
"Что вы получите":["Lo que obtienes"],\
"Что с моими данными?":["¿Qué pasa con mis datos?"],\
"Что такое OpenQareer?":["¿Qué es OpenQareer?"],\
"Это можно посмотреть без аккаунта.":["Esto se puede ver sin cuenta."],\
"ATS — система, через которую компании принимают отклики. Она разбирает резюме на поля и ищет ключевые слова из вакансии. Простая вёрстка в одну колонку и слова из требований — главное.":["Un ATS es el sistema con el que las empresas reciben candidaturas. Divide el currículum en campos y busca palabras clave de la oferta. Lo principal: un diseño simple a una columna y las palabras de los requisitos."],\
"Free — бесплатно, без срока и без карты. Платные тарифы — от {price} в месяц.":["Free es gratis, sin límite de tiempo y sin tarjeta. Los planes de pago, desde ",["price"]," al mes."],\
"Free остаётся с вами навсегда, карта не нужна. В нём оценка профиля, должности, на которые вы проходите, подбор вакансий по одной роли с процентом совпадения и 2 отклика в месяц с резюме и письмом под вакансию.":["Free se queda contigo para siempre, sin tarjeta. Incluye la evaluación de tu perfil, los puestos que respalda tu experiencia, ofertas recomendadas para un puesto con su porcentaje de compatibilidad y 2 candidaturas al mes con currículum y carta adaptados a la oferta."],\
"site.faq.topic.apply":["Candidatura"],\
"В кабинете, в разделе «Согласия и данные»: там можно скачать свои данные файлом и удалить аккаунт.":["En tu espacio, en «Consentimientos y datos»: allí puedes descargar tus datos en un archivo y eliminar la cuenta."],\
"В какую страну переехать работать?":["¿A qué país mudarse a trabajar?"],\
"В России в 2026 году НДФЛ прогрессивный: 13 % с дохода до 2,4 млн ₽ за год, 15 % — с части от 2,4 до 5 млн ₽ и выше по шкале. Точнее — в калькуляторе.":["En Rusia, en 2026, el impuesto sobre la renta es progresivo: 13 % sobre ingresos de hasta 2,4 millones ₽ al año, 15 % sobre la parte entre 2,4 y 5 millones ₽, y sigue subiendo según la escala. Los detalles están en la calculadora."],\
"В России его часто ждут, в США и Великобритании фото лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["En Rusia suele esperarse; en EE. UU. y el Reino Unido es mejor no ponerla. Si la pones, que sea neutra y profesional, sin fotos de vacaciones recortadas."],\
"В тот же день — короткое письмо с благодарностью и одной мыслью из разговора. Запишите, какие вопросы застали врасплох: они повторятся.":["El mismo día, un mensaje breve de agradecimiento con una idea de la conversación. Anota las preguntas que te pillaron por sorpresa: volverán a aparecer."],\
"Вакансии по профессиям":["Ofertas por profesión"],\
"Вилки по профессиям":["Rangos salariales por profesión"],\
"Возьмите образец как порядок блоков, а не как готовый текст: должность, результаты с цифрами, опыт, навыки. Свои факты поставьте на место примеров, иначе резюме ничем не отличается от сотни таких же.":["Usa el modelo como orden de los bloques, no como texto listo: puesto, resultados con cifras, experiencia, habilidades. Sustituye los ejemplos por tus propios datos; si no, tu currículum no se distinguirá de cien iguales."],\
"Вопросы по профессиям":["Preguntas por profesión"],\
"Вопросы с разбором ответов":["Preguntas con respuestas explicadas"],\
"Выпишите не должности, а задачи и результаты за последние 3–5 лет. Те же задачи на рынке называются по-разному: руководитель отдела продаж, head of sales, коммерческий директор. Ищите вакансии по задачам, а не только по старому названию.":["No anotes cargos, sino tareas y resultados de los últimos 3 a 5 años. Las mismas tareas reciben nombres distintos en el mercado: jefe de ventas, head of sales, director comercial. Busca ofertas por tareas y no solo por tu cargo anterior."],\
"Где искать вакансии?":["¿Dónde buscar ofertas?"],\
"Где искать работу, кроме hh.ru?":["¿Dónde buscar trabajo además de los portales habituales?"],\
"Где найти стажировку?":["¿Dónde encontrar prácticas?"],\
"Да, и это ожидаемо. Опирайтесь на рынок и на второй оффер, если он есть. Обсуждать можно не только деньги: премию, дату выхода, удалённые дни.":["Sí, y es lo esperable. Apóyate en el mercado y en una segunda oferta de trabajo, si la tienes. No solo se negocia el dinero: también el bono, la fecha de incorporación y los días en remoto."],\
"Да, напишите на support@openqareer.com. Если отмените платный тариф, профиль и история останутся на Free.":["Sí, escribe a support@openqareer.com. Si cancelas un plan de pago, tu perfil y tu historial quedan en Free."],\
"Да: частичная занятость, проектная работа и стажировки на 20 часов в неделю. Выбирайте работу, которая потом попадёт в резюме.":["Sí: media jornada, trabajo por proyectos y prácticas de 20 horas a la semana. Elige un trabajo que luego puedas incluir en tu currículum."],\
"Должность, которую ищете, 3–5 главных результатов с цифрами, опыт в обратном порядке и навыки словами из вакансий. Одна-две страницы, контакты и — если это принято в вашей стране — нейтральное фото.":["El puesto que buscas, de 3 a 5 logros principales con cifras, la experiencia en orden inverso y las habilidades con las palabras de las ofertas. Una o dos páginas, los datos de contacto y, si es habitual en tu país, una foto neutra."],\
"Если его просят — обязательно. Если нет — короткое письмо всё равно выделяет отклик среди сотен пустых.":["Si la piden, es obligatoria. Si no, una carta breve igualmente destaca tu candidatura entre cientos vacías."],\
"Зависит от рынка и уровня. Ориентир — не число откликов, а доля ответов: если отвечают реже чем на один из десяти, меняйте резюме или выбор вакансий, а не количество.":["Depende del mercado y del nivel. La referencia no es el número de candidaturas, sino la tasa de respuesta: si contestan a menos de una de cada diez, cambia el currículum o las ofertas que eliges, no la cantidad."],\
"Зависит от страны: где-то фото ждут, а в США и Великобритании его лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["Depende del país: en algunos se espera foto, y en EE. UU. y el Reino Unido es mejor no ponerla. Si la pones, que sea neutra y profesional, sin fotos de vacaciones recortadas."],\
"Загрузите резюме или расскажите о себе: покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Выбирать можно из них, а не из всего рынка.":["Sube tu currículum o cuéntanos sobre ti: te mostraremos para qué puestos cumples ya, qué te falta para los cercanos y cuánto se paga. Puedes elegir entre ellos, no entre todo el mercado."],\
"Изучите вакансию и компанию, подготовьте 5–6 историй из опыта по схеме «ситуация — задача — действие — результат» и вопросы к работодателю.":["Estudia la oferta y la empresa, prepara 5 o 6 historias de tu experiencia con el esquema «situación, tarea, acción, resultado» y preguntas para la empresa."],\
"Ищите вакансии с релокацией и спонсорством визы, переводите резюме под формат страны и откликайтесь на английском. Шансы выше в профессиях, где не хватает людей.":["Busca ofertas con reubicación y patrocinio de visado, adapta el currículum al formato del país y postúlate en inglés. Las opciones son mayores en profesiones con falta de personal."],\
"Как выбрать из двух офферов?":["¿Cómo elegir entre dos ofertas de trabajo?"],\
"Как выгрузить или удалить данные?":["¿Cómo exporto o elimino mis datos?"],\
"Как найти работу без опыта?":["¿Cómo encontrar trabajo sin experiencia?"],\
"Как найти работу?":["¿Cómo encontrar trabajo?"],\
"Как найти удалённую работу?":["¿Cómo encontrar trabajo en remoto?"],\
"Как написать резюме без опыта?":["¿Cómo escribir un currículum sin experiencia?"],\
"Как написать сопроводительное письмо по образцу?":["¿Cómo escribir una carta de presentación a partir de un modelo?"],\
"Как отвечать про слабые стороны?":["¿Cómo responder sobre tus puntos débiles?"],\
"Как откликнуться на вакансию?":["¿Cómo postularse a una oferta?"],\
"Как отменить подписку?":["¿Cómo cancelo la suscripción?"],\
"Как оформить резюме по образцу?":["¿Cómo redactar un currículum a partir de un modelo?"],\
"Как подготовиться к первому собеседованию?":["¿Cómo prepararte para tu primera entrevista?"],\
"Как понять, на какой уровень должности я претендую?":["¿Cómo saber a qué nivel de puesto puedo aspirar?"],\
"Как попросить повышение зарплаты?":["¿Cómo pedir un aumento de sueldo?"],\
"Как посчитать зарплату на руки?":["¿Cómo calcular el salario neto?"],\
"Как пройти собеседование?":["¿Cómo superar una entrevista?"],\
"Как сменить профессию?":["¿Cómo cambiar de profesión?"],\
"Как составить резюме?":["¿Cómo redactar un currículum?"],\
"Как установить приложение на Mac?":["¿Cómo instalo la app en un Mac?"],\
"Какой длины должно быть резюме?":["¿Qué longitud debe tener un currículum?"],\
"Какую зарплату просить без опыта?":["¿Qué salario pedir sin experiencia?"],\
"Какую зарплату просить?":["¿Qué salario pedir?"],\
"Какую работу выбрать, если не знаю, кем работать?":["¿Qué trabajo elegir si no sé en qué quiero trabajar?"],\
"Калькулятор на руки":["Calculadora de salario neto"],\
"Кем можно работать без профильного образования?":["¿En qué se puede trabajar sin estudios especializados?"],\
"Кем работать":["En qué trabajar"],\
"Кем я могу работать с моим опытом?":["¿En qué puedo trabajar con mi experiencia?"],\
"Когда написать рекрутеру повторно?":["¿Cuándo volver a escribir al reclutador?"],\
"Кто отправляет отклики?":["¿Quién envía las candidaturas?"],\
"Куда пойти работать, если надоела текущая работа?":["¿Dónde trabajar si estás harto de tu trabajo actual?"],\
"Минута-полторы: кто вы сейчас, 2–3 результата, которые важны для этой вакансии, и почему вы здесь. Биографию с детского сада не нужно.":["De uno a minuto y medio: quién eres ahora, 2 o 3 resultados relevantes para este puesto y por qué estás aquí. No hace falta tu biografía desde la infancia."],\
"Можно ли вернуть деньги?":["¿Pueden devolverme el dinero?"],\
"Можно ли одно резюме на все вакансии?":["¿Sirve un mismo currículum para todas las ofertas?"],\
"Можно ли работать во время учёбы?":["¿Se puede trabajar mientras se estudia?"],\
"Можно ли работать удалённо из другой страны?":["¿Se puede trabajar en remoto desde otro país?"],\
"Можно ли торговаться по офферу?":["¿Se puede negociar una oferta de trabajo?"],\
"Можно, но отвечать будут реже. Под каждую вакансию стоит поднять наверх те результаты, которые закрывают её требования.":["Se puede, pero te responderán menos. Para cada oferta conviene subir arriba los resultados que cubren sus requisitos."],\
"На LinkedIn, сайтах компаний и в Telegram-каналах. OpenQareer собирает вакансии с сайтов компаний, hh.ru, LinkedIn и Telegram-каналов и показывает их одним списком без дублей.":["En LinkedIn, en las webs de empresas y en canales de Telegram. OpenQareer reúne ofertas de webs de empresas, LinkedIn y canales de Telegram y las muestra en una sola lista sin duplicados."],\
"На LinkedIn, сайтах компаний и досках вакансий. OpenQareer собирает вакансии с досок компаний, открытых лент и LinkedIn и показывает их одним списком без дублей.":["En LinkedIn, en las webs de empresas y en portales de empleo. OpenQareer reúne ofertas de páginas de empleo de empresas, fuentes abiertas y LinkedIn y las muestra en una sola lista sin duplicados."],\
"На карьерных сайтах крупных компаний — у многих есть набор раз в год, — в вузе и в общих каталогах вакансий с фильтром «без опыта».":["En las páginas de empleo de grandes empresas (muchas abren convocatorias una vez al año), en tu universidad y en catálogos generales de ofertas con el filtro «sin experiencia»."],\
"Назовите реальную, но не критичную для должности слабость и что вы с ней делаете. «Перфекционизм» вызывает только улыбку.":["Nombra una debilidad real pero no crítica para el puesto y lo que haces al respecto. «Soy perfeccionista» solo provoca una sonrisa."],\
"Найдите пересечение старых навыков с новой профессией, закройте недостающее коротким курсом или проектом и ищите позиции, где нужны обе части опыта. Например, бухгалтер уходит в финансовую аналитику, а не в дизайн.":["Busca el cruce entre tus habilidades anteriores y la nueva profesión, cubre lo que falta con un curso corto o un proyecto y busca puestos que necesiten ambas partes. Por ejemplo, una persona de contabilidad pasa a análisis financiero, no a diseño."],\
"Налоги и взносы зависят от страны и вашего статуса. Возьмите ставки из официальных источников своей страны и считайте сумму за год, а не только за месяц.":["Los impuestos y las cotizaciones dependen del país y de tu situación. Toma los tipos de fuentes oficiales de tu país y calcula el importe anual, no solo el mensual."],\
"Начните с резюме под должность, на которую вы проходите, и список вакансий с процентом совпадения. Откликайтесь на свежие вакансии с письмом под каждую, а по ответам и собеседованиям проверяйте, что менять: резюме, выбор вакансий или подготовку.":["Empieza con un currículum para un puesto para el que cumples y una lista de ofertas con su porcentaje de compatibilidad. Postúlate a ofertas recientes con una carta para cada una y, según las respuestas y entrevistas, revisa qué cambiar: el currículum, las ofertas o la preparación."],\
"Начните со смежных должностей, где ваш опыт уже засчитывается: так переход не стоит потери в деньгах. Резкая смена отрасли почти всегда означает шаг вниз по уровню на 1–2 года.":["Empieza por puestos cercanos donde tu experiencia ya cuente: así el cambio no te cuesta dinero. Un cambio brusco de sector casi siempre implica bajar de nivel 1 o 2 años."],\
"Не выдумает ли ИИ мне опыт?":["¿La IA se inventará experiencia que no tengo?"],\
"Не могу найти работу. Что делать?":["No encuentro trabajo. ¿Qué hago?"],\
"Не обязанности, а результаты: «сократил закрытие месяца с 10 до 6 дней», а не «вёл учёт». Глагол, что сделали, цифра.":["No funciones, sino resultados: «reduje el cierre mensual de 10 a 6 días» en lugar de «llevaba la contabilidad». Verbo, lo que hiciste y una cifra."],\
"Нужно ли сопроводительное письмо?":["¿Hace falta carta de presentación?"],\
"Нужно ли фото в резюме?":["¿Hace falta foto en el currículum?"],\
"Об OpenQareer":["Sobre OpenQareer"],\
"Образец даёт форму: обращение, почему эта вакансия, один-два результата под требования, готовность созвониться. Текст пишите под конкретную вакансию, письмо из образца без правок читается как рассылка.":["El modelo aporta la forma: saludo, por qué esta oferta, uno o dos resultados según los requisitos y disposición a hablar. Escribe el texto para la oferta concreta: una carta de modelo sin cambios se lee como un envío masivo."],\
"Одна страница до 5 лет опыта, две — для опытных специалистов и руководителей. Всё, что старше 10–15 лет, можно сократить до строки.":["Una página con hasta 5 años de experiencia, dos para especialistas con experiencia y directivos. Todo lo anterior a 10 o 15 años puede resumirse en una línea."],\
"Отключите автопродление в кабинете, в разделе «Подписка и оплата». Тариф работает до конца оплаченного месяца. Без автопродления следующий месяц не спишется.":["Desactiva la renovación automática en el espacio de trabajo, en «Suscripción y pagos». El plan funciona hasta el final del mes pagado. Sin renovación automática no se cobra el mes siguiente."],\
"Оффер и зарплата":["Propuesta y salario"],\
"Первая работа":["Primer empleo"],\
"Переезд и удалёнка":["Reubicación y trabajo remoto"],\
"Письменное предложение о работе: должность, зарплата, премии, дата выхода и условия. Это ещё не трудовой договор — его можно обсуждать до подписания.":["Una propuesta de trabajo por escrito: puesto, salario, bonos, fecha de incorporación y condiciones. Aún no es el contrato laboral: puedes negociarla antes de firmar."],\
"Посмотрите вилки для junior в вашем городе и называйте середину. Первая работа — про опыт, а торговаться проще через год.":["Consulta los rangos para junior en tu ciudad y pide el punto medio. El primer trabajo va de ganar experiencia, y negociar es más fácil al cabo de un año."],\
"Посмотрите вилки по вашей должности и городу и назовите число у верхней границы своего уровня. Называйте одно число, а не диапазон: нижнюю границу диапазона и предложат.":["Consulta los rangos de tu puesto y ciudad y da una cifra cercana al límite superior de tu nivel. Di una sola cifra, no un intervalo: te ofrecerán el extremo inferior."],\
"Поставьте вперёд учёбу, практику, курсовые и личные проекты, описанные так же, как работа: задача, что сделали, результат.":["Pon delante los estudios, las prácticas, los trabajos académicos y los proyectos personales, descritos como un empleo: la tarea, lo que hiciste y el resultado."],\
"Посчитайте воронку: сколько откликов, сколько ответов, сколько собеседований. Мало ответов — проблема в резюме и выборе вакансий, много собеседований без офферов — в подготовке к ним.":["Calcula tu embudo: cuántas candidaturas, cuántas respuestas y cuántas entrevistas. Pocas respuestas: el problema está en el currículum y las ofertas elegidas; muchas entrevistas sin ofertas de trabajo: en la preparación."],\
"Посчитать":["Calcular"],\
"Почему меня не берут на работу?":["¿Por qué no me contratan?"],\
"Почему нет ответа на отклики?":["¿Por qué no responden a mis candidaturas?"],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога).":["Con 5.000 € brutos al mes quedan unos 3.130 € (clase fiscal I, sin hijos ni impuesto eclesiástico)."],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога). Посчитайте свою сумму.":["Con 5.000 € brutos al mes quedan unos 3.130 € (clase fiscal I, sin hijos ni impuesto eclesiástico). Calcula tu importe."],\
"Приложение для Mac или Windows, по вашему нажатию. Резюме, письмо и ответы на анкету готовит ИИ из ваших фактов, вы их видите и можете поправить. Все отклики собраны одним списком, их число в месяц зависит от тарифа.":["Aplicación para Mac o Windows, cuando haces clic. La IA prepara con tus datos el currículum, la carta y las respuestas al cuestionario; los ves y puedes corregirlos. Todas las candidaturas se reúnen en una lista, y su número al mes depende del plan."],\
"Принесите результаты за период и рыночную вилку по вашей должности. Лучшее время — после крупного успеха или перед пересмотром бюджета.":["Lleva los resultados del periodo y el rango de mercado de tu puesto. El mejor momento es tras un gran logro o antes de la revisión del presupuesto."],\
"Про опыт и результаты, про конкретные ситуации («расскажите, когда…»), профессиональные вопросы и вопросы о мотивации и деньгах. Набор зависит от профессии.":["Sobre experiencia y resultados, situaciones concretas («cuéntame una vez en que…»), preguntas técnicas y preguntas sobre motivación y dinero. El conjunto depende de la profesión."],\
"Пройти оценку":["Hacer la evaluación"],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на hh.ru и LinkedIn настраивается там.":["Tu perfil en OpenQareer solo lo ves tú. A las empresas solo llegan las candidaturas que envías tú. La visibilidad de tu currículum en LinkedIn y otros portales se configura allí."],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на LinkedIn настраивается там.":["Tu perfil en OpenQareer solo lo ves tú. A las empresas solo llegan las candidaturas que envías tú. La visibilidad de tu currículum en LinkedIn se configura allí."],\
"Прочитайте требования, поднимите в резюме подходящие результаты, добавьте короткое письмо и отправьте в первые 1–2 дня после публикации — дальше вакансия тонет в откликах. В OpenQareer резюме и письмо готовит ИИ, а отклик уходит из приложения в одно нажатие.":["Lee los requisitos, destaca en el currículum los resultados que encajan, añade una carta breve y envíalo en los primeros 1 o 2 días tras la publicación; después la oferta se ahoga en candidaturas. En OpenQareer la IA prepara el currículum y la carta, y la candidatura sale de la aplicación en un clic."],\
"Работает отклик в одно нажатие: ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Одно резюме всем подряд мы не рассылаем: без вашего нажатия ничего не уходит.":["La candidatura en un clic funciona: la IA prepara el currículum, la carta y las respuestas al cuestionario, tú haces clic y la aplicación para Mac o Windows envía la candidatura. No mandamos el mismo currículum a todo el mundo: sin tu clic no se envía nada."],\
"Работают ли автоотклики?":["¿Funcionan las candidaturas automáticas?"],\
"Работодатели смотрят на результаты и навыки, а не на диплом: задачи, которые вы уже решали, часто совпадают с требованиями смежных должностей. Начните со списка своих задач и найдите вакансии, где они названы по-другому.":["Las empresas se fijan en los resultados y las habilidades, no en el título: las tareas que ya has resuelto suelen coincidir con los requisitos de puestos cercanos. Empieza por una lista de tus tareas y busca ofertas donde se llamen de otra forma."],\
"Разрешение на работу в ЕС для специалистов с дипломом и оффером от порога зарплаты. В Германии в {year} году общий порог — {general} в год, для дефицитных профессий — {reduced}.":["Permiso de trabajo en la UE para especialistas con título y una oferta de trabajo a partir de un umbral salarial. En Alemania, en ",["year"],", el umbral general es de ",["general"]," al año y para profesiones con escasez, de ",["reduced"],"."],\
"Расскажите о проектах так же, как опытные рассказывают о работе: задача, что сделали, результат. Подготовьте вопросы о том, чему вы научитесь.":["Habla de tus proyectos como la gente con experiencia habla de su trabajo: la tarea, lo que hiciste y el resultado. Prepara preguntas sobre lo que vas a aprender."],\
"Резюме и письма собираются только из фактов вашего профиля, и вы правите текст до отправки.":["El currículum y las cartas se crean solo con los datos de tu perfil, y corriges el texto antes de enviar."],\
"Рекрутер тратит на резюме секунды. Если в первом экране нет слов из вакансии и цифр — ответа не будет. Ещё одна причина — вакансия уже закрыта, но висит.":["Un reclutador dedica segundos a un currículum. Si en la primera pantalla no hay palabras de la oferta ni cifras, no habrá respuesta. Otra causa: la vacante ya está cubierta, pero el anuncio sigue publicado."],\
"Скачайте файл для Mac, откройте его и перетащите OpenQareer в «Программы». Если macOS остановит первый запуск, откройте «Системные настройки» → «Конфиденциальность и безопасность» и нажмите «Всё равно открыть».":["Descarga el archivo para Mac, ábrelo y arrastra OpenQareer a Aplicaciones. Si macOS bloquea el primer arranque, abre Ajustes del Sistema → Privacidad y seguridad y pulsa «Abrir igualmente»."],\
"Сколько остаётся на руки в Германии?":["¿Cuánto queda neto en Alemania?"],\
"Сколько откликов нужно, чтобы найти работу?":["¿Cuántas candidaturas hacen falta para encontrar trabajo?"],\
"Сколько стоит?":["¿Cuánto cuesta?"],\
"Соберите опыт из учёбы, практики, проектов и подработок, ищите стажировки и позиции уровня junior и откликайтесь первыми на свежие вакансии: на них меньше конкуренция.":["Reúne la experiencia de tus estudios, prácticas, proyectos y trabajos temporales, busca prácticas y puestos junior y postúlate antes que nadie a las ofertas recientes: tienen menos competencia."],\
"Собеседование":["Entrevista"],\
"Собрать по шаблону":["Crear desde plantilla"],\
"Собрать резюме онлайн":["Crear currículum en línea"],\
"Сравните полную сумму за год на руки, а не оклад: премии, бонусы, ДМС, дорога. Потом — что эта работа даст через два года.":["Compara el total neto anual, no el sueldo base: bonos, primas, seguro médico y desplazamientos. Después, lo que ese trabajo te aportará en dos años."],\
"Сравните свои результаты с требованиями вакансий разных уровней. Если закрываете 70–80 % требований — это ваш уровень; если 100 % — вы, скорее всего, ищете ниже своего.":["Compara tus resultados con los requisitos de ofertas de distintos niveles. Si cubres el 70–80 % de los requisitos, es tu nivel; si cubres el 100 %, probablemente buscas por debajo del tuyo."],\
"Схема ответа на поведенческие вопросы: ситуация, задача, ваши действия, результат с цифрой. Помогает не уходить в общие слова.":["Esquema para responder preguntas de comportamiento: situación, tarea, tus acciones y resultado con una cifra. Ayuda a no quedarte en generalidades."],\
"Три-пять предложений: почему именно эта вакансия, один-два результата с цифрами под главные требования и готовность созвониться. Не пересказывайте резюме.":["De tres a cinco frases: por qué esta oferta, uno o dos resultados con cifras para los requisitos principales y disposición a hablar. No repitas el currículum."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Ответьте на 6 вопросов — покажем три подходящих варианта.":["Allí donde haya una vía clara para tu profesión y nacionalidad: una oferta de una empresa, un visado para buscar empleo o trabajo remoto. Responde 6 preguntas y te mostraremos tres opciones adecuadas."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Сравните требования к визе и порог зарплаты.":["Allí donde haya una vía clara para tu profesión y nacionalidad: una oferta de una empresa, un visado para buscar empleo o trabajo remoto. Compara los requisitos de visado y el umbral salarial."],\
"Удалённые вакансии":["Ofertas en remoto"],\
"Узнает ли мой работодатель, что я ищу работу?":["¿Sabrá mi empleador que busco trabajo?"],\
"Узнать по своему резюме":["Descúbrelo con tu currículum"],\
"Фильтруйте по удалённому формату и смотрите, из каких стран разрешено работать: многие «удалённые» вакансии на деле только для резидентов одной страны.":["Filtra por trabajo remoto y mira desde qué países se permite trabajar: muchas ofertas «remotas» son solo para residentes de un país."],\
"Часть стран выдаёт визы для удалённых работников при подтверждённом доходе. Например, ОАЭ — от 3 500 $ в месяц.":["Algunos países conceden visados a trabajadores remotos con ingresos demostrables. Por ejemplo, Emiratos Árabes Unidos, desde 3.500 $ al mes."],\
"Чаще всего причина в одном из трёх мест: резюме не проходит фильтр ATS по ключевым словам, вы откликаетесь на должности не своего уровня или ожидания по зарплате выше вилки. Проверьте их по порядку.":["Casi siempre la causa está en uno de tres puntos: el currículum no pasa el filtro ATS por palabras clave, te postulas a puestos que no son de tu nivel o tus expectativas salariales superan el rango. Revísalos en ese orden."],\
"Через 5–7 рабочих дней после отклика, коротко и по делу. Ещё лучше — найти нанимающего руководителя и написать ему напрямую.":["Entre 5 y 7 días hábiles después de postularte, de forma breve y concreta. Mejor aún: localiza a la persona responsable de la contratación y escríbele directamente."],\
"Что делать после собеседования?":["¿Qué hacer después de una entrevista?"],\
"Что ответить на «расскажите о себе»?":["¿Qué responder a «háblame de ti»?"],\
"Что писать в опыте работы?":["¿Qué escribir en la experiencia laboral?"],\
"Что писать в отклике на вакансию?":["¿Qué escribir al postularse a una oferta?"],\
"Что такое ATS и как пройти её фильтр?":["¿Qué es un ATS y cómo superar su filtro?"],\
"Что такое Blue Card?":["¿Qué es la Blue Card?"],\
"Что такое метод STAR?":["¿Qué es el método STAR?"],\
"Что такое оффер?":["¿Qué es una oferta de trabajo?"],\
"Что я получу бесплатно?":["¿Qué obtengo gratis?"],\
"Free бесплатно и без срока, карта не нужна. Платные тарифы от {price} в месяц.":["Free es gratis y sin límite de tiempo, sin tarjeta. Los planes de pago, desde ",["price"]," al mes."],\
"Больше ролей и откликов":["Más puestos y candidaturas"],\
"Вакансии из разных источников в одном списке без дублей, у каждой процент совпадения с вашим опытом.":["Ofertas de distintas fuentes en una lista sin duplicados, cada una con su compatibilidad con tu experiencia."],\
"Вопросы к собеседованиям, проверка навыков":["Preguntas de entrevista y pruebas de competencias"],\
"Всё из Free, плюс:":["Todo lo de Free, y además:"],\
"Всё из Pro, плюс:":["Todo lo de Pro, y además:"],\
"Всё из Standard, плюс:":["Todo lo de Standard, y además:"],\
"Выберите вакансии":["Elige ofertas"],\
"Выбрать {name}":["Elegir ",["name"]],\
"Да: удалённые и зарубежные вакансии и оценка путей переезда.":["Sí: ofertas en remoto y en el extranjero, además de una comparación de vías para mudarte."],\
"Да: удалённые и зарубежные вакансии и расчёт зарплаты на руки в {count} странах.":["Sí: ofertas en remoto y en el extranjero, además del cálculo del sueldo neto en ",["count"]," países."],\
"Да: удалённые и зарубежные вакансии, расчёт зарплаты на руки в {count} странах и оценка путей переезда.":["Sí: ofertas en remoto y en otros países, cálculo del sueldo neto en ",["count"]," países y comparación de vías para mudarte."],\
"Да: удалённые и зарубежные вакансии.":["Sí: ofertas en remoto y en el extranjero."],\
"Загрузите резюме или расскажите о себе":["Sube tu currículum o cuéntanos sobre ti"],\
"Загрузите резюме или расскажите о себе. Покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Знать свою профессию заранее не нужно.":["Sube tu currículum o cuéntanos sobre ti. Te mostraremos los puestos que tu experiencia ya respalda, qué falta para los cercanos y cuánto se paga en ellos. No hace falta que sepas de antemano cuál es tu profesión."],\
"ИИ готовит резюме под вакансию, письмо и ответы на анкету. Вы всё видите, нажимаете один раз, и приложение отправляет отклик.":["La IA prepara el currículum para la oferta, la carta y las respuestas al formulario. Lo ves todo, pulsas una vez y la aplicación envía la candidatura."],\
"ИИ карьерный консультант: 10 диалогов в месяц":["Coach de carrera con IA: 10 conversaciones al mes"],\
"ИИ карьерный консультант: 3 диалога в месяц":["Coach de carrera con IA: 3 conversaciones al mes"],\
"ИИ карьерный консультант: 40 диалогов в месяц":["Coach de carrera con IA: 40 conversaciones al mes"],\
"ИИ карьерный консультант: без ограничений":["Coach de carrera con IA: sin límite"],\
"Как составить резюме и почему отклики остаются без ответа.":["Cómo escribir un currículum y por qué las candidaturas quedan sin respuesta."],\
"Как составить резюме, если не умею?":["¿Cómo hago un currículum si no sé?"],\
"Как устроены подбор вакансий, отклики и тарифы.":["Cómo funcionan las ofertas recomendadas, las candidaturas y los planes."],\
"Какие пути открыты с вашим паспортом и профессией.":["Qué vías tienes abiertas con tu pasaporte y tu profesión."],\
"Конструктор резюме, подключение LinkedIn и hh.ru, усиление резюме и проверка на ATS":["Editor de currículum, conexión con LinkedIn, mejora del currículum y revisión ATS"],\
"конструкторе резюме":["editor de currículum"],\
"Можно начать и с нуля в конструкторе резюме.":["También puedes empezar desde cero en el editor de currículum."],\
"навсегда":["para siempre"],\
"НДФЛ 2026 и налоги ещё в {count} странах.":["Impuesto sobre la renta 2026 en ",["count"]," países más."],\
"Откликнитесь в одно нажатие":["Postúlate en un clic"],\
"оценка путей переезда":["comparación de vías para mudarte"],\
"Оценка соответствия вакансии: по 1 роли":["Compatibilidad con ofertas: 1 puesto"],\
"Оценка соответствия вакансии: по 3 ролям":["Compatibilidad con ofertas: 3 puestos"],\
"Оценка соответствия вакансии: по всем ролям":["Compatibilidad con ofertas: todos los puestos"],\
"По городам и профессиям, удалённые тоже.":["Por ciudad y profesión, también en remoto."],\
"По профессиям, с разбором сильного ответа.":["Por profesión, con análisis de una buena respuesta."],\
"По шагам, с примерами. Скачать в PDF и DOCX.":["Paso a paso, con ejemplos. Descarga en PDF y DOCX."],\
"Подготовка к собеседованиям и все роли":["Preparar entrevistas y todos los puestos"],\
"Подключите LinkedIn или hh.ru, загрузите резюме или просто расскажите о себе. ИИ задаст вопросы о ваших результатах и соберёт резюме сам.":["Conecta LinkedIn, sube tu currículum o simplemente cuéntanos sobre ti. La IA pregunta por tus resultados y arma el currículum por ti."],\
"Подходит ли, если я хочу переехать или работать удалённо?":["¿Me sirve si quiero mudarme o trabajar en remoto?"],\
"Приложение для Mac или Windows, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету из ваших фактов, вы их видите и можете поправить. Без вашего нажатия ничего не уйдёт. Все отклики видны одним списком.":["Aplicación para Mac o Windows, cuando tú pulsas. La IA prepara el currículum, la carta y las respuestas al formulario con tus datos; los ves y puedes corregirlos. Nada se envía sin que pulses. Todas tus candidaturas, en una sola lista."],\
"Пройдите собеседование и обсудите оффер":["Haz la entrevista y negocia la propuesta"],\
"Профиль видите только вы. Работодатели его не видят, отклик получает только компания, куда он отправлен. Резюме и письма собираются из ваших фактов, и вы правите текст до отправки.":["Tu perfil solo lo ves tú. Las empresas no lo ven; la candidatura la recibe solo la empresa a la que la envías. Los currículums y las cartas se crean con tus datos, y puedes editar el texto antes de enviarlo."],\
"расчёт зарплаты на руки":["cálculo del sueldo neto"],\
"Резюме и письма для откликов в одно нажатие: без лимита":["Currículum y carta para candidaturas en un clic: sin límite"],\
"Резюме, письма и тренировки без лимита":["Currículums, cartas y práctica sin límite"],\
"Рекомендации по должностям и зарплатам":["Recomendaciones de puestos y sueldos"],\
"Сколько останется на руки":["Cuánto te queda neto"],\
"Сколько просить на вашей должности и в вашем городе.":["Cuánto pedir en tu puesto y en tu ciudad."],\
"Собрать резюме":["Crear currículum"],\
"Сопроводительное письмо и резюме под вакансию: 150 в месяц":["Carta de presentación y currículum adaptados: 150 al mes"],\
"Сопроводительное письмо и резюме под вакансию: 2 в месяц":["Carta de presentación y currículum adaptados: 2 al mes"],\
"Сопроводительное письмо и резюме под вакансию: 30 в месяц":["Carta de presentación y currículum adaptados: 30 al mes"],\
"Статьи о поиске работы":["Artículos sobre búsqueda de empleo"],\
"Тренировки собеседований, разбор прохождения интервью и подготовка к разговору о деньгах: какую сумму назвать и как её обосновать.":["Práctica de entrevistas, análisis de cómo te fue y preparación para hablar de dinero: qué cifra decir y cómo justificarla."],\
"Тренировки собеседований: 15 в месяц":["Práctica de entrevistas: 15 al mes"],\
"Тренировки собеседований: 3 в месяц":["Práctica de entrevistas: 3 al mes"],\
"Тренировки собеседований: без лимита":["Práctica de entrevistas: sin límite"],\
"Узнайте, кем вам работать":["Descubre en qué puedes trabajar"],\
"Узнайте, кем и где вам работать":["Descubre en qué y dónde trabajar"],\
"Хочу в компанию и адаптация на новом месте":["Empresas objetivo y adaptación al nuevo puesto"],\
"Что входит в бесплатный и платные тарифы.":["Qué incluyen el plan gratuito y los de pago."],\
"Что с моим резюме и данными?":["¿Qué pasa con mi currículum y mis datos?"],\
"relocation.lead.abroad":["Trabajo en el extranjero según tu perfil."],\
"Вакансии с релокацией в открытом каталоге":["Ofertas con reubicación en el catálogo abierto"],\
"Все вопросы о переезде":["Todas las preguntas sobre mudanza"],\
"Зарплаты в Германии на руки":["Salarios netos en Alemania"],\
"Калькулятор зарплаты на руки по странам":["Calculadora de salario neto por país"],\
"Работа за границей для россиян и не только.":["Trabajar en el extranjero según tu nacionalidad."],\
"Резюме для работодателя за рубежом":["Currículum para un empleador extranjero"],\
"Тарифы и что в них входит":["Planes y qué incluyen"],\
"{blueCard} в год до налогов по общему правилу и {reduced} для IT-специалистов без диплома и отдельных категорий, которые называют правила.":[["blueCard"]," brutos al año según la regla general y ",["reduced"]," para especialistas en IT sin título y las categorías específicas que indica la normativa."],\
"Blue Card в Германии в {blueCardYear} году — от {blueCard} в год до налогов ({reduced} для IT-специалистов без диплома и отдельных категорий); Chancenkarte по правилам {fundsYear} года — от {funds} в месяц на счёте; удалёнка из ОАЭ — от {remote} дохода в месяц. Пороги из официальных правил, проверены {date}.":["La Blue Card en Alemania en ",["blueCardYear"]," parte de ",["blueCard"]," brutos al año (",["reduced"]," para especialistas en IT sin título y categorías específicas); la Chancenkarte, según las normas de ",["fundsYear"],", de ",["funds"]," al mes en cuenta; teletrabajo desde los EAU, de ",["remote"]," de ingresos al mes. Umbrales de la normativa oficial, comprobados el ",["date"],"."],\
"Виза для поиска работы":["Visado para buscar empleo"],\
"Внутри ЕС разрешение на работу не нужно; Skilled Worker в Великобритании — от {skilled} в год до налогов; удалёнка из ОАЭ — от {remote} дохода в месяц. Официальные правила (europa.eu, gov.uk, u.ae), проверены {date}.":["Dentro de la UE no hace falta permiso de trabajo; Skilled Worker en el Reino Unido desde ",["skilled"]," brutos al año; teletrabajo desde los EAU desde ",["remote"]," de ingresos al mes. Normas oficiales (europa.eu, gov.uk, u.ae), revisadas el ",["date"],"."],\
"Выберите путь переезда под ваш профиль. Внутри ЕС разрешение на работу не нужно, за пределами это оффер компании с разрешением или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Elige la vía que encaja con tu perfil. Dentro de la UE no hace falta permiso de trabajo; fuera, está la oferta de empresa con permiso o el teletrabajo desde otro país. La evaluación muestra qué vías tienes abiertas."],\
"Выберите путь переезда под ваш профиль. Это оффер компании с разрешением на работу, виза для поиска работы или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Elige la vía de mudanza que se ajusta a tu perfil: una oferta de una empresa con permiso de trabajo, un visado para buscar empleo o teletrabajo desde otro país. La estimación muestra qué vías tienes abiertas."],\
"Да. Внутри ЕС можно приехать и искать работу на месте, а за пределами есть удалённая работа по визе цифрового кочевника.":["Sí. Dentro de la UE puedes ir y buscar trabajo allí, y fuera existe el teletrabajo con visado de nómada digital."],\
"Да. Есть визы для поиска работы, например Chancenkarte в Германии, и удалённая работа за границей по визе цифрового кочевника.":["Sí. Hay visados para buscar empleo, como la Chancenkarte en Alemania, y puedes teletrabajar en el extranjero con un visado de nómada digital."],\
"Какая зарплата нужна для Blue Card в Германии?":["¿Qué salario exige la Blue Card en Alemania?"],\
"Можно ли переехать без оффера?":["¿Puedo mudarme sin una oferta de trabajo?"],\
"Например, с {gross} до налогов в Германии остаётся {net} на руки в месяц (ставки 2026 года). Чтобы получать {target} на руки, нужно около {needed} до налогов.":["Por ejemplo, de ",["gross"]," brutos en Alemania quedan ",["net"]," netos al mes (tipos de 2026). Para cobrar ",["target"]," netos necesitas unos ",["needed"]," brutos."],\
"Нет. Гражданин ЕС может искать работу и работать в любой стране союза без визы и разрешения на работу. Источник: europa.eu, проверено {date}.":["No. Los ciudadanos de la UE pueden buscar empleo y trabajar en cualquier país de la Unión sin visado ni permiso de trabajo. Fuente: europa.eu, revisado el ",["date"],"."],\
"Нужна ли виза для работы в другой стране ЕС?":["¿Necesito visado para trabajar en otro país de la UE?"],\
"Откуда пороги зарплаты?":["¿De dónde salen los umbrales salariales?"],\
"Оффер в стране вне ЕС":["Propuesta en un país fuera de la UE"],\
"Переезд внутри ЕС":["Mudanza dentro de la UE"],\
"Приезжаете и ищете на месте. Например, Chancenkarte в Германии по правилам {year} года — от {amount} в месяц на счёте.":["Llegas y buscas allí. Por ejemplo, la Chancenkarte en Alemania, según las normas de ",["year"],": desde ",["amount"]," al mes en cuenta."],\
"Работаете на прежнего работодателя. Например, ОАЭ — от {amount} дохода в месяц.":["Sigues con tu empleador actual. Por ejemplo, en los EAU: desde ",["amount"]," de ingresos al mes."],\
"Работодатель оформляет разрешение. Например, Blue Card в Германии — от {amount} в год.":["El empleador tramita el permiso. Por ejemplo, la Blue Card en Alemania: desde ",["amount"]," al año."],\
"Работодатель оформляет разрешение. Например, Skilled Worker в Великобритании — от {amount} в год.":["La empresa tramita el permiso. Por ejemplo, Skilled Worker en el Reino Unido: desde ",["amount"]," al año."],\
"Разрешение не нужно: гражданин ЕС ищет работу и работает в любой стране союза.":["No hace falta permiso: un ciudadano de la UE busca y trabaja en cualquier país de la Unión."],\
"С официальных сайтов стран: gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["De las webs oficiales de cada país: gov.uk, u.ae y otras. Bajo cada tarjeta están el enlace y la fecha de revisión."],\
"С официальных сайтов стран: make-it-in-germany.com, gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["De webs oficiales de cada país: make-it-in-germany.com, gov.uk, u.ae y otras. Bajo cada tarjeta están el enlace y la fecha de comprobación."],\
"Сколько я буду получать на руки?":["¿Cuánto cobraré neto?"],\
"Удалёнка из другой страны":["Teletrabajo desde otro país"],\
"{label}, пункт {number}":[["label"],", punto ",["number"]],\
"Удалить пункт {number}":["Eliminar punto ",["number"]],\
"3–5 пунктов: глагол, что сделали, цифра.":["3–5 puntos: verbo, qué hiciste, cifra."],\
"Главные результаты":["Logros principales"],\
"Год окончания":["Año de finalización"],\
"Добавить пункт":["Añadir punto"],\
"Добавить результат":["Añadir logro"],\
"Добавить учёбу":["Añadir formación"],\
"Имя и фамилия":["Nombre y apellidos"],\
"Место работы {number}":["Empleo ",["number"]],\
"Навыки через запятую":["Habilidades separadas por comas"],\
"Начало, ММ.ГГГГ":["Inicio, MM/AAAA"],\
"Одна должность, словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["Un solo puesto, con las palabras de las ofertas: «Jefa de contabilidad», no «Especialista en finanzas y contabilidad»."],\
"Окончание, ММ.ГГГГ":["Fin, MM/AAAA"],\
"Опыт в обратном порядке: последнее место — первым. Месяц и год у каждой даты.":["Experiencia en orden inverso: el último puesto primero. Mes y año en cada fecha."],\
"Работаю сейчас":["Trabajo aquí actualmente"],\
"Результат цифрой: «Перевела учёт 4 юрлиц на 1С:ERP за 7 месяцев».":["Un logro con cifra: «Migré la contabilidad de 4 sociedades a SAP en 7 meses»."],\
"Словами из вакансии: если в требованиях «1С:ERP», не пишите «программы учёта».":["Con las palabras de la oferta: si los requisitos dicen «SAP», no escribas «programas de contabilidad»."],\
"Сократила закрытие месяца с 10 до 6 рабочих дней":["Reduje el cierre mensual de 10 a 6 días hábiles"],\
"Степень и специальность":["Título y especialidad"],\
"Учёба {number}":["Formación ",["number"]],\
"PDF и DOCX":["PDF y DOCX"],\
"PDF и DOCX.":["PDF y DOCX."],\
"В кабинете помощник задаст вопросы о ваших результатах, соберёт резюме и покажет вакансии, где оно подходит.":["En tu cuenta, el asistente te pregunta por tus logros, arma el currículum y muestra ofertas donde encaja."],\
"в порядке":["correcto"],\
"Вакансии, где подойдёт это резюме":["Ofertas donde encaja este currículum"],\
"Версия под каждую вакансию на Standard и выше":["Una versión para cada oferta en Standard o superior"],\
"Вопросы на собеседовании по вашей профессии":["Preguntas de entrevista para tu profesión"],\
"Вопросы о конструкторе резюме":["Preguntas sobre el creador de currículum"],\
"Все вопросы о резюме":["Todas las preguntas sobre el currículum"],\
"Гайд":["Guía"],\
"Должность, результаты, опыт, образование, навыки — с примерами сильных формулировок.":["Puesto, logros, experiencia, formación y habilidades, con ejemplos de redacción convincente."],\
"Ещё {count, plural, one {# шаг} few {# шага} many {# шагов} other {# шага}}":[["count","plural",{"one":["#"," paso más"],"other":["#"," pasos más"]}]],\
"Загрузить готовое":["Subir el tuyo"],\
"И сразу список вакансий, на которые с ним можно откликнуться.":["Y enseguida las ofertas a las que puedes postularte con él."],\
"Как составить резюме на работу":["Cómo hacer un currículum para un empleo"],\
"Компании принимают отклики через ATS: система разбирает резюме и ищет слова из вакансии. Структуру, даты и формат проверяем сразу, ключевые слова — по вакансии: вставьте ссылку или текст.":["Las empresas reciben candidaturas mediante ATS: el sistema analiza el currículum y busca palabras de la oferta. La estructura, las fechas y el formato se revisan al instante; las palabras clave, con la oferta: pega su enlace o texto."],\
"Конструктор резюме · 3 шаблона":["Creador de currículum · 3 plantillas"],\
"Конструктор резюме онлайн с образцом и проверкой на ATS":["Creador de currículum en línea con ejemplo y revisión ATS"],\
"нужна вакансия":["falta la oferta"],\
"Обновите резюме за один сеанс":["Actualiza tu currículum en una sesión"],\
"одна колонка":["una columna"],\
"поправить":["corregir"],\
"Проверка на ATS сразу.":["Revisión ATS al instante."],\
"Проверка резюме на ATS":["Revisión ATS del currículum"],\
"Проверки, листаются вбок":["Comprobaciones, desliza a los lados"],\
"Резюме из всех ваших фактов":["Un currículum con todos tus datos"],\
"Сильно":["Fuerte"],\
"Скачать можно после регистрации: резюме сохранится в профиле, и его не придётся заполнять заново.":["Podrás descargarlo tras registrarte: el currículum se guardará en tu perfil y no tendrás que rellenarlo otra vez."],\
"Слабо":["Débil"],\
"Соберём резюме по вашим фактам":["Armaremos el currículum con tus datos"],\
"Собрать резюме в кабинете":["Crear el currículum en tu cuenta"],\
"Создать резюме":["Crear currículum"],\
"Составьте резюме онлайн по образцу прямо на этой странице. К каждому полю есть подсказка, как записать результат цифрой. Готовое резюме скачайте в PDF или DOCX.":["Crea tu currículum en línea con el ejemplo de esta página. Cada campo tiene una pista para escribir un logro con cifras. Descarga el resultado en PDF o DOCX."],\
"Структура, даты и формат проверяются по ходу; вставьте ссылку или текст вакансии — проверим и ключевые слова.":["La estructura, las fechas y el formato se revisan sobre la marcha; pega el enlace o el texto de la oferta y revisamos también las palabras clave."],\
"Читаем файл…":["Leyendo el archivo…"],\
"Что видит система":["Lo que ve el sistema"],\
"Шаг за шагом.":["Paso a paso."],\
"ATS: есть что поправить":["ATS: hay algo que corregir"],\
"ATS: структура, даты и формат в порядке":["ATS: estructura, fechas y formato correctos"],\
"Вакансии, где подойдёт это резюме, — показать процент совпадения →":["Ofertas donde encaja este currículum: ver el porcentaje de compatibilidad →"],\
"Ключевые слова —":["Palabras clave:"],\
"по ссылке на вакансию":["desde el enlace de la oferta"],\
"Резюме под каждую вакансию — в Standard":["Un currículum para cada oferta, en Standard"],\
"Скачать PDF":["Descargar PDF"],\
"Собираем…":["Preparando…"],\
"Шаги резюме":["Pasos del currículum"],\
"Имя Фамилия":["Nombre Apellido"],\
"Превью резюме":["Vista previa del currículum"],\
"https://hh.ru/vacancy/… или текст вакансии":["https://www.linkedin.com/jobs/view/… o el texto de la oferta"],\
"Вакансия из каталога: {title}":["Oferta del catálogo: ",["title"]],\
"Проверить ключевые слова":["Revisar palabras clave"],\
"Проверка по вакансии":["Revisión según la oferta"],\
"Ссылка на вакансию или её текст":["Enlace o texto de la oferta"],\
"Ссылки с hh.ru и LinkedIn ищем в каталоге OpenQareer. Если вакансии там нет — вставьте её текст.":["Buscamos los enlaces de LinkedIn en el catálogo de OpenQareer. Si la oferta no está, pega su texto."],\
"3–5 главных результатов наверху":["3–5 logros principales arriba"],\
"Вела бухгалтерский учёт организации":["Llevaba la contabilidad de la empresa"],\
"Да: заполните шаги конструктора, у каждого поля есть подсказка и пример сильной формулировки.":["Sí: completa los pasos del creador; cada campo tiene una pista y un ejemplo de redacción convincente."],\
"Да. Составлять резюме, менять шаблон и проверять его на ATS можно без регистрации. Регистрация нужна, чтобы скачать готовое резюме в PDF или DOCX.":["Sí. Puedes redactar el currículum, cambiar la plantilla y revisarlo para ATS sin registrarte. El registro es necesario para descargarlo en PDF o DOCX."],\
"Для отклика через сайты и ATS — «Строгий» (классический формат Стэнфорда: одна колонка, опыт и образование с датами) или «Современный». «Компактный» — чтобы уместиться на одну страницу.":["Para postular en sitios y ATS, usa «Clásica» (el formato clásico de Stanford: una columna, experiencia y formación con fechas) o «Moderna». «Compacta» ayuda a caber en una página."],\
"Если в требованиях «1С:ERP», не пишите «программы учёта» — система не поймёт, что это одно и то же.":["Si los requisitos dicen «SAP», no escribas «programas de contabilidad»: el sistema no sabrá que es lo mismo."],\
"Заполните шаги конструктора. Он, шаблоны и проверка на ATS бесплатны. Скачать PDF и DOCX можно после регистрации на бесплатном тарифе.":["Completa los pasos. El creador, las plantillas y la revisión ATS son gratis. PDF y DOCX se descargan tras registrarte en el plan gratuito."],\
"Зачем регистрироваться, чтобы скачать резюме?":["¿Por qué registrarse para descargar el currículum?"],\
"Как выглядит образец резюме на работу?":["¿Cómo es un ejemplo de currículum para un empleo?"],\
"Как составить резюме онлайн бесплатно?":["¿Cómo hacer un currículum en línea gratis?"],\
"Какой шаблон выбрать?":["¿Qué plantilla elegir?"],\
"Конструктор резюме онлайн и образец резюме · OpenQareer":["Crear currículum en línea con ejemplo · OpenQareer"],\
"Можно ли начать с нуля, без старого резюме?":["¿Puedo empezar de cero, sin un currículum anterior?"],\
"Можно ли составить резюме онлайн без регистрации?":["¿Se puede hacer un currículum en línea sin registrarse?"],\
"Навыки словами из вакансии":["Habilidades con las palabras de las ofertas"],\
"Образец открыт на этой странице. Это заполненное резюме главного бухгалтера в строгом шаблоне. Выберите шаблон и замените данные своими.":["El ejemplo está abierto en esta página: el currículum completo de una jefa de contabilidad en la plantilla clásica. Elige una plantilla y cambia los datos por los tuyos."],\
"Одна должность в заголовке":["Un solo puesto en el encabezado"],\
"Одна колонка, без таблиц и картинок с текстом. PDF для отклика, DOCX — если просят редактируемый файл.":["Una columna, sin tablas ni imágenes con texto. PDF para postular y DOCX si piden un archivo editable."],\
"Опыт в обратном порядке":["Experiencia en orden inverso"],\
"Последние 10–15 лет подробно, более раннее — строкой. Месяц и год у каждой даты.":["Los últimos 10–15 años con detalle y lo anterior en una línea. Mes y año en cada fecha."],\
"Простой формат и проверка":["Formato sencillo y revisión"],\
"Работает ли проверка на ATS без вакансии?":["¿Funciona la revisión ATS sin una oferta?"],\
"Резюме хранится в вашем профиле: его можно править, собирать версии под вакансии и откликаться, не загружая файл заново.":["El currículum queda en tu perfil: puedes editarlo, crear versiones para ofertas y postularte sin volver a subir el archivo."],\
"Рекрутер смотрит первый экран секунды. Глагол, что сделали, цифра.":["Quien recluta mira la primera pantalla unos segundos. Verbo, qué hiciste, cifra."],\
"Система разбирает резюме на поля — должность, опыт, даты, навыки — и ищет слова из вакансии. Таблицы, колонки и текст на картинках она часто не читает.":["El sistema divide el currículum en campos (puesto, experiencia, fechas, habilidades) y busca palabras de la oferta. Muchas veces no lee tablas, columnas ni texto en imágenes."],\
"Составьте резюме онлайн бесплатно по образцу. Три шаблона, подсказки к полям, проверка на ATS. Составлять без регистрации, PDF и DOCX после неё.":["Crea gratis tu currículum en línea con un ejemplo. Tres plantillas, pistas en cada campo y revisión ATS. Redacta sin registrarte; PDF y DOCX después."],\
"Та, которую ищете, и словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["El que buscas, con las palabras de las ofertas: «Jefa de contabilidad», no «Especialista en finanzas y contabilidad»."],\
"Частично: структуру, даты и формат проверяем сразу. Ключевые слова сравниваются с требованиями, поэтому для них нужна вакансия — вставьте ссылку на неё или её текст.":["En parte: la estructura, las fechas y el formato se revisan al instante. Las palabras clave se comparan con los requisitos, así que necesitan una oferta: pega su enlace o texto."],\
"Что видит ATS в моём резюме?":["¿Qué ve un ATS en mi currículum?"],\
"Резюме пока не сохранилось в профиле. Попробуйте скачать ещё раз.":["El currículum aún no se guardó en tu perfil. Vuelve a descargarlo."],\
"Резюме сохранено в профиле, источник — «конструктор резюме».":["Currículum guardado en tu perfil, origen: creador de currículum."],\
"Браузер не дал сохранить резюме перед регистрацией. Разрешите хранение данных сайта.":["Tu navegador no permitió guardar el currículum antes del registro. Permite que el sitio guarde datos."],\
"В тексте не нашлось требований. Вставьте текст вакансии целиком, с разделом «Требования».":["No encontramos requisitos en el texto. Pega la oferta completa, con la sección de requisitos."],\
"Места работы в файле разобрать не получилось, ваши оставили. Пустые поля заполнили из файла.":["No pudimos separar los empleos del archivo, así que los tuyos siguen igual. Los campos vacíos se han rellenado con el archivo."],\
"Места работы прочитаны не полностью. Поправьте их на этом шаге, строки из файла на месте.":["Los empleos se han leído solo en parte. Corrígelos en este paso: las líneas del archivo siguen ahí."],\
"Опыт и учёбу в файле не нашли, ваш черновик на месте. Заполните шаги или загрузите другой файл.":["No encontramos experiencia ni formación en el archivo: tu borrador sigue igual. Rellena los pasos o sube otro archivo."],\
"По этой ссылке вакансию не открыть. Вставьте текст вакансии.":["No se puede abrir la oferta con este enlace. Pega el texto."],\
"Проверка не удалась. Вставьте текст вакансии.":["La revisión no funcionó. Pega el texto de la oferta."],\
"Резюме прочитано. Проверьте поля: где не хватает месяца и года, проверка на ATS подскажет.":["Currículum leído. Revisa los campos: la revisión ATS indica dónde faltan mes y año."],\
"Файл не прочитался. Загрузите PDF или DOCX либо заполните шаги.":["No se pudo leer el archivo. Sube un PDF o DOCX, o completa los pasos."],\
"Этой вакансии нет в нашей базе. Вставьте текст вакансии.":["Esta oferta no está en nuestro catálogo. Pega el texto."],\
"Вакансии от нужной суммы":["Empleos desde este importe"],\
"Вилки из вакансий по городам, с выборкой и датой.":["Rangos salariales de las ofertas por ciudad, con muestra y fecha."],\
"Германия: сколько остаётся на руки":["Alemania: cuánto queda neto"],\
"Задайте зарплату на руки, и OpenQareer покажет вакансии, где столько платят.":["Indica tu salario neto y OpenQareer te mostrará ofertas que pagan eso."],\
"Калькулятор зарплаты на руки и НДФЛ 2026 | OpenQareer":["Calculadora de salario neto 2026 | OpenQareer"],\
"Калькулятор зарплаты на руки после вычета налогов":["Calculadora de salario neto después de impuestos"],\
"Куда переехать работать":["A dónde mudarse a trabajar"],\
"Пути переезда, которые открыты вам, с требованиями и зарплатой после налогов.":["Las vías de reubicación abiertas para ti, con requisitos y salario neto."],\
"Расчёт зарплаты на руки после вычета налогов в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года. Личный бюджет расходов и сравнение двух стран.":["Salario neto después de impuestos en ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}]," con los tipos de 2026. Presupuesto de gastos y comparación de dos países."],\
"Расчёт зарплаты на руки после вычета налогов. НДФЛ 2026 по месяцам и ещё {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}. Личный бюджет расходов и сравнение двух стран.":["Salario neto después de impuestos. Impuesto ruso de 2026 por meses y ",["count","plural",{"one":["#"," país más"],"other":["#"," países más"]}],". Presupuesto de gastos y comparación de dos países."],\
"Таблица от 2 000 до 10 000 € в месяц и порог Blue Card.":["Tabla de 2.000 a 10.000 € al mes y umbral de la Blue Card."],\
"Что входит бесплатно и что добавляют платные тарифы.":["Qué es gratis y qué añaden los planes de pago."],\
"{net} в месяц на руки, налоги и взносы — {tax}.":[["net"]," netos al mes; impuestos y cotizaciones ",["tax"],"."],\
"Берётся взнос INSS или упрощённый вычет {amount} в месяц — что выгоднее. Иждивенцы и тринадцатая зарплата не учитываются.":["Se resta la cotización al INSS o la deducción simplificada de ",["amount"]," al mes, lo que más convenga. No se incluyen personas a cargo ni el 13.º salario."],\
"Бразилия: сколько остаётся на руки":["Brasil: cuánto queda neto"],\
"Выберите страну, укажите сумму до налогов или нужную на руки. Калькулятор покажет налоги и взносы по ставкам 2026 года и зарплату на руки в месяц.":["Elige un país e indica el bruto o el neto que necesitas. La calculadora muestra impuestos y cotizaciones con los tipos de 2026 y el neto mensual."],\
"Вычет 10 % расходов и décote для одного человека. Семья и другие вычеты не считаются.":["La deducción del 10 % por gastos y la décote para una persona sola. No se cuentan la familia ni otras deducciones."],\
"Государственная часть вместе с условной региональной: у каждого сообщества свои ставки. Применяются к годовому доходу после вычетов.":["Tramo estatal más un tramo autonómico supuesto, ya que cada comunidad fija el suyo. Se aplican a la renta anual después de las deducciones."],\
"Для одинокого налогоплательщика, после стандартного вычета. Налог штата не учтён.":["Para un contribuyente soltero, después de la deducción estándar. No incluye el impuesto del estado."],\
"До {amount} в месяц налог не удерживают: его отменяет скидка по закону 15.270/2025.":["Hasta ",["amount"]," al mes no se retiene impuesto: lo anula la rebaja de la Ley 15.270/2025."],\
"Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.":["También se descuentan las cotizaciones de pensión, salud, desempleo y cuidados. La calculadora usa los tipos de 2026 de la clase fiscal I."],\
"Испания: сколько остаётся на руки":["España: cuánto queda neto"],\
"Как рассчитать зарплату на руки после вычета налогов?":["¿Cómo se calcula el salario neto después de impuestos?"],\
"Кроме IRPF из зарплаты удерживают взносы в социальное страхование: 6,5 % при постоянном договоре с суммы до {cap} в месяц, сверх неё — небольшой взнос солидарности.":["Además del IRPF, de la nómina se descuentan las cotizaciones a la Seguridad Social: un 6,5 % con contrato indefinido sobre hasta ",["cap"]," al mes y, por encima, una pequeña cuota de solidaridad."],\
"Кроме IRRF удерживают взнос INSS по ступеням от 7,5 % до 14 %, но не больше чем с {cap} в месяц.":["Además del IRRF, se descuenta la cotización al INSS por tramos del 7,5 % al 14 %, sobre un máximo de ",["cap"]," al mes."],\
"Кроме налога из зарплаты удерживают пенсионные взносы, CSG и CRDS — в сумме около пятой части зарплаты.":["Además del impuesto, se descuentan cotizaciones de jubilación, CSG y CRDS: en total, cerca de una quinta parte del sueldo."],\
"Кроме федерального налога удерживаются Social Security — 6,2 % с дохода до {cap} в год — и Medicare 1,45 %. Налог штата не учтён.":["Además del impuesto federal, se retienen Social Security (6,2 % hasta ",["cap"]," al año) y Medicare (1,45 %). No incluye el impuesto del estado."],\
"Месячная таблица IRRF. Применяется к зарплате после взноса INSS или упрощённого вычета.":["Tabla mensual del IRRF. Se aplica al sueldo después de la cotización al INSS o la deducción simplificada."],\
"Откуда берутся расходы на жильё и жизнь?":["¿De dónde salen los gastos de vivienda y de vida?"],\
"Почему в Германии на руки меньше, чем «минус налог»?":["¿Por qué en Alemania queda menos que «sueldo menos impuesto»?"],\
"Почему на руки меньше, чем «минус налог»?":["¿Por qué queda menos que «sueldo menos impuesto»?"],\
"Расходы {expenses} в год, личный минимум {minimum} и вычеты для небольших зарплат. Семейные и региональные вычеты не считаются.":["Gastos de ",["expenses"]," al año, el mínimo personal de ",["minimum"]," y las deducciones para sueldos bajos. No se cuentan las deducciones familiares ni autonómicas."],\
"С {amount} дохода после вычета в год.":["A partir de ",["amount"]," de renta anual después de la deducción."],\
"С {amount} налогооблагаемого дохода в год.":["A partir de ",["amount"]," de base imponible al año."],\
"С {amount} налогооблагаемого дохода в год. Он меньше зарплаты до налогов.":["A partir de ",["amount"]," de base imponible al año. Es menor que el salario bruto."],\
"С какой зарплаты начинается налог?":["¿A partir de qué sueldo se paga impuesto?"],\
"С какой суммы ставка 22 %?":["¿A partir de qué importe el tipo es del 22 %?"],\
"С какой суммы ставка 30 %?":["¿A partir de qué importe el tipo es del 30 %?"],\
"С какой суммы ставка 37 %?":["¿A partir de qué importe el tipo es del 37 %?"],\
"С какой суммы ставка 42 %?":["¿Desde qué importe se aplica el 42 %?"],\
"свыше {amount}":["más de ",["amount"]],\
"Сколько будет на руки со {amount}?":["¿Cuánto queda de ",["amount"],"?"],\
"Ставка применяется к годовому налогооблагаемому доходу после вычетов, а не к зарплате до налогов.":["El tipo se aplica a la base imponible anual tras las deducciones, no al salario bruto."],\
"Ставки для доходов 2025 года, по ним платят налог в 2026 году. Применяются после вычета 10 % расходов.":["Tipos para los ingresos de 2025, que se pagan en 2026. Se aplican tras la deducción del 10 % por gastos."],\
"Ставки налога на доходы в Бразилии 2026":["Tipos del impuesto sobre la renta en Brasil 2026"],\
"Ставки налога на доходы в Германии 2026":["Tipos del impuesto sobre la renta en Alemania 2026"],\
"Ставки налога на доходы в Испании 2026":["Tipos del IRPF en España 2026"],\
"Ставки налога на доходы во Франции 2026":["Tipos del impuesto sobre la renta en Francia 2026"],\
"Ставки федерального налога на доходы в США 2026":["Tipos del impuesto federal sobre la renta en EE. UU. 2026"],\
"Суммы аренды, страховки и прочих расходов вы задаёте сами. Расчёт подходит для зарплаты по найму, не для самозанятых.":["El alquiler, el seguro y otros gastos los indicas tú. El cálculo es para asalariados, no para autónomos."],\
"США: сколько остаётся на руки":["EE. UU.: cuánto queda neto"],\
"Только стандартные суммы I налогового класса. Личные вычеты не считаются: с ними на руки может быть больше.":["Solo las cantidades fijas de la clase fiscal I. No se cuentan deducciones personales: con ellas el neto puede ser mayor."],\
"Только стандартный вычет {amount} для одинокого налогоплательщика. Другие вычеты и налоговые кредиты не считаются.":["Solo la deducción estándar de ",["amount"]," para un contribuyente soltero. No se cuentan otras deducciones ni créditos fiscales."],\
"Учитываются ли вычеты?":["¿Se tienen en cuenta las deducciones?"],\
"Франция: сколько остаётся на руки":["Francia: cuánto queda neto"],\
"Все 12 месяцев":["Los 12 meses"],\
"Все суммы":["Todos los importes"],\
"До налогов в месяц":["Bruto al mes"],\
"Доход с начала года":["Ingresos desde enero"],\
"Источник ставок: {source}.":["Fuente de los tipos: ",["source"],"."],\
"На руки в месяц, в среднем":["Neto al mes, promedio"],\
"Налоги и взносы в месяц, в среднем":["Impuestos y cotizaciones al mes, promedio"],\
"НДФЛ":["Impuesto sobre la renta"],\
"НДФЛ в месяц, в среднем":["Impuesto al mes, promedio"],\
"При зарплате выше 200 000 ₽ в месяц доход за год превышает 2,4 млн ₽, и с превышения берут 15 %. Источник ставок: ФНС России.":["Con un salario superior a 200.000 ₽ al mes, los ingresos anuales superan los 2,4 millones de ₽ y el exceso tributa al 15 %. Fuente de los tipos: Servicio Federal de Impuestos de Rusia."],\
"Ставка":["Tipo"],\
"ИИ найдёт вакансии под ваш опыт, сделает резюме под вакансию и сопроводительное письмо. Отклик на вакансию уходит в одно нажатие. Начните бесплатно.":["La IA busca ofertas según tu experiencia y prepara el currículum adaptado y la carta de presentación. Postúlate en un clic. Empieza gratis."],\
"Какую работу выбрать и кем работать по резюме":["Qué trabajo elegir y en qué trabajar según tu currículum"],\
"1 роль":["1 puesto"],\
"3 роли":["3 puestos"],\
"Free навсегда, Standard {standard}, Pro {pro}, Max {max} в месяц. Резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Начните без карты.":["Free para siempre, Standard ",["standard"],", Pro ",["pro"],", Max ",["max"]," al mes. Currículum para la oferta, carta de presentación y candidatura en un clic. Empieza sin tarjeta."],\
"Standard — когда на отклики нет ответа":["Standard: cuando tus candidaturas no reciben respuesta"],\
"В какой валюте указаны цены?":["¿En qué moneda están los precios?"],\
"В одно нажатие. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Если площадка попросит войти или пройти проверку, приложение покажет это, а материалы уже готовы.":["En un clic. La IA prepara el currículum, la carta y las respuestas al cuestionario, tú haces clic y la aplicación para Mac o Windows envía la candidatura. Si la plataforma pide iniciar sesión o pasar una verificación, la aplicación te lo muestra, y los materiales ya están listos."],\
"Вакансия из подборки":["Oferta de recomendadas"],\
"Ведение аккаунта LinkedIn":["Gestión de tu cuenta de LinkedIn"],\
"все роли":["todos los puestos"],\
"Вы видите резюме и письмо, правите, если нужно, и нажимаете. Приложение для Mac или Windows отправляет отклик.":["Ves el currículum y la carta, los corriges si hace falta y haces clic. La aplicación para Mac o Windows envía la candidatura."],\
"Вы выбираете вакансию с процентом совпадения и видите, чего не хватает.":["Eliges una oferta con su porcentaje de compatibilidad y ves qué te falta."],\
"Выбрать Max":["Elegir Max"],\
"Выбрать Pro":["Elegir Pro"],\
"Выбрать Standard":["Elegir Standard"],\
"Да, по письму на {email}.":["Sí, escribiendo a ",["email"],"."],\
"Если выбран русский язык, цены показаны в рублях, на других языках — в долларах США. Точную сумму вы видите до оплаты.":["Si eliges ruso, los precios se muestran en rublos; en otros idiomas, en dólares estadounidenses. Ves el importe exacto antes de pagar."],\
"ИИ готовит резюме под вакансию, письмо и ответы на вопросы работодателя из ваших фактов.":["La IA prepara con tus datos el currículum para la oferta, la carta y las respuestas a las preguntas de la empresa."],\
"ИИ карьерный консультант":["Coach de carrera con IA"],\
"Как оплатить?":["¿Cómo pagar?"],\
"Как уходит отклик?":["¿Cómo se envía una candidatura?"],\
"Картой, через СБП, SberPay или T-Pay. Оплата помесячная, договор не нужен.":["Con tarjeta, SBP, SberPay o T-Pay. El pago es mensual y no hace falta contrato."],\
"Карьерный рост":["Crecimiento profesional"],\
"Конструктор резюме, подключение LinkedIn, усиление резюме и проверка на ATS":["Creador de currículum, conexión con LinkedIn, mejora del currículum y revisión ATS"],\
"Консультант и LinkedIn":["Coach y LinkedIn"],\
"Одно нажатие":["Un clic"],\
"Оптимизация профиля LinkedIn":["Optimización del perfil de LinkedIn"],\
"Оценка соответствия вакансии":["Evaluación de compatibilidad con la oferta"],\
"Оценку профиля и ролей, подбор вакансий по одной роли, консультанта и 2 отклика в месяц с резюме и письмом. Free остаётся без срока.":["Evaluación del perfil y los puestos, selección de ofertas para un puesto, coach y 2 candidaturas al mes con currículum y carta. Free sigue sin límite de tiempo."],\
"Подключение к LinkedIn":["Conexión con LinkedIn"],\
"Подробнее":["Más información"],\
"Профиль, роли и история откликов остаются на Free.":["El perfil, los puestos y el historial de candidaturas se mantienen en Free."],\
"Резюме, письмо и анкета":["Currículum, carta y cuestionario"],\
"Роли и вакансии":["Puestos y ofertas"],\
"Сопроводительное письмо и резюме под вакансию":["Carta de presentación y currículum para la oferta"],\
"Тарифы OpenQareer: резюме и отклик на вакансию, от {price}":["Planes de OpenQareer: currículum y candidatura para la oferta, desde ",["price"]],\
"Тренировки собеседований":["Práctica de entrevistas"],\
"Увидеть свой рынок":["Ver tu mercado"],\
"Что будет после отмены?":["¿Qué pasa tras la cancelación?"],\
"Что можно бесплатно?":["¿Qué se puede hacer gratis?"],\
"Шаг {step}":["Paso ",["step"]],\
"Не удалось начать проверку.":["No se pudo iniciar la comprobación."],\
"Не удалось отозвать. Попробуйте ещё раз.":["No se pudo retirar la solicitud. Inténtalo de nuevo."],\
"Не удалось сохранить ответ. Попробуйте ещё раз.":["No se pudo guardar tu respuesta. Inténtalo de nuevo."],\
"Исходные данные и риск":["Datos de partida y riesgo"],\
"Критерий":["Criterio"],\
"Ограничение":["Limitación"],\
"Опыт в роли":["Experiencia en el puesto"],\
"Ответственность":["Responsabilidad"],\
"Порядок действий":["Orden de los pasos"],\
"Предпочтение":["Preferencia"],\
"Пробел":["Carencia"],\
"Проверка результата":["Comprobación del resultado"],\
"В подборе доступна одна роль. Больше ролей — на тарифе Standard.":["Tu plan incluye un puesto objetivo. Standard incluye más."],\
"В подборе доступно до трёх ролей. Все роли — на тарифе Pro.":["Tu plan incluye hasta tres puestos objetivo. Pro los incluye todos."],\
"Проценты этого периода посчитаны.":["Has usado todos los cálculos de compatibilidad de este periodo."],\
"Проценты этого периода посчитаны. Обновится {when}.":["Has usado todos los cálculos de compatibilidad de este periodo. Se restablecen el ",["when"],"."],\
"Роль подбора можно сменить раз в месяц.":["Puedes cambiar tu puesto objetivo una vez al mes."],\
"Роль подбора можно сменить с {when}.":["Podrás cambiar tu puesto objetivo a partir del ",["when"],"."],\
"без срока":["sin fecha de fin"],\
"«{company}» ответила на отклик":[["company"]," ha respondido a su candidatura"],\
"«{company}» приглашает на интервью":[["company"]," le invita a una entrevista"],\
"Ваш ход: {title}":["Te toca: ",["title"]],\
"Вопрос от «{company}»":["Una pregunta de ",["company"]],\
"Вопрос по отклику «{role}»":["Una pregunta sobre la candidatura a ",["role"]],\
"Из подборки: {title}":["De tus ofertas recomendadas: ",["title"]],\
"Напоминание компании":["Recordatorio a la empresa"],\
"Напомнить {name}":["Hacer seguimiento con ",["name"]],\
"Напомнить {name} про итог интервью":["Preguntar a ",["name"]," por el resultado de la entrevista"],\
"Напомнить {name} про ответ":["Preguntar a ",["name"]," por una respuesta"],\
"Напомнить про ответ":["Hacer seguimiento"],\
"Напомнить про ответ по «{role}»":["Hacer seguimiento de ",["role"]],\
"Новая вакансия: {title}":["Oferta nueva: ",["title"]],\
"Одобрить пост «{title}»":["Aprobar la publicación «",["title"],"»"],\
"Одобрить пост {title}":["Aprobar la publicación ",["title"]],\
"Ответ на отклик «{role}»":["Respuesta a la candidatura a ",["role"]],\
"Отправить отклик в «{company}»":["Enviar tu candidatura a ",["company"]],\
"Отправить отклик на «{role}»":["Enviar tu candidatura a ",["role"]],\
"Приглашение на интервью: {role}":["Invitación a una entrevista: ",["role"]],\
"Сообщение от «{company}»":["Un mensaje de ",["company"]],\
"Сообщение по отклику «{role}»":["Un mensaje sobre la candidatura a ",["role"]],\
"{places} и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["places"]," y ",["rest","plural",{"one":["#"," país más"],"other":["#"," países más"]}]],\
"{amounts} тыс.":[["amounts"]," k"],\
"Работодатель открыл текст вакансии не всем соискателям — прочитайте его на площадке.":["La empresa no ha hecho visible el texto de esta oferta para todos los candidatos. Léelo en el portal de empleo."],\
"Процента нет: {caption}":["Sin porcentaje: ",["caption"]],\
"Совпадение {percent} %, по {total} требованиям":[["percent"]," % de compatibilidad en ",["total"]," requisitos"],\
"Совпадение считается":["Calculando tu compatibilidad"],\
"Не удалось определить язык письма. Выберите его вручную.":["No se pudo detectar el idioma de la carta. Elígelo manualmente."],\
"Не удалось сохранить снимок письма.":["No se pudo guardar la copia de la carta de presentación."],\
"Не удалось загрузить пути.":["No se pudieron cargar las rutas."],\
"Не удалось подготовить письмо.":["No se pudo preparar la carta de presentación."],\
"DOCX повреждён или не является документом Word.":["Este DOCX está dañado o no es un documento de Word."],\
"В DOCX не найден основной текст документа.":["Este DOCX no tiene texto principal."],\
"В DOCX не найден читаемый текст.":["Este DOCX no tiene texto legible."],\
"Для этого формата нет текстового извлечения.":["No se puede extraer texto de este formato."],\
"PDF больше {limit} МБ. Сохраните более компактную копию.":["Este PDF pesa más de ",["limit"]," MB. Guarda una copia más pequeña."],\
"В PDF больше 40 страниц. Выберите именно резюме.":["Este PDF tiene más de 40 páginas. Elige el currículum en sí."],\
"В PDF слишком мало читаемого текста. Используйте PDF с текстовым слоем или запасной ввод.":["Este PDF tiene muy poco texto legible. Usa un PDF con texto seleccionable o introdúcelo a mano."],\
"Выберите PDF-файл.":["Elige un archivo PDF."],\
"Исходный файл не был принят как полное резюме.":["El archivo original no se aceptó como currículum completo."],\
"с нераспознанным содержимым":["con contenido no reconocido"],\
"Структуру PDF не удалось надёжно прочитать. Нужен другой файл или ручная проверка.":["No se pudo leer con fiabilidad la estructura de este PDF. Usa otro archivo o revísalo a mano."],\
"Частичный текст не был принят как полное резюме.":["El texto parcial no se aceptó como currículum completo."],\
"Часть PDF читается, но для страниц {pageList} нужен OCR. ":["Una parte de este PDF es legible, pero las páginas ",["pageList"]," necesitan OCR. "],\
"Это скан: нужен OCR для страниц {pageList}. ":["Es un escaneo: las páginas ",["pageList"]," necesitan OCR. "],\
"Выберите файл PDF или DOCX.":["Elige un archivo PDF o DOCX."],\
"Файл больше 10 МБ. Выберите файл меньшего размера.":["Este archivo pesa más de 10 MB. Elige uno más pequeño."]\
}')as Messages;
