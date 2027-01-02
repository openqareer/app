/*eslint-disable*/import type{Messages}from"@lingui/core";export const messages=JSON.parse('{\
"{time} по Москве":[["time"],", horário de Moscou"],\
"Вход в приложение OpenQareer":["Login no aplicativo OpenQareer"],\
"Вход и безопасность":["Login e segurança"],\
"Выполнен вход в ваш аккаунт OpenQareer: «{device}», {when}.":["Foi feito um login na sua conta do OpenQareer: “",["device"],"”, ",["when"],"."],\
"Если это были не вы, завершите эту сессию в «Вход и безопасность» и смените пароль.":["Se não foi você, encerre esta sessão em “Login e segurança” e troque a senha."],\
"Здравствуйте, {name}!":["Olá, ",["name"],"!"],\
"Здравствуйте!":["Olá!"],\
"Адрес уже подтверждён. Войдите в кабинет.":["Este endereço já está confirmado. Entre na sua conta."],\
"Временные и одноразовые почтовые ящики не поддерживаются. Пожалуйста, укажите постоянный рабочий или личный email.":["Não aceitamos endereços de e-mail temporários ou descartáveis. Use um e-mail permanente, pessoal ou de trabalho."],\
"Для смены email потребуется отдельное подтверждение нового адреса.":["Para alterar o e-mail, é preciso confirmar o novo endereço."],\
"Код не подходит. Проверьте письмо и попробуйте ещё раз.":["O código não confere. Verifique o e-mail e tente de novo."],\
"Лимит отправки кода исчерпан. Попробуйте позже.":["Você atingiu o limite de solicitações de código. Tente de novo mais tarde."],\
"Не удалось отправить письмо с кодом. Попробуйте ещё раз.":["Não foi possível enviar o e-mail com o código. Tente de novo."],\
"Повторно отправить код можно через {seconds} с.":["Você poderá solicitar outro código em ",["seconds"]," s."],\
"Попытки закончились. Отправьте новый код.":["Suas tentativas acabaram. Solicite um novo código."],\
"Срок действия кода закончился. Отправьте новый код.":["O código expirou. Solicite um novo."],\
"У этого адреса почта не принимается. Проверьте домен после @.":["Este endereço não recebe e-mails. Confira o que vem depois do @."],\
"Введите email адрес.":["Informe um endereço de e-mail."],\
"Некорректный формат email адреса.":["Este endereço de e-mail não é válido."],\
"Политика обработки персональных данных":["Política de privacidade"],\
"Ваш код подтверждения: {code}. Он действует 15 минут. Если это были не вы, проигнорируйте письмо.":["Seu código de verificação é ",["code"],". Ele vale por 15 minutos. Se você não o solicitou, ignore este e-mail."],\
"Код подтверждения email — OpenQareer":["Seu código de verificação do OpenQareer"],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID на устройстве «{device}».":["O login com Touch ID / Face ID foi adicionado à sua conta do OpenQareer no dispositivo “",["device"],"”."],\
"В ваш аккаунт OpenQareer добавлен вход по Touch ID / Face ID.":["O login com Touch ID / Face ID foi adicionado à sua conta do OpenQareer."],\
"Добавлен вход по Touch ID / Face ID — OpenQareer":["Login com Touch ID / Face ID adicionado ao OpenQareer"],\
"Если это были не вы, смените пароль: при сбросе пароля все ключи входа удаляются.":["Se não foi você, troque a senha. Ao redefinir a senha, todas as chaves de acesso são removidas."],\
"Если вы не запрашивали сброс, ничего делать не нужно.":["Se você não solicitou a redefinição, não precisa fazer nada."],\
"Задать новый пароль":["Definir nova senha"],\
"Мы получили запрос на сброс пароля. Ссылка действует один час и сработает только один раз.":["Recebemos uma solicitação para redefinir sua senha. O link vale por uma hora e funciona apenas uma vez."],\
"Сброс пароля":["Redefinir senha"],\
"Сброс пароля — OpenQareer":["Redefina sua senha do OpenQareer"],\
"Автопродление можно отключить в OpenQareer в разделе «Подписка и оплата». При отмене доступ останется до конца оплаченного периода.":["Você pode desativar a renovação automática no OpenQareer, na seção “Assinatura e pagamento”. Se cancelar, o acesso continua até o fim do período pago."],\
"Здравствуйте.":["Olá!"],\
"Списание за тариф {plan} {chargeAt}":["Cobrança do plano ",["plan"],": ",["chargeAt"]],\
"Списание за тариф {plan} запланировано на {chargeAt}. Сумма — {amount}.":["A cobrança do plano ",["plan"]," está programada para ",["chargeAt"],". Valor: ",["amount"],"."],\
"Автопродление пока недоступно. Оплатите тариф на месяц.":["A renovação automática ainda não está disponível. Pague por um mês."],\
"Активная подписка не найдена.":["Nenhuma assinatura ativa encontrada."],\
"Вы уже используете этот тариф или выше.":["Você já está neste plano ou em um superior."],\
"Выберите доступный платный тариф.":["Escolha um plano pago disponível."],\
"Дождитесь подтверждения текущего платежа.":["Aguarde a confirmação do pagamento atual."],\
"Заказ не найден.":["Pedido não encontrado."],\
"История платежей временно недоступна.":["O histórico de pagamentos está temporariamente indisponível."],\
"Не удалось создать ссылку на оплату.":["Não foi possível criar o link de pagamento."],\
"Нужна действующая сессия кандидата.":["Entre na sua conta para continuar."],\
"Оплата временно недоступна.":["O pagamento está temporariamente indisponível."],\
"Оплата не началась. Создайте новый заказ.":["O pagamento não foi iniciado. Crie um novo pedido."],\
"Передайте корректный Idempotency-Key.":["Informe um Idempotency-Key válido."],\
"Подтвердите email перед оплатой.":["Confirme seu e-mail antes de pagar."],\
"Пробный Pro временно недоступен. Попробуйте позже.":["O teste do Pro está temporariamente indisponível. Tente de novo mais tarde."],\
"Пробный период больше не предоставляется":["O período de teste não está mais disponível"],\
"Проверьте номер заказа.":["Confira o número do pedido."],\
"Проверьте параметры списка чеков.":["Confira os parâmetros da lista de recibos."],\
"Создание ссылки на оплату ещё выполняется.":["O link de pagamento ainda está sendo criado."],\
"Состояние оплаты временно недоступно.":["O status do pagamento está temporariamente indisponível."],\
"Управление подпиской временно недоступно.":["As configurações da assinatura estão temporariamente indisponíveis."],\
"Управление тарифом временно недоступно.":["As configurações do plano estão temporariamente indisponíveis."],\
"Цена изменилась. Проверьте новую и нажмите ещё раз.":["O preço mudou. Confira o novo e clique novamente."],\
"Этот ключ уже использован для другого тарифа.":["Esta chave já foi usada em outro plano."],\
"Оплата тарифа {plan}":["Pagamento do plano ",["plan"]],\
"{feature}: доступно на тарифе {plan} и выше.":[["feature"],": disponível no plano ",["plan"]," e superiores."],\
"Адаптация на новом месте":["Integração em um novo emprego"],\
"Ведение аккаунта и оптимизация профиля LinkedIn":["Gestão da conta e do perfil no LinkedIn"],\
"Вопросы к собеседованиям":["Perguntas de entrevistas"],\
"Помощь в торге по офферу":["Ajuda na negociação da proposta"],\
"Проверка навыков":["Verificação de habilidades"],\
"Разбор прохождения интервью":["Análise da entrevista"],\
"Хочу в компанию: поиск связей для рекомендаций":["Empresas-alvo: encontrar pessoas que podem indicar você"],\
"Цели и KPI в карьерном дневнике":["Metas e KPIs no seu diário de carreira"],\
"{label} не входят в ваш тариф.":[["label"],": não incluído no seu plano."],\
"{label}: без лимита.":[["label"],": sem limite."],\
"{label}: квота месяца исчерпана ({limit}).":[["label"],": limite do mês atingido (",["limit"],")."],\
"Автоотклики":["Candidatura automática"],\
"Больше — на тарифе {plan}.":["Tenha mais no plano ",["plan"],"."],\
"Диалоги консультанта":["Conversas com o coach de IA"],\
"Отклики с резюме и письмом":["Candidaturas com currículo e carta"],\
"Тренировки интервью":["Treinos de entrevista"],\
"Черновики LinkedIn":["Rascunhos do LinkedIn"],\
"Действия требуют обязательного подтверждения кандидатом":["As ações exigem a sua confirmação expressa."],\
"Исполнитель действий не подключён к сессии на этом устройстве. Действия не запускались.":["O executor de ações não está conectado à sessão neste dispositivo. Nenhuma ação foi executada."],\
"Подключите свою сессию {platform} в приложении для компьютера.":["Conecte a sua sessão do ",["platform"]," no aplicativo para computador."],\
"Сессия площадки не совпадает с аккаунтом кандидата.":["A sessão da plataforma não corresponde à sua conta."],\
"Ссылка действия должна вести на выбранную площадку по защищённому соединению.":["O link da ação deve levar à plataforma escolhida por uma conexão segura."],\
"Суточный лимит действий исчерпан или сейчас действуют тихие часы.":["O limite diário de ações foi atingido ou o horário de silêncio está em vigor."],\
"Требуется согласие кандидата на действия от его имени (actions_on_behalf)":["É necessário o seu consentimento para ações em seu nome (actions_on_behalf)."],\
"Вернуть прежний статус можно до конца дня, в который вы его сменили.":["Você pode desfazer a mudança de status até o fim do dia em que a fez."],\
"Этот статус уже выбран.":["Este status já está selecionado."],\
"Навыки: {skills}":["Habilidades: ",["skills"]],\
"по настоящее время":["atual"],\
"Целевая роль: {role}":["Cargo pretendido: ",["role"]],\
"Сначала добавьте в профиль опыт.":["Primeiro, adicione experiência ao seu perfil."],\
"Фото из LinkedIn нет.":["Não há foto no LinkedIn."],\
"Отменить ответ можно до конца дня, в который вы ответили.":["Você pode desfazer uma resposta até o fim do dia em que a deu."],\
"Этот вопрос уже неактуален.":["Esta pergunta não é mais relevante."],\
"{sender} (через OpenQareer)":[["sender"]," (via OpenQareer)"],\
"Вам пришло письмо":["Você recebeu um e-mail"],\
"Код для доступа к письмам":["Código para acessar seus e-mails"],\
"Код: {code}. Он действует 15 минут. Если вы его не запрашивали, никому его не сообщайте.":["Código: ",["code"],". Ele é válido por 15 minutos. Se você não o solicitou, não o compartilhe com ninguém."],\
"На ваш адрес {address} пришло письмо. Прочитайте его в кабинете: {url}":["Chegou um e-mail no seu endereço ",["address"],". Leia-o na sua conta: ",["url"]],\
"Письмо от {sender} пришло на ваш адрес {address}.":["Este e-mail de ",["sender"]," chegou ao seu endereço ",["address"],"."],\
"Письмо от работодателя":["E-mail de um empregador"],\
"Эти вложения не пересланы, в них могут быть программы: {names}.":["Estes anexos não foram encaminhados porque podem conter programas: ",["names"],"."],\
"Войти снова":["Entrar de novo"],\
"Вход в hh.ru истёк":["Sua sessão no hh.ru expirou"],\
"Есть находки для проверки":["Achados para revisar"],\
"Есть ответ работодателя":["O empregador respondeu"],\
"ИИ-консультант предложил правки":["Seu coach de IA sugeriu alterações"],\
"Импорт профиля завершён":["Importação do perfil concluída"],\
"Как прошло интервью?":["Como foi a entrevista?"],\
"Напомнить за день":["Lembrar um dia antes"],\
"Напомнить рекрутеру":["Fazer follow-up com o recrutador"],\
"Новые вакансии по вашей роли":["Novas vagas para o seu cargo"],\
"Ответить":["Responder"],\
"Отклик не доставлен":["Candidatura não entregue"],\
"Открыть комментарий":["Abrir o comentário"],\
"Открыть отклик":["Abrir candidatura"],\
"Открыть письмо":["Abrir a carta"],\
"Открыть подписку":["Abrir assinatura"],\
"Открыть пост":["Abrir o post"],\
"Открыть профиль":["Abrir perfil"],\
"Письмо ждёт одобрения":["Uma carta de apresentação aguarda sua aprovação"],\
"Подписка {plan} подключена":["Assinatura ",["plan"]," ativada"],\
"Подписка подключена":["Assinatura ativada"],\
"Подтвердить находки":["Confirmar achados"],\
"Пора опубликовать пост":["Hora de publicar seu post"],\
"Пора оставить комментарий":["Hora de deixar um comentário"],\
"Посмотреть правки":["Ver alterações"],\
"Пост ждёт одобрения":["Um post aguarda sua aprovação"],\
"Работодатель задал вопрос":["A empresa fez uma pergunta"],\
"Работодатель открыл письмо":["O empregador abriu sua carta"],\
"Разобрать":["Analisar"],\
"Скоро интервью":["Entrevista chegando"],\
"Смотреть вакансии":["Ver vagas"],\
"Аудит условий и ожиданий":["Revisar condições e expectativas"],\
"Банк":["Banco"],\
"Внедрение долгосрочных практик":["Implantar práticas de longo prazo"],\
"Вопросы к первой встрече с руководителем":["Perguntas para a primeira reunião com seu gestor"],\
"Встреча: {who}":["Reunião: ",["who"]],\
"Встречи один на один":["Reuniões individuais"],\
"Встречи один на один: первые 4":["Reuniões individuais: as primeiras 4"],\
"Дата и время выхода, куда прийти":["Data e horário de início, aonde ir"],\
"Диагностика процессов и метрик":["Revisar processos e métricas"],\
"Документы":["Documentos"],\
"Доступы":["Acessos"],\
"Есть ли согласованный штат и бюджет найма?":["O quadro de pessoal e o orçamento de contratação estão aprovados?"],\
"Жильё и дорога до работы":["Moradia e trajeto até o trabalho"],\
"Жильё и налоговое резидентство":["Moradia e residência fiscal"],\
"Завершить осязаемое улучшение процесса или продукта для подтверждения доверия.":["Concluir uma melhoria visível em um processo ou produto para construir confiança."],\
"Закрепить утверждённые регламенты разработки, грейдирования или релизов.":["Documentar as regras aprovadas de desenvolvimento, níveis de cargo ou releases."],\
"Закрыть дела на старой работе":["Encerrar pendências no emprego antigo"],\
"Зарплатная карта":["Conta bancária para o salário"],\
"Зафиксировать критические уязвимости и узкие места в инфраструктуре или продукте.":["Listar vulnerabilidades críticas e gargalos na infraestrutura ou no produto."],\
"Защита дорожной карты":["Apresentar o roadmap"],\
"Заявление и отработка: дата последнего дня":["Pedido de demissão e aviso prévio: seu último dia"],\
"Заявление на вычеты по НДФЛ":["Pedido de dedução do imposto de renda"],\
"Знакомство с командой":["Conhecer a equipe"],\
"Знакомство с командой и порядок работы":["Conhecer a equipe e entender como ela trabalha"],\
"Изучить открытые архитектурные решения, релизные циклы и продукты компании.":["Estudar as decisões de arquitetura públicas, os ciclos de release e os produtos da empresa."],\
"Испытательный срок: что в нём оценивают":["Período de experiência: o que é avaliado"],\
"Итоги испытательного срока":["Resultados do período de experiência"],\
"Как сейчас идёт основной процесс: по шагам":["Como o processo principal funciona hoje, passo a passo"],\
"Какие решения принимаю я, а какие нужно согласовать?":["Quais decisões são minhas e quais precisam de aprovação?"],\
"Карта ключевых лиц":["Mapa das pessoas-chave"],\
"Карта рисков и технического долга":["Mapa de riscos e dívida técnica"],\
"Когда выдадут пропуск, ноутбук и доступы":["Quando você recebe crachá, notebook e acessos"],\
"Кто и по каким критериям принимает решение по испытательному сроку, записаны ли критерии?":["Quem decide sobre o período de experiência, com quais critérios, e eles estão por escrito?"],\
"Налоговое резидентство: не изменилось ли":["Residência fiscal: verificar se mudou"],\
"Обсудить прогресс со стейкхолдерами и скорректировать курс при необходимости.":["Discutir o progresso com os stakeholders e ajustar o rumo, se preciso."],\
"Общая встреча: кто чем занят":["Reunião da equipe: quem faz o quê"],\
"Определить кадровые дефициты, перегруженные роли и потребности в найме.":["Identificar lacunas de pessoal, funções sobrecarregadas e necessidades de contratação."],\
"Ответить другим работодателям с благодарностью":["Agradecer e responder a outros empregadores"],\
"Оценить текущий Time-to-Market, частоту релизов и уровень инцидентов.":["Avaliar o time to market atual, a frequência de releases e a taxa de incidentes."],\
"Оценка команды и компетенций":["Avaliar a equipe e suas competências"],\
"Первый замер главного показателя":["Primeira medição do seu indicador principal"],\
"Перевести автоплатежи со старой карты":["Transferir os pagamentos automáticos do cartão antigo"],\
"План первой недели":["Plano da primeira semana"],\
"Повторять раз в 2 недели":["Repetir a cada 2 semanas"],\
"Подготовить драфт дорожной карты развития подразделения на 6–12 месяцев.":["Preparar um rascunho de roadmap de 6 a 12 meses para sua área."],\
"Почему ушёл предшественник?":["Por que a pessoa anterior saiu?"],\
"Почта, мессенджер, календарь":["E-mail, mensageiro, agenda"],\
"Презентовать стратегию и OKR на следующий год руководству компании.":["Apresentar a estratégia e os OKRs do próximo ano à liderança da empresa."],\
"Провести вводные беседы со всеми прямыми подчинёнными: боли, ожидания, сильные стороны.":["Fazer as primeiras conversas com todos os subordinados diretos: dores, expectativas, pontos fortes."],\
"Провести формальный обзор результатов 30-60-90 и зафиксировать прохождение.":["Fazer uma revisão formal de 30-60-90 e confirmar que você foi aprovado."],\
"Промежуточный синк 60 дней":["Check-in de 60 dias"],\
"Пропуск и доступ в помещения":["Crachá e acesso aos ambientes"],\
"Рабочие системы команды":["Sistemas de trabalho da equipe"],\
"Реализация первой быстрой победы":["Entregar a primeira vitória rápida"],\
"С каждым по 45 минут: что мешает, чего ждут от меня":["45 minutos com cada pessoa: o que atrapalha, o que esperam de mim"],\
"Сверка ожиданий с руководителем":["Alinhar expectativas com seu gestor"],\
"Серия встреч 1:1 с командой":["Reuniões individuais com a equipe"],\
"Скрыть резюме на hh.ru":["Ocultar seu currículo no hh.ru"],\
"Согласовать с нанимающим менеджером критерии успешности испытательного срока.":["Alinhar com o gestor contratante os critérios de sucesso do período de experiência."],\
"Составить предварительный список руководителей и стейкхолдеров для вводных встреч.":["Listar os gestores e stakeholders para as primeiras reuniões."],\
"Технический и продуктовый экспресс-анализ":["Análise rápida da tecnologia e do produto"],\
"Трудовой договор и испытательный срок":["Contrato de trabalho e período de experiência"],\
"Уточнить приоритеты первых 30 дней и согласовать первые быстрые победы (quick wins).":["Esclarecer as prioridades dos primeiros 30 dias e combinar as primeiras vitórias rápidas (quick wins)."],\
"Уточнить у HR":["Perguntar ao RH"],\
"Формирование проекта стратегии":["Elaborar a estratégia"],\
"Что в команде нельзя ломать в первый месяц?":["O que não devo mudar na equipe no primeiro mês?"],\
"Что для вас успех к 90-му дню и как он измеряется?":["O que é sucesso para você no dia 90 e como isso é medido?"],\
"Нет данных о вилке для этой роли — укажите свою":["Não temos faixa salarial para este cargo. Informe a sua."],\
"Ожидания из вашего профиля":["Expectativas salariais do seu perfil"],\
"от {amount} {sign}":["a partir de ",["amount"]," ",["sign"]],\
"общий знакомый: {via}":["conexão em comum: ",["via"]],\
"работали вместе в «{company}»":["trabalharam juntos na “",["company"],"”"],\
"работали вместе в «{company}», {when}":["trabalharam juntos na “",["company"],"”, ",["when"]],\
"с {year}":["desde ",["year"]],\
"{company} задаёт вопрос":[["company"]," fez uma pergunta"],\
"{company} ответил на отклик":[["company"]," respondeu à sua candidatura"],\
"{company} приглашает на интервью":[["company"]," convida você para uma entrevista"],\
"{company} прислал оффер":[["company"]," enviou uma proposta"],\
"{company} просит заполнить анкету":[["company"]," pede que você preencha um formulário"],\
"{company} прочитал отклик":[["company"]," leu sua candidatura"],\
"{company}: письмо ждёт одобрения":[["company"],": a carta de apresentação aguarda sua aprovação"],\
"{role} и ещё {count}":[["role"]," e mais ",["count"]],\
"Вас приглашают на интервью":["Você foi convidado para uma entrevista"],\
"Как прошло интервью с {company}?":["Como foi a entrevista com ",["company"],"?"],\
"Отклик не доставлен · {company}":["Candidatura não entregue · ",["company"]],\
"Пришёл оффер":["Você recebeu uma proposta"],\
"Просят заполнить анкету":["Pedem que você preencha um formulário"],\
"Скоро интервью · {company}":["Entrevista chegando · ",["company"]],\
"Цифровой след: {count, plural, one {# новая находка} few {# новые находки} many {# новых находок} other {# новой находки}}":["Presença online: ",["count","plural",{"one":["#"," novo achado"],"other":["#"," novos achados"]}]],\
"Цифровой след: новые находки":["Presença online: novos achados"],\
"{lead} — на «Сегодня»":[["lead"]," em Hoje"],\
"Ближайшая встреча":["Próxima reunião"],\
"В профиль: результат":["Para o perfil: um resultado"],\
"Вакансии новой профессии":["Vagas na nova área"],\
"Вакансии новой профессии: {profession}":["Vagas na nova área: ",["profession"]],\
"Вакансии по этой роли":["Vagas para este cargo"],\
"Ваши отклики":["Suas candidaturas"],\
"Ваши отклики и сохранённые вакансии":["Suas candidaturas e vagas salvas"],\
"Меню и все разделы":["O menu e todas as seções"],\
"Новое за неделю":["Novidades da semana"],\
"Новые вакансии за неделю":["Novas vagas esta semana"],\
"Один вопрос о профиле":["Uma pergunta sobre seu perfil"],\
"План 30-60-90 и цели":["Plano de 30-60-90 dias e metas"],\
"План на первые 90 дней":["Plano para os primeiros 90 dias"],\
"Поставить автоотклики на паузу":["Pausar a candidatura automática"],\
"Почему вы меняете профессию":["Por que você está mudando de carreira"],\
"Присылать подборку в своей роли раз в неделю":["Enviar vagas recomendadas para o meu cargo uma vez por semana"],\
"Профиль, проверки навыков и история изменений":["Seu perfil, verificações de habilidades e histórico de alterações"],\
"Путь в профессию в «Карьере»":["Seu caminho para a nova área, em Carreira"],\
"Роли по вашему опыту":["Cargos pela sua experiência"],\
"Роль поиска и соседние роли — в «Карьере»":["Seu cargo-alvo e cargos parecidos, em Carreira"],\
"Рост в роли в «Карьере»":["Crescimento no cargo, em Carreira"],\
"С первого места на «Сегодня» уйдёт: {lead}":["Deixa de ser o primeiro item em Hoje: ",["lead"]],\
"Следующее действие":["Próximo passo"],\
"Следующее действие по откликам и интервью":["Seu próximo passo em candidaturas e entrevistas"],\
"Сравнение ролей и проверка навыков — в «Карьере»":["Compare cargos e verifique suas habilidades, em Carreira"],\
"Цена вашей роли на рынке — в «Карьере»":["Quanto seu cargo paga no mercado, em Carreira"],\
"Что подходит и чего не хватает":["O que combina e o que falta"],\
"{count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," pessoa"],"other":["#"," pessoas"]}]],\
"{line}, цель — {target}":[["line"],", meta: ",["target"]],\
"{title} отстаёт от плана":[["title"]," está atrasada em relação ao plano"],\
"{title}: за первые 90 дней — {results}.":[["title"],". Nos meus primeiros 90 dias: ",["results"],"."],\
"30 минут на этой неделе?":["Você tem 30 minutos esta semana?"],\
"Без встречи — {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," pessoa"],"other":["#"," pessoas"]}]," ainda sem reunião"],\
"Встречи с {met} из {total, plural, one {# человека} few {# человек} many {# человек} other {# человека}}":["Conversou com ",["met"]," de ",["total","plural",{"one":["#"," pessoa"],"other":["#"," pessoas"]}]],\
"За 90 дней {done} из {total} целей достигнуто, {behind} в работе.":["Em 90 dias, ",["done"]," de ",["total"]," metas foram atingidas e ",["behind"]," estão em andamento."],\
"За 90 дней {done} из {total} целей достигнуто.":["Em 90 dias, ",["done"]," de ",["total"]," metas foram atingidas."],\
"Задачи первого месяца: {done} из {total}":["Tarefas do primeiro mês: ",["done"]," de ",["total"]],\
"задачи: {done} из {total}":["tarefas: ",["done"]," de ",["total"]],\
"замеров нет":["sem medições"],\
"Как вы оцениваете мой старт?":["Como você avalia o meu começo?"],\
"Команда":["Equipe"],\
"Не закрыто задач первого месяца — {count}":[["count"]," tarefas do primeiro mês ainda abertas"],\
"Нужен ваш совет: {signal}.":["Gostaria da sua opinião sobre isto: ",["signal"],"."],\
"План":["Plano"],\
"Подвожу итоги первого месяца: {facts}.":["Veja como estou após o primeiro mês: ",["facts"],"."],\
"Прошу зафиксировать критерии итоговой оценки и обсудить ожидания на следующий квартал.":["Gostaria de alinhar os critérios da minha avaliação final e conversar sobre as expectativas para o próximo trimestre."],\
"Результат":["Resultado"],\
"с {from} до {to}":["de ",["from"]," a ",["to"]],\
"Внести замер":["Adicionar uma medição"],\
"Разобрать, что мешает":["Descobrir o que está atrapalhando"],\
"Сделать следующий шаг":["Dar o próximo passo"],\
"Правка готова ниже: в профиль она встанет после «Применить».":["A edição está pronta abaixo: ela entrará no perfil depois de “Aplicar”."],\
"Сам профиль я не меняю: поправьте запись в «Профиле».":["Eu mesmo não altero o perfil: corrija o item em “Perfil”."],\
"YouTube не ответил, проверьте снова позже":["O YouTube não respondeu. Verifique de novo mais tarde"],\
"В последнюю проверку не входил":["Não fez parte da última verificação"],\
"Нет ника или ссылки на канал":["Sem nome de usuário ou link do canal"],\
"{field}: «{value}»":[["field"],": ",["value"]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["total","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}]],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, {toRemove} стоит убрать":[["total","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}],", ",["toRemove"]," para remover"],\
"{total, plural, one {# находка} few {# находки} many {# находок} other {# находки}}, ничего рискового":[["total","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}],", nada arriscado"],\
"база контактов показывает вашу почту или телефон":["um banco de contatos mostra seu e-mail ou telefone"],\
"в открытом коде виден ключ доступа":["uma chave de acesso está visível em código público"],\
"В профиль":["Adicionar ao perfil"],\
"в файле остались служебные данные":["o arquivo ainda contém dados ocultos"],\
"Ваша почта":["Seu e-mail"],\
"заброшенный профиль ещё открыт":["um perfil abandonado ainda é público"],\
"Закрыть аккаунты":["Fechar contas"],\
"Ключ доступа в открытом коде":["Chave de acesso em código público"],\
"Находка":["Achado"],\
"Ничего рискового":["Nada arriscado"],\
"подтверждает ваш опыт":["confirma sua experiência"],\
"Попросить исправить":["Pedir correção"],\
"Почта и телефон в базе контактов":["E-mail e telefone em um banco de contatos"],\
"Почта или телефон":["E-mail ou telefone"],\
"Проверить":["Verificar"],\
"расходится с резюме":["não confere com seu currículo"],\
"Расхождение с резюме":["Não confere com seu currículo"],\
"Скрыть":["Ocultar"],\
"Служебные данные файла":["Dados ocultos do arquivo"],\
"совпадение по имени не подтверждено":["o nome coincide, mas pode não ser você"],\
"старая копия страницы ещё открыта":["uma cópia antiga da página ainda é pública"],\
"старые аккаунты на эту почту ещё открыты":["contas antigas com este e-mail ainda estão abertas"],\
"страницу находят по нику, чья она — неизвестно":["encontrada pelo nome de usuário, dono desconhecido"],\
"Это не моё":["Não é meu"],\
"Адрес найден в записи об утечке; пароль не передавался.":["Este e-mail aparece em um vazamento de dados. A senha não foi exposta."],\
"Архивная копия профиля":["Cópia arquivada de um perfil"],\
"В архиве найден снимок от {date}.":["O arquivo tem uma cópia de ",["date"],"."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}), дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["O documento tem comentários do revisor ",["name"]," (iniciais: ",["initials"],"), data: ",["date"],". Eles revelam quem participou de uma revisão interna. Risco: médio."],\
"В документе найдены комментарии рецензента «{name}» (инициалы: {initials}). Это раскрывает участников внутренней рецензии. Риск: средний.":["O documento tem comentários do revisor ",["name"]," (iniciais: ",["initials"],"). Eles revelam quem participou de uma revisão interna. Risco: médio."],\
"В документе найдены комментарии рецензента «{name}», дата: {date}. Это раскрывает участников внутренней рецензии. Риск: средний.":["O documento tem comentários do revisor ",["name"],", data: ",["date"],". Eles revelam quem participou de uma revisão interna. Risco: médio."],\
"В документе найдены комментарии рецензента «{name}». Это раскрывает участников внутренней рецензии. Риск: средний.":["O documento tem comentários do revisor ",["name"],". Eles revelam quem participou de uma revisão interna. Risco: médio."],\
"В корне репозитория «{repo}» обнаружен файл окружения: {file}. Публикация .env файлов создаёт прямую угрозу компрометации конфигурации. Риск: критический.":["A raiz do repositório ",["repo"]," tem um arquivo de ambiente: ",["file"],". Publicar arquivos .env coloca sua configuração em risco. Risco: crítico."],\
"В репозитории «{repo}» найден {what} в {file}, строка {line}. Риск: {risk}.":["No repositório ",["repo"],": ",["what"]," em ",["file"],", linha ",["line"],". Risco: ",["risk"],"."],\
"В файле найден внутренний путь к файловой системе: «{path}». Это раскрывает структуру каталогов и имя пользователя. Риск: средний.":["O arquivo contém um caminho interno do sistema de arquivos: ",["path"],". Ele revela a estrutura de pastas e o nome de usuário. Risco: médio."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}, высота {altitude}м. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["O arquivo contém coordenadas GPS exatas: latitude ",["latitude"],", longitude ",["longitude"],", altitude ",["altitude"]," m. Elas revelam onde a foto foi tirada (casa, escritório). Risco: alto."],\
"В файле обнаружены точные координаты GPS: широта {latitude}, долгота {longitude}. Это раскрывает место съёмки (дом, офис). Риск: высокий.":["O arquivo contém coordenadas GPS exatas: latitude ",["latitude"],", longitude ",["longitude"],". Elas revelam onde a foto foi tirada (casa, escritório). Risco: alto."],\
"В файле содержится история правок ({parts}). Рекрутёр сможет проследить процесс подготовки документа. Риск: средний.":["O arquivo contém o histórico de edições (",["parts"],"). O recrutador pode rastrear como o documento foi preparado. Risco: médio."],\
"В файле указан автор: «{author}». Рекрутёр увидит реальное имя создателя в свойствах файла. Риск: средний.":["O arquivo cita o autor: ",["author"],". O recrutador verá quem o criou nas propriedades do arquivo. Risco: médio."],\
"В файле указана компания: «{company}». Рекрутёр увидит корпоративную принадлежность или лицензиата. Риск: высокий.":["O arquivo cita uma empresa: ",["company"],". O recrutador verá a qual empresa ele ou sua licença pertence. Risco: alto."],\
"В файле указана программа создания: «{app}». Риск: низкий.":["O arquivo cita o aplicativo em que foi criado: ",["app"],". Risco: baixo."],\
"внутренний корпоративный домен":["domínio corporativo interno"],\
"высокий":["alto"],\
"Дата окончания: {company}":["Data de término: ",["company"]],\
"Добавить пояснение о перерыве в работе (обучение, саббатикал, пет-проекты)":["Explique a pausa na carreira (estudos, ano sabático, projetos pessoais)"],\
"Должность и грейд: {company}":["Cargo e nível: ",["company"]],\
"изменён: {date}":["modificado: ",["date"]],\
"История правок: редакция документа":["Histórico de edições: revisão do documento"],\
"История правок: рецензент":["Histórico de edições: revisor"],\
"Канал YouTube":["Canal do YouTube"],\
"Канал YouTube {name}":["Canal do YouTube ",["name"]],\
"Канал по вашей ссылке существует.":["O canal do seu link existe."],\
"Канал с вашим ником существует.":["Existe um canal com seu nome de usuário."],\
"ключ AWS":["chave da AWS"],\
"критический":["crítico"],\
"Метаданные документа: автор":["Metadados do documento: autor"],\
"Метаданные документа: локальный путь к файлу":["Metadados do documento: caminho local do arquivo"],\
"Метаданные документа: организация/компания":["Metadados do documento: organização ou empresa"],\
"Метаданные документа: программное обеспечение":["Metadados do documento: software"],\
"Метаданные изображения: геолокация (GPS)":["Metadados da imagem: localização (GPS)"],\
"Наложение с {start} по {end}":["Sobreposição de ",["start"]," a ",["end"]],\
"Обнаружен секрет в публичном коде: {what}":["Segredo encontrado em código público: ",["what"]],\
"Обнаружен файл переменных окружения: .env":["Arquivo de variáveis de ambiente encontrado: .env"],\
"Открытая страница найдена по нику.":["Página pública encontrada pelo nome de usuário."],\
"Параллельная занятость: {before} и {after}":["Empregos sobrepostos: ",["before"]," e ",["after"]],\
"Параллельные роли":["Cargos sobrepostos"],\
"Перерыв более 6 месяцев":["Pausa de mais de 6 meses"],\
"приватный криптографический ключ":["chave criptográfica privada"],\
"Разрыв в стаже: {before} -> {after}":["Lacuna na carreira: ",["before"]," -> ",["after"]],\
"ревизия: {number}":["revisão: ",["number"]],\
"ревизия: {number}, {rest}":["revisão: ",["number"],", ",["rest"]],\
"редактор: «{first}», {rest}":["editor: ",["first"],", ",["rest"]],\
"редактор: «{name}»":["editor: ",["name"]],\
"секретный ключ API (sk-*)":["chave secreta de API (sk-*)"],\
"Синхронизировать дату окончания работы в {platform} с основным резюме":["Iguale a data de término no ",["platform"]," à do seu currículo principal"],\
"Совпадение по имени не подтверждено; проверьте открытую страницу.":["O nome coincide, mas pode não ser você. Confira a página pública."],\
"создан: {date}":["criado: ",["date"]],\
"создан: {date}, {rest}":["criado: ",["date"],", ",["rest"]],\
"Страница с вашим ником существует.":["Existe uma página com seu nome de usuário."],\
"токен GitHub":["token do GitHub"],\
"токен Slack":["token do Slack"],\
"Указать формат занятости (совместительство, парт-тайм, консультации)":["Informe o tipo de vínculo (segundo emprego, meio período, consultoria)"],\
"Уточнить формулировку должности и грейда в профиле {platform}":["Esclareça o cargo e o nível no seu perfil do ",["platform"]],\
"выполнено {done} из {total, plural, one {# задачи} other {# задач}}":[["done"]," de ",["total","plural",{"one":["#"," tarefa"],"other":["#"," tarefas"]}]," concluídas"],\
"Дневник, {day}":["Diário, ",["day"]],\
"до {day}":["até ",["day"]],\
"из плана 30-60-90":["do seu plano de 30-60-90"],\
"План 90 дней":["Plano de 90 dias"],\
"План 90 дней закрыт":["Plano de 90 dias concluído"],\
"срок прошёл {day}":["venceu em ",["day"]],\
"цель в дневнике от {day}":["meta do diário de ",["day"]],\
"В истории «{title}» опишите ситуацию, задачу, личные действия и проверяемый результат.":["Na sua história “",["title"],"”, descreva a situação, a tarefa, o que você mesmo fez e um resultado que possa ser verificado."],\
"Выбор и компромисс объяснены.":["A escolha e o trade-off estão explicados."],\
"Для вакансии «{vacancy}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para a vaga “",["vacancy"],"”, projete um serviço de notificações usando ",["skill"],", com novas tentativas de entrega e proteção contra duplicatas."],\
"Для вакансии «{vacancy}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para a vaga “",["vacancy"],"”, projete um serviço de notificações com novas tentativas de entrega e proteção contra duplicatas."],\
"Для роли «{role}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para o cargo “",["role"],"”, projete um serviço de notificações usando ",["skill"],", com novas tentativas de entrega e proteção contra duplicatas."],\
"Для роли «{role}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.":["Para o cargo “",["role"],"”, projete um serviço de notificações com novas tentativas de entrega e proteção contra duplicatas."],\
"Добавьте наблюдаемый результат.":["Adicione um resultado que outras pessoas possam ver."],\
"Добавьте отказоустойчивость и мониторинг.":["Adicione tolerância a falhas e monitoramento."],\
"Добавьте показатели и риски.":["Adicione indicadores e riscos."],\
"Задача и критерий успеха обозначены.":["A tarefa e o critério de sucesso estão indicados."],\
"Компоненты решения обозначены.":["Os componentes estão nomeados."],\
"Контекст ситуации описан.":["A situação está descrita."],\
"Контроль результата учтён.":["A verificação do resultado está abordada."],\
"Личные действия описаны конкретно.":["Suas próprias ações estão descritas em detalhe."],\
"Назовите границы компонентов и потоки данных.":["Nomeie os limites dos componentes e os fluxos de dados."],\
"Назовите этапы и ответственных.":["Nomeie as etapas e quem é responsável."],\
"Начните с требований и ограничений.":["Comece pelos requisitos e pelas restrições."],\
"Не выделены ваши действия.":["Suas próprias ações não se destacam."],\
"Не обозначена задача.":["A tarefa não está indicada."],\
"Не объяснён выбор.":["A escolha não está explicada."],\
"Не описан контекст ситуации.":["A situação não está descrita."],\
"Не описано решение.":["A solução não está descrita."],\
"Не описаны компоненты решения.":["Os componentes não estão descritos."],\
"Не рассмотрена эксплуатация.":["A operação não foi abordada."],\
"Не сказано, как проверить результат.":["A resposta não diz como verificar o resultado."],\
"Не указан результат.":["O resultado não está indicado."],\
"Не уточнены требования.":["Os requisitos não foram esclarecidos."],\
"Не уточнены цели.":["As metas não foram esclarecidas."],\
"Расскажите о профессиональной ситуации, где вы решили сложную задачу. Опишите ситуацию, цель, свои действия и результат из собственного опыта.":["Conte uma vez em que você resolveu um problema difícil no trabalho. Descreva a situação, o objetivo, o que você fez e o resultado, com base na sua própria experiência."],\
"Результат описан.":["O resultado está descrito."],\
"Решение описано по шагам.":["A solução está descrita passo a passo."],\
"Сравните выбранный вариант с альтернативой.":["Compare sua escolha com uma alternativa."],\
"Требования и ограничения названы.":["Os requisitos e as restrições estão nomeados."],\
"Указан числовой результат.":["O resultado tem um número."],\
"Уточните ваш личный вклад.":["Seja mais específico sobre a sua contribuição."],\
"Уточните контекст и ограничения.":["Seja mais específico sobre o contexto e as restrições."],\
"Уточните объём и ограничения.":["Esclareça o volume e as restrições."],\
"Уточните ограничения и обоснуйте выбранный подход.":["Esclareça as restrições e explique por que você escolheu essa abordagem."],\
"Уточните сроки и ограничения.":["Esclareça os prazos e as restrições."],\
"Уточните цель и критерий успеха.":["Esclareça a meta e o critério de sucesso."],\
"Цели и ограничения названы.":["As metas e as restrições estão nomeadas."],\
"Эксплуатация учтена.":["A operação está abordada."],\
"Из раздела «Языки» вашего профиля":["Da seção “Idiomas” do seu perfil"],\
"дата проверки":["data do teste"],\
"источник":["fonte"],\
"Навык {name}":["Habilidade: ",["name"]],\
"Навык {name} — {details}":["Habilidade: ",["name"],", ",["details"]],\
"начало":["início"],\
"окончание":["término"],\
"проверкой":["por teste"],\
"статус":["status"],\
"уровень":["nível"],\
"уровень {level}":["nível ",["level"]],\
"{amounts} ₽":["₽",["amounts"]],\
"без фото":["sem foto"],\
"Возврат прежнего статуса":["Status anterior restaurado"],\
"Доход сейчас":["Renda atual"],\
"Не подтверждено вами":["Não confirmado por você"],\
"новое фото":["nova foto"],\
"Ожидания по доходу":["Renda esperada"],\
"подтверждён":["confirmado"],\
"Подтверждено вами":["Confirmado por você"],\
"прежнее фото":["foto anterior"],\
"Пример из опыта":["Exemplo da sua experiência"],\
"Профиль":["Perfil"],\
"Статус":["Status"],\
"фото":["foto"],\
"фото из LinkedIn":["foto do LinkedIn"],\
"Фото профиля":["Foto do perfil"],\
"Подойдёт фото в JPEG или PNG.":["Use uma foto em JPEG ou PNG."],\
"Файл не открылся как фото.":["Não foi possível abrir este arquivo como foto."],\
"Фото больше 5 МБ.":["A foto tem mais de 5 MB."],\
"Фото меньше 64 пикселей по стороне.":["A foto tem menos de 64 pixels em um dos lados."],\
"Фото слишком большое: уменьшите его до 1400 пикселей по стороне.":["A foto é grande demais. Reduza-a para 1400 pixels no lado maior."],\
"Из контактов вашего профиля":["Dos dados de contato do seu perfil"],\
"Из условий поиска в вашем профиле":["Das preferências de busca do seu perfil"],\
"Если предложенный текст не подходит, рядом есть «Другой вариант».":["Se o texto sugerido não servir, ao lado há “Outra versão”."],\
"Она встанет в резюме после «Применить».":["Ela entrará no currículo depois de “Aplicar”."],\
"{amounts} тыс. {code}":[["amounts"]," mil ",["code"]],\
"{amounts} тыс. ₽":["₽",["amounts"]," mil"],\
"{count} выше {sum}":[["count"]," acima de ",["sum"]],\
"{sign}{amounts} тыс.":[["sign"],["amounts"]," mil"],\
"выше {sum}":["acima de ",["sum"]],\
"Вакансия «{vacancy}» не относится к вашим ролям; кейсы по вакансиям выбранной роли «{selected}».":[["vacancy"]," não é um dos seus cargos, então os casos vêm de vagas do cargo que você selecionou, ",["selected"],"."],\
"Какие ограничения, команда или решение повлияли на этот результат?":["Quais restrições, equipe ou decisões influenciaram esse resultado?"],\
"Какой результат вашей работы можно подтвердить наблюдаемым фактом или показателем?":["Qual resultado do seu trabalho você consegue comprovar com um fato ou um número?"],\
"Какую часть работы в этой роли вы брали на себя?":["Que parte do trabalho você assumiu nesse cargo?"],\
"Кейс пропущен. Навык остался непроверенным; это не означает отсутствия опыта.":["Você pulou este caso, então a habilidade ainda não foi verificada. Isso não significa que você não tenha a experiência."],\
"Кейсы по вакансиям роли «{role}» из ваших гипотез; результат относится к выбранной роли «{selected}».":["Os casos vêm de vagas para ",["role"],", outro cargo da sua lista. O resultado vale para o cargo que você selecionou, ",["selected"],"."],\
"Мало данных по {skill}: навык есть в {count} из нужных {needed} вакансий роли.":["Poucos dados sobre ",["skill"],": ",["count"]," vagas para este cargo a mencionam, e precisamos de ",["needed"],"."],\
"Навык ещё не проверен.":["Esta habilidade ainda não foi verificada."],\
"Расскажите о практической ситуации, в которой вы применяли «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Descreva uma situação real em que você usou esta habilidade: ",["skill"],". Como você decidiu o que fazer, lidou com os riscos e verificou o resultado?"],\
"Расскажите о практической ситуации, в которой вы применяли требование «{skill}». Как вы выбрали действия, учли риски и проверили результат?":["Descreva uma situação real em que você atendeu a este requisito: ",["skill"],". Como você decidiu o que fazer, lidou com os riscos e verificou o resultado?"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} {role}":[["count","plural",{"one":["#"," nova vaga"],"other":["#"," novas vagas"]}]," para ",["role"]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашей роли":[["count","plural",{"one":["#"," nova vaga"],"other":["#"," novas vagas"]}]," para o seu cargo"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по вашим ролям":[["count","plural",{"one":["#"," nova vaga"],"other":["#"," novas vagas"]}]," para seus cargos"],\
"{source}, курс ЦБ на {date}":[["source"],", câmbio de ",["date"]],\
"в год":["por ano"],\
"в месяц":["por mês"],\
"в час":["por hora"],\
"Вилка вакансии {range}, {source}, {date}":["Faixa salarial da vaga ",["range"],", ",["source"],", ",["date"]],\
"до {amount}":["até ",["amount"]],\
"от {amount}":["a partir de ",["amount"]],\
". Верно?":[". Está certo?"],\
". Хотите сменить профессию?":[". Quer mudar de carreira?"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} за неделю, раньше {earlier}":[["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," esta semana, ",["earlier"]," antes disso"],\
"За 3 недели сохранили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} этого направления":["Em 3 semanas, você salvou ",["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]," nesta área"],\
"начали искать работу":["começou a procurar emprego"],\
"Откликнулись на {count} из них":["Candidatou-se a ",["count"]," delas"],\
"Отправили сами, не автооткликами":["Você mesmo enviou, sem candidatura automática"],\
"Похоже, вы ":["Parece que você "],\
"Пропустили {count, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}} с причиной «не та роль»":["Você pulou ",["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]," como “cargo errado”"],\
"Смотрите вакансии по направлению ":["Você está vendo vagas em "],\
"База данных":["Banco de dados"],\
"Балансировщик":["Balanceador de carga"],\
"Воркер":["Worker"],\
"Клиент":["Cliente"],\
"Кэш":["Cache"],\
"Мониторинг":["Monitoramento"],\
"Очередь":["Fila"],\
"Поисковый индекс":["Índice de busca"],\
"Сервис":["Serviço"],\
"Сервис {name}":["Serviço ",["name"]],\
"Хранилище":["Armazenamento"],\
"Шлюз API":["API gateway"],\
"Используйте стек из вакансии: {stack}.":["Use a stack da vaga: ",["stack"],"."],\
"Компоненты: {components}.":["Componentes: ",["components"],"."],\
"Компромисс: {tradeoff}.":["Trade-off: ",["tradeoff"],"."],\
"Контроль: показатели и риски; {operations}.":["Controle: indicadores e riscos; ",["operations"],"."],\
"Начните с вопросов о нагрузке: {requirements}.":["Comece com perguntas sobre a carga: ",["requirements"],"."],\
"Начните с вопросов: {requirements}.":["Comece com perguntas: ",["requirements"],"."],\
"Начните с целей и ограничений.":["Comece pelas metas e restrições."],\
"Предложите {service} для «{vacancy}» в «{company}»: {scope}.":["Proponha ",["service"]," para o cargo “",["vacancy"],"” na ",["company"],": ",["scope"],"."],\
"Предложите {service} для «{vacancy}»: {scope}.":["Proponha ",["service"]," para o cargo “",["vacancy"],"”: ",["scope"],"."],\
"Решение по этапам: {components}.":["Solução por etapas: ",["components"],"."],\
"Спроектируйте {service} для «{vacancy}» в «{company}»: {scope}.":["Projete ",["service"]," para o cargo “",["vacancy"],"” na ",["company"],": ",["scope"],"."],\
"Спроектируйте {service} для «{vacancy}»: {scope}.":["Projete ",["service"]," para o cargo “",["vacancy"],"”: ",["scope"],"."],\
"Требования: {requirements}; нагрузка и SLO по задержке фиксирую до выбора решения.":["Requisitos: ",["requirements"],"; defino a carga e o SLO de latência antes de escolher a solução."],\
"Цели и ограничения: {requirements}.":["Metas e restrições: ",["requirements"],"."],\
"Эксплуатация: мониторинг, метрики и алерты на ошибки; {operations}.":["Operação: monitoramento, métricas e alertas de erro; ",["operations"],"."],\
"API заказов, база с журналом статусов, очередь событий для оплаты и склада":["uma API de pedidos, um banco de dados com log de status, uma fila de eventos para pagamento e estoque"],\
"API приёма платежа, журнал операций в базе, очередь событий для банка и сверки":["uma API de pagamento, um log de transações no banco de dados, uma fila de eventos para o banco e a conciliação"],\
"API приёма, очередь по каналам, воркеры отправки, таблица статусов доставки":["uma API de entrada, uma fila por canal, workers de envio, uma tabela de status de entrega"],\
"CI-конвейер, реестр образов, кластер Kubernetes, сбор метрик и логов":["um pipeline de CI, um registro de imagens, um cluster Kubernetes, coleta de métricas e logs"],\
"автоматический откат по алертам, резервный кластер, учёт ресурсов по командам":["rollback automático por alertas, um cluster de backup, uso de recursos acompanhado por time"],\
"Авторизация и версии API":["Autorização e versões da API"],\
"Ассистент на LLM по базе знаний компании":["Assistente de LLM sobre a base de conhecimento da empresa"],\
"ассистента на LLM по базе знаний компании":["um assistente de LLM sobre a base de conhecimento da empresa"],\
"большая модель точнее, но дороже и медленнее; простые вопросы отдаю малой модели":["um modelo grande é mais preciso, mas mais lento e mais caro, então as perguntas simples vão para um modelo pequeno"],\
"Быстрая витрина в пики распродаж":["Uma vitrine rápida nos picos de promoção"],\
"Быстрый откат неудачной версии":["Rollback rápido de uma versão ruim"],\
"Быстрый первый экран на слабой сети":["Primeira tela rápida em uma rede fraca"],\
"быстрый первый экран, работа без сети и синхронизация изменений":["uma primeira tela rápida, trabalho offline e sincronização das alterações"],\
"витрина читает из кэша и может показать старый остаток; при заказе остаток проверяется в базе":["a vitrine lê do cache e pode mostrar estoque antigo, por isso o estoque é verificado no banco de dados quando o pedido é feito"],\
"Возвраты и сверка с банком":["Estornos e conciliação bancária"],\
"Выбор решения при нехватке данных и времени":["Como escolher uma solução quando faltam dados e tempo"],\
"выбрал сначала то, без чего результата не будет; альтернатива полнее, но не успеть к сроку":["escolhi começar pelo que o resultado exige; a alternativa é mais completa, mas perderia o prazo"],\
"Выкат без простоя для десятков сервисов":["Releases sem indisponibilidade para dezenas de serviços"],\
"выкат десятков сервисов без простоя, наблюдаемость и откат":["releases sem indisponibilidade para dezenas de serviços, observabilidade e rollback"],\
"Выкат обновлений и мониторинг ошибок у клиентов":["Lançamento de atualizações e monitoramento de erros nos clientes"],\
"Главная задача роли: план на первый месяц":["A principal tarefa do cargo: um plano para o primeiro mês"],\
"диагностика, приоритеты, роли и зоны ответственности, план по этапам":["um diagnóstico, prioridades, papéis e responsabilidades, um plano por etapas"],\
"Допустимая задержка доставки":["Atraso de entrega aceitável"],\
"Допустимая задержка отчётов":["Atraso aceitável dos relatórios"],\
"доставка «хотя бы один раз» плюс ключ дедупликации вместо дорогой «ровно один раз»":["entrega “pelo menos uma vez” com uma chave de deduplicação, em vez da cara entrega “exatamente uma vez”"],\
"Доставка push, email и SMS":["Entrega de push, e-mail e SMS"],\
"доставка push, email и SMS с повторной отправкой и защитой от дублей":["entrega de push, e-mail e SMS com novas tentativas e proteção contra duplicatas"],\
"Доставка сообщений в реальном времени":["Entrega de mensagens em tempo real"],\
"ежечасная пакетная загрузка дешевле потоковой; поток только для витрин, где важны минуты":["a carga em lote por hora é mais barata que o streaming, então uso stream só nos data marts em que minutos importam"],\
"загрузка и разбиение документов, векторный индекс, сервис ответов с моделью, журнал оценок":["carga e divisão de documentos em trechos, um índice vetorial, um serviço de respostas com o modelo, um log de avaliações"],\
"Загрузка из десятков источников":["Carga a partir de dezenas de fontes"],\
"загрузка из источников, витрины для аналитиков и данные для моделей":["carga a partir das fontes, data marts para analistas e dados para modelos"],\
"Загрузка фидов продавцов с повторами":["Carga de feeds dos vendedores com novas tentativas"],\
"Задержка и стоимость вызовов модели":["Latência e custo das chamadas ao modelo"],\
"заказов в секунду в пике, допустимая задержка, какие сервисы рядом":["pedidos por segundo no pico, latência aceitável, serviços vizinhos"],\
"заказов в час, число курьеров, как часто обновляются координаты":["pedidos por hora, número de entregadores, frequência de atualização das coordenadas"],\
"Защита от дублей при повторной отправке":["Proteção contra duplicatas no reenvio"],\
"Изоляция команд и стоимость ресурсов":["Isolamento entre times e custo de recursos"],\
"индекс отстаёт от базы на секунды, зато запросы не нагружают основную базу":["o índice fica segundos atrás do banco, mas as consultas não sobrecarregam o banco principal"],\
"индексатор из очереди изменений, поисковый индекс, API запросов с кэшем популярных":["um indexador alimentado por uma fila de mudanças, um índice de busca, uma API de consultas com cache das mais populares"],\
"История и доставка после переподключения":["Histórico e entrega após a reconexão"],\
"Как быстро изменения видны в поиске":["Em quanto tempo as mudanças aparecem na busca"],\
"Как проверить качество и что делать при сбое":["Como verificar a qualidade e o que fazer em caso de falha"],\
"карточки товаров, цены и остатки продавцов, быстрый показ покупателям":["páginas de produtos, preços e estoque dos vendedores, exibição rápida aos compradores"],\
"Карточки, цены и остатки продавцов":["Páginas de produtos, preços e estoque dos vendedores"],\
"каталог товаров маркетплейса":["um catálogo de produtos de marketplace"],\
"Каталог товаров маркетплейса":["Catálogo de produtos de marketplace"],\
"Качество и полнота данных":["Qualidade e completude dos dados"],\
"Качество ответов: оценка и защита от выдумок":["Qualidade das respostas: avaliação e proteção contra respostas inventadas"],\
"клиент с локальным хранилищем, API синхронизации, CDN для статики, сбор ошибок":["um cliente com armazenamento local, uma API de sincronização, uma CDN para arquivos estáticos, coleta de erros"],\
"клиентское приложение с офлайн-режимом":["um app cliente com modo offline"],\
"Клиентское приложение с офлайн-режимом":["App cliente com modo offline"],\
"конвейер аналитических данных":["um pipeline de dados analíticos"],\
"Конвейер аналитических данных":["Pipeline de dados analíticos"],\
"коннекторы к источникам, сырой слой, преобразования, витрины и каталог данных":["conectores das fontes, uma camada bruta, transformações, data marts e um catálogo de dados"],\
"Конфликты правок с разных устройств":["Conflitos de edição entre dispositivos"],\
"Кто клиенты и какие операции самые частые":["Quem são os clientes e quais operações são mais frequentes"],\
"кто клиенты, какие операции чаще всего, объём данных":["quem são os clientes, quais operações são mais frequentes, volume de dados"],\
"Кэш для частых чтений без устаревших данных":["Um cache para leituras frequentes sem dados desatualizados"],\
"кэш ускоряет чтение, но данные в нём могут отставать; для изменений читаю из базы":["o cache acelera as leituras, mas seus dados podem ficar defasados; para alterações, leio do banco de dados"],\
"личные и групповые чаты, доставка в реальном времени и история":["chats individuais e em grupo, entrega em tempo real e histórico"],\
"масштабирование чтения репликами, повтор загрузки фидов продавцов":["escalabilidade de leitura com réplicas, novas tentativas na carga de feeds dos vendedores"],\
"Метрики успеха для бизнеса":["Métricas de sucesso que importam para o negócio"],\
"Миллионы постоянных соединений":["Milhões de conexões persistentes"],\
"Наблюдаемость: метрики, логи, алерты":["Observabilidade: métricas, logs, alertas"],\
"набор контрольных вопросов для регресса, лимиты расходов, запасная модель при отказе":["um conjunto de perguntas de regressão, limites de gasto, um modelo de backup para falhas"],\
"Нагрузка запросов без давления на основную базу":["Carga de consultas sem pressionar o banco principal"],\
"назначение «почти лучшего» курьера за секунды вместо точной оптимизации за минуты":["atribuir um entregador quase ideal em segundos, em vez de uma otimização exata em minutos"],\
"Назначение курьера за секунды":["Atribuição de entregador em segundos"],\
"назначение курьера, статусы заказа и время прибытия для клиента":["atribuição de entregador, status do pedido e horário de chegada para o cliente"],\
"новые сервисы рядом со старой системой, шлюз для переключения трафика, общая очередь событий":["novos serviços ao lado do sistema antigo, um gateway para trocar o tráfego, uma fila de eventos compartilhada"],\
"нужен результат к сроку, а данных, времени и помощи смежных коллег мало":["há um resultado a entregar até um prazo, com poucos dados, pouco tempo e pouca ajuda de outros times"],\
"объём данных в сутки, число источников, допустимая задержка витрин":["volume de dados por dia, número de fontes, atraso aceitável dos data marts"],\
"объём индекса, запросов в секунду, как быстро изменения видны в поиске":["tamanho do índice, consultas por segundo, em quanto tempo as mudanças aparecem na busca"],\
"одновременных подключений, сообщений в секунду, срок хранения истории":["conexões simultâneas, mensagens por segundo, por quanto tempo o histórico é mantido"],\
"основной API продукта":["a API principal do produto"],\
"Основной API продукта":["A API principal do produto"],\
"Остаток при заказе без продажи лишнего":["Verificação de estoque na hora do pedido, sem vender além do disponível"],\
"ответы сотрудникам по внутренним документам со ссылками на источники":["respostas para funcionários a partir de documentos internos, com links para as fontes"],\
"Отказ канала и очередь ошибок":["Falha de canal e fila de erros"],\
"Отказоустойчивость в пиковые часы":["Tolerância a falhas nos horários de pico"],\
"пакетная загрузка дешевле потоковой, но отчёты отстают; выбор по допустимой задержке":["a carga em lote é mais barata que o streaming, mas os relatórios ficam defasados, então o atraso aceitável decide"],\
"Переиндексация без простоя":["Reindexação sem indisponibilidade"],\
"переиндексация без простоя через второй индекс, резервная реплика":["reindexação sem indisponibilidade por meio de um segundo índice, uma réplica de backup"],\
"переключение трафика по долям, мониторинг ошибок на каждом шаге, план отката":["troca do tráfego em porções, monitoramento de erros em cada passo, um plano de rollback"],\
"перенос ключевой системы на новую архитектуру":["a migração de um sistema-chave para uma nova arquitetura"],\
"Перенос ключевой системы на новую архитектуру":["Migração de um sistema-chave para uma nova arquitetura"],\
"перенос по частям дольше, чем замена целиком, но каждый шаг можно откатить":["migrar por partes leva mais tempo que trocar tudo de uma vez, mas cada passo pode ser revertido"],\
"Перестроить работу направления за 90 дней":["Reorganizar o trabalho de uma área em 90 dias"],\
"Переход без остановки продукта":["Migração sem parar o produto"],\
"переход без остановки продукта силами нескольких команд":["uma migração feita por vários times sem parar o produto"],\
"план перестройки работы направления на 90 дней":["um plano de 90 dias para reorganizar o trabalho da área"],\
"план работы по главной задаче роли на первый месяц":["um plano do primeiro mês para a principal tarefa do cargo"],\
"Платформа выката сервисов для команд":["Plataforma de deploy de serviços para times"],\
"Платформа данных для отчётов и моделей":["Plataforma de dados para relatórios e modelos"],\
"платформу выката сервисов для команд разработки":["uma plataforma de deploy de serviços para times de engenharia"],\
"платформу данных для отчётов и моделей":["uma plataforma de dados para relatórios e modelos"],\
"повтор вызова банка с идемпотентным ключом, ежедневная сверка, резерв базы":["novas tentativas de chamada ao banco com chave de idempotência, conciliação diária, backup do banco de dados"],\
"повтор доставки после переподключения, резервные копии истории":["novas tentativas de entrega após a reconexão, backups do histórico"],\
"повтор загрузки по партициям, контроль полноты данных, резерв хранилища":["novas tentativas de carga por partição, verificações de completude dos dados, backup do armazenamento"],\
"повтор запросов с идемпотентным ключом, резервная копия базы":["novas tentativas de requisição com chave de idempotência, backup do banco de dados"],\
"повтор назначения при отказе курьера, резервный ручной режим диспетчера":["nova atribuição quando um entregador recusa, um modo manual do despachante como backup"],\
"повтор с паузой при отказе канала, отдельная очередь для ошибок":["novas tentativas com pausa quando um canal falha, uma fila separada para erros"],\
"повтор событий с идемпотентным ключом, мониторинг очереди, резерв базы":["novas tentativas de eventos com chave de idempotência, monitoramento da fila, backup do banco de dados"],\
"Повторы запросов и резервная копия базы":["Novas tentativas de requisição e backup do banco de dados"],\
"Повторы запросов к банку и идемпотентность":["Novas tentativas de requisição ao banco e idempotência"],\
"Повторы и отказ соседнего сервиса":["Novas tentativas e falhas de serviços vizinhos"],\
"Поиск по документам (RAG) и свежесть индекса":["Busca em documentos (RAG) e atualização do índice"],\
"показатели раз в неделю, риски с владельцами, запасной план и точки пересмотра":["indicadores semanais, riscos com responsáveis, um plano B e pontos de revisão"],\
"Показатели, риски и что делать, если план не сработал":["Indicadores, riscos e o que fazer se o plano falhar"],\
"Полнота данных и повторная загрузка":["Completude dos dados e recarga"],\
"Полнотекстовый поиск с фильтрами":["Busca de texto completo com filtros"],\
"полнотекстовый поиск с фильтрами и свежими данными":["busca de texto completo com filtros e dados atualizados"],\
"Порядок переноса и точки отката":["Ordem da migração e pontos de rollback"],\
"Порядок сообщений внутри чата":["Ordem das mensagens dentro de um chat"],\
"порядок сообщений гарантирую внутри чата, а не глобально, — так проще масштабировать":["garanto a ordem das mensagens dentro de um chat, não globalmente, porque isso é mais fácil de escalar"],\
"постепенный выкат версий, сбор ошибок и метрик скорости у клиентов":["lançamento gradual de versões, métricas de erro e de velocidade coletadas dos clientes"],\
"постепенный выкат на часть трафика медленнее, зато ошибка затрагивает немногих":["um lançamento gradual para parte do tráfego é mais lento, mas um bug afeta poucas pessoas"],\
"Поток координат курьеров":["O fluxo de coordenadas dos entregadores"],\
"Права доступа и стоимость хранения":["Permissões de acesso e custo de armazenamento"],\
"Права доступа к документам и защита данных":["Permissões de acesso aos documentos e proteção de dados"],\
"правки пишу локально и отправляю позже — интерфейс быстрый, но нужна обработка конфликтов":["salvo as edições localmente e envio depois; a interface continua rápida, mas os conflitos precisam de tratamento"],\
"Приём оплаты без двойного списания":["Receber pagamentos sem cobrança em duplicidade"],\
"приём оплаты, возвраты и сверка с банком без двойного списания":["pagamentos, estornos e conciliação bancária sem cobrança em duplicidade"],\
"приём событий в очередь, потоковая обработка, колоночное хранилище, слой отчётов":["entrada de eventos em uma fila, processamento em stream, armazenamento colunar, uma camada de relatórios"],\
"Приоритеты при ограниченном бюджете":["Prioridades com orçamento limitado"],\
"проверка показателей на каждом этапе, риски и запасной план":["verificação dos indicadores em cada etapa, riscos e um plano B"],\
"проверки качества на каждом шаге, повтор загрузки партиций, резерв хранилища":["verificações de qualidade em cada etapa, recargas de partições, backup do armazenamento"],\
"Работа без сети и синхронизация":["Trabalho offline e sincronização"],\
"Работа нескольких команд над общими сервисами":["Vários times trabalhando em serviços compartilhados"],\
"Роли, ответственность и работа со смежными командами":["Papéis, responsabilidades e trabalho com times vizinhos"],\
"Ручной режим диспетчера при сбое":["Modo manual do despachante durante uma falha"],\
"Сбор событий из всех продуктов":["Coleta de eventos de todos os produtos"],\
"сбор событий из продуктов, обработка и отчёты для бизнеса":["coleta de eventos dos produtos, processamento e relatórios para o negócio"],\
"Свежесть витрин для бизнеса":["Atualização dos data marts para o negócio"],\
"Связь с оплатой и складом через события":["Ligações por eventos com pagamento e estoque"],\
"сервис доставки заказов":["um serviço de entrega de pedidos"],\
"Сервис доставки заказов":["Serviço de entrega de pedidos"],\
"сервис заказов под высокой нагрузкой":["um serviço de pedidos de alta carga"],\
"Сервис заказов под высокой нагрузкой":["Serviço de pedidos de alta carga"],\
"сервис заказов, сервис назначения, приём координат через очередь, кэш позиций":["um serviço de pedidos, um serviço de atribuição, entrada de coordenadas por uma fila, um cache de posições"],\
"сервис карточек, сервис цен и остатков, очередь изменений, кэш для витрины":["um serviço de páginas de produtos, um serviço de preços e estoque, uma fila de mudanças, um cache para a vitrine"],\
"сервис платежей":["um serviço de pagamentos"],\
"Сервис платежей":["Serviço de pagamentos"],\
"сервис поиска":["um serviço de busca"],\
"Сервис поиска":["Serviço de busca"],\
"сервис уведомлений":["um serviço de notificações"],\
"Сервис уведомлений":["Serviço de notificações"],\
"сервис чатов":["um serviço de chat"],\
"Сервис чатов":["Serviço de chat"],\
"склад и оплата получают события асинхронно — быстрее ответ, но нужна сверка":["estoque e pagamento recebem eventos de forma assíncrona; as respostas são mais rápidas, mas é preciso conciliar"],\
"сколько документов и пользователей, допустимая задержка ответа, бюджет на вызовы модели":["quantos documentos e usuários, latência de resposta aceitável, orçamento para chamadas ao modelo"],\
"сколько команд и сервисов, нагрузка, сроки и допустимый риск простоя":["quantos times e serviços, carga, prazos e risco aceitável de indisponibilidade"],\
"сколько команд и сервисов, частота выкатов, допустимое время простоя":["quantos times e serviços, frequência de releases, indisponibilidade aceitável"],\
"сколько пользователей и устройств, какая сеть, допустимое время первого экрана":["quantos usuários e dispositivos, qual rede, tempo aceitável até a primeira tela"],\
"сколько сообщений в сутки, допустимая задержка доставки, каналы":["mensagens por dia, atraso de entrega aceitável, canais"],\
"сначала одно-два изменения с быстрым результатом, остальное позже — почему: команда одна":["escolhi primeiro uma ou duas mudanças de resultado rápido e o resto depois, porque há só um time"],\
"событий в сутки, допустимая задержка отчётов, срок хранения":["eventos por dia, atraso aceitável dos relatórios, prazo de retenção"],\
"создание и статусы заказов, оплата и уведомления без потерь":["criação e status de pedidos, pagamento e notificações sem perdas"],\
"сроки срываются, показатели ниже плана, а бюджет и состав команды ограничены":["os prazos estouram, os resultados ficam abaixo do planejado e o orçamento e o time são limitados"],\
"Статусы заказа без потерь и дублей":["Status de pedidos sem perdas nem duplicatas"],\
"Статусы заказа и время прибытия":["Status do pedido e horário de chegada"],\
"Стоимость хранения и срок хранения":["Custo e prazo de armazenamento"],\
"строгая согласованность журнала важнее скорости; уведомления клиенту идут асинхронно":["a consistência estrita do log importa mais que a velocidade; as notificações ao cliente saem de forma assíncrona"],\
"Тысячи заказов в секунду в пиках":["Milhares de pedidos por segundo nos picos"],\
"цели собственника, сроки, бюджет, состав команды и ограничения":["as metas do dono, os prazos, o orçamento, o time e as restrições"],\
"цель, срок, ограничения и признак готового результата":["a meta, o prazo, as restrições e como é um resultado pronto"],\
"число платежей в секунду, пиковые часы, срок сверки с банком":["pagamentos por segundo, horários de pico, prazo da conciliação bancária"],\
"число товаров и продавцов, частота смены цен, пики распродаж":["número de produtos e vendedores, frequência de mudança de preços, picos de promoção"],\
"чтение и запись данных клиентами, авторизация и версии API":["leitura e escrita de dados pelos clientes, autorização e versões da API"],\
"Что выяснить в первые недели и у кого":["O que descobrir nas primeiras semanas e com quem"],\
"Что уточнить до начала работы":["O que esclarecer antes de começar"],\
"шлюз постоянных соединений, сервис сообщений, очередь доставки, хранилище истории":["um gateway para conexões persistentes, um serviço de mensagens, uma fila de entrega, um armazenamento de histórico"],\
"шлюз с авторизацией, сервис бизнес-логики, база данных и кэш для частых чтений":["um gateway com autorização, um serviço de lógica de negócio, um banco de dados e um cache para leituras frequentes"],\
"Этапы и порядок действий":["Etapas e ordem do trabalho"],\
"этапы работы, ответственность участников, порядок согласований":["as etapas do trabalho, quem é responsável por quê, a ordem das aprovações"],\
"{company} — {days, plural, one {# день} few {# дня} many {# дней} other {# дня}} тишины":[["company"],": ",["days","plural",{"one":["#"," dia"],"other":["#"," dias"]}]," sem resposta"],\
"{count, plural, one {# вакансия закрылась} few {# вакансии закрылись} many {# вакансий закрылись} other {# вакансии закрылись}} без ответа":[["count","plural",{"one":["#"," vaga encerrada"],"other":["#"," vagas encerradas"]}]," sem resposta"],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}}":[["count","plural",{"one":["#"," nova vaga"],"other":["#"," novas vagas"]}]],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новой вакансии}} по роли {role}":[["count","plural",{"one":["#"," nova vaga"],"other":["#"," novas vagas"]}]," para ",["role"]],\
"{count, plural, one {# событие от компаний} few {# события от компаний} many {# событий от компаний} other {# события от компаний}}":[["count","plural",{"one":["#"," novidade"],"other":["#"," novidades"]}]," das empresas"],\
"Вакансия":["Vaga"],\
"ответа нет {days, plural, one {# день} few {# дня} many {# дней} other {# дня}}":["sem resposta há ",["days","plural",{"one":["#"," dia"],"other":["#"," dias"]}]],\
"Письмо одобрено, ничего не отправлено":["Carta de apresentação aprovada, nada enviado ainda"],\
"сам не опубликуется":["não será publicado sozinho"],\
"черновик":["rascunho"],\
"Рабочая задача":["Tarefa prática"],\
"Управленческий кейс":["Caso de gestão"],\
"География поиска кампании":["Região de busca da campanha"],\
"Местоположение: {location}":["Localização: ",["location"]],\
"работа на месте: {cities}":["trabalho presencial: ",["cities"]],\
"работа только из страны {country} («{phrase}»)":["trabalho apenas a partir de ",["country"]," (“",["phrase"],"”)"],\
"{left} или {right}":[["left"]," ou ",["right"]],\
"Высшее образование":["Ensino superior"],\
"Гибридный формат":["Formato híbrido"],\
"Лицензия или допуск":["Licença ou autorização"],\
"Опыт от {years, plural, =1 {# года} other {# лет}}":[["years","plural",{"one":["Experiência a partir de ","#"," ano"],"other":["Experiência a partir de ","#"," anos"]}]],\
"Право на работу":["Autorização de trabalho"],\
"Работа в офисе":["Trabalho presencial"],\
"Удалённая работа":["Trabalho remoto"],\
"ещё {rest}":["mais ",["rest"]],\
"родной":["nativo"],\
"Все уведомления":["Todas as notificações"],\
"Откройте уведомление в аккаунте":["Abra a notificação na sua conta"],\
"Отписаться от необязательных писем":["Cancelar a inscrição nos e-mails opcionais"],\
"Уведомление в OpenQareer":["Nova notificação no OpenQareer"],\
"Уведомления OpenQareer за день":["Suas notificações do OpenQareer do dia"],\
"Уведомления OpenQareer за неделю":["Suas notificações do OpenQareer da semana"],\
"«{role}»":[["role"]],\
"добавил в профиль найденное о вас в сети":["adicionou ao seu perfil o que encontramos sobre você na internet"],\
"отправил отклик на вакансию {name}":["enviou sua candidatura para a vaga ",["name"]],\
"подготовил письмо на вакансию {name}":["preparou uma carta de apresentação para a vaga ",["name"]],\
"прочитал ваше резюме":["leu seu currículo"],\
"прочитал профиль LinkedIn":["leu seu perfil do LinkedIn"],\
"собрал резюме под вакансию {name}":["adaptou seu currículo para a vaga ",["name"]],\
"Для этой команды нет правки профиля.":["Este comando não tem nenhuma alteração de perfil."],\
"Правка уже откатана.":["Esta alteração já foi desfeita."],\
"Профиль изменился после подготовки. Обновите предложение перед повтором.":["Seu perfil mudou depois que a sugestão foi preparada. Atualize a sugestão antes de tentar de novo."],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["count","plural",{"one":["#"," edição"],"other":["#"," edições"]}]],\
"Изменение не найдено.":["Alteração não encontrada."],\
"Рассказ об опыте":["Relato da sua experiência"],\
"С тех пор это место изменилось. Вернуть прежнее значение нельзя.":["Este item mudou desde então, então o valor anterior não pode ser restaurado."],\
"Эта правка сейчас действует: возвращать нечего.":["Esta edição já está em vigor. Não há o que restaurar."],\
"Это изменение уже возвращено.":["Esta alteração já foi desfeita."],\
"Искать имя и город «{city}»":["Buscar por nome e cidade: ",["city"]],\
"Искать имя и работодателя «{employer}»":["Buscar por nome e empregador: ",["employer"]],\
"Искать открытые профили по имени «{fullName}»":["Buscar perfis públicos por nome: ",["fullName"]],\
"Проверить архив публичной страницы {link}":["Verificar o arquivo da página pública ",["link"]],\
"Проверить открытые профили под ником «{username}»":["Verificar perfis públicos com o nome de usuário ",["username"]],\
"Проверить утечки по почте (нужно согласие)":["Verificar vazamentos de e-mail (precisa do seu consentimento)"],\
"Проверить утечки по почте {email} (нужно согласие)":["Verificar vazamentos do e-mail ",["email"]," (precisa do seu consentimento)"],\
"Выберите хотя бы один пункт плана проверки.":["Escolha pelo menos um item para verificar."],\
"Для запуска цифрового следа требуется утверждённое согласие кандидата.":["Precisamos do seu consentimento para verificar sua presença online."],\
"План проверки изменился. Обновите страницу.":["A lista de verificações mudou. Atualize a página."],\
"Запроса на удаление нет.":["Não há solicitação de exclusão."],\
"Нужны права администратора.":["São necessários direitos de administrador."],\
"Удаление данных запрашивает только сам владелец аккаунта.":["Somente o dono da conta pode solicitar a exclusão dos dados."],\
"Запись дневника не найдена.":["Não encontramos este registro do diário."],\
"Войдите на сайте.":["Entre no site."],\
"Начните вход в приложении заново.":["Comece o login no aplicativo de novo."],\
"Не удалось войти. Попробуйте ещё раз.":["Não foi possível entrar. Tente de novo."],\
"Переписка не прочиталась.":["Não foi possível ler as mensagens."],\
"Отклик не найден.":["Candidatura não encontrada."],\
"Отправленный отклик не удаляется. Его можно убрать в архив.":["Uma candidatura enviada não é excluída. Você pode arquivá-la."],\
"Интервью не найдено.":["Entrevista não encontrada."],\
"Заметка не найдена.":["Nota não encontrada."],\
"Для следующего шага нужен текст":["Digite o texto do próximo passo"],\
"Для смены статуса нужен статус":["Escolha um status"],\
"Количество записей изменилось после предпросмотра":["O número de itens mudou depois da prévia"],\
"Метка не найдена.":["Etiqueta não encontrada."],\
"Период задан в обратном порядке":["A data final é anterior à data inicial"],\
"Список компаний временно недоступен.":["A lista de empresas está temporariamente indisponível."],\
"Очередь изменилась. Обновите экран и попробуйте ещё раз.":["Sua lista mudou. Atualize a página e tente de novo."],\
"Для отклика от вашего имени нужно ваше согласие.":["Precisamos do seu consentimento para candidatar você em seu nome."],\
"Некорректный запрос.":["Há algo errado com esta solicitação."],\
"Отклик уже отправлен.":["Esta candidatura já foi enviada."],\
"Результат отклика не записался.":["Não foi possível salvar o resultado desta candidatura."],\
"Согласие по отклику не записалось.":["Não foi possível salvar seu consentimento para esta candidatura."],\
"Такая запись уже есть.":["Este registro já existe."],\
"Такой записи нет.":["Não encontramos este registro."],\
"К отклику приложено другое резюме. Откройте шаг «Резюме» ещё раз.":["Esta candidatura tem outro currículo anexado. Abra a etapa “Currículo” de novo."],\
"Не удалось собрать файл. Попробуйте ещё раз.":["Não foi possível criar o arquivo. Tente de novo."],\
"Профиль изменился, проверьте новое резюме":["Seu perfil mudou, confira o novo currículo"],\
"Сначала одобрите резюме":["Aprove primeiro o currículo"],\
"Данные аккаунта изменились. Запросите новый код.":["Os dados da sua conta mudaram. Solicite um novo código."],\
"Код не подошёл.":["Esse código não funcionou."],\
"Неверный логин или пароль.":["E-mail, nome de usuário ou senha incorretos."],\
"Некорректный идентификатор сессии.":["ID de sessão inválido."],\
"Нельзя завершить сессию, с которой вы сейчас работаете.":["Você não pode encerrar a sessão que está usando agora."],\
"Нет ожидающей проверки смены адреса.":["Nenhuma alteração de e-mail aguarda confirmação."],\
"Нужна действующая сессия.":["Entre para continuar."],\
"Проверьте заполненные поля.":["Confira os campos destacados."],\
"Сессия не найдена.":["Sessão não encontrada."],\
"Слишком много запросов. Повторите действие через {seconds} с.":["Muitas solicitações. Tente de novo em ",["seconds"]," s."],\
"Слишком много попыток. Попробуйте через 15 минут.":["Muitas tentativas. Tente de novo em 15 minutos."],\
"Слишком много регистраций из вашей сети. Пожалуйста, подождите или обратитесь в поддержку.":["Muitos cadastros vindos da sua rede. Aguarde ou fale com o suporte."],\
"Слишком много регистраций из вашей сети. Попробуйте через {seconds} с.":["Muitos cadastros vindos da sua rede. Tente de novo em ",["seconds"]," s."],\
"Смена адреса временно недоступна.":["A troca de endereço está temporariamente indisponível."],\
"Ссылка недействительна. Запросите новую.":["Este link não é mais válido. Solicite um novo."],\
"Текущий пароль указан неверно.":["A senha atual está incorreta."],\
"Этот email уже связан с другим аккаунтом.":["Este e-mail já está vinculado a outra conta."],\
"Проверьте роли, совпадение и площадки.":["Confira os cargos, a compatibilidade e as plataformas de vagas."],\
"Исход отклика не записался.":["O resultado da candidatura não foi registrado."],\
"Исход отклика уже записан.":["O resultado desta candidatura já foi salvo."],\
"Неверный запрос.":["Solicitação inválida."],\
"Отклик на эту вакансию уже отправляется.":["Uma candidatura para esta vaga já está sendo enviada."],\
"Отклик не подтверждён":["Candidatura não confirmada"],\
"Отклик отправлен":["Candidatura enviada"],\
"Настройка не сохранилась.":["A configuração não foi salva."],\
"реестр компаний":["registro de empresas"],\
"добавлено вами":["adicionado por você"],\
"Знаком с участником платформы — тот согласен представлять кандидатов":["Conhece um membro da plataforma que aceita apresentar candidatos"],\
"импорт контактов LinkedIn":["importação de contatos do LinkedIn"],\
"импорт контактов LinkedIn, {date}":["importação de contatos do LinkedIn, ",["date"]],\
"Компания не найдена в текущей подборке.":["Esta empresa não está nas suas vagas recomendadas atuais."],\
"Проверьте параметры списка людей.":["Confira as configurações da lista de pessoas."],\
"Рекрутер вакансии «{title}»":["Recrutador da vaga «",["title"],"»"],\
"Проверьте параметры списка компаний.":["Confira as configurações da lista de empresas."],\
"Неверные параметры списка связей.":["A solicitação da lista de conexões é inválida."],\
"Неверные параметры сообщения.":["Há algo errado com a solicitação desta mensagem."],\
"Нужен контакт.":["Escolha um contato."],\
"Нужна вакансия.":["Escolha uma vaga."],\
"Отметку уже нельзя отменить.":["Agora é tarde demais para desfazer."],\
"Получатель не найден.":["Não encontramos este destinatário."],\
"Сначала одобрите сообщение.":["Aprove a mensagem primeiro."],\
"Сообщение не найдено.":["Não encontramos esta mensagem."],\
"Сообщение уже отмечено отправленным.":["Esta mensagem já está marcada como enviada."],\
"Текст сообщения пуст или слишком длинный.":["A mensagem está vazia ou é longa demais."],\
"Вариант уже собирается.":["Uma nova versão já está sendo escrita."],\
"Проверьте пожелание.":["Confira seu pedido."],\
"Контакт не найден.":["Contato não encontrado."],\
"Неверные параметры списка контактов.":["As configurações da lista de contatos não são válidas."],\
"Неверный статус контакта.":["O status do contato não é válido."],\
"Настройка временно недоступна.":["Esta configuração está temporariamente indisponível."],\
"Проверьте настройку уведомлений.":["Confira a configuração de notificações."],\
"Выберите от 1 до {max} разных черновиков.":["Escolha de 1 a ",["max"]," rascunhos diferentes."],\
"Не получилось сохранить черновик. Попробуйте позже.":["Não foi possível salvar o rascunho. Tente novamente mais tarde."],\
"Нужна ссылка на пост linkedin.com или текст поста до 3000 знаков.":["Informe o link de uma publicação do linkedin.com ou o texto da publicação (até 3.000 caracteres)."],\
"Проверьте параметры списка.":["Confira as configurações da lista."],\
"Проверьте черновик.":["Confira o rascunho."],\
"Черновик не найден.":["Rascunho não encontrado."],\
"Черновик уже готовится. Дождитесь результата.":["Um rascunho já está sendo preparado. Aguarde o resultado."],\
"Этот комментарий уже в очереди или опубликован.":["Este comentário já está na fila ou publicado."],\
"hh.ru не подключён.":["O hh.ru não está conectado."],\
"Войдите в hh.ru заново.":["Entre no hh.ru de novo."],\
"Запрос заполнен неверно.":["A solicitação não foi preenchida corretamente."],\
"Исход не записался.":["O resultado não foi salvo."],\
"Повторять нечего.":["Não há nada para repetir."],\
"Поднятие приостановлено.":["A atualização de posição está pausada."],\
"Резюме можно поднимать раз в 4 часа.":["O currículo pode ser atualizado uma vez a cada 4 horas."],\
"Такого резюме нет.":["Esse currículo não existe."],\
"Это задание закрыто или чужое.":["Esta tarefa está encerrada ou é de outra pessoa."],\
"В схеме слишком много связей.":["O diagrama tem conexões demais."],\
"Вопрос не найден.":["Pergunta não encontrada."],\
"Правка не подходит к схеме.":["Esta alteração não se encaixa no diagrama."],\
"Проверьте запрос разбора.":["Confira a solicitação de análise."],\
"Проверьте правку схемы.":["Confira sua alteração no diagrama."],\
"Сначала ответьте на вопрос.":["Responda à pergunta primeiro."],\
"Схема есть только у задачи System Design.":["Só as tarefas de System Design têm diagrama."],\
"Схемы по ответу нет: ответ слишком короткий.":["A resposta é curta demais para gerar um diagrama."],\
"Тренировка не найдена.":["Treino não encontrado."],\
"Укажите, помог ли разбор.":["Diga se a análise ajudou."],\
"Черновики LinkedIn доступны на тарифе Max.":["Os rascunhos do LinkedIn estão disponíveis no plano Max."],\
"Проверьте параметры журнала.":["Confira as configurações do diário."],\
"Других вариантов больше не будет.":["Não haverá mais variantes."],\
"Другой вариант уже готовится.":["Outra variante já está sendo preparada."],\
"Не получилось предложить другой вариант. Попробуйте ещё раз.":["Não foi possível sugerir outra variante. Tente novamente."],\
"Не получилось предложить другой вариант. Попробуйте позже.":["Não foi possível sugerir outra variante. Tente novamente mais tarde."],\
"Не те предложения для отметки.":["Essas sugestões não podem ser marcadas."],\
"Нет такого предложения.":["Essa sugestão não existe."],\
"В ближайшие месяцы нет свободного слота ритма.":["Não há horário livre no seu ritmo nos próximos meses."],\
"В очередь ставится только одобренный и ещё не опубликованный черновик.":["Só um rascunho aprovado e ainda não publicado pode entrar na fila."],\
"Запись очереди не найдена.":["Item da fila não encontrado."],\
"Запись очереди сейчас в другом состоянии.":["Este item da fila está em outro estado agora."],\
"Проверьте время или ссылку на публикацию.":["Confira o horário ou o link da publicação."],\
"Проверьте параметры очереди.":["Confira as configurações da fila."],\
"Проверьте ритм: посты в неделю, дни, время и пояс.":["Confira o ritmo: posts por semana, dias, horário e fuso horário."],\
"Проверьте черновик и время: оно должно быть в будущем.":["Confira o rascunho e o horário: ele deve estar no futuro."],\
"Черновик уже в очереди или опубликован.":["O rascunho já está na fila ou publicado."],\
"Проверьте настройку приглашений.":["Confira a configuração de convites."],\
"Проверьте параметры ленты уведомлений.":["Confira os parâmetros do feed de notificações."],\
"Уведомления временно недоступны.":["As notificações estão temporariamente indisponíveis."],\
"Оффер по этому отклику не найден.":["Não encontramos uma proposta para esta candidatura."],\
"Проверьте введённые значения.":["Confira os valores informados."],\
"Вакансия не найдена.":["Vaga não encontrada."],\
"Вставьте ссылку или текст вакансии.":["Cole o link da vaga ou o texto dela."],\
"Проверка вакансии сейчас недоступна.":["Não é possível verificar uma vaga agora."],\
"Слишком много проверок подряд. Попробуйте через несколько минут.":["Muitas verificações seguidas. Tente de novo em alguns minutos."],\
"Языки не сохранились.":["Os idiomas não foram salvos."],\
"Проверьте запрос.":["Confira a solicitação."],\
"роль отклика":["o cargo para o qual você se candidatou"],\
"Вакансия снята с площадки.":["Esta vaga não está mais na plataforma."],\
"Неверные параметры запроса вакансий.":["Parâmetros inválidos na consulta de vagas."],\
"Неверные фильтры подборки для разбора.":["Os filtros desta análise não são válidos."],\
"Неверный список вакансий для разбора.":["A lista de vagas para análise não é válida."],\
"В подборе уже десять ролей. Уберите одну, чтобы добавить новую.":["Suas vagas recomendadas já cobrem dez cargos. Remova um para adicionar outro."],\
"Для действий от вашего имени требуется действующее согласие.":["Para agir em seu nome é preciso um consentimento válido."],\
"Не удалось выполнить действия. Попробуйте позже.":["Não foi possível executar as ações. Tente novamente mais tarde."],\
"Некорректные параметры kill-switch.":["As configurações do kill-switch são inválidas."],\
"Некорректный формат пакета действий.":["O formato do pacote de ações é inválido."],\
"Подтвердите, что вы проверили действия и тексты писем.":["Confirme que você revisou as ações e os textos dos e-mails."],\
"Автоматическая отправка доступна только на тарифе Max.":["O envio automático só está disponível no plano Max."],\
"Автоматическая отправка требует согласия и тарифа Max.":["O envio automático precisa do seu consentimento e do plano Max."],\
"Выберите режим с одобрением перед отправкой.":["Escolha o modo que pede sua aprovação antes do envio."],\
"Для автоматической отправки нужно отдельное согласие.":["O envio automático precisa de um consentimento separado."],\
"Для включения нужны три согласия из окна.":["Para ativar, dê os três consentimentos."],\
"Для отправки нужно действующее согласие.":["O envio precisa do seu consentimento atual."],\
"Запись очереди уже изменилась.":["Este item da fila já mudou."],\
"Не удалось обновить очередь. Попробуйте позже.":["Não foi possível atualizar a fila. Tente de novo mais tarde."],\
"Неизвестное согласие.":["Consentimento desconhecido."],\
"Некорректная запись очереди.":["Item da fila inválido."],\
"Очередь на паузе. Снимите паузу, чтобы продолжить.":["A fila está pausada. Retome-a para continuar."],\
"Пауза должна быть от 1 до 365 дней.":["A pausa deve ser de 1 a 365 dias."],\
"Передайте до 100 своих карточек с отказом.":["Envie até 100 das suas candidaturas recusadas."],\
"Проверьте действие очереди.":["Confira a ação da fila."],\
"Проверьте режим и обязательные согласия.":["Confira o modo e os consentimentos obrigatórios."],\
"Проверьте список вакансий и материалы.":["Confira a lista de vagas e os materiais."],\
"Проверьте текст письма.":["Confira o texto da carta."],\
"Проверьте фильтр и массовое действие.":["Confira o filtro e a ação em massa."],\
"Проверьте фильтр очереди.":["Confira o filtro da fila."],\
"Публикацию в LinkedIn подтверждает и запускает кандидат (PRB-003).":["Você mesmo confirma e inicia a publicação no LinkedIn."],\
"Сначала включите режим и сохраните согласия.":["Ative o modo e salve seus consentimentos primeiro."],\
"Сузьте фильтр очереди до 500 записей.":["Reduza o filtro da fila para 500 itens."],\
"Укажите название компании.":["Informe o nome da empresa."],\
"Это письмо уже нельзя изменить из очереди.":["Esta carta não pode mais ser editada na fila."],\
"LinkedIn не подключён":["O LinkedIn não está conectado"],\
"Время,Компания,Канал,Результат,Квитанция,Код ошибки":["Hora,Empresa,Canal,Resultado,Comprovante,Código de erro"],\
"Доставлено":["Entregue"],\
"Исполнитель доступен только на устройстве кандидата.":["O envio automático só roda no seu próprio dispositivo."],\
"Лимит дня достигнут":["Limite diário atingido"],\
"Не удалось обработать расписание.":["Não foi possível processar o agendamento."],\
"Ошибка":["Erro"],\
"Ошибка отправки":["Erro de envio"],\
"Пауза":["Pausado"],\
"По расписанию":["Agendado"],\
"Подготовлено":["Preparado"],\
"Проверьте лимиты, паузы и окна отправки.":["Confira os limites, as pausas e os horários de envio."],\
"Проверьте фильтры журнала.":["Confira os filtros do log."],\
"Сайт работодателя":["Site da empresa"],\
"Снято вами":["Removido por você"],\
"Требуется новое одобрение":["Precisamos de uma nova aprovação"],\
"Требуется согласие на автоотклики":["Precisamos do consentimento para a candidatura automática"],\
"Требуется согласие на действия от вашего имени":["Precisamos do consentimento para agir em seu nome"],\
"В списке есть компания не из текущей подборки.":["A lista inclui uma empresa que não está nas suas vagas recomendadas atuais."],\
"В текущей подборке нет вакансии компании, по которой можно искать рекрутёра.":["Suas vagas recomendadas atuais não têm nenhuma vaga da empresa para buscar um recrutador."],\
"Название компании не указано.":["O nome da empresa não foi informado."],\
"Нужен список от 1 до {limit} компаний.":["É necessária uma lista de 1 a ",["limit"]," empresas."],\
"Нужно включить режим «Вы в поиске», чтобы искать контакты рекрутёров.":["Ative «Em busca de emprego» para procurar contatos de recrutadores."],\
"Объявление вакансии":["Anúncio da vaga"],\
"Поиск рекрутёра временно недоступен.":["A busca de recrutadores está temporariamente indisponível."],\
"Проверьте параметры вакансий компании.":["Confira as configurações das vagas da empresa."],\
"Публичный профиль":["Perfil público"],\
"Публичный профиль LinkedIn":["Perfil público do LinkedIn"],\
"Сначала добавьте компанию в «Хочу».":["Primeiro adicione a empresa a Empresas-alvo."],\
"Укажите следующий шаг и проверьте дату.":["Informe o próximo passo e confira a data."],\
"Вакансия не найдена в текущей подборке.":["Esta vaga não está nas suas vagas recomendadas atuais."],\
"Достигнут предел сохранённых контактов.":["Você atingiu o limite de contatos salvos."],\
"Импорт превысит предел сохранённых контактов.":["Esta importação ultrapassaria o limite de contatos salvos."],\
"Импортированный контакт нельзя редактировать отдельно.":["Um contato importado não pode ser editado separadamente."],\
"Импортированный контакт удаляется повторным импортом списка.":["Para remover um contato importado, importe a lista de novo."],\
"Кандидат":["Candidato"],\
"Список контактов временно недоступен.":["A lista de contatos está temporariamente indisponível."],\
"Беседа не найдена.":["Conversa não encontrada."],\
"Не удалось прочитать эту страницу истории.":["Não foi possível carregar esta página do histórico."],\
"Проверьте идентификатор беседы.":["Confira o identificador da conversa."],\
"Проверьте параметры истории.":["Confira as configurações do histórico."],\
"Продолжить беседу из истории нельзя.":["Não é possível continuar uma conversa do histórico."],\
"Документ не найден.":["Documento não encontrado."],\
"Загрузка не собрана: часть файла не дошла. Повторите отправку.":["Envio incompleto: uma parte do arquivo não chegou. Envie novamente."],\
"Предыдущая версия документа недоступна.":["A versão anterior do documento não está disponível."],\
"Срок хранения должен быть в будущем и не дальше десяти лет.":["O prazo de armazenamento deve estar no futuro e não pode passar de dez anos."],\
"Файл не прошёл проверку формата или размера.":["O arquivo não passou na verificação de formato ou tamanho."],\
"Часть файла не принята.":["Uma parte do arquivo não foi aceita."],\
"Количество черновиков — от 1 до 50.":["O número de rascunhos deve ser de 1 a 50."],\
"Комментарий не может быть длиннее 600 символов.":["Um comentário não pode ter mais de 600 caracteres."],\
"На сегодня черновиков больше нет: лимит {limit} в день":["Não há mais rascunhos hoje: o limite é de ",["limit"]," por dia."],\
"Не получилось подготовить черновик. Попробуйте позже.":["Não foi possível preparar o rascunho. Tente novamente mais tarde."],\
"Не удалось обновить темы. Попробуйте позже.":["Não foi possível atualizar os temas. Tente novamente mais tarde."],\
"Не удалось обновить черновик. Попробуйте позже.":["Não foi possível atualizar o rascunho. Tente novamente mais tarde."],\
"Опубликованный черновик нельзя изменить.":["Um rascunho publicado não pode ser alterado."],\
"Подтверждённый факт профиля":["Fato do perfil confirmado"],\
"Проверьте количество тем.":["Confira o número de temas."],\
"Проверьте статус или текст черновика.":["Confira o status ou o texto do rascunho."],\
"Проверьте тему и текст поста.":["Confira o tema e o texto do post."],\
"Проверьте тему.":["Confira o tema."],\
"Профиль удалён. Черновик не сохранён.":["O perfil foi excluído. O rascunho não foi salvo."],\
"Резюме":["Currículo"],\
"Следующий пост можно отметить опубликованным не раньше {date}.":["O próximo post só pode ser marcado como publicado a partir de ",["date"],"."],\
"Сначала одобрите черновик.":["Primeiro aprove o rascunho."],\
"Тема не найдена.":["Tema não encontrado."],\
"Черновик уже отмечен опубликованным.":["O rascunho já está marcado como publicado."],\
"Эта тема уже использована или скрыта.":["Este tema já foi usado ou ocultado."],\
"Место работы изменилось. Обновите профиль и повторите.":["Este emprego mudou. Atualize seu perfil e tente de novo."],\
"Позиция опыта изменилась. Обновите профиль и повторите.":["Este item de experiência mudou. Atualize seu perfil e tente de novo."],\
"В профиль переносятся только ваши доклады, код и публикации.":["Só suas palestras, seu código e suas publicações podem ser adicionados ao perfil."],\
"Выберите отметку для пункта.":["Escolha uma marcação para este item."],\
"Находка больше недоступна.":["Este resultado não está mais disponível."],\
"Эта находка не в профиле.":["Este resultado não está no seu perfil."],\
"Эта находка уже в профиле.":["Este resultado já está no seu perfil."],\
"Эта отметка не подходит к находке.":["Esta marcação não se aplica a este resultado."],\
"Выберите одно из действий для находки.":["Escolha uma das ações para este resultado."],\
"Находки можно отметить после проверки.":["Você pode marcar os resultados quando a verificação terminar."],\
"Нужна сессия кандидата.":["Entre para continuar."],\
"Один из выбранных источников не подключён.":["Uma das fontes escolhidas não está conectada."],\
"Подтвердите, что выбранные данные ваши, и выберите запросы.":["Confirme que os dados selecionados são seus e escolha o que buscar."],\
"Скоро: ждёт утверждения текста согласия.":["Em breve: o texto do consentimento aguarda aprovação."],\
"Сначала выдайте согласие на цифровой след.":["Dê primeiro seu consentimento para verificar sua presença online."],\
"Согласие было отозвано. Обновите страницу.":["Seu consentimento foi revogado. Atualize a página."],\
"Сохранение результата временно недоступно.":["Não é possível salvar o resultado agora."],\
"Удаление результатов временно недоступно.":["Não é possível excluir os resultados agora."],\
"Код не подошёл. Запросите новый.":["O código não é válido. Solicite um novo."],\
"Код уже отправлен. Новый можно запросить позже.":["Um código já foi enviado. Você poderá solicitar outro mais tarde."],\
"Обновите согласие, чтобы создавать аккаунты на сайтах.":["Atualize seu consentimento para criar contas em sites."],\
"Откройте приложение OpenQareer на Mac.":["Abra o aplicativo OpenQareer no seu Mac."],\
"Письма видит только владелец аккаунта.":["Somente o titular da conta pode ver estes e-mails."],\
"Письмо или аккаунт не найдены.":["E-mail ou conta não encontrado."],\
"Подтвердите доступ к письмам кодом с личной почты.":["Confirme o acesso aos seus e-mails com o código enviado ao seu e-mail pessoal."],\
"Подтвердите почту в аккаунте.":["Confirme seu e-mail na sua conta."],\
"Файл не найден.":["Arquivo não encontrado."],\
"Версия изменилась. Обновите её и повторите действие.":["Esta versão mudou. Atualize-a e tente de novo."],\
"Версия резюме не найдена.":["Versão do currículo não encontrada."],\
"Ключ запроса уже использован для другой версии резюме.":["Esta chave de solicitação já foi usada em outra versão do currículo."],\
"Мастер-резюме изменилось. Обновите список версий и повторите действие.":["Seu currículo principal mudou. Atualize a lista de versões e tente de novo."],\
"Некорректный курсор.":["Cursor inválido."],\
"Нужен заголовок Idempotency-Key с UUID запроса.":["É necessário um cabeçalho Idempotency-Key com o UUID da solicitação."],\
"Передайте либо версию резюме, либо требования для проверки.":["Envie uma versão do currículo ou os requisitos a verificar."],\
"Проверьте введённые данные.":["Confira as informações digitadas."],\
"Снимок в этом статусе нельзя изменить.":["Um snapshot com este status não pode ser alterado."],\
"Сохранённая вакансия":["Vaga salva"],\
"Требования, указанные кандидатом":["Requisitos informados pelo candidato"],\
"В документе не нашлось ни одного факта для профиля. Проверьте файл или добавьте опыт вручную.":["Não encontramos nenhum fato para o seu perfil no documento. Confira o arquivo ou adicione sua experiência manualmente."],\
"Обновите приложение, чтобы сохранить резюме.":["Atualize o aplicativo para salvar o currículo."],\
"Один из фактов не найден — обновите страницу и повторите.":["Um dos fatos não foi encontrado. Atualize a página e tente de novo."],\
"Элемент памяти не найден.":["Item de memória não encontrado."],\
"Выберите один из пяти статусов.":["Escolha um dos cinco status."],\
"Версия согласия устарела или не существует.":["Esta versão do consentimento está desatualizada ou não existe."],\
"Неизвестная возможность профиля.":["Recurso de perfil desconhecido."],\
"Отзыв согласия временно недоступен.":["Você não pode revogar o consentimento agora."],\
"Поле versionId обязательно.":["O campo versionId é obrigatório."],\
"Согласие не сохранилось":["O consentimento não foi salvo"],\
"Сохранение согласия временно недоступно.":["Não é possível salvar o consentimento agora."],\
"Текст согласия находится на согласовании и пока не может быть принят.":["Este texto de consentimento está em revisão e ainda não pode ser aceito."],\
"В предложении нет проверяемого раздела профиля и новой формулировки.":["A sugestão não traz uma seção do perfil verificável nem um novo texto."],\
"Диспетчер карьерных команд недоступен.":["O despachante de comandos de carreira não está disponível."],\
"Команда не найдена.":["Comando não encontrado."],\
"Предложение было отклонено.":["A sugestão foi recusada."],\
"Профиль изменился после подготовки. Обновите предложение перед применением.":["Seu perfil mudou depois que a sugestão foi preparada. Atualize a sugestão antes de aplicá-la."],\
"Раздел профиля изменился. Обновите предложение ИИ-консультанта.":["A seção do perfil mudou. Atualize a sugestão do coach de IA."],\
"Такого предложения нет в сохранённом карьерном ходе.":["Essa sugestão não está no turno de carreira salvo."],\
"Для создания записи передайте Idempotency-Key в формате UUID.":["Envie um Idempotency-Key no formato UUID para criar um registro."],\
"Ключ идемпотентности уже использован с другими данными.":["Esta chave de idempotência já foi usada com outros dados."],\
"Проверьте данные карьерного дневника.":["Confira os dados do diário."],\
"Такой задачи в плане нет.":["Esta tarefa não está no plano."],\
"Такой цели нет.":["Não encontramos esta meta."],\
"В дневнике слишком много записей.":["O diário tem registros demais."],\
"Запись не из этой недели.":["Este registro não é desta semana."],\
"Проверьте дату.":["Confira a data."],\
"Проверьте поле.":["Confira o campo."],\
"Место работы в профиле изменилось. Обновите страницу и выберите его снова.":["Este emprego mudou no seu perfil. Atualize a página e escolha-o de novo."],\
"Проверьте строку для профиля.":["Confira a linha do seu perfil."],\
"Уберите из строки внутренние цифры работодателя.":["Remova da linha os números internos do seu empregador."],\
"Цель ещё не достигнута.":["A meta ainda não foi atingida."],\
"Цель не найдена.":["Meta não encontrada."],\
"Вес в сумме — {sum} %, нужно 100 %.":["Os pesos somam ",["sum"],"%. Eles precisam totalizar 100%."],\
"Загрузка не найдена.":["Envio não encontrado."],\
"На сегодня разборов достаточно, продолжите завтра.":["Você atingiu o limite de envios de hoje. Continue amanhã."],\
"Не нашли показатели.":["Não encontramos nenhum indicador."],\
"Не получилось прочитать файл.":["Não foi possível ler o arquivo."],\
"Не получилось разобрать KPI.":["Não foi possível processar os KPIs."],\
"Показатели уже принимаются.":["Os indicadores já estão sendo adicionados."],\
"Проверьте загруженные данные.":["Confira os dados enviados."],\
"Архивное место работы доступно только для чтения.":["Este emprego está arquivado, então você só pode visualizá-lo."],\
"В плане уже 100 задач.":["O plano já tem 100 tarefas."],\
"На карте уже 100 строк.":["O mapa já tem 100 itens."],\
"План адаптации закрыт.":["Este plano de integração está encerrado."],\
"Повторите действие.":["Tente de novo."],\
"Место работы в профиле изменилось. Обновите страницу.":["Este emprego mudou no seu perfil. Atualize a página."],\
"Место работы не найдено.":["Emprego não encontrado."],\
"Напишите результат.":["Informe o resultado."],\
"Название роли не прочиталось.":["Não foi possível ler o nome do cargo."],\
"Неизвестный исход.":["Resultado desconhecido."],\
"Переписка изменилась.":["A conversa mudou."],\
"Проверьте ответ.":["Confira a resposta."],\
"Прошлый ответ ещё не ушёл.":["A resposta anterior ainda não foi enviada."],\
"Запросите ответ заново.":["Peça a resposta novamente."],\
"Не удалось завершить ответ. Повторите действие.":["Não foi possível concluir a resposta. Repita a ação."],\
"Ответ не найден.":["Resposta não encontrada."],\
"Объект не найден.":["Item não encontrado."],\
"Откройте обсуждение из карьерного дневника.":["Abra a conversa a partir do seu diário de carreira."],\
"Сократите вопрос до 7000 символов.":["Reduza a pergunta para 7000 caracteres."],\
"Компания не найдена в реестре":["Empresa não encontrada no registro"],\
"Источник неизвестен":["Fonte desconhecida"],\
"Публичный источник":["Fonte pública"],\
"Защищённый маршрут LinkedIn сейчас не настроен.":["A rota segura do LinkedIn não está configurada no momento."],\
"Неверная настройка.":["Configuração inválida."],\
"Неверное состояние обхода.":["Estado de varredura inválido."],\
"Площадка не подключена.":["A plataforma de vagas não está conectada."],\
"Запись не найдена.":["Gravação não encontrada."],\
"По этой записи уже есть решение.":["Esta entrada já tem uma decisão."],\
"Проверьте запись.":["Confira a gravação."],\
"Проверьте раздел.":["Confira a seção."],\
"Диалог стал слишком длинным. Начните новый.":["A conversa ficou longa demais. Comece uma nova."],\
"Диалоги этого месяца закончились.":["As conversas deste mês acabaram."],\
"Слишком много запросов. Попробуйте позже.":["Muitas solicitações. Tente novamente mais tarde."],\
"Тариф сейчас не удалось проверить. Попробуйте ещё раз через минуту.":["Não foi possível verificar seu plano agora. Tente novamente em um minuto."],\
"Профиль ограничений заполнен неверно":["O perfil de restrições foi preenchido incorretamente"],\
"Отклик ещё не отправлен.":["A candidatura ainda não foi enviada."],\
"ИИ-консультант не успел подготовить формулировки. Попробуйте ещё раз.":["O coach de IA não conseguiu preparar os textos a tempo. Tente novamente."],\
"ИИ-консультант сейчас недоступен.":["O coach de IA não está disponível no momento."],\
"Пункт пустой или слишком длинный, либо все пункты убраны. Поправьте и примите снова.":["Um item está vazio ou longo demais, ou todos os itens foram removidos. Corrija e aceite novamente."],\
"Факты или места работы изменились. Обновите профиль, и ИИ-консультант предложит заново.":["Os fatos ou os locais de trabalho mudaram. Atualize o perfil e o coach de IA sugerirá de novo."],\
"Эта правка уже отменена.":["Esta edição já foi desfeita."],\
"Запись изменилась. Откройте её снова.":["Este registro mudou. Abra-o de novo."],\
"Исправить не получилось, запись прежняя.":["A correção não funcionou. O registro continua igual."],\
"Правка не прошла проверку.":["A edição não passou na validação."],\
"Не получилось подготовить правку. Попробуйте ещё раз.":["Não foi possível preparar a edição. Tente de novo."],\
"Проверьте место работы.":["Confira o emprego."],\
"Проценты этого месяца посчитаны. Обновление — в начале следующего месяца.":["Você usou as compatibilidades deste mês. Elas se renovam no início do próximo mês."],\
"Проценты этого периода посчитаны. Обновление — в начале следующего периода.":["Você usou as compatibilidades deste período. Elas se renovam no início do próximo período."],\
"Сейчас не получилось начать расчёт. Попробуйте ещё раз через минуту.":["Não foi possível iniciar o cálculo. Tente de novo em um minuto."],\
"Это не адрес страницы.":["Este não é um endereço de página da web."],\
"Впишите ответ сайта.":["Digite a resposta do site."],\
"У этой находки нет адреса для проверки.":["Este resultado não tem endereço para verificar."],\
"Не удалось подготовить резюме. Подготовьте его, чтобы одобрить письмо.":["Não foi possível preparar seu currículo. Prepare-o para aprovar a carta."],\
"Выберите одну из целей.":["Escolha uma das metas."],\
"Сначала добавьте место работы.":["Adicione primeiro seu local de trabalho."],\
"Запрос отклонён: источник страницы не подтверждён.":["Solicitação rejeitada: a origem da página não foi confirmada."],\
"Подтвердите email, чтобы открыть кабинет.":["Confirme seu e-mail para abrir sua conta."],\
"Анкета не найдена.":["Não encontramos este formulário de candidatura."],\
"Вопросы анкеты не прочитались.":["Não foi possível ler as perguntas do formulário."],\
"Проверьте ответы.":["Confira suas respostas."],\
"Выберите резюме hh.ru.":["Escolha um currículo do hh.ru."],\
"Резюме hh.ru не прочитались. Повторите.":["Não foi possível ler seus currículos do hh.ru. Tente de novo."],\
"Выберите резюме hh.ru ещё раз: его разделы не прочитаны.":["Escolha seu currículo do hh.ru de novo. Não foi possível ler as seções dele."],\
"Другой вариант не собрался. Попробуйте позже.":["Não foi possível escrever outra versão. Tente de novo mais tarde."],\
"Проверьте правку.":["Confira sua edição."],\
"Такой правки больше нет. Откройте разбор заново.":["Esta edição não está mais disponível. Abra a análise de novo."],\
"hh.ru не подтвердил отклик. Проверьте его на hh.ru.":["O hh.ru não confirmou sua candidatura. Confira no hh.ru."],\
"hh.ru просил проверку. Следующий отклик через hh.ru — через час.":["O hh.ru pediu uma verificação. Você poderá se candidatar de novo pelo hh.ru em uma hora."],\
"Вы уже откликнулись на эту вакансию через hh.ru.":["Você já se candidatou a esta vaga pelo hh.ru."],\
"Исход этого отклика уже записан.":["O resultado desta candidatura já está registrado."],\
"На hh.ru по этому адресу другая вакансия. Отклик не отправлен.":["Este link do hh.ru leva a outra vaga. Sua candidatura não foi enviada."],\
"На сегодня отклики через hh.ru закончились. Завтра можно продолжить.":["Você usou as candidaturas pelo hh.ru de hoje. Pode continuar amanhã."],\
"Не указана вакансия.":["Nenhuma vaga informada."],\
"Отправить отклик":["Enviar candidatura"],\
"Подтвердите отклик и выберите резюме.":["Confirme a candidatura e escolha um currículo."],\
"Резюме под вакансию ещё не готово. Повторите его создание.":["O currículo adaptado ainda não está pronto. Tente criá-lo de novo."],\
"Резюме под вакансию не создано. Повторите.":["O currículo adaptado não foi criado. Tente de novo."],\
"Сначала выберите резюме hh.ru.":["Escolha primeiro um currículo do hh.ru."],\
"Такого отклика нет.":["Não encontramos esta candidatura."],\
"Этого резюме нет среди ваших резюме на hh.ru. Выберите его заново.":["Este currículo não está entre os seus currículos do hh.ru. Escolha-o de novo."],\
"Такого API-маршрута нет.":["Essa rota da API não existe."],\
"Голоса ещё не разделены.":["As vozes ainda não foram separadas."],\
"Неверные данные разбора.":["Os dados da análise são inválidos."],\
"Обновите список записей.":["Atualize a lista de gravações."],\
"Проверьте тренировку.":["Confira o treino."],\
"OpenQareer: вопросы на собеседовании с разбором ответов":["OpenQareer: perguntas de entrevista com análise das respostas"],\
"Вопросы на собеседовании":["Perguntas de entrevista"],\
"Вопросы на собеседовании по профессиям":["Perguntas de entrevista por profissão"],\
"Главная":["Início"],\
"Неверные данные завершения записи.":["Não foi possível finalizar a gravação: alguns dados são inválidos."],\
"Неверный источник записи.":["A fonte da gravação é inválida."],\
"Ключ записи недействителен.":["A chave da gravação não é válida."],\
"Расшифровка занята, повторите.":["A transcrição está ocupada. Tente de novo."],\
"Сегмент больше 25 МБ.":["O trecho tem mais de 25 MB."],\
"Сегмент записи не принят: проверьте поля и файл.":["O trecho da gravação não foi aceito. Confira os campos e o arquivo."],\
"Выберите роль для тренировки.":["Escolha um cargo para treinar."],\
"Для мок-интервью нужен платный тариф.":["As entrevistas simuladas exigem um plano pago."],\
"Обновите состояние тренировки и повторите действие.":["Atualize o treino e tente de novo."],\
"Ответ уже записан. Выберите «Ответить ещё раз», чтобы заменить его.":["Esta pergunta já tem uma resposta. Escolha “Responder de novo” para substituí-la."],\
"Откройте текущий вопрос.":["Abra a pergunta atual."],\
"Подтвердите начало новой тренировки.":["Confirme que você quer iniciar um novo treino."],\
"Проверьте действие тренировки.":["Confira a ação do treino."],\
"Проверьте идентификатор тренировки.":["Confira o ID do treino."],\
"Проверьте ответ и номер вопроса.":["Confira a resposta e o número da pergunta."],\
"Проверьте параметры тренировки.":["Confira as configurações do treino."],\
"Продолжите или остановите текущую тренировку.":["Continue ou interrompa o treino atual."],\
"Тренировка уже изменилась. Обновите экран.":["O treino mudou. Atualize a tela."],\
"Это действие недоступно для текущего вопроса.":["Esta ação não está disponível para a pergunta atual."],\
"Не удалось сохранить стратегию. Попробуйте позже.":["Não foi possível salvar a estratégia. Tente novamente mais tarde."],\
"Проверьте стратегию: от 3 до 5 тем, частота — раз в неделю или раз в 2 недели.":["Confira a estratégia: de 3 a 5 temas, com frequência de uma vez por semana ou a cada 2 semanas."],\
"Хлебные крошки":["Caminho de navegação"],\
"Отклик уже отправляется через hh.ru.":["Esta candidatura já está sendo enviada pelo hh.ru."],\
"Проверьте вакансию.":["Confira a vaga."],\
"Сначала отправьте отклики из очереди.":["Envie primeiro as candidaturas da sua fila."],\
"Неизвестное значение фильтра вакансий":["Valor desconhecido do filtro de vagas"],\
"Участник OpenQareer":["Membro do OpenQareer"],\
"Готово — OpenQareer":["Pronto — OpenQareer"],\
"Запрос не принят.":["A solicitação não foi aceita."],\
"Настройки писем — OpenQareer":["Configurações de e-mail — OpenQareer"],\
"Настройки писем обновлены":["Configurações de e-mail atualizadas"],\
"Не удалось продолжить этот список. Обновите страницу.":["Não foi possível carregar mais itens desta lista. Atualize a página."],\
"Необязательные письма отключены. Обязательные сообщения останутся включены.":["Os e-mails opcionais estão desativados. Você continuará recebendo as mensagens essenciais."],\
"Обязательные сообщения о безопасности и платежах останутся включены.":["Você continuará recebendo as mensagens essenciais sobre segurança e pagamentos."],\
"Отписаться":["Cancelar inscrição"],\
"Отписаться от необязательных писем?":["Cancelar a inscrição nos e-mails opcionais?"],\
"Подключение Telegram пока недоступно.":["Conectar o Telegram ainda não está disponível."],\
"Проверьте настройки события.":["Confira as configurações do evento."],\
"Проверьте параметры списка уведомлений.":["Confira os parâmetros da lista de notificações."],\
"Проверьте уведомление.":["Confira a notificação."],\
"Ссылка недействительна или устарела.":["Este link é inválido ou expirou."],\
"Уведомление не найдено.":["Notificação não encontrada."],\
"Уведомления OpenQareer подключены. Управлять ими можно в настройках аккаунта.":["As notificações do OpenQareer estão conectadas. Você pode gerenciá-las nas configurações da conta."],\
"Резюме прочиталось не полностью, профиль не менялся. Повторите.":["O currículo não foi lido por inteiro e o perfil não mudou. Tente de novo."],\
"Не удалось войти. Войдите по паролю.":["Não foi possível entrar. Entre com sua senha."],\
"Введите код из приложения.":["Digite o código do seu app."],\
"Введите пароль.":["Digite sua senha."],\
"Пароль указан неверно.":["A senha está incorreta."],\
"Ключ не найден.":["Chave não encontrada."],\
"Начните добавление заново.":["Comece a adicionar o dispositivo de novo."],\
"Не удалось добавить устройство. Попробуйте ещё раз.":["Não foi possível adicionar o dispositivo. Tente de novo."],\
"Это устройство уже добавлено.":["Este dispositivo já foi adicionado."],\
"Выберите тариф для заявки.":["Escolha um plano para sua solicitação."],\
"Заявки временно не принимаются.":["As solicitações estão temporariamente indisponíveis."],\
"Выберите один из ответов.":["Escolha uma das respostas."],\
"Сначала выберите профессию.":["Escolha primeiro uma área."],\
"Не удалось сохранить.":["Não foi possível salvar."],\
"С тех пор это место изменилось. Вернуть правку нельзя.":["Este item mudou desde então, então a edição não pode ser restaurada."],\
"Слишком много загрузок фото. Попробуйте через час.":["Muitos envios de foto. Tente de novo em uma hora."],\
"Укажите сумму в рублях целым числом.":["Informe o valor em rublos, como número inteiro."],\
"Правки не найдены.":["Alterações não encontradas."],\
"Проверьте текст правок.":["Verifique o texto das alterações."],\
"Эти правки уже изменились. Обновите беседу.":["Estas alterações já mudaram. Atualize a conversa."],\
"Для этой записи действие недоступно.":["Esta ação não está disponível para este item."],\
"Сначала подготовьте письмо.":["Prepare a carta primeiro."],\
"Слишком много запросов. Повторите действие позже.":["Muitas solicitações. Tente de novo mais tarde."],\
"Слишком много запросов. Повторите действие через {minutes, plural, one {# минуту} few {# минуты} many {# минут} other {# минут}}.":["Muitas solicitações. Tente de novo em ",["minutes","plural",{"one":["#"," minuto"],"other":["#"," minutos"]}],"."],\
"Вакансия не найдена в серверном пуле.":["Vaga não encontrada no pool do servidor."],\
"Вакансия снята или обновилась — обновите список.":["Esta vaga foi removida ou atualizada. Atualize a lista."],\
"Данные вакансии должны поступать из серверного пула.":["Os dados da vaga devem vir do pool do servidor."],\
"Нужно согласие «Вы в поиске» в Профиле, чтобы искать контакт нанимающего.":["Para buscar um contato de quem contrata, é preciso o consentimento “Em busca de emprego” no Perfil."],\
"Поиск контактов временно недоступен. Попробуйте ещё раз позже.":["A busca de contatos está temporariamente indisponível. Tente novamente mais tarde."],\
"Контакт нельзя менять после отправки запроса":["Você não pode mudar o contato depois de enviar a solicitação"],\
"Недопустимый переход":["Este passo não está disponível agora"],\
"Отклик не найден":["Não encontramos esta candidatura"],\
"Питч содержит давление или выдаёт знакомство за личную работу вместе":["A mensagem é insistente demais ou diz que vocês trabalharam juntos quando só se conhecem"],\
"Сначала выберите контакт":["Escolha primeiro um contato"],\
"Выберите причину из списка.":["Escolha um motivo da lista."],\
"Ответьте «да» или «нет».":["Responda sim ou não."],\
"Отметка не распознана.":["Marcação desconhecida."],\
"Причину отмечают у отказа.":["Só é possível adicionar um motivo a uma recusa."],\
"По этой стране расчёта нет.":["Não há cálculo para este país."],\
"Укажите страну или город.":["Informe um país ou uma cidade."],\
"Города не прочитались.":["Não foi possível carregar as cidades."],\
"Подтвердите согласие на данные о переезде перед сохранением.":["Confirme seu consentimento para os dados de mudança antes de salvar."],\
"Проверьте список мест.":["Confira a lista de locais."],\
"Анкета изменилась. Загрузите актуальную версию.":["O questionário mudou. Carregue a versão mais recente."],\
"В импортированном профиле нет распознанных языков.":["Nenhum idioma foi reconhecido no perfil importado."],\
"Версия анкеты имеет неверный формат.":["A versão do questionário tem um formato inválido."],\
"Версия согласия устарела.":["Esta versão do consentimento está desatualizada."],\
"Не удалось прочитать анкету.":["Não foi possível carregar o questionário."],\
"Не удалось прочитать запрос импорта.":["Não foi possível ler a solicitação de importação."],\
"Не удалось сохранить анкету.":["Não foi possível salvar o questionário."],\
"Обновите анкету перед сохранением.":["Atualize o questionário antes de salvar."],\
"Проверьте версию согласия.":["Confira a versão do consentimento."],\
"Проверьте поля шага анкеты.":["Confira os campos desta etapa do questionário."],\
"Проверьте текущий шаг анкеты.":["Confira a etapa atual do questionário."],\
"Сначала импортируйте профиль LinkedIn с языками.":["Primeiro importe um perfil do LinkedIn com idiomas."],\
"Сначала предоставьте отдельное согласие на анкету релокации.":["Primeiro dê o seu consentimento separado para o questionário de mudança."],\
"Такого шага анкеты нет.":["Esta etapa do questionário não existe."],\
"Текст согласия ожидает проверки и пока не может быть принят.":["O texto do consentimento aguarda revisão e ainda não pode ser aceito."],\
"Включите раздел «Страны и релокация» и подтвердите согласие перед сохранением.":["Ative a seção “Países e mudança” e confirme seu consentimento antes de salvar."],\
"Не удалось сохранить расчёт. Повторите запрос.":["Não foi possível salvar o cálculo. Tente novamente."],\
"Проверьте параметры страницы.":["Confira os parâmetros da página."],\
"Проверьте поля расчёта и повторите сохранение.":["Confira os campos do cálculo e salve novamente."],\
"Расчёт не найден.":["Não encontramos este cálculo."],\
"Сохранено 50 расчётов. Удалите ненужный перед добавлением.":["Você salvou 50 cálculos. Exclua um que não precisa antes de adicionar outro."],\
"Этот запрос уже сохранил другой расчёт. Создайте новую версию.":["Esta solicitação já salvou outro cálculo. Crie uma nova versão."],\
"Перед запуском проверьте план запросов цифрового следа.":["Antes de iniciar, revise o plano de consultas da sua presença online."],\
"Вставьте ссылку на вакансию или её текст.":["Cole o link da vaga ou o texto dela."],\
"Не удалось посчитать страницы.":["Não foi possível contar as páginas."],\
"Резюме не прошло проверку полей.":["Alguns campos do currículo são inválidos."],\
"Не помещается на две страницы. Сначала уберите другой пункт.":["Não cabe em duas páginas. Remova outro item primeiro."],\
"Перевод не собрался. Повторите.":["A tradução não funcionou. Tente de novo."],\
"Резюме изменилось. Откройте его снова.":["Seu currículo mudou. Abra-o de novo."],\
"Этого числа нет в профиле.":["Este número não está no seu perfil."],\
"Ожидается hidden: true или false.":["Esperado hidden: true ou false."],\
"Резюме ещё не загружено.":["Nenhum currículo enviado ainda."],\
"Кейс не найден.":["Não encontramos este caso."],\
"Проверка не найдена.":["Não encontramos esta verificação."],\
"Сначала завершите оценку кейса.":["Termine primeiro de avaliar o caso."],\
"«{skill}» нет среди требований этой вакансии.":[["skill"]," não está entre os requisitos desta vaga."],\
"Требования этой вакансии ещё не разобраны.":["Ainda não lemos os requisitos desta vaga."],\
"Не удалось получить оценку. Ваш ответ сохранён; повторите попытку.":["Não foi possível avaliar sua resposta. Ela está salva, então você pode tentar de novo."],\
"Проверка изменилась. Обновите экран и повторите действие.":["A verificação mudou. Atualize a página e tente de novo."],\
"Нет активных принятых предложений для отмены.":["Não há sugestões aceitas para desfazer."],\
"Список предложений изменился. Обновите экран.":["As sugestões mudaram. Atualize a página."],\
"Список фактов изменился.":["A lista de fatos mudou."],\
"Фактов для добавления нет.":["Não há fatos para adicionar."],\
"Вы запросили удаление данных: вход закрыт, {day} они сотрутся. Чтобы вернуть аккаунт, напишите на privacy@openqareer.com.":["Você pediu a exclusão dos seus dados: o acesso está fechado e os dados serão apagados em ",["day"],". Para recuperar a conta, escreva para privacy@openqareer.com."],\
"Проверьте формат и длину переданных данных.":["Verifique o formato e o tamanho dos dados informados."],\
"Сервис не завершил запрос. Повторите попытку позже.":["Não conseguimos concluir o pedido. Tente de novo mais tarde."],\
"Хранилище занято обновлением вакансий. Повторите через несколько секунд.":["As vagas estão sendo atualizadas. Tente de novo em alguns segundos."],\
"Список вакансий не распознан.":["Não foi possível ler a lista de vagas."],\
"Введите 6 цифр из письма.":["Digite os 6 dígitos do e-mail."],\
"Документы обновились, пока была открыта страница. Обновите страницу и примите действующую редакцию.":["Os documentos foram atualizados enquanto a página estava aberta. Recarregue a página e aceite a versão atual."],\
"Неверный часовой пояс IANA":["Fuso horário IANA inválido"],\
"Нужен либо файл целиком, либо идентификатор собранной загрузки.":["Envie o arquivo inteiro ou o ID de um upload já montado."],\
"Примите пользовательское соглашение, политику обработки персональных данных и согласие — без этого регистрация невозможна.":["Aceite os termos de uso, a política de privacidade e o consentimento. Sem eles não é possível se cadastrar."],\
"Поле granted должно быть true или false.":["O campo granted deve ser true ou false."],\
"Сохранение согласия временно недоступно. Попробуйте ещё раз позже.":["Não é possível salvar o consentimento agora. Tente de novo mais tarde."],\
"Такого раздела нет.":["Esta seção não existe."],\
"Не получилось":["Não funcionou"],\
"Навык уже подтверждён, неудачная попытка его не меняет.":["Esta habilidade já está confirmada, e uma tentativa malsucedida não a altera."],\
"не подтверждено":["não confirmado"],\
"Попытка не найдена.":["Não encontramos esta tentativa."],\
"Результат этой попытки уже записан или ещё не получен.":["O resultado desta tentativa já foi registrado ou ainda não está pronto."],\
"Такого навыка нет в профиле.":["Esta habilidade não está no seu perfil."],\
"Тест сейчас не собрать. Попробуйте позже.":["Não conseguimos montar o teste agora. Tente novamente mais tarde."],\
"Тест уже собирается. Подождите несколько секунд.":["O teste já está sendo montado. Aguarde alguns segundos."],\
"Эта попытка уже сдана.":["Esta tentativa já foi enviada."],\
"Этот навык тестом не проверить. Разберите его в беседе с ИИ-консультантом.":["Esta habilidade não pode ser verificada por teste. Trabalhe nela em uma conversa com o seu coach de IA."],\
"Квиз не найден.":["Não encontramos este quiz."],\
"Абзац этого поля уже есть в вопросе":["Esta pergunta já tem um parágrafo para este campo"],\
"У абзаца нет факта-источника":["O parágrafo não tem um fato de origem"],\
"STAR-история не найдена.":["Não encontramos esta história STAR."],\
"Выберите подтверждённый факт из своего профиля.":["Escolha um fato confirmado do seu perfil."],\
"Достигнут предел в {count} STAR-историй. Измените уже сохранённую историю.":["Você atingiu o limite de ",["count"]," histórias STAR. Edite uma que já salvou."],\
"История уже изменилась. Обновите список.":["Esta história já mudou. Atualize a lista."],\
"Числа в результате должны совпадать с выбранным подтверждённым фактом.":["Os números do resultado devem corresponder ao fato confirmado que você escolheu."],\
"Выберите один из ответов: «Верно», «Нет» или «Не сейчас».":["Escolha uma das respostas: Sim, Não ou Agora não."],\
"Не получилось сохранить. Попробуйте ещё раз через несколько минут.":["Não foi possível salvar. Tente de novo em alguns minutos."],\
"В профиле не нашлось ни одного факта для резюме.":["Não encontramos nada no perfil para usar em um currículo."],\
"Слишком много откликов за сутки. Попробуйте завтра.":["Candidaturas demais em um dia. Tente novamente amanhã."],\
"Не удалось подготовить другой вариант. Попробуйте ещё раз.":["Não foi possível preparar outra variação. Tente novamente."],\
"Проверьте текст.":["Confira o texto."],\
"У этого текста уже {count} других варианта.":["Este texto já tem ",["count"]," outras variações."],\
"Задача уже изменилась. Обновите очередь дня.":["Esta tarefa mudou. Atualize a lista de hoje."],\
"Войдите заново.":["Entre de novo."],\
"Двухфакторная защита выключена.":["A autenticação em dois fatores está desativada."],\
"Двухфакторная защита уже включена.":["A autenticação em dois fatores já está ativada."],\
"Начните подключение заново.":["Comece a configuração de novo."],\
"Это может сделать только сам кандидат.":["Só o próprio candidato pode fazer isso."],\
"Вакансии в городах: {cities}. С сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Vagas nestes locais: ",["cities"],". De sites de empresas e plataformas abertas, cada uma com fonte, data e link para se candidatar."],\
"С релокацией":["Com mudança de cidade"],\
"У каждой вакансии работодатель, источник и дата публикации. Отклик подаётся на сайте работодателя.":["Cada vaga mostra a empresa, a fonte e a data de publicação. A candidatura é feita no site da empresa."],\
"Расчёт пока недоступен.":["A compatibilidade ainda não está disponível."],\
"Не удалось подготовить письмо. Попробуйте ещё раз.":["Não foi possível escrever a carta. Tente de novo."],\
"Проверьте текст письма и повторите одобрение.":["Confira a carta e aprove-a de novo."],\
"Резюме в профиле изменилось. Письмо подготовлено заново: проверьте его и одобрите.":["O currículo do seu perfil mudou. Reescrevemos a carta. Confira e aprove."],\
"Убрали из письма, где вы живёте и как работаете. Проверьте текст и одобрите его.":["Tiramos da carta onde você mora e como trabalha. Confira o texto e aprove."],\
"Факты письма изменились. Подготовьте письмо ещё раз.":["Os fatos da carta mudaram. Escreva a carta de novo."],\
"Факты профиля изменились. Письмо подготовлено заново: проверьте его и одобрите.":["Os fatos do seu perfil mudaram. Reescrevemos a carta. Confira e aprove."],\
"hh.ru закрыл поиск вакансий без авторизации. Пока официальный доступ не получен, выборку с hh.ru продукт не показывает.":["O hh.ru fechou a busca de vagas sem login. Até recebermos acesso oficial, não mostramos resultados do hh.ru."],\
"hh.ru не вернул выборку. Попробуйте позже или добавьте вакансию вручную.":["O hh.ru não retornou resultados. Tente novamente mais tarde ou adicione a vaga manualmente."],\
"Поисковое направление не найдено.":["Não encontramos esta direção de busca."],\
"Пока профиль не подтверждён, выбирать роль не из чего.":["Enquanto seu perfil não for confirmado, não há cargos para escolher."],\
"Смена роли обнуляет накопленную воронку — назовите причину, чтобы она осталась в истории.":["Mudar de cargo zera o seu funil. Informe o motivo para que ele fique no histórico."],\
"Завершение настройки временно недоступно.":["Concluir a configuração está temporariamente indisponível."],\
"{count, plural, one {{shown} вакансия} few {{shown} вакансии} many {{shown} вакансий} other {{shown} вакансии}}":[["count","plural",{"one":[["shown"]," vaga"],"many":[["shown"]," vagas"],"other":[["shown"]," vagas"]}]],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["count","plural",{"one":["vaga"],"other":["vagas"]}]],\
"Гибрид":["Híbrido"],\
"Место не указано":["Local não informado"],\
"На месте":["Presencial"],\
"Не указан":["Não informado"],\
"Работодатель не указан":["Empresa não informada"],\
"Удалённо":["Remoto"],\
"Удалённо · {place}":["Remoto · ",["place"]],\
"Частный работодатель":["Empregador particular"],\
"{count, plural, one {{shown} вакансия в городах из списка: с открытых площадок и сайтов работодателей.} few {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.} many {{shown} вакансий в городах из списка: с открытых площадок и сайтов работодателей.} other {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," vaga nas cidades da lista, de plataformas abertas e sites de empresas."],"many":[["shown"]," vagas nas cidades da lista, de plataformas abertas e sites de empresas."],"other":[["shown"]," vagas nas cidades da lista, de plataformas abertas e sites de empresas."]}]],\
"{count, plural, one {{shown} вакансия с открытых площадок и сайтов работодателей.} few {{shown} вакансии с открытых площадок и сайтов работодателей.} many {{shown} вакансий с открытых площадок и сайтов работодателей.} other {{shown} вакансии с открытых площадок и сайтов работодателей.}}":[["count","plural",{"one":[["shown"]," vaga de plataformas abertas e sites de empresas."],"many":[["shown"]," vagas de plataformas abertas e sites de empresas."],"other":[["shown"]," vagas de plataformas abertas e sites de empresas."]}]],\
"{count, plural, one {# вопрос на собеседовании {role}} few {# вопроса на собеседовании {role}} many {# вопросов на собеседовании {role}} other {# вопроса на собеседовании {role}}}":[["count","plural",{"one":["#"," pergunta de entrevista para ",["role"]],"many":["#"," perguntas de entrevista para ",["role"]],"other":["#"," perguntas de entrevista para ",["role"]]}]],\
"Вопросы":["Perguntas"],\
"Зарплата указана в {count} вакансиях.":["O salário é informado em ",["count"]," vagas."],\
"Как откликнуться?":["Como me candidato?"],\
"Какие вопросы зададут на собеседовании?":["Que perguntas farão na entrevista?"],\
"Медиана вилок — {median} {period}, по {sample} вакансиям.":["A mediana das faixas salariais é de ",["median"]," ",["period"],", com base em ",["sample"]," vagas."],\
"Медиана вилок — {median} ₽ в месяц, по {sample} вакансиям.":["Mediana das faixas: ₽ ",["median"]," por mês, com base em ",["sample"]," vagas."],\
"О вакансиях {role} в {place}":["Sobre as vagas de ",["role"]," em ",["place"]],\
"О вакансиях этого раздела":["Sobre as vagas desta seção"],\
"Отклик подаётся на сайте работодателя по ссылке из вакансии. В OpenQareer ИИ собирает резюме, письмо и ответы на анкету под вакансию, а приложение для Mac и Windows отправляет отклик в одно нажатие.":["A candidatura é feita no site da empresa pelo link da vaga. Na OpenQareer, a IA prepara o currículo, a carta e as respostas do formulário para a vaga, e o app para Mac e Windows envia a candidatura em um clique."],\
"Подробнее по городам":["Mais por cidade"],\
"с разбором сильного ответа и тем, что проверяет работодатель.":["com um exemplo de boa resposta e o que a empresa avalia."],\
"Сколько вакансий {role} сейчас в {place}?":["Quantas vagas de ",["role"]," há agora em ",["place"],"?"],\
"Сколько вакансий сейчас в этом разделе?":["Quantas vagas há agora nesta seção?"],\
"Сколько платят {role} в {place}?":["Quanto ganha um ",["role"]," em ",["place"],"?"],\
"Сколько платят в этих вакансиях?":["Quanto pagam estas vagas?"],\
"Вакансии {place} в цифрах":["Vagas em ",["place"]," em números"],\
"Вакансии в цифрах":["Vagas em números"],\
"Зарплаты по городам":["Salários por cidade"],\
"Как работают":["Como trabalham"],\
"Кто больше нанимает":["Quem mais contrata"],\
"Медиана зарплат":["Mediana salarial"],\
"У половины вакансий":["Metade das vagas paga"],\
"{count, plural, one {вакансия в городах из списка} few {вакансии в городах из списка} many {вакансий в городах из списка} other {вакансии в городах из списка}}":[["count","plural",{"one":["vaga nas cidades da lista"],"many":["vagas nas cidades da lista"],"other":["vagas nas cidades da lista"]}]],\
"{role} в других городах":[["role"]," em outras cidades"],\
"OpenQareer соберёт свежие вакансии {role} и подготовит резюме под каждую.":["A OpenQareer reunirá vagas recentes de ",["role"]," e preparará um currículo para cada uma."],\
"OpenQareer соберёт свежие вакансии и подготовит резюме под каждую.":["A OpenQareer reunirá vagas recentes e preparará um currículo para cada uma."],\
"В этом разделе сейчас нет вакансий":["No momento não há vagas nesta seção"],\
"Вакансии":["Vagas"],\
"Вакансии {role} в {place}":["Vagas de ",["role"]," em ",["place"]],\
"Вопросы на собеседовании {role}":["Perguntas de entrevista para ",["role"]],\
"Все":["Todos"],\
"Другие вакансии в {place}":["Outras vagas em ",["place"]],\
"Загрузить резюме":["Enviar currículo"],\
"Зарплаты {role} по городам":["Salários de ",["role"]," por cidade"],\
"Зарплаты по профессиям":["Salários por profissão"],\
"Здесь пока мало вакансий":["Ainda há poucas vagas aqui"],\
"из них {count} с вилкой «от — до»":[["count"]," com faixa “de – até”"],\
"медиана вилок":["mediana das faixas"],\
"Новые вакансии каждый день":["Vagas novas todos os dias"],\
"Подготовьтесь к отклику":["Prepare sua candidatura"],\
"Подписка на вакансии":["Alertas de vagas"],\
"Подпишитесь, и мы пришлём новые. А пока посмотрите свежие вакансии из других разделов.":["Assine e enviaremos as novas. Enquanto isso, veja vagas recentes de outras seções."],\
"Получать новые вакансии":["Receber vagas novas"],\
"Резюме {role} по шаблону":["Modelo de currículo de ",["role"]],\
"Резюме по шаблону":["Modelo de currículo"],\
"с зарплатой":["com salário"],\
"Свежие вакансии":["Vagas recentes"],\
"Сейчас в этом списке {count}. Он пополняется, когда площадки публикуют новые; ниже — списки рядом, где выбор больше.":["Esta lista tem agora ",["count"],". Ela cresce quando as plataformas publicam novas; abaixo há listas próximas com mais opções."],\
"Эта роль":["Este cargo"],\
"Загружаем…":["Carregando…"],\
"Зарплата":["Salário"],\
"и ещё {count}":["e mais ",["count"]],\
"Компания":["Empresa"],\
"Насколько вам подходит эта вакансия?":["O quanto esta vaga combina com você?"],\
"Не удалось загрузить вакансии":["Não foi possível carregar as vagas"],\
"Не указана":["Não informada"],\
"Повторить":["Tentar de novo"],\
"Показать ещё":["Mostrar mais"],\
"Проверьте интернет и попробуйте ещё раз.":["Verifique a conexão e tente de novo."],\
"Регион":["Região"],\
"Совпадение":["Compatibilidade"],\
"Среди свежих вакансий таких не нашлось":["Nenhuma entre as vagas recentes"],\
"Узнать совпадение":["Ver minha compatibilidade"],\
"Формат":["Formato"],\
"Формат работы":["Formato de trabalho"],\
"Город":["Cidade"],\
"Города":["Cidades"],\
"Должности":["Cargos"],\
"Должность":["Cargo"],\
"Зарплата от":["Salário mínimo"],\
"Любой":["Qualquer"],\
"Найти":["Buscar"],\
"Например, {sum}":["Ex.: ",["sum"]],\
"Например, 100 000":["Por exemplo, 100 000"],\
"Например, бухгалтер":["Por exemplo, contador"],\
"Например, Москва":["Por exemplo, São Paulo"],\
"от":["a partir de"],\
"Показать все":["Ver tudo"],\
"Свернуть":["Recolher"],\
"Такого города нет в каталоге":["Essa cidade não está no catálogo"],\
"Фильтры":["Filtros"],\
"в день":["por dia"],\
"в неделю":["por semana"],\
"{title} — {employer}, вакансия в архиве · OpenQareer":[["title"]," — ",["employer"],", vaga arquivada · OpenQareer"],\
"OpenQareer не кадровое агентство: вакансия из открытого источника, отклик у работодателя.":["A OpenQareer não é uma agência de recrutamento: a vaga vem de uma fonte pública e a candidatura é feita na empresa."],\
"В архиве":["Arquivada"],\
"В архиве с":["Arquivada desde"],\
"Вакансии по этому городу или роли закрылись или ещё не появились. Откройте вакансии из каталога ниже или загрузите резюме: подберём похожие.":["As vagas desta cidade ou cargo foram encerradas ou ainda não apareceram. Abra as vagas abaixo ou envie seu currículo e encontraremos outras parecidas."],\
"Вакансии с процентом совпадения":["Vagas com a sua compatibilidade"],\
"Вакансий по этому городу или роли сейчас нет. Откройте актуальные вакансии каталога и откликайтесь на сайте работодателя.":["No momento não há vagas para esta cidade ou cargo. Veja as vagas atuais e candidate-se no site da empresa."],\
"Вакансия в архиве: {title}, {employer}, {place}.":["Vaga arquivada: ",["title"],", ",["employer"],", ",["place"],"."],\
"Вакансия снята · OpenQareer":["Vaga removida · OpenQareer"],\
"весь каталог":["todas as vagas"],\
"вопросы интервью":["perguntas de entrevista"],\
"Все вакансии открыты бесплатно. После регистрации OpenQareer покажет процент совпадения с вашим резюме, проверит резюме на ATS и подготовит отклик, который вы одобрите.":["Todas as vagas estão abertas de graça. Depois do cadastro, a OpenQareer mostra a compatibilidade com seu currículo, verifica o currículo para ATS e prepara a candidatura que você aprova."],\
"Все открытые вакансии этой роли и города":["Todas as vagas abertas deste cargo e cidade"],\
"Где":["Onde"],\
"Загрузить резюме бесплатно":["Enviar currículo grátis"],\
"зарплаты":["salários"],\
"Источник":["Fonte"],\
"Источник не передал полный текст. Условия и требования — на сайте работодателя, кнопка «Открыть у работодателя».":["A fonte não enviou o texto completo. Condições e requisitos estão no site da empresa: botão “Abrir no site da empresa”."],\
"К содержимому":["Ir para o conteúdo"],\
"Каталог пока пуст: ни одной вакансии с публичным адресом в пуле сейчас нет. Это состояние данных, а не ошибка страницы.":["A lista de vagas está vazia no momento. Volte mais tarde."],\
"Навигационная цепочка":["Caminho de navegação"],\
"Ниже открытые вакансии в том же городе.":["Abaixo há vagas abertas na mesma cidade."],\
"Ниже открытые вакансии той же роли в том же городе.":["Abaixo há vagas abertas do mesmo cargo na mesma cidade."],\
"О вакансии":["Sobre a vaga"],\
"Описание вакансии":["Descrição da vaga"],\
"Опубликована":["Publicada"],\
"Отклик закрыт":["Candidaturas encerradas"],\
"Откликнуться уже нельзя, рядом открытые вакансии той же роли.":["Não é mais possível se candidatar; ao lado há vagas abertas do mesmo cargo."],\
"Открытые вакансии в этом городе":["Vagas abertas nesta cidade"],\
"Открыть у работодателя":["Abrir no site da empresa"],\
"Площадка сняла вакансию, а карточку без подтверждения источником мы не показываем. Откройте актуальные вакансии из каталога ниже или загрузите резюме: подберём похожие.":["A plataforma retirou a vaga. Abra as vagas atuais abaixo ou envie seu currículo e encontraremos outras parecidas."],\
"Площадок с этой вакансией":["Plataformas com esta vaga"],\
"Похожие открытые вакансии":["Vagas abertas parecidas"],\
"Похожих открытых вакансий сейчас нет. Откройте {link}.":["No momento não há vagas parecidas. Veja ",["link"],"."],\
"Проверена":["Verificada"],\
"Проверить резюме на ATS":["Verificar o currículo para ATS"],\
"Работодатель":["Empresa"],\
"Работодатель закрыл вакансию {date}, откликнуться на неё уже нельзя.":["A empresa encerrou a vaga em ",["date"],"; não é mais possível se candidatar."],\
"Раздел каталога пуст · OpenQareer":["Seção vazia · OpenQareer"],\
"Этой вакансии больше нет":["Esta vaga não está mais disponível"],\
"Эту вакансию сняли с площадки, и в каталоге её больше нет. Откройте актуальные вакансии и откликайтесь на сайте работодателя.":["Esta vaga foi retirada da plataforma e não está mais na lista. Veja as vagas atuais e candidate-se no site da empresa."],\
"catalog.filters.roles":["Cargos"],\
"Другие места":["Outros lugares"],\
"Другие роли":["Outros cargos"],\
"Другие роли — {place}":["Outros cargos — ",["place"]],\
"Места":["Lugares"],\
"Роли — {place}":["Cargos — ",["place"]],\
"Та же роль в других местах":["O mesmo cargo em outros lugares"],\
"{heading} — страница {page} · OpenQareer":[["heading"]," — página ",["page"]," · OpenQareer"],\
"{role} — вакансии, {place}":["Vagas de ",["role"]," em ",["place"]],\
"{role} — удалённые вакансии":["Vagas remotas de ",["role"]],\
"Вакансии — {place}":["Vagas em ",["place"]],\
"Вакансии — страница {page} · OpenQareer":["Vagas — página ",["page"]," · OpenQareer"],\
"Вакансии в OpenQareer":["Vagas na OpenQareer"],\
"Вакансии с релокацией":["Vagas com mudança de cidade"],\
"Каталог вакансий OpenQareer: сейчас в нём нет ни одной записи с публичным адресом.":["Catálogo de vagas da OpenQareer: no momento não há nenhuma."],\
"Работа с релокацией. {count}, где работодатель пишет о помощи с переездом.":["Trabalho com mudança de cidade. ",["count"]," em que a empresa menciona ajuda com a mudança."],\
"Свежие вакансии и удалённая работа · OpenQareer":["Vagas recentes e trabalho remoto · OpenQareer"],\
"Свежие вакансии и удалённая работа. {count} с сайтов работодателей и открытых площадок, у каждой источник, дата и ссылка на отклик.":["Vagas recentes e trabalho remoto. ",["count"]," de sites de empresas e plataformas abertas, cada uma com fonte, data e link para se candidatar."],\
"Удалённая работа и вакансии":["Trabalho remoto e vagas"],\
"Удалённая работа: {count} на удалёнку. Отбор по должности и зарплате, отдельно вакансии без опыта. У каждой источник, дата и ссылка на отклик.":["Trabalho remoto: ",["count"]," à distância. Filtre por cargo e salário; cada uma com fonte, data e link para se candidatar."],\
"Email не должен содержать символ «+»":["O e-mail não pode conter o caractere “+”"],\
"Email слишком длинный":["O e-mail é longo demais"],\
"Введите email":["Digite seu e-mail"],\
"Введите имя":["Digite seu nome"],\
"Введите корректный email":["Digite um e-mail válido"],\
"Введите пароль":["Digite sua senha"],\
"Имя может содержать только буквы, пробелы, дефисы, апострофы и точки":["O nome pode conter apenas letras, espaços, hifens, apóstrofos e pontos"],\
"Имя слишком длинное (максимум {max} символов)":["O nome é longo demais (máximo de ",["max"]," caracteres)"],\
"Пароль должен быть не короче {min} символов":["A senha deve ter pelo menos ",["min"]," caracteres"],\
"Пароль из одного повторяющегося символа слишком простой":["Uma senha formada por um único caractere repetido é simples demais"],\
"Пароль слишком длинный":["A senha é longa demais"],\
"В своей роли, активно":["Ativamente, na minha área"],\
"Ищу работу":["Procurando emprego"],\
"Ищу, кем работать":["Descobrindo o que fazer"],\
"Меняю профессию":["Mudando de carreira"],\
"Не знаю, какая роль мне подходит, или ищу первую работу":["Não sei qual cargo combina comigo, ou procuro meu primeiro emprego"],\
"Осваиваюсь на новом месте, расту, меняю роль внутри компании":["Me adaptando a um novo emprego, crescendo ou mudando de função dentro da empresa"],\
"Присматриваюсь":["Aberto a propostas"],\
"Работаю":["Trabalhando"],\
"Работаю, смотрю предложения без спешки":["Trabalhando, vendo propostas sem pressa"],\
"Хочу перейти в другую профессию":["Quero migrar para outra área"],\
"Chancenkarte: балльная система":["Chancenkarte: sistema de pontos"],\
"Chancenkarte: признанная квалификация":["Chancenkarte: qualificação reconhecida"],\
"EU Blue Card для IT-специалиста без диплома":["EU Blue Card para profissional de TI sem diploma"],\
"EU Blue Card: общий порог":["EU Blue Card: limite geral"],\
"EU Blue Card: сниженный порог по предусмотренному основанию":["EU Blue Card: limite reduzido nos casos previstos"],\
"Skilled Worker: общий маршрут":["Skilled Worker: rota geral"],\
"Армения":["Armênia"],\
"Безвизовый въезд не равен общему праву на работу":["Entrada sem visto não equivale a direito geral de trabalho"],\
"Беларусь":["Bielorrússia"],\
"Великобритания":["Reino Unido"],\
"Виза для поиска работы: квалифицированный специалист":["Visto para procurar emprego: profissional qualificado"],\
"Виза для поиска работы: недавний выпускник рейтингового университета":["Visto para procurar emprego: recém-formado em universidade bem ranqueada"],\
"Выпуск не более двух лет назад из университета из утверждённого списка 500 лучших.":["Formatura há no máximo dois anos em universidade da lista aprovada das 500 melhores."],\
"Германия":["Alemanha"],\
"Годовая виртуальная резиденция для удалённой работы":["Residência virtual de um ano para trabalho remoto"],\
"Грузия":["Geórgia"],\
"Для балльного маршрута нужен немецкий A1 или английский B2.":["A rota por pontos exige alemão A1 ou inglês B2."],\
"Для местной работы иностранцу требуется оформленный единый ВНЖ и разрешение на работу.":["Para trabalhar localmente, o estrangeiro precisa da autorização única de residência e trabalho."],\
"Единый ВНЖ и разрешение на работу":["Autorização única de residência e trabalho"],\
"Зарплата должна также достигать going rate по коду профессии.":["O salário também deve atingir o going rate do código da profissão."],\
"Испания":["Espanha"],\
"Казахстан":["Cazaquistão"],\
"Канада":["Canadá"],\
"Кипр":["Chipre"],\
"Код профессии должен подходить для Skilled Worker.":["O código da profissão deve ser aceito no Skilled Worker."],\
"Кыргызстан":["Quirguistão"],\
"Маршрут действует для IT-профессии, требующей навыков уровня высшего образования.":["A rota vale para profissões de TI que exigem competências de nível superior."],\
"Минимум средств на проживание за месяц в {year} году.":["Mínimo mensal para subsistência em ",["year"],"."],\
"Минимум шесть баллов по официальной системе.":["Mínimo de seis pontos no sistema oficial."],\
"Нужна полностью признанная профессиональная или академическая квалификация.":["É preciso qualificação profissional ou acadêmica totalmente reconhecida."],\
"Нужна сопоставимая квалификация; работа должна соответствовать квалификации.":["É preciso qualificação comparável; o trabalho deve corresponder a ela."],\
"Нужно выполнить установленное требование к финансовой гарантии.":["É preciso cumprir a exigência de garantia financeira."],\
"Нужно завершённое профессиональное или академическое обучение.":["É preciso formação profissional ou acadêmica concluída."],\
"Нужно не менее трёх лет релевантного IT-опыта за последние семь лет.":["É preciso pelo menos três anos de experiência relevante em TI nos últimos sete anos."],\
"Нужно подтвердить доход не ниже $3 500 в месяц.":["É preciso comprovar renda de pelo menos US$ 3.500 por mês."],\
"Нужно предложение квалифицированной работы не менее чем на шесть месяцев.":["É preciso oferta de trabalho qualificado de pelo menos seis meses."],\
"Нужно предложение работы в IT не менее чем на шесть месяцев.":["É preciso oferta de emprego em TI de pelo menos seis meses."],\
"Нужно предложение работы от одобренного работодателя.":["É preciso oferta de um empregador aprovado."],\
"Нужно соответствовать профессиональному уровню 1–3 по классификации MOHRE.":["É preciso atender ao nível profissional 1–3 da classificação do MOHRE."],\
"ОАЭ":["EAU"],\
"Общий порог валовой годовой зарплаты на {year} год.":["Limite geral de salário bruto anual para ",["year"],"."],\
"Обычно нужна зарплата не ниже £41 700 и ставки для конкретной профессии — применяется большая из них.":["Em geral, o salário deve atingir £ 41.700 e a referência da profissão — vale o maior dos dois."],\
"Португалия":["Portugal"],\
"После подписания договора работодатель оформляет разрешение на работу, затем рабочую визу.":["Assinado o contrato, o empregador providencia a autorização de trabalho e depois o visto de trabalho."],\
"Работа для граждан государств ЕАЭС":["Trabalho para cidadãos dos países da UEE"],\
"Работа должна выполняться для компании за пределами ОАЭ.":["O trabalho deve ser para uma empresa fora dos EAU."],\
"Работодатель должен иметь разрешение Home Office на спонсорство.":["O empregador precisa de licença de patrocínio do Home Office."],\
"Работодатель подаёт заявление на разрешение на работу после оформленного предложения.":["O empregador pede a autorização de trabalho depois de formalizar a oferta."],\
"Рабочее разрешение по предложению работодателя":["Autorização de trabalho com oferta do empregador"],\
"Россия":["Rússia"],\
"Свободное передвижение граждан ЕС":["Livre circulação de cidadãos da UE"],\
"Сербия":["Sérvia"],\
"Сербия не входит в ЕАЭС. Для местной работы нужно подтвердить единый ВНЖ/разрешение или конкретное краткосрочное исключение по виду работы и сроку пребывания.":["A Sérvia não faz parte da UEE. Para trabalhar localmente, é preciso comprovar a autorização única de residência/trabalho ou uma exceção específica de curta duração, conforme o tipo de trabalho e o prazo de estadia."],\
"Сингапур":["Singapura"],\
"Сниженный валовой годовой порог Blue Card на {year} год.":["Limite bruto anual reduzido da Blue Card para ",["year"],"."],\
"Сниженный порог применяется только к предусмотренным категориям.":["O limite reduzido vale apenas para as categorias previstas."],\
"США":["EUA"],\
"Требуется медицинская страховка.":["Exige seguro-saúde."],\
"Требуется степень бакалавра или эквивалент.":["Exige bacharelado ou equivalente."],\
"Турция":["Turquia"],\
"Узбекистан":["Uzbequistão"],\
"Черногория":["Montenegro"],\
"Global Talent: лидер в науке, искусстве или цифровых технологиях":["Global Talent: líder em ciência, artes ou tecnologia digital"],\
"Graduate visa: после учёбы в Великобритании":["Graduate visa: após estudar no Reino Unido"],\
"High Potential Individual: выпускник университета из списка":["High Potential Individual: formado em universidade da lista"],\
"Английский не ниже B2.":["Inglês no mínimo B2."],\
"Безвизовое пребывание и удалённая работа на зарубежную компанию":["Estadia sem visto e trabalho remoto para empresa estrangeira"],\
"Безвизовый въезд не даёт права работать в Грузии":["Entrada sem visto não dá direito de trabalhar na Geórgia"],\
"Безвизовый въезд не даёт права работать в ОАЭ":["Entrada sem visto não dá direito de trabalhar nos EAU"],\
"Безвизовый въезд позволяет жить в Грузии, но с 1 марта 2026 года для работы на грузинского работодателя или своего дела там нужно право на работу.":["A entrada sem visto permite morar na Geórgia, mas desde 1º de março de 2026 é preciso direito de trabalho para atuar para um empregador georgiano ou ter negócio próprio lá."],\
"Вместо диплома подходит опыт на похожей должности не меньше 2 лет.":["Pelo menos 2 anos de experiência em cargo semelhante substituem o diploma."],\
"Высококвалифицированный специалист в аккредитованной ИТ-компании":["Especialista altamente qualificado em empresa de TI credenciada"],\
"Высококвалифицированный специалист: общий порог":["Especialista altamente qualificado: limite geral"],\
"Граждане России въезжают без визы и могут находиться в Грузии 1 год.":["Cidadãos russos entram sem visto e podem ficar 1 ano na Geórgia."],\
"Граждане России въезжают в ОАЭ без визы, но работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["Cidadãos russos entram nos EAU sem visto, mas é proibido trabalhar com visto de visitante ou de turista: são necessários autorização e visto de trabalho."],\
"Диплом университета из официального списка, полученный не более 5 лет назад; британские вузы не подходят.":["Diploma de universidade da lista oficial, obtido há no máximo 5 anos; universidades britânicas não valem."],\
"Диплом уровня британского бакалавра, магистра или доктора.":["Diploma equivalente a bacharelado, mestrado ou doutorado britânico."],\
"Для удалённых сотрудников зарубежных компаний отдельного разрешения нет. Фрилансеру свободной профессии выдают ВНЖ до 3 лет; если для профессии нужен допуск, он должен быть получен; после 45 лет нужна достаточная пенсионная обеспеченность.":["Não há autorização específica para funcionários remotos de empresas estrangeiras. Freelancers de profissão liberal recebem residência de até 3 anos; se a profissão exige habilitação, é preciso obtê-la; após os 45 anos, exige-se previdência suficiente."],\
"Закон о трудовой миграции не применяется к услугам для нерезидента, связанным с его деятельностью за пределами Грузии; работа на грузинские компании требует права на работу.":["A lei de migração de trabalho não se aplica a serviços para não residentes ligados à atividade deles fora da Geórgia; trabalhar para empresas georgianas exige direito de trabalho."],\
"Зарплата не ниже €2 500 в месяц до налогов.":["Salário bruto de pelo menos € 2.500 por mês."],\
"Зарплата не ниже 750 000 ₽ за квартал.":["Salário de pelo menos 750.000 ₽ por trimestre."],\
"Зарплата не ниже 83 500 ₽ в месяц.":["Salário de pelo menos 83.500 ₽ por mês."],\
"Компания должна быть внесена в реестр компаний иностранного капитала.":["A empresa deve constar no registro de empresas de capital estrangeiro."],\
"Компания должна иметь государственную аккредитацию в области информационных технологий.":["A empresa deve ter credenciamento estatal na área de tecnologia da informação."],\
"Компания иностранного капитала: опыт от 2 лет":["Empresa de capital estrangeiro: 2+ anos de experiência"],\
"Компания иностранного капитала: профильное образование":["Empresa de capital estrangeiro: formação na área"],\
"Минимум €3 500 чистого дохода в месяц; +20% для партнёра и +15% на каждого ребёнка.":["Renda líquida mínima de € 3.500 por mês; +20% pelo parceiro e +15% por filho."],\
"Не меньше £1 270 на счёте 28 дней подряд перед подачей.":["Pelo menos £ 1.270 em conta por 28 dias seguidos antes do pedido."],\
"Нужен оффер от ИТ-компании.":["É preciso oferta de uma empresa de TI."],\
"Нужен работодатель в России, который приглашает специалиста.":["É preciso um empregador na Rússia que convide o especialista."],\
"Нужен трудовой договор с компанией иностранного капитала не менее чем на 2 года.":["É preciso contrato de trabalho de pelo menos 2 anos com empresa de capital estrangeiro."],\
"Нужна медицинская страховка с амбулаторным и стационарным лечением.":["É preciso seguro-saúde com cobertura ambulatorial e hospitalar."],\
"Нужна рекомендация уполномоченной организации или признанная премия.":["É preciso o endosso de uma entidade autorizada ou um prêmio reconhecido."],\
"Нужно высшее образование, подходящее к должности.":["É preciso ensino superior compatível com o cargo."],\
"Нужно разрешение на работу или патент; граждан ЕАЭС это не касается.":["É preciso autorização de trabalho ou patente; não se aplica a cidadãos da UEE."],\
"Общая зона передвижения для граждан Ирландии":["Common Travel Area para cidadãos irlandeses"],\
"Подать можно, находясь в Великобритании по студенческой визе и окончив британскую программу; виза на 2 года при подаче до 31.12.2026, на 18 месяцев — с 01.01.2027.":["O pedido é feito no Reino Unido, com visto de estudante e curso britânico concluído; visto de 2 anos para pedidos até 31.12.2026 e de 18 meses a partir de 01.01.2027."],\
"Право на работу через грузинского работодателя":["Direito de trabalho via empregador georgiano"],\
"Работа на компанию, зарегистрированную за рубежом, или на зарубежных клиентов.":["Trabalho para empresa registrada no exterior ou para clientes estrangeiros."],\
"Работать можно у работодателя, получившего разрешение на привлечение иностранных работников.":["É possível trabalhar para um empregador autorizado a contratar estrangeiros."],\
"Работать по гостевой или туристической визе запрещено — нужны разрешение на работу и рабочая виза.":["É proibido trabalhar com visto de visitante ou de turista: são necessários autorização e visto de trabalho."],\
"Разрешение для свободной профессии (фриланс)":["Autorização para profissão liberal (freelance)"],\
"Разрешение на работу или патент":["Autorização de trabalho ou patente"],\
"С 1 марта 2026 года иностранцу для работы в Грузии нужно право на работу. Его оформляет местный работодатель, затем выдаётся рабочая виза D1 или рабочий ВНЖ.":["Desde 1º de março de 2026, estrangeiros precisam de direito de trabalho na Geórgia. O empregador local o providencia; depois é emitido o visto de trabalho D1 ou a residência por trabalho."],\
"IT-виза для специалистов в сфере ИТ":["Visto de TI para profissionais de tecnologia"],\
"IT-виза до трёх лет выдаётся специалистам в сфере ИТ, инвесторам и учредителям резидентов IT-парка.":["O visto de TI, de até três anos, é concedido a profissionais de TI, investidores e fundadores de empresas residentes no IT Park."],\
"Без визы можно находиться не более 180 дней в году. Отдельной визы или ВНЖ для удалённой работы нет: для более долгого пребывания нужен ВНЖ по другому основанию.":["Sem visto, é possível ficar no máximo 180 dias por ano. Não há visto nem autorização de residência específica para trabalho remoto: para ficar mais tempo, é preciso residência por outro motivo."],\
"Безвизовый въезд не даёт права работать":["Entrada sem visto não dá direito de trabalhar"],\
"Безвизовый въезд не даёт права работать: работать в Турции можно только по разрешению на работу.":["Entrada sem visto não dá direito de trabalhar: na Turquia, só com autorização de trabalho."],\
"Безвизовый въезд не даёт права работать: работать в Черногории можно только на должности, на которую выдано разрешение.":["Entrada sem visto não dá direito de trabalhar: em Montenegro, só no cargo para o qual a autorização foi emitida."],\
"Виза Neo Nomad для удалённой работы":["Visto Neo Nomad para trabalho remoto"],\
"Виза для удалённой работы; работать по найму в Казахстане по ней нельзя.":["Visto para trabalho remoto; não permite ser contratado no Cazaquistão."],\
"Виза и временное проживание выдаются на срок разрешения, полученного работодателем.":["O visto e a residência temporária valem pelo prazo da autorização obtida pelo empregador."],\
"Виза цифрового кочевника":["Visto de nômade digital"],\
"ВНЖ на 9 месяцев для поиска работы после учёбы или исследований в Черногории":["Residência de 9 meses para procurar emprego após estudos ou pesquisa em Montenegro"],\
"ВНЖ по работе через армянского работодателя":["Residência por trabalho via empregador armênio"],\
"ВНЖ цифрового кочевника на срок до двух лет":["Residência de nômade digital por até dois anos"],\
"Граждане России въезжают в Армению без визы.":["Cidadãos russos entram na Armênia sem visto."],\
"Запрос на ВНЖ по работе подаёт работодатель через систему workpermit.am.":["O empregador solicita a residência por trabalho pelo sistema workpermit.am."],\
"Заявление оценивается по государственной политике в отношении иностранной рабочей силы.":["O pedido é avaliado conforme a política estatal para a força de trabalho estrangeira."],\
"Иностранец может работать по найму только при подтверждении права на трудовую деятельность, полученном работодателем.":["O estrangeiro só pode ser contratado com a confirmação do direito de trabalho obtida pelo empregador."],\
"Медицинская страховка на весь срок с покрытием не меньше 30 000 €.":["Seguro-saúde para todo o período, com cobertura mínima de € 30.000."],\
"Найм иностранца на вакансию подтверждает Министерство труда и социальных дел.":["O Ministério do Trabalho e Assuntos Sociais aprova a contratação do estrangeiro para a vaga."],\
"Нужен диплом о высшем образовании.":["É preciso diploma de ensino superior."],\
"Нужен договор или документ о работе в электронном виде на зарубежную компанию или свою компанию, зарегистрированную в другой стране.":["É preciso contrato ou comprovante eletrônico de trabalho para uma empresa estrangeira ou empresa própria registrada em outro país."],\
"Нужен договор с компанией или письмо о проекте, если вы работаете на себя.":["É preciso contrato com a empresa ou, se você trabalha por conta própria, uma carta sobre o projeto."],\
"Нужна медицинская страховка.":["É preciso ter seguro-saúde."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет; граждане России въезжают без визы без ограничения срока.":["É preciso a recomendação da diretoria do IT Park. Não há visto específico para trabalho remoto; cidadãos russos entram sem visto e sem limite de permanência."],\
"Нужна рекомендация дирекции IT-парка. Отдельной визы для удалённой работы нет.":["É preciso a recomendação da diretoria do IT Park. Não há visto específico para trabalho remoto."],\
"Нужно письменное предложение работодателя на конкретную должность.":["É preciso oferta escrita do empregador para um cargo específico."],\
"Нужны документы об образовании и квалификации.":["São necessários comprovantes de formação e qualificação."],\
"Нужны образование, квалификация и опыт для предстоящей работы, справка о несудимости и медстраховка.":["São necessários formação, qualificação e experiência para o trabalho, certidão de antecedentes criminais e seguro-saúde."],\
"Общего ВНЖ для поиска работы нет. После окончания учёбы или исследований в Черногории можно получить ВНЖ на 9 месяцев для поиска работы.":["Não há residência geral para procurar emprego. Após concluir estudos ou pesquisa em Montenegro, é possível obter residência de 9 meses para isso."],\
"Подтверждение для иностранного работника получает работодатель в Агентстве миграции.":["O empregador obtém a confirmação para o trabalhador estrangeiro na Agência de Migração."],\
"Подтверждение права на трудовую деятельность через работодателя":["Confirmação do direito de trabalho via empregador"],\
"Постоянный доход из зарубежных источников не меньше $3 000 в месяц.":["Renda regular de fontes estrangeiras de pelo menos US$ 3.000 por mês."],\
"Работать без разрешения нельзя; заявление подают в министерство или через консульство.":["Não se pode trabalhar sem autorização; o pedido é feito no ministério ou pelo consulado."],\
"Работать можно только по трудовому договору и специальному разрешению, которое получает наниматель.":["Só é possível trabalhar com contrato de trabalho e permissão especial obtida pelo empregador."],\
"Разрешение выдают с учётом заключения областного комитета по труду, если вакансию не могут занять граждане и постоянно проживающие.":["A autorização considera o parecer do comitê regional do trabalho e é concedida se cidadãos e residentes permanentes não puderem preencher a vaga."],\
"Разрешение на временное проживание и работу":["Autorização de residência temporária e trabalho"],\
"Разрешение на работу по предложению работодателя":["Autorização de trabalho com oferta do empregador"],\
"Разрешение работодателю на привлечение иностранного работника":["Permissão ao empregador para contratar estrangeiro"],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка, Россия в нём есть.":["Primeiro é preciso um certificado do Ministério da Cultura e do Turismo em digitalnomads.goturkiye.com; o visto é para as nacionalidades de uma lista, e a Rússia está nela."],\
"Сначала нужен сертификат Министерства культуры и туризма на digitalnomads.goturkiye.com; виза доступна гражданам из списка.":["Primeiro você precisa de um certificado do Ministério da Cultura e do Turismo em digitalnomads.goturkiye.com; o visto é para as nacionalidades de uma lista."],\
"Специальное разрешение нанимателю":["Permissão especial ao empregador"],\
"Справка выдаётся по профессиям из перечня востребованных в приоритетных отраслях; с ней можно искать работу самому.":["O certificado é emitido para profissões da lista de demanda em setores prioritários; com ele, você pode procurar emprego por conta própria."],\
"Справка для самостоятельного трудоустройства":["Certificado para busca de emprego por conta própria"],\
"Также проверяются средства на проживание и жильё; размер средств закон не называет. ВНЖ выдаётся до двух лет и продлевается ещё на два.":["Também são verificados os recursos para subsistência e a moradia; a lei não fixa o valor. A residência vale por até dois anos e é renovável por mais dois."],\
"Также проверяются средства на проживание и жильё.":["Também são verificados os recursos para subsistência e a moradia."],\
"Безвизовый въезд и региональные права на работу":["Entrada sem visto e direitos regionais de trabalho"],\
"Гражданство или право на работу в стране":["Cidadania ou direito de trabalhar no país"],\
"Домашний рынок":["Mercado doméstico"],\
"Международная удалёнка":["Trabalho remoto internacional"],\
"Переезд под оффер компании":["Mudança com oferta de uma empresa"],\
"Право на работу проверяется по гражданству и стране назначения.":["O direito de trabalho é verificado pela nacionalidade e pelo país de destino."],\
"Самостоятельный поиск работы":["Busca de emprego por conta própria"],\
"GDRFA Dubai: виртуальная рабочая резиденция — работа на компанию вне ОАЭ, доход от $3 500 в месяц":["GDRFA Dubai: residência de trabalho virtual — empresa fora dos EAU, renda a partir de US$ 3.500 por mês"],\
"GOV.UK: Common Travel Area — граждане Ирландии живут и работают без разрешения (ред. 01.01.2026)":["GOV.UK: Common Travel Area — irlandeses moram e trabalham sem autorização (versão de 01.01.2026)"],\
"GOV.UK: Global Talent — лидеры науки, искусства и цифровых технологий":["GOV.UK: Global Talent — líderes em ciência, artes e tecnologia digital"],\
"GOV.UK: Graduate visa — после британской программы по студенческой визе":["GOV.UK: Graduate visa — após curso britânico com visto de estudante"],\
"GOV.UK: High Potential Individual — £1 270 на счёте 28 дней подряд":["GOV.UK: High Potential Individual — £ 1.270 em conta por 28 dias seguidos"],\
"GOV.UK: High Potential Individual — английский не ниже B2":["GOV.UK: High Potential Individual — inglês no mínimo B2"],\
"GOV.UK: High Potential Individual — диплом университета из списка за последние 5 лет":["GOV.UK: High Potential Individual — diploma de universidade da lista nos últimos 5 anos"],\
"GOV.UK: гостевая виза — разрешённые деловые действия, для другой работы нужна рабочая виза":["GOV.UK: visto de visitante — atividades de negócios permitidas; outro trabalho exige visto de trabalho"],\
"GOV.UK: требования Skilled Worker, минимальная зарплата и ставка профессии":["GOV.UK: requisitos do Skilled Worker, salário mínimo e referência da profissão"],\
"Migration Department of Cyprus: Digital Nomad Visa — кто может подать":["Migration Department of Cyprus: Digital Nomad Visa — quem pode solicitar"],\
"Migration Department of Cyprus: документы Digital Nomad — доход, надбавки за семью, страховка (v.19.03.2025)":["Migration Department of Cyprus: documentos do Digital Nomad — renda, adicionais por família, seguro (v.19.03.2025)"],\
"Migration Department of Cyprus: компании иностранного капитала — от €2 500 в месяц, контракт от 2 лет":["Migration Department of Cyprus: empresas de capital estrangeiro — a partir de € 2.500 por mês, contrato de 2 anos ou mais"],\
"Migration Department of Cyprus: основания для работы иностранцев":["Migration Department of Cyprus: bases para o trabalho de estrangeiros"],\
"Визовые правила Беларуси (постановление Совмина № 464 от 14.09.2026), п. 12: категории въездных виз":["Regras de vistos de Belarus (Resolução do Conselho de Ministros nº 464, de 14.09.2026), item 12: categorias de vistos de entrada"],\
"Генконсульство Турции в Нью-Йорке: виза цифрового кочевника, диплом вуза (2026)":["Consulado-Geral da Turquia em Nova York: visto de nômade digital, diploma universitário (2026)"],\
"Генконсульство Турции в Хьюстоне: виза цифрового кочевника, список гражданств и документы (2026)":["Consulado-Geral da Turquia em Houston: visto de nômade digital, lista de nacionalidades e documentos (2026)"],\
"Договор о Евразийском экономическом союзе, статья 97":["Tratado da União Econômica Eurasiática, artigo 97"],\
"Европейский союз: право граждан ЕС работать в другой стране ЕС":["União Europeia: direito dos cidadãos da UE de trabalhar em outro país do bloco"],\
"Единая контактная точка Черногории: разрешение на временное проживание и работу":["Ponto de contato único de Montenegro: autorização de residência temporária e trabalho"],\
"Закон Беларуси «О внешней трудовой миграции» в редакции Закона № 233-З, ст. 25 и 28: специальное разрешение нанимателю":["Lei de Belarus “Sobre a migração externa de trabalho”, na redação da Lei nº 233-Z, arts. 25 e 28: permissão especial ao empregador"],\
"Закон Германии о пребывании (AufenthG), § 21: разрешение для свободных профессий":["Lei de Residência da Alemanha (AufenthG), § 21: autorização para profissões liberais"],\
"Закон Грузии «О правовом статусе иностранцев и лиц без гражданства» (ред. от 25.06.2026): виды виз и ВНЖ":["Lei da Geórgia “Sobre o status jurídico de estrangeiros e apátridas” (versão de 25.06.2026): tipos de visto e residência"],\
"Закон Грузии «О трудовой миграции» (ред. от 25.06.2026): право на работу с 1 марта 2026 года":["Lei da Geórgia “Sobre a migração de trabalho” (versão de 25.06.2026): direito de trabalho a partir de 1º de março de 2026"],\
"Закон РК «О миграции населения», ст. 1, 35–37: разрешение работодателю и справка для самостоятельного трудоустройства":["Lei do Cazaquistão “Sobre a migração da população”, arts. 1 e 35–37: permissão ao empregador e certificado para busca de emprego por conta própria"],\
"Закон Турции № 6458 об иностранцах, ст. 30–31: виды вида на жительство":["Lei turca nº 6458 sobre estrangeiros, arts. 30–31: tipos de autorização de residência"],\
"Закон Турции № 6735 о международной рабочей силе, ст. 6–7: работа только по разрешению":["Lei turca nº 6735 sobre a força de trabalho internacional, arts. 6–7: trabalho somente com autorização"],\
"Закон Узбекистана «О занятости населения», ст. 107 и 111: подтверждение права на трудовую деятельность":["Lei do Uzbequistão “Sobre o emprego da população”, arts. 107 e 111: confirmação do direito de exercer atividade laboral"],\
"Закон Черногории об иностранцах (Sl. list CG 12/2018), ст. 38: цели временного проживания и ВНЖ на 9 месяцев для поиска работы после учёбы или исследований":["Lei de Estrangeiros de Montenegro (Sl. list CG 12/2018), art. 38: finalidades da residência temporária e residência de 9 meses para procurar emprego após estudos ou pesquisa"],\
"Изменения Закона Черногории об иностранцах (Sl. list CG 3/2026), ст. 18 и 60a: виза D и ВНЖ цифрового кочевника":["Alterações da Lei de Estrangeiros de Montenegro (Sl. list CG 3/2026), arts. 18 e 60a: visto D e residência de nômade digital"],\
"МВД Германии: пороги зарплаты EU Blue Card на {year} год":["Ministério do Interior da Alemanha: pisos salariais da EU Blue Card para ",["year"]],\
"МИД Армении: граждане России въезжают без визы по всем видам паспортов":["Ministério das Relações Exteriores da Armênia: cidadãos russos entram sem visto com qualquer tipo de passaporte"],\
"МИД Армении: при безвизовом режиме — не более 180 дней в году":["MRE da Armênia: no regime sem visto, no máximo 180 dias por ano"],\
"МИД Грузии: граждане России въезжают без визы и пребывают 1 год (постановление № 255)":["Ministério das Relações Exteriores da Geórgia: cidadãos russos entram sem visto e ficam 1 ano (decreto n.º 255)"],\
"МИД Казахстана: виза Neo Nomad (B12-1) для удалённой работы, доход от $3 000 в месяц":["MRE do Cazaquistão: visto Neo Nomad (B12-1) para trabalho remoto, renda a partir de US$ 3.000 por mês"],\
"МИД ОАЭ: перечень стран с безвизовым въездом":["MRE dos EAU: lista de países com entrada sem visto"],\
"Официальный портал ОАЭ: виза для поиска работы и критерии образования/квалификации":["Portal oficial dos EAU: visto para procurar emprego e critérios de formação/qualificação"],\
"Официальный портал ОАЭ: оффер, договор, разрешение на работу и рабочая виза":["Portal oficial dos EAU: oferta, contrato, autorização de trabalho e visto de trabalho"],\
"Официальный портал ОАЭ: работа по гостевой или туристической визе запрещена":["Portal oficial dos EAU: é proibido trabalhar com visto de visitante ou turista"],\
"Посольство Германии: средства на проживание для Chancenkarte":["Embaixada da Alemanha: recursos para subsistência com a Chancenkarte"],\
"Постановление Кабмина Узбекистана № 408, приложения 4 и 5: категории виз, IT-виза и безвизовый режим":["Resolução do Gabinete de Ministros do Uzbequistão nº 408, anexos 4 e 5: categorias de visto, visto de TI e isenção de visto"],\
"Правительство Германии: Chancenkarte, условия и баллы":["Governo da Alemanha: Chancenkarte, requisitos e pontos"],\
"Правительство Германии: требования EU Blue Card":["Governo da Alemanha: requisitos da EU Blue Card"],\
"Правительство Сербии: виза D выдаётся под найденную работу":["Governo da Sérvia: o visto D é emitido para um emprego já obtido"],\
"Правительство Сербии: единый ВНЖ и разрешение на работу для иностранцев":["Governo da Sérvia: autorização única de residência e trabalho para estrangeiros"],\
"Правительство Сербии: цифровые кочевники — налоговые льготы без отдельного ВНЖ":["Governo da Sérvia: nômades digitais — benefícios fiscais sem residência específica"],\
"Служба миграции и гражданства Армении, workpermit.am: ВНЖ по работе оформляет работодатель, граждане ЕАЭС освобождены":["Serviço de Migração e Cidadania da Armênia, workpermit.am: o empregador providencia a residência por trabalho; cidadãos da UEE são isentos"],\
"Служба миграции и гражданства Армении: основания временного вида на жительство":["Serviço de Migração e Cidadania da Armênia: bases da residência temporária"],\
"Федеральный закон № 114-ФЗ (ред. от 26.06.2026), статья 25.6: виды обыкновенных виз":["Lei Federal nº 114-FZ (versão de 26.06.2026), artigo 25.6: tipos de vistos comuns"],\
"Федеральный закон № 115-ФЗ (ред. от 26.07.2026), статьи 13 и 13.2: разрешение на работу, патент, ВКС":["Lei Federal nº 115-FZ (versão de 26.07.2026), artigos 13 e 13.2: autorização de trabalho, patente, especialista altamente qualificado"],\
"Безвизовый въезд для вашего гражданства не проверен: уточните на официальном сайте страны.":["A entrada sem visto para a sua nacionalidade não foi verificada: consulte o site oficial do país."],\
"Вы гражданин страны: разрешение на работу не нужно.":["Você tem cidadania do país: não precisa de autorização de trabalho."],\
"Для вашего гражданства проверенного пути на работу нет: правила по остальным путям мы ещё не сверили с официальными источниками.":["Não há caminho de trabalho verificado para a sua nacionalidade: ainda não conferimos as regras dos demais caminhos com fontes oficiais."],\
"Официальные правила не дают иностранцу пути на работу в этой стране по вашим ответам.":["Pelas suas respostas, as regras oficiais não dão a um estrangeiro um caminho para trabalhar neste país."],\
"По вашим ответам есть препятствие.":["Pelas suas respostas, há um obstáculo."],\
"Порог: {amount} в год.":["Mínimo: ",["amount"]," por ano."],\
"Порог: {amount} в месяц.":["Mínimo: ",["amount"]," por mês."],\
"Порог: {amount} на счёте.":["Mínimo: ",["amount"]," em conta."],\
"приложение OpenQareer":["app OpenQareer"],\
"Приложение OpenQareer":["App OpenQareer"],\
"Яндекс Браузер":["Yandex Browser"],\
"важно":["importante"],\
"высокий риск":["risco alto"],\
"Личные данные открыты":["Dados pessoais públicos"],\
"низкий риск":["risco baixo"],\
"Нужно проверить сейчас":["Verificar agora"],\
"полезно":["útil"],\
"Полезные доказательства":["Comprovações úteis"],\
"Расхождения с резюме":["Não confere com seu currículo"],\
"Устаревшие профили":["Perfis desatualizados"],\
"{count, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["count","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"{source} Города: {cities}.":[["source"]," Cidades: ",["cities"],"."],\
"Бразилия":["Brasil"],\
"Вакансии, открытые сейчас в крупных городах: сколько их и сколько из них удалённых.":["Vagas abertas agora nas grandes cidades: quantas são e quantas delas são remotas."],\
"Вакансии, открытые сейчас в крупных городах: сколько их, где они и на какие роли.":["Vagas abertas agora nas grandes cidades: quantas são, onde estão e para quais cargos."],\
"Зарплаты в вакансиях":["Salários nas vagas"],\
"Источник: открытый каталог OpenQareer. Выборка: {sample} с вилкой «от — до», {date}.":["Fonte: catálogo aberto de vagas da OpenQareer. Amostra: ",["sample"]," com faixa salarial, ",["date"],"."],\
"Источник: открытый каталог OpenQareer. Выборка: {sample}, {date}.":["Fonte: catálogo aberto de vagas da OpenQareer. Amostra: ",["sample"],", ",["date"],"."],\
"Медиана вилок {per} до налогов. Половина вилок лежит между {low} и {high}.":["Mediana das faixas salariais ",["per"],", antes dos impostos. Metade das faixas fica entre ",["low"]," e ",["high"],"."],\
"Обновлено {date}":["Atualizado em ",["date"]],\
"открыто в крупных городах на {date}":["abertas nas grandes cidades em ",["date"]],\
"Отчёты о рынке":["Relatórios de mercado"],\
"Посчитать зарплату на руки":["Calcular o salário líquido"],\
"Рынок труда в Бразилии в {year} году":["Mercado de trabalho no Brasil em ",["year"]],\
"Рынок труда в Германии в {year} году":["Mercado de trabalho na Alemanha em ",["year"]],\
"Рынок труда в Испании в {year} году":["Mercado de trabalho na Espanha em ",["year"]],\
"Рынок труда в США и Великобритании в {year} году":["Mercado de trabalho nos EUA e no Reino Unido em ",["year"]],\
"Рынок труда во Франции в {year} году":["Mercado de trabalho na França em ",["year"]],\
"Составить резюме под вакансию":["Adaptar o currículo a uma vaga"],\
"Франция":["França"],\
"Цифры обновляются, загляните через пару минут.":["Os números estão sendo atualizados. Volte em alguns minutos."],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"{lower} – {upper} в год":[["lower"]," – ",["upper"]," por ano"],\
"{role}: зарплата в США в {year} году":[["role"],": salário nos EUA em ",["year"]],\
"Берём вакансии с вилкой за год в долларах. Отдельно считаем медиану нижней и верхней границы. Уровень, где вакансий с вилкой меньше {minimum}, не показываем. Пересчёт каждый день.":["Consideramos as vagas com faixa salarial anual em dólares. Calculamos separadamente a mediana do limite inferior e do superior. Não mostramos níveis com menos de ",["minimum"]," vagas com faixa salarial. Recalculado todos os dias."],\
"Вакансий с вилкой «от — до» пока меньше {minimum}, поэтому медиану не публикуем.":["Por enquanto, menos de ",["minimum"]," vagas informam uma faixa “de – até”, por isso não publicamos a mediana."],\
"Вилки из открытых вакансий: у каждой цифры есть выборка, валюта и дата.":["Faixas salariais de vagas abertas: cada número vem com amostra, moeda e data."],\
"Вопросы на собеседовании по профессии":["Perguntas de entrevista para essa profissão"],\
"Все зарплаты по профессиям и странам":["Todos os salários por profissão e país"],\
"Все уровни":["Todos os níveis"],\
"Выборка: {sample} с вилкой за 90 дней":["Amostra: ",["sample"]," com faixa salarial nos últimos 90 dias"],\
"Где больше всего вакансий в Великобритании?":["Onde há mais vagas no Reino Unido?"],\
"Где больше всего вакансий в Германии?":["Onde há mais vagas na Alemanha?"],\
"Где больше всего вакансий в Испании?":["Onde há mais vagas na Espanha?"],\
"Где больше всего вакансий в США?":["Onde há mais vagas nos EUA?"],\
"Где больше всего вакансий во Франции?":["Onde há mais vagas na França?"],\
"Где искать: города с вакансиями":["Onde procurar: cidades com vagas"],\
"Дата: {date}":["Data: ",["date"]],\
"до налогов. Половина вакансий платит":["brutos. Metade das vagas paga"],\
"Зарплаты":["Salários"],\
"Зарплаты · обновлено {date}":["Salários · atualizado em ",["date"]],\
"Зарплаты в Великобритании в вакансиях":["Salários nas vagas no Reino Unido"],\
"Зарплаты в Германии в вакансиях":["Salários nas vagas na Alemanha"],\
"Зарплаты в Испании в вакансиях":["Salários nas vagas na Espanha"],\
"Зарплаты в США в вакансиях":["Salários nas vagas nos EUA"],\
"Зарплаты во Франции в вакансиях":["Salários nas vagas na França"],\
"Зарплаты по профессиям и странам":["Salários por profissão e país"],\
"Зарплаты по странам · по вакансиям":["Salários por país · segundo as vagas"],\
"Источник: {source}. Выборка: {sample} с вилкой «от — до». Данные на {date}.":["Fonte: ",["source"],". Amostra: ",["sample"]," com faixa “de – até”. Dados de ",["date"],"."],\
"Источник: вакансии открытого каталога OpenQareer, в которых названы США":["Fonte: vagas do catálogo aberto da OpenQareer que mencionam os EUA"],\
"Как считаются эти цифры?":["Como esses números são calculados?"],\
"Какую зарплату предлагают вакансии в Великобритании?":["Que salário as vagas no Reino Unido oferecem?"],\
"Какую зарплату предлагают вакансии в Германии?":["Que salário as vagas na Alemanha oferecem?"],\
"Какую зарплату предлагают вакансии в Испании?":["Que salário as vagas na Espanha oferecem?"],\
"Какую зарплату предлагают вакансии в США?":["Que salário as vagas nos EUA oferecem?"],\
"Какую зарплату предлагают вакансии во Франции?":["Que salário as vagas na França oferecem?"],\
"Коротко:":["Resumo:"],\
"Медиана вилок":["Mediana das faixas anunciadas"],\
"Медиана вилок в вакансиях — {median} {per} до налогов, половина вакансий платит {range}. Выборка: {sample} с вилкой «от — до», {source}, {date}.":["A mediana das faixas anunciadas nas vagas é de ",["median"]," ",["per"]," brutos; metade das vagas paga ",["range"],". Amostra: ",["sample"]," com faixa “de – até”, ",["source"],", ",["date"],"."],\
"Налоги в вакансиях не указаны.":["As vagas não informam se é antes ou depois dos impostos."],\
"Открытый каталог OpenQareer, {date}.":["Catálogo aberto da OpenQareer, ",["date"],"."],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}":["catálogo aberto de vagas da OpenQareer, principais cidades: ",["cities"]],\
"открытый каталог вакансий OpenQareer, крупные города: {cities}; доски: {boards}":["catálogo aberto de vagas da OpenQareer, principais cidades: ",["cities"],"; sites de vagas: ",["boards"]],\
"Сколько зарабатывают в Великобритании по вакансиям в {year} году":["Quanto se ganha no Reino Unido segundo as vagas em ",["year"]],\
"Сколько зарабатывают в Германии по вакансиям в {year} году":["Quanto se ganha na Alemanha segundo as vagas em ",["year"]],\
"Сколько зарабатывают в Испании по вакансиям в {year} году":["Quanto se ganha na Espanha segundo as vagas em ",["year"]],\
"Сколько зарабатывают в США по вакансиям в {year} году":["Quanto se ganha nos EUA segundo as vagas em ",["year"]],\
"Сколько зарабатывают во Франции по вакансиям в {year} году":["Quanto se ganha na França segundo as vagas em ",["year"]],\
"Сколько платят по профессии {role} в США?":["Quanto se paga para ",["role"]," nos EUA?"],\
"Суммы в долларах США за год":["Valores anuais em dólares americanos"],\
"Типичная вилка в вакансиях США по профессии {role}: от {lower} до {upper} в год. {taxes} Выборка: {sample} с вилкой, {date}.":["Faixa típica nas vagas dos EUA para ",["role"],": de ",["lower"]," a ",["upper"]," por ano. ",["taxes"]," Amostra: ",["sample"]," com faixa, ",["date"],"."],\
"Уровень не указан":["Nível não informado"],\
"Частые вопросы о зарплате в Великобритании":["Perguntas frequentes sobre salários no Reino Unido"],\
"Частые вопросы о зарплате в Германии":["Perguntas frequentes sobre salários na Alemanha"],\
"Частые вопросы о зарплате в Испании":["Perguntas frequentes sobre salários na Espanha"],\
"Частые вопросы о зарплате в США":["Perguntas frequentes sobre salários nos EUA"],\
"Частые вопросы о зарплате во Франции":["Perguntas frequentes sobre salários na França"],\
"Это суммы до налогов.":["São valores brutos."],\
"Это суммы на руки.":["São valores líquidos."],\
"В задачах роли — «{quote}». Какой результат здесь ждут в первые месяцы?":["O cargo inclui “",["quote"],"”. Que resultado se espera aqui nos primeiros meses?"],\
"В задачах роли — «{quote}». Расскажите о похожей задаче: что сделали вы и чем она закончилась?":["O cargo inclui “",["quote"],"”. Conte sobre uma tarefa parecida. O que você fez e como terminou?"],\
"В описании вакансии — «{quote}». Какой ваш опыт ближе всего к этому?":["A descrição da vaga diz “",["quote"],"”. Que parte da sua experiência é mais próxima disso?"],\
"В описании вакансии — «{quote}». Что в этом сейчас главное для команды?":["A descrição da vaga diz “",["quote"],"”. O que mais importa para a equipe nisso agora?"],\
"В требованиях — «{quote}». В каких задачах это понадобится в первую очередь?":["Os requisitos mencionam “",["quote"],"”. Quais tarefas vão precisar disso primeiro?"],\
"В требованиях — «{quote}». На каком примере вы покажете этот опыт?":["Os requisitos mencionam “",["quote"],"”. Que exemplo mostra essa experiência?"],\
"{count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} в каталоге":[["count","plural",{"one":["vaga"],"other":["vagas"]}]," no catálogo"],\
"{count, plural, one {источник} few {источника} many {источников} other {источника}}":[["count","plural",{"one":["fonte"],"other":["fontes"]}]],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}}":[["count","plural",{"one":["empresa"],"other":["empresas"]}]],\
"{count, plural, one {новая вакансия за сутки} few {новые вакансии за сутки} many {новых вакансий за сутки} other {новой вакансии за сутки}}":[["count","plural",{"one":["nova vaga nas últimas 24 horas"],"other":["novas vagas nas últimas 24 horas"]}]],\
"активных вакансий":["vagas ativas"],\
"за сутки":["nas últimas 24 horas"],\
"млн":["mi"],\
"Новые вакансии":["Novas vagas"],\
"с сайтов работодателей":["de sites de empregadores"],\
"тыс.":["mil"],\
"комментарий":["comentário"],\
"письмо":["carta"],\
"пост":["post"],\
"Раз в 2 недели":["A cada 2 semanas"],\
"Раз в неделю":["Uma vez por semana"],\
"Нужен аккаунт на {host}":["Você precisa de uma conta no ",["host"]],\
"Нужен вход в hh.ru":["É preciso entrar no hh.ru"],\
"Нужен вход на {host}":["É preciso entrar no ",["host"]],\
"Отправить в LinkedIn":["Enviar pelo LinkedIn"],\
"Отправить в Telegram":["Enviar pelo Telegram"],\
"Отправить на сайте":["Candidatar-se no site"],\
"Отправить письмом":["Enviar por e-mail"],\
"Проверка на сайте":["Verificação no site"],\
"Оценка OpenQareer":["Estimativa do OpenQareer"],\
"Оценка OpenQareer, {date}":["Estimativa do OpenQareer, ",["date"]],\
"до {money}":["até ",["money"]],\
"от {money}":["a partir de ",["money"]],\
"Free навсегда":["Free para sempre"],\
"OpenQareer — на главную":["OpenQareer, início"],\
"site.faq":["Perguntas"],\
"site.legal":["Jurídico"],\
"site.pricing":["Planos"],\
"Telegram-бот":["Bot do Telegram"],\
"Администрирование":["Administração"],\
"Блог":["Blog"],\
"В какую страну переехать":["Para qual país se mudar"],\
"Вакансии с прямых досок компаний без дублей, резюме под каждую вакансию по вашим фактам, отклики и подготовка к офферу.":["Vagas das páginas de carreiras das empresas em uma só lista, um currículo para cada vaga feito com os seus dados, candidaturas e treino de entrevistas."],\
"Войти":["Entrar"],\
"Вопросы и ответы":["Perguntas e respostas"],\
"Все вакансии":["Todas as vagas"],\
"Дисклеймер":["Aviso de responsabilidade (em inglês)"],\
"Для Mac":["Para Mac"],\
"Для Windows":["Para Windows"],\
"Инструменты":["Ferramentas"],\
"Как это работает":["Como funciona"],\
"Калькулятор зарплаты на руки":["Calculadora de salário líquido"],\
"Каталог вакансий":["Vagas de emprego"],\
"Конструктор резюме":["Criador de currículo"],\
"Материалы для кандидата":["Guias para candidatos"],\
"Меню разделов":["Menu"],\
"Настройки cookie":["Configurações de cookies"],\
"О проекте":["Sobre"],\
"Открыть кабинет":["Abrir minha área"],\
"Персональные данные":["Privacidade (em inglês)"],\
"Поддержка":["Suporte"],\
"Помощь":["Ajuda"],\
"Приложение для Mac":["App para Mac"],\
"Приложение для Windows":["App para Windows"],\
"Разделы":["Seções"],\
"резюме, должности и вакансии со всего рынка":["currículo, cargos e vagas de todo o mercado"],\
"Скачать":["Baixar"],\
"Согласие":["Consentimento (em inglês)"],\
"Соглашение":["Termos (em inglês)"],\
"Список инструментов":["Lista de ferramentas"],\
"Ссылки для скачивания":["Links para download"],\
"Тарифы и что в них входит →":["Planos e o que incluem →"],\
"до {value}":["até ",["value"]],\
"от {value}":["a partir de ",["value"]],\
"Число":["Número"],\
"шаг {value}":["passo ",["value"]],\
"Деньги":["Salário"],\
"Другое":["Outro"],\
"Не ответили":["Sem resposta"],\
"Опыт":["Experiência"],\
"Уровень":["Nível"],\
"Азия и Океания":["Ásia e Oceania"],\
"Америка":["Américas"],\
"Ближний Восток":["Oriente Médio"],\
"Европа":["Europa"],\
"Евросоюз":["União Europeia"],\
"Латинская Америка":["América Latina"],\
"Северная Америка":["América do Norte"],\
"СНГ":["CEI"],\
"Удалённо из любой страны":["Remoto de qualquer país"],\
"Удалённо, {place}":["Remoto, ",["place"]],\
"Удалённо, только {place}":["Remoto, somente ",["place"]],\
"Удалённо: {shown}":["Remoto: ",["shown"]],\
"Удалённо: {shown} и ещё {hidden}":["Remoto: ",["shown"]," e mais ",["hidden"]],\
"Все {count} слов из требований есть в резюме.":["Todas as ",["count"]," palavras dos requisitos estão no currículo."],\
"Вставьте ссылку или текст вакансии — покажем, каких слов из требований нет в резюме.":["Cole o link ou o texto da vaga e mostramos quais palavras dos requisitos faltam no currículo."],\
"Даты":["Datas"],\
"Добавьте опыт с месяцем и годом начала и окончания.":["Adicione experiência com mês e ano de início e fim."],\
"Есть {present} из {total}. Нет: {list}.":["Há ",["present"]," de ",["total"],". Faltam: ",["list"],"."],\
"заголовок":["título"],\
"Ключевые слова":["Palavras-chave"],\
"место работы":["emprego"],\
"навыки":["habilidades"],\
"Не хватает разделов: {list}.":["Faltam seções: ",["list"],"."],\
"Нет месяца и года (ММ.ГГГГ): {list}.":["Falta mês e ano (MM/AAAA): ",["list"],"."],\
"образование":["formação"],\
"Одна колонка, без таблиц и картинок с текстом.":["Uma coluna, sem tabelas nem imagens com texto."],\
"опыт":["experiência"],\
"Разделы читаются системой: заголовок, опыт, образование, навыки.":["O sistema lê as seções: título, experiência, formação, habilidades."],\
"Структура":["Estrutura"],\
"У каждого места работы есть месяц и год начала и окончания.":["Cada cargo tem mês e ano de início e fim."],\
"Компактный":["Compacto"],\
"Современный":["Moderno"],\
"Строгий":["Clássico"],\
"I налоговый класс, без церковного налога, медстраховка со средней надбавкой 2,9 %, без детей.":["Classe fiscal I, sem imposto de igreja, seguro saúde com o adicional médio de 2,9%, sem filhos."],\
"Август":["agosto"],\
"Англия, Уэльс и Северная Ирландия (2026–27), National Insurance категории A.":["Inglaterra, País de Gales e Irlanda do Norte (2026–27), National Insurance categoria A."],\
"Апрель":["abril"],\
"Без вычетов на детей, ФСЗН 1 % в пределах лимита по Белстату.":["Sem deduções por filhos, 1% ao fundo de proteção social dentro do limite do Belstat."],\
"Без накопительной пенсии.":["Sem previdência capitalizada."],\
"Без статуса cadre и дополнительной медстраховки, один налоговый пай. Налог на высокие доходы (CEHR) не учтён.":["Sem status de cadre e sem plano de saúde complementar, uma parte fiscal. O imposto sobre altas rendas (CEHR) não está incluído."],\
"ВНЖ по работе: подоходный налог, накопительная пенсия и военный взнос.":["Residência para trabalho: imposto de renda, previdência capitalizada e contribuição militar."],\
"Декабрь":["dezembro"],\
"Иностранный работник: подоходного налога и обязательных взносов нет.":["Trabalhador estrangeiro: sem imposto de renda nem contribuições obrigatórias."],\
"Июль":["julho"],\
"Июнь":["junho"],\
"Май":["maio"],\
"Март":["março"],\
"Наёмный работник: SGK, страхование от безработицы и гербовый сбор.":["Empregado: SGK, seguro-desemprego e imposto do selo."],\
"Налоговый резидент РФ, без вычетов.":["Residente fiscal na Rússia, sem deduções."],\
"Налоговый резидент: ОПВ, ОСМС и базовый вычет 30 МРП в месяц.":["Residente fiscal: contribuições de previdência e saúde e dedução básica de 30 índices de cálculo por mês."],\
"Налоговый резидент: ставка 12 %, пенсионный взнос включён в налог.":["Residente fiscal: alíquota de 12%, contribuição previdenciária incluída no imposto."],\
"Ноябрь":["novembro"],\
"Октябрь":["outubro"],\
"Подгорица, надбавка к налогу 15 %, предел пенсионного взноса за 2025 г.":["Podgorica, adicional de imposto de 15%, teto da contribuição previdenciária de 2025"],\
"Постоянный договор, без детей, 12 выплат в год; региональная часть налога взята по одной условной шкале.":["Contrato por prazo indeterminado, sem filhos, 12 pagamentos por ano; a parte regional do imposto usa uma tabela presumida."],\
"Сентябрь":["setembro"],\
"Соцстрахование вычтено из базы, GeSY не вычитается, без индивидуальных вычетов.":["A previdência é deduzida da base; a GeSY não; sem deduções individuais."],\
"Только федеральный налог и FICA, налог штата не учтён. Одинокий работник, стандартный вычет.":["Só imposto federal e FICA, sem o imposto estadual. Empregado solteiro, dedução padrão."],\
"Трудовой договор (CLT), без иждивенцев и тринадцатой зарплаты.":["Contrato CLT, sem dependentes e sem 13º salário."],\
"Февраль":["fevereiro"],\
"Штатный работник, без годового налога на высокий доход.":["Empregado, sem o imposto anual sobre alta renda."],\
"Январь":["janeiro"],\
"Чтобы найти, кто ведёт вакансию, включите режим «Вы в поиске»: мы будем искать контакты нанимающих по вашим вакансиям.":["Para descobrir quem cuida de uma vaga, ative “Em busca de emprego”: vamos procurar os contatos de quem contrata para as suas vagas."],\
"Bundesgesundheitsministerium: средняя дополнительная ставка и предел 2026":["Bundesgesundheitsministerium: taxa adicional média e teto de 2026"],\
"Bundesregierung: страховые пределы 2026; Arbeitnehmeranteil по ставке 2,6%":["Bundesregierung: tetos de contribuição de 2026; parte do empregado a 2,6%"],\
"Deutsche Rentenversicherung: взносы в социальное страхование 2026":["Deutsche Rentenversicherung: contribuições para a previdência 2026"],\
"Deutsche Rentenversicherung: значения пенсионного страхования 2026":["Deutsche Rentenversicherung: valores do seguro de aposentadoria 2026"],\
"Deutsche Rentenversicherung: надбавка для бездетных работников":["Deutsche Rentenversicherung: adicional para quem não tem filhos"],\
"Einkommensteuergesetz, § 32a: тариф налога на доходы за 2026 год":["Einkommensteuergesetz, § 32a: tabela do imposto de renda de 2026"],\
"Pension and Disability Insurance Fund: максимальная база взноса 2026 года":["Fundo de seguro de aposentadoria e invalidez: base máxima de contribuição de 2026"],\
"Pension Fund of Georgia: размер взноса участника":["Fundo de Pensão da Geórgia: alíquota de contribuição do participante"],\
"Social Insurance Services: максимум страхуемого заработка за 2026 год":["Social Insurance Services: remuneração máxima segurável de 2026"],\
"Tax Administration: необлагаемая часть зарплаты с 1 января 2026 года":["Administração tributária: parcela isenta do salário a partir de 1º de janeiro de 2026"],\
"Tax Administration: ставки взносов и минимальная база за 2026 год":["Administração tributária: alíquotas de contribuição e base mínima de 2026"],\
"Tax Department: взносы GeSY и максимальный доход €180 000":["Departamento de Impostos: contribuições GeSY e renda máxima de € 180.000"],\
"Tax Department: налоговые шкалы физических лиц с 2026 года":["Departamento de Impostos: faixas do imposto de renda de pessoas físicas a partir de 2026"],\
"Закон о взносах на обязательное социальное страхование, статья 44":["Lei de contribuições obrigatórias à seguridade social, artigo 44"],\
"Налоговый кодекс Грузии, статья 81: ставка подоходного налога":["Código Tributário da Geórgia, artigo 81: alíquota do imposto de renda"],\
"Официальный портал ОАЭ: подоходный налог с физических лиц не взимается":["Portal oficial dos EAU: não há imposto de renda de pessoa física"],\
"ФНС России: ставки НДФЛ по основной налоговой базе в 2026 году":["Serviço Federal de Impostos da Rússia: alíquotas do imposto de renda sobre a base principal em 2026"],\
"GİB: тариф подоходного налога 2026, шкала для зарплаты":["GİB: tabela do imposto de renda 2026, escala para salários"],\
"GOV.UK: пороги и ставки National Insurance для работодателей 2026–27":["GOV.UK: limites e alíquotas do National Insurance para empregadores 2026–27"],\
"GOV.UK: ставки и необлагаемый минимум подоходного налога 2026–27":["GOV.UK: alíquotas do imposto de renda e faixa de isenção 2026–27"],\
"SGK: минимальная и максимальная база взносов на 2026 год":["SGK: base mínima e máxima de contribuição de 2026"],\
"БелТА со ссылкой на Белстат: средняя зарплата в августе 2026 года 3 135,9 рубля (потолок взноса — пять средних зарплат)":["BelTA com base no Belstat: salário médio em agosto de 2026 de 3.135,9 rublos (o teto de contribuição é de cinco salários médios)"],\
"Главный город Подгорица: решение о надбавке к подоходному налогу, ставка 15% (Sl. list CG — opštinski propisi 31/2019)":["Capital Podgorica: decisão sobre o adicional do imposto de renda, alíquota de 15% (Sl. list CG — opštinski propisi 31/2019)"],\
"Закон Армении о возмещении вреда военнослужащим, ст. 11–12: дрошманишаин вчар":["Lei da Armênia sobre indenização a militares, arts. 11–12: contribuição militar"],\
"Закон Армении о накопительных пенсиях, ст. 5–6: социальный платёж":["Lei da Armênia sobre previdência capitalizada, arts. 5–6: pagamento social"],\
"Закон Беларуси о взносах в ФСЗН, ст. 5: 1% работающего гражданина":["Lei de Belarus sobre contribuições ao fundo de proteção social, art. 5: 1% do trabalhador"],\
"Закон РК об обязательном социальном медицинском страховании, ст. 28: взнос работника и предел дохода":["Lei do Cazaquistão sobre o seguro social de saúde obrigatório, art. 28: contribuição do trabalhador e teto de renda"],\
"Закон Турции о гербовом сборе № 488: ставка 7,59‰ на зарплату и освобождение минимальной зарплаты":["Lei turca do selo nº 488: 7,59‰ sobre o salário, salário mínimo isento"],\
"Закон Черногории о взносах, ст. 18: взнос работника на страхование от безработицы 0,5%":["Lei de contribuições de Montenegro, art. 18: 0,5% de seguro-desemprego do trabalhador"],\
"Министерство финансов Черногории: наибольшая годовая база пенсионного взноса 75 453 € (за 2025 год, за 2026 год ещё не опубликована)":["Ministério das Finanças de Montenegro: base anual máxima de contribuição previdenciária de € 75.453 (de 2025; a de 2026 ainda não foi publicada)"],\
"Налоговый кодекс Армении, ст. 150: ставка подоходного налога":["Código Tributário da Armênia, art. 150: alíquota do imposto de renda"],\
"Налоговый кодекс Беларуси (Особенная часть), ст. 209 и 214: вычет и ставки подоходного налога":["Código Tributário de Belarus (parte especial), arts. 209 e 214: dedução e alíquotas do imposto de renda"],\
"Налоговый кодекс РК, ст. 363, 402, 403: ставки ИПН и вычеты":["Código Tributário do Cazaquistão, arts. 363, 402 e 403: alíquotas e deduções do imposto de renda"],\
"Налоговый кодекс Узбекистана, ст. 381 и 385: ставка 12% и пенсионный взнос из налога":["Código Tributário do Uzbequistão, arts. 381 e 385: alíquota de 12% e contribuição previdenciária retirada do imposto"],\
"Службени лист Черногории 160/2025: ставки налога на доход с 1 января 2026 года":["Diário Oficial de Montenegro 160/2025: alíquotas do imposto de renda a partir de 1º de janeiro de 2026"],\
"Службени лист Черногории 94/2024: пенсионный взнос работника 10%":["Diário Oficial de Montenegro 94/2024: contribuição previdenciária do trabalhador de 10%"],\
"Социальный кодекс РК, ст. 249: ставка и предел обязательных пенсионных взносов":["Código Social do Cazaquistão, art. 249: alíquota e teto das contribuições previdenciárias obrigatórias"],\
"BOE, Ley 35/2006: налог на доходы физических лиц (IRPF)":["BOE, Ley 35/2006: imposto de renda das pessoas físicas (IRPF)"],\
"BOE, Orden PJC/297/2026: взносы в социальное страхование 2026 года":["BOE, Orden PJC/297/2026: contribuições à seguridade social de 2026"],\
"BOE, Real Decreto-ley 5/2026: вычет при низкой зарплате в 2026 году":["BOE, Real Decreto-ley 5/2026: dedução para salários baixos em 2026"],\
"INSS: таблица взносов работника 2026 года":["INSS: tabela de contribuição do empregado de 2026"],\
"IRS, Publication 505: ставки и стандартный вычет 2026 года":["IRS, Publication 505: alíquotas e dedução padrão de 2026"],\
"IRS, Tax Topic 560: дополнительный взнос Medicare":["IRS, Tax Topic 560: contribuição adicional ao Medicare"],\
"IRS, Tax Topic 751: взносы Social Security и Medicare":["IRS, Tax Topic 751: contribuições ao Social Security e ao Medicare"],\
"Planalto, Lei 15.270/2025: уменьшение налога на доходы":["Planalto, Lei 15.270/2025: redução do imposto de renda"],\
"Receita Federal: таблицы налога на доходы 2026 года":["Receita Federal: tabelas do imposto de renda de 2026"],\
"Service-public.fr: décote и порог взимания налога":["Service-public.fr: décote e limite de cobrança do imposto"],\
"Service-public.fr: взносы из зарплаты в частном секторе":["Service-public.fr: contribuições sobre o salário no setor privado"],\
"Service-public.fr: вычет 10 % профессиональных расходов":["Service-public.fr: dedução de 10 % de despesas profissionais"],\
"Service-public.fr: шкала налога на доходы 2026 года за 2025 год":["Service-public.fr: tabela do imposto de renda de 2026 sobre a renda de 2025"],\
"Больше цифр":["Mais números"],\
"Короче":["Mais curto"],\
"Официальнее":["Mais formal"],\
"Теплее":["Mais caloroso"],\
"Алматы":["Almaty"],\
"Амстердам":["Amsterdã"],\
"Бангкок":["Bangkok"],\
"Берлин":["Berlim"],\
"Владивосток":["Vladivostok"],\
"Дубай":["Dubai"],\
"Екатеринбург":["Ecaterimburgo"],\
"Ереван":["Erevã"],\
"Иркутск":["Irkutsk"],\
"Каир":["Cairo"],\
"Калининград":["Kaliningrado"],\
"Киев":["Kiev"],\
"Красноярск":["Krasnoiarsk"],\
"Лиссабон":["Lisboa"],\
"Лондон":["Londres"],\
"Лос-Анджелес":["Los Angeles"],\
"Минск":["Minsk"],\
"Москва":["Moscou"],\
"Новосибирск":["Novosibirsk"],\
"Нью-Йорк":["Nova York"],\
"Самара":["Samara"],\
"Стамбул":["Istambul"],\
"Ташкент":["Tashkent"],\
"Тбилиси":["Tbilisi"],\
"RSS-лента":["Feed RSS"],\
"Telegram-каналы":["Canais do Telegram"],\
"Открытый API":["API aberta"],\
"Страница вакансий":["Página de carreiras"],\
"ТрудВсем":["TrudVsem"],\
"гибрид":["híbrido"],\
"на месте":["presencial"],\
"удалённо":["remoto"],\
"Подпись обновления не прошла проверку. Установка отменена.":["Não foi possível verificar a assinatura da atualização. A instalação foi cancelada."],\
"Есть несохранённый текст":["Há texto não salvo"],\
"Загрузка прервалась. Работа продолжается на текущей версии, ничего не потеряно.":["O download foi interrompido. Você pode continuar usando a versão atual, e nada foi perdido."],\
"Новое":["Novo"],\
"Перезапустить не получилось":["Não foi possível reiniciar"],\
"Сервис вернул ответ неожиданной формы. Повторите запрос.":["Recebemos uma resposta inesperada. Tente de novo."],\
"Напомнить компании {company} про ответ":["Perguntar à ",["company"]," sobre uma resposta"],\
"Напомнить компании про ответ":["Perguntar à empresa sobre uma resposta"],\
"К содержанию":["Ir para o conteúdo"],\
"Автоотклики и публикации по расписанию остановятся сразу.":["A candidatura automática e as publicações agendadas serão interrompidas imediatamente."],\
"Аккаунт":["Conta"],\
"Аккаунт не удалён":["A conta não foi excluída"],\
"Аккаунт удалится {deadline}":["Sua conta será excluída em ",["deadline"]],\
"Вернуть аккаунт до конца срока: {address}.":["Para restaurar sua conta antes disso, escreva para ",["address"],"."],\
"Вход закроется сразу, на всех устройствах.":["Você será desconectado imediatamente em todos os dispositivos."],\
"Вход закрыт. Вернуть: {address}":["O acesso está fechado. Para restaurar: ",["address"]],\
"Выйти":["Sair"],\
"Данные сотрутся через 30 дней":["Seus dados serão apagados em 30 dias"],\
"Оставить":["Manter"],\
"Профиль, отклики и дневник сотрутся через 30 дней.":["Seu perfil, suas candidaturas e seu diário serão apagados em 30 dias."],\
"Удаление аккаунта":["Exclusão da conta"],\
"Удалить аккаунт":["Excluir conta"],\
"Удалить аккаунт?":["Excluir conta?"],\
"Выйти из аккаунта":["Sair da conta"],\
"Выйти не получилось":["Não foi possível sair"],\
"Подключения":["Contas conectadas"],\
"Подписка и оплата":["Assinatura e pagamento"],\
"Приложение":["App"],\
"Разделы аккаунта":["Seções da conta"],\
"Согласия и данные":["Consentimentos e dados"],\
"Уведомления":["Notificações"],\
"app.theme":["Tema"],\
"Валюта зарплат":["Moeda do salário"],\
"Другой часовой пояс":["Outro fuso horário"],\
"Интерфейс":["Interface"],\
"Как в системе":["Igual ao sistema"],\
"Не загрузилось":["Não carregou"],\
"Не сохранилось":["Não salvo"],\
"Русский":["Russo"],\
"Светлая":["Claro"],\
"Тёмная":["Escuro"],\
"Часовой пояс":["Fuso horário"],\
"Язык":["Idioma"],\
"Версия {next} установится при перезапуске":["A versão ",["next"]," será instalada quando você reiniciar"],\
"Версия {version}":["Versão ",["version"]],\
"Есть версия {next}":["A versão ",["next"]," está disponível"],\
"Загружаем версию {next} · {percent} %":["Baixando a versão ",["next"]," · ",["percent"],"%"],\
"Не удалось проверить обновления":["Não foi possível verificar atualizações"],\
"Обновить":["Atualizar"],\
"Обновление не установилось":["A atualização não foi instalada"],\
"Перезапустить":["Reiniciar"],\
"Проверить обновления":["Verificar atualizações"],\
"У вас последняя версия":["Você está na versão mais recente"],\
"{line}. Включить снова можно только новой оплатой.":[["line"],". Para ativá-la de novo, você precisará fazer um novo pagamento."],\
"Автопродление":["Renovação automática"],\
"Выбрать тариф":["Escolher um plano"],\
"Живой консультант":["Consultor humano"],\
"Не отключилось":["Não foi possível desconectar"],\
"Отключить":["Desativar"],\
"Отключить автопродление":["Desativar a renovação automática"],\
"Отключить автопродление?":["Desativar a renovação automática?"],\
"Платежей нет":["Nenhum pagamento"],\
"Платежи и чеки":["Pagamentos e recibos"],\
"Платежи не загрузились":["Os pagamentos não carregaram"],\
"Подписка":["Assinatura"],\
"Продлить":["Renovar"],\
"Раздел не загрузился":["Esta seção não carregou"],\
"Сменить тариф":["Mudar de plano"],\
"Чек":["Recibo"],\
"Чек: {line}":["Recibo: ",["line"]],\
"plan.activated":[["name"]," está ativo"],\
"Банк отклонил платёж":["O banco recusou o pagamento"],\
"Деньги не списаны.":["Você não foi cobrado."],\
"Оплата ещё не пришла":["O pagamento ainda não chegou"],\
"Оплачивая, вы принимаете <a>пользовательское соглашение</a>":["Ao pagar, você aceita os <a>termos de uso</a>"],\
"Остаться на {name}":["Continuar no ",["name"]],\
"Открыть":["Abrir"],\
"Открыть страницу оплаты":["Abrir a página de pagamento"],\
"Перейти к оплате":["Continuar para o pagamento"],\
"Перейти к оплате {name}":["Continuar para o pagamento de ",["name"]],\
"Переход к оплате":["Pagamento"],\
"Проверить оплату":["Verificar pagamento"],\
"Проверить оплату не получилось":["Não foi possível verificar o pagamento"],\
"Сначала подтвердите почту":["Confirme primeiro seu e-mail"],\
"Согласен на автоматическое списание {price} раз в месяц. Отключить можно в любой момент в разделе «Подписка и оплата».":["Concordo em ser cobrado automaticamente ",["price"]," uma vez por mês. Posso desativar isso a qualquer momento em “Assinatura e pagamento”."],\
"Сумма":["Valor"],\
"Счёт не создался":["A fatura não foi criada"],\
"Импортировать данные из профиля":["Importar dados do perfil"],\
"Импортировать данные из резюме":["Importar dados do currículo"],\
"connection.disconnect":["Desconectar"],\
"вход истёк":["login expirado"],\
"данные загружены":["dados importados"],\
"не подключено":["não conectado"],\
"не подтверждена":["não confirmado"],\
"Обновить сейчас":["Atualizar agora"],\
"Отключить {name}":["Desconectar ",["name"]],\
"Отключить {name}?":["Desconectar ",["name"],"?"],\
"подключён":["conectado"],\
"подключено":["conectado"],\
"Подключить":["Conectar"],\
"подтверждена":["confirmado"],\
"Почта":["E-mail"],\
"Сменить резюме":["Trocar de currículo"],\
"{name}: отключено":[["name"],": desconectado"],\
"вход выполнен":["conectado"],\
"Ещё действия: {name}":["Mais ações: ",["name"]],\
"На hh.ru у вас нет резюме":["Você não tem currículo no hh.ru"],\
"Подключения не загрузились":["As contas conectadas não carregaram"],\
"Подключено {connected} из {total}":[["connected"]," de ",["total"]," conectadas"],\
"Подключить {name}":["Conectar ",["name"]],\
"Подключить Telegram":["Conectar o Telegram"],\
"Автоотклики и публикации в LinkedIn":["Candidatura automática e posts no LinkedIn"],\
"Ваши данные":["Seus dados"],\
"Возобновить":["Retomar"],\
"Выгрузка готовится":["Preparando sua exportação"],\
"Выгрузка данных":["Exportação de dados"],\
"Выгрузка не получилась":["A exportação falhou"],\
"Действия от вашего имени":["Ações em seu nome"],\
"На что вы дали согласие":["O que você autorizou"],\
"Настроить":["Configurar"],\
"Настроить автоотклики":["Configurar a candidatura automática"],\
"Остановить всё":["Parar tudo"],\
"Остановить всё?":["Parar tudo?"],\
"Остановить не получилось":["Não foi possível parar"],\
"Остановятся автоотклики на hh.ru и публикации в LinkedIn.":["Isso interrompe a candidatura automática no hh.ru e as publicações no LinkedIn."],\
"Остановятся публикации в LinkedIn.":["Isso interrompe as publicações no LinkedIn."],\
"Отмена":["Cancelar"],\
"Отозвать":["Revogar"],\
"Скачать ещё раз":["Baixar de novo"],\
"Скачать мои данные":["Baixar meus dados"],\
"Согласие не отозвано":["O consentimento não foi revogado"],\
"Файл JSON":["Arquivo JSON"],\
"Файл JSON со всеми данными профиля, откликов и дневника":["Um arquivo JSON com todos os dados do seu perfil, das candidaturas e do diário"],\
"Файл сохранён":["Arquivo salvo"],\
"Файл сохранён: {file}":["Arquivo salvo: ",["file"]],\
"Как присылать":["Envio"],\
"Как часто":["Frequência"],\
"На заблокированном экране и в письме будет «Ответ работодателя».":["A tela de bloqueio e o e-mail dirão “Resposta do empregador”."],\
"Настройка не сохранилась":["A configuração não foi salva"],\
"Настройки не загрузились":["As configurações não carregaram"],\
"Не показывать название компании":["Ocultar o nome da empresa"],\
"Раз в день":["Uma vez por dia"],\
"Сразу":["Imediatamente"],\
"Что увидят вместо названия":["O que aparece no lugar do nome"],\
"Запуск при входе в систему":["Abrir ao iniciar o sistema"],\
"Значок в области уведомлений":["Ícone na área de notificações"],\
"Значок в строке меню":["Ícone na barra de menus"],\
"Обновления":["Atualizações"],\
"Обновлять автоматически":["Atualizar automaticamente"],\
"Работа приложения":["Comportamento do app"],\
"Не сейчас":["Agora não"],\
"Поручаю":["Autorizo"],\
"Поручение":["Autorização"],\
"Само ответит о контактах, опыте и языках. О деньгах, переезде и остальном спросит вас":["Responde sozinho sobre contatos, experiência e idiomas. Sobre dinheiro, mudança e o restante, pergunta a você"],\
"Изменилось, подтвердите заново":["Mudou, confirme de novo"],\
"Не подтверждено для автооткликов":["Não confirmado para a candidatura automática"],\
"Подтвердить для автооткликов":["Confirmar para a candidatura automática"],\
"Подтверждено для автооткликов":["Confirmado para a candidatura automática"],\
"Показать текст":["Mostrar texto"],\
"Резюме не прочиталось":["Não foi possível ler o currículo"],\
"Резюме не сохранилось":["O currículo não foi salvo"],\
"Скрыть текст":["Ocultar texto"],\
"Снять подтверждение":["Retirar a confirmação"],\
"Читаем резюме на hh.ru…":["Lendo seu currículo do hh.ru…"],\
"Подключить hh.ru":["Conectar o hh.ru"],\
"hh.ru не открывается из вашей сети. Смените сеть или загрузите PDF-резюме.":["O hh.ru não abre a partir da sua rede. Troque de rede ou envie seu currículo em PDF."],\
"Войдите в hh.ru в отдельном окне. Веб-версия не может прочитать страницу и не обновит резюме.":["Entre no hh.ru em uma janela separada. A versão web não consegue ler essa página, então seu currículo não será atualizado."],\
"Вход в hh.ru":["Login no hh.ru"],\
"Окно входа не найдено. Нажмите «Отмена» и подключитесь снова.":["Não foi possível encontrar a janela de login. Selecione “Cancelar” e conecte de novo."],\
"Показать окно":["Mostrar janela"],\
"hh.ru просит пройти проверку":["O hh.ru está pedindo que você faça uma verificação"],\
"Войти в hh.ru":["Entrar no hh.ru"],\
"Выбрать резюме":["Escolher currículo"],\
"Какое резюме hh.ru взять":["Qual currículo do hh.ru usar"],\
"Нужен вход в LinkedIn":["Entre primeiro no LinkedIn"],\
"Открыть окно":["Abrir janela"],\
"Открыть окно hh.ru":["Abrir a janela do hh.ru"],\
"Профиль из hh.ru не обновился":["O perfil do hh.ru não foi atualizado"],\
"Профиль из LinkedIn не обновился":["O perfil do LinkedIn não foi atualizado"],\
"Профиль обновлён из hh.ru":["Perfil atualizado a partir do hh.ru"],\
"Резюме hh.ru не прочитались":["Não foi possível ler seus currículos do hh.ru"],\
"Резюме для откликов: {title}":["Currículo para candidaturas: ",["title"]],\
"Резюме на hh.ru":["Currículos no hh.ru"],\
"Скрыто на hh.ru":["Oculto no hh.ru"],\
"Читаем профиль в LinkedIn…":["Lendo seu perfil do LinkedIn…"],\
"Заявка не отправилась":["Não foi possível enviar sua solicitação"],\
"Заявка отправлена":["Solicitação enviada"],\
"Оставить заявку":["Enviar uma solicitação"],\
"{label}: Telegram — подключить Telegram":[["label"],": conectar o Telegram"],\
"Telegram не ответил":["O Telegram não respondeu"],\
"Telegram подключён":["Telegram conectado"],\
"Ждём подтверждения в Telegram":["Aguardando confirmação no Telegram"],\
"Настройки уведомлений":["Configurações de notificações"],\
"Отвязать":["Desvincular"],\
"Открыть бота":["Abrir o bot"],\
"Получить новую":["Obter um novo"],\
"Ссылка устарела":["O link expirou"],\
"Что и куда присылать":["O que enviar e para onde"],\
"включено на этом {device}":["ativado neste ",["device"]],\
"включено на этом устройстве":["ativado neste dispositivo"],\
"Вход по Touch ID / Face ID":["Login com Touch ID / Face ID"],\
"выключено":["desativado"],\
"Добавить":["Adicionar"],\
"Добавить устройство":["Adicionar um dispositivo"],\
"ключей: {count}":["chaves: ",["count"]],\
"Код из приложения-аутентификатора":["Código do seu app autenticador"],\
"Не удалось добавить устройство":["Não foi possível adicionar o dispositivo"],\
"Текущий пароль":["Senha atual"],\
"Платёж не прошёл":["O pagamento falhou"],\
"Дать согласие":["Dar consentimento"],\
"Согласия, выгрузка, удаление":["Consentimentos, exportação, exclusão"],\
"Тема, язык, часовой пояс, валюта":["Tema, idioma, fuso horário, moeda"],\
"Вход":["Login"],\
"Выйти на других устройствах":["Sair nos outros dispositivos"],\
"ждёт кода: {email}":["aguardando o código: ",["email"]],\
"Завершить":["Encerrar"],\
"Завершить сеанс: {device}, {line}":["Encerrar sessão: ",["device"],", ",["line"]],\
"Изменить":["Editar"],\
"Имя":["Nome"],\
"Имя сохранено":["Nome salvo"],\
"Пароль":["Senha"],\
"Пароль изменён":["Senha alterada"],\
"Пароль изменён. Ключи входа удалены — добавьте Touch ID заново":["Senha alterada. Suas chaves de login foram removidas, então adicione o Touch ID de novo"],\
"Почта для входа":["E-mail de login"],\
"Почта и имя":["E-mail e nome"],\
"Почта изменена":["E-mail alterado"],\
"Сеанс не завершился":["Não foi possível encerrar a sessão desse dispositivo"],\
"сейчас · этот сеанс":["agora · esta sessão"],\
"Сменить пароль":["Alterar senha"],\
"Устройства":["Dispositivos"],\
"{note} Отключить в <a>Аккаунте</a>":[["note"]," Desative em <a>Conta</a>"],\
"{price} в месяц":[["price"]," por mês"],\
"ваш":["seu"],\
"Входит в любой тариф":["Incluído em todos os planos"],\
"Перейти на {name}":["Mudar para o ",["name"]],\
"Сравнение тарифов":["Comparar planos"],\
"Ваш тариф":["Seu plano"],\
"Тарифы не загрузились":["Os planos não carregaram"],\
"Включить":["Ativar"],\
"Готово":["Concluir"],\
"Защита не включилась":["Não foi possível ativar"],\
"Ключ для ввода вручную":["Chave para digitar manualmente"],\
"Коды скопированы":["Códigos copiados"],\
"Резервные коды · {count}":["Códigos de backup · ",["count"]],\
"Скопировать ключ":["Copiar chave"],\
"Скопировать коды":["Copiar códigos"],\
"QR-код для приложения-аутентификатора":["QR code para o seu app autenticador"],\
"включена":["ativada"],\
"выключена":["desativada"],\
"Двухфакторная защита":["Autenticação em dois fatores"],\
"Двухфакторная защита · включена":["Autenticação em dois fatores · ativada"],\
"Для входа останется только пароль.":["Você entrará só com a senha."],\
"Защита не отключилась":["Não foi possível desativar"],\
"Коды не обновились":["Os códigos não foram atualizados"],\
"Новые коды":["Novos códigos"],\
"Отключить двухфакторную защиту?":["Desativar a autenticação em dois fatores?"],\
"Отключить защиту":["Desativar a autenticação"],\
"Подключение не началось":["Não foi possível iniciar a conexão"],\
"Показать новые коды":["Mostrar novos códigos"],\
"Резервные коды: осталось {count}":["Códigos de backup restantes: ",["count"]],\
"сборка {sha}":["build ",["sha"]],\
"{applicationsLine} · подключён без оплаты":[["applicationsLine"]," · ativo sem pagamento"],\
"{limit, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} в месяц":[["limit","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," por mês"],\
"{name} действует до {until}":[["name"]," está ativo até ",["until"]],\
"{price} в месяц · до {until}":[["price"]," por mês · até ",["until"]],\
"без лимита":["sem limite"],\
"Больше писем под вакансии и пробные интервью":["Mais cartas personalizadas e entrevistas simuladas"],\
"Вопросы к интервью":["Perguntas de entrevista"],\
"Для активного поиска сразу в нескольких ролях":["Para uma busca ativa em vários cargos ao mesmo tempo"],\
"Месяц с даты оплаты":["Um mês a partir da data do pagamento"],\
"Начало поиска без оплаты":["Comece sua busca de graça"],\
"Отклики без лимита":["Candidaturas sem limite"],\
"Период":["Período"],\
"Подготовка ответов":["Preparação de respostas"],\
"Процент совпадения":["Percentual de compatibilidade"],\
"Работает по всем ролям, больше откликов и тренировок":["Cobre todos os cargos, com mais candidaturas e treinos"],\
"Резюме под вакансию":["Currículo para a vaga"],\
"Следующее списание {next}":["Próxima cobrança ",["next"]],\
"Тариф":["Plano"],\
"{title}: текст согласия":[["title"],": texto do consentimento"],\
"Обновить согласие":["Atualizar consentimento"],\
"Текст согласия":["Texto do consentimento"],\
"«Вы в поиске»":["Em busca de emprego"],\
"автоотклики ждут обновления согласия":["a candidatura automática aguarda a atualização do consentimento"],\
"выключены":["desativadas"],\
"идут":["em andamento"],\
"Каждую просьбу о знакомстве вы подтверждаете сами":["Você mesmo aprova cada pedido de apresentação"],\
"остановлены":["interrompidas"],\
"Отклики":["Candidaturas"],\
"Отозвать согласие на цифровой след?":["Revogar o consentimento sobre presença online?"],\
"Отправлять отклики от вашего имени":["Enviar candidaturas em seu nome"],\
"Подключённый профиль":["Perfil conectado"],\
"Показывать знакомого у вакансии и в «Хочу в компанию»":["Mostrar seus contatos nas vagas e em Empresas-alvo"],\
"Посредник для других кандидатов":["Apresentações para outros candidatos"],\
"Проверять, что данные профиля на площадке не устарели":["Verificar se os dados do seu perfil na plataforma estão atualizados"],\
"Проверять, что о вас видно в открытом доступе":["Verificar o que está visível publicamente sobre você"],\
"публикации идут, автоотклики ждут обновления согласия":["as publicações continuam, a candidatura automática aguarda a atualização do consentimento"],\
"Разрешает искать рекрутеров и тёплые пути":["Nos permite procurar recrutadores e apresentações por contatos"],\
"Связи для рекомендаций":["Contatos para indicações"],\
"Сохранённые проверки и находки удалятся.":["As verificações e os achados salvos serão excluídos."],\
"Цифровой след":["Presença online"],\
"Тарифы":["Planos"],\
"{account} · подключено":[["account"]," · conectado"],\
"{first} и {last} подключены":[["first"]," e ",["last"]," conectados"],\
"{join} и {last}":[["join"]," e ",["last"]],\
"{name} подключён":[["name"]," conectado"],\
"notify.replies":["Respostas"],\
"в Telegram":["no Telegram"],\
"в приложении":["no app"],\
"Вакансии нужных компаний":["Vagas em empresas-alvo"],\
"вчера, {time}":["ontem, ",["time"]],\
"Выключены":["Desativadas"],\
"давно":["há um tempo"],\
"данные загружены, вход не выполнен":["dados importados, sem login"],\
"Другое устройство":["Outro dispositivo"],\
"Итоги недели":["Resumo da semana"],\
"на почту":["por e-mail"],\
"Напоминания":["Lembretes"],\
"Обновлено {when}":["Atualizado ",["when"]],\
"Пароль, двухфакторная защита, {devices, plural, one {# устройство} few {# устройства} many {# устройств} other {# устройства}}":["Senha, autenticação em dois fatores, ",["devices","plural",{"one":["#"," dispositivo"],"other":["#"," dispositivos"]}]],\
"Письмо на одобрение":["Carta para aprovar"],\
"Площадки не подключены":["Nenhuma conta conectada"],\
"Приглашения":["Convites"],\
"Сбой отклика":["Candidatura com falha"],\
"сегодня, {time}":["hoje, ",["time"]],\
"сейчас · эта сессия":["agora · esta sessão"],\
"Устройства · {devices}":["Dispositivos · ",["devices"]],\
"Это устройство":["Este dispositivo"],\
"Имя не сохранилось":["O nome não foi salvo"],\
"Код из письма на {email}":["Código do e-mail enviado para ",["email"]],\
"Код не подошёл":["Esse código não funcionou"],\
"Новая почта":["Novo e-mail"],\
"Новый пароль":["Nova senha"],\
"Пароли не совпадают":["As senhas não coincidem"],\
"Пароль не сохранился":["A senha não foi salva"],\
"Повторите новый пароль":["Repita a nova senha"],\
"Подтвердить почту":["Confirmar e-mail"],\
"Получить код":["Receber um código"],\
"Почта не сохранилась":["O e-mail não foi salvo"],\
"Сохранить имя":["Salvar nome"],\
"Сохранить пароль":["Salvar senha"],\
"10 диалогов":["10 conversas"],\
"15 в месяц":["15 por mês"],\
"150 в месяц":["150 por mês"],\
"2 в месяц":["2 por mês"],\
"3 в месяц":["3 por mês"],\
"3 диалога в месяц":["3 conversas por mês"],\
"30 в месяц":["30 por mês"],\
"40 диалогов":["40 conversas"],\
"plan.included":["incluído"],\
"plan.notIncluded":["não"],\
"Без лимитов на отклики и тренировки":["Candidaturas e treinos de entrevista sem limite"],\
"без ограничений":["sem limite"],\
"Действует до {until}.":["Ativo até ",["until"],"."],\
"Диалогом считается один разговор с консультантом. Он идёт, пока вы не начнёте новый, не смените раздел или не замолчите на полчаса.":["Uma conversa é um diálogo com o coach de IA. Ela dura até você iniciar outra, mudar de seção ou ficar meia hora sem escrever."],\
"Консультант":["Coach de IA"],\
"Находит вакансии по одной роли":["Encontra vagas para um cargo"],\
"Отклик в одно нажатие в приложении для Mac и Windows":["Candidatura com um clique no app para Mac e Windows"],\
"Оценка переезда":["Avaliação de mudança de cidade"],\
"Подбирает по трём ролям, готовит отклики, тренирует интервью":["Seleciona vagas para três cargos, prepara candidaturas e conduz treinos de entrevista"],\
"Подготовка отклика на сайтах работодателей и ATS":["Preparação de candidaturas em sites de empregadores e ATS"],\
"Подключение к LinkedIn и hh.ru":["Importação do LinkedIn"],\
"Продлится {next}, {price}.":["Renova em ",["next"],", ",["price"],"."],\
"Рекомендации по должностям":["Recomendações de cargos"],\
"Сколько откликов на подходящие роли OpenQareer берёт на себя":["Quantas candidaturas a cargos compatíveis o OpenQareer assume"],\
"Тренировки":["Treinos"],\
"Усиление резюме и проверка на ATS":["Melhorias no currículo e verificação de ATS"],\
"Загружаем план адаптации":["Carregando seu plano de integração"],\
"План адаптации не загрузился":["Seu plano de integração não carregou"],\
"Задача":["Tarefa"],\
"Задача не добавилась, попробуйте ещё раз":["Não foi possível adicionar a tarefa. Tente de novo."],\
"Напишите задачу":["Digite uma tarefa"],\
"Например: встреча с командой эксплуатации":["Por exemplo: conhecer a equipe de operações"],\
"Новая задача":["Nova tarefa"],\
"Срок":["Prazo"],\
"Укажите срок":["Informe um prazo"],\
"Компании из откликов":["Empresas às quais você se candidatou"],\
"Не скопировалось — выделите текст вручную":["Não foi possível copiar. Selecione o texto manualmente."],\
"Скопировано":["Copiado"],\
"Скопировать":["Copiar"],\
"Добавьте замеры целей и людей на новом месте":["Adicione medições de metas e pessoas do seu novo emprego"],\
"Не скопировалось. Выделите текст письма вручную":["Não foi possível copiar. Selecione o texto do e-mail manualmente."],\
"Отменить":["Desfazer"],\
"Отметить, что отправили":["Marcar como enviado"],\
"Отметка не сохранилась":["Não foi possível salvar"],\
"Первый месяц":["Primeiro mês"],\
"Письмо отправлено {day}":["E-mail enviado ",["day"]],\
"Письмо скопировано":["Carta copiada"],\
"Попросить встречу":["Pedir uma reunião"],\
"Проверка ИИ-консультанта":["Verificação do coach de IA"],\
"Проверка на 30‑й день":["Verificação do dia 30"],\
"Проверка на 30‑й день: всё по плану":["Verificação do dia 30: tudo dentro do plano"],\
"Проверка на 30‑й день: один сигнал":["Verificação do dia 30: um sinal de alerta"],\
"Проверка не загрузилась":["A verificação não carregou"],\
"Собираем проверку":["Preparando a verificação"],\
"Сохраняем отметку":["Salvando"],\
"Черновик письма руководителю":["Rascunho de e-mail para seu gestor"],\
"Встречи":["Reuniões"],\
"День встречи":["Data da reunião"],\
"Изменить итоги":["Editar anotações"],\
"Итоги встречи":["Anotações da reunião"],\
"Итоги встречи · {day}":["Anotações da reunião · ",["day"]],\
"Итоги не сохранились, попробуйте ещё раз":["Não foi possível salvar suas anotações. Tente de novo."],\
"Как измеряем":["Como é medido"],\
"Карта людей":["Mapa de pessoas"],\
"Например: Ирина Лаврова, директор по технологиям":["Por exemplo: Irene Lavrov, CTO"],\
"Ожидания":["Expectativas"],\
"Первая встреча с руководителем":["Primeira reunião com seu gestor"],\
"Подготовка":["Preparação"],\
"Руководитель":["Gestor"],\
"Сделать цели и KPI":["Definir metas e KPIs"],\
"Сохранить итоги":["Salvar anotações"],\
"Успех к 90-му дню":["Sucesso no dia 90"],\
"Что менять только с согласования":["O que precisa de aprovação"],\
"Что решаю сам":["O que eu decido"],\
"Время":["Hora"],\
"Встреча не сохранилась, попробуйте ещё раз":["Não foi possível salvar a reunião. Tente de novo."],\
"День":["Dia"],\
"Добавить встречу":["Adicionar uma reunião"],\
"Новая встреча":["Nova reunião"],\
"Следующие встречи":["Próximas reuniões"],\
"Убрать":["Remover"],\
"Что":["O quê"],\
"Встреча не назначилась, попробуйте ещё раз":["Não foi possível agendar a reunião. Tente de novo."],\
"Группа":["Grupo"],\
"Ещё {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["count","plural",{"one":["#"," pessoa a mais"],"other":["#"," pessoas a mais"]}]],\
"Как часто встречаться":["Com que frequência se reunir"],\
"Когда":["Quando"],\
"Назначить":["Agendar"],\
"Назначить встречу":["Agendar uma reunião"],\
"Напишите имя или роль":["Digite um nome ou cargo"],\
"Например: ведущий разработчик":["Por exemplo: desenvolvedor líder"],\
"Например: Илья":["Por exemplo: Alex"],\
"Например: цели года":["Por exemplo: metas do ano"],\
"Не сохранилось, попробуйте ещё раз":["Não foi possível salvar. Tente de novo."],\
"Новый человек":["Nova pessoa"],\
"по запросу":["conforme a necessidade"],\
"Последняя встреча":["Última reunião"],\
"раз в 2 недели":["a cada 2 semanas"],\
"раз в месяц":["mensal"],\
"раз в неделю":["semanal"],\
"Роль":["Cargo"],\
"С кем":["Com quem"],\
"Сколько человек":["Quantas pessoas"],\
"Соседние команды":["Outros times"],\
"Сохранить":["Salvar"],\
"Тема":["Assunto"],\
"Удалить":["Excluir"],\
"Удалить с карты? Назначенная встреча уйдёт из плана.":["Remover do mapa? A reunião agendada será removida do seu plano."],\
"Укажите день":["Informe uma data"],\
"Человек на карте":["Pessoa no mapa"],\
"{count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}":[["count","plural",{"one":["#"," cargo"],"other":["#"," cargos"]}]],\
"без встречи":["ainda sem reunião"],\
"Встреча {day} · Перенести":["Reunião ",["day"]," · Reagendar"],\
"Встреча: {nextName} · {day}":["Reunião: ",["nextName"]," · ",["day"]],\
"Добавить человека":["Adicionar uma pessoa"],\
"Изменить: {personName}":["Editar: ",["personName"]],\
"Карта людей: с кем и как часто":["Mapa de pessoas: com quem e com que frequência se reunir"],\
"На карте пока никого":["Ninguém no mapa ainda"],\
"не встречались":["ainda sem reunião"],\
"Перенести":["Reagendar"],\
"Перенести встречу {day}":["Reagendar a reunião de ",["day"]],\
"последняя {day}":["última reunião ",["day"]],\
"Адаптация по шагам":["Etapas da integração"],\
"Готово: {title}":["Concluído: ",["title"]],\
"Добавить задачу":["Adicionar uma tarefa"],\
"Задачи: {title}":["Tarefas: ",["title"]],\
"Запись: {day}":["Registro: ",["day"]],\
"с {day}":["desde ",["day"]],\
"Без переезда":["Sem mudança de cidade"],\
"Был переезд":["Mudou de cidade"],\
"Ответ не сохранился":["A resposta não foi salva"],\
"Открыть релокацию":["Abrir Mudança de cidade"],\
"Переезд ради этой работы":["Mudança de cidade por este emprego"],\
"В профиль: {title}":["Adicionar ao perfil: ",["title"]],\
"Задать цели":["Definir metas"],\
"отстаёт":["atrasada"],\
"Перенесено":["Reagendada"],\
"Целей с замерами за 90 дней нет":["Nenhuma meta medida nestes 90 dias"],\
"Для разговора об итоговой оценке":["Para a sua avaliação final"],\
"Для резюме":["Para o seu currículo"],\
"Итоги 90 дней":["Resultados dos 90 dias"],\
"Итоги не загрузились":["Os resultados não carregaram"],\
"Подготовить разговор":["Preparar a conversa"],\
"Собираем итоги":["Reunindo seus resultados"],\
"Цели на год вперёд":["Metas para o próximo ano"],\
"Что дальше":["O que vem a seguir"],\
"Что дальше в роли":["O que vem a seguir neste cargo"],\
"Добавить в профиль":["Adicionar ao perfil"],\
"Добавить в профиль все подтверждённые":["Adicionar ao perfil todos os confirmados"],\
"Перед добавлением записи проверяются на внутренние данные работодателя; в профиль идёт только то, что вы записали.":["Verificamos se os registros têm dados confidenciais do empregador antes de adicioná-los. Só o que você escreveu vai para o seu perfil."],\
"Проверка записей":["Revisar os detalhes importados"],\
"День выхода":["Data de início"],\
"Куда вы выходите?":["Onde você vai começar?"],\
"Начать план":["Iniciar o plano"],\
"План не создался, попробуйте ещё раз":["Não foi possível criar o plano. Tente de novo."],\
"План первых 90 дней на новом месте":["Seus primeiros 90 dias no novo emprego"],\
"Собрать план":["Montar o plano"],\
"Укажите день выхода":["Informe sua data de início"],\
"Укажите должность":["Informe o cargo"],\
"Укажите компанию":["Informe a empresa"],\
"Что от вас ждут":["O que esperam de você"],\
"Чтобы собрать план, укажите, куда вы выходите":["Para montar o plano, diga onde você vai começar"],\
"Запись {day}":["Registro de ",["day"]],\
"Из записей":["Dos seus registros"],\
"Встреча с руководителем":["Reunião com seu gestor"],\
"Выход {day}":["Começa ",["day"]],\
"Ещё {count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} к HR о роли и испытательном сроке":[["count","plural",{"one":["#"," pergunta a mais"],"other":["#"," perguntas a mais"]}]," para o RH sobre o cargo e o período de experiência"],\
"Ещё {count}":["Mais ",["count"]],\
"Задач в этом шаге нет":["Nenhuma tarefa nesta etapa"],\
"План адаптации":["Plano de integração"],\
"{withoutMeeting} без встречи":[["withoutMeeting"]," ainda sem reunião"],\
"1 сигнал":["1 sinal de alerta"],\
"был переезд":["mudou de cidade"],\
"в работе":["em andamento"],\
"вопросы HR и руководителю, план первой недели":["perguntas para o RH e o gestor, plano da primeira semana"],\
"впереди":["próximo"],\
"Выход завтра":["Você começa amanhã"],\
"готово":["concluído"],\
"День {day} из 90":["Dia ",["day"]," de 90"],\
"День {day} из 90. Цель: {title}":["Dia ",["day"]," de 90. Meta: ",["title"]],\
"До выхода":["Antes de começar"],\
"До выхода {days} дн.":[["days"]," dias para começar"],\
"До выхода: что уточнить и с чем прийти":["Antes de começar: o que perguntar e o que levar"],\
"документы и банк":["papelada e banco"],\
"доступы, знакомство, встречи один на один":["acessos, apresentações, reuniões individuais"],\
"есть сигнал":["sinal de alerta"],\
"Задачи · {tasksDone} из {tasksTotal}":["Tarefas · ",["tasksDone"]," de ",["tasksTotal"]],\
"идёт":["em andamento"],\
"К 30-му дню":["Até o dia 30"],\
"К 60-му дню":["Até o dia 60"],\
"К 90-му дню":["Até o dia 90"],\
"Обустройство":["Acomodação"],\
"Обустройство: документы и банк":["Acomodação: papelada e banco"],\
"ожидания и критерии 90 дней":["expectativas e critérios dos seus 90 dias"],\
"Первые две недели":["Primeiras duas semanas"],\
"Первые две недели: доступы, команда, встречи":["Primeiras duas semanas: acessos, equipe, reuniões"],\
"переезда не было":["sem mudança de cidade"],\
"Проверка на 30-й день":["Check-in de 30 dias"],\
"пройдено":["concluído"],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}; оценивает {reviewer}.":["Decisão sobre o período de experiência (",["months","plural",{"one":["#"," mês"],"other":["#"," meses"]}],"): ",["day"],", avaliação de ",["reviewer"],"."],\
"Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}.":["Decisão sobre o período de experiência (",["months","plural",{"one":["#"," mês"],"other":["#"," meses"]}],"): ",["day"],"."],\
"Решение по испытательному сроку: {day}; оценивает {reviewer}.":["Decisão sobre o período de experiência: ",["day"],", avaliação de ",["reviewer"],"."],\
"Решение по испытательному сроку: {day}.":["Decisão sobre o período de experiência: ",["day"],"."],\
"с кем и как часто встречаться":["com quem e com que frequência se reunir"],\
"Дневник":["Diário"],\
"отклик {day}":["candidatou-se ",["day"]],\
"оффер":["proposta"],\
"Отклик":["Candidatura"],\
"Отклик в {company}":["Candidatura para ",["company"]],\
"Текст вакансии":["Descrição da vaga"],\
"Загружаем отклик":["Carregando sua candidatura"],\
"Загружаем отклик…":["Carregando candidatura…"],\
"Закончились отклики":["Acabaram as candidaturas"],\
"К откликам":["Voltar às candidaturas"],\
"Отклик не загрузился.":["Sua candidatura não carregou."],\
"Открыть: отклик":["Abrir candidatura"],\
"Резюме не собралось.":["Não foi possível montar o currículo."],\
"У этого отклика нет вакансии из подбора: письмо собрать не из чего":["Esta candidatura não está ligada a uma vaga, então não há base para escrever uma carta"],\
"Если работодатель спросит что-то ещё, отклик подождёт вас":["Se o empregador perguntar mais alguma coisa, a candidatura vai esperar por você"],\
"Контакты":["Dados de contato"],\
"Контакты не загрузились":["Os dados de contato não carregaram"],\
"Сайт":["Site"],\
"Согласие на обработку данных":["Consentimento para o tratamento de dados"],\
"Телефон":["Telefone"],\
"Электронная почта":["E-mail"],\
"<b>{answered} из {total}</b> {answered, plural, one {готов} few {готовы} many {готово} other {готовы}}":["<b>",["answered"]," de ",["total"],"</b> ",["answered","plural",{"one":["pronta"],"other":["prontas"]}]],\
"Анкета":["Perguntas"],\
"Анкета отправлена в чат hh.ru":["Respostas enviadas no chat do hh.ru"],\
"В чате hh.ru нет анкеты":["Não há perguntas no chat do hh.ru"],\
"Ваш ответ":["Sua resposta"],\
"Готовность анкеты":["Progresso do formulário"],\
"Загружаем анкету":["Carregando o formulário"],\
"Ответ не отправлен":["Resposta não enviada"],\
"Ответ отправлен":["Resposta enviada"],\
"Ответ работодателю":["Resposta à empresa"],\
"Ответьте работодателю":["Responda à empresa"],\
"Отправить":["Enviar"],\
"Отправить анкету":["Enviar respostas"],\
"Отправка":["Envio"],\
"отправляется":["enviando"],\
"Письмо":["Carta de apresentação"],\
"Работодатель прислал анкету в чат hh.ru":["O empregador enviou perguntas no chat do hh.ru"],\
"Ваш ответ: {text}":["Sua resposta: ",["text"]],\
"Найти вариант":["Encontrar uma opção"],\
"Найти вариант: {text}":["Encontrar uma opção: ",["text"]],\
"Ничего не нашлось":["Nada encontrado"],\
"{host} не принял ответ":[["host"]," não aceitou esta resposta"],\
"<b>{answered} из {total}</b> готовы":["<b>",["answered"]," de ",["total"],"</b> prontas"],\
"Анкета на сайте ↗":["Formulário no site ↗"],\
"Анкета отмечена как отправленная":["Formulário marcado como enviado"],\
"Анкета отправлена":["Formulário enviado"],\
"Вернулись с hh.ru?":["Voltou do hh.ru?"],\
"Вернулись с сайта компании?":["Voltou do site da empresa?"],\
"на обязательные":["às obrigatórias"],\
"Не получилось скопировать":["Não foi possível copiar"],\
"необязательный":["opcional"],\
"нужно ответить":["resposta necessária"],\
"Ответы не сохранились. Повторите.":["Suas respostas não foram salvas. Tente de novo."],\
"Ответы скопированы":["Respostas copiadas"],\
"Ответьте":["Responda"],\
"Откуда ответ":["De onde vem esta resposta"],\
"Отметка не сохранилась.":["A atualização não foi salva."],\
"Отправить отклик с анкетой":["Enviar candidatura com respostas"],\
"Скопировать ответы":["Copiar respostas"],\
"{number} из {total}":[["number"]," de ",["total"]],\
"Варианты правки":["Versões da edição"],\
"Другой вариант":["Outra versão"],\
"Предыдущий вариант":["Versão anterior"],\
"Следующий вариант":["Próxima versão"],\
"Выбрать другое":["Escolher outro"],\
"На основе резюме":["Com base no currículo"],\
"Не выбрано":["Não selecionado"],\
"Резюме hh.ru":["Currículo do hh.ru"],\
"Резюме hh.ru не выбралось. Повторите.":["Não foi possível selecionar o currículo do hh.ru. Tente de novo."],\
"Читаем резюме в hh.ru":["Lendo seus currículos do hh.ru"],\
"Вернуть прежний":["Desfazer"],\
"Одобрить письмо":["Aprovar carta"],\
"Скопировать письмо":["Copiar carta"],\
"Что поменять":["Pedir alterações"],\
"* обязательные":["* obrigatórias"],\
"Вопросы работодателя":["Perguntas do empregador"],\
"Ещё {rest}":["Mais ",["rest"]],\
"Изменить ответ: {text}":["Editar resposta: ",["text"]],\
"Письмо одобрено":["Carta de apresentação aprovada"],\
"Прежнее письмо не вернулось":["Não foi possível restaurar a carta anterior"],\
"Уйдёт в этом виде":["Ela será enviada como está"],\
"верно":["correto"],\
"Верно":["Sim"],\
"Исправить":["Corrigir"],\
"Исправленный факт":["Fato corrigido"],\
"Не получилось сохранить. Повторите.":["Não foi possível salvar. Tente de novo."],\
"Пересобрать письмо":["Reescrever carta"],\
"Проверьте факты":["Confira os fatos"],\
"Факты не загрузились.":["Os fatos não carregaram."],\
"«{text}»":["“",["text"],"”"],\
"В письме есть факт, которого нет в профиле:":["A carta traz um fato que não está no seu perfil:"],\
"В письме есть факты, которых нет в профиле:":["A carta traz fatos que não estão no seu perfil:"],\
"Оставить как есть":["Deixar como está"],\
"английский":["inglês"],\
"Деловой":["Formal"],\
"Изменить письмо":["Editar carta"],\
"К отправке":["Revisar e enviar"],\
"Кому":["Para"],\
"Одобрить":["Aprovar"],\
"Определить по вакансии":["Seguir o anúncio da vaga"],\
"Пересобираем письмо…":["Reescrevendo a carta…"],\
"Письмо не собралось":["A carta de apresentação não foi criada"],\
"Письмо не собралось.":["Não foi possível escrever a carta."],\
"по вакансии":["igual ao anúncio"],\
"Подготовить письмо":["Preparar uma carta de apresentação"],\
"Правка не сохранилась":["A edição não foi salva"],\
"Приложить общее резюме":["Anexar currículo geral"],\
"Проверьте письмо":["Revise a carta"],\
"Резюме под эту вакансию не собралось":["Não foi possível montar um currículo para esta vaga"],\
"Резюме под эту вакансию не собралось.":["Não foi possível montar um currículo para esta vaga."],\
"русский":["russo"],\
"Собираем письмо…":["Escrevendo a carta…"],\
"Сообщения":["Mensagens"],\
"Текст письма":["Texto da carta"],\
"Тёплый":["Caloroso"],\
"Технический":["Técnico"],\
"Тон":["Tom"],\
"Факты профиля изменились":["Os fatos do seu perfil mudaram"],\
"PDF или DOCX":["PDF ou DOCX"],\
"Готовим письмо…":["Preparando a carta…"],\
"Готовим резюме…":["Preparando o currículo…"],\
"К отклику":["Ir para a candidatura"],\
"К письму":["Ir para a carta"],\
"Куда отправить":["Para onde enviar"],\
"Написать":["Escrever"],\
"Не откликаюсь":["Não vou me candidatar"],\
"Отклик отмечен как отправленный":["Candidatura marcada como enviada"],\
"Открыть вакансию":["Abrir vaga"],\
"Отметка не сохранилась. Повторите.":["A marcação não foi salva. Tente de novo."],\
"Отправил":["Enviei"],\
"Отправлено":["Enviado"],\
"Резюме, письмо и ответы":["Currículo, carta e respostas"],\
"Сопроводительное письмо":["Carta de apresentação"],\
"На основе резюме: {baseResume}":["Com base no currículo: ",["baseResume"]],\
"Не подготовлено":["Ainda não preparada"],\
"Одобрено":["Aprovado"],\
"Осталось одобрить письмо":["Aprove a carta para continuar"],\
"Осталось одобрить письмо и резюме":["Aprove a carta e o currículo para continuar"],\
"Откликнуться":["Candidatar-se"],\
"Письмо и резюме":["Carta e currículo"],\
"Резюме и письмо вставьте в форму на сайте":["Adicione seu currículo e sua carta ao formulário do site"],\
"Резюме под эту вакансию":["Currículo para esta vaga"],\
"Сначала подготовим письмо":["Primeiro vamos preparar a carta"],\
"Закрыть":["Fechar"],\
"{answered, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":[["answered","plural",{"one":["#"," resposta"],"other":["#"," respostas"]}]],\
"{interview, plural, other {# интервью}}":[["interview","plural",{"one":["#"," entrevista"],"other":["#"," entrevistas"]}]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"Ваши итоги":["Seus resultados"],\
"Выбрать тариф с откликами":["Escolher um plano com candidaturas"],\
"Отклики закончились":["Acabaram as candidaturas"],\
"Отложить":["Fazer depois"],\
"Перейти на {plan}":["Fazer upgrade para o ",["plan"]],\
"Посмотреть тарифы":["Ver planos"],\
"Что остаётся бесплатно":["O que continua grátis"],\
"Вы → {name}":["Você → ",["name"]],\
"Где пересеклись":["Onde vocês se conheceram"],\
"Не отправлять":["Não enviar"],\
"Цепочка знакомств":["Cadeia de contatos"],\
"Параметры файла":["Opções do arquivo"],\
"Скачать PDF или DOCX":["Baixar PDF ou DOCX"],\
"Шаблон":["Modelo"],\
"Шаблон резюме":["Modelo de currículo"],\
"Шаблон: {name}":["Modelo: ",["name"]],\
"Язык резюме":["Idioma do currículo"],\
"Вернуть":["Restaurar"],\
"Вернуть как было":["Desfazer as alterações"],\
"Курсы":["Cursos"],\
"Навыки":["Habilidades"],\
"Не вошло · {count}":["Não incluído · ",["count"]],\
"Правка не сохранилась. Повторите.":["A edição não foi salva. Tente de novo."],\
"Проекты":["Projetos"],\
"Сертификаты":["Certificados"],\
"Состав резюме":["Conteúdo do currículo"],\
"Убрано, чтобы хватило места":["Removido para abrir espaço"],\
"Даты в «{name}»":["Datas em ",["name"]],\
"Уточнить даты":["Corrigir datas"],\
"Правки под вакансию":["Edições para esta vaga"],\
"Текст правки":["Texto da edição"],\
"Что изменено · {count}":["O que mudou · ",["count"]],\
"Страница резюме":["Página do currículo"],\
"В профиле нет мест работы.":["Seu perfil não tem experiência profissional."],\
"Ваше общее резюме":["Seu currículo geral"],\
"Не удалось сохранить. Повторите.":["Não foi possível salvar. Tente de novo."],\
"Одобрить резюме":["Aprovar currículo"],\
"Пояснение":["Detalhes"],\
"Проверить факты":["Revisar detalhes"],\
"Резюме не из чего собрать":["Não há de onde montar um currículo"],\
"Резюме не одобрилось. Повторите.":["Não foi possível aprovar o currículo. Tente de novo."],\
"Резюме одобрено":["Currículo aprovado"],\
"Резюме переводится":["Traduzindo o currículo"],\
"Резюме собирается":["Montando o currículo"],\
"Файл резюме, который вы загрузили.":["O arquivo de currículo que você enviou."],\
"К резюме":["Ir para o currículo"],\
"одобрено":["aprovada"],\
"одобрено {day}":["aprovada ",["day"]],\
"Ответы анкеты":["Respostas do formulário"],\
"Открыть вакансию на сайте":["Abrir a vaga no site"],\
"Отправлен {via}":["Enviada ",["via"]],\
"Отправлять из приложения":["Enviar pelo app"],\
"Отправьте отклик":["Envie sua candidatura"],\
"Отправьте отклик {from}":["Envie sua candidatura ",["from"]],\
"Отправьте отклик на сайте":["Envie sua candidatura no site"],\
"Письмо для отклика":["Carta da candidatura"],\
"Письмо скопировано. {next} и отметьте здесь":["Carta copiada. ",["next"]," e marque aqui"],\
"Сначала одобрите письмо":["Aprove primeiro a carta"],\
"Текст скопирован":["Texto copiado"],\
"Я откликнулся":["Eu me candidatei"],\
"Отправлено {date}, {time}":["Enviado em ",["date"],", ",["time"]],\
"Вакансия скрыта":["Vaga oculta"],\
"Не удалось вернуть вакансию":["Não foi possível restaurar a vaga"],\
"Не удалось скрыть вакансию":["Não foi possível ocultar a vaga"],\
"Почему не подходит?":["Por que não combina?"],\
"Причина":["Motivo"],\
"Загружаем текст вакансии…":["Carregando o anúncio da vaga…"],\
"Текст вакансии не загрузился":["O anúncio da vaga não carregou"],\
"{count} из {VARIANT_WISH_MAX_LENGTH}":[["count"]," de ",["VARIANT_WISH_MAX_LENGTH"]],\
"{done} из {total}":[["done"]," de ",["total"]],\
"Варианты письма":["Versões da carta"],\
"Например, начать с результата":["Por exemplo, começar pelo resultado"],\
"Например, упомянуть 1С:ERP":["Por exemplo, mencionar SAP"],\
"Переписать с ИИ":["Reescrever com IA"],\
"Своё пожелание":["Seu próprio pedido"],\
"Сделать вариант":["Criar uma versão"],\
"{host} не подтвердил отклик. Проверьте его на {host}.":[["host"]," não confirmou sua candidatura. Confira em ",["host"],"."],\
"Не получилось. Повторите.":["Não funcionou. Tente de novo."],\
"Не ушёл":["Não foi enviada"],\
"Отклик точно не ушёл?":["Tem certeza de que não foi enviada?"],\
"Отправить снова":["Enviar de novo"],\
"Код":["Código"],\
"Код из письма на почте":["Código do e-mail"],\
"Код не отправлен. Повторите.":["O código não foi enviado. Tente de novo."],\
"Неверный код":["Código incorreto"],\
"Подтвердить":["Confirmar"],\
"{host} не принял отклик.":[["host"]," não aceitou sua candidatura."],\
"{host} не принял письмо. Повторите.":[["host"]," não aceitou a carta. Tente de novo."],\
"{host} не принял резюме. Повторите.":[["host"]," não aceitou o currículo. Tente de novo."],\
"Анкета не загрузилась":["O formulário não carregou"],\
"Вакансию сняли, отправлять некуда":["A vaga foi retirada, então não há onde se candidatar"],\
"Вакансия закрыта":["Esta vaga está encerrada"],\
"Вакансия на сайте":["Vaga no site"],\
"Всё одобрено — можно отправлять":["Tudo aprovado e pronto para enviar"],\
"Ждём ответа {host}":["Aguardando ",["host"]],\
"Ждём ответа {host} · {time}":["Aguardando ",["host"]," · ",["time"]],\
"Загружаем анкету…":["Carregando o formulário…"],\
"На {host} нет поля для письма, отклик уйдёт без него":[["host"]," não tem campo para a carta, sua candidatura será enviada sem ela"],\
"На {host} нет поля для резюме, отклик уйдёт без него":[["host"]," não tem campo para o currículo, sua candidatura será enviada sem ele"],\
"На почту пришёл код":["Precisamos do código do seu e-mail"],\
"Ответы":["Respostas"],\
"Ответы · {count}":["Respostas · ",["count"]],\
"Отклик не отправлен: кнопка отправки на {host} не сработала. Повторите.":["Sua candidatura não foi enviada: o botão de envio em ",["host"]," não funcionou. Tente de novo."],\
"Отклик не отправлен. Повторите.":["Sua candidatura não foi enviada. Tente de novo."],\
"Открыть форму":["Abrir o formulário"],\
"Отправлено · {host}":["Enviado · ",["host"]],\
"Отправлено {day}, {time} · {host}":["Enviado ",["day"],", ",["time"]," · ",["host"]],\
"Письмо · {approvedLabel}":["Carta · ",["approvedLabel"]],\
"Письмо не приложилось, отклик не отправлен. Повторите.":["A carta não foi anexada e sua candidatura não foi enviada. Tente de novo."],\
"Попробовать снова":["Tentar de novo"],\
"Проверка на {host}":["Verificação em ",["host"]],\
"Пройдите проверку":["Conclua a verificação"],\
"Сайт работодателя не открылся из вашей сети. Отклик не отправлен.":["O site do empregador não abriu na sua rede. Sua candidatura não foi enviada."],\
"Форма заполнена. Откройте её, пройдите проверку и отправьте отклик.":["O formulário está preenchido. Abra, passe pela verificação e envie sua candidatura."],\
"Что уйдёт в отклике":["O que será enviado"],\
"Я уже откликнулся":["Eu já me candidatei"],\
"Да":["Sim"],\
"Нет":["Não"],\
"Не удалось открыть ваше резюме на hh.ru":["Não foi possível abrir seu currículo no hh.ru"],\
"Правки к резюме hh.ru готовит приложение OpenQareer":["O aplicativo OpenQareer prepara as edições do seu currículo do hh.ru"],\
"Скачать приложение":["Baixar o aplicativo"],\
"Выбрано":["Selecionado"],\
"Выбрать":["Escolher"],\
"Оптимизировать":["Adaptar"],\
"Рекомендуем":["Recomendado"],\
"Вакансия в другой стране. Всё равно откликнуться":["A vaga é em outro país. Candidatar-se mesmo assim"],\
"Вместе с откликом, {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}}":["Com sua candidatura, ",["answers","plural",{"one":["#"," resposta"],"other":["#"," respostas"]}]],\
"Второй отклик hh.ru не примет":["O hh.ru não aceita uma segunda candidatura"],\
"Вы уже откликнулись":["Você já se candidatou"],\
"Вы уже откликнулись {date}":["Você já se candidatou em ",["date"]],\
"Не отправлен: hh.ru спрашивает перед откликом":["Não enviada: o hh.ru tem uma pergunta antes"],\
"Показать резюме работодателям из другой страны":["Mostrar meu currículo a empregadores de outro país"],\
"Согласен на обработку персональных данных работодателем":["Concordo que o empregador processe meus dados pessoais"],\
"Чтобы отправить отклик, войдите в hh.ru в окне приложения":["Para enviar sua candidatura, entre no hh.ru na janela do app"],\
"О себе":["Sobre"],\
"Опыт по местам":["Experiência profissional"],\
"{count, plural, one {# правка} few {# правки} many {# правок} other {# правки}} под эту вакансию":[["count","plural",{"one":["#"," edição"],"other":["#"," edições"]}]," para esta vaga"],\
"Без правок":["Sem edições"],\
"Изменено на hh.ru":["Atualizado no hh.ru"],\
"Предложение: ":["Sugestão: "],\
"Применить":["Aplicar"],\
"Применить все на hh.ru":["Aplicar tudo no hh.ru"],\
"Применить все на hh.ru?":["Aplicar todas as edições no hh.ru?"],\
"Резюме «{resumeTitle}»":["Currículo “",["resumeTitle"],"”"],\
"Резюме «{resumeTitle}» · {edits}":["Currículo “",["resumeTitle"],"” · ",["edits"]],\
"Резюме «{resumeTitle}» изменится на hh.ru для всех работодателей.":["O currículo “",["resumeTitle"],"” vai mudar no hh.ru para todos os empregadores."],\
"Сейчас: ":["Agora: "],\
"Есть в резюме: {matched}.":["No seu currículo: ",["matched"],"."],\
"Каким резюме откликаться":["Escolha um currículo para se candidatar"],\
"не хватает: {missing}":["faltando: ",["missing"]],\
"Нет в резюме: {missing}.":["Não está no seu currículo: ",["missing"],"."],\
"подходит":["boa compatibilidade"],\
"Продолжить":["Continuar"],\
"Прочитать снова":["Ler de novo"],\
"Сверка с вакансией":["Comparado com a vaga"],\
"Создать резюме под вакансию":["Criar um currículo para esta vaga"],\
"Требований вакансии в резюме нет.":["Nenhum dos requisitos da vaga está neste currículo."],\
"Вакансия закрыта на hh.ru":["Esta vaga está encerrada no hh.ru"],\
"Выбрать резюме hh.ru":["Escolher um currículo do hh.ru"],\
"Готовим правки":["Preparando edições"],\
"Изменить основное резюме вместо нового":["Editar meu currículo principal em vez de criar um novo"],\
"К подборке":["Voltar às vagas recomendadas"],\
"Копия под вакансию":["Cópia para esta vaga"],\
"Куда внести правки":["Onde fazer as edições"],\
"Не хватает: {missing}":["Faltando: ",["missing"]],\
"Правки в текущее":["Editar o atual"],\
"Правки под вакансию не подготовились.":["Não foi possível preparar edições para esta vaga."],\
"Продолжить создание":["Continuar a criação"],\
"Резюме hh.ru не загрузились.":["Seus currículos do hh.ru não carregaram."],\
"Резюме hh.ru не прочиталось":["Não foi possível ler o currículo do hh.ru"],\
"Создано под вакансию, на hh.ru не видно никому":["Criado para esta vaga, oculto para todos no hh.ru"],\
"Читаем резюме hh.ru":["Lendo seu currículo do hh.ru"],\
"Вакансия на hh.ru":["Vaga no hh.ru"],\
"Вы уже откликнулись на hh.ru":["Você já se candidatou pelo hh.ru"],\
"Ждём ответа hh.ru · {seconds} с":["Aguardando o hh.ru · ",["seconds"]," s"],\
"Не отправлен · {text}":["Não enviada · ",["text"]],\
"Не отправлен · нужен вход в hh.ru":["Não enviada · entre no hh.ru"],\
"Не отправлен · работодатель просит анкету":["Não enviada · o empregador tem perguntas"],\
"Отклик на «{title}» уйдёт от вашего имени из вашего входа в hh.ru.":["Sua candidatura para “",["title"],"” será enviada em seu nome, a partir da sua conta do hh.ru."],\
"Отклик отправлен · работодатель просит заполнить анкету на hh.ru":["Candidatura enviada · o empregador pede que você preencha um formulário no hh.ru"],\
"Отклик отправлен на hh.ru":["Candidatura enviada pelo hh.ru"],\
"Отправить отклик на hh.ru?":["Enviar sua candidatura pelo hh.ru?"],\
"Резюме hh.ru «{title}»":["Currículo do hh.ru “",["title"],"”"],\
"hh.ru не загрузился, отклик не отправлен. Повторите.":["O hh.ru não carregou, então sua candidatura não foi enviada. Tente de novo."],\
"hh.ru не открыл окно отклика. Повторите.":["O hh.ru não abriu a janela da candidatura. Tente de novo."],\
"hh.ru не принял отклик.":["O hh.ru não aceitou sua candidatura."],\
"hh.ru не сохранил ответы анкеты, отклик не отправлен. Повторите.":["O hh.ru não salvou suas respostas, então sua candidatura não foi enviada. Tente de novo."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить и откликнуться?":["O hh.ru vai mostrar seu currículo a empregadores de outro país. Permitir e se candidatar?"],\
"hh.ru просит пройти проверку. Пройдите её в окне hh.ru и отправьте снова.":["O hh.ru pede que você passe por uma verificação. Conclua-a na janela do hh.ru e envie de novo."],\
"Вакансия в другой стране или городе. Всё равно откликнуться?":["Esta vaga é em outro país ou cidade. Candidatar-se mesmo assim?"],\
"Вакансия снята с hh.ru, отклик не отправлен.":["A vaga foi removida do hh.ru, então sua candidatura não foi enviada."],\
"Другой отклик через hh.ru ещё отправляется.":["Outra candidatura ainda está sendo enviada pelo hh.ru."],\
"Окно hh.ru закрылось, отклик не отправлен. Повторите.":["A janela do hh.ru fechou, então sua candidatura não foi enviada. Tente de novo."],\
"Окно hh.ru не открылось, отклик не отправлен. Повторите.":["A janela do hh.ru não abriu, então sua candidatura não foi enviada. Tente de novo."],\
"Работодатель просит согласие на обработку персональных данных. Согласиться и откликнуться?":["O empregador pede consentimento para processar seus dados pessoais. Concordar e se candidatar?"],\
"Разрешить":["Permitir"],\
"Согласиться":["Concordar"],\
"Страница вакансии на hh.ru не догрузилась, отклик не отправлен. Повторите.":["A página da vaga no hh.ru não terminou de carregar, então sua candidatura não foi enviada. Tente de novo."],\
"Этого резюме нет в отклике на hh.ru. Выберите другое.":["O hh.ru não oferece este currículo para a candidatura. Escolha outro."],\
"Анкета не загрузилась.":["O formulário não carregou."],\
"Ответ не отправлен. Текст сохранён.":["Sua resposta não foi enviada. O texto está salvo."],\
"Ответы не отправились. Повторите.":["Suas respostas não foram enviadas. Tente de novo."],\
"hh.ru не даёт менять резюме под вакансию.":["O hh.ru não deixa editar o currículo desta vaga."],\
"hh.ru не ответил, создано ли резюме.":["O hh.ru não confirmou se o currículo foi criado."],\
"hh.ru не открыл меню резюме. Нажмите «Повторить».":["O hh.ru não abriu o menu do currículo. Selecione “Tentar de novo”."],\
"hh.ru не принял текст правки.":["O hh.ru não aceitou o texto editado."],\
"hh.ru просит подтвердить, что вы не робот. Копия может быть видна работодателям.":["O hh.ru quer que você confirme que não é um robô. Os empregadores podem conseguir ver a cópia."],\
"Заполняем резюме: {done} из {total}":["Preenchendo o currículo: ",["done"]," de ",["total"]],\
"Копию не удалось скрыть, она удалена с hh.ru.":["Não foi possível ocultar a cópia, então ela foi excluída do hh.ru."],\
"Копия на hh.ru может быть видна работодателям. Скройте или удалите её на hh.ru.":["Os empregadores podem conseguir ver a cópia no hh.ru. Oculte ou exclua a cópia no hh.ru."],\
"На hh.ru появились новые резюме, копия среди них не определилась. Удалите лишнее на hh.ru и повторите.":["Apareceram novos currículos no hh.ru e não conseguimos saber qual é a cópia. Exclua os extras no hh.ru e tente de novo."],\
"На hh.ru уже 20 резюме. Удалите ненужное на hh.ru и повторите.":["Você já tem 20 currículos no hh.ru. Exclua um lá e tente de novo."],\
"Резюме под вакансию на hh.ru — неопубликованный черновик без должности.":["O currículo desta vaga no hh.ru é um rascunho não publicado, sem cargo."],\
"Резюме под вакансию на hh.ru не опубликовано. Нужна публикация скрытого резюме.":["O currículo desta vaga não está publicado no hh.ru. Publique-o lá como currículo oculto."],\
"Резюме под вакансию не готово: hh.ru не принял изменения.":["O currículo desta vaga não está pronto: o hh.ru não aceitou as alterações."],\
"Резюме под вакансию не нашлось в списке hh.ru.":["Não encontramos o currículo desta vaga na sua lista do hh.ru."],\
"Резюме под вакансию не прочиталось на hh.ru.":["Não foi possível ler o currículo desta vaga no hh.ru."],\
"Резюме под вакансию не создано: выбранное резюме — исходное, его не правим.":["O currículo para esta vaga não foi criado. Você selecionou o original, e nós não editamos esse."],\
"Скрываем резюме на hh.ru":["Ocultando o currículo no hh.ru"],\
"Создаём резюме на hh.ru":["Criando o currículo no hh.ru"],\
"Этого резюме нет на hh.ru. Выберите другое.":["Este currículo não está no hh.ru. Escolha outro."],\
"hh.ru не даёт менять этот раздел сейчас. Скопируйте текст и вставьте на hh.ru.":["O hh.ru não deixa editar esta seção agora. Copie o texto e cole no hh.ru."],\
"hh.ru не даёт убрать прежнее место из этого резюме. Скопируйте текст и вставьте на hh.ru.":["O hh.ru não deixa remover o cargo antigo deste currículo. Copie o texto e cole no hh.ru."],\
"hh.ru не загрузился. Нажмите ещё раз.":["O hh.ru não carregou. Tente de novo."],\
"hh.ru не принял текст. Скопируйте его и поправьте на hh.ru.":["O hh.ru não aceitou o texto. Copie-o e edite no hh.ru."],\
"hh.ru просит подтвердить, что вы не робот: откройте окно hh.ru, подтвердите и нажмите ещё раз.":["O hh.ru quer que você confirme que não é um robô. Abra a janela do hh.ru, confirme e tente de novo."],\
"hh.ru сохранил правку, но проверить её не получилось. Откройте резюме на hh.ru и посмотрите раздел.":["O hh.ru salvou a edição, mas não conseguimos verificá-la. Abra o currículo no hh.ru e confira a seção."],\
"В этом резюме на hh.ru уже две версии этого места. Оставьте отмеченной одну и нажмите ещё раз.":["Este currículo no hh.ru já tem duas versões deste cargo. Deixe uma marcada e toque novamente."],\
"Войдите в hh.ru в окне приложения и нажмите ещё раз.":["Entre no hh.ru na janela do app e tente de novo."],\
"На hh.ru это место работы отмечено и другими резюме: изменение задело бы их. Скопируйте текст и вставьте на hh.ru.":["Outros currículos no hh.ru usam este cargo também, então a edição mudaria esses currículos. Copie o texto e cole no hh.ru."],\
"Не получилось изменить резюме на hh.ru. Скопируйте текст и вставьте на hh.ru.":["Não foi possível editar o currículo no hh.ru. Copie o texto e cole lá."],\
"Новое место добавилось в резюме, а прежнее место осталось. Откройте резюме на hh.ru и снимите у прежнего места галочку этого резюме.":["O novo cargo foi adicionado, mas o antigo continua lá. Abra o currículo no hh.ru e desmarque a caixa deste currículo no cargo antigo."],\
"Окно hh.ru закрылось. Нажмите ещё раз.":["A janela do hh.ru fechou. Tente de novo."],\
"Окно hh.ru занято другим действием. Нажмите ещё раз через минуту.":["A janela do hh.ru está ocupada. Tente de novo em um minuto."],\
"Окно hh.ru не открылось. Нажмите ещё раз.":["A janela do hh.ru não abriu. Tente de novo."],\
"У этого места на hh.ru свой текст, приложение его не заменяет. Скопируйте новый текст и вставьте на hh.ru.":["Este cargo tem no hh.ru um texto seu, e o aplicativo não o substitui. Copie o novo texto e cole no hh.ru."],\
"Резюме не прочиталось. Выберите его ещё раз.":["Não foi possível ler o currículo. Selecione-o de novo."],\
"Список резюме hh.ru не прочитался. Повторите.":["Não foi possível ler seus currículos do hh.ru. Tente de novo."],\
"LinkedIn приложит «{file}», а не одобренное вами резюме":["O LinkedIn vai anexar “",["file"],"”, não o currículo que você aprovou"],\
"Какой файл резюме уйдёт, проверьте в окне LinkedIn":["Confira na janela do LinkedIn qual arquivo de currículo será enviado"],\
"Ответить в LinkedIn":["Responder no LinkedIn"],\
"Ответы в форме LinkedIn. {resume}. Проверьте всё в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Suas respostas estão no formulário do LinkedIn. ",["resume"],". Confira tudo na janela do LinkedIn e selecione “Enviar pelo LinkedIn”"],\
"Ответы в форме LinkedIn. Осталось {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} — ответьте в окне LinkedIn и отправьте":["Suas respostas estão no formulário do LinkedIn. Falta ",["missing","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}],": responda na janela do LinkedIn e envie"],\
"Ответы в форме LinkedIn. Проверьте их в окне LinkedIn и нажмите «Отправить в LinkedIn»":["Suas respostas estão no formulário do LinkedIn. Confira-as na janela do LinkedIn e selecione “Enviar pelo LinkedIn”"],\
"Отклик отправлен в LinkedIn":["Candidatura enviada pelo LinkedIn"],\
"Открыть LinkedIn":["Abrir o LinkedIn"],\
"Резюме в форме — «{file}», одобренное вами":["O formulário tem “",["file"],"”, o currículo que você aprovou"],\
"Резюме под вакансию не одобрено: LinkedIn приложит «{file}»":["Você não aprovou um currículo para esta vaga, então o LinkedIn vai anexar “",["file"],"”"],\
"LinkedIn не открылся. Проверьте интернет и нажмите «Ответить в LinkedIn» ещё раз":["O LinkedIn não abriu. Verifique sua internet e clique em “Responder no LinkedIn” de novo"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Ответить в LinkedIn» ещё раз":["O LinkedIn pede uma verificação. Conclua e clique em “Responder no LinkedIn” de novo"],\
"Вакансия в LinkedIn закрыта и больше не принимает отклики":["Esta vaga no LinkedIn foi encerrada e não aceita mais candidaturas"],\
"Войдите в LinkedIn и нажмите «Ответить в LinkedIn» ещё раз":["Entre no LinkedIn e clique em “Responder no LinkedIn” de novo"],\
"Войдите в OpenQareer заново и повторите":["Entre de novo no OpenQareer e tente outra vez"],\
"Выберите в LinkedIn английский язык и нажмите «Ответить в LinkedIn» ещё раз":["Mude o LinkedIn para inglês e clique em “Responder no LinkedIn” de novo"],\
"На эту вакансию откликаются на сайте компании. Откройте вакансию и отправьте отклик там":["A candidatura para esta vaga é feita no site da empresa. Abra a vaga e candidate-se por lá"],\
"Не удалось собрать резюме. Попробуйте ещё раз.":["Não foi possível criar o currículo. Tente de novo."],\
"Не удалось убедиться, что отклик отправлен. Проверьте в окне LinkedIn":["Não foi possível confirmar o envio da candidatura. Verifique na janela do LinkedIn"],\
"Отклик не отправился. Откройте вакансию и отправьте в ней":["Sua candidatura não foi enviada. Abra a vaga e candidate-se por lá"],\
"Отклик не отправлен: в форме другое резюме. Выберите своё и отправьте в окне LinkedIn":["Não enviada: o formulário tem outro currículo. Escolha o seu e envie na janela do LinkedIn"],\
"Предыдущий отклик в LinkedIn ещё заполняется. Подождите минуту":["Sua candidatura anterior no LinkedIn ainda está sendo preenchida. Aguarde um minuto"],\
"Сегодня уже открыто много страниц LinkedIn. Откройте вакансию и отправьте отклик в ней":["Muitas páginas do LinkedIn já foram abertas hoje. Abra a vaga e candidate-se por lá"],\
"Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней":["Não foi possível preencher o formulário do LinkedIn. Abra a vaga e responda por lá"],\
"Форма заполнена не до конца. Проверьте ответы в окне LinkedIn и отправьте там":["O formulário não está completo. Confira as respostas na janela do LinkedIn e envie por lá"],\
"Контакт в Telegram":["Contato no Telegram"],\
"Почта для отклика":["E-mail da candidatura"],\
"{name} · знакомый":[["name"]," · contato"],\
"{whom} — попросить познакомить: {target}":[["whom"],": pedir uma apresentação a ",["target"]],\
"Работодателю":["Empregador"],\
"Работодателю · через {source}":["Empregador · via ",["source"]],\
"анкета в чате hh.ru {received}":["perguntas no chat do hh.ru ",["received"]],\
"Ответьте на {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Responda ",["missing","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}]],\
"отклик {applied}":["candidatou-se ",["applied"]],\
"отклик {applied}, {where}":["candidatou-se ",["applied"],", ",["where"]],\
"{answered, plural, one {# ответ из {total} готов} few {# ответа из {total} готовы} many {# ответов из {total} готовы} other {# ответа из {total} готовы}}":[["answered","plural",{"one":["#"," de ",["total"]," respostas prontas"],"other":["#"," de ",["total"]," respostas prontas"]}]],\
"{answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":[["answers","plural",{"one":["#"," resposta do formulário"],"other":["#"," respostas do formulário"]}]],\
"{edits, plural, one {# правка готова} few {# правки готовы} many {# правок готово} other {# правки готовы}} для hh.ru":[["edits","plural",{"one":["#"," edição pronta"],"other":["#"," edições prontas"]}]," para o hh.ru"],\
"{questions, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}, ответы готовы":[["questions","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}],", respostas prontas"],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":[["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["invited","plural",{"one":["#"," convite"],"other":["#"," convites"]}],"."],\
"Есть пропуски: нет {missing}":["Faltando: ",["missing"]],\
"Ответить · {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":["Responder · ",["missing","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}]],\
"Ответьте на обязательные: {questions}":["Responda às perguntas obrigatórias: ",["questions"]],\
"Письмо и резюме «{resumeTitle}»":["Carta e currículo “",["resumeTitle"],"”"],\
"Письмо, резюме «{resumeTitle}» и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Carta, currículo “",["resumeTitle"],"” e ",["answers","plural",{"one":["#"," resposta do formulário"],"other":["#"," respostas do formulário"]}]],\
"Письмо, резюме и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты":["Carta, currículo e ",["answers","plural",{"one":["#"," resposta do formulário"],"other":["#"," respostas do formulário"]}]],\
"Подходит: {matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требования}}":["Atende a ",["matched"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"За месяц: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["Este mês: ",["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["invited","plural",{"one":["#"," convite"],"other":["#"," convites"]}],"."],\
"За период: {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.":["Este período: ",["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["invited","plural",{"one":["#"," convite"],"other":["#"," convites"]}],"."],\
"Отклики на {month} закончились":["Acabaram as candidaturas de ",["month"]],\
"Отклики на этот период закончились":["Acabaram as candidaturas deste período"],\
"{whom} — попросить познакомить с {target}":[["whom"],": pedir uma apresentação a ",["target"]],\
"{whom} — рекомендовать вас":[["whom"],": pedir indicação"],\
"{whom} — рекомендовать вас {target}":[["whom"],": pedir que indique você para ",["target"]],\
"Вы":["Você"],\
"Есть право на работу в стране вакансии?":["Você tem autorização de trabalho no país da vaga?"],\
"Есть право на работу: {country}?":["Você tem autorização de trabalho em ",["country"],"?"],\
"Когда можете выйти на работу?":["Quando você pode começar?"],\
"Нужна рабочая виза в стране вакансии?":["Você precisa de visto de trabalho para o país da vaga?"],\
"Нужна рабочая виза: {country}?":["Você precisa de visto de trabalho para ",["country"],"?"],\
"Ожидаемая зарплата":["Pretensão salarial"],\
"Полное имя":["Nome completo"],\
"Сколько лет опыта: {skill}?":["Quantos anos de experiência você tem com ",["skill"],"?"],\
"Через hh.ru":["Pelo hh.ru"],\
"Другой вариант не собрался. Повторите.":["Não foi possível criar outra versão. Tente de novo."],\
"hh.ru покажет ваше резюме работодателям из другой страны. Разрешить?":["O hh.ru vai mostrar seu currículo a empregadores de outro país. Permitir?"],\
"Отметить отправленным":["Marcar como enviado"],\
"Где ваша роль нужна и как переехать":["Onde seu cargo é necessário e como se mudar para lá"],\
"Другой город или страна":["Outra cidade ou país"],\
"Загружаем условия":["Carregando preferências"],\
"Изменить условия":["Editar preferências de busca"],\
"по желанию":["opcional"],\
"Подтверждённые навыки работодатель увидит в вашем резюме.":["Os empregadores verão suas habilidades verificadas no seu currículo."],\
"Проверить навыки":["Verificar habilidades"],\
"Проверку навыков больше не предлагаем":["Não vamos mais sugerir a verificação de habilidades"],\
"Релокация":["Mudança de cidade"],\
"Скрыть предложение":["Ocultar sugestão"],\
"Условия поиска":["Preferências de busca"],\
"Искать":["Buscar"],\
"Искать в роли «{label}»":["Buscar ",["label"]],\
"Назвать свою":["Informar o seu"],\
"Назовите её, посчитаем так же":["Diga o nome e faremos os mesmos cálculos"],\
"Не можете выбрать?":["Não consegue decidir?"],\
"Нет вашей роли?":["Não vê o seu cargo?"],\
"Поможет выбрать роль за пару вопросов":["Algumas perguntas para ajudar você a escolher um cargo"],\
"Спросить":["Perguntar"],\
"Искать в этой роли: {label}":["Buscar este cargo: ",["label"]],\
"Кем вы можете работать":["Em que você poderia trabalhar"],\
"нет данных о зарплатах":["sem dados salariais"],\
"Ничего важного":["Nada importante"],\
"Почему подходит":["Por que combina"],\
"Проверить вторую роль":["Verificar um segundo cargo"],\
"Раскрыть: {label}":["Expandir: ",["label"]],\
"Роли":["Cargos-alvo"],\
"Роли, где ваш опыт подходит лучше всего. Отметьте подходящие и смотрите вакансии по ним.":["Estes cargos combinam melhor com sua experiência. Selecione os que você gostar e veja as vagas deles."],\
"Чего может не хватать":["O que pode estar faltando"],\
"Ближе всего к вашему опыту":["Mais próximo da sua experiência"],\
"Вилка и число вакансий — по открытым вакансиям; вилка — по вакансиям с указанной зарплатой.":["A faixa e o número de vagas cobrem as vagas abertas. A faixa usa vagas com salário informado."],\
"Искать в этой роли":["Buscar este cargo"],\
"Как посчитано":["Como é calculado"],\
"Роль по опыту":["Cargo pela sua experiência"],\
"В офисе":["Presencial"],\
"Деньги от, {currency} в месяц на руки":["Mínimo, ",["currency"]," por mês líquidos"],\
"Карьера":["Carreira"],\
"Не сохранилось.":["Não foi possível salvar."],\
"Не указано":["Não adicionado"],\
"Показывать вакансии без зарплаты":["Mostrar vagas sem salário"],\
"Сохранить условия":["Salvar preferências"],\
"Увидите только вакансии, которые подходят вам по деньгам, городу и формату.":["Você verá apenas vagas que combinam com sua remuneração, cidade e formato de trabalho."],\
"Не удалось загрузить условия поиска.":["Não foi possível carregar suas preferências de busca."],\
"Вернуть прежнее":["Desfazer"],\
"Загружаем условия поиска":["Carregando preferências de busca"],\
"Сохранено. Подборка обновится":["Salvo. Suas vagas recomendadas serão atualizadas"],\
"Компании":["Empresas"],\
"Например, Ладога Банк":["Por exemplo, Banco Acme"],\
"Стоп-лист":["Empresas bloqueadas"],\
"В России":["Na Rússia"],\
"Где работать":["Onde trabalhar"],\
"За рубежом":["No exterior"],\
"Из любой страны":["De qualquer país"],\
"Из России":["Da Rússia"],\
"Найденные места":["Locais encontrados"],\
"Найти: {what}":["Encontrar: ",["what"]],\
"Список городов и стран не загрузился.":["Não foi possível carregar a lista de cidades e países."],\
"Страна":["País"],\
"Страны":["Países"],\
"Только где помогают с переездом":["Só com ajuda para a mudança"],\
"Удалённо, откуда работаете":["Remoto: de onde você trabalha"],\
"Не сохранилось. Значение осталось в поле — попробуйте ещё раз.":["Não foi possível salvar. Seu valor continua no campo. Tente de novo."],\
"Редактирование: {label}":["Editando: ",["label"]],\
"География":["Localização"],\
"Город, страна или удалённо":["Cidade, país ou remoto"],\
"Например, Казань":["Por exemplo, Berlim"],\
"Справочник мест не загрузился. Обновите страницу.":["Não foi possível carregar a lista de locais. Atualize a página."],\
"Цель на следующий шаг":["Meta para o próximo passo"],\
"Цель не сохранилась. Попробуйте ещё раз.":["Não foi possível salvar a meta. Tente de novo."],\
"{count, plural, one {# запись о результатах из итогов недели.} few {# записи о результатах из итогов недели.} many {# записей о результатах из итогов недели.} other {# записи о результатах из итогов недели.}} Из них соберём аргументы, когда выберете цель.":[["count","plural",{"one":["#"," registro de resultados dos seus balanços semanais."],"other":["#"," registros de resultados dos seus balanços semanais."]}]," Com eles montaremos argumentos quando você escolher uma meta."],\
"{role} в «{company}»":[["role"]," na ",["company"]],\
"В дневнике пока нет записанных результатов.":["Ainda não há resultados no seu diário."],\
"Ваши результаты за год":["Seus resultados este ano"],\
"Где вы работаете сейчас?":["Onde você trabalha agora?"],\
"Дневник за год":["Seu ano no diário"],\
"Другая роль":["Outro cargo"],\
"Изменить роль":["Mudar de cargo"],\
"Кем хотите стать":["Qual cargo você quer ter?"],\
"Мало данных, вакансий с зарплатой <b>{count}</b>":["Poucos dados. Vagas com salário: <b>",["count"],"</b>"],\
"Назвать роль":["Informar um cargo"],\
"Например, Операционный директор":["Por exemplo, Diretor de operações"],\
"Не удалось загрузить цель роста.":["Não foi possível carregar sua meta de crescimento."],\
"Остаюсь":["Continuando"],\
"Открыть дневник":["Abrir diário"],\
"Открыть запись":["Abrir registro"],\
"Открыть план":["Abrir o plano"],\
"Повышение":["Promoção"],\
"Прибавка":["Aumento"],\
"Проверить навык":["Verificar habilidade"],\
"Роль не сохранилась. Попробуйте ещё раз.":["Não foi possível salvar o cargo. Tente de novo."],\
"Сейчас {amount}":["Atualmente ",["amount"]],\
"Собираем шаги к цели":["Reunindo os passos até a meta"],\
"Цель":["Meta"],\
"цель выбрана {day}":["meta definida em ",["day"]],\
"Цель роста ставится для нынешнего места работы из дневника.":["Uma meta de crescimento vale para o seu emprego atual no diário."],\
"Чего хотите через год":["O que você quer daqui a um ano?"],\
"Что для вас дальше в компании «{company}»?":["O que vem a seguir para você na ",["company"],"?"],\
"Шаги к цели":["Passos até a meta"],\
"Шагов к цели нет. Они берутся из плана на 90 дней и целей дневника.":["Ainda sem passos. Eles vêm do seu plano de 90 dias e das metas do diário."],\
"Добавить роль":["Adicionar cargo"],\
"Добавление роли":["Adicionando um cargo"],\
"Назвать свою роль":["Informar seu próprio cargo"],\
"Например, руководитель проектного офиса":["Por exemplo, líder de PMO"],\
"Роль «{title}» добавлена в поиск":[["title"]," adicionado à sua busca"],\
"Роль не добавилась. Название осталось в поле.":["Não foi possível adicionar o cargo. O nome continua no campo."],\
"Роль не убралась из поиска. Попробуйте ещё раз.":["Não foi possível remover o cargo da sua busca. Tente de novo."],\
"Своя роль":["Adicionar um cargo"],\
"{count, plural, one {# вакансия профессии за 30 дней} few {# вакансии профессии за 30 дней} many {# вакансий профессии за 30 дней} other {# вакансии профессии за 30 дней}}":[["count","plural",{"one":["#"," vaga nesta área nos últimos 30 dias"],"other":["#"," vagas nesta área nos últimos 30 dias"]}]],\
"{owned} из {total} требований уже есть в вашем опыте.":["Sua experiência já cobre ",["owned"]," de ",["total"]," requisitos."],\
"Вакансии промежуточной роли":["Vagas do cargo intermediário"],\
"Все {count}":["Todos os ",["count"]],\
"Есть в {count} из {total} вакансий":["Em ",["count"]," de ",["total"]," vagas"],\
"Новая роль":["Novo cargo"],\
"Одна история для письма и интервью":["Uma história para a carta de apresentação e a entrevista"],\
"Пример из вашего опыта":["Um exemplo da sua experiência"],\
"Рассказать":["Contar"],\
"Сменить роль":["Mudar de cargo"],\
"Сначала: {role}":["Primeiro passo: ",["role"]],\
"Чего не хватает":["O que está faltando"],\
"Готовы на время перехода к доходу на {range} % ниже?":["Você aceitaria receber ",["range"],"% menos durante a transição?"],\
"Доход при переходе":["Remuneração durante a transição"],\
"Мало данных: вакансий с зарплатой {count}":["Poucos dados. Vagas com salário: ",["count"]],\
"Промежуточная роль":["Cargo intermediário"],\
"Сейчас":["Agora"],\
"{count, plural, one {# вакансия за месяц} few {# вакансии за месяц} many {# вакансий за месяц} other {# вакансии за месяц}}":[["count","plural",{"one":["#"," vaga este mês"],"other":["#"," vagas este mês"]}]],\
"{owned} из {total} требований уже есть.":["Você já atende a ",["owned"]," de ",["total"]," requisitos."],\
"{total, plural, one {Есть в {count} из # вакансии{whose}} other {Есть в {count} из # вакансий{whose}}}":[["total","plural",{"one":["Em ",["count"]," de ","#"," vaga",["whose"]],"other":["Em ",["count"]," de ","#"," vagas",["whose"]]}]],\
"Проверить навык: {name}":["Verificar habilidade: ",["name"]],\
"Зависит":["Depende"],\
"Ответ":["Resposta"],\
"Ответ не сохранился. Попробуйте ещё раз.":["Não foi possível salvar sua resposta. Tente de novo."],\
"Отклики в новой роли":["Candidaturas para o novo cargo"],\
"Открыть отклики":["Abrir candidaturas"],\
"Отправлено <b>{sent}</b>, приглашений <b>{invited}</b>":["<b>",["sent"],"</b> enviadas, <b>",["invited"],"</b> convidado para entrevista"],\
"Отправлено <b>{sent}</b>, приглашений пока нет":["<b>",["sent"],"</b> enviadas, ainda sem convites para entrevista"],\
"Вакансии профессии не прочитались.":["Não foi possível carregar as vagas desta área."],\
"Выбрать похожую роль":["Escolher um cargo parecido"],\
"Выбрать профессию":["Escolher uma área"],\
"Какую профессию вы осваиваете?":["Para qual área você está indo?"],\
"Мало вакансий для разбора":["Vagas de menos para analisar"],\
"Мало вакансий, чтобы назвать требования. Посмотрите похожую роль.":["Há poucas vagas para listar os requisitos. Tente um cargo parecido."],\
"Назовите роль иначе, например «продакт-менеджер», а не «продакт».":["Nomeie o cargo de outra forma, como “gerente de produto” em vez de “produto”."],\
"Не удалось загрузить путь в профессию.":["Não foi possível carregar seu caminho até a nova área."],\
"По этой роли мало данных":["Poucos dados para este cargo"],\
"Сменить профессию":["Mudar de área"],\
"Собираем путь в профессию":["Montando seu caminho até a nova área"],\
"{label}, {currency} в месяц":[["label"],", ",["currency"]," por mês"],\
"{label}, {currency} разово":[["label"],", ",["currency"]," pagamento único"],\
"Не про меня":["Não se aplica"],\
"Раздел":["Categoria"],\
"Сумма не сохранилась. Попробуйте ещё раз.":["O valor não foi salvo. Tente novamente."],\
"{amount} в месяц":[["amount"]," por mês"],\
"Добавить расходы · <n>{missing}</n>":["Adicionar gastos · <n>",["missing"],"</n>"],\
"Итог трат":["Total de gastos"],\
"Кто едет: {who}":["Quem vai: ",["who"]],\
"Нужно на старте":["Necessário no início"],\
"Остаётся на жизнь":["Sobra para viver"],\
"Расходы":["Gastos"],\
"Траты: {countryName}":["Gastos: ",["countryName"]],\
"Города России":["Cidades da Rússia"],\
"Другие страны":["Outros países"],\
"Куда смотреть":["Onde procurar"],\
"Места не сохранились. Попробуйте ещё раз.":["Os lugares não foram salvos. Tente novamente."],\
"Доход до налогов — середина вилок {sampleSize} вакансий города.{rate}":["A renda antes dos impostos é o ponto médio das faixas de ",["sampleSize"]," vagas da cidade.",["rate"]],\
"Доход до налогов — середина вилок {sampleSize} вакансий страны.{rate}":["A renda antes dos impostos é o ponto médio das faixas de ",["sampleSize"]," vagas do país.",["rate"]],\
"Зарплаты не прочитались":["Os salários não foram carregados"],\
"Зарплаты: мало данных":["Salários: poucos dados"],\
"Курс ЦБ на {date}.":["Câmbio em ",["date"],"."],\
"На руки":["Líquido"],\
"на руки {net}":["líquido ",["net"]],\
"Налоги и взносы":["Impostos e contribuições"],\
"Расчёт: {name}":["Cálculo: ",["name"]],\
"В другие страны":["Para outros países"],\
"Внутри страны":["Dentro do país"],\
"Доход до налогов — середина вилок вакансий страны или города, число вакансий — у строки «Доход до налогов». Налог и взносы — по шкалам страны на текущий год. Траты по разделам вводите вы; раздел «Не про меня» в остаток не входит. Это не юридическая консультация.":["A renda antes dos impostos é o ponto médio das faixas salariais das vagas do país ou da cidade; o número de vagas aparece na linha «Renda antes dos impostos». Impostos e contribuições seguem as tabelas do país para o ano atual. Você informa os gastos por categoria; a categoria «Não se aplica» não entra no que sobra. Isto não é aconselhamento jurídico."],\
"Загрузка":["Carregando"],\
"Изменить места":["Alterar lugares"],\
"Компании, которые оплачивают релокацию":["Empresas que pagam a mudança"],\
"Не удалось посчитать страны.":["Não foi possível calcular os países."],\
"Смотреть компании · <n>{count}</n>":["Ver empresas · <n>",["count"],"</n>"],\
"Считаем страну…":["Calculando o país…"],\
"Уточнить: кто едет и бюджет":["Ajustar: quem vai e orçamento"],\
"Даю согласие на обработку данных о мобильности для раздела «Релокация»: видите только вы, отзыв согласия удаляет данные.":["Dou meu consentimento para o tratamento dos dados de mobilidade na seção «Mudança de cidade»: só você vê, e revogar o consentimento apaga os dados."],\
"Детей":["Filhos"],\
"Кто едет":["Quem vai"],\
"Не сохранилось. Попробуйте ещё раз.":["Não foi salvo. Tente de novo."],\
"Только я":["Só eu"],\
"Я и партнёр":["Eu e meu parceiro"],\
"вакансий":["vagas"],\
"Не удалось загрузить роли.":["Não foi possível carregar os cargos."],\
"Отметьте роли":["Selecione cargos"],\
"Подбираем роли":["Procurando cargos"],\
"Роли поиска":["Cargos-alvo"],\
"Сравнить роли":["Comparar cargos"],\
"Заменить роль":["Substituir cargo"],\
"Вакансии по роли «{label}»":["Vagas para ",["label"]],\
"Вилка — по открытым вакансиям с указанной зарплатой; число вакансий с зарплатой — у каждой роли. Где таких вакансий нет, вилку не показываем.":["A faixa vem de vagas abertas com salário informado. Cada cargo mostra quantas delas têm salário. Onde não há nenhuma, não mostramos faixa."],\
"Ролей пока нет — добавьте опыт в профиль":["Ainda sem cargos. Adicione sua experiência ao perfil"],\
"Роли по вашему опыту · {count}":["Cargos pela sua experiência · ",["count"]],\
"Роли по вашему профилю":["Cargos que combinam com seu perfil"],\
"Город, деньги, формат":["Cidade, remuneração, formato de trabalho"],\
"Добавить опыт":["Adicionar experiência"],\
"По резюме покажем три роли с зарплатой. Если роль уже знаете, назовите её.":["Seu currículo nos dá três cargos com remuneração. Se você já sabe o cargo, informe-o."],\
"Работа в другом городе или стране":["Trabalhar em outra cidade ou país"],\
"Роли появятся после опыта":["Os cargos aparecem quando você adiciona sua experiência"],\
"Уже открыто":["Já disponível"],\
"Вы ещё не подтвердили, что мы прочитали ваш опыт верно.":["Você ainda não confirmou que lemos sua experiência corretamente."],\
"По вашему опыту роли не нашлись.":["Não encontramos cargos que combinem com sua experiência."],\
"Проверить профиль":["Revisar seu perfil"],\
"Ролей пока нет":["Ainda sem cargos"],\
"Ваши роли":["Seus cargos"],\
"Выбрать роли":["Escolher cargos"],\
"Подбираем роли по вашему опыту":["Procurando cargos que combinam com sua experiência"],\
"Роли не загрузились.":["Não foi possível carregar os cargos."],\
"Роль не выбрана":["Nenhum cargo selecionado"],\
"Роль поиска не выбрана":["Nenhum cargo-alvo selecionado"],\
"Сменить роли":["Mudar cargos"],\
"Запись · {time}":["Gravação · ",["time"]],\
"Надиктовать":["Ditar"],\
"Нет доступа к микрофону":["Sem acesso ao microfone"],\
"Нет доступа к микрофону. Разрешите его или напишите ответ.":["O acesso ao microfone está desativado. Permita-o ou digite sua resposta."],\
"Остановить запись":["Parar gravação"],\
"Расшифровываем…":["Transcrevendo…"],\
"Добавить в профиль · {count}":["Adicionar ao perfil · ",["count"]],\
"Пропустить":["Pular"],\
"Что добавить в профиль":["O que adicionar ao seu perfil"],\
"Добавлено в профиль · {count}":["Adicionado ao perfil · ",["count"]],\
"Загружаем кейс":["Carregando o caso"],\
"Загружаем проверку":["Carregando a verificação de habilidades"],\
"Не удалось загрузить проверку навыков.":["Não foi possível carregar a verificação de habilidades."],\
"Не удалось перейти к кейсам.":["Não foi possível passar para os casos."],\
"Вопрос {number} из {total}":["Pergunta ",["number"]," de ",["total"]],\
"Завершить и посмотреть итог":["Concluir e ver resultados"],\
"К ролям":["Voltar aos cargos"],\
"Навыки видны работодателям в резюме.":["Os empregadores veem estas habilidades no seu currículo."],\
"Навыки роли · {count}":["Habilidades para este cargo · ",["count"]],\
"Не отправилось. Попробуйте ещё раз.":["Não foi possível enviar. Tente de novo."],\
"Ответ видите только вы. В опыт попадёт только итог проверки.":["Só você vê sua resposta. Seu perfil recebe apenas o resultado da verificação."],\
"Оцениваем ответ":["Avaliando sua resposta"],\
"Оценим ответ по пунктам:":["O que avaliamos na sua resposta:"],\
"Оценим ответ по трём пунктам:":["Avaliamos três pontos na sua resposta:"],\
"Подтвердить «{skill}»":["Confirmar ",["skill"]],\
"подтверждено":["confirmado"],\
"Проверить «{name}»":["Verificar ",["name"]],\
"Проверить ответ":["Verificar minha resposta"],\
"Проверка по желанию. Вакансии и отклики открыты и без неё.":["A verificação é opcional. Você pode ver vagas e se candidatar sem ela."],\
"Проверка роли пройдена":["Verificação de habilidades do cargo concluída"],\
"Продолжить позже":["Continuar depois"],\
"Пройти ещё раз":["Tentar de novo"],\
"Следующий вопрос":["Próxima pergunta"],\
"Ещё":["Mais"],\
"Оценка не получилась.":["Não foi possível avaliar sua resposta."],\
"Оценка не получилась":["Não foi possível avaliar sua resposta"],\
"Исправить оценку":["Corrigir a avaliação"],\
"Не согласны с оценкой?":["Discorda da avaliação?"],\
"Ответ отправлен на пересмотр. Итог придёт сюда":["Sua resposta foi enviada para revisão. O resultado aparecerá aqui"],\
"Отправить на пересмотр":["Enviar para revisão"],\
"Оценка верна?":["A avaliação está certa?"],\
"Результат по критериям":["Resultados por critério"],\
"Что оценка упустила":["O que a avaliação deixou passar"],\
"Выбрать другую роль":["Escolher outro cargo"],\
"Выбрать роль":["Escolher um cargo"],\
"Готовим первый вопрос":["Preparando a primeira pergunta"],\
"Для этой роли нет проверки":["Não há verificação de habilidades para este cargo"],\
"Начать проверку":["Iniciar a verificação"],\
"По роли «{label}» в вакансиях мало требований для проверки.":["As vagas de ",["label"]," listam poucos requisitos para uma verificação."],\
"Проверка навыков роли «{title}»":["Verificação de habilidades de ",["title"]],\
"Проверка не началась. Попробуйте ещё раз.":["A verificação não começou. Tente de novo."],\
"Сначала выберите роль поиска":["Escolha primeiro um cargo-alvo"],\
"Сначала выберите роль поиска.":["Escolha primeiro um cargo-alvo."],\
"Считаем вакансии роли…":["Contando as vagas do cargo…"],\
"Требования роли «{label}» ещё собираются из вакансий.":["Ainda estamos coletando os requisitos de ",["label"]," nos anúncios de vagas."],\
"Требования роли ещё собираются":["Ainda estamos coletando os requisitos do cargo"],\
"Дальше без изменений":["Continuar sem alterações"],\
"Не сохранилось. Отметки остались — попробуйте ещё раз.":["Não foi possível salvar. Sua seleção continua aqui. Tente de novo."],\
"Не удалось собрать факты из ответов":["Não foi possível reunir fatos das suas respostas"],\
"Перейти к кейсам":["Ir para os casos"],\
"Факты из ответов":["Fatos das suas respostas"],\
"Где у вас есть право на работу":["Onde você tem direito de trabalhar"],\
"Больше вакансий":["Mais vagas"],\
"Выше зарплата":["Salário maior"],\
"{salary} на руки":[["salary"]," líquido"],\
"Введите сумму цифрами":["Digite o valor em algarismos"],\
"Введите сумму цифрами, например 250 000":["Digite o valor em algarismos, por exemplo 250.000"],\
"офис":["presencial"],\
"Слишком большая сумма":["O valor é grande demais"],\
"Слишком большая сумма. Проверьте число нулей":["O valor é grande demais. Confira o número de zeros"],\
"Сохранено · подборка обновится":["Salvo · suas vagas recomendadas serão atualizadas"],\
"Указать":["Adicionar"],\
"Условия не заданы":["Nenhuma preferência definida"],\
"{count, plural, one {# вакансия с указанной зарплатой.} few {# вакансии с указанной зарплатой.} many {# вакансий с указанной зарплатой.} other {# вакансии с указанной зарплатой.}}":[["count","plural",{"one":["#"," vaga com salário informado."],"other":["#"," vagas com salário informado."]}]],\
"Аргументы к разговору о переходе":["O que dizer sobre mudar de cargo"],\
"Аргументы к разговору о повышении":["O que dizer sobre uma promoção"],\
"Аргументы к разговору о прибавке":["O que dizer sobre um aumento"],\
"Другая роль в компании «{company}»":["Outro cargo na ",["company"]],\
"Другая роль внутри компании":["Outro cargo na mesma empresa"],\
"не начато":["não iniciado"],\
"Остаюсь в компании «{company}»":["Continuando na ",["company"]],\
"Повышение в должности":["Uma promoção"],\
"Повышение в компании «{company}»":["Promoção na ",["company"]],\
"Пока остаюсь как есть":["Por enquanto, continuo como estou"],\
"Прибавка в компании «{company}»":["Aumento na ",["company"]],\
"Прибавка в той же роли":["Um aumento no mesmo cargo"],\
"сделано":["feito"],\
"Цель выбрана {day}.":["Meta definida em ",["day"],"."],\
"{min}–{max} тыс. ₽":["₽",["min"],"–",["max"]," mil"],\
"{missing, plural, one {Не хватает # навыка и одной истории.} other {Не хватает # навыков и одной истории.}}":[["missing","plural",{"one":["Falta ","#"," habilidade e uma história."],"other":["Faltam ","#"," habilidades e uma história."]}]],\
"{owned} из {total, plural, one {# требования} other {# требований}}":[["owned"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"Не хватает одной истории.":["Falta uma história."],\
"от {low} % до {high} % больше, чем сейчас":["de ",["low"],"% a ",["high"],"% a mais que agora"],\
"от {low} % до {high} % меньше, чем сейчас":["de ",["low"],"% a ",["high"],"% a menos que agora"],\
"от {low} % меньше до {high} % больше, чем сейчас":["de ",["low"],"% a menos até ",["high"],"% a mais que agora"],\
"Проверка навыков {genitive}":["Verificação de habilidades de ",["genitive"]],\
"Проверка навыков профессии":["Verificação de habilidades da nova área"],\
"Путь в {toBecome}":["Seu caminho até ",["toBecome"]],\
"Путь в профессию «{target}»":["Seu caminho até ",["target"]],\
"Что уже есть для {genitive}":["O que você já tem para ",["genitive"]],\
"Что уже есть для новой профессии":["O que você já tem para a nova área"],\
"{children, plural, one {# ребёнок} few {# ребёнка} many {# детей} other {# ребёнка}}":[["children","plural",{"one":["#"," filho"],"other":["#"," filhos"]}]],\
"вы и {kids}":["você e ",["kids"]],\
"вы и партнёр":["você e seu parceiro"],\
"вы, партнёр и {kids}":["você, seu parceiro e ",["kids"]],\
"Дети и учёба":["Filhos e estudos"],\
"Еда и быт":["Alimentação e casa"],\
"Жильё":["Moradia"],\
"Залог за жильё":["Caução da moradia"],\
"Здоровье":["Saúde"],\
"Коммунальные":["Contas da casa"],\
"Переезд, разово":["Mudança, pagamento único"],\
"Прочее":["Outros"],\
"только вы":["só você"],\
"Транспорт":["Transporte"],\
"{cities}, куда можно уехать":[["cities"]," para onde você pode se mudar"],\
"{count, plural, one {# город России} few {# города России} many {# городов России} other {# города России}}":[["count","plural",{"one":["#"," cidade da Rússia"],"other":["#"," cidades da Rússia"]}]],\
"{count, plural, one {# место} few {# места} many {# мест} other {# места}}":[["count","plural",{"one":["#"," emprego"],"other":["#"," empregos"]}]],\
"{count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["count","plural",{"one":["#"," país"],"other":["#"," países"]}]],\
"{countries}, куда можно уехать":[["countries"]," para onde você pode se mudar"],\
"{places}, куда можно уехать: {countries} и {cities}":[["places"]," para onde você pode se mudar: ",["countries"]," e ",["cities"]],\
"{total} {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":[["total"]," ",["count","plural",{"one":["vaga"],"other":["vagas"]}]],\
"без визы":["sem visto"],\
"виза для поиска работы":["visto para procurar emprego"],\
"Вилка в городе: {low}–{high} тыс. ₽":["Faixa salarial na cidade: ",["low"],"–",["high"]," mil ₽"],\
"въезд без визы":["entrada sem visto"],\
"Доход до налогов":["Renda antes dos impostos"],\
"Налог на доход":["Imposto de renda"],\
"Права работать нет":["Sem direito de trabalhar"],\
"Право работать: есть · {mode}":["Direito de trabalhar: sim · ",["mode"]],\
"Право работать: есть · без визы":["Direito de trabalhar: sim · sem visto"],\
"Право работать: неизвестно · виза не проверена":["Direito de trabalhar: desconhecido · visto não verificado"],\
"Право работать: с условиями · {mode}":["Direito de trabalhar: com condições · ",["mode"]],\
"работа по найму на месте":["emprego formal no local"],\
"релокация от работодателя":["mudança pela empresa"],\
"удалённая работа из страны":["trabalho remoto a partir do país"],\
"National Insurance: 2% свыше £50 270":["National Insurance: 2% acima de £ 50.270"],\
"National Insurance: 8% от £12 570 до £50 270":["National Insurance: 8% de £ 12.570 a £ 50.270"],\
"Взнос в систему здравоохранения GeSY":["Contribuição ao sistema de saúde GeSY"],\
"Взнос в фонд страхования военнослужащих":["Contribuição ao fundo de seguro dos militares"],\
"Взносы на медицинское страхование":["Contribuições do seguro saúde"],\
"Гербовый сбор":["Imposto de selo"],\
"Медицинское страхование":["Seguro saúde"],\
"Надбавка по уходу для бездетных":["Adicional do seguro de cuidados para quem não tem filhos"],\
"Накопительная пенсионная схема работника":["Plano de previdência por capitalização do trabalhador"],\
"Накопительная пенсия: 10% сверх 500 000 ֏":["Previdência por capitalização: 10% acima de 500 000 ֏"],\
"Накопительная пенсия: 5% до 500 000 ֏":["Previdência por capitalização: 5% até 500 000 ֏"],\
"Обязательные пенсионные взносы":["Contribuições previdenciárias obrigatórias"],\
"Пенсионное и инвалидное страхование":["Seguro de aposentadoria e invalidez"],\
"Пенсионное страхование":["Seguro de aposentadoria"],\
"Социальное страхование":["Previdência social"],\
"Социальное страхование (SGK)":["Previdência social (SGK)"],\
"Страхование от безработицы":["Seguro-desemprego"],\
"Страхование по уходу":["Seguro de cuidados de longa duração"],\
"{count, plural, one {Выбрано # роль} few {Выбрано # роли} many {Выбрано # ролей} other {Выбрано # роли}}":[["count","plural",{"one":["#"," cargo selecionado"],"other":["#"," cargos selecionados"]}]],\
"{count, plural, one {Ещё # роль по вашему профилю} few {Ещё # роли по вашему профилю} many {Ещё # ролей по вашему профилю} other {Ещё # роли по вашему профилю}}":[["count","plural",{"one":["Mais ","#"," cargo que combina com seu perfil"],"other":["Mais ","#"," cargos que combinam com seu perfil"]}]],\
"{count, plural, one {Ещё # роль} few {Ещё # роли} many {Ещё # ролей} other {Ещё # роли}}":[["count","plural",{"one":["Mais ","#"," cargo"],"other":["Mais ","#"," cargos"]}]],\
"Все роли на Pro":["Todos os cargos no Pro"],\
"Другие роли на Standard":["Mais cargos no Standard"],\
"Роли не сохранились. Отметки остались — попробуйте ещё раз.":["Não foi possível salvar os cargos. Sua seleção continua aqui. Tente de novo."],\
"Роли не сохранились. Отметки остались.":["Não foi possível salvar os cargos. Sua seleção continua aqui."],\
"{count, plural, one {# вопрос по роли.} few {# вопроса по роли.} many {# вопросов по роли.} other {# вопроса по роли.}}":[["count","plural",{"one":["#"," pergunta sobre o cargo."],"other":["#"," perguntas sobre o cargo."]}]],\
"{first} и ещё {more}":[["first"]," e mais ",["more"]],\
"Вопросы по роли.":["Perguntas sobre o cargo."],\
"вы добавили":["adicionado por você"],\
"не начата":["não iniciada"],\
"по вашему опыту":["pela sua experiência"],\
"пройдена":["concluída"],\
"пройдена · {confirmed} из {total}":["concluída · ",["confirmed"]," de ",["total"]],\
"роль поиска":["cargo-alvo"],\
"{done, plural, =1 {Раскрыт # пункт из {total}} one {Раскрыто # пункт из {total}} few {Раскрыто # пункта из {total}} many {Раскрыто # пунктов из {total}} other {Раскрыто # пункта из {total}}}":[["done","plural",{"one":["#"," de ",["total"]," pontos abordados"],"other":["#"," de ",["total"]," pontos abordados"]}]],\
"{total, plural, one {Раскрыты все # пункт} few {Раскрыты все # пункта} many {Раскрыты все # пунктов} other {Раскрыты все # пункта}}":[["total","plural",{"one":["O ponto foi abordado"],"other":["Todos os ","#"," pontos foram abordados"]}]],\
"Не подтверждено":["Não confirmado"],\
"Не подтверждено: {reason}":["Não confirmado: ",["reason"]],\
"Не проверяли":["Ainda não verificado"],\
"Не хватило: {head} и {last}.":["Faltou: ",["head"]," e ",["last"],"."],\
"Не хватило: {last}.":["Faltou: ",["last"],"."],\
"О вашем опыте":["Sobre sua experiência"],\
"Ответ засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Resposta aceita: ",["done"]," de ",["total","plural",{"one":["#"," ponto"],"other":["#"," pontos"]}]],\
"Ответ не засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}":["Resposta não aceita: ",["done"]," de ",["total","plural",{"one":["#"," ponto"],"other":["#"," pontos"]}]],\
"Подтверждено {confirmed, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}} из {total}":[["confirmed"]," de ",["total","plural",{"one":["#"," habilidade confirmada"],"other":["#"," habilidades confirmadas"]}]],\
"Пункты не раскрыты":["Nenhum ponto abordado"],\
"Искать в {count} ролях":["Buscar em ",["count"]," cargos"],\
"Искать в роли {role}":["Buscar ",["role"]],\
"Все компании":["Todas as empresas"],\
"Хочу в компанию":["Empresas-alvo"],\
"Без имени":["Sem nome"],\
"Знакомых в компании не нашли":["Nenhum contato encontrado na empresa"],\
"имя скрыто":["nome oculto"],\
"Ищем знакомых в компании…":["Procurando contatos na empresa…"],\
"круг {circle}":["grau ",["circle"]],\
"Круг 1 — вы знакомы, круг 2 — вас может представить общий контакт, круг 3 — холодный отклик.":["1º grau: vocês se conhecem. 2º grau: alguém que você conhece pode apresentar você. 3º grau: uma mensagem fria."],\
"Люди компании из вашей сети":["Pessoas da empresa na sua rede"],\
"Найти рекрутера":["Encontrar um recrutador"],\
"Написать знакомому":["Escrever a alguém que você conhece"],\
"Не удалось загрузить людей компании":["Não foi possível carregar as pessoas da empresa"],\
"Откликнуться на вакансию":["Candidatar-se a uma vaga"],\
"Попросить представить":["Pedir uma apresentação"],\
"Участник платформы":["Membro da plataforma"],\
"Холодный отклик":["Candidatura direta"],\
"Что значат круги":["O que significam os graus"],\
"В списке «Хочу»":["Nas suas empresas-alvo"],\
"Загружаем компанию":["Carregando a empresa"],\
"К списку компаний":["Para a lista de empresas"],\
"Компания не загрузилась.":["A empresa não foi carregada."],\
"Не удалось сохранить отметку":["Não foi possível salvar a marcação"],\
"О компании":["Sobre a empresa"],\
"Подходящих вакансий в этой компании нет":["Não há vagas compatíveis nesta empresa"],\
"У неё нет вакансий по вашим ролям и условиям.":["Ela não tem vagas para os seus cargos e preferências."],\
"Вакансии по вашим ролям · <n>{total}</n>":["Vagas para os seus cargos · <n>",["total"],"</n>"],\
"Другие вакансии компании · {total}":["Outras vagas da empresa · ",["total"]],\
"Не удалось загрузить. Нажмите ещё раз.":["Não foi possível carregar. Tente de novo."],\
"Подходящих вакансий сейчас нет":["No momento não há vagas compatíveis"],\
"Показать ещё {step}":["Mostrar mais ",["step"]],\
"Совпадение требований вакансии с подтверждённым опытом профиля.":["O quanto os requisitos da vaga combinam com a experiência confirmada do seu perfil."],\
"Отметку не удалось отменить.":["Não foi possível desfazer a marcação."],\
"Отмечено: письмо {to} отправлено":["Marcado: mensagem para ",["to"]," enviada"],\
"Отмечено: письмо отправлено":["Marcado: mensagem enviada"],\
"{count, plural, one {компания} few {компании} many {компаний} other {компании}} в подборке":[["count","plural",{"one":["empresa"],"other":["empresas"]}]," nas recomendadas"],\
"Город: {location}":["Cidade: ",["location"]],\
"Интервью":["Entrevistas"],\
"Ответили":["Respondeu"],\
"Отказ":["Recusada"],\
"Отрасль: {industry}":["Setor: ",["industry"]],\
"Оффер":["Proposta"],\
"Сохранена":["Salva"],\
"Быстрые фильтры":["Filtros rápidos"],\
"В подборке пока нет компаний":["Ainda não há empresas nas recomendadas"],\
"В этом городе компаний с релокацией не нашли":["Nenhuma empresa com ajuda de mudança encontrada nesta cidade"],\
"Вакансий по вашим ролям":["Vagas para os seus cargos"],\
"ещё {count} в этой порции":["mais ",["count"]," neste lote"],\
"Загружаем компании…":["Carregando empresas…"],\
"Знакомые":["Contatos"],\
"Компании в подборке":["Empresas nas recomendadas"],\
"Компании подборки":["Empresas das recomendadas"],\
"Компании с релокацией":["Empresas com ajuda de mudança"],\
"Компаний с релокацией в подборке не нашли":["Nenhuma empresa com ajuda de mudança encontrada nas recomendadas"],\
"Не удалось загрузить компании":["Não foi possível carregar as empresas"],\
"Не удалось сохранить отметку: {name}":["Não foi possível salvar a marcação: ",["name"]],\
"Поиск среди {all}":["Buscar entre ",["all"]],\
"Поиск среди {all} компаний":["Buscar entre ",["all"]," empresas"],\
"Поиск среди компаний":["Buscar entre empresas"],\
"Показать ещё {step} · осталось <n>{left}</n>":["Mostrar mais ",["step"]," · restam <n>",["left"],"</n>"],\
"Посмотреть удалённую работу":["Ver trabalho remoto"],\
"Сортировка":["Ordenar"],\
"Таких компаний в подборке нет":["Não há empresas assim nas recomendadas"],\
"в сети":["na sua rede"],\
"нет знакомых":["sem contatos"],\
"Хочу":["Alvo"],\
"Хочу в компанию: {name}":["Adicionar às empresas-alvo: ",["name"]],\
"Выбранные фильтры":["Filtros selecionados"],\
"Любой город":["Qualquer cidade"],\
"Показать компании":["Mostrar empresas"],\
"Помогают с релокацией":["Ajudam na mudança"],\
"Сбросить":["Redefinir"],\
"Сбросить всё":["Redefinir tudo"],\
"Убрать: {label}":["Remover: ",["label"]],\
"Фильтры · {count}":["Filtros · ",["count"]],\
"Есть контакты в сети":["Com contatos na sua rede"],\
"По алфавиту":["Alfabética"],\
"По вакансиям":["Por vagas"],\
"По контактам в сети":["Por contatos na sua rede"],\
"Рекрутер известен":["Recrutador conhecido"],\
"{name} в списке «Хочу»":[["name"]," adicionada às empresas-alvo"],\
"{name} убрана из «Хочу»":[["name"]," removida das empresas-alvo"],\
"Не удалось сохранить отметку «Хочу».":["Não foi possível salvar a marcação de empresa-alvo."],\
"Новые вакансии по вашим ролям появятся здесь.":["As novas vagas para os seus cargos aparecerão aqui."],\
"{count} в связях":[["count"]," nas conexões"],\
"В этом городе компаний с переездом не нашли":["Nenhuma empresa que ajude na mudança encontrada nesta cidade"],\
"где больше вакансий":["mais vagas"],\
"где больше связей":["mais conexões"],\
"Есть мои связи":["Com minhas conexões"],\
"Загружаем компании":["Carregando empresas"],\
"Загрузить ещё {step}":["Carregar mais ",["step"]],\
"Изменить роли":["Mudar cargos"],\
"Компании появятся вместе с вакансиями по вашим ролям":["As empresas aparecerão junto com as vagas para os seus cargos"],\
"Компаний, которые помогают с переездом, не нашли":["Nenhuma empresa que ajude na mudança encontrada"],\
"Не удалось загрузить компании.":["Não foi possível carregar as empresas."],\
"Не удалось загрузить следующие {step}.":["Não foi possível carregar as próximas ",["step"],"."],\
"нет связей":["sem conexões"],\
"Открыть: {name}":["Abrir: ",["name"]],\
"по алфавиту":["alfabética"],\
"поиск":["busca"],\
"Показано {shown} из {total}":["Mostrando ",["shown"]," de ",["total"]],\
"Помогают с переездом":["Ajudam na mudança"],\
"Порядок":["Ordem"],\
"с вакансиями по вашим ролям":["com vagas para os seus cargos"],\
"Сначала":["Ordenar por"],\
"Снять все фильтры":["Limpar todos os filtros"],\
"Снять: {label}":["Remover: ",["label"]],\
"Фильтры компаний":["Filtros de empresas"],\
"Показать {count} {companyWord}":["Mostrar ",["count"]," ",["companyWord"]],\
"Показывать":["Mostrar"],\
"{circle} круг":[["circle","selectordinal",{"one":["#","º"],"other":["#","º"]}]," grau"],\
"1 круг — вы знакомы; 2 круг — знакомый вашего знакомого; 3 круг — знакомый через двоих":["1º grau: vocês se conhecem; 2º: conhecido de um contato; 3º: por meio de duas pessoas"],\
"Имя скрыто":["Nome oculto"],\
"Ищем знакомых в компании":["Procurando contatos na empresa"],\
"круги знакомства":["graus de conexão"],\
"Люди не загрузились.":["As pessoas não foram carregadas."],\
"Можно откликнуться напрямую.":["Você pode se candidatar diretamente."],\
"Мои связи в компании":["Minhas conexões na empresa"],\
"Написать рекрутеру":["Escrever ao recrutador"],\
"Что значат круги: {circles}":["O que significam os graus: ",["circles"]],\
"Написать {name}":["Escrever para ",["name"]],\
"Я написал":["Escrevi"],\
"Я написал {name}":["Escrevi para ",["name"]],\
"Все разговоры":["Conversas"],\
"Записи на проверку":["Registros para revisar"],\
"ИИ-консультант · Резюме":["Coach de IA · Currículo"],\
"К разговору":["Voltar à conversa"],\
"Новый разговор":["Nova conversa"],\
"Новый разговор не начался":["A nova conversa não começou"],\
"Ваш вопрос ИИ-консультанту":["Sua pergunta para o coach de IA"],\
"Диалог заполнен":["A conversa está cheia"],\
"до <num>{date}</num>":["até <num>",["date"],"</num>"],\
"Лимит диалогов исчерпан":["Limite de conversas atingido"],\
"Начать новый":["Iniciar uma nova"],\
"обновится <num>{date}</num>":["renova em <num>",["date"],"</num>"],\
"Ответ не пришёл":["A resposta não chegou"],\
"Разговор не загрузился":["A conversa não carregou"],\
"Спросите своими словами":["Pergunte com suas palavras"],\
"Записано в профиль: {statement}":["Adicionado ao seu perfil: ",["statement"]],\
"Записать в профиль: {statement}":["Adicionar ao seu perfil: ",["statement"]],\
"Запись в профиль":["Registro do perfil"],\
"Запись в профиль, нужно ваше решение":["Registro do perfil: precisa da sua decisão"],\
"Не нужно":["Não precisa"],\
"Открыть в профиле":["Abrir no perfil"],\
"Было":["Antes"],\
"Отклонить":["Rejeitar"],\
"Показать, что было":["Mostrar o original"],\
"Правка не применилась":["A edição não foi aplicada"],\
"Правка резюме: {place}":["Edição do currículo: ",["place"]],\
"Применено":["Aplicado"],\
"Станет":["Depois"],\
"Начать":["Iniciar"],\
"Продолжить разговор":["Continuar a conversa"],\
"Разговор не продолжился":["A conversa não foi retomada"],\
"Разговоров пока нет":["Ainda não há conversas"],\
"Разговоры не загрузились":["As conversas não carregaram"],\
"Разговоры, последние сверху":["Conversas, as mais recentes primeiro"],\
"consultant.package.toProfile":["Ver perfil"],\
"Внесено: {count}":["Adicionados: ",["count"]],\
"Внести в профиль":["Adicionar ao perfil"],\
"Готовлю правки профиля":["Preparando alterações do perfil"],\
"Не внеслось":["Não foi adicionado"],\
"Не удалось подготовить правки":["Não foi possível preparar as alterações"],\
"Правка профиля":["Alteração do perfil"],\
"Правки отменены":["Alterações canceladas"],\
"Правки профиля · {count}":["Alterações do perfil · ",["count"]],\
"Исправить: {text}":["Editar: ",["text"]],\
"«{statement}» — из беседы {day}, запись вы подтвердили: «Верно».":["“",["statement"],"” — da conversa de ",["day"],"; você confirmou o registro: “Correto”."],\
"«{statement}» — из беседы {day}.":["“",["statement"],"” — da conversa de ",["day"],"."],\
"«{statement}» — из беседы, запись вы подтвердили: «Верно».":["“",["statement"],"” — da conversa; você confirmou o registro: “Correto”."],\
"«{statement}» — из беседы.":["“",["statement"],"” — da conversa."],\
"«{statement}».":["“",["statement"],"”."],\
"{place} · первая строка":[["place"]," · primeira linha"],\
"Не получилось подготовить правку":["Não foi possível preparar a edição"],\
"Новая строка: «{place}».":["Nova linha: “",["place"],"”."],\
"Новая строка.":["Nova linha."],\
"Попробовать ещё раз":["Tentar novamente"],\
"Причина правки":["Motivo da edição"],\
"Готовлю другой вариант…":["Preparando outra versão…"],\
"{shown} из {total}":[["shown"]," de ",["total"]],\
"Все записи проверены":["Todos os registros revisados"],\
"Записи не загрузились":["Os registros não carregaram"],\
"Показать ещё {count}":["Mostrar mais ",["count"]],\
"ИИ-консультант":["Coach de IA"],\
"{count, plural, one {# запись ждёт проверки} few {# записи ждут проверки} many {# записей ждут проверки} other {# записи ждут проверки}}":[["count","plural",{"one":["#"," registro aguarda revisão"],"other":["#"," registros aguardam revisão"]}]],\
"{left, plural, one {Остался # диалог} few {Осталось # диалога} many {Осталось # диалогов} other {Осталось # диалога}}":[["left","plural",{"one":["Resta ","#"," conversa"],"other":["Restam ","#"," conversas"]}]],\
"Вчера, {time}":["Ontem, ",["time"]],\
"ИИ-консультант · {stage}":["Coach de IA · ",["stage"]],\
"Разговор без темы":["Conversa sem tema"],\
"Сегодня":["Hoje"],\
"Сегодня, {time}":["Hoje, ",["time"]],\
"{group} · инструменты":[["group"]," · ferramentas"],\
"{group} · команда":[["group"]," · equipe"],\
"{group} · новое место":[["group"]," · novo emprego"],\
"{group} · результаты":[["group"]," · resultados"],\
"{group} · убрать":[["group"]," · remover"],\
"{named} и ещё {count}":[["named"]," e mais ",["count"]],\
"В «О себе» больше нет места, туда не вошло: {left}. Сократите раздел и напишите мне об этом ещё раз.":["A seção “Sobre” está cheia e isto não coube: ",["left"],". Encurte a seção e me conte de novo."],\
"В карточке больше нет места, в неё не вошло: {left}. Внесите эти правки и напишите мне об остальном ещё раз.":["O cartão está cheio e isto não coube: ",["left"],". Adicione estas alterações ao perfil e me conte o restante de novo."],\
"В описании проекта «{group}» больше нет места, туда не вошло: {left}. Сократите описание и напишите мне об этом ещё раз.":["A descrição de “",["group"],"” está cheia e isto não coube: ",["left"],". Encurte-a e me conte de novo."],\
"Не внесено: «{asked}». Должность, название и даты места работы исправьте в «Профиле», в разделе «Опыт».":["Não aplicado: “",["asked"],"”. Corrija o cargo, o nome da empresa e as datas em “Perfil”, na seção “Experiência”."],\
"Не внесено: «{asked}». Исправьте это в «Профиле».":["Não aplicado: “",["asked"],"”. Corrija isso em “Perfil”."],\
"Пожелания":["Preferências"],\
"ИИ-консультант печатает":["O coach de IA está digitando"],\
"Открыть «Карьеру»":["Abrir Carreira"],\
"Открыть вакансии":["Abrir vagas"],\
"{now} — из ваших записей":[["now"],", dos seus registros"],\
"Из записи {longDate}: «{quote}».":["Do seu registro de ",["longDate"],": “",["quote"],"”."],\
"Откуда {now}":["De onde vem ",["now"]],\
"Подставить {now} в «Сейчас»?":["Usar ",["now"]," como valor atual?"],\
"{date} · срок цели «{title}»":[["date"]," · “",["title"],"” vence"],\
"Ближайшее":["Em breve"],\
"Загружаем записи":["Carregando registros"],\
"Записей такого типа пока нет.":["Ainda não há registros deste tipo."],\
"Не удалось загрузить":["Não foi possível carregar"],\
"Подготовить цели":["Preparar metas"],\
"Фильтр по типу записи":["Filtrar por tipo de registro"],\
"Адаптация":["Integração"],\
"день {number}":["dia ",["number"]],\
"Добавить план":["Adicionar um plano"],\
"Задать цель":["Definir uma meta"],\
"Начать с плана адаптации":["Começar com um plano de integração"],\
"Первая запись":["Primeiro registro"],\
"Первый рабочий день. С чего начнём дневник?":["É o seu primeiro dia. Como você quer começar o diário?"],\
"С чего начнём дневник?":["Como você quer começar o diário?"],\
"Цели":["Metas"],\
"Без цели":["Sem meta"],\
"Запись":["Registro"],\
"Запись не сохранилась":["O registro não foi salvo"],\
"Изменить запись":["Editar registro"],\
"Тип":["Tipo"],\
"Тип записи":["Tipo de registro"],\
"Запись не удалилась":["O registro não foi excluído"],\
"{who} · до {date}":[["who"]," · até ",["date"]],\
"Загружаем цель":["Carregando a meta"],\
"Как считается":["Como isso é calculado"],\
"не внесено":["não informado"],\
"Показатели рядом":["Indicadores relacionados"],\
"Почему отстаёт":["Por que está atrasada"],\
"Такой цели нет: возможно, её удалили.":["Não encontramos esta meta. Ela pode ter sido excluída."],\
"Цели и показатели":["Metas e indicadores"],\
"Цель не загрузилась":["A meta não carregou"],\
"Записи по цели · {count}":["Registros desta meta · ",["count"]],\
"Горизонт":["Período"],\
"Изменить цель":["Editar meta"],\
"Коротко, для заголовка":["Nome curto para o título"],\
"Кто поставил":["Definida por"],\
"Название":["Nome"],\
"Например: найм":["Por exemplo: contratação"],\
"Например: сократить простой судна":["Por exemplo: reduzir o tempo ocioso do navio"],\
"Новая цель":["Nova meta"],\
"Сохранить цель":["Salvar meta"],\
"Цель добавлена":["Meta adicionada"],\
"Цель не сохранилась":["A meta não foi salva"],\
"Цель сохранена":["Meta salva"],\
"Дата":["Data"],\
"Загружаем замеры":["Carregando medições"],\
"Замеры · {count}":["Histórico · ",["count"]],\
"Замеры не загрузились":["As medições não carregaram"],\
"Значение":["Valor"],\
"История замеров":["Histórico de medições"],\
"Комментарий":["Comentário"],\
"diary.moveToResults":["Mover"],\
"Внести":["Adicionar"],\
"Достигнута, перенесём в Итоги и профиль":["Atingida. Mova para Resultados e para o seu perfil"],\
"В архив":["Arquivar"],\
"Вернуть из архива":["Restaurar do arquivo"],\
"Ещё действия: цель":["Mais ações: meta"],\
"Например: отменена директором, банк меняет платформу":["Por exemplo: cancelada pelo diretor, o banco está trocando de plataforma"],\
"Почему":["Motivo"],\
"Убрать цель в архив?":["Arquivar esta meta?"],\
"Цель в архиве":["Meta arquivada"],\
"Цель не вернулась":["A meta não foi restaurada"],\
"Задача не добавилась, повторите":["A tarefa não foi adicionada. Tente de novo"],\
"Задач по цели нет.":["Esta meta não tem tarefas."],\
"Задачи":["Tarefas"],\
"Задачи не загрузились":["As tarefas não carregaram"],\
"Отметка не сохранилась, повторите":["Sua alteração não foi salva. Tente de novo"],\
"Выберите место работы":["Escolha um emprego"],\
"Напишите строку для профиля":["Escreva uma linha para o seu perfil"],\
"Строка в «Моём опыте»: {title}":["Linha em “Minha experiência”: ",["title"]],\
"Строка в профиль":["Adicionar uma linha ao perfil"],\
"Строка не добавилась. Повторите.":["A linha não foi adicionada. Tente de novo."],\
"Добавить цель":["Adicionar uma meta"],\
"Ещё действия: цели":["Mais ações: metas"],\
"Загрузить KPI":["Enviar KPIs"],\
"встреча":["reunião"],\
"встреча: {personName}":["reunião: ",["personName"]],\
"Подготовить встречу":["Preparar a reunião"],\
"% от плана":["% do plano"],\
"Архив · {count}":["Arquivo · ",["count"]],\
"Выполнить план квартала":["Cumprir o plano do trimestre"],\
"Горизонт целей":["Período das metas"],\
"дней от начала до результата":["dias do início ao resultado"],\
"Загружаем примеры":["Carregando exemplos"],\
"Загружаем цели":["Carregando metas"],\
"закрыто по плану найма":["preenchidas conforme o plano de contratação"],\
"Закрыть вакансии в команду":["Preencher as vagas abertas da equipe"],\
"Значения вносите вы: в итоге недели или в карточке цели; рядом — дата замера. «Отстаёт» — если по последнему замеру цель не успевает к сроку при равномерном темпе.":["Você informa os valores no resumo da semana ou na página da meta, e a data aparece ao lado de cada um. Uma meta está “atrasada” quando, em ritmo constante, não chegará ao valor-alvo até o prazo."],\
"Какие у вас цели на этот квартал?":["Quais são suas metas para este trimestre?"],\
"Какие цели в роли «{label}» в первом квартале?":["Quais são suas metas do primeiro trimestre como ",["label"],"?"],\
"На этот срок целей нет.":["Não há metas para este período."],\
"Откуда цифры":["De onde vêm os números"],\
"Почему в архиве":["Por que está arquivada"],\
"Пример":["Exemplo"],\
"Пример для роли «{label}»":["Exemplo para ",["label"]],\
"Пример целей":["Exemplo de metas"],\
"Пример целей для роли":["Exemplo de metas para o cargo"],\
"Разобрать {name}":["Revisar ",["name"]],\
"Сократить срок ключевого процесса":["Encurtar um processo-chave"],\
"Цели не загрузились":["As metas não carregaram"],\
"Цели обычно ставит руководитель. Спросите на первой встрече, как будет измеряться успех к 90-му дню.":["Quem define as metas costuma ser o seu gestor. Na primeira reunião, pergunte como o sucesso será medido no dia 90."],\
"diary.target":["Valor-alvo"],\
"Например: оборот, часов":["Por exemplo: giro, horas"],\
"Показатели · {count} из {max}":["Indicadores · ",["count"]," de ",["max"]],\
"Показатель":["Indicador"],\
"diary.period":["Prazo"],\
"Важность, %":["Peso, %"],\
"Верно: {name}":["Correto: ",["name"]],\
"Загрузить заново":["Enviar de novo"],\
"Откуда показатели":["De onde vêm os indicadores"],\
"показатель":["indicador"],\
"Проверьте, как мы поняли":["Confira o que entendemos"],\
"Добавлено целей: {count}":["Metas adicionadas: ",["count"]],\
"Загружаем показатели":["Carregando indicadores"],\
"Показателей: {count}.":["Indicadores: ",["count"],"."],\
"Показатели не загрузились":["Os indicadores não carregaram"],\
"Принять {chosen}":["Aceitar ",["chosen"]],\
"Цели не добавились":["As metas não foram adicionadas"],\
"Загруженный {what} удалён":["O ",["what"]," enviado foi excluído"],\
"Не удалилось":["Não foi excluído"],\
"Строки на проверке и принятые цели останутся.":["As linhas em revisão e as metas aceitas serão mantidas."],\
"текст":["texto"],\
"Удалить загруженный {what}":["Excluir o ",["what"]," enviado"],\
"Удалить загруженный {what}?":["Excluir o ",["what"]," enviado?"],\
"файл":["arquivo"],\
"diary.correct":["Correto"],\
"diary.nextQuarterLower":["próximo trimestre"],\
"diary.review":["Revisão"],\
"Важность":["Peso"],\
"Важность, %: {name}":["Peso, %: ",["name"]],\
"вы":["você"],\
"год":["ano"],\
"квартал":["trimestre"],\
"команда":["equipe"],\
"Кто поставил: {name}":["Definida por: ",["name"]],\
"Показатели из KPI":["Indicadores dos seus KPIs"],\
"Показатель: {name}":["Indicador: ",["name"]],\
"руководитель":["gestor"],\
"Срок: {name}":["Prazo: ",["name"]],\
"Цель: {name}":["Valor-alvo: ",["name"]],\
"diary.readKpi":["Transformar em metas"],\
"Берём только то, что написано: показатель, цель, срок, вес и кто поставил. Файл хранится зашифрованным, удалить его можно на проверке.":["Pegamos só o que está escrito: o indicador, a meta, o prazo, o peso e quem a definiu. O arquivo é guardado criptografado, e você pode excluí-lo na tela de revisão."],\
"Ввести вручную":["Digitar manualmente"],\
"Вставьте текст KPI или выберите файл":["Cole o texto dos seus KPIs ou escolha um arquivo"],\
"Загрузите KPI":["Envie seus KPIs"],\
"Загрузите KPI, разберём на цели":["Envie seus KPIs e vamos transformá-los em metas"],\
"Загрузить другой файл":["Enviar outro arquivo"],\
"Например: релиз — не дольше недели к концу января, вес 30 %":["Por exemplo: release em uma semana ou menos até o fim de janeiro, peso de 30%"],\
"Не нашли показатели":["Não encontramos nenhum indicador"],\
"Не получилось прочитать файл":["Não foi possível ler o arquivo"],\
"Не получилось разобрать":["Não foi possível processar"],\
"Разбираем KPI":["Processando seus KPIs"],\
"Текст":["Texto"],\
"Файл больше 4 МБ":["O arquivo tem mais de 4 MB"],\
"Файл таблицы":["Arquivo de planilha"],\
"Фото слайда":["Foto de um slide"],\
"Введите число":["Digite um número"],\
"да или нет":["sim ou não"],\
"День замера":["Data da medição"],\
"Замер не сохранился. Повторите.":["A medição não foi salva. Tente de novo."],\
"Например: 12 откликов, 3 интервью":["Por exemplo: 12 candidaturas, 3 entrevistas"],\
"Сохранить замер":["Salvar medição"],\
"Быстрая запись":["Registro rápido"],\
"Записать":["Adicionar registro"],\
"Новая запись":["Novo registro"],\
"Остановить диктовку":["Parar o ditado"],\
"Что произошло?":["O que aconteceu?"],\
"В профиле нет мест работы":["Seu perfil ainda não tem empregos"],\
"Загружаем места работы":["Carregando seus empregos"],\
"Места работы не загрузились":["Seus empregos não carregaram"],\
"Место работы":["Experiência profissional"],\
"Например: убрали очередь":["Por exemplo: zeramos a fila"],\
"Убрать из итога":["Remover do resumo"],\
"Что ещё получилось":["O que mais deu certo"],\
"Что получилось":["O que deu certo"],\
"Итог не сохранился":["O resumo não foi salvo"],\
"Итог недели":["Resumo da semana"],\
"Итог недели сохранён":["Resumo da semana salvo"],\
"Неделя":["Semana"],\
"Неделя {number}":["Semana ",["number"]],\
"Неделя не загрузилась":["A semana não carregou"],\
"Собираем неделю":["Montando a semana"],\
"Сохранить итог":["Salvar resumo"],\
"Изменить итог":["Editar resumo"],\
"Подвести итог":["Resumir a semana"],\
"Замеры":["Medições"],\
"Откуда план":["De onde vem o plano"],\
"План на неделю":["Plano da semana"],\
"Что мешает":["O que atrapalha"],\
"Дневник виден только вам: работодатель его не видит.":["Só você vê seu diário. Os empregadores não veem."],\
"answer.no":["não"],\
"да":["sim"],\
"Назовите цель":["Dê um nome à meta"],\
"Не больше трёх слов":["No máximo três palavras"],\
"У показателя нужны название и цель":["Um indicador precisa de nome e de valor-alvo"],\
"до {shortDate}":["até ",["shortDate"]],\
"{count, plural, =1 {{names} отстаёт, {first} идёт по плану} other {{names} отстают, {first} идёт по плану}}":[["count","plural",{"one":[["names"]," está atrasada, ",["first"]," está no ritmo"],"other":[["names"]," estão atrasadas, ",["first"]," está no ritmo"]}]],\
"{count, plural, =1 {{names} отстаёт} other {{names} отстают}}":[["count","plural",{"one":[["names"]," está atrasada"],"other":[["names"]," estão atrasadas"]}]],\
"{count, plural, one {# показатель} few {# показателя} many {# показателей} other {# показателя}}":[["count","plural",{"one":["#"," indicador"],"other":["#"," indicadores"]}]],\
"{count, plural, one {Отстают # цель} few {Отстают # цели} many {Отстают # целей} other {Отстают # цели}}":[["count","plural",{"one":["#"," meta está atrasada"],"other":["#"," metas estão atrasadas"]}]],\
"{quarter} — {value}":[["quarter"],": ",["value"]],\
"{quarter} квартал {year}":[["quarter"]," ",["year"]],\
"{shown} из {target}":[["shown"]," de ",["target"]],\
"{shown} из {target} и меньше":[["shown"]," (meta ≤ ",["target"],")"],\
"diary.nextQuarter":["Próximo trimestre"],\
"было {was}":["era ",["was"]],\
"Вклад кварталов: {list}":["Por trimestre: ",["list"]],\
"внесите в итоге недели":["adicione no resumo da semana"],\
"Внесите первые замеры":["Adicione suas primeiras medições"],\
"Год":["Ano"],\
"до {date}":["até ",["date"]],\
"договорились {date}":["combinado em ",["date"]],\
"достигнута":["atingida"],\
"из {target}":["de ",["target"]],\
"из {target} в {quarter} кв.":["de ",["target"]," em ",["quarter"]],\
"из {target} и меньше":["(meta ≤ ",["target"],")"],\
"Квартал":["Trimestre"],\
"не сделано":["não feito"],\
"нет замера":["sem medição"],\
"Отстаёт «{title}»":["“",["title"],"” está atrasada"],\
"по плану":["no ritmo"],\
"Последний замер {weeks, plural, one {# неделю} few {# недели} many {# недель} other {# недели}} назад":["Última medição há ",["weeks","plural",{"one":["#"," semana"],"other":["#"," semanas"]}]],\
"Убрана в архив {day}. Причина: {cause}":["Arquivada em ",["day"],". Motivo: ",["cause"]],\
"Убрана в архив. Причина: {cause}":["Arquivada. Motivo: ",["cause"]],\
"Цели идут по плану":["Suas metas estão no ritmo"],\
"{source}, загружено {day}.":[["source"],", enviado ",["day"],"."],\
"вес {weight} %":["peso de ",["weight"],"%"],\
"Вес в сумме — {sum} %":["Peso total: ",["sum"],"%"],\
"Вес в сумме — {sum} %, нужно 100 %":["Os pesos somam ",["sum"],"%. Eles precisam totalizar 100%"],\
"Замеры вносятся в карточке цели; вес в сумме — {sum} %.":["Adicione medições na página da meta. Peso total: ",["sum"],"%."],\
"Замеры вносятся в карточке цели.":["Adicione medições na página da meta."],\
"Из таблицы":["De uma planilha"],\
"Из текста":["De um texto"],\
"Из фото":["De uma foto"],\
"Укажите показатель":["Informe o indicador"],\
"Укажите цель":["Informe o valor-alvo"],\
"Укажите цель и срок":["Informe o valor-alvo e o prazo"],\
"Укажите, кто ставит цель":["Escolha quem define a meta"],\
"Встреча":["Reunião"],\
"заметка":["nota"],\
"Заметка":["Nota"],\
"Итог недели подведён":["Resumo da semana concluído"],\
"Итог недели: {first}":["A semana em resumo: ",["first"]],\
"Мешает: {text}":["O que atrapalha: ",["text"]],\
"Помогло: {text}":["O que ajudou: ",["text"]],\
"проблема":["problema"],\
"Проблема":["Problema"],\
"результат":["resultado"],\
"{title}: с {from} до {to}":[["title"],": de ",["from"]," a ",["to"]],\
"Запись не вернулась":["O registro não foi restaurado"],\
"Запись удалена":["Registro excluído"],\
"Невыполненное обещание прошлой недели перенесено в план.":["Um item não concluído da semana passada foi movido para o plano."],\
"Предложено по вашим целям: сначала отстающие и те, где давно не было замера.":["Sugerido a partir das suas metas: primeiro as atrasadas e as que não são medidas há um tempo."],\
"В профиле уже 20 ссылок":["Seu perfil já tem 20 links"],\
"Добавить ссылку":["Adicionar um link"],\
"Ссылка":["Link"],\
"Ссылка не сохранилась":["O link não foi salvo"],\
"Это не адрес страницы":["Este não é um endereço de página da web"],\
"Другие способы":["Outras opções"],\
"Открыть находку {position}":["Abrir o resultado ",["position"]],\
"Открыть страницу":["Abrir página"],\
"Отметьте здесь, что письмо ушло":["Marque aqui que você enviou a carta"],\
"Отправьте его со своей почты.":["Envie do seu próprio e-mail."],\
"Отправьте письмо сайту":["Envie um e-mail ao site"],\
"Письмо сайту об удалении":["Pedido de remoção ao site"],\
"Следующая находка":["Próximo resultado"],\
"Через 30 дней проверьте здесь, исчезла ли страница":["Em 30 dias, verifique aqui se a página saiu do ar"],\
"Не удалось отметить письмо.":["Não foi possível marcar a carta."],\
"Не удалось проверить находку.":["Não foi possível verificar o resultado."],\
"Не удалось сохранить ответ сайта.":["Não foi possível salvar a resposta do site."],\
"Ответ сайта":["Resposta do site"],\
"Письмо отправлено":["Carta enviada"],\
"Проверено <n>{checked}</n>":["Verificado <n>",["checked"],"</n>"],\
"Проверить находку":["Verificar o resultado"],\
"Проверить снова":["Verificar de novo"],\
"Сайт отказал":["O site recusou"],\
"Удалено · проверено <n>{done}</n>":["Removido · verificado <n>",["done"],"</n>"],\
"в пользу вас":["a seu favor"],\
"Добавить в опыт":["Adicionar à experiência"],\
"Добавлено в профиль":["Adicionado ao perfil"],\
"жалоба отправлена {asked}":["solicitação enviada ",["asked"]],\
"Находка убрана из сводки":["Resultado removido do resumo"],\
"не совпадает с резюме":["não confere com seu currículo"],\
"Не удалось добавить. Повторите.":["Não foi possível adicionar. Tente de novo."],\
"Отмечено: не проблема":["Marcado como não sendo um problema"],\
"Отмечено: это не ваша страница":["Marcado como não sendo sua página"],\
"разобрано":["revisado"],\
"Уже в профиле":["Já está no seu perfil"],\
"Это не проблема":["Não é um problema"],\
"{field}: «{foundValue}», в профиле — «{profileValue}»":[["field"],": “",["foundValue"],"”, seu perfil diz “",["profileValue"],"”"],\
"{title} · отказ":[["title"]," · recusado"],\
"Google: «Результаты с вашими данными», откроется в новой вкладке":["Google: “Resultados sobre você”, abre em uma nova aba"],\
"К сводке":["Voltar ao resumo"],\
"Находка {number} из {total}":["Resultado ",["number"]," de ",["total"]],\
"Находки больше нет":["Este resultado não existe mais"],\
"Не удалось скопировать. Выделите текст вручную.":["Não foi possível copiar. Selecione o texto manualmente."],\
"Ответ сайта <n>{date}</n>":["Resposta do site <n>",["date"],"</n>"],\
"Открыть страницу {title}, откроется в новой вкладке":["Abrir ",["title"],", abre em uma nova aba"],\
"Отмечено: это ваша страница":["Marcado como sua página"],\
"Письмо сайту":["E-mail para o site"],\
"Риск":["Risco"],\
"Форма Google":["Formulário do Google"],\
"Форма Яндекса":["Formulário do Yandex"],\
"Что видно":["O que está visível"],\
"Это моё":["Isto é meu"],\
"Яндекс: удаление по запросам с именем, откроется в новой вкладке":["Yandex: remoção de buscas pelo nome, abre em uma nova aba"],\
"В проверенных источниках ничего не нашли":["Não encontramos nada nas fontes que verificamos"],\
"Искать со ссылками":["Buscar com links"],\
"Полезное · {count}":["Útil · ",["count"]],\
"Проверено {checked}.":["Verificado ",["checked"],"."],\
"Рискового не нашли: {checked, plural, one {# категория} few {# категории} many {# категорий} other {# категории}}":["Nada arriscado encontrado: ",["checked","plural",{"one":["#"," categoria"],"other":["#"," categorias"]}]],\
"Что увидит работодатель":["O que os empregadores verão"],\
"Не удалось загрузить цифровой след.":["Não foi possível carregar sua presença online."],\
"Найдено":["Encontrado"],\
"Не найдено":["Não encontrado"],\
"Не проверено":["Não verificado"],\
"Открыть {site}, откроется в новой вкладке":["Abrir ",["site"],", abre em uma nova aba"],\
"Проверьте сами":["Verifique você mesmo"],\
"Ссылка {link} убрана":["Link ",["link"]," removido"],\
"Ссылка не вернулась":["O link não foi restaurado"],\
"Ссылка не убрана":["O link não foi removido"],\
"Ссылка убрана":["Link removido"],\
"Убрать {link}":["Remover ",["link"]],\
"Данные для поиска":["Dados para a busca"],\
"Данные для поиска не отмечены":["Nenhum dado de busca selecionado"],\
"Ищем по: {line}":["Buscando por: ",["line"]],\
"Ищем только по данным, которые вы отметили. Не пишем от вашего имени.":["Buscamos apenas pelos dados que você selecionar. Nunca escrevemos em seu nome."],\
"Начать поиск":["Iniciar busca"],\
"Проверено категорий":["Categorias verificadas"],\
"Разрешаю проверить, что обо мне видно в открытом доступе":["Permito que o OpenQareer verifique o que é público sobre mim"],\
"Что ищем и что не делаем":["O que procuramos e o que não fazemos"],\
"{title} — сайту {date}":[["title"],": ao site ",["date"]],\
"Жалоба отправлена":["Solicitação enviada"],\
"Ищем только с вашего согласия":["Só buscamos com o seu consentimento"],\
"Находки":["Resultados"],\
"Не удалось отозвать. Повторите.":["Não foi possível revogar. Tente de novo."],\
"Отозвать согласие?":["Revogar o consentimento?"],\
"Отозвать согласие? Проверки и находки удалятся.":["Revogar o consentimento? As verificações e os resultados serão excluídos."],\
"Последняя проверка":["Última verificação"],\
"Проверки и запросы":["Verificações e solicitações"],\
"Разобрать {count}":["Revisar ",["count"]],\
"Согласие дано":["Consentimento dado"],\
"Согласие дано {since}":["Consentimento dado ",["since"]],\
"{count, plural, =1 {имя} one {# имя} few {# имени} many {# имён} other {# имени}}":[["count","plural",{"1":["nome"],"one":["#"," nome"],"other":["#"," nomes"]}]],\
"{count, plural, =1 {место работы} one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"1":["empregador"],"one":["#"," empregador"],"other":["#"," empregadores"]}]],\
"{count, plural, =1 {ник} one {# ник} few {# ника} many {# ников} other {# ника}}":[["count","plural",{"1":["nome de usuário"],"one":["#"," nome de usuário"],"other":["#"," nomes de usuário"]}]],\
"{count, plural, =1 {почта} one {# почта} few {# почты} many {# почт} other {# почты}}":[["count","plural",{"1":["e-mail"],"one":["#"," e-mail"],"other":["#"," e-mails"]}]],\
"{count, plural, =1 {ссылка} one {# ссылка} few {# ссылки} many {# ссылок} other {# ссылки}}":[["count","plural",{"1":["link"],"one":["#"," link"],"other":["#"," links"]}]],\
"{count, plural, one {# категория не проверена} few {# категории не проверены} many {# категорий не проверены} other {# категории не проверены}}":[["count","plural",{"one":["#"," categoria não verificada"],"other":["#"," categorias não verificadas"]}]],\
"{count, plural, one {# находка} few {# находки} many {# находок} other {# находки}}":[["count","plural",{"one":["#"," resultado"],"other":["#"," resultados"]}]],\
"город":["cidade"],\
"ждёт вашего решения":["aguarda sua decisão"],\
"Здравствуйте! Прошу удалить мою учётную запись и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["Olá! Por favor, excluam minha conta e todos os dados associados a ela. Não uso mais o serviço e revogo meu consentimento para o tratamento dos meus dados pessoais."],\
"Здравствуйте! Прошу удалить мою учётную запись на странице {url} и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.":["Olá! Por favor, excluam minha conta em ",["url"]," e todos os dados associados a ela. Não uso mais o serviço e revogo meu consentimento para o tratamento dos meus dados pessoais."],\
"Здравствуйте. На вашем сайте опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Olá. O seu site mostra meus dados pessoais",["what"],". Por favor, remova-os e responda a este e-mail."],\
"Здравствуйте. На вашем сайте указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Olá. O seu site diz: ",["field"]," “",["foundValue"],"”. Isso está incorreto. O valor correto é “",["profileValue"],"”. Por favor, corrija e responda a este e-mail."],\
"Здравствуйте. На странице {url} опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.":["Olá. A página ",["url"]," mostra meus dados pessoais",["what"],". Por favor, remova-os e responda a este e-mail."],\
"Здравствуйте. На странице {url} указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.":["Olá. A página ",["url"]," diz: ",["field"]," “",["foundValue"],"”. Isso está incorreto. O valor correto é “",["profileValue"],"”. Por favor, corrija e responda a este e-mail."],\
"Прошу исправить данные":["Solicitação de correção dos meus dados"],\
"Прошу удалить мои данные":["Solicitação de exclusão dos meus dados"],\
"стоит убрать":["vale remover"],\
"{result} · проверено {checked}":[["result"]," · verificado ",["checked"]],\
"Ещё на месте":["Ainda está lá"],\
"Письмо отправлено {requested}":["Carta enviada ",["requested"]],\
"Сайт не ответил":["O site não respondeu"],\
"Удалено":["Removido"],\
"Не удалось начать поиск.":["Não foi possível iniciar a busca."],\
"Отметьте хотя бы одни данные для поиска.":["Selecione pelo menos um dado para a busca."],\
"{count}, разобрано {resolved}":[["count"],", ",["resolved"]," revisados"],\
"Вернуть {title}":["Restaurar ",["title"]],\
"дано {since}":["dado ",["since"]],\
"Жалоба отправлена {date}":["Solicitação enviada ",["date"]],\
"на рассмотрении":["em análise"],\
"Не удалось вернуть. Повторите.":["Não foi possível restaurar. Tente de novo."],\
"Отозвать согласие":["Revogar consentimento"],\
"Проверки и находки удалятся.":["As verificações e os resultados serão excluídos."],\
"Прошлая проверка":["Verificação anterior"],\
"скрыт":["oculto"],\
"удалено":["removido"],\
"{limit, plural, one {{count} из # ссылки} few {{count} из # ссылок} many {{count} из # ссылок} other {{count} из # ссылок}}":[["limit","plural",{"one":[["count"]," de ","#"," link"],"other":[["count"]," de ","#"," links"]}]],\
"Где ещё искать":["Onde mais buscar"],\
"нет находок":["sem resultados"],\
"Проверено источников":["Fontes verificadas"],\
"Проверка":["O que verificamos"],\
"Соцсети":["Redes sociais"],\
"Ссылка на страницу о вас":["Link para uma página sobre você"],\
"Увидите то же, что найдёт работодатель по вашему имени ":["Você verá o que um empregador encontra ao pesquisar seu nome "],\
"{found}. {toRemove} стоит убрать до откликов":[["found"],". ",["toRemove"]," para remover antes de se candidatar"],\
"Нашли {total, plural, one {# упоминание} few {# упоминания} many {# упоминаний} other {# упоминания}}":["Encontramos ",["total","plural",{"one":["#"," menção"],"other":["#"," menções"]}]],\
"{size, plural, one {# ссылке} few {# ссылкам} many {# ссылкам} other {# ссылкам}}":[["size","plural",{"one":["#"," link"],"other":["#"," links"]}]],\
"имени":["nome"],\
"нику":["nome de usuário"],\
"По {head} и {last}":["Por ",["head"]," e ",["last"]],\
"По {last}":["Por ",["last"]],\
"почте":["e-mail"],\
"Далее":["Avançar"],\
"Шаг {step} из {total}":["Etapa ",["step"]," de ",["total"]],\
"В подборке останутся вакансии, куда вы готовы идти.":["Você só verá vagas que realmente aceitaria."],\
"Вакансии подберутся под них, число видно сразу.":["As vagas recomendadas vão segui-los, e você vê na hora quantas são."],\
"Возвращайтесь сюда за ответами":["Volte aqui para ver as respostas"],\
"Выберите роль для поиска":["Escolha um cargo-alvo"],\
"Добавьте место работы":["Adicione um emprego ao seu perfil"],\
"Добавьте опыт в профиль":["Adicione sua experiência profissional"],\
"Задайте город, формат и деньги":["Defina sua cidade, formato de trabalho e salário"],\
"Закройте дела из списка":["Resolva os itens da sua lista"],\
"Нажмите «Вакансии» у роли и увидите, что на неё есть сейчас.":["Selecione Vagas ao lado de um cargo para ver o que está aberto agora."],\
"Нажмите «Изменить»: результаты и деньги попадут в резюме и письма.":["Selecione Editar para adicionar resultados e números. Eles irão para o currículo e as cartas de apresentação."],\
"Нажмите на процент":["Selecione o percentual de compatibilidade"],\
"Опыт добавится оттуда, и вы увидите, что в профиле LinkedIn поправить.":["Vamos adicionar sua experiência de lá e mostrar o que corrigir no seu perfil do LinkedIn."],\
"Отклик появится здесь со статусом, и вы увидите ответ работодателя.":["Você verá aqui o status e a resposta do empregador."],\
"Отклик уйдёт работодателю, а статус обновится в строке.":["Ela vai para o empregador, e o status é atualizado na sua lista."],\
"Отклик уйдёт с готовым письмом и резюме.":["Sua candidatura sai com carta de apresentação e currículo prontos."],\
"Откликнитесь из строки":["Candidate-se pela lista"],\
"Откликнитесь на вакансию":["Candidate-se a uma vaga"],\
"Откройте вакансии по роли":["Abra vagas de um cargo"],\
"Откройте новую вакансию":["Abra uma nova vaga"],\
"Письма и подбор вакансий станут точнее.":["Suas cartas de apresentação e vagas recomendadas ficarão mais precisas."],\
"Письмо и резюме соберутся под вакансию, отклик появится в «Откликах».":["Vamos adaptar sua carta de apresentação e seu currículo. Você encontra a candidatura em Candidaturas."],\
"Подготовьтесь к интервью":["Prepare-se para a entrevista"],\
"Подключите LinkedIn":["Conecte o LinkedIn"],\
"Позвали на интервью? Откройте подготовку":["Foi chamado para uma entrevista? Abra sua preparação"],\
"Получите вопросы и пробное интервью.":["Você receberá perguntas e uma entrevista simulada."],\
"Получите подборку вакансий с деньгами и совпадением.":["Você receberá vagas recomendadas com salário e percentual de compatibilidade."],\
"Получите подборку с деньгами и процентом совпадения.":["Você receberá vagas recomendadas com salário e percentual de compatibilidade."],\
"Поправьте место работы":["Edite sua experiência profissional"],\
"Проверьте письмо и откликнитесь":["Revise sua carta de apresentação e candidate-se"],\
"Проверьте письмо и отправьте":["Revise sua carta de apresentação e envie"],\
"Проверьте роли и город":["Confira seus cargos-alvo e sua cidade"],\
"Пройдите проверку навыков":["Faça uma verificação de habilidades"],\
"Результаты и деньги попадут в резюме и письма.":["Seus resultados e números irão para o currículo e as cartas de apresentação."],\
"Сравните деньги по ролям":["Compare salários por cargo"],\
"Статус каждого отклика обновится в его строке.":["O status de cada candidatura é atualizado na lista."],\
"У каждой строки готовое действие: откликнуться или открыть пост.":["Cada item está pronto para agir: candidatar-se a uma vaga ou abrir um post."],\
"Увидите деньги и совпадение с профилем и откликнетесь из строки.":["Você verá o salário e o quanto a vaga combina com seu perfil, e pode se candidatar direto da lista."],\
"Увидите, что совпало с вашим опытом и чего не хватает.":["Você verá o que combina com sua experiência e o que está faltando."],\
"Взять пример":["Usar um exemplo"],\
"Написать свой ответ":["Escrever minha própria resposta"],\
"Напишите ответ":["Escreva sua resposta"],\
"Сохранить ответ":["Salvar resposta"],\
"Верно — в отклик":["Correto, adicionar à candidatura"],\
"Верно, в отклик":["Correto, adicionar à candidatura"],\
"Договорённость":["O que foi combinado"],\
"Записано в отклик":["Salvo na candidatura"],\
"Из записи":["Da gravação"],\
"К следующей встрече":["Para a próxima reunião"],\
"Не записалось. Попробуйте ещё раз.":["Não foi salvo. Tente de novo."],\
"О чём договорились":["O que vocês combinaram"],\
"Повторить разбор":["Analisar de novo"],\
"Подготовить ответ":["Preparar uma resposta"],\
"Поправить":["Editar"],\
"Разбор вопросов не получился.":["Não foi possível analisar as perguntas."],\
"Что договорились":["O que vocês combinaram"],\
"Ваши заметки":["Suas anotações"],\
"Внести оффер":["Adicionar proposta"],\
"Разбор не сохранился. Попробуйте ещё раз.":["Não foi possível salvar a análise. Tente de novo."],\
"Разбор сохранён":["Análise salva"],\
"Сохранить разбор":["Salvar análise"],\
"Интервью по этому отклику ещё не записано.":["Nenhuma entrevista salva para esta candidatura ainda."],\
"Как прошло интервью":["Como foi a entrevista"],\
"Как прошло интервью, своими словами":["Como foi a entrevista, com suas próprias palavras"],\
"Разбор не загрузился.":["A análise não carregou."],\
"был готов":["preparado"],\
"было готово":["preparado"],\
"Ваша доля речи":["Seu tempo de fala"],\
"Ваша доля речи {candidate, plural, one {# процент} few {# процента} many {# процентов} other {# процента}}":["Seu tempo de fala: ",["candidate"]," por cento"],\
"Ваша доля речи <strong>{candidate} %</strong> · интервьюер <b>{interviewer} %</b>":["Você falou <strong>",["candidate"],"%</strong> · entrevistador <b>",["interviewer"],"%</b>"],\
"интервьюер <b>{percent} %</b>":["entrevistador <b>",["percent"],"%</b>"],\
"нужен ответ":["resposta necessária"],\
"Открыть расшифровку на {at}":["Abrir transcrição em ",["at"]],\
"Пауз дольше 3 с":["Pausas acima de 3 s"],\
"Расшифровка · {duration}":["Transcrição · ",["duration"]],\
"слов в минуту":["palavras por minuto"],\
"Темп":["Ritmo"],\
"темп <b>{tempo}</b> слов в минуту · пауз дольше 3 с: <b>{pauses}</b>":["ritmo <b>",["tempo"],"</b> palavras por minuto · pausas acima de 3 s: <b>",["pauses"],"</b>"],\
"Что поправить: {fix}":["O que melhorar: ",["fix"]],\
"Загружаем разбор…":["Carregando análise…"],\
"Загрузить файл":["Enviar um arquivo"],\
"Записать интервью":["Gravar entrevista"],\
"Записи этого интервью ещё нет.":["Esta entrevista ainda não tem gravação."],\
"запись {durationText}":["gravação ",["durationText"]],\
"Запись не расшифровалась.":["Não foi possível transcrever a gravação."],\
"Идёт запись…":["Gravando…"],\
"интервью {when}":["entrevista ",["when"]],\
"Когда интервью?":["Quando é a entrevista?"],\
"Открыть: интервью":["Abrir entrevista"],\
"Разбираем вопросы…":["Analisando as perguntas…"],\
"Расшифровываем запись…":["Transcrevendo a gravação…"],\
"Что спросили и как прошло":["O que perguntaram e como foi"],\
"Голоса":["Vozes"],\
"Запись или файл":["Gravar ou enviar"],\
"Разбор":["Análise"],\
"Шаги разбора записи":["Etapas da análise da gravação"],\
"Загрузить запись":["Enviar uma gravação"],\
"Записать в приложении":["Gravar no app"],\
"Как разобрать интервью":["Como analisar a entrevista"],\
"Разобрать запись":["Analisar a gravação"],\
"Рассказать своими словами":["Contar com suas próprias palavras"],\
"Своими словами":["Com suas próprias palavras"],\
"Добавить отзыв":["Adicionar feedback"],\
"Отзыв не сохранился. Попробуйте ещё раз.":["Não foi possível salvar o feedback. Tente de novo."],\
"Отзыв работодателя":["Feedback do empregador"],\
"Интервью: {title}. Выбрать другое":["Entrevista: ",["title"],". Escolher outra"],\
"Список интервью не загрузился.":["Suas entrevistas não carregaram."],\
"Напишите ответ своими словами":["Escreva a resposta com suas próprias palavras"],\
"Не расслышали. Скажите ещё раз или ответьте текстом.":["Não entendemos. Diga de novo ou digite sua resposta."],\
"Нет доступа к микрофону. Разрешите его в настройках или ответьте текстом.":["Sem acesso ao microfone. Permita-o nas configurações ou digite sua resposta."],\
"interview.answer":["Enviar resposta"],\
"Вопрос {value} из {total}":["Pergunta ",["value"]," de ",["total"]],\
"Закончить":["Concluir"],\
"Не получилось. Попробуйте ещё раз.":["Não funcionou. Tente de novo."],\
"Ответить ещё раз":["Responder de novo"],\
"Разбираем ответ…":["Analisando sua resposta…"],\
"Готовим вопросы…":["Preparando perguntas…"],\
"Закончить его и начать это":["Encerrar aquela e começar esta"],\
"Интервью пока не назначено ни по одному отклику.":["Nenhuma entrevista agendada ainda."],\
"К подготовке":["Ir para a preparação"],\
"Не закончено пробное интервью «{value}».":["Você tem uma entrevista simulada inacabada: “",["value"],"”."],\
"Не получилось закончить прошлое интервью. Попробуйте ещё раз.":["Não foi possível encerrar a entrevista anterior. Tente de novo."],\
"Пробное интервью — на платном тарифе.":["As entrevistas simuladas fazem parte dos planos pagos."],\
"Пробное интервью закончено.":["Entrevista simulada concluída."],\
"Пробное интервью на платном тарифе.":["As entrevistas simuladas fazem parte dos planos pagos."],\
"Пробное интервью не открылось.":["A entrevista simulada não abriu."],\
"Закончить и разобрать":["Concluir e analisar"],\
"Критерии":["Critérios"],\
"Не получилось сохранить ответ. Попробуйте ещё раз.":["Não foi possível salvar sua resposta. Tente de novo."],\
"Подсказка":["Dica"],\
" Расшифровываем…":[" Transcrevendo…"],\
"Ваш ответ, расшифровка по мере речи":["Sua resposta, transcrita enquanto você fala"],\
"Не получилось сохранить схему. Попробуйте ещё раз.":["Não foi possível salvar o diagrama. Tente de novo."],\
"Открыть памятку":["Abrir roteiro"],\
"Пример сильного ответа":["Exemplo de uma boa resposta"],\
"Разбор не открылся.":["A análise não abriu."],\
"Разбор помог?":["Esta análise ajudou?"],\
"Сохранить схему в подготовку":["Salvar diagrama na preparação"],\
"Схема из вашего ответа":["Diagrama da sua resposta"],\
"Схема сохранена в подготовку.":["Diagrama salvo na preparação."],\
"Вернуться к ответу":["Voltar à resposta"],\
"Готовим задачу…":["Preparando sua tarefa…"],\
"Пробные интервью на этом тарифе закончились.":["Você usou todas as entrevistas simuladas deste plano."],\
"Тренировка не началась. Попробуйте ещё раз.":["O treino não começou. Tente de novo."],\
"Тренировка не открылась.":["O treino não abriu."],\
"Шаги тренировки":["Etapas do treino"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}} на ответ":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["minuto"],"other":["minutos"]}]," para responder"],\
"Голосом":["Por voz"],\
"Как отвечать":["Como responder"],\
"По должности из отклика.":["Com base no cargo da sua candidatura."],\
"По должности: в сохранённом описании вакансии нет деталей о системе.":["Com base no cargo: a descrição salva não tem detalhes sobre o sistema."],\
"Пробные интервью: без лимита":["Entrevistas simuladas: sem limite"],\
"Пробные интервью: осталось {remaining} из {limit}":["Entrevistas simuladas: restam ",["remaining"]," de ",["limit"]],\
"Текстом":["Digitando"],\
"Что важно в задаче":["O que importa nesta tarefa"],\
"Данных о компании нет.":["Sem informações sobre a empresa."],\
"Не удалось скопировать":["Não foi possível copiar"],\
"Памятка к интервью":["Roteiro da entrevista"],\
"Памятка скопирована":["Roteiro copiado"],\
"Что известно о компании":["Sobre a empresa"],\
"<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}}":["<b>",["minutes"],"</b> ",["minutes","plural",{"one":["minuto"],"other":["minutos"]}]],\
"Вопросы общие, по должности.":["São perguntas gerais para este cargo."],\
"Ещё к интервью":["Mais para a entrevista"],\
"Запись интервью для разбора":["Gravação da entrevista para análise"],\
"Интервью пока не назначено":["Nenhuma entrevista agendada ainda"],\
"Интервью пока не назначено ни по одному отклику":["Nenhuma entrevista agendada ainda"],\
"Как записать":["Como gravar"],\
"Ожидания по зарплате":["Expectativas salariais"],\
"от {amount} {sign}":["a partir de ",["sign"],["amount"]],\
"Подготовка не загрузилась.":["A preparação da entrevista não carregou."],\
"Пробное интервью":["Entrevista simulada"],\
"Пробное интервью · тема {label}":["Entrevista simulada · tema: ",["label"]],\
"Спросите сами":["Pergunte a eles"],\
"Тренировка":["Treino"],\
"Дата не указана":["Sem data definida"],\
"Шаги":["Etapas"],\
"Записать интервью для разбора":["Gravar a entrevista para análise"],\
"Запись интервью":["Gravação da entrevista"],\
"Начать запись":["Iniciar gravação"],\
"Отметьте обе галочки, чтобы начать запись.":["Marque as duas caixas para começar a gravar."],\
"Скопировать фразу":["Copiar frase"],\
"Собеседник предупреждён":["Avisei o entrevistador"],\
"Фраза скопирована":["Frase copiada"],\
"Я записываю разговор для себя, чтобы потом разобрать ответы":["Estou gravando esta conversa para mim, para rever minhas respostas depois"],\
"Во время звонка":["Durante a chamada"],\
"Запись звонка есть в приложении для macOS 15 и новее.":["A gravação de chamadas está disponível no app para macOS 15 ou posterior."],\
"Запись звонка есть в приложении для macOS 15 и новее. Здесь можно загрузить файл записи.":["A gravação de chamadas está disponível no app para macOS 15 ou posterior. Aqui você pode enviar uma gravação."],\
"Запись не открылась.":["A gravação não abriu."],\
"Запись остановилась · сохранено {duration}":["A gravação parou · ",["duration"]," salvos"],\
"Запись остановилась, сохранено {duration}":["A gravação parou, ",["duration"]," salvos"],\
"Идёт запись · <b>{time}</b>":["Gravando · <b>",["time"],"</b>"],\
"Окно звонка остаётся у вас на экране":["A janela da chamada continua na sua tela"],\
"Остановить":["Parar"],\
"После звонка":["Depois da chamada"],\
"Продолжить запись":["Retomar gravação"],\
"Что будет в разборе":["O que a análise inclui"],\
"Другой файл":["Escolher outro arquivo"],\
"Расшифровка":["Transcrição"],\
"Расшифровываем":["Transcrevendo"],\
"Расшифровываем · {percent} %":["Transcrevendo · ",["percent"],"%"],\
"Блоки появятся, когда вы назовёте части системы.":["Os blocos aparecem quando você nomeia as partes do sistema."],\
"Выше":["Subir"],\
"Добавить блок":["Adicionar bloco"],\
"Название блока":["Nome do bloco"],\
"Ниже":["Descer"],\
"Новый блок":["Novo bloco"],\
"Переименовать":["Renomear"],\
"Схема по вашему ответу":["Diagrama baseado na sua resposta"],\
"Схема по вашему ответу, блоки по порядку":["Diagrama baseado na sua resposta, blocos em ordem"],\
"Пробные интервью":["Entrevistas simuladas"],\
"Пробные интервью — с {plan} · <b>{count}</b> в месяц":["As entrevistas simuladas começam no ",["plan"]," · <b>",["count"],"</b> por mês"],\
"Пробные интервью с {plan} · <b>{count}</b> в месяц":["Entrevistas simuladas a partir do ",["plan"]," · <b>",["count"],"</b> por mês"],\
"interview.upload.sending":["Enviando"],\
"Загружаем":["Enviando"],\
"Выбрать файл":["Escolher um arquivo"],\
"Голоса не разделились.":["Não foi possível distinguir as vozes."],\
"Загружаем запись…":["Enviando a gravação…"],\
"Загрузите запись интервью":["Envie uma gravação da entrevista"],\
"Загрузка не открылась.":["O envio não abriu."],\
"Запись загружена":["Gravação enviada"],\
"Запись загружена. Отметьте, кто говорит":["Gravação enviada. Marque quem está falando"],\
"Имя не сохранилось. Попробуйте ещё раз.":["Não foi possível salvar o nome. Tente de novo."],\
"Имя собеседника":["Nome do entrevistador"],\
"К разбору":["Voltar à análise"],\
"Отметьте, кто говорит":["Marque quem está falando"],\
"Собеседник":["Entrevistador"],\
"«{quote}»":["“",["quote"],"”"],\
"<b>{percent} %</b> речи":["<b>",["percent"],"%</b> do tempo de fala"],\
"Голос 1 — это вы?":["A voz 1 é você?"],\
"Голос 1: это вы?":["A voz 1 é você?"],\
"Голос 2":["Voz 2"],\
"Голос 2 — интервьюер":["A voz 2 é o entrevistador"],\
"Голос 2 — это вы":["A voz 2 é você"],\
"Голос 2: интервьюер":["Voz 2: entrevistador"],\
"Голос 2: это вы":["Voz 2: você"],\
"Голоса не сохранились. Попробуйте ещё раз.":["Não foi possível salvar as vozes. Tente de novo."],\
"Да, это я":["Sim, sou eu"],\
"Подтвердить голоса":["Confirmar vozes"],\
"Чей голос":["De quem é a voz"],\
"· необязательно":["· opcional"],\
"Готовиться":["Preparar"],\
"Дата и время":["Data e hora"],\
"Интервью не записалось. Попробуйте ещё раз.":["Não foi possível salvar a entrevista. Tente de novo."],\
"Интервью уже было":["A entrevista já aconteceu"],\
"Например, {example}":["Por exemplo, ",["example"]],\
"Например, видеозвонок":["Por exemplo, videochamada"],\
"Например, видеозвонок с техническим директором":["Por exemplo, videochamada com o CTO"],\
"Запись длиннее трёх часов. Загрузите файл одного интервью.":["A gravação tem mais de três horas. Envie um arquivo com uma entrevista só."],\
"Запись не загрузилась. Проверьте связь и загрузите файл ещё раз.":["A gravação não foi enviada. Confira sua conexão e envie o arquivo de novo."],\
"Файл не открылся. Подойдёт запись в m4a, mp3, wav или ogg.":["Não foi possível abrir o arquivo. Use uma gravação em m4a, mp3, wav ou ogg."],\
"Запись звонка работает на macOS 15 и новее.":["A gravação de chamadas exige macOS 15 ou posterior."],\
"Запись не началась. Попробуйте ещё раз.":["A gravação não começou. Tente de novo."],\
"Разрешите приложению доступ к микрофону.":["Permita que o app use seu microfone."],\
"Разрешите приложению запись звука с экрана.":["Permita que o app grave o áudio da tela."],\
"В вакансии":["No anúncio da vaga"],\
"Кто ведёт":["Recrutador"],\
"Чем занята":["O que faz"],\
"{max} КБ":[["max"]," KB"],\
"{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}":[["minutes","plural",{"one":["#"," minuto"],"other":["#"," minutos"]}]],\
"{minutes} мин":[["minutes"]," min"],\
"{minutes} мин {rest} с":[["minutes"]," min ",["rest"]," s"],\
"{round} МБ":[["round"]," MB"],\
"{seconds} с":[["seconds"]," s"],\
"интервью {day}":["entrevista ",["day"]],\
"Интервьюер":["Entrevistador"],\
"собеседник: {name}":["com ",["name"]],\
"Считаем по расшифровке записи от {day}: {duration}, голоса не разделены. Только слова, паузы и темп":["Com base na transcrição da gravação de ",["day"],": ",["duration"],", vozes não separadas. Contamos apenas palavras, pausas e ritmo"],\
"Считаем по расшифровке записи от {day}: {duration}, два голоса. Только слова, паузы и темп":["Com base na transcrição da gravação de ",["day"],": ",["duration"],", duas vozes. Contamos apenas palavras, pausas e ritmo"],\
"Ответа пока нет":["Ainda sem resposta"],\
"вопрос {value} из {total}":["pergunta ",["value"]," de ",["total"]],\
"Выбор объяснён":["Escolha explicada"],\
"добавить":["adicionar"],\
"есть":["coberto"],\
"Работа под нагрузкой и сбои":["Carga e falhas"],\
"Результат назван":["Resultado informado"],\
"Ситуация и ваша роль":["Situação e seu papel"],\
"Требования уточнены":["Requisitos esclarecidos"],\
"уточнить":["esclarecer"],\
"Части системы":["Partes do sistema"],\
"Что сделали вы":["O que você fez"],\
"{count, plural, =1 {Один блок} =2 {Два блока} =3 {Три блока} =4 {Четыре блока} =5 {Пять блоков} =6 {Шесть блоков} =7 {Семь блоков} =8 {Восемь блоков} =9 {Девять блоков} =10 {Десять блоков} one {# блок} few {# блока} many {# блоков} other {# блока}}":[["count","plural",{"one":["#"," bloco"],"other":["#"," blocos"]}]],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: {closed, plural, =1 {один закрыт} =2 {два закрыты} =3 {три закрыты} other {# закрыты}}, {open, plural, =1 {один} =2 {два} =3 {три} other {#}} — не полностью":[["total","plural",{"one":["#"," critério"],"other":["#"," critérios"]}],": ",["closed"]," atendidos, ",["open"]," não totalmente"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все — не полностью":[["total","plural",{"one":["#"," critério"],"other":["#"," critérios"]}],": nenhum totalmente atendido"],\
"{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все закрыты":[["total","plural",{"one":["#"," critério"],"other":["#"," critérios"]}],": todos atendidos"],\
"Архитектура":["Arquitetura"],\
"Из ответа: «{shortQuote}»":["Da sua resposta: “",["shortQuote"],"”"],\
"Компромиссы":["Trade-offs"],\
"Контроль":["Verificações"],\
"не звучало":["não mencionado"],\
"не хватило":["faltou"],\
"Пока не звучало":["Ainda não mencionado"],\
"прозвучало":["mencionado"],\
"Решение":["Decisão"],\
"Требования":["Requisitos"],\
"Цели и ограничения":["Metas e restrições"],\
"частично":["em parte"],\
"Эксплуатация":["Operação"],\
"{pay} на руки":[["pay"]," líquido"],\
"{pay} на руки, вилка вакансии {vacancyPay}":[["pay"]," líquido, faixa da vaga: ",["vacancyPay"]],\
"{ready, plural, one {Готов ответ} few {Готовы ответы} many {Готовы ответы} other {Готовы ответы}} на {ready} из {total, plural, one {# вопроса} few {# вопросов} many {# вопросов} other {# вопроса}}":[["ready"]," de ",["total","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}]," respondidas"],\
"Вопросы из описания вакансии, на которую вы откликнулись":["Perguntas baseadas na descrição da vaga à qual você se candidatou"],\
"не указана":["não informada"],\
"Ожидания из вашего профиля. В вакансии вилка не указана. Текущий доход в ответ не входит":["Com base nas expectativas do seu perfil. O anúncio da vaga não informa uma faixa salarial. Sua remuneração atual não faz parte da resposta"],\
"Ожидания из вашего профиля. Текущий доход в ответ не входит":["Com base nas expectativas do seu perfil. Sua remuneração atual não faz parte da resposta"],\
"Описания этой вакансии нет, поэтому вопросы общие, по должности.":["Esta vaga não tem descrição, então estas são perguntas gerais para o cargo."],\
"Ответ готов":["Resposta pronta"],\
"Пример: {example}":["Exemplo: ",["example"]],\
"дата не указана":["sem data definida"],\
"интервью {when}, прошло":["entrevista ",["when"],", já passou"],\
"Дата и время в виде {example}":["Digite a data e a hora assim: ",["example"]],\
"Укажите дату и время":["Informe a data e a hora"],\
"Эта дата ещё не наступила":["Esta data ainda não chegou"],\
"Эта дата уже прошла":["Esta data já passou"],\
"Слушаю…":["Ouvindo…"],\
"дд.мм.гггг":["dd/mm/aaaa"],\
"action.undo":["Desfazer"],\
"Дата в виде дд.мм.гггг":["Digite a data como dd/mm/aaaa"],\
"Не позже {date}":["No máximo até ",["date"]],\
"<b>Попросить передать резюме</b> в «{company}»":["<b>Pedir que repassem seu currículo</b> à ",["company"]],\
"<b>Попросить представить</b> в «{company}»":["<b>Pedir uma apresentação</b> à ",["company"]],\
"Варианты сообщения":["Versões da mensagem"],\
"Поправьте письмо, отправьте в LinkedIn и нажмите «{sentLabel}».":["Edite a mensagem, envie pelo LinkedIn e selecione “",["sentLabel"],"”."],\
"Скопировать и открыть LinkedIn":["Copiar e abrir o LinkedIn"],\
"Готовим черновик…":["Preparando um rascunho…"],\
"Одобрить и отправить":["Aprovar e enviar"],\
"Письмо: {recipientName}":["Mensagem: ",["recipientName"]],\
"Черновик":["Rascunho"],\
"Резюме под вакансию, PDF":["Currículo adaptado, PDF"],\
"Адреса профиля нет.":["Não há link do perfil."],\
"Не получилось подготовить сообщение: {recipientName}.":["Não foi possível preparar a mensagem: ",["recipientName"],"."],\
"Текст не скопировался — выделите и скопируйте его.":["O texto não foi copiado. Selecione e copie."],\
"Текст скопирован — отправьте в LinkedIn.":["Texto copiado. Envie pelo LinkedIn."],\
"Черновик не убран.":["O rascunho não foi removido."],\
"Валюта денег":["Moeda do salário"],\
"доллары":["dólares americanos"],\
"евро":["euros"],\
"Как в вакансии":["Como na vaga"],\
"Курс ЦБ на {day}: 1 $ = {usd} ₽, 1 € = {eur} ₽. Нет курса: исходная сумма без «≈»":["Câmbio em ",["day"],": US$1 = ₽",["usd"],", €1 = ₽",["eur"],". Sem cotação, você vê o valor original sem “≈”"],\
"Курса ЦБ нет. Суммы показаны в исходной валюте, без «≈».":["O câmbio não está disponível. Os valores aparecem na moeda original, sem “≈”."],\
"Пересчёт по курсу ЦБ на {date}: {pairs}. Нет курса — исходная сумма без «≈».":["Convertido pelo câmbio de ",["date"],": ",["pairs"],". Se não houver cotação, o valor original aparece sem “≈”."],\
"рубли":["rublos"],\
"Оклад":["Salário"],\
"Подготовить встречное":["Preparar uma contraproposta"],\
"Разобрать торг с живым консультантом":["Planeje sua negociação com um consultor humano"],\
"Указать налог":["Informar imposto"],\
"{months} мес. по {probationPay} и {rest} мес. по {basePay}":[["months"]," meses a ",["probationPay"]," e ",["rest"]," meses a ",["basePay"]],\
"Бонус":["Bônus"],\
"в среднем {amount} в месяц":[["amount"]," por mês em média"],\
"Год = оклад за год + бонус. Месяц = год ÷ 12. Если на испытательном другой оклад, он учтён за его месяцы. Пересчитывается, пока вы вносите числа.":["Ano = salário anual + bônus. Mês = ano ÷ 12. Se o seu salário for diferente durante o período de experiência, esses meses usam esse valor. O total é atualizado enquanto você digita."],\
"Доход за год по формуле":["Remuneração anual estimada"],\
"Оклад за год":["Salário anual"],\
"Считаем по формуле":["Como calculamos"],\
"offer.accepted":["Aceitar"],\
"Думаю":["Pensando"],\
"Отказываюсь":["Recusar"],\
"Перейти в «Работаю»":["Mudar para “Trabalhando”"],\
"Решение записано":["Decisão salva"],\
"Решение не записалось":["Não foi possível salvar sua decisão"],\
"Решение по офферу: {company}":["Decisão sobre a proposta: ",["company"]],\
"Бенефиты (через запятую)":["Benefícios (separe com vírgulas)"],\
"В год":["Por ano"],\
"В месяц":["Por mês"],\
"Валюта":["Moeda"],\
"Годовой бонус / премия":["Bônus anual"],\
"ДМС со стоматологией, оплата спорта, техника":["Plano de saúde e odontológico, academia, equipamentos"],\
"Если отличается от оклада":["Se for diferente do seu salário"],\
"из письма, проверьте":["do e-mail, confira"],\
"Испытательный срок (мес.)":["Período de experiência (meses)"],\
"Налог, %":["Imposto, %"],\
"Например, 13":["Por exemplo, 13"],\
"Например, 300000":["Por exemplo, 300000"],\
"Например, 500000":["Por exemplo, 500000"],\
"Например, Вектор Банк":["Por exemplo, Banco Vetor"],\
"Например, руководитель разработки":["Por exemplo, gerente de engenharia"],\
"Оклад на испытательном":["Salário durante o período de experiência"],\
"Период оклада":["Período do salário"],\
"Риски и нюансы (через запятую)":["Riscos e ressalvas (separe com vírgulas)"],\
"Серая премия, частые переработки, обязательный офис":["Bônus informal, horas extras frequentes, dias presenciais obrigatórios"],\
"Срок ответа":["Prazo de resposta"],\
"Укажите срок от 0 до 12 месяцев":["Informe de 0 a 12 meses"],\
"В письме не нашли условий. Заполните поля сами.":["Não encontramos condições no e-mail. Preencha os campos você mesmo."],\
"Вставить текст письма с оффером":["Colar o e-mail da proposta"],\
"Вставьте текст письма с оффером.":["Cole o texto do e-mail da proposta."],\
"Найденное в письме подставим в поля ниже. Проверьте каждое.":["Vamos preencher os campos abaixo com o que encontrarmos no e-mail. Confira cada um."],\
"Подставили из письма. Проверьте поля в рамке.":["Preenchido a partir do e-mail. Confira os campos destacados."],\
"Проверьте каждое поле.":["Confira cada campo."],\
"Разобрать текст":["Ler o texto"],\
"Текст остаётся у вас. Что нашли в письме, подставим в поля ниже — проверьте каждое.":["O texto fica com você. Vamos preencher os campos abaixo com o que encontrarmos no e-mail. Confira cada um."],\
"Что будет с текстом":["O que acontece com o texto"],\
"{text} на руки":[["text"]," líquido"],\
"Загружаем оффер…":["Carregando a proposta…"],\
"К офферам":["Voltar às propostas"],\
"Новый оффер":["Nova proposta"],\
"ответ до {due}":["resposta até ",["due"]],\
"Оффер не загрузился.":["A proposta não carregou."],\
"Оффер принят?":["Aceitou a proposta?"],\
"Поля оффера":["Campos da proposta"],\
"Принял оффер, перейти в «Работаю»":["Aceitei, mudar para “Trabalhando”"],\
"Решение не записалось. Попробуйте ещё раз.":["Não foi possível salvar sua decisão. Tente de novo."],\
"Такого оффера нет":["Não encontramos esta proposta"],\
"Условия":["Condições"],\
"Условия не сохранились":["Não foi possível salvar as condições"],\
"Условия оффера":["Condições da proposta"],\
"Все 6 условий рядом":["Todas as 6 condições lado a lado"],\
"Добавить оффер":["Adicionar uma proposta"],\
"Загружаем офферы…":["Carregando suas propostas…"],\
"Оклад на руки":["Salário líquido"],\
"Откуда берутся офферы":["De onde vêm as propostas"],\
"Оффер из отклика появится сам, когда вы отметите ответ работодателя. Пришёл вне откликов — добавьте вручную или вставьте текст письма: поля заполним, вы проверите.":["Uma proposta aparece aqui quando você marca a resposta do empregador na candidatura. Se ela chegou de outra forma, adicione você mesmo ou cole o e-mail. Preencheremos os campos para você conferir."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя.":["Uma proposta aparece aqui quando você marca a resposta do empregador na candidatura."],\
"Оффер из отклика появится, когда вы отметите ответ работодателя. Другой оффер добавьте вручную или вставьте текст письма.":["Uma proposta aparece aqui quando você marca a resposta do empregador na candidatura. Adicione qualquer outra proposta você mesmo ou cole o e-mail."],\
"Офферов нет":["Nenhuma proposta"],\
"Офферы не загрузились.":["Suas propostas não carregaram."],\
"Указать налог, пересчитаем на руки":["Informe seu imposto para ver o valor líquido"],\
"Условие":["Condição"],\
"Условия сохранены":["Condições salvas"],\
"Налог от 0 до {max} %":["O imposto deve ficar entre 0 e ",["max"],"%"],\
"От 0 до 12 месяцев":["De 0 a 12 meses"],\
"{amount} в год":[["amount"]," por ano"],\
"{amount} до налога":[["amount"]," antes do imposto"],\
"{company} ниже вашей планки":[["company"]," está abaixo do seu mínimo"],\
"{company} платит больше":[["company"]," paga mais"],\
"{count, plural, one {# оклад} few {# оклада} many {# окладов} other {# оклада}} в год":[["count","plural",{"one":["#"," salário mensal"],"other":["#"," salários mensais"]}]," por ano"],\
"{day} {year}":[["day"]," de ",["year"]],\
"{value} {code}":[["code"]," ",["value"]],\
"{value} {unit}":[["unit"],["value"]],\
"{value} млн {unit}":[["unit"],["value"]," mi"],\
"{value} тыс. {unit}":[["unit"],["value"]," mil"],\
"Все {count} выше вашей планки":["Todas as ",["count"]," estão acima do seu mínimo"],\
"Выход":["Data de início"],\
"Выше вашей планки":["Acima do seu mínimo"],\
"Испытательный срок {months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}":[["months","plural",{"one":["#"," mês"],"other":["#"," meses"]}]," de período de experiência"],\
"Компания не указана":["Empresa não informada"],\
"не указан":["não informado"],\
"нет":["nenhum"],\
"Оба выше вашей планки":["Ambas estão acima do seu mínimo"],\
"Ответить до":["Responder até"],\
"Оффер: {company}":["Proposta: ",["company"]],\
"Риски":["Riscos"],\
"Сравните офферы":["Compare suas propostas"],\
"Автоподнятие резюме":["Subir o currículo automaticamente"],\
"Аналитика резюме":["Análise do currículo"],\
"Мои связи":["Minhas conexões"],\
"Оптимизация профиля":["Otimização do perfil"],\
"Посты и комментарии":["Posts e comentários"],\
"Работает в приложении":["Funciona no app"],\
"Скачать для macOS":["Baixar para macOS"],\
"Скачать для Windows":["Baixar para Windows"],\
"Что вас ждёт в приложении":["O que você encontra no app"],\
"Показать {total} {count, plural, one {контакт} few {контакта} many {контактов} other {контакта}}":["Mostrar ",["total"]," ",["count","plural",{"one":["contato"],"other":["contatos"]}]],\
"Фильтр: {kind}":["Filtro: ",["kind"]],\
"Фильтры контактов":["Filtros de contatos"],\
"Найти компанию":["Buscar empresa"],\
"общих знакомых нет":["sem contatos em comum"],\
"Закрыть фильтры":["Fechar filtros"],\
"Сортировка · {sortLabel}":["Ordem · ",["sortLabel"]],\
"Имя, компания, должность":["Nome, empresa, cargo"],\
"Поиск по контактам":["Buscar contatos"],\
"{count, plural, one {<num>#</num> человек, который нанимает} few {<num>#</num> человека, которые нанимают} many {<num>#</num> человек, которые нанимают} other {<num>#</num> человека, которые нанимают}}":[["count","plural",{"one":["<num>","#","</num> pessoa que contrata"],"other":["<num>","#","</num> pessoas que contratam"]}]],\
"Загружаем контакты…":["Carregando contatos…"],\
"Никого не нашли":["Ninguém encontrado"],\
"Обновить из LinkedIn":["Atualizar pelo LinkedIn"],\
"Связей пока нет":["Ainda não há conexões"],\
"Связи не загрузились":["As conexões não carregaram"],\
"{label} · {count}":[["label"]," · ",["count"]],\
"Знакомы":["Você conhece"],\
"не писали":["sem contato"],\
"Не писали":["Sem contato"],\
"Нет общих":["Ninguém em comum"],\
"ответил":["respondeu"],\
"писали":["contatado"],\
"Писали":["Contatado"],\
"писали {value}":["contatado ",["value"]],\
"Связь":["Conexão"],\
"Сначала: компании из подборки":["Primeiro: empresas das suas vagas recomendadas"],\
"Сначала: по имени":["Primeiro: por nome"],\
"Сначала: по последнему контакту":["Primeiro: pelo último contato"],\
"Через знакомого":["Por alguém que você conhece"],\
" не подключён":[" não conectado"],\
"Площадка":["Plataforma"],\
"Загружаем состояние поднятия":["Carregando o estado da subida"],\
"Не получилось, попробуйте ещё раз":["Não deu certo. Tente novamente"],\
"Состояние поднятия не загрузилось":["O estado da subida não carregou"],\
"Аналитика":["Análise"],\
"Данных по резюме пока нет":["Ainda não há dados do currículo"],\
"Загружаем hh.ru…":["Carregando o hh.ru…"],\
"Не удалось загрузить hh.ru":["Não foi possível carregar o hh.ru"],\
"Откуда данные":["De onde vêm os dados"],\
"hh.ru, список резюме, прочитан {read}.":["hh.ru, lista de currículos, lida ",["read"],"."],\
"hh.ru, страница резюме «{title}», прочитана {read}.":["hh.ru, página do currículo “",["title"],"”, lida ",["read"],"."],\
"Подключение hh.ru и журнал действий OpenQareer.":["Conexão com o hh.ru e registro de ações do OpenQareer."],\
"Поднятий сегодня":["Subidas hoje"],\
"Последнее поднятие":["Última subida"],\
"Профиль загружен с hh.ru":["Perfil carregado do hh.ru"],\
"Резюме прочитаны":["Currículos lidos"],\
"Войдите в hh.ru заново":["Entre no hh.ru novamente"],\
"Не поднято":["Não foi subido"],\
"Не поднято: у этого резюме на hh.ru нет кнопки «Поднять в поиске»":["Não foi subido: o hh.ru não mostra o botão de subir para este currículo"],\
"Не поднято: этого резюме нет в вашем списке на hh.ru":["Não foi subido: este currículo não está na sua lista no hh.ru"],\
"Пауза до {time}: hh.ru попросил капчу":["Pausado até ",["time"],": o hh.ru pediu um captcha"],\
"Резюме будет поднято":["O currículo será subido"],\
"Резюме будет поднято · первое ≈ {time}":["O currículo será subido · primeira ≈ ",["time"]],\
"Резюме будет поднято · следующее ≈ {time}":["O currículo será subido · próximo ≈ ",["time"]],\
"Резюме поднято · {time}":["Currículo subido · ",["time"]],\
"Резюме поднято · {time}, следующее ≈ {next}":["Currículo subido · ",["time"],", próximo ≈ ",["next"]],\
"{name} ответил":[["name"]," respondeu"],\
"Журнал LinkedIn":["Registro do LinkedIn"],\
"Загружаем журнал…":["Carregando registro de atividades…"],\
"Написать {recipient}":["Escrever para ",["recipient"]],\
"Не удалось загрузить журнал":["Não foi possível carregar o registro de atividades"],\
"Событий LinkedIn пока нет":["Ainda não há atividade no LinkedIn"],\
"platforms.journal.month":["No mês"],\
"platforms.journal.replies":["Respostas"],\
"За {name}":["Em ",["name"]],\
"Комментарии":["Comentários"],\
"Комментарий опубликован":["Comentário publicado"],\
"Контакт ответил":["Um contato respondeu"],\
"опубликован":["publicado"],\
"Пост опубликован":["Post publicado"],\
"Посты":["Posts"],\
"убран":["removido"],\
"Убрано из очереди":["Removido da fila"],\
"Ссылка на пост, если есть":["Link do post, se houver"],\
"Текст поста":["Texto do post"],\
"Не удалось скопировать. Выделите текст и скопируйте вручную":["Não foi possível copiar. Selecione o texto e copie manualmente"],\
"Скопировать: {label}":["Copiar: ",["label"]],\
"Не удалось сохранить":["Não foi possível salvar"],\
"Сохранено":["Salvo"],\
"Сохраняем…":["Salvando…"],\
"Загружаем темы…":["Carregando temas…"],\
"Из вашего профиля":["Do seu perfil"],\
"Из ваших тем":["Dos seus temas"],\
"Или своя тема":["Ou um tema próprio"],\
"Например, итоги года на складе":["Por exemplo, o balanço do ano no armazém"],\
"Не удалось загрузить темы":["Não foi possível carregar os temas"],\
"О чём пост":["Sobre o que é o post"],\
"Перейти на Max":["Mudar para o Max"],\
"Подготовить черновик":["Preparar rascunho"],\
"Темы для постов":["Temas para posts"],\
"Ваши посты: осталось {remaining} из {limit} в этом месяце.":["Seus posts: restam ",["remaining"]," de ",["limit"]," neste mês."],\
"О посте":["Sobre o post"],\
"Готовим тексты для «О себе» и опыта…":["Preparando textos para «Sobre» e experiência…"],\
"Загружаем LinkedIn…":["Carregando o LinkedIn…"],\
"Не удалось загрузить LinkedIn":["Não foi possível carregar o LinkedIn"],\
"Ещё действия: комментарий {text}":["Mais ações: comentário ",["text"]],\
"Не перенеслось. Попробуйте ещё раз":["Não foi possível reagendar. Tente de novo"],\
"Не снялось с очереди. Попробуйте ещё раз":["Não foi possível remover da fila. Tente de novo"],\
"Перенести комментарий":["Reagendar comentário"],\
"Снять с очереди":["Remover da fila"],\
"Укажите день и время в будущем":["Informe um dia e um horário futuros"],\
"linkedin.rhythm.from":["das"],\
"linkedin.rhythm.to":["às"],\
"В день":["Por dia"],\
"Выберите хотя бы один день":["Escolha pelo menos um dia"],\
"Дни":["Dias"],\
"До какого времени":["Até que horas"],\
"Настроить ритм":["Configurar ritmo"],\
"Ритм не сохранился":["Ritmo não salvo"],\
"Ритм публикации":["Ritmo de publicação"],\
"С какого времени":["A partir de que horas"],\
"Варианты: {label}":["Versões: ",["label"]],\
"Выполнено":["Concluído"],\
"Выполнено: {label}":["Concluído: ",["label"]],\
"Не получилось предложить другой вариант":["Não foi possível sugerir outra versão"],\
"Ваш голос":["Sua voz"],\
"Для кого пишете":["Para quem você escreve"],\
"Добавить текст":["Adicionar texto"],\
"Добавить тему":["Adicionar tema"],\
"Добавьте три своих текста":["Adicione três textos seus"],\
"Добавьте три своих текста, и посты будут звучать как вы":["Adicione três textos seus e seus posts vão soar como você"],\
"Загружаем стратегию…":["Carregando estratégia…"],\
"К постам":["Voltar aos posts"],\
"Как часто публиковать":["Com que frequência publicar"],\
"Название текста":["Título do texto"],\
"Не удалось загрузить стратегию":["Não foi possível carregar a estratégia"],\
"Не удалось сохранить стратегию":["Não foi possível salvar a estratégia"],\
"Не чаще одного поста в неделю: так мы бережём ваш аккаунт":["No máximo um post por semana: assim protegemos sua conta"],\
"О чём писать":["Sobre o que escrever"],\
"От 3 до 5 тем":["De 3 a 5 temas"],\
"Своя тема":["Tema próprio"],\
"Сохранить стратегию":["Salvar estratégia"],\
"Стратегия":["Estratégia"],\
"Стратегия сохранена":["Estratégia salva"],\
"Убрать тему: {topic}":["Remover tema: ",["topic"]],\
"Убрать: {title}":["Remover: ",["title"]],\
"Что это":["Tipo"],\
"linkedin.apply":["Aplicar"],\
"Вносим текст в LinkedIn, это займёт до минуты":["Estamos inserindo o texto no LinkedIn, leva até um minuto"],\
"Обновить импорт":["Atualizar importação"],\
"Обновлено в LinkedIn":["Atualizado no LinkedIn"],\
"Применить: {label}":["Aplicar: ",["label"]],\
"Ещё действия: комментарии":["Mais ações: comentários"],\
"Загружаем комментарии…":["Carregando comentários…"],\
"Изменить темы":["Alterar temas"],\
"Не удалось загрузить комментарии":["Não foi possível carregar os comentários"],\
"Новые посты":["Posts novos"],\
"Новых постов нет":["Não há posts novos"],\
"Одобрить все":["Aprovar todos"],\
"Отправленные":["Enviados"],\
"Подготовить комментарий":["Preparar comentário"],\
"Сегодня осталось {left} из {total}":["Hoje restam ",["left"]," de ",["total"]],\
"Следующий: {when}":["Próximo: ",["when"]],\
"Варианты комментария":["Versões do comentário"],\
"Готовим комментарий…":["Preparando comentário…"],\
"Добавить пост":["Adicionar post"],\
"Комментарий к посту":["Comentário no post"],\
"Открыть в LinkedIn":["Abrir no LinkedIn"],\
"Черновик от ИИ":["Rascunho da IA"],\
"в очереди":["na fila"],\
"Варианты поста":["Versões do post"],\
"Загружаем посты…":["Carregando posts…"],\
"Настроить стратегию":["Configurar estratégia"],\
"Не публиковать":["Não publicar"],\
"Не удалось загрузить посты":["Não foi possível carregar os posts"],\
"Новый пост":["Novo post"],\
"Одобрить и поставить в план":["Aprovar e agendar"],\
"Поставили в план: {when}":["Agendado: ",["when"]],\
"Постов пока нет":["Ainda não há posts"],\
"скопирован":["copiado"],\
"В импорте LinkedIn этого раздела нет":["Esta seção não está na importação do LinkedIn"],\
"Все предложения выполнены":["Todas as sugestões foram concluídas"],\
"Ещё {count, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}":[["count","plural",{"one":["Mais ","#"," emprego"],"other":["Mais ","#"," empregos"]}]],\
"Не удалось сохранить отметки":["Não foi possível salvar as marcações"],\
"Отметить все выполненными":["Marcar tudo como concluído"],\
"Переписать с ИИ: {label} · осталось {left}":["Reescrever com IA: ",["label"]," · restam ",["left"]],\
"Подключите профиль, и мы предложим, что изменить в каждом разделе.":["Conecte seu perfil e vamos sugerir o que mudar em cada seção."],\
"Подключить LinkedIn":["Conectar o LinkedIn"],\
"В очереди":["Na fila"],\
"В очереди пусто":["A fila está vazia"],\
"Загружаем очередь…":["Carregando fila…"],\
"Не удалось загрузить очередь":["Não foi possível carregar a fila"],\
"Не удалось загрузить ещё":["Não foi possível carregar mais"],\
"Последний: {title}":["Último: ",["title"]],\
"Пост из ленты":["Post do feed"],\
"Не удалось пропустить пост":["Não foi possível pular o post"],\
"Не удалось сохранить правку":["Não foi possível salvar a edição"],\
"LinkedIn просит проверку. Пройдите её и нажмите «Применить» ещё раз":["O LinkedIn pede uma verificação. Conclua-a e clique em “Aplicar” de novo"],\
"LinkedIn сейчас занят. Нажмите «Применить» ещё раз чуть позже":["O LinkedIn está ocupado agora. Clique em “Aplicar” de novo daqui a pouco"],\
"В LinkedIn открыт другой профиль, не тот, что в вашем импорте":["O LinkedIn está com outro perfil aberto, diferente do da sua importação"],\
"В LinkedIn этот раздел уже другой. Импортируйте профиль заново":["Esta seção já está diferente no LinkedIn. Importe o perfil de novo"],\
"Войдите в LinkedIn и нажмите «Применить» ещё раз":["Entre no LinkedIn e clique em “Aplicar” de novo"],\
"Закройте окно LinkedIn и нажмите «Применить» ещё раз":["Feche a janela do LinkedIn e clique em “Aplicar” de novo"],\
"Изменений за сегодня достаточно. Продолжите позже":["Já há mudanças suficientes por hoje. Continue mais tarde"],\
"Не получилось внести текст. Скопируйте его и вставьте в LinkedIn":["Não foi possível inserir o texto. Copie-o e cole no LinkedIn"],\
"Не удалось убедиться, что текст сохранился. Проверьте раздел в LinkedIn":["Não foi possível confirmar que o texto foi salvo. Confira a seção no LinkedIn"],\
"После проверки LinkedIn подождите до завтра или вставьте текст сами":["Depois da verificação do LinkedIn, espere até amanhã ou cole o texto por conta própria"],\
"Текст длиннее, чем принимает LinkedIn":["O texto é maior do que o LinkedIn aceita"],\
"{count, plural, one {# пост} few {# поста} many {# постов} other {# поста}}":[["count","plural",{"one":["#"," post"],"other":["#"," posts"]}]],\
"Не удалось завершить действие":["Não foi possível concluir a ação"],\
"Заголовок":["Título"],\
"Изменить {pending, plural, one {# раздел} few {# раздела} many {# разделов} other {# раздела}} из {total}":["Alterar ",["pending","plural",{"one":["#"," seção"],"other":["#"," seções"]}]," de ",["total"]],\
"Курсы и сертификаты":["Cursos e certificações"],\
"Образование":["Formação"],\
"Предложений пока нет":["Ainda não há sugestões"],\
"Языки":["Idiomas"],\
"«С» должно быть раньше «до»":["O horário inicial deve ser anterior ao final"],\
"{weekday}, {date}, в {time}":[["weekday"],", ",["date"],", às ",["time"]],\
"Время — в виде 09:00":["Informe o horário no formato 09:00"],\
"Вс":["Dom"],\
"Вт":["Ter"],\
"завтра в {time}":["amanhã às ",["time"]],\
"Завтра, {time}":["Amanhã, ",["time"]],\
"Пн":["Seg"],\
"Пт":["Sex"],\
"Сб":["Sáb"],\
"сегодня в {time}":["hoje às ",["time"]],\
"Ср":["Qua"],\
"Чт":["Qui"],\
"Выберите от {min} до {max} тем":["Escolha de ",["min"]," a ",["max"]," temas"],\
"Не всё поставлено в очередь: {reasons}":["Nem tudo entrou na fila: ",["reasons"]],\
"Не удалось одобрить. Попробуйте ещё раз":["Não foi possível aprovar. Tente de novo"],\
"нет свободного слота ритма":["sem horário livre no ritmo"],\
"уже в очереди":["já está na fila"],\
"уже опубликован":["já publicado"],\
"черновик не найден":["rascunho não encontrado"],\
"Черновик не получился":["Não foi possível criar o rascunho"],\
"не больше {count, plural, =1 {# поста} other {# постов}} в неделю":["no máximo ",["count","plural",{"one":["#"," post"],"other":["#"," posts"]}]," por semana"],\
"form.cancel":["Cancelar"],\
"Изменить: О себе":["Editar: Sobre"],\
"Напишите хотя бы одну строку.":["Escreva pelo menos uma linha."],\
"Не удалось отменить правку":["Não foi possível desfazer a edição"],\
"Не удалось сохранить. Нажмите ещё раз.":["Não foi possível salvar. Selecione de novo."],\
"Правка отменена":["Edição desfeita"],\
"Правка: О себе":["Editando: Sobre"],\
"Где вы ищете работу?":["Onde você está procurando trabalho?"],\
"Город не сохранился":["A cidade não foi salva"],\
"Изменить город":["Mudar a cidade"],\
"Указать город":["Adicionar cidade"],\
"{vacancies, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["vacancies","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"Связи по компаниям":["Conexões por empresa"],\
"1 круг: вы знакомы. 2 круг: вас может представить общий знакомый":["1º grau: vocês se conhecem. 2º grau: alguém que você conhece pode apresentar você"],\
"Загружаем связи":["Carregando conexões"],\
"Имя или компания":["Nome ou empresa"],\
"Не удалось загрузить ещё связи.":["Não foi possível carregar mais conexões."],\
"Не удалось загрузить связи.":["Não foi possível carregar as conexões."],\
"Поиск по связям":["Buscar conexões"],\
"Показать ещё {count} · осталось":["Mostrar mais ",["count"]," · restam:"],\
"Только компании из подборки":["Só empresas das suas vagas recomendadas"],\
"Масштаб":["Zoom"],\
"Фото профиля, обрезка кругом":["Foto do perfil, cortada em círculo"],\
"Доход сейчас, {currency} в месяц на руки":["Renda atual, ",["currency"]," por mês líquidos"],\
"Только число":["Somente números"],\
"Готовые резюме":["Seus currículos"],\
"Ещё {more}":["Mais ",["more"]],\
"Открыть: {title}":["Abrir: ",["title"]],\
"Откуда опыт":["De onde vem sua experiência"],\
"перенесено":["importado"],\
"Под вакансии · {total}":["Adaptados · ",["total"]],\
"Подключить: {title}":["Conectar: ",["title"]],\
"прочитан":["lido"],\
"Резюме под вакансии не загрузились":["Os currículos adaptados não carregaram"],\
"Улучшить с ИИ-консультантом":["Melhorar com o coach de IA"],\
"Файл резюме":["Arquivo do currículo"],\
"Город не указан":["Nenhuma cidade adicionada"],\
"Город, где живёте":["Cidade onde você mora"],\
"Живу в <b>{city}</b>":["Moro em <b>",["city"],"</b>"],\
"Сохранить город":["Salvar cidade"],\
"Направление":["Área de estudo"],\
"Образование не сохранилось.":["O registro de formação não foi salvo."],\
"Правка образования":["Editando formação"],\
"Сохранить образование":["Salvar formação"],\
"Учебное заведение":["Escola ou universidade"],\
"PDF или DOCX, до 10 МБ":["PDF ou DOCX, até 10 MB"],\
"Добавьте опыт, чтобы увидеть, кем вы можете работать":["Adicione sua experiência para ver em que você poderia trabalhar"],\
"Импортировать из hh.ru":["Importar do hh.ru"],\
"Импортировать из LinkedIn":["Importar do LinkedIn"],\
"По опыту покажем подходящие роли, зарплаты и вакансии.":["Vamos usá-la para mostrar cargos que combinam com você, com salários e vagas."],\
"Проверить записи":["Conferir registros"],\
"Расскажу сам":["Eu mesmo descrevo"],\
"Добавить место работы":["Adicionar um emprego"],\
"Изменить запись: {place}":["Editar registro: ",["place"]],\
"Не указан размер команды":["Tamanho da equipe não informado"],\
"Стек:":["Stack:"],\
"Такой записи в профиле нет":["Este registro não está no seu perfil"],\
"Ваши результаты появятся в резюме и письмах: работодатель сразу увидит, чем вы сильны.":["Seus resultados aparecerão no currículo e nas cartas de apresentação, e os empregadores veem seus pontos fortes de cara."],\
"Изменить фото":["Mudar foto"],\
"Имя не указано":["Nenhum nome adicionado"],\
"Ищу работу как":["Procurando emprego como"],\
"Расскажите, чего вы добились на работе":["Conte o que você conquistou no trabalho"],\
"Роли не выбраны":["Nenhum cargo escolhido"],\
"Сменить статус":["Mudar status"],\
"{current} ₽ в месяц":["₽",["current"]," por mês"],\
"Видите только вы.":["Só você vê isto."],\
"видно только вам":["só você vê isto"],\
"Доход сейчас, {currency} в месяц":["Renda atual, ",["currency"]," por mês"],\
"Место работы не сохранилось.":["O emprego não foi salvo."],\
"Место работы сохранено":["Emprego salvo"],\
"Новое место работы":["Novo emprego"],\
"Правка: {title}":["Editando: ",["title"]],\
"Сохранить место работы":["Salvar emprego"],\
"Добавить:":["Adicionar:"],\
"Изменить: {title}":["Editar: ",["title"]],\
"Навык не сохранился":["A habilidade não foi salva"],\
"Награды и публикации":["Prêmios e publicações"],\
"Например, Primavera":["Por exemplo, Primavera"],\
"Новый навык":["Nova habilidade"],\
"Организации и волонтёрство":["Organizações e voluntariado"],\
"Остальное в резюме":["O resto do seu currículo"],\
"Рекомендации":["Recomendações"],\
"Ещё учусь здесь":["Ainda estudo aqui"],\
"Загружаем запись":["Carregando registro"],\
"Начало":["Início"],\
"Не удалось загрузить запись.":["Não foi possível carregar o registro."],\
"Окончание":["Término"],\
"Период учёбы":["Período de estudo"],\
"Место работы возвращено":["Emprego restaurado"],\
"Место работы удалено":["Emprego excluído"],\
"Не удалось вернуть место работы":["Não foi possível restaurar o emprego"],\
"Не удалось удалить. Нажмите ещё раз.":["Não foi possível excluir. Selecione de novo."],\
"Удалить место работы":["Excluir emprego"],\
"Правка места работы":["Editando emprego"],\
"Добавить навык":["Adicionar uma habilidade"],\
"Добавить систему или инструмент":["Adicionar um sistema ou ferramenta"],\
"Ещё работаю здесь":["Ainda trabalho aqui"],\
"Офис":["Presencial"],\
"Период работы":["Período de trabalho"],\
"Системы и инструменты":["Sistemas e ferramentas"],\
"Убрать: {skill}":["Remover: ",["skill"]],\
"Например: план продаж 112 %":["Por exemplo: 112% da meta de vendas"],\
"Результаты":["Resultados"],\
"Что делали":["O que você fez"],\
"Вернуть: {what}, {day}":["Restaurar: ",["what"],", ",["day"]],\
"Загружаем историю":["Carregando histórico"],\
"История":["Histórico"],\
"Как ведётся история":["Como o histórico funciona"],\
"Не удалось загрузить ещё правки.":["Não foi possível carregar mais edições."],\
"Не удалось загрузить историю.":["Não foi possível carregar o histórico."],\
"Отменено":["Desfeito"],\
"Отменить: {what}, {day}":["Desfazer: ",["what"],", ",["day"]],\
"Показать ещё {value}":["Mostrar mais ",["value"]],\
"Правок пока нет":["Ainda sem edições"],\
"С 2 ноября. Каждая правка профиля записывается с датой. Правки ИИ-консультанта попадают в профиль только после вашего «Верно». «Отменить» возвращает прежнее значение и тоже попадает в историю.":["Desde 2 de novembro. Cada edição do perfil é salva com a data. As edições do coach de IA só entram no seu perfil depois que você seleciona “Correto”. “Desfazer” traz de volta o valor anterior e também fica salvo no histórico."],\
"стало":["depois"],\
"Например: 440 000":["Por exemplo: 440.000"],\
"Месяц":["Mês"],\
"сейчас":["atualmente"],\
"Фото в резюме":["Foto no currículo"],\
"JPEG или PNG, до 5 МБ":["JPEG ou PNG, até 5 MB"],\
"Взять из LinkedIn":["Usar a foto do LinkedIn"],\
"Готовим фото…":["Preparando a foto…"],\
"Загружаем фото":["Carregando foto"],\
"Загрузить другое":["Enviar outra"],\
"Загрузить фото":["Enviar foto"],\
"Не удалось загрузить профиль.":["Não foi possível carregar seu perfil."],\
"Передвиньте фото, чтобы лицо было в круге":["Mova a foto para que seu rosto fique dentro do círculo"],\
"Сначала добавьте в профиль опыт":["Primeiro, adicione experiência ao seu perfil"],\
"Сохранить фото":["Salvar foto"],\
"Убрать фото":["Remover foto"],\
"«{employer}»":[["employer"]],\
"Образование · {count}":["Formação · ",["count"]],\
"Например: продакт-менеджер":["Por exemplo: gerente de produto"],\
"Новая профессия":["Nova profissão"],\
"Ещё можно добавить:":["Você também pode adicionar:"],\
"Добавьте опыт":["Adicione sua experiência"],\
"Изменить навыки":["Editar habilidades"],\
"Стек: {stack}":["Stack: ",["stack"]],\
"Файл резюме прочитан: как мы прочитали":["Seu arquivo de currículo foi lido: veja como o lemos"],\
"Сменить статус: {title}":["Mudar status: ",["title"]],\
"Загружаем профиль":["Carregando perfil"],\
"Загружаем профиль…":["Carregando perfil…"],\
"Профиль не загрузился":["Seu perfil não carregou"],\
"Ещё {count, plural, one {# запись} few {# записи} many {# записей} other {# записи}}":[["count","plural",{"one":["Mais ","#"," registro"],"other":["Mais ","#"," registros"]}]],\
"Править: {title}":["Editar: ",["title"]],\
"Уровень: {level}":["Nível: ",["level"]],\
"Добавить проект":["Adicionar projeto"],\
"Новый проект":["Novo projeto"],\
"Правка проекта":["Editar projeto"],\
"Сохранить проект":["Salvar projeto"],\
"Удалить проект":["Excluir projeto"],\
"Компания или заказчик":["Empresa ou cliente"],\
"Период проекта":["Período do projeto"],\
"Проект идёт сейчас":["O projeto está em andamento"],\
"Что сделали":["O que você fez"],\
" в «{employer}»":[" na ",["employer"]],\
"question.answer":["Responder"],\
"Вопросов о профиле сейчас нет":["Nenhuma pergunta sobre seu perfil agora"],\
"Загружаем вопрос":["Carregando pergunta"],\
"Записано: команда{place} — {team}":["Salvo: equipe",["place"],", ",["team"]],\
"Не удалось загрузить вопрос.":["Não foi possível carregar a pergunta."],\
"Не хочу указывать":["Prefiro não informar"],\
"примерно, например 9":["aproximadamente, por exemplo 9"],\
"Уточнение профиля: один вопрос":["Detalhes do perfil: uma pergunta"],\
"В профиле уже {places, plural, one {# место работы, оно останется} few {# места работы, они останутся} many {# мест работы, они останутся} other {# места работы, они останутся}}. Из конструктора добавим новое и обновим совпавшее.":["Seu perfil já tem ",["places","plural",{"one":["#"," emprego, que será mantido"],"other":["#"," empregos, que serão mantidos"]}],". Vamos adicionar o que há de novo no criador e atualizar o que coincide."],\
"В профиле уже {places, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}.":["Seu perfil já tem ",["places","plural",{"one":["#"," emprego"],"other":["#"," empregos"]}],"."],\
"Данные профиля останутся. Из конструктора добавим новое и обновим совпавшее.":["Os dados do seu perfil serão mantidos. Vamos adicionar o que há de novo no criador e atualizar o que coincide."],\
"Дополнить профиль":["Completar perfil"],\
"Дополнить профиль?":["Completar seu perfil?"],\
"Заменить профиль":["Substituir perfil"],\
"Заменить профиль данными из файла?":["Substituir seu perfil pelos dados do arquivo?"],\
"Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.":["Vamos pegar os empregos e as habilidades do arquivo. Suas edições manuais serão substituídas."],\
"Дальше":["Avançar"],\
"Исправить: {name}":["Corrigir: ",["name"]],\
"Мест работы пока нет":["Ainda sem empregos"],\
"Не удалось загрузить записи.":["Não foi possível carregar os registros."],\
"Не удалось подтвердить записи.":["Não foi possível confirmar os registros."],\
"Не удалось подтвердить запись.":["Não foi possível confirmar o registro."],\
"не указаны":["não definidas"],\
"Подтверждено":["Confirmado"],\
"Так мы прочитали ваш профиль — всё верно?":["Assim lemos o seu perfil. Está tudo correto?"],\
"{line}: изменить языки резюме «{title}»":[["line"],": mudar os idiomas do currículo “",["title"],"”"],\
"Языки в резюме":["Idiomas do currículo"],\
"Языки не сохранились. Повторите.":["Os idiomas não foram salvos. Tente de novo."],\
"Открыть резюме «{title}»":["Abrir o currículo “",["title"],"”"],\
"Скачать резюме «{title}»":["Baixar o currículo “",["title"],"”"],\
"{count, plural, one {# страница} few {# страницы} many {# страниц} other {# страницы}}":[["count","plural",{"one":["#"," página"],"other":["#"," páginas"]}]],\
"Навык":["Habilidade"],\
"Например, Terraform":["Por exemplo, Terraform"],\
"Навык не удалился":["A habilidade não foi removida"],\
"Убрать навык: {name}":["Remover habilidade: ",["name"]],\
"Загружаем источники":["Carregando fontes"],\
"Заполнить":["Preencher"],\
"Заполнить вручную":["Preencher manualmente"],\
"Начать разговор":["Iniciar uma conversa"],\
"Обновить {title}":["Atualizar ",["title"]],\
"Откуда взять опыт":["Importe sua experiência"],\
"Рассказать ИИ-консультанту":["Contar ao coach de IA"],\
"Резюме прочитано":["Lemos seu currículo"],\
"Читаем резюме…":["Lendo seu currículo…"],\
"Ваш статус видите только вы":["Só você vê seu status"],\
"До выхода: план в «Дневнике»":["Até você começar: um plano no Diário"],\
"До конца дня можно вернуть прежний статус на «Сегодня»":["Até o fim do dia, você pode restaurar seu status anterior em Hoje"],\
"Загружаем статус":["Carregando status"],\
"История изменений":["Histórico de edições"],\
"История статуса":["Histórico de status"],\
"Кто видит статус: ваш статус видите только вы":["Quem vê seu status: só você"],\
"Можно сразу":["Você pode fazer isto agora"],\
"Не удалось загрузить статус.":["Não foi possível carregar seu status."],\
"Не удалось показать, что изменится.":["Não foi possível mostrar o que vai mudar."],\
"Останется":["Permanece"],\
"Подстроим «Сегодня» и «Карьеру» под вашу задачу":["Vamos adaptar Hoje e Carreira ao seu objetivo"],\
"Появится на «Сегодня»":["Aparece em Hoje"],\
"Сменить статус и поставить паузу":["Mudar status e pausar"],\
"Статус не сохранился":["O status não foi salvo"],\
"Статус поиска":["Status da busca de emprego"],\
"Считаем, что изменится":["Calculando o que vai mudar"],\
"Текущий":["Atual"],\
"Уйдёт":["Sai"],\
"Что изменится":["O que vai mudar"],\
"resume.publications":["Publicações"],\
"Водительские права":["Carteiras de habilitação"],\
"Волонтёрство":["Voluntariado"],\
"Награды":["Prêmios"],\
"Организации":["Organizações"],\
"Патенты":["Patentes"],\
"Публикации и выступления":["Publicações e palestras"],\
"{connections, plural, one {# связь} few {# связи} many {# связей} other {# связи}}":[["connections","plural",{"one":["#"," conexão"],"other":["#"," conexões"]}]],\
"{total} · {companies, plural, one {# в компании} few {# в компаниях} many {# в компаниях} other {# в компаниях}} из подборки":[["total"]," · ",["companies","plural",{"one":["#"," em uma empresa"],"other":["#"," em empresas"]}]," das suas vagas recomendadas"],\
"Знакомые есть в {companies, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компаниях}} из подборки":["Você conhece pessoas em ",["companies","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]," das suas vagas recomendadas"],\
"Связи ещё не подключены":["Nenhuma conexão adicionada ainda"],\
"{years, plural, one {# год} few {# года} many {# лет} other {# года}}":[["years","plural",{"one":["#"," ano"],"other":["#"," anos"]}]],\
"базовый":["básico"],\
"выше среднего":["intermediário avançado"],\
"Живу в {city}":["Moro em ",["city"]],\
"начальный":["iniciante"],\
"продвинутый":["avançado"],\
"свободный":["fluente"],\
"сегодня":["hoje"],\
"средний":["intermediário"],\
"Окончание раньше начала":["A data de término é anterior à data de início"],\
"Укажите учебное заведение":["Informe a escola ou universidade"],\
"Должность не указана":["Sem cargo"],\
"Не длиннее 1000 знаков, сейчас {count}":["No máximo 1.000 caracteres, agora ",["count"]],\
"Нет в справочнике — выберите из списка":["Não está na nossa lista. Escolha uma da lista"],\
"Укажите начало":["Informe a data de início"],\
"{total, plural, one {# правка профиля} few {# правки профиля} many {# правок профиля} other {# правки профиля}}":[["total","plural",{"one":["#"," edição do perfil"],"other":["#"," edições do perfil"]}]],\
"Дата неизвестна":["Data desconhecida"],\
"{count, plural, one {# результат} few {# результата} many {# результатов} other {# результата}}":[["count","plural",{"one":["#"," resultado"],"many":["#"," resultados"],"other":["#"," resultados"]}]],\
"{count, plural, one {убрана # запись} few {убраны # записи} many {убрано # записей} other {убрано # записи}}":[["count","plural",{"one":["#"," registro removido"],"many":["#"," registros removidos"],"other":["#"," registros removidos"]}]],\
"инструменты {text}":["ferramentas: ",["text"]],\
"команда {team}":["equipe de ",["team"]],\
"новое место":["novo emprego"],\
"новый текст":["texto novo"],\
"Сколько человек было в команде в «{employer}»?":["Quantas pessoas havia na sua equipe na ",["employer"],"?"],\
"Сколько человек было в команде на месте «{title}»?":["Quantas pessoas havia na sua equipe como ",["title"],"?"],\
"Сколько человек было в команде на месте «без названия»?":["Quantas pessoas havia na sua equipe no emprego sem título?"],\
"или":["ou"],\
"от {salary} на руки":["a partir de ",["salary"]," após impostos"],\
"{value} ₽ на руки":["₽",["value"]," após impostos"],\
"{names} и {last}":[["names"]," e ",["last"]],\
"{teamSize, plural, one {# человек} few {# человека} many {# человек} other {# человека}}":[["teamSize","plural",{"one":["#"," pessoa"],"other":["#"," pessoas"]}]],\
"Команда {team}":["Equipe de ",["team"]],\
"Назовите проект":["Dê um nome ao projeto"],\
"Укажите ссылку, которая начинается с https://":["Informe um link que comece com https://"],\
"Не удалось прочитать резюме.":["Não foi possível ler o currículo."],\
"с {from}":["desde ",["from"]],\
"Не удалось взять фото из LinkedIn.":["Não foi possível obter a foto do LinkedIn."],\
"Не удалось загрузить фото.":["Não foi possível carregar a foto."],\
"Не удалось открыть фото.":["Não foi possível abrir a foto."],\
"Не удалось сохранить «Фото в резюме».":["Não foi possível salvar “Foto no currículo”."],\
"Не удалось убрать фото.":["Não foi possível remover a foto."],\
"Фото обновлено":["Foto atualizada"],\
"Фото убрано":["Foto removida"],\
"Проект добавлен":["Projeto adicionado"],\
"Проект не сохранился.":["O projeto não foi salvo."],\
"Проект удалён":["Projeto excluído"],\
"Не удалось вернуть правку.":["Não foi possível restaurar a edição."],\
"Не удалось отменить правку.":["Não foi possível desfazer a edição."],\
"{total, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} за месяц по этим ролям":[["total","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]," para estes cargos no último mês"],\
"не указано":["não informado"],\
"новый навык":["nova habilidade"],\
"отменено":["desfeito"],\
"Всё":["Tudo"],\
"Действий пока нет":["Ainda sem atividade"],\
"Не удалось загрузить ещё.":["Não foi possível carregar mais."],\
"Показать ещё {pageSize}":["Mostrar mais ",["pageSize"]],\
"Правки профиля":["Edições do perfil"],\
"Что показать":["O que mostrar"],\
"Что сделал OpenQareer":["Feito pelo OpenQareer"],\
"{actions, plural, one {# действие} few {# действия} many {# действий} other {# действия}}":[["actions","plural",{"one":["#"," ação"],"other":["#"," ações"]}]],\
"{edits, plural, one {# правка} few {# правки} many {# правок} other {# правки}}":[["edits","plural",{"one":["#"," edição"],"other":["#"," edições"]}]],\
"Сегодня, {name}":["Hoje, ",["name"]],\
"autoApply.keepRunning":["Manter"],\
"Не получилось возобновить автоотклики":["Não foi possível retomar a candidatura automática"],\
"Не получилось поставить на паузу":["Não foi possível pausar"],\
"Подтвердите резюме на hh.ru в приложении OpenQareer":["Confirme seu currículo do hh.ru no aplicativo OpenQareer"],\
"Поставить на паузу":["Pausar"],\
"{sent} сегодня из {limit}":[["sent"]," de ",["limit"]," hoje"],\
"Автоотклики не загрузились.":["A candidatura automática não carregou."],\
"Настройки автооткликов сохранены":["Configurações da candidatura automática salvas"],\
"Не получилось переключить автоотклики.":["Não foi possível alternar a candidatura automática."],\
"Автоотклики на Max":["Candidatura automática no Max"],\
"Выберите хотя бы одну площадку.":["Escolha pelo menos uma plataforma de vagas."],\
"Дата паузы — с завтрашнего дня и не дальше года.":["A pausa pode terminar amanhã, no mínimo, e daqui a um ano, no máximo."],\
"Лимит в день":["Limite diário"],\
"Лимит в день — от {min} до {max}.":["O limite diário é de ",["min"]," a ",["max"],"."],\
"необязательно":["opcional"],\
"Оставьте хотя бы одну роль.":["Mantenha pelo menos um cargo."],\
"Отметьте согласие, чтобы включить автоотклики.":["Marque a caixa de consentimento para ativar a candidatura automática."],\
"Отправлять сразу":["Enviar na hora"],\
"Пауза до":["Pausar até"],\
"Площадки":["Plataformas de vagas"],\
"Разрешаю готовить отклики, отправлять их после моего одобрения и присылать уведомления":["Permito que o openqareer prepare candidaturas, envie-as depois da minha aprovação e me notifique"],\
"Разрешаю готовить отклики, отправлять подходящие без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов, и присылать уведомления":["Permito que o openqareer prepare candidaturas, envie as adequadas sem minha aprovação de cada uma, dentro das regras escolhidas e dos limites do plano, e me notifique"],\
"Разрешаю отправлять подходящие отклики без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов":["Permito que o openqareer envie candidaturas adequadas sem minha aprovação de cada uma, dentro das regras escolhidas e dos limites do plano"],\
"Сначала мне на одобрение":["Perguntar antes"],\
"Вы:":["Você:"],\
"Открыть сообщение":["Abrir mensagem"],\
"Отправить ещё раз":["Enviar de novo"],\
"Отправленные ответы":["Respostas enviadas"],\
"Переписка":["Mensagens"],\
"Переписка не загрузилась.":["As mensagens não carregaram."],\
"Подключите площадку этой вакансии, чтобы читать и отвечать здесь.":["Conecte a plataforma desta vaga para ler e responder aqui."],\
"Пока вы не открыли сообщение, работодатель не видит, что оно прочитано.":["Até você abrir a mensagem, o empregador não a verá como lida."],\
"Работодатель закрыл переписку.":["O empregador encerrou esta conversa."],\
"Работодатель:":["Empregador:"],\
"Сообщение не открылось.":["A mensagem não abriu."],\
"Сообщений пока нет.":["Ainda sem mensagens."],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}":[["all","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}, в {fresh} есть новые вакансии":[["all","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}],", ",["fresh"]," com novas vagas"],\
"{count, plural, one {# знакомый} few {# знакомых} many {# знакомых} other {# знакомых}}":[["count","plural",{"one":["#"," contato"],"other":["#"," contatos"]}]],\
"{name} добавлена в список":[["name"]," adicionada à lista"],\
"Вакансии на {date}. Новые появились за последние 7 дней":["Vagas em ",["date"],". As novas surgiram nos últimos 7 dias"],\
"Введите название компании.":["Informe o nome da empresa."],\
"Добавить компанию":["Adicionar empresa"],\
"жду вакансию":["aguardando vaga"],\
"Жду вакансию":["Aguardando vaga"],\
"знакомых нет":["sem contatos"],\
"ищу связи":["buscando contatos"],\
"Ищу связи":["Buscando contatos"],\
"Компании не загрузились.":["As empresas não carregaram."],\
"Компаний пока нет":["Ainda sem empresas"],\
"Найти связи":["Encontrar contatos"],\
"Например, Северсталь":["Por exemplo, Siemens"],\
"Не получилось добавить. Повторите.":["Não foi possível adicionar. Tente de novo."],\
"Не получилось загрузить ещё. Повторите.":["Não foi possível carregar mais. Tente de novo."],\
"нет вакансий":["sem vagas"],\
"новые вакансии":["novas vagas"],\
"Новые вакансии в {fresh, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компании}}":["Novas vagas em ",["fresh","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"Отклики не загрузились.":["As candidaturas não carregaram."],\
"Проверить письмо":["Revisar a carta"],\
"С таким статусом компаний нет":["Nenhuma empresa com este status"],\
"хочу":["alvo"],\
"Число вакансий появится, когда подборка догрузится.":["O número de vagas aparece quando suas vagas recomendadas carregarem."],\
"Подпись у галочки: {label}":["Rótulo da caixa de seleção: ",["label"]],\
"Политика работодателя":["Política do empregador"],\
"«{name}» и вся его история исчезнут навсегда.":["“",["name"],"” e todo o histórico serão excluídos para sempre."],\
"Не получилось удалить. Повторите.":["Não foi possível excluir. Tente novamente."],\
"Удалить отклик?":["Excluir candidatura?"],\
"Вам есть 18 лет?":["Você tem 18 anos ou mais?"],\
"Можно присылать вам SMS об отклике?":["Podem enviar SMS para você sobre a candidatura?"],\
"Можно проверить вашу биографию и запросить отзыв у прежних работодателей?":["Podem verificar seu histórico e pedir referências aos empregadores anteriores?"],\
"Ответы для форм работодателей":["Respostas para formulários das empresas"],\
"Принимаете правила компании и неразглашение на время отбора?":["Você aceita as regras da empresa e o sigilo durante a seleção?"],\
"Согласны решать споры с работодателем в арбитраже, а не в суде?":["Você concorda em resolver conflitos com o empregador por arbitragem, e não na Justiça?"],\
"{count, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}: что поправить":[["count","plural",{"one":["#"," recusa"],"other":["#"," recusas"]}],": o que corrigir"],\
"{offer, plural, one {Оффер} few {Оффера} many {Офферов} other {Оффера}}":[["offer","plural",{"one":["Proposta"],"other":["Propostas"]}]],\
"Автоотклики считаются отдельно: в эти числа не входят {sent, plural, one {# автоотклик} few {# автоотклика} many {# автооткликов} other {# автоотклика}} и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} на них.":["A candidatura automática é contada à parte. Estes números não incluem ",["sent","plural",{"one":["#"," candidatura automática"],"other":["#"," candidaturas automáticas"]}]," nem ",["answers","plural",{"one":["#"," resposta"],"other":["#"," respostas"]}]," a elas."],\
"Инт.":["Ent."],\
"Напомнить {count, plural, one {# компании} few {# компаниям} many {# компаниям} other {# компании}}":["Lembrar ",["count","plural",{"one":["#"," empresa"],"other":["#"," empresas"]}]],\
"Отв.":["Resp."],\
"Отклики в цифрах":["Candidaturas em números"],\
"Отклики по площадкам":["Candidaturas por plataforma"],\
"Отпр.":["Env."],\
"По площадкам":["Por plataforma"],\
"Разобрать отказы":["Analisar recusas"],\
"Что не входит в числа":["O que os números não incluem"],\
"Другой способ":["Outra forma"],\
"Подготовиться к интервью":["Preparar-se para a entrevista"],\
"Открываем…":["Abrindo…"],\
"{count, plural, one {Под правило подходит # вакансия} few {Под правило подходят # вакансии} many {Под правило подходит # вакансий} other {Под правило подходит # вакансии}}":[["count","plural",{"one":["#"," vaga atende à sua regra"],"other":["#"," vagas atendem à sua regra"]}]],\
"Добавить отклик":["Adicionar candidatura"],\
"Добавить отклик вручную":["Adicionar candidatura manualmente"],\
"Откликов пока нет":["Ainda sem candidaturas"],\
"Отправленных откликов пока нет":["Ainda sem candidaturas enviadas"],\
"Подобрать вакансии":["Encontrar vagas"],\
"{company} · отказ {date}":[["company"]," · recusada ",["date"]],\
"Выберите, чего не хватило.":["Escolha o que faltou."],\
"Как думаете, чего не хватило?":["O que você acha que faltou?"],\
"Отметить, чего не хватило":["Adicionar o que faltou"],\
"Отмечено":["Salvo"],\
"Что исправить":["O que corrigir"],\
"Что написали":["O que escreveram"],\
"Обновите согласие, без него автоотклики не отправляются":["Atualize o consentimento: sem ele, a candidatura automática não envia nada"],\
"Ещё {count, plural, one {# событие} few {# события} many {# событий} other {# события}}":[["count","plural",{"one":["Mais ","#"," evento"],"other":["Mais ","#"," eventos"]}]],\
"Ждём ответа «{company}».":["Aguardando resposta de “",["company"],"”."],\
"Напоминание":["Lembrete"],\
"Не доставлен · {failure}":["Não entregue · ",["failure"]],\
"Отметить ответ":["Registrar uma resposta"],\
"Что было":["Histórico"],\
"Я напомнил":["Enviei"],\
"Кто нанимает · {count}":["Quem está contratando · ",["count"]],\
"Добавить заметку":["Adicionar nota"],\
"Заметка не сохранилась.":["A nota não foi salva."],\
"Заметка не удалилась.":["A nota não foi excluída."],\
"Заметка сохранена":["Nota salva"],\
"Заметка удалена":["Nota excluída"],\
"Заметки":["Notas"],\
"Изменить заметку: {body}":["Editar nota: ",["body"]],\
"после интервью":["depois da entrevista"],\
"Удалить навсегда":["Excluir definitivamente"],\
"{total, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["total","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"В этих стадиях откликов нет":["Nenhuma candidatura nestas etapas"],\
"Загружаем отклики…":["Carregando candidaturas…"],\
"Здесь будут все ваши отклики и ответы компаний.":["Todas as suas candidaturas e respostas das empresas ficarão aqui."],\
"Показать все отклики":["Mostrar todas as candidaturas"],\
"Стадии":["Etapas"],\
"Такого отклика нет":["Candidatura não encontrada"],\
"Такого отклика нет. Возможно, его удалили.":["Candidatura não encontrada. Ela pode ter sido excluída."],\
"{label}, сортировать":[["label"],", ordenar"],\
"авто":["auto"],\
"Действие":["Ação"],\
"Напомнить":["Lembrar"],\
"Новое сообщение":["Nova mensagem"],\
"Отклики: таблица с сортировкой по столбцам":["Candidaturas: tabela com colunas ordenáveis"],\
"по возрастанию":["crescente"],\
"по убыванию":["decrescente"],\
"Свернуть: {role}, {company}":["Recolher: ",["role"],", ",["company"]],\
"Стадия":["Etapa"],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} из {threshold} нужных":[["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," das ",["threshold"]," necessárias"],\
"Отклики {since}. Выводы делаем от {threshold} откликов.":["Candidaturas ",["since"],". Precisamos de pelo menos ",["threshold"]," para tirar conclusões."],\
"Покажем, чего чаще всего не хватало, и что поправить в резюме.":["Mostraremos o que mais faltou e o que corrigir no seu currículo."],\
"Посмотреть вакансии":["Ver vagas"],\
"Считаем отправленные отклики {since}: сейчас {count}, для выводов нужно {threshold}":["Candidaturas enviadas ",["since"],": ",["count"]," agora, ",["threshold"]," necessárias para conclusões"],\
"Три проверки уже сейчас":["Três verificações para fazer agora"],\
"Что будет при {threshold} откликах":["O que você terá com ",["threshold"]," candidaturas"],\
"Без названия":["Sem título"],\
"Открыть отклик: {name}":["Abrir candidatura: ",["name"]],\
"{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}}.":[["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}],", ",["rejected","plural",{"one":["#"," recusa"],"other":["#"," recusas"]}],"."],\
"Другие рекомендации":["Outras recomendações"],\
"Ответ не сохранился. Повторите.":["Sua resposta não foi salva. Tente de novo."],\
"Спасибо, ответ записан":["Obrigado, sua resposta foi salva"],\
"Считаем отклики: {sent} отправлено, {rejected} с отказом":["Candidaturas contadas: ",["sent"]," enviadas, ",["rejected"]," recusadas"],\
"Не получилось открыть резюме.":["Não foi possível abrir o currículo."],\
"Отправлено:":["Enviado:"],\
"резюме":["currículo"],\
"По дате отклика":["Por data da candidatura"],\
"По компании":["Por empresa"],\
"По сроку действия":["Por prazo"],\
"Не подходит":["Não combina"],\
"Отмечено: готово":["Salvo: concluído"],\
"Отмечено: не подходит":["Salvo: não é para mim"],\
"Обновите согласие, чтобы откликаться и там, где сайт просит принять его условия":["Atualize o consentimento para se candidatar também onde o site pede para aceitar os termos dele"],\
"Укажите страны, где у вас есть право на работу":["Informe os países onde você tem direito de trabalhar"],\
"Заметки не загрузились.":["As notas não carregaram."],\
"{company}: hh.ru не подтвердил отклик, проверьте его на hh.ru":[["company"],": o hh.ru não confirmou sua candidatura, confira no hh.ru"],\
"{company}: hh.ru принял отклик без письма, проверьте его на hh.ru":[["company"],": o hh.ru aceitou a candidatura sem carta, confira no hh.ru"],\
"{company}: LinkedIn не подтвердил отклик, проверьте его в LinkedIn":[["company"],": o LinkedIn não confirmou sua candidatura, confira no LinkedIn"],\
"{company}: в письме есть факт, которого нет в профиле: «{fact}»":[["company"],": a carta traz um fato que não está no seu perfil: “",["fact"],"”"],\
"{company}: в форме нужно ваше согласие, отклик не отправлен":[["company"],": o formulário pede seu consentimento, candidatura não enviada"],\
"{company}: вакансия в другом городе, отклик не отправлен":[["company"],": a vaga é em outra cidade, candidatura não enviada"],\
"{company}: на сайте нужен вход, отклик не отправлен":[["company"],": o site exige login, candidatura não enviada"],\
"{company}: отклик не отправлен":[["company"],": candidatura não enviada"],\
"{company}: отклик не подтверждён, hh.ru просит пройти проверку":[["company"],": candidatura não confirmada, o hh.ru pede uma verificação"],\
"{company}: отклик не подтверждён, войдите в hh.ru":[["company"],": candidatura não confirmada, entre no hh.ru"],\
"{company}: письмо ждёт вашего одобрения":[["company"],": a carta aguarda sua aprovação"],\
"{company}: письмо ждёт вашего одобрения, всего писем: {count}":[["company"],": a carta aguarda sua aprovação, ",["count"]," no total"],\
"{company}: работодатель просит ответить на вопросы, отклик не отправлен":[["company"],": o empregador faz perguntas, candidatura não enviada"],\
"{company}: резюме скрыто на hh.ru, отклик не отправлен":[["company"],": seu currículo está oculto no hh.ru, candidatura não enviada"],\
"{company}: сайт просит пройти проверку, отклик не отправлен":[["company"],": o site pede uma verificação, candidatura não enviada"],\
"{company}: сайт работодателя не подтвердил отклик, проверьте его":[["company"],": o site da empresa não confirmou sua candidatura, confira"],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} ваших ответов для форм: {topics}":[["count","plural",{"one":["#"," candidatura aguarda"],"other":["#"," candidaturas aguardam"]}]," suas respostas para formulários: ",["topics"]],\
"{count, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} отправки: откройте приложение на компьютере":[["count","plural",{"one":["#"," candidatura aguarda"],"other":["#"," candidaturas aguardam"]}]," o envio: abra o aplicativo no seu computador"],\
"{count, plural, one {На # последний автоотклик} few {На # последних автоотклика} many {На # последних автооткликов} other {На # последних автоотклика}} пока нет ответа":[["count","plural",{"one":["Ainda sem resposta para sua última ","#"," candidatura automática"],"other":["Ainda sem resposta para suas últimas ","#"," candidaturas automáticas"]}]],\
"LinkedIn просит пройти проверку":["O LinkedIn pede uma verificação"],\
"SMS об отклике":["SMS sobre a candidatura"],\
"Автоотклики доступны на тарифе Max":["A candidatura automática está disponível no Max"],\
"Автоотклики ждут вашего согласия на отправку":["A candidatura automática aguarda seu consentimento para o envio"],\
"Автоотклики этого месяца закончились":["As candidaturas automáticas deste mês acabaram"],\
"арбитраж":["arbitragem"],\
"возраст":["idade"],\
"Войдите в hh.ru, чтобы автоотклики продолжились":["Entre no hh.ru para continuar a candidatura automática"],\
"Войдите в LinkedIn, чтобы автоотклики там продолжились":["Entre no LinkedIn para continuar a candidatura automática por lá"],\
"Выберите в LinkedIn английский язык, чтобы автоотклики там продолжились":["Mude o LinkedIn para inglês para continuar a candidatura automática por lá"],\
"Обновите приложение OpenQareer, чтобы автоотклики продолжились":["Atualize o aplicativo OpenQareer para continuar a candidatura automática"],\
"Подтвердите резюме на hh.ru для автооткликов":["Confirme seu currículo do hh.ru para a candidatura automática"],\
"правила компании":["regras da empresa"],\
"проверка биографии":["verificação de histórico"],\
"Сайты работодателей":["Sites das empresas"],\
"Подтверждение сведений":["Confirmação das informações"],\
"Согласие с условиями сайта":["Concordância com os termos do site"],\
"Запись из приложения есть, {duration}.":["Há uma gravação do app, ",["duration"],"."],\
"Запись из файла есть, {duration}.":["Há uma gravação enviada, ",["duration"],"."],\
"Вакансия на {platform}":["Ver a vaga no ",["platform"]],\
"Вакансия на сайте компании":["Ver a vaga no site da empresa"],\
"на {platform}":["no ",["platform"]],\
"на сайте компании":["no site da empresa"],\
"с {platform}":["do ",["platform"]],\
"сайт компании":["site da empresa"],\
"Хабр Карьера":["Habr Career"],\
"через {platform}":["pelo ",["platform"]],\
"через сайт компании":["pelo site da empresa"],\
"Авто":["Auto"],\
"Архив":["Arquivo"],\
"В работе":["Em andamento"],\
"Доставлен":["Entregue"],\
"Интервью назначено":["Entrevista agendada"],\
"Интервью прошло":["Entrevista feita"],\
"Написали знакомому":["Você escreveu a um contato"],\
"Написали рекрутёру":["Você escreveu ao recrutador"],\
"Не доставлен":["Não entregue"],\
"Ответ работодателя":["O empregador respondeu"],\
"отклик не отправлен":["candidatura não enviada"],\
"отклик отправлен":["candidatura enviada"],\
"отправка не подтверждена":["envio não confirmado"],\
"Офферы":["Propostas"],\
"Подтверждено согласие на обработку данных":["Consentimento para o tratamento de dados dado"],\
"Попросили представить":["Você pediu uma apresentação"],\
"Приглашение на интервью":["Convite para entrevista"],\
"Сайт компании":["Site da empresa"],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} без ответа":[["count","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}]," sem resposta"],\
"автоотклик":["candidatura automática"],\
"анкета в чате hh.ru":["formulário no chat do hh.ru"],\
"без ответа":["sem resposta"],\
"Без ответа":["Sem resposta"],\
"Был оффер":["Teve uma proposta"],\
"Было интервью":["Teve uma entrevista"],\
"в архиве":["arquivada"],\
"в очереди с":["na fila desde"],\
"вакансия закрыта":["vaga encerrada"],\
"Вакансия закрыта, отклик не отправлен":["A vaga foi encerrada, candidatura não enviada"],\
"Вакансия изменилась, отклик не отправлен":["A vaga mudou, candidatura não enviada"],\
"Вакансия не найдена, отклик не отправлен":["A vaga não foi encontrada, candidatura não enviada"],\
"готовим":["preparando"],\
"доставлен":["entregue"],\
"Ждём компанию":["Aguardando a empresa"],\
"Ждём ответа":["Aguardando resposta"],\
"закрыта":["encerrada"],\
"Заполнить анкету":["Preencher o formulário"],\
"интервью":["entrevista"],\
"интервью прошло":["entrevista feita"],\
"Компания ответила":["A empresa respondeu"],\
"Компания скрыта":["Empresa oculta"],\
"молчат {days} дн.":["sem resp. ",["days"]," d"],\
"не доставлен":["não entregue"],\
"не отправлен":["não enviada"],\
"Не отправлен":["Não enviada"],\
"Не удалось определить город вакансии, отклик не отправлен":["Não foi possível identificar a cidade da vaga, candidatura não enviada"],\
"нужна анкета":["formulário necessário"],\
"ответ":["resposta"],\
"ответили":["responderam"],\
"Ответить до {until}":["Responder até ",["until"]],\
"Ответить на оффер":["Responder à proposta"],\
"Ответьте компании":["Responda à empresa"],\
"Ответьте на оффер":["Responda à proposta"],\
"отказ":["recusada"],\
"Отказ получен":["Você foi recusado"],\
"Откликнуться можно только на сайте компании":["Só é possível se candidatar no site da empresa"],\
"отправлен":["enviada"],\
"Отправьте анкету":["Envie o formulário"],\
"Отправьте ещё раз":["Envie de novo"],\
"Отправьте на сайте компании":["Candidate-se no site da empresa"],\
"письмо одобрено":["carta aprovada"],\
"Письмо-напоминание готово":["A mensagem de follow-up está pronta"],\
"Подготовка готова":["A preparação da entrevista está pronta"],\
"Право на работу в этой стране не указано, отклик не отправлен":["Seu direito de trabalhar neste país não foi informado, a candidatura não foi enviada"],\
"приглашение":["convite"],\
"причина не указана":["motivo não informado"],\
"Проверьте и отправьте":["Confira e envie"],\
"Проверьте новое резюме":["Revise seu novo currículo"],\
"Уточните дату интервью":["Confirme a data da entrevista"],\
"черновик сохранён":["rascunho salvo"],\
"{count} из {total} откликов не завершены.":[["count"]," de ",["total"]," candidaturas ainda estão abertas."],\
"{count} из {total} откликов ушли позже, чем через 10 дней после публикации.":[["count"]," de ",["total"]," candidaturas saíram mais de 10 dias depois da publicação da vaga."],\
"В {count} из {total, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансии}} верх вилки ниже ваших {floor}.":["Em ",["count"]," de ",["total","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}],", o topo da faixa salarial está abaixo dos seus ",["floor"],"."],\
"Обновить статусы":["Atualizar status"],\
"Обновить статусы откликов":["Atualize o status das candidaturas"],\
"Откликаться на свежие вакансии":["Candidate-se a vagas recentes"],\
"Открыть вилки":["Ver faixas salariais"],\
"Показать свежие":["Mostrar vagas recentes"],\
"с {date}":["desde ",["date"]],\
"Сверить ожидания по деньгам с вилкой":["Compare suas expectativas salariais com as faixas"],\
"Сколько хотите получать? Зарплата от не указана.":["Quanto você quer ganhar? Você ainda não definiu um salário mínimo."],\
"со {date}":["desde ",["date"]],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, в профиле: {profileFact}.":[["count"]," de ",["total","plural",{"one":["#"," recusa"],"other":["#"," recusas"]}],": a vaga pede ",["requirement"],", seu perfil tem ",["profileFact"],"."],\
"{count} из {total, plural, one {# отказа} few {# отказов} many {# отказов} other {# отказа}}: в вакансии {requirement}, подтверждения в профиле не нашли.":[["count"]," de ",["total","plural",{"one":["#"," recusa"],"other":["#"," recusas"]}],": a vaga pede ",["requirement"],", e não encontramos comprovação disso no seu perfil."],\
"{count} из {total, plural, one {# отклика} few {# откликов} many {# откликов} other {# отклика}} без ответа.":[["count"]," de ",["total","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]," sem resposta."],\
"{rejected, plural, one {# отказ} few {# отказа} many {# отказов} other {# отказа}} на {sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["rejected","plural",{"one":["#"," recusa"],"other":["#"," recusas"]}]," em ",["sent","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}}":[["total","plural",{"0":["Nenhuma recusa"],"1":["Uma recusa"],"2":["Duas recusas"],"3":["Três recusas"],"4":["Quatro recusas"],"5":["Cinco recusas"],"6":["Seis recusas"],"7":["Sete recusas"],"8":["Oito recusas"],"9":["Nove recusas"],"10":["Dez recusas"],"one":["#"," recusa"],"other":["#"," recusas"]}]],\
"{total, plural, =0 {Ноль отказов} =1 {Один отказ} =2 {Два отказа} =3 {Три отказа} =4 {Четыре отказа} =5 {Пять отказов} =6 {Шесть отказов} =7 {Семь отказов} =8 {Восемь отказов} =9 {Девять отказов} =10 {Десять отказов} one {# отказ} few {# отказа} many {# отказов} other {# отказа}} за месяц":[["total","plural",{"0":["Nenhuma recusa"],"1":["Uma recusa"],"2":["Duas recusas"],"3":["Três recusas"],"4":["Quatro recusas"],"5":["Cinco recusas"],"6":["Seis recusas"],"7":["Sete recusas"],"8":["Oito recusas"],"9":["Nove recusas"],"10":["Dez recusas"],"one":["#"," recusa"],"other":["#"," recusas"]}]," no último mês"],\
"Вероятно, не хватило: {requirement} (так в вакансии); в профиле: {profileFact}":["Provavelmente faltou: ",["requirement"]," (conforme a vaga). Seu perfil tem: ",["profileFact"]],\
"Вероятно, не хватило: {requirement} (так в вакансии); подтверждения в профиле не нашли":["Provavelmente faltou: ",["requirement"]," (conforme a vaga). Não encontramos comprovação disso no seu perfil"],\
"Мало данных для вывода":["Poucos dados para tirar conclusões"],\
"Отказы":["Recusas"],\
"Подобрать вакансии без требования «{requirement}»":["Encontrar vagas que não exigem “",["requirement"],"”"],\
"Показать в резюме: {requirement}":["Mostrar no currículo: ",["requirement"]],\
"Поправить резюме":["Corrigir currículo"],\
"Не получилось отменить. Повторите.":["Não foi possível desfazer. Tente de novo."],\
"Отказали":["Recusaram"],\
"Отклик в архиве":["Candidatura arquivada"],\
"Отклик возвращён из архива":["Candidatura restaurada do arquivo"],\
"Отмечено: вы напомнили о себе":["Salvo: lembrete enviado"],\
"Отмечено: интервью":["Salvo: entrevista"],\
"Отмечено: ответили":["Salvo: responderam"],\
"Отмечено: отказ":["Salvo: recusada"],\
"Отмечено: оффер":["Salvo: proposta"],\
"Пригласили на интервью":["Convidado para entrevista"],\
"Прислали оффер":["Recebeu uma proposta"],\
"Разделы карьеры":["Seções de carreira"],\
"История разговоров":["Histórico de conversas"],\
"Записи":["Registros"],\
"Итоги":["Resultados"],\
"План 30-60-90":["Plano de 30-60-90"],\
"Разделы дневника":["Seções do diário"],\
"Журнал":["Registro de atividade"],\
"Лента":["Feed"],\
"Мой опыт":["Minha experiência"],\
"Публикации":["Publicados"],\
"Разделы профиля":["Seções do perfil"],\
"Сводка":["Resumo"],\
"Уточнение профиля":["Perguntas do perfil"],\
"Фото":["Foto"],\
"Что о вас в сети":["Presença online"],\
"Воронка":["Funil"],\
"Загрузка записи":["Enviar uma gravação"],\
"Подготовка к интервью":["Preparação para entrevistas"],\
"Разбор интервью":["Análise da entrevista"],\
"Разбор отказов":["Análise de recusas"],\
"Разбор откликов":["Análise de candidaturas"],\
"Разделы откликов":["Seções de candidaturas"],\
"Компании и люди":["Empresas e pessoas"],\
"Подборка":["Recomendadas"],\
"Разделы вакансий":["Seções de vagas"],\
"Сохранённые":["Salvas"],\
"Ещё разделы":["Mais seções"],\
"новых":["novas"],\
"Что-то пошло не так":["Algo deu errado"],\
"Путь":["Trilha de navegação"],\
"{feature}: на тарифе {plan}":[["feature"],": disponível no ",["plan"]],\
"Эта функция открывается на тарифе {plan} и выше.":["Este recurso está disponível no ",["plan"]," e superiores."],\
"Открыть «Сегодня»":["Abrir Hoje"],\
"Такой страницы нет":["Página não encontrada"],\
"OpenQareer, Сегодня":["OpenQareer, Hoje"],\
"Загрузить снова":["Enviar de novo"],\
"Итог разбора скрыт. Факты остались в профиле":["Resultados ocultos. Os detalhes continuam no seu perfil"],\
"Показать":["Mostrar"],\
"account.initial":["A"],\
"Кабинет":["Espaço de trabalho"],\
"Назад к «Сегодня»":["Voltar a Hoje"],\
"Общие компоненты":["Componentes compartilhados"],\
"ИИ-консультант: открыть":["Abrir o coach de IA"],\
"ИИ-консультант: открыть. Есть предложение":["Abrir o coach de IA. Nova sugestão"],\
"ИИ-консультант: свернуть":["Fechar o coach de IA"],\
"Кто видит":["Quem pode ver"],\
"Уведомления, есть важное":["Notificações, incluindo importantes"],\
"Уведомления, новых: {count}":["Notificações, ",["count"]," novas"],\
"Уведомления, новых: {count}, есть важное":["Notificações, ",["count"]," novas, incluindo importantes"],\
"Загрузка обновления":["Download da atualização"],\
"Обновление приложения":["Atualização do aplicativo"],\
"nav.responses":["Enviadas"],\
"nav.today":["Hoje"],\
"Карьерный дневник":["Diário de carreira"],\
"Назад к аккаунту":["Voltar a Conta"],\
"Назад к вакансиям":["Voltar a Vagas"],\
"Назад к дневнику":["Voltar ao Diário"],\
"Назад к ИИ-консультанту":["Voltar ao coach de IA"],\
"Назад к карьере":["Voltar a Carreira"],\
"Назад к откликам":["Voltar a Candidaturas"],\
"Назад к профилю":["Voltar a Perfil"],\
"Назад к цифровому следу":["Voltar a Presença online"],\
"Назад: {label}":["Voltar a ",["label"]],\
"Открываем ИИ-консультанта…":["Abrindo o coach de IA…"],\
"Доступна новая версия":["Nova versão disponível"],\
"Доступна новая версия. Нажмите, чтобы загрузить":["Nova versão disponível. Clique para baixar"],\
"Доступно обновление":["Atualização disponível"],\
"Загружаем обновление · {percent} %":["Baixando a atualização · ",["percent"],"%"],\
"Загружается новая версия: {percent} %":["Baixando a nova versão: ",["percent"],"%"],\
"Загружается: {percent} %":["Baixando: ",["percent"],"%"],\
"Загрузить":["Baixar"],\
"Не загрузилось — нажмите, чтобы повторить":["O download falhou. Clique para tentar de novo"],\
"Не удалось загрузить новую версию. Нажмите, чтобы повторить":["Não foi possível baixar a nova versão. Clique para tentar de novo"],\
"Не удалось загрузить обновление":["Não foi possível baixar a atualização"],\
"Новая версия готова — применится при перезапуске":["Nova versão pronta: será aplicada ao reiniciar"],\
"Новая версия готова и применится при перезапуске. Нажмите, чтобы перезапустить сейчас":["Nova versão pronta: será aplicada ao reiniciar. Clique para reiniciar agora"],\
"Обновление готово":["Atualização pronta"],\
"Перезапустим, когда закончится отправка":["Vamos reiniciar quando o envio terminar"],\
"Перезапустить без сохранения":["Reiniciar sem salvar"],\
"{who} · интервью {when}":[["who"]," · entrevista ",["when"]],\
"Ближайшее: {nearest}.":["Em breve: ",["nearest"],"."],\
"Ещё {waiting, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} вас":[["waiting","plural",{"one":["Mais ","#"," candidatura espera"],"other":["Mais ","#"," candidaturas esperam"]}]," por você"],\
"Как прошло интервью по «{role}»?":["Como foi a entrevista para ",["role"],"?"],\
"Как прошло интервью с {employer}?":["Como foi a entrevista com ",["employer"],"?"],\
"Открыть «Отклики»":["Abrir Candidaturas"],\
"Закрыть уведомление":["Dispensar notificação"],\
"Подготовиться":["Preparar"],\
"Загружаем уведомления":["Carregando notificações"],\
"Новое.":["Nova."],\
"Новых уведомлений нет":["Nenhuma notificação nova"],\
"Отметить всё прочитанным":["Marcar tudo como lido"],\
"Раньше":["Anteriores"],\
"Важно":["Importante"],\
"Важно: нужно ваше действие":["Importante: precisa da sua atenção"],\
"Показать ещё 20":["Mostrar mais 20"],\
"События откликов":["Novidades das candidaturas"],\
"В резюме город не указан.":["Seu currículo não menciona uma cidade."],\
"Другой город":["Outra cidade"],\
"Не сохранилось. Нажмите ещё раз.":["Não foi salvo. Clique de novo."],\
"Условия поиска не загрузились.":["Não foi possível carregar suas preferências de busca."],\
"{count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":[["count","plural",{"one":["#"," habilidade"],"other":["#"," habilidades"]}]],\
"{places, plural, one {# место} few {# места} many {# мест} other {# места}}":[["places","plural",{"one":["#"," emprego"],"other":["#"," empregos"]}]],\
"Ваш опыт из резюме":["Experiência do seu currículo"],\
"Где ищете работу":["Onde você procura"],\
"Где ищете работу: <b>{where}</b>":["Onde você procura: <b>",["where"],"</b>"],\
"ещё {left}":["mais ",["left"]],\
"Места работы":["Histórico profissional"],\
"Навыки и образование":["Habilidades e formação"],\
"По нему найдём роли, где вы подходите лучше всего, с зарплатой и вакансиями.":["Vamos usá-lo para encontrar os cargos que combinam melhor com você, com salários e vagas."],\
"По нему нашли {count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}, где вы подходите лучше всего, с зарплатой и вакансиями.":["Com base nele, encontramos ",["count","plural",{"one":["#"," cargo"],"other":["#"," cargos"]}]," que combinam melhor com você, com salários e vagas."],\
"Показать роли":["Mostrar cargos"],\
"Проверить опыт":["Conferir experiência"],\
"дальше":["próximo"],\
"Итог появится здесь и в уведомлениях.":["O resultado aparecerá aqui e nas notificações."],\
"Можно уйти в любой раздел.":["Você pode ir a qualquer seção."],\
"Нашли {places}":["Encontramos ",["places"]],\
"Разбор идёт дольше обычного. Можно подождать или загрузить файл снова.":["Está demorando mais que o normal. Você pode esperar ou enviar o arquivo de novo."],\
"Читаем":["Lendo"],\
"Читаем ваше резюме":["Lendo seu currículo"],\
"Выбрать другой файл":["Escolher outro arquivo"],\
"Выбрать цель":["Escolher um objetivo"],\
"Можно уже сейчас":["O que você pode fazer agora"],\
"Начнём с того, что вам нужно сейчас. Поменять можно в любой момент.":["Vamos começar pelo que você precisa agora. Você pode mudar a qualquer momento."],\
"Не удалось сохранить цель. Попробуйте ещё раз.":["Não foi possível salvar o objetivo. Tente de novo."],\
"По нему покажем, кем вы можете работать и сколько за это платят.":["Vamos usá-la para mostrar em que você poderia trabalhar e quanto isso paga."],\
"Расскажите о своём опыте":["Conte sobre sua experiência"],\
"Спросить ИИ-консультанта":["Perguntar ao coach de IA"],\
"Цель поиска":["Objetivo da busca"],\
"Что вы ищете":["O que você procura"],\
"Что вы сейчас ищете?":["O que você procura agora?"],\
"Не удалось сохранить ответ. Нажмите ещё раз.":["Não foi possível salvar sua resposta. Clique de novo."],\
"Отменить ответ":["Desfazer a resposta"],\
"Почему мы так думаем":["Por que achamos isso"],\
"Предложение сменить статус":["Sugestão de mudar seu status"],\
"Хорошо, оставляем «{statusTitle}»":["Certo, vamos manter “",["statusTitle"],"”"],\
"Не удалось вернуть прежний статус.":["Não foi possível restaurar seu status anterior."],\
"Сменить":["Mudar"],\
"Статус возвращён: {revertedTitle}":["Status restaurado: ",["revertedTitle"]],\
"Статус сменён":["Status alterado"],\
"Статус: <b>{title}</b>":["Status: <b>",["title"],"</b>"],\
"«Сегодня» не загрузилось.":["Hoje não carregou."],\
"{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новые вакансии}}":[["count","plural",{"one":["#"," nova vaga"],"other":["#"," novas vagas"]}]],\
"Загружаем «Сегодня»":["Carregando Hoje"],\
"Не удалось загрузить «Сегодня».":["Não foi possível carregar Hoje."],\
"{day} в {time}":[["day"]," às ",["time"]],\
"{count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}}":[["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"Ближе всего — роль «{label}»":["Mais próximo: ",["label"]],\
"Вилка — по {sample} с указанной зарплатой. {label}.":["Faixa baseada em ",["sample"]," com salário informado. ",["label"],"."],\
"Отклик не дошёл":["Sua candidatura não foi entregue"],\
"Посмотреть находку":["Ver o achado"],\
"{interviews, plural, one {# интервью} few {# интервью} many {# интервью} other {# интервью}}":[["interviews","plural",{"one":["#"," entrevista"],"other":["#"," entrevistas"]}]],\
"{offers, plural, one {# оффер} few {# оффера} many {# офферов} other {# оффера}}":[["offers","plural",{"one":["#"," proposta"],"other":["#"," propostas"]}]],\
"С {date}: {count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":["Desde ",["date"],": ",["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"Завтра":["Amanhã"],\
"{unreadCount, plural, one {# новое} few {# новых} many {# новых} other {# новых}}":[["unreadCount","plural",{"one":["#"," nova"],"other":["#"," novas"]}]],\
"Новых нет":["Nada novo"],\
"{count, plural, one {# подключение требует входа} few {# подключения требуют входа} many {# подключений требуют входа} other {# подключения требуют входа}}":[["count","plural",{"one":["#"," conexão precisa"],"other":["#"," conexões precisam"]}]," que você entre"],\
"другое подключение":["outra conexão"],\
"Ответьте на вопросы":["Responda às perguntas"],\
"Вилка <b>{wage}</b>":["Faixa <b>",["wage"],"</b>"],\
"Есть":["Você tem"],\
"Загружаем вакансии":["Carregando vagas"],\
"Искать эту роль":["Buscar este cargo"],\
"Не удалось загрузить вакансии.":["Não foi possível carregar as vagas."],\
"Не удалось загрузить требования.":["Não foi possível carregar os requisitos."],\
"Не хватает":["Faltando"],\
"Подтвердить ещё {factsLeft, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}":["Confirmar mais ",["factsLeft","plural",{"one":["#"," fato"],"other":["#"," fatos"]}]],\
"Подходящих вакансий нет":["Nenhuma vaga compatível"],\
"совпадение":["compatibilidade"],\
"Считаем требования":["Calculando requisitos"],\
"Загружаем дела на сегодня":["Carregando as tarefas de hoje"],\
"На сегодня дел нет":["Nada para fazer hoje"],\
"Напишем, как только появятся новые вакансии по вашим ролям.":["Avisaremos quando houver novas vagas para os seus cargos."],\
"Не удалось загрузить дела на сегодня.":["Não foi possível carregar as tarefas de hoje."],\
"Не удалось загрузить остальные дела.":["Não foi possível carregar as outras tarefas."],\
"Уточнить профиль":["Completar seu perfil"],\
"Работа, знаю кем":["Emprego, sei qual"],\
"Работа, пока не знаю кем":["Emprego, ainda não sei qual"],\
"Работаю, присматриваюсь к предложениям":["Trabalhando, aberto a propostas"],\
"Работу, и знаю, кем хочу работать":["Um emprego, e sei o que quero fazer"],\
"Работу, но пока не знаю, кем":["Um emprego, mas ainda não sei o quê"],\
"Расту на текущей работе":["Crescendo no meu emprego atual"],\
"Смена профессии":["Mudança de carreira"],\
"Уже работаю, хочу расти":["Já tenho emprego e quero crescer"],\
"Хочу сменить профессию":["Quero mudar de carreira"],\
"{count} из {total, plural, one {# частого требования} few {# частых требований} many {# частых требований} other {# частых требований}} у вас уже есть":["Você já tem ",["count"]," de ",["total","plural",{"one":["#"," requisito comum"],"other":["#"," requisitos comuns"]}]],\
"{sampleSize, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["sampleSize","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"LinkedIn · черновик готов":["LinkedIn · rascunho pronto"],\
"Ближайшее: {place}, интервью {moment}.":["Em breve: ",["place"],", entrevista ",["moment"],"."],\
"Ваши отклики: {applied}":["Suas candidaturas: ",["applied"]],\
"Ещё {count, plural, one {# дело} few {# дела} many {# дел} other {# дела}}":[["count","plural",{"one":["Mais ","#"," tarefa"],"other":["Mais ","#"," tarefas"]}]],\
"Частые требования — из {sample} по роли «{roleTitle}».":["Requisitos comuns de ",["sample"]," para ",["roleTitle"],"."],\
"Не удалось загрузить уведомления.":["Não foi possível carregar as notificações."],\
"Не удалось отметить всё прочитанным.":["Não foi possível marcar tudo como lido."],\
"Не удалось отметить уведомление прочитанным.":["Não foi possível marcar a notificação como lida."],\
"Все отклики":["Todas as candidaturas"],\
"Показано {shown} из {total} дел":["Mostrando ",["shown"]," de ",["total"]," tarefas"],\
"Что ещё сделать сегодня":["O que mais fazer hoje"],\
"Скрыто":["Oculta"],\
"«{company}» прислала оффер":[["company"]," enviou uma proposta"],\
"Ближайшее интервью {day}, «{who}»":["Próxima entrevista ",["day"],", ",["who"]],\
"Как прошло интервью с «{employer}»?":["Como foi a entrevista com a ",["employer"],"?"],\
"Отклик в «{employer}» не дошёл.":["Sua candidatura para a ",["employer"]," não foi entregue."],\
"Отклик на «{role}» не дошёл.":["Sua candidatura para ",["role"]," não foi entregue."],\
"Открыть оффер":["Abrir a proposta"],\
"Разберём ответы и подготовим письмо после встречи.":["Depois da entrevista, vamos analisar suas respostas e escrever um follow-up."],\
"Сравните условия с вашими ожиданиями и другими офферами.":["Compare as condições com suas expectativas e outras propostas."],\
"Выбрать новую роль":["Escolher um novo cargo"],\
"Какую должность хотите через год?":["Que posição você quer daqui a um ano?"],\
"Какую роль ищете?":["Que cargo você procura?"],\
"Куда хотите перейти?":["Para qual área você quer ir?"],\
"Например, операционный директор":["Por exemplo, diretor de operações"],\
"Например, продакт-менеджер":["Por exemplo, gerente de produto"],\
"Нашли {found} по вашему опыту.":["Encontramos ",["found"]," que combinam com sua experiência."],\
"По вашему опыту нашли {found} с зарплатой и числом вакансий.":["Com base na sua experiência, encontramos ",["found"]," com salários e número de vagas."],\
"По вашему опыту подберём роли с зарплатой и числом вакансий.":["Vamos encontrar cargos que combinam com sua experiência, com salários e número de vagas."],\
"Покажем вакансии по ней и зарплату в вашем городе.":["Mostraremos vagas para ele e quanto ele paga na sua cidade."],\
"Покажем, что из опыта уже подходит и чего не хватает. Подберём вакансии в промежуточной роли.":["Mostraremos o que da sua experiência já combina e o que falta, e encontraremos vagas em um cargo de transição."],\
"Показать {total, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":["Mostrar ",["total","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"Показать вакансии":["Mostrar vagas"],\
"Помочь выбрать":["Me ajude a escolher"],\
"Посмотрите, кем вы можете работать":["Veja em que você poderia trabalhar"],\
"Поставить цель":["Definir uma meta"],\
"Сравним с вашей ролью и соберём план на 90 дней в «Дневнике».":["Vamos compará-la com o seu cargo e montar um plano de 90 dias no seu Diário."],\
"{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}":[["count","plural",{"one":["#"," candidatura"],"other":["#"," candidaturas"]}]],\
"{count} без ответа дольше двух недель":[["count"]," sem resposta há mais de duas semanas"],\
"Без ответа {silent} · можно напомнить {remind}":["Sem resposta ",["silent"]," · dá para lembrar ",["remind"]],\
"В архив {count}":["Arquivar ",["count"]],\
"В архиве {count}":["No arquivo: ",["count"]],\
"Можно напомнить о себе: {company}":["Você pode voltar a falar com ",["company"]],\
"Строка скрыта":["Linha oculta"],\
"Сменим статус на «{status}» и покажем подборку.":["Vamos mudar seu status para “",["status"],"” e mostrar suas vagas recomendadas."],\
"Статус возвращён: «{title}»":["Status restaurado: ",["title"]],\
"Статус: «{title}»":["Status: ",["title"]],\
"Все {count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}":[["count","plural",{"one":["Todas as ","#"," vaga"],"other":["Todas as ","#"," vagas"]}]],\
"Напишем, когда появятся. Можно расширить условия поиска.":["Escreveremos para você quando elas aparecerem. Você pode ampliar suas preferências de busca."],\
"Новые вакансии по вашим ролям":["Novas vagas para os seus cargos"],\
"{subject}, с {day}":[["subject"],", desde ",["day"]],\
"День {day} из {total}":["Dia ",["day"]," de ",["total"]],\
"Записано в профиль":["Salvo no seu perfil"],\
"Записать в профиль":["Salvar no perfil"],\
"Запишем результат в профиль":["Vamos salvar um resultado no seu perfil"],\
"Например: запустили еженедельный релиз":["Por exemplo: lançamos uma versão semanal"],\
"Не записалось, попробуйте ещё раз":["Não foi salvo. Tente de novo"],\
"План к цели «{goal}»":["Plano para a sua meta: ",["goal"]],\
"Подготовить":["Preparar"],\
"{title} готов":[["title"]," está pronta"],\
"{title} почти готов":[["title"]," está quase pronta"],\
"Отклик в «{company}»":["Candidatura para a ",["company"]],\
"Отклик на «{role}»":["Candidatura para ",["role"]],\
"Письмо и резюме готовы к проверке":["A carta de apresentação e o currículo estão prontos para revisão"],\
"Письмо и резюме одобрены":["Carta de apresentação e currículo aprovados"],\
"Письмо и резюме одобрены.":["Carta de apresentação e currículo aprovados."],\
"Письмо и резюме собраны под вакансию. Проверьте их и откликнитесь.":["Sua carta de apresentação e seu currículo foram adaptados à vaga. Confira e candidate-se."],\
"Пост «{title}»":["Post: ",["title"]],\
"Пост {title}":["Post: ",["title"]],\
"Проверить и откликнуться":["Revisar e candidatar-se"],\
"Черновик готов":["Rascunho pronto"],\
"{company}, с {day}":[["company"],", desde ",["day"]],\
"День <n>{day}</n> из <n>{total}</n>":["Dia <n>",["day"],"</n> de <n>",["total"],"</n>"],\
"Загружаем план":["Carregando o plano"],\
"Например: запустила еженедельный релиз":["Por exemplo: lançamos uma versão semanal"],\
"Не удалось загрузить план.":["Não foi possível carregar o plano."],\
"Все связи":["Todas as conexões"],\
"Знакомые в компании":["Pessoas que você conhece na empresa"],\
"Знакомые в компании · {count}":["Pessoas que você conhece na empresa · ",["count"]],\
"Откликнулся":["Candidatura enviada"],\
"Вакансия не найдена":["Vaga não encontrada"],\
"Загружаем вакансию…":["Carregando a vaga…"],\
"Не удалось загрузить вакансию":["Não foi possível carregar a vaga"],\
"{city} и ещё {others}":[["city"]," e mais ",["others"]],\
"{count, plural, one {# город} few {# города} many {# городов} other {# города}}":[["count","plural",{"one":["#"," cidade"],"other":["#"," cidades"]}]],\
"Город вакансии":["Cidade da vaga"],\
"<n>{count}</n> {count, plural, one {знакомый} other {знакомых}}":["<n>",["count"],"</n> ",["count","plural",{"one":["pessoa que você conhece"],"other":["pessoas que você conhece"]}]],\
"Ещё <n>{count}</n> {count, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}}":["Mais <n>",["count"],"</n> ",["count","plural",{"one":["vaga"],"other":["vagas"]}]],\
"Карточка компании":["Página da empresa"],\
"Откликнуться напрямую":["Candidatar-se direto"],\
"Вывод ИИ-консультанта":["Parecer do coach de IA"],\
"Деньги · {big}":["Salário · ",["big"]],\
"Написать {toName}":["Escrever para ",["toName"]],\
"О компании и люди":["Sobre a empresa e as pessoas"],\
"Открыть: вакансия":["Abrir: vaga"],\
"Загрузите резюме — посчитаем совпадение.":["Envie seu currículo para obter um percentual de compatibilidade."],\
"Мало требований для расчёта":["Poucos requisitos para calcular"],\
"Не удалось посчитать совпадение":["Não foi possível calcular a compatibilidade"],\
"Нет профиля":["Sem perfil"],\
"Совпадение {percent} %":[["percent"],"% de compatibilidade"],\
"Совпадение <n>{percent} %</n>":["Compatibilidade <n>",["percent"],"%</n>"],\
"Считаем совпадение…":["Calculando sua compatibilidade…"],\
"Текст вакансии скрыт":["A descrição da vaga está oculta"],\
"Почему {percent} %":["Por que ",["percent"],"%"],\
"только {area}":["somente ",["area"]],\
"{circle, plural, =1 {1-й круг} other {#-й круг}}":[["circle","plural",{"1":["1º grau"],"2":["2º grau"],"3":["3º grau"],"one":["grau ","#"],"other":["grau ","#"]}]],\
"Вакансии и люди компании":["Vagas e pessoas da empresa"],\
"Кто нанимает":["Quem está contratando"],\
"Кто нанимает в {name}":["Quem está contratando na ",["name"]],\
" · есть пропуски":[" · com algumas lacunas"],\
" · подходит":[" · combina bem"],\
"Общее резюме, PDF":["Currículo geral, PDF"],\
"Резюме hh.ru «{hhTitle}»{value}":["Currículo do hh.ru “",["hhTitle"],"”",["value"]],\
"Резюме hh.ru не выбрано":["Nenhum currículo do hh.ru selecionado"],\
"ваши ожидания":["sua expectativa"],\
"Ваши ожидания внутри вилки":["Sua expectativa está dentro da faixa"],\
"Ваши ожидания внутри оценки рынка":["Sua expectativa está dentro da estimativa de mercado"],\
"Ваши ожидания выше вилки":["Sua expectativa está acima da faixa"],\
"Ваши ожидания выше оценки рынка":["Sua expectativa está acima da estimativa de mercado"],\
"Ваши ожидания ниже вилки":["Sua expectativa está abaixo da faixa"],\
"Ваши ожидания ниже оценки рынка":["Sua expectativa está abaixo da estimativa de mercado"],\
"вилка":["faixa salarial"],\
"Откуда это число":["De onde vem este número"],\
"рынок":["mercado"],\
"Загружаем вакансию":["Carregando a vaga"],\
"Не удалось открыть вакансию":["Não foi possível abrir a vaga"],\
"Открыть на сайте":["Abrir no site"],\
"Сравнение с одной вакансией — не оценка рынка":["Isto compara você com uma vaga, não com o mercado"],\
"Будет плюсом":["Diferencial"],\
"Проверить: {text}":["Verificar: ",["text"]],\
"Не удалось загрузить текст":["Não foi possível carregar a descrição"],\
"Читаем текст вакансии":["Lendo a descrição da vaga"],\
"Как откликнуться":["Como se candidatar"],\
"Написать: {name}":["Escrever para ",["name"]],\
"Участник сети":["Membro da rede"],\
"{matched} из {total} требований есть в профиле":["seu perfil cobre ",["matched"]," de ",["total"]," requisitos"],\
"{opening}: {count}, включая «{text}».":[["opening"],": ",["count"],", incluindo “",["text"],"”."],\
"{opening}: {count}, самое сильное — «{text}».":[["opening"],": ",["count"],". A maior compatibilidade é “",["text"],"”."],\
"{opening}: {count}.":[["opening"],": ",["count"],"."],\
"Можно откликаться с оговоркой":["Vale a pena se candidatar, com uma ressalva"],\
"Скорее не стоит":["Provavelmente não vale a pena se candidatar"],\
"Спросят про «{text}» — в профиле это есть частично, подготовьте пример.":["Espere uma pergunta sobre “",["text"],"”. Seu perfil cobre isso em parte, então prepare um exemplo."],\
"Спросят про «{text}» — в профиле этого нет, готовьте честный ответ.":["Espere uma pergunta sobre “",["text"],"”. Isso não está no seu perfil, então prepare uma resposta honesta."],\
"Стоит откликаться":["Vale a pena se candidatar"],\
"Сначала проверьте страну: удалённо только из {labels}, Россия в тексте не названа.":["Confira o país primeiro: remoto somente de ",["labels"],", a Rússia não é mencionada."],\
"{circle, plural, =1 {1 круг} other {# круг}}":[["circle","plural",{"1":["1º grau"],"2":["2º grau"],"3":["3º grau"],"one":["grau ","#"],"other":["grau ","#"]}]],\
"Мои связи в компании · {named}":["Minhas conexões na empresa · ",["named"]],\
"Рекрутер этой вакансии":["Recrutador desta vaga"],\
"Не удалось загрузить вакансию.":["Não foi possível carregar a vaga."],\
"Опубликована {date}":["Publicada ",["date"]],\
"Похожие есть в подборке.":["Você encontra vagas parecidas nas suas recomendadas."],\
"Не удалось открыть вакансию.":["Não foi possível abrir a vaga."],\
"Сравнение с одной вакансией":["Comparado com uma vaga"],\
"Это не оценка рынка: процент считаем только по этому тексту.":["Isto não é uma estimativa de mercado: o percentual se baseia só neste texto."],\
"Загрузите резюме, и посчитаем совпадение с этой вакансией.":["Envie seu currículo para ver o quanto você combina com esta vaga."],\
"Можно, с оговоркой":["Possível, com uma ressalva"],\
"Не удалось посчитать совпадение.":["Não foi possível calcular a compatibilidade."],\
"Новые расчёты появятся {day}.":["Novas compatibilidades estarão disponíveis em ",["day"],"."],\
"Новые расчёты появятся в следующем месяце.":["Novas compatibilidades estarão disponíveis no próximo mês."],\
"Появится через минуту":["Pronto em um minuto"],\
"Расчёты на месяц закончились":["Acabaram as compatibilidades deste mês"],\
"Совет ИИ-консультанта":["Conselho do coach de IA"],\
"Считаем совпадение":["Calculando sua compatibilidade"],\
"Да, расскажу":["Sim, vou explicar"],\
"Есть у вас такой опыт: «{text}»?":["Você tem esta experiência: “",["text"],"”?"],\
"Откликнулись":["Candidatura enviada"],\
"Откликнулись {date}":["Candidatura enviada ",["date"]],\
"Сохранить вакансию":["Salvar vaga"],\
"Удалённо · только из ЕС":["Remoto · somente UE"],\
"эта вакансия":["esta vaga"],\
"Эта вакансия":["Esta vaga"],\
"Ещё: не подходит, скрыть, поделиться":["Mais: não combina, ocultar, compartilhar"],\
"Не удалось скопировать ссылку":["Não foi possível copiar o link"],\
"Поделиться":["Compartilhar"],\
"Скрыта из подборки":["Oculta das suas vagas recomendadas"],\
"Ссылка скопирована":["Link copiado"],\
"vacancyText.hide":["Ocultar"],\
"Не удалось загрузить текст.":["Não foi possível carregar a descrição."],\
"нет в опыте":["não está na sua experiência"],\
"Работодатель показывает его только после отклика.":["O empregador só a mostra depois que você se candidata."],\
"{matched} из {total, plural, one {# требования} other {# требований}} есть в вашем опыте":["Você tem ",["matched"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"{opening}: сильнее всего совпадает «{text}».":[["opening"],". A maior compatibilidade é “",["text"],"”."],\
"В вакансии {count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}.":["A vaga tem ",["count","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}],"."],\
"Есть: {fact}":["Você tem: ",["fact"]],\
"Не всё есть в опыте: «{text}». Напишите в письме, как быстро осваивали новое.":["Sua experiência não cobre “",["text"],"”. Na carta de apresentação, mostre a rapidez com que você aprendeu coisas novas."],\
"Неизвестно":["Desconhecido"],\
"Нет в опыте":["Não está na sua experiência"],\
"Пожелания «будет плюсом» процент не снижают.":["Os diferenciais não reduzem seu percentual."],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total} дают {percent} %.":["O percentual mostra quantos requisitos da vaga a sua experiência cobre: ",["matched"]," de ",["total"]," dão ",["percent"],"%."],\
"Спросят про «{text}».":["Espere uma pergunta sobre “",["text"],"”."],\
"Сравните текст с опытом сами.":["Compare você mesmo a descrição com a sua experiência."],\
"Частично":["Em parte"],\
"Частично: {fact}":["Em parte: ",["fact"]],\
"Частичное совпадение считаем за половину.":["Uma compatibilidade parcial conta como metade."],\
"{amount} {sign}":[["sign"],["amount"]],\
"{amount} ₽":["₽",["amount"]],\
"{amount} тыс. ₽":["₽",["amount"]," mil"],\
"{money} в месяц по курсу ЦБ на {day}":[["money"]," por mês pelo câmbio de ",["day"]],\
"{money} по курсу ЦБ на {day}":[["money"]," pelo câmbio de ",["day"]],\
"Ваши ожидания выше: здесь платят до {sum}.":["Sua expectativa é maior: esta vaga paga até ",["sum"],"."],\
"Ваши ожидания: от {amount}":["Sua expectativa: a partir de ",["amount"]],\
"до вычета налога":["antes dos impostos"],\
"Можно просить от {sum}.":["Você pode pedir ",["sum"]," ou mais."],\
"на руки":["após impostos"],\
"Рынок роли в {city}: {range}":["Mercado para o cargo em ",["city"],": ",["range"]],\
"Рынок роли: {range}":["Mercado para o cargo: ",["range"]],\
"Работодатель снял её {day}.":["O empregador a retirou em ",["day"],"."],\
"Работодатель снял её.":["O empregador a retirou."],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}} в этом месяце":[["left","plural",{"one":["Resta ","#"," candidatura"],"other":["Restam ","#"," candidaturas"]}]," neste mês"],\
"На тарифе выше откликов больше.":["Um plano superior dá mais candidaturas."],\
"Новые появятся {day}.":["Você receberá novas em ",["day"],"."],\
"Сначала проверьте страну: работодатель нанимает только жителей ЕС":["Confira o país primeiro: o empregador contrata apenas residentes da UE"],\
"Сначала проверьте страну. Работодатель нанимает только здесь: {countries}.":["Confira o país primeiro. O empregador contrata apenas aqui: ",["countries"],"."],\
"Письмо готово":["A carta de apresentação está pronta"],\
"резюме «{resumeTitle}»":["currículo “",["resumeTitle"],"”"],\
"резюме «{resumeTitle}» подходит":["o currículo “",["resumeTitle"],"” combina bem"],\
"резюме «{resumeTitle}», есть пропуски":["currículo “",["resumeTitle"],"”, com algumas lacunas"],\
"резюме hh.ru не выбрано":["nenhum currículo do hh.ru selecionado"],\
"Через ваш hh.ru":["Pelo seu hh.ru"],\
"{count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}":[["count","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]],\
"желательно":["diferencial"],\
"неизвестно":["desconhecido"],\
"нет в профиле":["não está no seu perfil"],\
"следует из опыта: {impliedRole}":["sugerido pela sua experiência: ",["impliedRole"]],\
"Требования · {count}":["Requisitos · ",["count"]],\
"Требования: {matched} из {total} есть в профиле":["Requisitos: ",["matched"]," de ",["total"]," estão no seu perfil"],\
"частично · {quote}":["em parte · ",["quote"]],\
"{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}} с зарплатой":[["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]," com salário informado"],\
"в вакансии":["na vaga"],\
"в вакансии {money}, курс ЦБ на {day}":[["money"]," na vaga, câmbio de ",["day"]],\
"Ваши ожидания — {value}":["Você espera ",["value"]],\
"рынка по роли нет":["sem dados de mercado para o cargo"],\
"Рынка по этой роли нет: мало вакансий с зарплатой.":["Sem dados de mercado para este cargo: poucas vagas informam salário."],\
"рынок {range}":["mercado ",["range"]],\
"Рынок по роли {range}":["Mercado para este cargo: ",["range"]],\
"Шкала: {head}":["Escala: ",["head"]],\
"Шкала: {head}; ваши ожидания {mine} отмечены":["Escala: ",["head"],"; sua expectativa de ",["mine"]," está marcada"],\
"Шкала: {head}; вилка вакансии и ваши ожидания {mine} отмечены":["Escala: ",["head"],"; a faixa da vaga e sua expectativa de ",["mine"]," estão marcadas"],\
"Шкала: {head}; вилка вакансии отмечена":["Escala: ",["head"],"; a faixa da vaga está marcada"],\
"{left, plural, one {Остался # отклик} few {Осталось # отклика} many {Осталось # откликов} other {Осталось # отклика}}":[["left","plural",{"one":["Resta ","#"," candidatura"],"other":["Restam ","#"," candidaturas"]}]],\
"hh.ru — письмо и ваше резюме":["hh.ru: carta de apresentação e seu currículo"],\
"Откликнуться на hh.ru":["Candidatar-se pelo hh.ru"],\
"Открыть вакансию на {name}":["Abrir a vaga no ",["name"]],\
"Открыть на {name}":["Abrir no ",["name"]],\
"Пост в Telegram":["Post no Telegram"],\
"Сайт компании — анкета из {count, plural, one {# вопроса} other {# вопросов}}":["Site da empresa: formulário com ",["count","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}]],\
"Через знакомого — {name}":["Por alguém que você conhece: ",["name"]],\
"Через знакомого: {name}":["Por alguém que você conhece: ",["name"]],\
"{cities}, ещё {rest}":[["cities"],", mais ",["rest"]],\
"{sum} в час":[["sum"]," por hora"],\
"В вакансии {original}; {rates}":["Informado como ",["original"],"; ",["rates"]],\
"В валюте оценки {original}; {rates}":["Estimado em ",["original"],"; ",["rates"]],\
"курс ЦБ на {date}":["câmbio de ",["date"]],\
"курс ЦБ на {date}: {pairs}":["câmbio de ",["date"],": ",["pairs"]],\
"сильное":["forte"],\
"слабое":["fraca"],\
"Удалённо · везде":["Remoto · de qualquer lugar"],\
"хорошее":["boa"],\
"частичное":["parcial"],\
"Вилка {caption}":["Faixa ",["caption"]],\
"Знакомый: {friend}":["Você conhece: ",["friend"]],\
"Открыть полностью":["Abrir a vaga completa"],\
"Сводка: {canonicalTitle} · {company}":["Resumo: ",["canonicalTitle"]," · ",["company"]],\
"Требования из текста вакансии сверены с опытом в профиле: есть в профиле — целиком, частично — наполовину.":["Comparamos os requisitos do anúncio com a experiência do seu perfil. O que você tem conta por inteiro, e as compatibilidades parciais contam como metade."],\
"Зарплата от — в условиях поиска":["O salário mínimo está nas suas preferências de busca"],\
"локации":["locais"],\
"Найти: {label}":["Encontrar: ",["label"]],\
"Остальные":["Outros"],\
"роли":["cargos"],\
"Частые":["Populares"],\
" · по возрастанию":[" · do menor para o maior"],\
" · по убыванию":[" · do maior para o menor"],\
"Дата · {date}":["Data · ",["date"]],\
"Локации · {count}":["Locais · ",["count"]],\
"Показать {shown, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}":["Mostrar ",["shown","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"Показать {shown}":["Mostrar ",["shown"]],\
"Роли · {count}":["Cargos · ",["count"]],\
"Сбросить фильтры":["Redefinir filtros"],\
"Формат · {count}":["Formato de trabalho · ",["count"]],\
"+ ещё {rest}":["+ mais ",["rest"]],\
"Все фильтры":["Todos os filtros"],\
"Фильтры вакансий":["Filtros de vagas"],\
"Фильтры: {kind}":["Filtros: ",["kind"]],\
"Показать скрытые":["Mostrar ocultas"],\
"Вернуть в подборку":["Voltar às recomendadas"],\
"Возвращаем…":["Restaurando…"],\
"Действия: {name}":["Ações: ",["name"]],\
"Скопировать ссылку":["Copiar link"],\
"У вакансии нет ссылки":["Esta vaga não tem link"],\
"Ещё действия":["Mais ações"],\
"Загружаем скрытые…":["Carregando vagas ocultas…"],\
"Почему скрыто: {name}":["Por que está oculta: ",["name"]],\
"скрыто":["oculta"],\
"Скрытые вакансии":["Vagas ocultas"],\
"Скрытые вакансии не загрузились":["As vagas ocultas não carregaram"],\
"Скрытых вакансий нет":["Nenhuma vaga oculta"],\
"Вакансии по опыту показаны без процента":["As vagas baseadas na sua experiência aparecem sem percentual de compatibilidade"],\
"Выберите роль, и посчитаем совпадение":["Escolha um cargo para obter um percentual de compatibilidade"],\
"Загружаем подборку…":["Carregando suas vagas recomendadas…"],\
"Опыта в профиле нет":["Nenhuma experiência no seu perfil"],\
"Отметки «сохранено» и «откликнулись» не загрузились.":["As marcas Salva e Candidatou-se não carregaram."],\
"Отметки «сохранено» и «откликнулся» не загрузились":["As marcas Salva e Candidatou-se não carregaram"],\
"По фильтрам ничего":["Nenhuma vaga para estes filtros"],\
"Подборка не обновилась":["Suas vagas recomendadas não foram atualizadas"],\
"Подборка не отсортировалась":["Suas vagas recomendadas não foram ordenadas"],\
"Профиль пуст":["Seu perfil está vazio"],\
"Снять условие":["Remover este filtro"],\
"Напишем, когда появятся новые.":["Avisaremos quando surgirem novas."],\
"нет профиля":["ainda sem perfil"],\
"Сортируем подборку…":["Ordenando suas vagas recomendadas…"],\
"Требования из текста вакансии · {count}":["Requisitos da descrição da vaga · ",["count"]],\
"Вы добавили":["Adicionado por você"],\
"Действия: {title}":["Ações: ",["title"]],\
"Сравнение с одной вакансией, не оценка рынка":["Comparado com uma vaga, não com o mercado"],\
"{matched} из {total}<h> требований есть в профиле</h>":[["matched"]," de ",["total"],"<h> requisitos estão no seu perfil</h>"],\
"ваша вакансия, видна только вам":["sua vaga, visível só para você"],\
"Ваша вакансия: {title}":["Sua vaga: ",["title"]],\
"ваша<h>, видна только вам</h>":["sua<h>, visível só para você</h>"],\
"Видна только вам":["Visível só para você"],\
"всего {total} треб.":[["total"]," req. no total"],\
"Ещё действия: {ownName}":["Mais ações: ",["ownName"]],\
"мало требований":["poucos requisitos"],\
"по {total} треб.":["de ",["total"]," req."],\
"Раскрыть":["Expandir"],\
"совпадение, {tier}":["compatibilidade, ",["tier"]],\
"считаем":["calculando"],\
"считаем…":["calculando…"],\
"Убрать из сохранённых":["Remover das salvas"],\
"Удалить: {title}":["Excluir: ",["title"]],\
"Вставить текст":["Colar o texto"],\
"Закрыть: своя вакансия":["Fechar: sua própria vaga"],\
"На странице нет текста вакансии":["A página não tem descrição de vaga"],\
"Проверить свою вакансию":["Verificar sua própria vaga"],\
"Своих вакансий уже {max} — это предел":["Você atingiu o limite de ",["max"]," vagas próprias"],\
"Своя вакансия":["Sua própria vaga"],\
"Ссылка или текст вакансии":["Link ou descrição da vaga"],\
"Страница не открылась":["A página não abriu"],\
"Читаем вакансию…":["Lendo a vaga…"],\
"Этот сайт не разрешает читать страницу":["Este site não permite a leitura da página"],\
"новые":["mais recentes"],\
"по столбцу «{column}»":["por “",["column"],"”"],\
"с большей зарплатой":["maior salário"],\
"с большим совпадением":["maior compatibilidade"],\
"В подборке одна роль":["Suas vagas recomendadas cobrem um cargo"],\
"Все роли на {upgrade}":["Todos os cargos no ",["upgrade"]],\
"Выбрано {selected} из {max} ролей":[["selected"]," de ",["max"]," cargos selecionados"],\
"Другие роли на {upgrade}":["Outros cargos no ",["upgrade"]],\
"На Free роль можно менять раз в месяц":["No Free, você pode mudar de cargo uma vez por mês"],\
"Сменить роль можно {day}":["Você pode mudar de cargo em ",["day"]],\
"дд.мм":["dd/mm"],\
"Когда откликнулись, дд.мм":["Data da candidatura, dd/mm"],\
"Мало денег":["Pagamento baixo demais"],\
"Назад к действиям":["Voltar às ações"],\
"Не та компания":["Empresa errada"],\
"Не те условия":["Condições erradas"],\
"Нет такой даты":["Esta data não existe"],\
"Отметить":["Marcar"],\
"Скрываем…":["Ocultando…"],\
"Скрыть вакансию":["Ocultar vaga"],\
"Уже неактуально":["Não é mais relevante"],\
"Уже откликнулись":["Já me candidatei"],\
"Закрытые сохранённые вакансии":["Vagas salvas encerradas"],\
"{count, plural, one {сохранённая вакансия} few {сохранённые вакансии} many {сохранённых вакансий} other {сохранённые вакансии}}":[["count","plural",{"one":["vaga salva"],"other":["vagas salvas"]}]],\
"Загружаем сохранённые вакансии":["Carregando vagas salvas"],\
"Не удалось удалить. Попробуйте ещё раз.":["Não foi possível excluir. Tente de novo."],\
"Перейти в подборку":["Ir para as recomendadas"],\
"Сохранённые вакансии":["Vagas salvas"],\
"Сохранённые вакансии не загрузились":["As vagas salvas não carregaram"],\
"Сохранённых вакансий нет":["Nenhuma vaga salva"],\
"Сохраните вакансию закладкой в подборке, и она появится здесь":["Marque uma vaga nas suas recomendadas e ela aparecerá aqui"],\
"Проверить {count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}":["Verificar ",["count","plural",{"one":["#"," habilidade"],"other":["#"," habilidades"]}]],\
"Не скрыто вакансий: {failed}":["Vagas não ocultadas: ",["failed"]],\
"Не удалось разобрать подборку":["Não foi possível analisar as vagas"],\
"Подборка слабо совпадает · подходит <n>{keep}</n> из <n>{total}</n>":["Estas vagas combinam pouco · <n>",["keep"],"</n> de <n>",["total"],"</n> combinam"],\
"Разбираем <n>{total}</n> {total, plural, one {вакансию} few {вакансии} many {вакансий} other {вакансии}}…":["Analisando <n>",["total"],"</n> ",["total","plural",{"one":["vaga"],"other":["vagas"]}],"…"],\
"Разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Analisadas as primeiras <n>",["total"],"</n> de <n>",["pool"],"</n> ",["pool","plural",{"one":["vaga"],"other":["vagas"]}]],\
"Скрывать нечего: вакансия подходит":["Nada a ocultar: a vaga combina"],\
"Скрывать нечего: все <n>{total}</n> {total, plural, one {вакансия} few {вакансии} many {вакансий} other {вакансии}} подходят":["Nada a ocultar: ",["total","plural",{"one":["a vaga combina"],"other":["todas as vagas combinam"]}]," (<n>",["total"],"</n>)"],\
"Скрывать нечего: разобраны первые <n>{total}</n> из <n>{pool}</n> {pool, plural, one {вакансии} other {вакансий}}":["Nada a ocultar: analisadas as primeiras <n>",["total"],"</n> de <n>",["pool"],"</n> ",["pool","plural",{"one":["vaga"],"other":["vagas"]}]],\
"Скрыть выбранные · <n>{count}</n>":["Ocultar selecionadas · <n>",["count"],"</n>"],\
"Вы откликнулись":["Você se candidatou"],\
"Выберите роль":["Escolher um cargo"],\
"Ещё: не подходит, скрыть, поделиться. {name}":["Mais: não combina, ocultar, compartilhar. ",["name"]],\
"Скрыть: {name}":["Ocultar: ",["name"]],\
"Вакансии: таблица с сортировкой по столбцам":["Vagas: tabela com colunas ordenáveis"],\
"Город и формат":["Cidade e formato"],\
"Действия":["Ações"],\
"Как пересчитаны деньги":["Como os salários são convertidos"],\
"сортировать":["ordenar"],\
"{line}. Можно просить от {from}":[["line"],". Você pode pedir a partir de ",["from"]],\
"{text}, вы просите от {floor}":[["text"],", você quer ",["floor"]," ou mais"],\
"В компании из «Мои связи»: <b>{name}</b>":["De Minhas conexões nesta empresa: <b>",["name"],"</b>"],\
"В компании из «Мои связи»: <b>{name}</b> и ещё {rest}":["De Minhas conexões nesta empresa: <b>",["name"],"</b> e mais ",["rest"]],\
"Деньги:":["Salário:"],\
"Задачи:":["Tarefas:"],\
"Не хватает: {skills}.":["Faltando: ",["skills"],"."],\
"Требования:":["Requisitos:"],\
"Без откликов":["Sem candidatura"],\
"в России":["na Rússia"],\
"Где: {where}":["Onde: ",["where"]],\
"Дата: {dateLabel}":["Data: ",["dateLabel"]],\
"За неделю":["Última semana"],\
"за рубежом":["no exterior"],\
"От {thousands} тыс. {sign}":["A partir de ",["sign"],["thousands"]," mil"],\
"с переездом":["com mudança de cidade"],\
"Убрать: {drop}":["Remover: ",["drop"]],\
"удалённо из любой страны":["remoto de qualquer país"],\
"удалённо из России":["remoto da Rússia"],\
"Формат: {formats}":["Formato de trabalho: ",["formats"]],\
"{total, plural, one {Все # вакансия} few {Все # вакансии} many {Все # вакансий} other {Все # вакансии}}":[["total","plural",{"one":["Toda ","#"," vaga"],"other":["Todas as ","#"," vagas"]}]],\
"Все роли":["Todos os cargos"],\
"Добавьте опыт, и увидите, какие вакансии вам подходят.":["Adicione sua experiência para ver quais vagas combinam com você."],\
"Загружаем скрытые":["Carregando vagas ocultas"],\
"Искать по фильтрам можно уже сейчас.":["Você já pode buscar com filtros."],\
"Показано {shown} из {total}{own, plural, =0 {} =1 { и ваша вакансия} other { и ваши вакансии}}":["Mostrando ",["shown"]," de ",["total"],["own","plural",{"0":[],"one":[" e a sua vaga"],"other":[" e as suas vagas"]}]],\
"Почему скрыто: {canonicalTitle}":["Por que está oculta: ",["canonicalTitle"]],\
"Скрытые вакансии не загрузились.":["As vagas ocultas não carregaram."],\
"Скрытые вами":["Ocultas por você"],\
"Скрытые вами · {total}":["Ocultas por você · ",["total"]],\
"помогают с переездом":["apoio à mudança de cidade"],\
"Где уже откликнулись":["Já me candidatei"],\
"Деньги от, в месяц":["Salário mensal a partir de"],\
"За месяц":["Último mês"],\
"Найти город":["Encontrar uma cidade"],\
"Найти роль":["Encontrar um cargo"],\
"Новые":["Mais recentes"],\
"Открыть условия поиска":["Abrir preferências de busca"],\
"С большей зарплатой":["Maior salário"],\
"С большим совпадением":["Maior compatibilidade"],\
"С переездом":["Com mudança de cidade"],\
"Скрытые мной":["Ocultas por mim"],\
"{verdict, select, below {ожидания ниже вилки} inside {ожидания внутри вилки} other {ожидания выше вилки}}":[["verdict","select",{"below":["sua expectativa está abaixo da faixa"],"inside":["sua expectativa está dentro da faixa"],"other":["sua expectativa está acima da faixa"]}]],\
"{verdict, select, below {ожидания ниже оценки} inside {ожидания внутри оценки} other {ожидания выше оценки}}":[["verdict","select",{"below":["sua expectativa está abaixo da estimativa"],"inside":["sua expectativa está de acordo com a estimativa"],"other":["sua expectativa está acima da estimativa"]}]],\
"{one} «{value}»":[["one"]," “",["value"],"”"],\
"30 дней":["30 dias"],\
"7 дней":["7 dias"],\
"90 дней":["90 dias"],\
"дату":["data"],\
"деньги":["salário"],\
"Деньги от {thousands} тыс. {sign}":["Salário a partir de ",["sign"],["thousands"]," mil"],\
"дирхамы":["dirhams"],\
"Локации":["Locais"],\
"Локация":["Local"],\
"Любая":["Qualquer período"],\
"от {thousands} тыс. {sign}":["a partir de ",["sign"],["thousands"]," mil"],\
"Роли: выбрано {count}":["Cargos: ",["count"]," selecionados"],\
"формат":["formato de trabalho"],\
"Формат «{formats}»":["Formato de trabalho “",["formats"],"”"],\
"Скрыто {day}":["Oculta em ",["day"]],\
"Вакансия требует права на работу, которого нет в профиле":["A vaga exige uma autorização de trabalho que não está no seu perfil"],\
"Регион вакансии не входит в ваши условия поиска":["A região da vaga está fora das suas preferências de busca"],\
"Роль вакансии не входит в ваши условия поиска":["O cargo da vaga está fora das suas preferências de busca"],\
"Требования в тексте не нашлись":["Nenhum requisito encontrado na descrição"],\
"Уровень вакансии не входит в ваши условия поиска":["O nível da vaga está fora das suas preferências de busca"],\
"Формат работы не входит в ваши условия поиска":["O formato de trabalho está fora das suas preferências de busca"],\
"Не удалось снять условие. Попробуйте ещё раз.":["Não foi possível remover o filtro. Tente de novo."],\
"С условием «{label}» вакансий нет":["Nenhuma vaga corresponde a “",["label"],"”"],\
"Не удалось вернуть вакансий: {failed}":["Vagas que não puderam ser restauradas: ",["failed"]],\
"Не удалось добавить":["Não foi possível adicionar a vaga"],\
"Не удалось изменить сохранённые. Попробуйте ещё раз.":["Não foi possível atualizar suas vagas salvas. Tente de novo."],\
"Убрано из сохранённых":["Removida das salvas"],\
"{head} и {last}":[["head"]," e ",["last"]],\
"{matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требований}} есть в вашем опыте":["Você tem ",["matched"]," de ",["total","plural",{"one":["#"," requisito"],"other":["#"," requisitos"]}]," na sua experiência"],\
"добавьте опыт":["adicione sua experiência"],\
"откройте вакансию":["abra a vaga"],\
"посчитаем совпадение":["vamos calcular sua compatibilidade"],\
"Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total}{partial, plural, =0 {} other { и ещё # частично}} дают {percent} %. Пожелания «будет плюсом» процент не снижают.":["O percentual mostra quantos requisitos da vaga você tem na sua experiência: ",["matched"]," de ",["total"],["partial","plural",{"0":[],"one":[" e mais ","#"," em parte"],"other":[" e mais ","#"," em parte"]}]," dão ",["percent"],"%. Os diferenciais não o reduzem."],\
"текст скрыт":["texto oculto"],\
"Подборка ещё собирается. Обновите экран через минуту.":["Suas vagas recomendadas ainda estão sendo montadas. Atualize a página em um minuto."],\
"1 {sign} = {rate} ₽":[["sign"],"1 = ₽",["rate"]],\
"Зарплата ниже ожиданий":["Salário abaixo da expectativa"],\
"Не подходят условия":["As condições não servem para mim"],\
"Не та компания или отрасль":["Empresa ou setor errado"],\
"Не та роль":["Cargo errado"],\
"Неактуально или дубль":["Desatualizada ou duplicada"],\
"Открыть на сайте работодателя":["Abrir no site da empresa"],\
"Открыть пост в Telegram":["Abrir o post no Telegram"],\
"По этой вакансии уже есть отклик":["Você já tem uma candidatura para esta vaga"],\
"Запись не началась":["A gravação não começou"],\
"Не удалось распознать запись":["Não foi possível reconhecer a gravação"],\
"Зарплата от, {currency} в месяц":["Salário a partir de, ",["currency"]," por mês"],\
"Сервер не подтвердил решение. Попробуйте ещё раз.":["Não foi possível confirmar que a alteração foi salva. Tente de novo."],\
"вилка не считается":["ainda sem faixa"],\
"до {max} тыс. ₽":["até ₽",["max"]," mil"],\
"от {min} тыс. ₽":["a partir de ₽",["min"]," mil"],\
"вилка по {count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}} с зарплатой":["faixa baseada em ",["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]," com salário informado"],\
"Гипотеза консультанта: {reason}. Это вывод из профиля, пока не проверенный.":["Sugerido pelo seu coach de IA: ",["reason"],". Isso é uma dedução do seu perfil e ainda não foi confirmada."],\
"Гипотеза по рынку: {vacancies} с этим названием в функциях вашего опыта{basis}. Подходит ли она вам, пока не проверено.":["Sugerido pelo mercado: ",["vacancies"]," com este título nas funções em que você trabalhou",["basis"],". Ainda não foi confirmado se combina com você."],\
"Дозаполнить":["Preencher"],\
"Мало данных":["Poucos dados"],\
"Профиль, Навыки":["Perfil, Habilidades"],\
"Роль перейдёт в «Навыки проверены», а подтверждённые навыки войдут в сопоставление с вакансиями.":["O cargo passará para “Habilidades verificadas”, e as habilidades confirmadas serão usadas para comparar você com as vagas."],\
"сайты компаний":["sites de empresas"],\
"Сверка с требованиями {vacancies}, {date}.":["Conferido com os requisitos de ",["vacancies"],", ",["date"],"."],\
"Сверка с требованиями {vacancies}.":["Conferido com os requisitos de ",["vacancies"],"."],\
"Требования не сверены: вакансий роли пока не найдено.":["Requisitos não conferidos: ainda não encontramos vagas para este cargo."],\
"Требования не сверены: найдено только {vacancies}, нужно от {needed}.":["Requisitos não conferidos: só encontramos ",["vacancies"],", e são necessárias pelo menos ",["needed"],"."],\
"Ответ сервиса не разобран.":["Não foi possível ler a resposta do serviço."],\
"{label} подключён. Профиль не изменился.":[["label"]," foi conectado. Seu perfil não mudou."],\
"Вход выполнен, но выбранное резюме прочитать не удалось. Повторите подключение или загрузите резюме файлом.":["Você entrou, mas não foi possível ler o currículo selecionado. Conecte de novo ou envie o currículo como arquivo."],\
"Вход на площадку выполнен, но резюме там пока нет. Создайте резюме на площадке или загрузите файл здесь.":["Você entrou, mas ainda não há currículo na plataforma. Crie um lá ou envie um arquivo aqui."],\
"Вы вышли из OpenQareer. Войдите снова и повторите подключение площадки.":["Você saiu do OpenQareer. Entre de novo e conecte a plataforma outra vez."],\
"Вы вышли из OpenQareer. Войдите снова, чтобы увидеть подключения.":["Você saiu do OpenQareer. Entre de novo para ver suas conexões."],\
"Данные с {platform} прочитаны, но сохранить не удалось. Повторите подключение.":["Os dados do ",["platform"]," foram lidos, mas não foi possível salvá-los. Conecte de novo."],\
"Из {label} сохранено {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Salvo do ",["label"],": ",["count","plural",{"one":["#"," fato"],"other":["#"," fatos"]}],"."],\
"Не удалось проверить подключения. Повторите после восстановления соединения.":["Não foi possível verificar as conexões. Tente de novo quando a internet voltar."],\
"Подключённые площадки":["Plataformas de vagas conectadas"],\
"Проверяем подключения…":["Verificando as conexões…"],\
"Профиль заменён данными с {platform}: {count, plural, one {# факт} few {# факта} many {# фактов} other {# факта}}.":["Perfil substituído por dados do ",["platform"],": ",["count","plural",{"one":["#"," fato"],"other":["#"," fatos"]}],"."],\
"Резюме прочитано, но сохранить не удалось. Повторите подключение — статус площадки не изменился.":["O currículo foi lido, mas não foi possível salvá-lo. Conecte de novo; o status da plataforma não mudou."],\
"Войдите в открывшемся окне. Пароль вводится на странице площадки, мы его не видим.":["Entre na janela que foi aberta. A senha é digitada na página da plataforma, e nós não a vemos."],\
"Ждём вход":["Aguardando o login"],\
"Окно входа":["Janela de login"],\
"Вход в hh.ru выполнен, но список резюме прочитать не удалось. Откройте окно входа ещё раз или загрузите PDF-резюме.":["Você entrou no hh.ru, mas não foi possível ler sua lista de currículos. Abra a janela de login de novo ou envie um currículo em PDF."],\
"Вход выполнен — читаем список ваших резюме…":["Você entrou. Lendo sua lista de currículos…"],\
"Вход проходит на странице самой hh.ru, в вашей собственной сессии. После входа OpenQareer сам загрузит резюме и закроет окно. Если резюме несколько, вы выберете нужное.":["O login acontece na própria página do hh.ru, na sua sessão. Depois disso, o OpenQareer carrega seu currículo e fecha a janela. Se você tiver vários currículos, escolha o que precisar."],\
"Выберите резюме для импорта":["Escolha um currículo para importar"],\
"Загружаем страницу hh.ru…":["Carregando a página do hh.ru…"],\
"Импортировать выбранное резюме":["Importar o currículo selecionado"],\
"Импортируем…":["Importando…"],\
"Импортируйте резюме в профиль":["Importe seu currículo para o perfil"],\
"Окно закрыто, вход не завершён. Подключение не изменилось.":["A janela foi fechada antes de o login terminar. A conexão não mudou."],\
"Открываем окно входа hh.ru…":["Abrindo a janela de login do hh.ru…"],\
"Подключаем…":["Conectando…"],\
"Подключение hh.ru":["Conectar o hh.ru"],\
"Резюме hh.ru для откликов":["Currículo do hh.ru para candidaturas"],\
"Сессия hh.ru истекла. Войдите снова в открытом окне.":["Sua sessão do hh.ru expirou. Entre de novo na janela aberta."],\
"Войдите в LinkedIn в отдельном окне. Веб-версия не может прочитать страницу и не обновит профиль.":["Entre no LinkedIn em uma janela separada. A versão web não consegue ler essa página, então seu perfil não será atualizado."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите подключение или загрузите PDF-экспорт.":["Você entrou no LinkedIn, mas não foi possível obter os dados do seu perfil. Conecte de novo ou envie uma exportação em PDF."],\
"Вход выполнен — читаем ваш профиль…":["Você entrou. Lendo seu perfil…"],\
"Вход проходит на странице самого LinkedIn, в вашей собственной сессии. После входа OpenQareer сам загрузит профиль и закроет окно.":["O login acontece na própria página do LinkedIn, na sua sessão. Depois disso, o OpenQareer carrega seu perfil e fecha a janela."],\
"Загружаем страницу LinkedIn…":["Carregando a página do LinkedIn…"],\
"Открыть окно входа в LinkedIn":["Abrir a janela de login do LinkedIn"],\
"Подключение LinkedIn":["Conectar o LinkedIn"],\
"Подключить снова":["Reconectar"],\
"Сессия LinkedIn истекла. Войдите снова в открытом окне.":["Sua sessão do LinkedIn expirou. Entre de novo na janela aberta."],\
"LinkedIn: импорт идёт в фоне…":["LinkedIn: importando em segundo plano…"],\
"LinkedIn: сохраняем профиль…":["LinkedIn: salvando seu perfil…"],\
"LinkedIn: читаем профиль в фоне…":["LinkedIn: lendo seu perfil em segundo plano…"],\
"LinkedIn: читаем разделы в фоне, {read} из {total}":["LinkedIn: lendo seções em segundo plano, ",["read"]," de ",["total"]],\
"{connected} подключён без импорта":[["connected"]," foi conectado sem importação"],\
"Заменить профиль данными с {connected}":["Substituir o perfil por dados do ",["connected"]],\
"Заменяем…":["Substituindo…"],\
"Профиль собран из {source} и не изменился. {connected} работает для откликов и контактов. Если хотите строить профиль по {connected}, замените его: факты и резюме из {source} уйдут из профиля, исправленные вами факты останутся.":["Seu perfil foi criado a partir do ",["source"]," e não mudou. O ",["connected"]," funciona para candidaturas e contatos. Se quiser criar o perfil com base no ",["connected"],", substitua-o: os fatos e currículos do ",["source"]," sairão do perfil, e os fatos que você corrigiu serão mantidos."],\
"{label} отключён, но вход в {label} на этом устройстве забыть не удалось. Перезапустите приложение и отключите {label} ещё раз.":[["label"]," foi desconectado, mas não foi possível esquecer o login do ",["label"]," neste dispositivo. Reinicie o app e desconecte o ",["label"]," de novo."],\
"{label} отключён. OpenQareer сессию {label} не хранит.":[["label"]," foi desconectado. O OpenQareer não guarda sua sessão do ",["label"],"."],\
"{label} отключён. Входы в LinkedIn и hh.ru на этом устройстве забыты.":[["label"]," foi desconectado. Os logins do LinkedIn e do hh.ru neste dispositivo foram esquecidos."],\
"Импортированные данные остаются в вашем профиле; удалить их можно отдельно в разделе данных.":["Os dados importados permanecem no seu perfil; você pode excluí-los separadamente na seção de dados."],\
"Не удалось отключить {label}. Сохранённый снимок подключения не изменён; повторите позже.":["Não foi possível desconectar o ",["label"],". O registro salvo da conexão não mudou; tente de novo mais tarde."],\
"{name} недоступен с текущего сетевого маршрута — окно входа останется пустым. Загрузите PDF-резюме или смените сеть.":["O ",["name"]," não está acessível pela sua rota de rede atual, então a janela de login ficará em branco. Envie um currículo em PDF ou troque de rede."],\
"Адрес входа {name} не прошёл проверку безопасности. Обновите приложение до свежей версии.":["O endereço de login do ",["name"]," não passou na verificação de segurança. Atualize o app para a versão mais recente."],\
"Браузер заблокировал окно входа {name}. Разрешите всплывающие окна для этого сайта или используйте приложение OpenQareer для компьютера.":["O navegador bloqueou a janela de login do ",["name"],". Permita pop-ups neste site ou use o app do OpenQareer para computador."],\
"Защищённый EU-маршрут {name} активен":["A rota protegida da UE para o ",["name"]," está ativa"],\
"Окно входа {name} ещё не привязано к вашему кабинету. Подождите пару секунд и повторите попытку.":["A janela de login do ",["name"]," ainda não está vinculada à sua conta. Aguarde alguns segundos e tente de novo."],\
"Окно входа {name} закрыто. Откройте его снова и завершите вход.":["A janela de login do ",["name"]," está fechada. Abra-a de novo e conclua o login."],\
"Окно входа {name} можно открыть только в приложении или браузере.":["A janela de login do ",["name"]," só pode ser aberta no app ou no navegador."],\
"Окно входа {name} создалось, но приложение не получило к нему доступ. Перезапустите OpenQareer и повторите попытку или загрузите PDF-резюме.":["A janela de login do ",["name"]," foi criada, mas o app não conseguiu acessá-la. Reinicie o OpenQareer e tente de novo, ou envie um currículo em PDF."],\
"Открыть окно входа {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["Não foi possível abrir a janela de login do ",["name"],". Tente de novo ou envie um currículo em PDF."],\
"Приложение не смогло открыть окно входа {name}. Перезапустите его и повторите попытку.":["O app não conseguiu abrir a janela de login do ",["name"],". Reinicie-o e tente de novo."],\
"Проверить маршрут до {name} не удалось. Окно входа всё равно откроется — если оно останется пустым, загрузите PDF-резюме.":["Não foi possível verificar a rota até o ",["name"],". A janela de login será aberta mesmo assim; se ficar em branco, envie um currículo em PDF."],\
"Проверить маршрут до {name} не удалось. Окно входа откроется через защищённый EU-маршрут.":["Não foi possível verificar a rota até o ",["name"],". A janela de login será aberta pela rota protegida da UE."],\
"Проверить сессию {name} не удалось. Повторите попытку или загрузите PDF-резюме.":["Não foi possível verificar sua sessão do ",["name"],". Tente de novo ou envie um currículo em PDF."],\
"Проверяем доступность {name}…":["Verificando se o ",["name"]," está acessível…"],\
"Прямой маршрут до {name} закрыт. Окно входа откроется через защищённый EU-маршрут.":["A rota direta até o ",["name"]," está bloqueada. A janela de login será aberta pela rota protegida da UE."],\
"Прямой маршрут до {name} сейчас работает":["A rota direta até o ",["name"]," está funcionando agora"],\
"Страница {name} не загрузилась в окне сессии. Проверьте соединение и повторите попытку или загрузите PDF-резюме.":["A página do ",["name"]," não carregou na janela da sessão. Verifique sua conexão e tente de novo, ou envie um currículo em PDF."],\
"hh.ru запросил одноразовый код — введите его в окне входа.":["O hh.ru pediu um código de uso único. Digite-o na janela de login."],\
"hh.ru показывает проверку — пройдите её в окне входа.":["O hh.ru está mostrando uma verificação. Conclua-a na janela de login."],\
"Вход выполнен, но OpenQareer не узнаёт страницу hh.ru. Откройте на hh.ru раздел «Мои резюме» или загрузите PDF-резюме.":["Você entrou, mas o OpenQareer não reconhece a página do hh.ru. Abra “Meus currículos” no hh.ru ou envie um currículo em PDF."],\
"Ждём, пока вы войдёте в hh.ru в открывшемся окне.":["Aguardando você entrar no hh.ru na janela que foi aberta."],\
"Импортировать выбранное резюме не удалось. Повторите попытку или загрузите PDF-резюме.":["Não foi possível importar o currículo selecionado. Tente de novo ou envie um currículo em PDF."],\
"Окно площадки закрылось, и открыть его заново не удалось. Закройте это окно и нажмите «Подключить hh.ru» ещё раз.":["A janela da plataforma foi fechada e não foi possível reabri-la. Feche esta janela e selecione “Conectar o hh.ru” de novo."],\
"Проверяем, завершён ли вход…":["Verificando se o login foi concluído…"],\
"Резюме прочитано, но импорт отклонён: {reason}":["O currículo foi lido, mas a importação foi recusada: ",["reason"]],\
"Резюме прочитано, но сервер не подтвердил сохранение в профиль. Повторите импорт или загрузите PDF-резюме.":["O currículo foi lido, mas o servidor não confirmou que ele foi salvo no seu perfil. Importe de novo ou envie um currículo em PDF."],\
"Страница выбранного резюме не прочиталась. Выберите другое резюме, повторите попытку или загрузите PDF-резюме.":["Não foi possível ler a página do currículo selecionado. Escolha outro currículo, tente de novo ou envie um currículo em PDF."],\
"hh.ru не открывается через VPN. Выключите VPN для hh.ru и повторите.":["O hh.ru não abre com VPN. Desative a VPN para o hh.ru e tente de novo."],\
"Открыть окно входа в hh.ru":["Abrir a janela de login do hh.ru"],\
"LinkedIn не ответил. Профиль не изменился.":["O LinkedIn não respondeu. Seu perfil não mudou."],\
"LinkedIn сейчас занят другим чтением. Повторите импорт через несколько минут.":["O LinkedIn está ocupado com outra leitura no momento. Importe de novo em alguns minutos."],\
"Вход в LinkedIn выполнен, но получить данные профиля не удалось. Повторите импорт или загрузите PDF-экспорт.":["Você entrou no LinkedIn, mas não foi possível obter os dados do seu perfil. Importe de novo ou envie uma exportação em PDF."],\
"Вход в LinkedIn не завершён. Профиль не изменился — повторите импорт.":["O login no LinkedIn não foi concluído. Seu perfil não mudou; importe de novo."],\
"Импорт LinkedIn идёт в фоне. Окно LinkedIn откроется, только если понадобится войти.":["A importação do LinkedIn está em andamento em segundo plano. A janela do LinkedIn só será aberta se for preciso entrar."],\
"Не удалось открыть LinkedIn в фоне. Перезапустите приложение и повторите импорт.":["Não foi possível abrir o LinkedIn em segundo plano. Reinicie o app e importe de novo."],\
"Окно LinkedIn закрыто, импорт не завершён. Профиль не изменился.":["A janela do LinkedIn foi fechada e a importação não terminou. Seu perfil não mudou."],\
"Профиль LinkedIn прочитан, но сохранить его не удалось. Повторите импорт.":["Seu perfil do LinkedIn foi lido, mas não foi possível salvá-lo. Importe de novo."],\
"Профиль из LinkedIn обновлён.":["Seu perfil foi atualizado a partir do LinkedIn."],\
"контакты":["informações de contato"],\
"курсы":["cursos"],\
"места работы":["experiência profissional"],\
"обо мне":["sobre"],\
"проекты":["projetos"],\
"рекомендации":["recomendações"],\
"сертификаты":["certificações"],\
"языки":["idiomas"],\
"Защищённый EU-маршрут LinkedIn не поднялся на этом компьютере. Проверьте сеть и повторите попытку или загрузите PDF-экспорт профиля.":["A rota protegida da UE para o LinkedIn não foi iniciada neste computador. Verifique sua rede e tente de novo, ou envie uma exportação do seu perfil em PDF."],\
"Ответ сервера о защищённом маршруте LinkedIn не распознан. Обновите приложение до свежей версии или загрузите PDF-экспорт профиля.":["A resposta do servidor sobre a rota protegida do LinkedIn não foi reconhecida. Atualize o app para a versão mais recente ou envie uma exportação do seu perfil em PDF."],\
"Подключиться к LinkedIn не удалось до открытия окна входа. Повторите попытку или загрузите PDF-экспорт профиля.":["Não foi possível conectar ao LinkedIn antes de abrir a janela de login. Tente de novo ou envie uma exportação do seu perfil em PDF."],\
"Сервер OpenQareer сейчас не выдаёт доступ к защищённому маршруту LinkedIn. Повторите через минуту или загрузите PDF-экспорт профиля.":["O servidor do OpenQareer não está liberando acesso à rota protegida do LinkedIn no momento. Tente de novo em um minuto ou envie uma exportação do seu perfil em PDF."],\
"LinkedIn запросил одноразовый код — введите его в окне входа.":["O LinkedIn pediu um código de uso único. Digite-o na janela de login."],\
"LinkedIn показывает проверку — пройдите её в окне входа.":["O LinkedIn está mostrando uma verificação. Conclua-a na janela de login."],\
"Вход выполнен, но OpenQareer не узнаёт страницу LinkedIn. Откройте свой профиль в окне LinkedIn или загрузите PDF-экспорт профиля.":["Você entrou, mas o OpenQareer não reconhece a página do LinkedIn. Abra seu perfil na janela do LinkedIn ou envie uma exportação do seu perfil em PDF."],\
"Ждём, пока вы войдёте в LinkedIn в открывшемся окне.":["Aguardando você entrar no LinkedIn na janela que foi aberta."],\
"В отклике появился новый ответ работодателя.":["Uma empresa respondeu a uma das suas candidaturas."],\
"В подборке появились вакансии по выбранной роли.":["Há vagas novas para o seu cargo nas recomendadas."],\
"Ещё {count, plural, one {# новое событие} few {# новых события} many {# новых событий} other {# новых событий}}.":[["count","plural",{"one":["Mais ","#"," novidade"],"other":["Mais ","#"," novidades"]}],"."],\
"Новые подходящие вакансии":["Novas vagas para você"],\
"не удалось изменить настройку":["não foi possível alterar o ajuste"],\
"не удалось подключить пункт меню":["não foi possível ativar o item do menu"],\
"не удалось показать тестовое уведомление: {reason}":["não foi possível mostrar a notificação de teste: ",["reason"]],\
"не удалось показать уведомление: {reason}":["não foi possível mostrar a notificação: ",["reason"]],\
"не удалось проверить разрешение":["não foi possível verificar a permissão"],\
"сбой службы уведомлений":["erro no serviço de notificações"],\
"Уведомления OpenQareer включены":["As notificações do OpenQareer estão ativadas"],\
"Введите код из приложения-аутентификатора.":["Digite o código do seu app autenticador."],\
"Не удалось получить ответ полностью. Повторите попытку.":["Não foi possível obter a resposta completa. Tente novamente."],\
"Не удалось связаться с сервисом. Проверьте соединение и повторите.":["Não foi possível conectar ao OpenQareer. Confira sua conexão e tente de novo."],\
"Ответ ещё готовится. Откройте разговор чуть позже — генерация не повторится.":["A resposta ainda está sendo preparada. Abra a conversa um pouco mais tarde — ela não será gerada de novo."],\
"Сервис вернул ответ неожиданной формы.":["O serviço retornou uma resposta inesperada."],\
"Сервис не завершил действие. Попробуйте ещё раз.":["Não deu certo. Tente de novo."],\
"Эта функция пока недоступна. Попробуйте позже.":["Este recurso ainda não está disponível. Tente de novo mais tarde."],\
"Удалённо из РФ":["Remoto da Rússia"],\
"interview.company":["a empresa"],\
"interview.thisCompany":["esta empresa"],\
"Как в {company} устроен процесс принятия решений между продуктом и технической экспертизой?":["Como produto e engenharia tomam decisões em conjunto na ",["company"],"?"],\
"Как в {company} устроено взаимодействие этой роли со смежными командами?":["Como este cargo trabalha com os times vizinhos na ",["company"],"?"],\
"Как в инженерной культуре {company} выстроено профессиональное развитие специалистов и обмен опытом?":["Como os engenheiros da ",["company"]," crescem e compartilham o que sabem?"],\
"Как вы оцениваете качество своей работы?":["Como você avalia a qualidade do seu próprio trabalho?"],\
"Как вы принимаете решения, когда данных недостаточно?":["Como você toma decisões quando não tem dados suficientes?"],\
"Как выстраиваете взаимодействие с коллегами и заказчиками?":["Como você trabalha com colegas e clientes?"],\
"Как менялись приоритеты команды за последний период?":["Como as prioridades da equipe mudaram recentemente?"],\
"Как принимается решение о компромиссе между сроком поставки и качеством решения?":["Como vocês decidem entre uma data de entrega e a qualidade de uma solução?"],\
"Какие данные доступны специалисту для оценки результата на позиции «{title}»?":["Que dados a pessoa na posição “",["title"],"” pode usar para avaliar resultados?"],\
"Какие данные и показатели используются для оценки результата?":["Que dados e indicadores vocês usam para avaliar resultados?"],\
"Какие инциденты или ограничения сейчас сильнее всего влияют на работу команды {company}?":["Que incidentes ou restrições mais afetam a equipe da ",["company"]," neste momento?"],\
"Какие ключевые цели и критерии успеха стоят перед инженером на позиции «{title}» на первые 3-6 месяцев?":["Quais são as principais metas e os critérios de sucesso para um engenheiro na posição “",["title"],"” nos primeiros 3 a 6 meses?"],\
"Какие ключевые цели и критерии успеха стоят перед специалистом на позиции «{title}» на первые 3–6 месяцев?":["Quais são as principais metas e os critérios de sucesso da posição “",["title"],"” nos primeiros 3 a 6 meses?"],\
"Какие коллеги и данные помогают принимать решения по этой роли?":["Que colegas e dados ajudam nas decisões deste cargo?"],\
"Какие ограничения или риски вы учитываете в этой роли?":["Que restrições ou riscos você leva em conta neste cargo?"],\
"Какие ожидания от взаимодействия с продуктом, дизайном и бизнесом?":["O que você espera da atuação deste cargo com produto, design e o negócio?"],\
"Какие ошибки на старте считаются наиболее рискованными?":["Que erros no começo trazem mais risco?"],\
"Какие решения специалист принимает самостоятельно, а где требуется согласование?":["Que decisões essa pessoa toma sozinha, e quais precisam de aprovação?"],\
"Какие ситуации в этой роли требуют наибольшей самостоятельности?":["Que situações neste cargo exigem mais independência?"],\
"Какие следующие шаги процесса и сроки обратной связи?":["Quais são os próximos passos e quando posso esperar um retorno?"],\
"Каковы текущие стандарты инженерного качества: покрытие тестами, автоматизация CI/CD и наблюдаемость в production?":["Quais são hoje os padrões de engenharia de vocês para cobertura de testes, automação de CI/CD e observabilidade em produção?"],\
"Какой навык вы развивали в последнее время и зачем?":["Que habilidade você tem desenvolvido ultimamente, e por quê?"],\
"Какой результат этой роли вы считаете самым важным в первые месяцы?":["Que resultado você considera o mais importante para este cargo nos primeiros meses?"],\
"Опишите профессиональную задачу, в которой вы приняли важное решение и можете показать результат.":["Descreva uma tarefa de trabalho em que você tomou uma decisão importante e pode mostrar o resultado."],\
"Опишите сложную архитектурную задачу или проблему производительности, которую вы успешно решили.":["Descreva um problema difícil de arquitetura ou de desempenho que você resolveu."],\
"Почему вам интересна позиция «{title}» в {company}?":["Por que a posição “",["title"],"” na ",["company"]," interessa a você?"],\
"Расскажите о ситуации, когда вам пришлось согласовывать сложное решение или координировать команду.":["Conte sobre uma vez em que você teve de obter acordo sobre uma decisão difícil ou coordenar uma equipe."],\
"Расскажите о ситуации, когда пришлось менять план после обратной связи.":["Conte sobre uma vez em que você teve de mudar um plano depois de um feedback."],\
"С какими главными техническими вызовами или ограничениями сталкивается сейчас архитектура сервисов?":["Quais são os principais problemas ou restrições técnicas na arquitetura dos seus serviços hoje?"],\
"Что будет главным признаком успешного прохождения испытательного срока?":["O que vai mostrar que o período de experiência correu bem?"],\
"Аудит открытого профессионального следа":["Revisão da sua presença profissional pública"],\
"Верность сведений подтверждается, только если ответы взяты из моего профиля или даны мной, а письмо составлено по моему профилю.":["A veracidade das informações só é confirmada se as respostas vierem do meu perfil ou tiverem sido dadas por mim e a carta tiver sido escrita com base no meu perfil."],\
"Вы можете в любой момент отозвать согласие, что немедленно прекратит любые действия платформы от вашего имени.":["Você pode revogar este consentimento a qualquer momento. A plataforma deixará de agir em seu nome imediatamente."],\
"Вы можете в любой момент отозвать это согласие в настройках профиля, что немедленно остановит любую фоновую активность.":["Você pode revogar este consentimento a qualquer momento nas configurações do perfil. Toda atividade em segundo plano será interrompida imediatamente."],\
"Действия от имени кандидата":["Ações em nome do candidato"],\
"Ищем открытые упоминания о вас: профили, публикации и выступления по имени, компаниям и городу. Что искать, вы выбираете до запуска. Так вы увидите то, что найдёт рекрутер, раньше него.":["Buscamos menções públicas sobre você: perfis, publicações e palestras, por nome, empresas e cidade. Você escolhe o que buscar antes de começar. Assim, você vê o que um recrutador encontraria antes dele."],\
"Мы только читаем открытые страницы: не входим в ваши аккаунты, ничего не публикуем и не просим пароли, телефон или паспортные данные. По фото из профиля в интернете не ищем.":["Só lemos páginas públicas. Não entramos nas suas contas, não publicamos nada e não pedimos senhas, telefone nem dados de documentos. Não buscamos na internet pela foto do seu perfil."],\
"На вопросы о проверке биографии, праве на работу, возрасте и других личных обязательствах сервис отвечает по моим сохранённым ответам.":["Perguntas sobre verificação de antecedentes, direito de trabalhar, idade e outros compromissos pessoais são respondidas com as minhas respostas salvas."],\
"Находки видите только вы, работодателям они не передаются без отдельного согласия. Согласие можно отозвать: проверка остановится, сохранённые находки удалятся.":["Só você vê os achados. Não os compartilhamos com empregadores sem o seu consentimento separado. Você pode revogar este consentimento: a verificação será interrompida e os achados salvos serão excluídos."],\
"Ни один отклик не направляется работодателю автоматически без вашего предварительного выбора вакансии и одобрения текста.":["Nenhuma candidatura é enviada a um empregador automaticamente sem que você tenha antes escolhido a vaga e aprovado o texto."],\
"О деньгах, городе, переезде, гражданстве и праве на работу приложение всегда сначала спрашивает меня. Так же оно поступает со всем, чего в профиле нет, и ничего не придумывает.":["Sobre dinheiro, cidade, mudança, cidadania e permissão de trabalho, o aplicativo sempre pergunta a mim primeiro. Faz o mesmo com tudo o que não estiver no meu perfil e não inventa nada."],\
"Отвечать работодателям":["Responder às empresas"],\
"Платформа действует строго в рамках предоставленных полномочий и фиксирует каждое совершённое действие в журнале событий.":["A plataforma age estritamente dentro da autoridade que você concedeu e registra cada ação que realiza no log de eventos."],\
"Платформа не публикует записи, не отправляет сообщения и не направляет заявки в контакты от вашего имени без вашего прямого подтверждения.":["A plataforma não publica posts, não envia mensagens nem envia pedidos de conexão em seu nome sem a sua confirmação explícita."],\
"Платформа периодически проверяет актуальность данных вашего профиля в подключённой профессиональной сети по согласованному рабочему графику.":["A plataforma verifica periodicamente se os dados do seu perfil na rede profissional conectada estão atualizados, em um horário de trabalho combinado."],\
"Платформа помогает направлять согласованные отклики на выбранные вами вакансии и обновлять дату актуальности резюме на карьерных площадках.":["A plataforma ajuda você a enviar candidaturas aprovadas às vagas que você escolher e a atualizar a data do seu currículo nas plataformas de vagas."],\
"Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.":["Autorizo o OpenQareer a enviar candidaturas em meu nome no hh, no LinkedIn e nos sites dos empregadores: por meu comando e, quando a candidatura automática estiver ativada, segundo as regras que eu definir, sem que eu clique em cada vaga."],\
"Поручаю OpenQareer по моей команде направлять отклик выбранному работодателю и от моего имени подтверждать согласие на обработку моих данных для рассмотрения этого отклика на hh, LinkedIn и сайте работодателя; текст сохраняется и доступен мне.":["Autorizo o OpenQareer, por meu comando, a enviar uma candidatura ao empregador que eu escolher e a confirmar em meu nome o consentimento para o tratamento dos meus dados na análise dessa candidatura no hh, no LinkedIn e no site do empregador; o texto fica salvo e disponível para mim."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и согласие с политикой конфиденциальности работодателя и ставить такие обязательные галочки в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["Autorizo o OpenQareer a confirmar em meu nome o consentimento para o tratamento dos meus dados na análise de uma candidatura e a concordância com a política de privacidade do empregador, e a marcar essas caixas obrigatórias no formulário do empregador. Não é dado em meu nome consentimento para envios de e-mails, publicidade ou transferência de dados a terceiros. O texto do consentimento fica salvo e disponível para mim."],\
"Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и ставить такую обязательную галочку в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.":["Autorizo o OpenQareer a confirmar em meu nome o consentimento para o tratamento dos meus dados na análise de uma candidatura e a marcar essa caixa obrigatória no formulário do empregador. Não é dado em meu nome consentimento para envios de e-mails, publicidade ou transferência de dados a terceiros. O texto do consentimento fica salvo e disponível para mim."],\
"Поручаю от моего имени ставить в форме отклика обязательные галочки: согласие на обработку моих данных, согласие с политикой конфиденциальности, правилами и условиями сайта, подтверждение, что сведения в отклике верны, и ставить моё имя как подпись под ними.":["Autorizo o OpenQareer a marcar em meu nome as caixas obrigatórias do formulário de candidatura: o consentimento para o tratamento dos meus dados, a concordância com a política de privacidade, as regras e os termos do site, a confirmação de que as informações da candidatura são verdadeiras, e a colocar meu nome como assinatura abaixo delas."],\
"Поручаю приложению самому отвечать на вопросы работодателя в чате по моему отклику, если точный ответ есть в моём профиле: контакты, годы опыта, уровень языка.":["Autorizo o aplicativo a responder sozinho às perguntas da empresa no chat da minha candidatura quando a resposta exata estiver no meu perfil: contatos, anos de experiência, nível de idioma."],\
"Проверяем, попадала ли ваша почта в известные утечки данных, чтобы вы успели сменить пароли. Полный адрес и пароль при этом никуда не передаются.":["Verificamos se o seu e-mail já apareceu em vazamentos de dados conhecidos, para você trocar suas senhas a tempo. Seu endereço completo e sua senha nunca são enviados a lugar nenhum."],\
"Смотрим старые сохранённые версии выбранных вами страниц: в них остаётся то, что вы уже удалили или исправили.":["Olhamos versões antigas salvas das páginas que você escolher: elas ainda guardam o que você já apagou ou corrigiu."],\
"Согласия на рассылки, рекламу и передачу данных для чужой рекламы за меня не даются. Текст каждой отмеченной галочки сохраняется и доступен мне. Поручение можно отозвать в любой момент.":["Não é dado em meu nome consentimento para envios de e-mails, publicidade ou transferência de dados para publicidade de terceiros. O texto de cada caixa marcada fica salvo e disponível para mim. Posso revogar esta autorização a qualquer momento."],\
"Соглашаться на встречи, предложения и условия за меня оно не может. Все отправленные ответы я вижу в отклике.":["Ele não pode aceitar reuniões, ofertas ou condições por mim. Vejo todas as respostas enviadas na candidatura."],\
"Учётные данные и сессионные параметры хранятся в зашифрованном виде и никогда не передаются третьим лицам.":["As credenciais e os dados de sessão são armazenados criptografados e nunca são compartilhados com terceiros."],\
"Фоновая активность в подключённом профиле":["Atividade em segundo plano no seu perfil conectado"],\
"Вход устарел. Войдите снова, один раз для всего приложения.":["Sua sessão expirou. Entre novamente, uma vez para o app inteiro."],\
"Не удалось войти: сервер не ответил. Данные не потеряны.":["Não foi possível entrar: o servidor não respondeu. Seus dados não foram perdidos."],\
"Произошла непредвиденная ошибка при отображении раздела. Ваши сохранённые данные в безопасности.":["Ocorreu um erro inesperado ao mostrar esta seção. Seus dados salvos estão seguros."],\
"Технические подробности":["Detalhes técnicos"],\
"Автор":["Autor"],\
"Контакты и документы":["Contatos e documentos"],\
"Начать бесплатно":["Começar grátis"],\
"О проекте OpenQareer":["Sobre o projeto OpenQareer"],\
"Пользовательское соглашение":["Termos de uso"],\
"Почта поддержки":["E-mail do suporte"],\
"Связаться":["Fale conosco"],\
"Согласие на обработку персональных данных":["Consentimento para o tratamento de dados pessoais"],\
"Аккаунт {name}":["Conta ",["name"]],\
"Войти в приложение OpenQareer на этом Mac":["Entrar no app OpenQareer neste Mac"],\
"Вход в приложение":["Entrada no app"],\
"Можно вернуться в приложение.":["Você já pode voltar ao app."],\
"Не удалось войти. Начните вход в приложении заново.":["Não foi possível entrar. Recomece a entrada pelo app."],\
"Открыть приложение":["Abrir o app"],\
"Показать пароль":["Mostrar senha"],\
"Скрыть пароль":["Ocultar senha"],\
", в том числе на передачу данных за границу.":[", inclusive para a transferência dos meus dados para o exterior."],\
". Мне исполнилось {age} лет.":[". Tenho ",["age"]," anos ou mais."],\
"← Войти с другим аккаунтом":["← Entrar com outra conta"],\
"Email или логин":["E-mail ou nome de usuário"],\
"Без принятия оферты регистрация невозможна.":["Você precisa aceitar os termos de serviço para se cadastrar."],\
"Без согласия на обработку персональных данных регистрация невозможна.":["Você precisa consentir com o tratamento de dados pessoais para se cadastrar."],\
"Вернуться на главную":["Voltar ao início"],\
"Войти в кабинет":["Entrar"],\
"Вход в кабинет":["Entrar"],\
"Входим...":["Entrando..."],\
"Даю":["Dou meu"],\
"Длина пароля — от 8 символов":["Use pelo menos 8 caracteres"],\
"Ещё нет аккаунта?":["Ainda não tem conta?"],\
"Забыли пароль?":["Esqueceu a senha?"],\
"Загружаем форму…":["Carregando o formulário…"],\
"Загрузите резюме: соберём профиль, проверим на ATS и покажем вакансии с процентом совпадения. Старт бесплатно.":["Envie seu currículo e montamos seu perfil, verificamos o ATS e mostramos vagas com percentual de compatibilidade. Comece de graça."],\
"Зарегистрироваться":["Cadastrar-se"],\
"и":["e a"],\
"Как к вам обращаться":["Como devemos chamar você?"],\
"Минимум 8 символов":["Pelo menos 8 caracteres"],\
"Например, Мария":["Por exemplo, Maria"],\
"Не удалось войти. Проверьте данные и повторите попытку.":["Não foi possível entrar. Confira seus dados e tente de novo."],\
"Не удалось создать аккаунт. Попробуйте ещё раз.":["Não foi possível criar a conta. Tente de novo."],\
"оферту":["termos de serviço"],\
"Пароль (от 8 символов)":["Senha (8 caracteres ou mais)"],\
"политику обработки персональных данных":["política de privacidade"],\
"Принимаю":["Aceito os"],\
"согласие на обработку персональных данных":["consentimento para o tratamento de dados pessoais"],\
"Создаём...":["Criando..."],\
"Создать аккаунт":["Criar conta"],\
"Уже есть аккаунт?":["Já tem uma conta?"],\
"Укажите email или логин":["Digite seu e-mail ou nome de usuário"],\
"Укажите корректный email":["Digite um e-mail válido"],\
"OpenQareer, главная":["Início do OpenQareer"],\
"Отказ от ответственности":["Aviso legal"],\
"Оферта":["Termos de serviço"],\
"Право":["Jurídico"],\
"Разделы сайта":["Seções"],\
"Частые вопросы":["FAQ"],\
"Войти через браузер":["Entrar pelo navegador"],\
"Версия":["Versão"],\
"ваш адрес":["seu endereço"],\
"Введите код из письма":["Digite o código do e-mail"],\
"Вернуться к коду":["Voltar ao código"],\
"Изменить адрес":["Alterar e-mail"],\
"Код из письма":["Código do e-mail"],\
"Код отправлен на {email}.":["Enviamos um código para ",["email"],"."],\
"Мы отправили код на {email}. Он действует 15 минут.":["Enviamos um código para ",["email"],". Ele é válido por 15 minutos."],\
"Не удалось изменить адрес. Проверьте данные.":["Não foi possível alterar o e-mail. Confira os dados."],\
"Не удалось отправить код. Нажмите «Отправить ещё раз».":["Não foi possível enviar o código. Selecione “Enviar de novo”."],\
"Не удалось отправить код. Попробуйте отправить его ещё раз.":["Não foi possível enviar o código. Tente enviá-lo de novo."],\
"Не удалось отправить код. Попробуйте позже.":["Não foi possível enviar o código. Tente de novo mais tarde."],\
"Не удалось проверить код. Попробуйте ещё раз.":["Não foi possível verificar o código. Tente de novo."],\
"Новый email":["Novo e-mail"],\
"Новый код отправлен на {email}.":["Enviamos um novo código para ",["email"],"."],\
"Повторная отправка доступна через {seconds} с.":["Você poderá enviar de novo em ",["seconds"]," s."],\
"Подтвердить адрес":["Confirmar e-mail"],\
"После входа мы проверим адрес электронной почты.":["Depois que você entrar, verificaremos seu endereço de e-mail."],\
"Проверка сессии":["Verificando sua sessão"],\
"Проверяем аккаунт…":["Verificando sua conta…"],\
"Проверяем…":["Verificando…"],\
"Сначала войдите в аккаунт":["Entre primeiro"],\
"Сохранить адрес":["Salvar e-mail"],\
"Укажите новый адрес и текущий пароль.":["Informe o novo e-mail e sua senha atual."],\
"указанный адрес":["o endereço informado"],\
"{count, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответов}}: какую работу выбрать, как найти работу, составить резюме под вакансию и сопроводительное письмо, что писать в отклике на вакансию.":[["count","plural",{"one":["#"," resposta"],"many":["#"," de respostas"],"other":["#"," respostas"]}],": que trabalho escolher, como conseguir emprego, como montar um currículo para a vaga e a carta de apresentação, e o que escrever ao se candidatar."],\
"Загрузите резюме — OpenQareer покажет, что мешает именно вам: резюме, отклик или ожидания по зарплате.":["Envie seu currículo e o OpenQareer mostra o que atrapalha no seu caso: currículo, candidatura ou pretensão salarial."],\
"Загрузите резюме: покажем должности, на которые вы проходите, и вакансии под них.":["Envie seu currículo: mostramos os cargos para os quais você se qualifica e as vagas para eles."],\
"Какую работу выбрать и как её найти":["Que trabalho escolher e como encontrá-lo"],\
"Какую работу выбрать: ответы на вопросы":["Que trabalho escolher: perguntas e respostas"],\
"Кем можно работать с вашим опытом, как найти работу, почему нет ответа на отклики, что говорить на собеседовании и как не продешевить с оффером.":["Em que você pode trabalhar com sua experiência, como conseguir emprego, por que as candidaturas ficam sem resposta, o que dizer na entrevista e como não aceitar menos na oferta."],\
"Найти вопрос":["Buscar pergunta"],\
"Например: что писать в отклике":["Ex.: o que escrever na candidatura"],\
"Не нашли свой вопрос?":["Não achou sua pergunta?"],\
"Ответы на {count, plural, one {# главный вопрос} few {# главных вопроса} many {# главных вопросов} other {# главных вопросов}} о поиске работы":["Respostas para ",["count","plural",{"one":["#"," pergunta principal"],"many":["#"," de perguntas principais"],"other":["#"," perguntas principais"]}]," sobre busca de emprego"],\
"Темы":["Temas"],\
"Узнайте, что мешает именно вам":["Descubra o que está atrapalhando você"],\
"Вакансии по городам":["Vagas por cidade"],\
"Востребованные роли":["Cargos mais procurados"],\
"Открытые вакансии":["Vagas abertas"],\
" — тренажёр с ИИ в Standard.":[" — treino com IA no Standard."],\
"«Расскажите о случае, когда…» — ответ по методу STAR":["“Conte uma situação em que…” — resposta pelo método STAR"],\
"[i] из [n]":["[i] de [n]"],\
"{base} с ответами":[["base"]," e respostas"],\
"{count, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}":[["count","plural",{"one":["#"," vaga"],"other":["#"," vagas"]}]],\
"{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}":[["count","plural",{"one":["#"," pergunta"],"other":["#"," perguntas"]}]],\
"{open} вопросов с разбором ответа открыты сразу, ещё {locked} после бесплатной регистрации.":[["open"]," perguntas com análise da resposta já estão abertas, e mais ",["locked"]," após o cadastro gratuito."],\
"{open} вопросов с разбором ответа открыты сразу.":[["open"]," perguntas com análise da resposta já estão abertas."],\
"{open} вопросов с разбором ответа.":[["open"]," perguntas com análise da resposta."],\
"{open} вопросов с разбором открыты сразу, ещё {locked} — после бесплатной регистрации.":[["open"]," perguntas com análise já estão abertas, e mais ",["locked"]," após o cadastro gratuito."],\
"{open} вопросов с разбором открыты сразу.":[["open"]," perguntas com análise já estão abertas."],\
"Верно [score] из [n]":["[score] de [n] certas"],\
"Верно.":["Certo."],\
"Вопросы и ответы о собеседовании":["Perguntas e respostas sobre entrevista"],\
"Вопросы на собеседовании {genitive}":[["genitive"],": perguntas de entrevista"],\
"Вопросы на собеседовании {genitive} и ответы на них":[["genitive"],": perguntas de entrevista e respostas"],\
"Вопросы на собеседовании и ответы по профессиям":["Perguntas de entrevista e respostas por profissão"],\
"Вопросы на собеседовании и ответы по профессиям · OpenQareer":["Perguntas de entrevista e respostas por profissão · OpenQareer"],\
"Вопросы по другим профессиям":["Perguntas de outras profissões"],\
"Вопросы после регистрации":["Perguntas disponíveis após o cadastro"],\
"Вопросы составила редакция OpenQareer по темам из требований вакансий: что работодатели просят, то и проверяют на собеседовании.":["A redação da OpenQareer elaborou as perguntas a partir dos temas dos requisitos das vagas: o que as empresas pedem é o que verificam na entrevista."],\
"Вопросы составила редакция OpenQareer по темам, которые чаще всего встречаются в требованиях вакансий каталога за {days} дней: что работодатели просят, то и проверяют на собеседовании. У каждого вопроса указано, в скольких вакансиях встречается тема, у страницы — выборка и дата замера.":["A redação da OpenQareer elaborou as perguntas a partir dos temas que mais aparecem nos requisitos das vagas do catálogo em ",["days"]," dias: o que as empresas pedem é o que verificam na entrevista. Cada pergunta informa em quantas vagas o tema aparece, e cada página mostra a amostra e a data da medição."],\
"Все открытые":["Todas as abertas"],\
"Все профессии":["Todas as profissões"],\
"Выберите профессию, прочитайте разборы вопросов и пройдите тест самопроверки из 5 вопросов. Для подготовки под конкретную вакансию есть тренажёр, он доступен в Standard и выше.":["Escolha uma profissão, leia as análises das perguntas e faça o teste de 5 perguntas. Para se preparar para uma vaga específica há o simulador, disponível no Standard e superiores."],\
"Выберите свою профессию":["Escolha sua profissão"],\
"Для каких профессий есть вопросы?":["Para quais profissões há perguntas?"],\
"Для профессий, по которым в каталоге достаточно вакансий с полным текстом требований — от {min} описаний. Список растёт по мере вычитки новых профессий.":["Para as profissões com vagas suficientes com o texto completo dos requisitos no catálogo — a partir de ",["min"]," descrições. A lista cresce conforme novas profissões são revisadas."],\
"Ещё [questions] с разбором — после бесплатной регистрации. Тренажёр с ИИ под конкретную вакансию — в Standard.":["Mais [questions] com análise — após o cadastro gratuito. O treino com IA para uma vaga específica está no Standard."],\
"Ещё {questions} с разбором ответа":["Mais ",["questions"]," com análise da resposta"],\
"Знания и инструменты из требований вакансий":["Conhecimentos e ferramentas dos requisitos das vagas"],\
"ИИ разберёт ваш ответ по тем же критериям, что и работодатель. Тренажёр — в Standard.":["A IA avalia sua resposta pelos mesmos critérios de uma empresa. O simulador está no Standard."],\
"Итог":["Resultado"],\
"К каждому вопросу показано, что проверяет работодатель и как звучит сильный ответ.":["Cada pergunta mostra o que a empresa avalia e como soa uma boa resposta."],\
"Как отвечать на вопросы на собеседовании?":["Como responder às perguntas de entrevista?"],\
"Как подготовиться к собеседованию?":["Como se preparar para uma entrevista?"],\
"Какие вопросы задают на собеседовании {genitive} и как отвечать. {open} из {total} вопросов с разбором ответа открыты.":[["genitive"],": o que perguntam na entrevista e como responder. ",["open"]," de ",["total"]," perguntas com análise da resposta estão abertas."],\
"Какие вопросы задают на собеседовании и как на них отвечать. Вопросы сверены с требованиями реальных вакансий. У каждого показано, что им проверяют и как звучит сильный ответ, а в конце есть тест на 5 вопросов. Выберите профессию, и вопросы откроются сразу, без регистрации.":["O que perguntam em entrevistas e como responder. As perguntas são conferidas com os requisitos de vagas reais. Cada uma mostra o que é avaliado e como soa uma boa resposta, e no fim há um teste de 5 perguntas. Escolha uma profissão e as perguntas abrem na hora, sem cadastro."],\
"Какие вопросы задают на собеседовании по вашей профессии и как на них отвечать. Разбор сильного ответа, тест без регистрации. Темы сверены с вакансиями.":["O que perguntam em entrevistas na sua profissão e como responder. Análise de boas respostas e teste sem cadastro."],\
"Какие вопросы задают на собеседовании?":["Que perguntas são feitas em uma entrevista?"],\
"мотивация":["motivação"],\
"Мотивация":["Motivação"],\
"Мотивация и деньги":["Motivação e salário"],\
"Найти профессию":["Buscar profissão"],\
"Найти профессию, например «бухгалтер»":["Busque uma profissão, por exemplo “contador”"],\
"Нет: первые {open} вопросов с разбором и тест самопроверки открыты. Регистрация нужна для остальных вопросов профессии; тренажёр под конкретную вакансию — в Standard и выше.":["Não: as primeiras ",["open"]," perguntas com análise e o teste de autoavaliação estão abertos. O cadastro é necessário para as demais perguntas da profissão; o treino para uma vaga específica está no Standard e superiores."],\
"Нужна ли регистрация?":["Preciso me cadastrar?"],\
"Ожидания по зарплате с опорой на рынок":["Pretensão salarial com base no mercado"],\
"Ответы проверяются сразу":["As respostas são conferidas na hora"],\
"открываются после бесплатной регистрации. Первые {open} — на этой странице целиком.":["abrem após o cadastro gratuito. As primeiras ",["open"]," estão completas nesta página."],\
"Открыть все вопросы с разбором — бесплатно":["Abrir todas as perguntas com análise, grátis"],\
"Открыть ещё {count} бесплатно":["Abrir mais ",["count"]," de graça"],\
"Открыть остальные вопросы":["Abrir as perguntas restantes"],\
"Откуда эти вопросы?":["De onde vêm essas perguntas?"],\
"Отрепетировать ответ":["Treinar a resposta"],\
"Отрепетировать ответ в тренажёре":["Treinar a resposta no simulador"],\
"Отрепетировать ответы под вашу профессию":["Treine respostas para a sua profissão"],\
"Перейти к тренажёру":["Ir para o simulador"],\
"По этой профессии":["Sobre esta profissão"],\
"Подготовка к собеседованию под вакансию":["Preparação para a entrevista de uma vaga específica"],\
"Показать все профессии":["Ver todas as profissões"],\
"после регистрации":["após o cadastro"],\
"Почему уходите и почему к нам":["Por que está saindo e por que aqui"],\
"про опыт":["experiência"],\
"Про опыт":["Experiência"],\
"Проверьте себя · без регистрации":["Teste-se · sem cadastro"],\
"Профессиональные":["Técnicas"],\
"профессиональный":["técnica"],\
"Сильнее вариант [k].":["A opção [k] é melhor."],\
"Сильный ответ":["Boa resposta"],\
"Слабый ответ":["Resposta fraca"],\
"Собеседование · {profession}":["Entrevista · ",["profession"]],\
"Собеседование · вопросы по профессиям":["Entrevista · perguntas por profissão"],\
"Составить резюме онлайн с проверкой на ATS":["Monte seu currículo online com verificação ATS"],\
"Темы сверены с требованиями {vacancies}.":["Os temas são conferidos com os requisitos de ",["vacancies"],"."],\
"Тип вопросов":["Tipo de pergunta"],\
"Тренажёр задаёт вопросы из требований выбранной вакансии, разбирает ваш ответ и собирает истории по методу STAR из вашего опыта. Тренажёр — в Standard и выше.":["O simulador faz perguntas com base nos requisitos da vaga escolhida, avalia sua resposta e reúne histórias STAR da sua experiência. O simulador está no Standard e superiores."],\
"Тренажёр задаст вопросы по требованиям любой вакансии.":["O simulador faz perguntas com base nos requisitos de qualquer vaga."],\
"Тренажёр с ИИ разберёт ваши ответы под конкретную вакансию — в Standard.":["O treino com IA avalia suas respostas para uma vaga específica, no Standard."],\
"Тренажёр собеседования":["Simulador de entrevistas"],\
"У каждого вопроса показано, что им проверяют, и как звучит сильный ответ; у части есть слабый ответ для сравнения. На вопросы про опыт отвечайте по методу STAR, то есть ситуация, задача, действие, результат.":["Cada pergunta mostra o que é avaliado e como soa uma boa resposta; algumas trazem uma resposta fraca para comparar. Responda às perguntas de experiência com o método STAR: situação, tarefa, ação e resultado."],\
"Частые профессии из разных сфер":["Profissões comuns de várias áreas"],\
"Четыре типа. Профессиональные проверяют знания и инструменты из требований вакансий. Вопросы про опыт звучат как «Расскажите о случае, когда…». Вопросы о мотивации выясняют, почему вы уходите и почему идёте к этому работодателю. Вопросы про деньги касаются зарплатных ожиданий.":["Quatro tipos. As técnicas avaliam conhecimentos e ferramentas dos requisitos das vagas. As de experiência soam como “Conte uma situação em que…”. As de motivação descobrem por que você está saindo e por que quer esta empresa. As de dinheiro tratam da pretensão salarial."],\
"Что проверяют:":["O que avaliam:"],\
"site.feed.pause":["Pausar"],\
"site.feed.resume":["Retomar"],\
"Новые вакансии из открытого каталога":["Novas vagas do catálogo aberto"],\
"Присылать новые по моей профессии":["Receber por e-mail as novas vagas da minha profissão"],\
"В приложении: отклик в одно нажатие, подключение LinkedIn, посты и комментарии":["No aplicativo: candidatura em um clique, conexão com o LinkedIn, posts e comentários"],\
"Все вопросы и ответы":["Todas as perguntas e respostas"],\
"Вы выбираете вакансии, ИИ готовит резюме, письма и ответы на анкеты. Отклик уходит из приложения в одно нажатие.":["Você escolhe as vagas, a IA prepara currículos, cartas e respostas dos formulários. A candidatura sai do aplicativo em um clique."],\
"Выберите вакансию.":["Escolha a vaga."],\
"Загрузите резюме и посмотрите, на какие должности вы проходите прямо сейчас.":["Envie seu currículo e veja quais cargos sua experiência sustenta hoje."],\
"Загрузите резюме: ИИ покажет, кем вам работать и сколько там платят, найдёт <a>свежие вакансии</a> с процентом совпадения, сделает резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик.":["Envie seu currículo: a IA mostra com o que você pode trabalhar e quanto se paga, encontra <a>vagas recentes</a> com a compatibilidade e faz o currículo, a carta e as respostas do formulário. Você clica uma vez, e o aplicativo para Mac ou Windows envia a candidatura."],\
"Какую работу выбрать? Начните с резюме":["Que trabalho escolher? Comece pelo currículo"],\
"Не ищите работу. Выбирайте":["Pare de procurar. Escolha"],\
"Ответы на вопросы":["Perguntas frequentes"],\
"Отклик уйдёт в одно нажатие":["Candidate-se em um clique"],\
"Попробуйте без регистрации":["Experimente sem cadastro"],\
"Пять шагов от резюме до оффера":["Cinco passos do currículo à proposta"],\
"Скачать для":["Baixar para"],\
"Сколько работы отдать нам":["Quanto do trabalho delegar"],\
"Сравнить тарифы":["Comparar planos"],\
"Сравнить тарифы подробно":["Comparar planos em detalhes"],\
"Вакансии из разных источников собраны вместе, повторы убраны.":["Vagas de várias fontes reunidas, sem repetições."],\
"Ещё города":["Mais cidades"],\
"Загрузите резюме: у каждой вакансии появится процент совпадения с вашим опытом.":["Envie seu currículo: cada vaga mostrará a compatibilidade com sua experiência."],\
"На какие вакансии вы подходите?":["Que vagas combinam com você?"],\
"Найдите свою вакансию":["Encontre sua vaga"],\
"Один список без дублей":["Uma lista sem duplicatas"],\
"По городам":["Por cidade"],\
"По профессиям в Москве":["Por profissão em Moscou"],\
"У каждой вакансии видно, насколько она совпадает с вашим опытом.":["Cada vaga mostra quanto ela combina com sua experiência."],\
"Войдите, чтобы узнать процент":["Entre para ver sua compatibilidade"],\
"Вы подходите на":["Você combina em"],\
"Если резюме уже в профиле, сразу покажем совпадение с этой вакансией.":["Se o seu currículo já está no perfil, mostramos na hora como você se encaixa nesta vaga."],\
"Покажем, что из вашего опыта уже подходит, а чего не хватает.":["Mostramos o que da sua experiência já combina e o que falta."],\
"Создайте аккаунт и загрузите резюме. Это бесплатно.":["Crie uma conta e envie seu currículo. É grátis."],\
"Узнайте свой процент":["Descubra sua compatibilidade"],\
"← Назад ко входу":["← Voltar ao login"],\
"Email аккаунта":["E-mail da conta"],\
"Вернуться к форме входа":["Voltar ao login"],\
"Восстановление доступа":["Redefinir sua senha"],\
"Если аккаунт существует, письмо со ссылкой отправлено на указанный email.":["Se existir uma conta, enviamos um link de redefinição para esse e-mail."],\
"Запросить новую":["Solicitar um novo link"],\
"Не удалось запросить восстановление доступа. Попробуйте ещё раз.":["Não foi possível solicitar a redefinição da senha. Tente de novo."],\
"Не удалось изменить пароль. Попробуйте ещё раз.":["Não foi possível alterar a senha. Tente de novo."],\
"Отправить ссылку для сброса":["Enviar link de redefinição"],\
"Отправляем…":["Enviando…"],\
"Пароли не совпадают.":["As senhas não coincidem."],\
"Повторите пароль":["Repita a senha"],\
"Придумайте новый пароль для входа в аккаунт":["Escolha uma nova senha para sua conta"],\
"Сейчас не получается отправить письмо. Напишите на support@openqareer.com":["Não podemos enviar o e-mail agora. Escreva para support@openqareer.com"],\
"Сохранить новый пароль":["Salvar nova senha"],\
"Укажите email, привязанный к вашему аккаунту":["Digite o e-mail vinculado à sua conta"],\
"Вопрос по аккаунту, оплате или работе кабинета: выберите удобный канал. Поддержка отвечает в течение рабочего дня. Частые ответы собраны в разделе <a>«Вопросы и ответы»</a>.":["Dúvida sobre conta, pagamento ou o uso da plataforma: escolha o canal que preferir. O suporte responde em até um dia útil. As respostas mais comuns estão em <a>“Perguntas e respostas”</a>."],\
"Вступить в группу":["Entrar no grupo"],\
"Группа пользователей OpenQareer: новости продукта, идеи и обсуждения.":["Grupo de usuários do OpenQareer: novidades do produto, ideias e discussões."],\
"Для вопросов по оплате, данным и аккаунту. Возврат денег тоже по письму. Пишите с адреса, на который зарегистрирован аккаунт.":["Para dúvidas sobre pagamento, dados e conta. Reembolso também é por e-mail. Escreva do endereço usado no cadastro."],\
"Ещё не зарегистрированы?":["Ainda não tem cadastro?"],\
"Как выгрузить или удалить данные":["Como exportar ou excluir os dados"],\
"Как найти удалённую работу":["Como encontrar trabalho remoto"],\
"Как отменить подписку":["Como cancelar a assinatura"],\
"Как проверить резюме на ATS":["Como testar o currículo no ATS"],\
"Как связаться с поддержкой":["Como falar com o suporte"],\
"Как установить приложение на Mac":["Como instalar o app no Mac"],\
"Не присылайте пароли и данные банковских карт: поддержка их не запрашивает.":["Não envie senhas nem dados de cartão: o suporte não pede essas informações."],\
"Опишите, что делали и что произошло, по шагам.":["Descreva o que você fez e o que aconteceu, passo a passo."],\
"Открыть @openqareer_bot":["Abrir @openqareer_bot"],\
"персональные данные":["dados pessoais"],\
"Поддержка OpenQareer":["Suporte do OpenQareer"],\
"Поддержка OpenQareer: support@openqareer.com, Telegram-бот @openqareer_bot. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["Suporte do OpenQareer: support@openqareer.com, bot no Telegram @openqareer_bot. Respondemos em até um dia útil perguntas sobre currículo, vagas e planos."],\
"Поддержка OpenQareer: support@openqareer.com. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.":["Suporte do OpenQareer: support@openqareer.com. Respondemos em até um dia útil perguntas sobre currículo, vagas e planos."],\
"Поддержка OpenQareer: почта и Telegram-бот":["Suporte do OpenQareer: e-mail e bot no Telegram"],\
"Поддержка OpenQareer: почта, Telegram-бот и сообщество":["Suporte do OpenQareer: e-mail, bot no Telegram e comunidade"],\
"Приложите снимок экрана, если что-то выглядит не так.":["Anexe uma captura de tela se algo parecer errado."],\
"Соберите профиль из резюме и посмотрите подходящие вакансии.":["Monte seu perfil a partir do currículo e veja as vagas compatíveis."],\
"согласие":["consentimento"],\
"Сообщество":["Comunidade"],\
"Уведомления об откликах и интервью приходят в Telegram. Вопросы поддержки пишите на почту.":["Os avisos sobre candidaturas e entrevistas chegam no Telegram. Envie as dúvidas de suporte por e-mail."],\
"Укажите email аккаунта.":["Informe o e-mail da conta."],\
"Чтобы ответ пришёл быстрее":["Para receber a resposta mais rápido"],\
"{countries}. Если для страны нет проверенного правила, карточка так и говорит и даёт официальный источник.":[["countries"],". Se não há regra verificada para um país, o cartão informa isso e indica a fonte oficial."],\
"Вакансии в стране":["Vagas no país"],\
"Вопросы о релокации":["Perguntas sobre mudança"],\
"Документы и вакансии в стране":["Documentos e vagas no país"],\
"Зарплата на руки и сравнение двух-трёх стран рядом.":["Salário líquido e comparação de dois ou três países lado a lado."],\
"Как найти работу за границей?":["Como conseguir emprego no exterior?"],\
"Какие страны вы оцениваете?":["Quais países vocês avaliam?"],\
"Нет. Мы сверяем ваши ответы с официальными правилами и показываем, какие пути открыты. Решение принимает консульство или миграционная служба страны.":["Não. Comparamos suas respostas com as regras oficiais e mostramos quais caminhos estão abertos. A decisão é do consulado ou do serviço de imigração do país."],\
"Ограничения профиля":["Limitações do perfil"],\
"Ответы из шести вопросов уже будут в анкете, начинать заново не придётся.":["As respostas às seis perguntas já estarão no formulário; não precisa começar de novo."],\
"После регистрации":["Depois do cadastro"],\
"С релокацией и спонсорством визы, с процентом совпадения с вашим резюме.":["Com relocação e patrocínio de visto, e o percentual de compatibilidade com o seu currículo."],\
"Что в вашем опыте и дипломе мешает и как это обойти.":["O que na sua experiência e no seu diploma atrapalha e como contornar."],\
"Что нужно для вашего пути и для семьи, по официальным источникам.":["O que é preciso para o seu caminho e para a família, segundo fontes oficiais."],\
"Экономика переезда":["Contas da mudança"],\
"Это гарантия, что мне дадут визу?":["Isso garante que vou receber o visto?"],\
"Как найти работу за границей":["Como encontrar emprego no exterior"],\
"Как уезжают работать":["Como ir trabalhar fora"],\
"Не рейтинг «лучших стран», а пути релокации, которые открыты именно вам, с вашим гражданством, профессией, языком и семьёй. По официальным правилам, у каждой цифры есть источник.":["Não é um ranking dos “melhores países”, e sim os caminhos abertos para você, com sua nacionalidade, profissão, idioma e família. Baseado nas regras oficiais; cada número tem fonte."],\
"Оценка переезда · 6 вопросов · без регистрации":["Avaliação de mudança · 6 perguntas · sem cadastro"],\
"Работа за границей и релокация, пути по странам | OpenQareer":["Trabalho no exterior e relocação: caminhos por país | OpenQareer"],\
"Работа за границей: в какую страну вы можете переехать":["Trabalho no exterior: para qual país você pode se mudar"],\
"Хотите сравнить зарплаты после налогов?":["Quer comparar salários após impostos?"],\
"Шесть вопросов о работе за границей. По каждой стране лучший путь релокации, требования с официальным источником и зарплата до налогов.":["Seis perguntas sobre trabalho no exterior. Para cada país, o melhor caminho de mudança, requisitos com fonte oficial e salário bruto."],\
" · лучше всего подходит":[" · melhor opção"],\
", проверено {date}":[", verificado em ",["date"]],\
"{years, plural, one {# лет опыта} few {# лет опыта} many {# лет опыта} other {# лет опыта}}":[["years","plural",{"one":["#"," ano de experiência"],"many":["#"," de anos de experiência"],"other":["#"," anos de experiência"]}]],\
"+ Добавить страну":["+ Adicionar país"],\
"= до налогов":["= bruto"],\
"10+ лет опыта":["10+ anos de experiência"],\
"английский {level}":["inglês ",["level"]],\
"без английского":["sem inglês"],\
"без диплома":["sem diploma"],\
"Ваш результат":["Seu resultado"],\
"Два пути, которые вам открыты":["Dois caminhos abertos para você"],\
"Добавить страну":["Adicionar país"],\
"Зарплата здесь считается в {needed}.":["Aqui o salário é calculado em ",["needed"],"."],\
"Источник:":["Fonte:"],\
"Курс на {date}.":["Câmbio em ",["date"],"."],\
"Можно сравнить до трёх стран":["Compare até três países"],\
"Налога на доход нет: на руки":["Sem imposto de renda: líquido"],\
"Нужно проверить":["A verificar"],\
"Ответы: {summary}.":["Respostas: ",["summary"],"."],\
"Полная оценка в Pro":["Avaliação completa no Pro"],\
"Полная оценка переезда с документами и ограничениями профиля доступна в Pro.":["A avaliação completa da mudança, com documentos e limitações do perfil, está no Pro."],\
"Посчитать в {needed}":["Calcular em ",["needed"]],\
"Предварительная оценка по 6 ответам":["Avaliação preliminar com 6 respostas"],\
"Препятствие":["Obstáculo"],\
"признание диплома, документы для партнёра, вакансии в стране под вашу профессию и сколько стоит жизнь. Это следующий шаг — ваши 6 ответов перенесутся в полную анкету.":["reconhecimento do diploma, documentos do parceiro, vagas no país para a sua profissão e custo de vida. É o próximo passo — suas 6 respostas vão para o formulário completo."],\
"Пример результата":["Exemplo de resultado"],\
"Проверенного пути нет":["Sem caminho verificado"],\
"Путь, который вам открыт":["Caminho aberto para você"],\
"с дипломом":["com diploma"],\
"Скопируйте адрес страницы":["Copie o endereço da página"],\
"Сравнить страны:":["Comparar países:"],\
"Страны для сравнения":["Países para comparar"],\
"Сумма указана в {entered}, зарплата здесь в {needed}: курс без источника не берём.":["O valor está em ",["entered"]," e o salário aqui é em ",["needed"],": não usamos câmbio sem fonte."],\
"Три пути, которые вам открыты":["Três caminhos abertos para você"],\
"Убрать {country}":["Remover ",["country"]],\
"хочу {amount} на руки":["quero ",["amount"]," líquidos"],\
"Что ещё не учтено.":["O que ainda não entrou na conta."],\
"Чтобы {net} на руки, нужно до налогов в месяц (ставки {year})":["Para receber ",["net"]," líquidos, o bruto mensal necessário é (alíquotas de ",["year"],")"],\
"10 лет и больше":["10 anos ou mais"],\
"2–4 года":["2–4 anos"],\
"5–9 лет":["5–9 anos"],\
"A2 — базовый":["A2 — básico"],\
"B1 — средний":["B1 — intermediário"],\
"B2 — рабочий":["B2 — profissional"],\
"C1 и выше":["C1 ou superior"],\
"IT и разработка":["TI e desenvolvimento"],\
"Английский: {value}":["Inglês: ",["value"]],\
"Ваши ответы":["Suas respostas"],\
"Вопрос {step} из {total}":["Pergunta ",["step"]," de ",["total"]],\
"Вы переезжаете один или с семьёй?":["Você vai se mudar só ou com a família?"],\
"Гражданство: {value}":["Nacionalidade: ",["value"]],\
"До {max} стран — по карточке на каждую.":["Até ",["max"]," países, com um cartão para cada."],\
"До 2 лет":["Até 2 anos"],\
"Другая профессия":["Outra profissão"],\
"Есть диплом":["Tenho diploma"],\
"Инженерия и производство":["Engenharia e indústria"],\
"Какие страны рассматриваете?":["Quais países você considera?"],\
"Какое у вас гражданство?":["Qual é a sua nacionalidade?"],\
"Какой у вас английский?":["Qual é o seu nível de inglês?"],\
"Кем вы работаете?":["Qual é a sua profissão?"],\
"Медицина":["Medicina"],\
"Назад":["Voltar"],\
"Не знаю английский":["Não sei inglês"],\
"Нет диплома":["Sem diploma"],\
"Один":["Só eu"],\
"около минуты":["cerca de um minuto"],\
"Опыт в профессии":["Experiência na profissão"],\
"Пока не знаю":["Ainda não sei"],\
"Показать пути":["Ver caminhos"],\
"Продажи и маркетинг":["Vendas e marketing"],\
"Профессия: {value}":["Profissão: ",["value"]],\
"С партнёром":["Com parceiro(a)"],\
"С партнёром и детьми":["Com parceiro(a) e filhos"],\
"Сколько вы хотите получать на руки?":["Quanto você quer receber líquido?"],\
"Сумма на руки в месяц":["Valor líquido mensal"],\
"Финансы и бухгалтерия":["Finanças e contabilidade"],\
"{year}, проверено {date}":[["year"],", verificado em ",["date"]],\
"Аренда":["Aluguel"],\
"Вопросы о расчёте зарплаты":["Perguntas sobre o cálculo do salário"],\
"Все {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":["Todos os ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}]],\
"Вторая страна":["Segundo país"],\
"Выбираете страну для работы?":["Escolhendo um país para trabalhar?"],\
"дефицит":["déficit"],\
"Зарплата до налогов":["Salário bruto"],\
"Зарплата до налогов в месяц":["Salário bruto mensal"],\
"Зарплата до налогов, {symbol}/мес":["Salário bruto, ",["symbol"],"/mês"],\
"Из них социальные взносы":["Desse total, contribuições sociais"],\
"Источник: {source}. Расчёт для найма, без ИП и digital nomad.":["Fonte: ",["source"],". Cálculo para empregados, não para autônomos nem nômades digitais."],\
"Источники для страны «{country}»":["Fontes para “",["country"],"”"],\
"Личные расходы и остаток":["Despesas pessoais e sobra"],\
"На руки в месяц":["Líquido por mês"],\
"На руки в месяц, в среднем за год":["Líquido por mês, média do ano"],\
"На руки за год":["Líquido por ano"],\
"Нагрузка: {rate}":["Carga tributária: ",["rate"]],\
"Найти подходящие вакансии":["Encontrar vagas certas"],\
"Налоги и взносы за год":["Impostos e contribuições por ano"],\
"НДФЛ за год":["Imposto de renda por ano"],\
"не выросла":["não atingida"],\
"Основные {count}":["Principais ",["count"]],\
"Остаток:":["Sobra:"],\
"Оцените пути переезда":["Avalie seus caminhos de mudança"],\
"По месяцам":["Por mês"],\
"Расчёт для найма.":["Cálculo para empregados."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года.":["Cálculo de salário líquido em ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}]," com as alíquotas de 2026."],\
"Расчёт зарплаты на руки в {count, plural, one {# стране} other {# странах}}. НДФЛ России по месяцам и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}} по ставкам 2026 года. Выбираете страну для работы?":["Cálculo de salário líquido em ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}],". O imposto de renda russo por mês e mais ",["rest","plural",{"one":["#"," país"],"other":["#"," países"]}]," com as alíquotas de 2026. Escolhendo um país para trabalhar?"],\
"Скопировать ссылку на расчёт":["Copiar link do cálculo"],\
"Сохранить страну для подбора вакансий":["Salvar o país para a busca de vagas"],\
"Сравнение и источники ставок":["Comparação e fontes das alíquotas"],\
"Ставка 15 % с месяца":["Alíquota de 15% a partir do mês"],\
"Страховка":["Seguro"],\
"Сумма на руки":["Valor líquido"],\
"Считать от":["Calcular a partir de"],\
"вакансий с вилкой":["vagas com faixa salarial"],\
"Вилки по уровням":["Faixas salariais por nível"],\
"Выборка":["Amostra"],\
"Годовые суммы в долларах США.":["Valores anuais em dólares americanos."],\
"Зарплата в вакансиях":["Salário nas vagas"],\
"Медиана верхней границы":["Mediana do limite superior"],\
"Медиана нижней границы":["Mediana do limite inferior"],\
"По странам":["Por país"],\
"Половина вакансий":["Metade das vagas"],\
"Профессии в США":["Profissões nos EUA"],\
"Профессия":["Profissão"],\
": оценка профиля и ролей, подбор вакансий и 2 отклика в месяц без срока.":[": avaliação do perfil e dos cargos, busca de vagas e 2 candidaturas por mês, sem prazo."],\
"Входит":["Incluído"],\
"Начните с Free":["Comece com o Free"],\
"Не входит":["Não incluído"],\
"Не уверены, что нужно платить?":["Não sabe se precisa pagar?"],\
"Роли, резюме и отклик в одно нажатие есть на всех тарифах. Standard добавляет тренировки и «Хочу в компанию», Pro все роли и подготовку к собеседованиям. Max снимает лимит на резюме, письма и тренировки, ведёт LinkedIn, разбирает интервью и помогает торговаться за оффер.":["Cargos, currículo e candidatura em um clique estão em todos os planos. O Standard adiciona treinos e Empresas-alvo; o Pro, todos os cargos e a preparação para entrevistas. O Max remove o limite de currículos, cartas e treinos, cuida do LinkedIn, analisa entrevistas e ajuda a negociar a oferta."],\
"Сравнение":["Comparação"],\
"Тариф для сравнения":["Plano para comparar"],\
"Что входит в каждый тариф":["O que cada plano inclui"],\
"Что умеет OpenQareer":["O que o OpenQareer faz"],\
"Без регистрации уже доступны:":["Já disponível sem cadastro:"],\
"вопросы на собеседовании":["perguntas de entrevista"],\
"ИИ собирает отклик, вы нажимаете один раз, приложение отправляет. Без вашего нажатия ничего не уйдёт.":["A IA monta a candidatura, você clica uma vez e o app envia. Sem o seu clique, nada é enviado."],\
"Как работают отклики":["Como funcionam as candidaturas"],\
"калькулятор зарплаты на руки":["calculadora de salário líquido"],\
"Начните бесплатно: должности под ваш опыт, вакансии и 2 отклика в месяц с резюме и письмом. Нужно больше откликов, ролей и тренировок? Выберите платный тариф.":["Comece grátis: cargos para a sua experiência, vagas e 2 candidaturas por mês com currículo e carta. Precisa de mais candidaturas, cargos e treinos? Escolha um plano pago."],\
"Об оплате":["Sobre o pagamento"],\
"От выбора роли до оффера: тарифы OpenQareer":["Da escolha do cargo à oferta: planos do OpenQareer"],\
"Отклик в одно нажатие":["Candidatura em um clique"],\
"оценка переезда":["avaliação de mudança de país"],\
"Тарифы, листаются вбок":["Planos, deslize para o lado"],\
"Шаги, листаются вбок":["Passos, deslize para o lado"],\
"Введите код":["Digite o código"],\
"Код из приложения или резервный код":["Código do seu app autenticador ou um código de backup"],\
"Не удалось войти. Повторите попытку.":["Não foi possível entrar. Tente de novo."],\
"Free остаётся с вами навсегда, карта не нужна: оценка профиля, должности, подбор по одной роли, 2 отклика в месяц с резюме и письмом. Что дают платные тарифы, смотрите на странице <a>«Тарифы»</a>.":["O Free é seu para sempre, sem cartão: avaliação do perfil, cargos, busca para um cargo e 2 candidaturas por mês com currículo e carta. Veja o que os planos pagos oferecem na página <a>“Planos”</a>."],\
"OpenQareer ищет работу с ИИ: роли по опыту, резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Кто делает сервис и откуда данные.":["O OpenQareer busca emprego com IA: cargos que combinam com sua experiência, currículo para a vaga, carta de apresentação e candidatura em um clique. Quem faz o serviço e de onde vêm os dados."],\
"OpenQareer основал Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции.":["O OpenQareer foi fundado por Alexey Denisov, que liderou tecnologia e operações de TI por quinze anos."],\
"OpenQareer по резюме показывает, кем вам работать и сколько там платят, находит вакансии и готовит отклик: резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение его отправляет.":["A partir do seu currículo, o OpenQareer mostra em que você pode trabalhar e quanto se paga, encontra vagas e prepara a candidatura: currículo, carta e respostas do formulário. Você clica uma vez e o app envia."],\
"Алексей Денисов":["Alexey Denisov"],\
"Алексей Денисов, основатель OpenQareer":["Alexey Denisov, fundador do OpenQareer"],\
"Вакансии без дублей.":["Vagas sem duplicatas."],\
"Вакансии.":["Vagas."],\
"Вопрос о смене профессии или следующем шаге, когда нужен разговор, а не список.":["Uma pergunta sobre mudança de profissão ou o próximo passo, quando você precisa de uma conversa, não de uma lista."],\
"Вопросы с разбором сильного ответа, тренировки по STAR и разговор о деньгах. Объём зависит от тарифа.":["Perguntas com análise de uma boa resposta, treinos com o método STAR e conversa sobre dinheiro. A quantidade depende do plano."],\
"Все статьи":["Todos os artigos"],\
"Всё, что обычно собираешь по пяти сайтам, в одном месте.":["Tudo o que você costuma juntar em cinco sites, em um só lugar."],\
"Вы видите резюме и письмо до отправки и можете поправить любую строку.":["Você vê o currículo e a carta antes do envio e pode ajustar qualquer linha."],\
"Вы принимаете решения. Мы готовим материалы.":["Você decide. Nós preparamos os materiais."],\
"Выгрузите их и удалите вместе с аккаунтом в настройках.":["Exporte os dados e apague-os junto com a conta nas configurações."],\
"Годовой отчёт":["Relatório anual"],\
"Да, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик. Без нажатия ничего не уходит.":["Sim, com o seu clique. A IA prepara o currículo, a carta e as respostas do formulário, você clica uma vez e o app para Mac ou Windows envia a candidatura. Sem o clique, nada é enviado."],\
"Данные ваши.":["Os dados são seus."],\
"Для тех, кто не знает, какую работу выбрать, меняет профессию или хочет новую роль, но не понимает, с чего начать.":["Para quem não sabe que trabalho escolher, está mudando de profissão ou quer um novo cargo, mas não sabe por onde começar."],\
"Доски компаний, открытые ленты и LinkedIn в одном списке. У каждой процент совпадения.":["Páginas de vagas de empresas, feeds abertos e LinkedIn em uma só lista. Cada vaga com seu percentual de compatibilidade."],\
"Доски компаний, открытые ленты, hh.ru и LinkedIn в одном списке. У каждой процент совпадения.":["Páginas de vagas de empresas, feeds abertos e LinkedIn em uma só lista. Cada vaga com seu percentual de compatibilidade."],\
"Живой каталог.":["Catálogo vivo."],\
"Загрузите резюме или расскажите о себе. Первый результат бесплатно.":["Envie seu currículo ou conte sobre você. O primeiro resultado é grátis."],\
"Зарплаты — это вилки из вакансий.":["Os salários são faixas das vagas."],\
"Зарплаты по этим ролям.":["Salários para esses cargos."],\
"И размер выборки.":["E o tamanho da amostra."],\
"Из разных источников, в одном списке, у каждой процент совпадения с вашим опытом.":["De várias fontes, em uma só lista, cada uma com o percentual de compatibilidade com sua experiência."],\
"ИИ карьерный консультант.":["Coach de carreira com IA."],\
"Источник и дата у каждой цифры":["Fonte e data em cada número"],\
"Каждая вакансия называет источник и дату наблюдения.":["Cada vaga informa a fonte e a data da coleta."],\
"Каждая вакансия называет источник и дату наблюдения. Одна вакансия сравнивается как одна, это не анализ рынка.":["Cada vaga informa a fonte e a data da coleta. Uma vaga é comparada como uma só; não é uma análise de mercado."],\
"Каждая цифра в отчётах названа с источником, датой и размером выборки, метод описан на странице <a>«Как мы считаем»</a>. Одна вакансия сравнивается как одна, это не анализ рынка.":["Cada número dos relatórios traz fonte, data e tamanho da amostra, e o método está descrito na página <a>“Como calculamos”</a>. Uma vaga é comparada como uma só; não é uma análise de mercado."],\
"Как мы считаем":["Como calculamos"],\
"Как сменить профессию в 30–35 лет":["Como mudar de profissão aos 30–35 anos"],\
"Как собираем, сводим дубли и пересчитываем, и что цифры не показывают. Это срез нашего каталога, а не весь рынок.":["Como coletamos, removemos duplicatas e recalculamos, e o que os números não mostram. É um recorte do nosso catálogo, não o mercado inteiro."],\
"Как это выглядит:":["Como funciona:"],\
"Калькулятор «на руки» считает по ставкам 2026 года, для {count} стран, со ссылками на официальные источники.":["A calculadora de salário líquido usa as alíquotas de 2026, para ",["count"]," países, com links para fontes oficiais."],\
"Карта не нужна.":["Não precisa de cartão."],\
"Кем можно работать с вашим опытом":["Em que você pode trabalhar com sua experiência"],\
"Кем работать.":["Em que trabalhar."],\
"Кто делает OpenQareer?":["Quem faz o OpenQareer?"],\
"Кто и для чего этот сервис?":["Para quem e para que é este serviço?"],\
"Кто стоит за OpenQareer":["Quem está por trás do OpenQareer"],\
"Метод открыт.":["Método aberto."],\
"Можно ли доверять зарплатам и процентам совпадения?":["Dá para confiar nos salários e nos percentuais de compatibilidade?"],\
"Мы собираем вакансии, сводим дубли и пересчитываем цифры. Это срез нашего каталога, а не весь рынок.":["Coletamos vagas, removemos duplicatas e recalculamos os números. É um recorte do nosso catálogo, não o mercado inteiro."],\
"Налоги зависят от страны.":["Os impostos dependem do país."],\
"Налоги по официальным ставкам.":["Impostos pelas alíquotas oficiais."],\
"Начните с роли, которую хотите получить":["Comece pelo cargo que você quer conquistar"],\
"Нет источника, даты и размера выборки — нет цифры. Это правило, а не обещание на словах.":["Sem fonte, data e tamanho da amostra, não há número. É uma regra, não só uma promessa."],\
"Ничего не уйдёт без вашего нажатия.":["Nada é enviado sem o seu clique."],\
"О сервисе OpenQareer: поиск работы с ИИ и его автор":["Sobre o OpenQareer: busca de emprego com IA e seu autor"],\
"Обычно поиск работы идёт наоборот. Сначала десятки вкладок с вакансиями, потом сомнения: подхожу ли, сколько там платят, что писать в письме. Мы разворачиваем порядок. Сначала вы выбираете роль, потом получаете всё, что нужно для отклика.":["A busca de emprego costuma andar ao contrário. Primeiro dezenas de abas com vagas, depois as dúvidas: eu me encaixo, quanto pagam, o que escrever na carta. Nós invertemos a ordem. Primeiro você escolhe o cargo, depois recebe tudo o que precisa para se candidatar."],\
"основатель":["fundador"],\
"Основатель Алексей Денисов, пятнадцать лет отвечавший за технологии и ИТ-операции. Его страница и все статьи открыты: <a>Алексей Денисов</a>.":["O fundador é Alexey Denisov, que liderou tecnologia e operações de TI por quinze anos. A página dele e todos os artigos são abertos: <a>Alexey Denisov</a>."],\
"Отклик.":["Candidatura."],\
"Откуда у нас цифры и можно ли им верить?":["De onde vêm os números e dá para confiar neles?"],\
"Отправляет ли OpenQareer отклики за меня?":["O OpenQareer envia candidaturas por mim?"],\
"Подготовка к собеседованию.":["Preparação para a entrevista."],\
"Покажем должности, на которые вы проходите, даже если не знаете, куда идти, и зарплаты по ним.":["Mostramos os cargos que sua experiência sustenta, mesmo que você não saiba para onde ir, e os salários deles."],\
"Показываем медиану вилок, только когда данных хватает для сравнения. Размер выборки указан у каждой профессии.":["Mostramos a mediana das faixas só quando há dados suficientes para comparar. O tamanho da amostra aparece em cada profissão."],\
"Пополняется каждый день из прямых досок компаний, открытых лент и LinkedIn.":["Atualizado todos os dias com páginas de vagas de empresas, feeds abertos e LinkedIn."],\
"Пополняется каждый день из прямых досок компаний, открытых лент, hh.ru и LinkedIn. Актуальное число вакансий, компаний и источников с датой обновления — в годовом отчёте.":["Atualizado todos os dias com páginas de vagas de empresas, feeds abertos e LinkedIn. O número atual de vagas, empresas e fontes, com a data de atualização, está no relatório anual."],\
"Проверка на ATS и текст из ваших подтверждённых фактов, без выдуманного опыта.":["Verificação ATS e texto a partir dos seus fatos confirmados, sem experiência inventada."],\
"Профиль видите только вы, работодатели его не видят. Данные можно выгрузить и удалить вместе с аккаунтом. Условия описаны в <a>документах</a>.":["Só você vê o perfil; os empregadores não. Os dados podem ser exportados e excluídos junto com a conta. As condições estão nos <a>documentos</a>."],\
"Профиль видите только вы.":["Só você vê o perfil."],\
"Пятнадцать лет отвечал за технологии и ИТ-операции в крупных компаниях: энергетика, облачные сервисы, корпоративное образование. Работал с компаниями Россети Цифра, VK Tech и Корпоративным университетом Сбербанка, а также в Kaspersky. Сооснователь Fishance Berhad (Малайзия). Привык к сложным сервисам, командам и поддержке клиентов, поэтому делает OpenQareer так, чтобы выбор роли опирался на данные, а не на догадки.":["Liderou por quinze anos tecnologia e operações de TI em grandes empresas: energia, serviços em nuvem e educação corporativa. Trabalhou com as empresas Rosseti Tsifra, VK Tech e a Universidade Corporativa do Sberbank, além da Kaspersky. Cofundador da Fishance Berhad (Malásia). Está acostumado a serviços complexos, equipes e atendimento a clientes, por isso faz o OpenQareer de modo que a escolha do cargo se apoie em dados, não em palpites."],\
"Работодатели его не видят, отклик получает только та компания, куда вы его отправили. Данные мы не продаём и не передаём.":["Os empregadores não veem o perfil; a candidatura chega só à empresa para a qual você enviou. Não vendemos nem repassamos dados."],\
"Резюме и письмо готовит ИИ.":["A IA prepara o currículo e a carta."],\
"Резюме и письмо под вакансию.":["Currículo e carta para a vaga."],\
"Резюме или рассказ о себе.":["Currículo ou um relato sobre você."],\
"Резюме под вакансию, письмо и ответы на анкету готовит ИИ. Отправка в одно нажатие.":["A IA prepara o currículo para a vaga, a carta e as respostas do formulário. Envio em um clique."],\
"Решение о найме принимает компания. Мы не обещаем интервью, оффер или трудоустройство.":["A decisão de contratação é da empresa. Não prometemos entrevista, oferta nem emprego."],\
"Роли под ваш опыт.":["Cargos para a sua experiência."],\
"Сервис, который по резюме показывает, кем можно работать, сколько там платят и какие вакансии подходят, и готовит резюме и письмо под вакансию. Это не кадровое агентство и не работодатель: решение о найме принимает компания.":["Um serviço que, a partir do currículo, mostra em que você pode trabalhar, quanto pagam e quais vagas combinam, e prepara o currículo e a carta para a vaga. Não é uma agência de recrutamento nem um empregador: a decisão de contratação é da empresa."],\
"Сколько платят на вашей должности и в вашем городе, с датой и размером выборки.":["Quanto pagam para o seu cargo na sua cidade, com data e tamanho da amostra."],\
"Сколько стоит и что бесплатно?":["Quanto custa e o que é grátis?"],\
"Соберём резюме из вашего опыта и проверим его на ATS.":["Montamos o currículo com sua experiência e verificamos no ATS."],\
"Собеседование.":["Entrevista."],\
"Статьи автора о том, кем работать и как сменить профессию:":["Artigos do autor sobre em que trabalhar e como mudar de profissão:"],\
"Статьи о поиске работы:":["Artigos sobre busca de emprego:"],\
"Сумму на руки проверяйте по официальным источникам своей страны.":["Confira o valor líquido nas fontes oficiais do seu país."],\
"Текст собирается только из подтверждённых вами фактов. Любую строку можно исправить или убрать.":["O texto é montado só com fatos que você confirmou. Qualquer linha pode ser corrigida ou removida."],\
"Тренировки и подготовка к разговору о деньгах.":["Treinos e preparação para a conversa sobre dinheiro."],\
"Увидите должности, которые подтверждает ваш опыт уже сейчас, и чего не хватает до соседних.":["Você verá os cargos que sua experiência já sustenta e o que falta para os próximos."],\
"Факты резюме подтверждаете вы.":["Você confirma os fatos do currículo."],\
"Частые вопросы о сервисе":["Perguntas frequentes sobre o serviço"],\
"Часть инструментов работает сразу, без аккаунта.":["Parte das ferramentas funciona na hora, sem conta."],\
"Что вы контролируете сами":["O que você controla"],\
"Что вы получите":["O que você recebe"],\
"Что с моими данными?":["O que acontece com os meus dados?"],\
"Что такое OpenQareer?":["O que é o OpenQareer?"],\
"Это можно посмотреть без аккаунта.":["Dá para ver sem conta."],\
"ATS — система, через которую компании принимают отклики. Она разбирает резюме на поля и ищет ключевые слова из вакансии. Простая вёрстка в одну колонку и слова из требований — главное.":["O ATS é o sistema que as empresas usam para receber candidaturas. Ele divide o currículo em campos e procura palavras-chave da vaga. O principal: layout simples em uma coluna e as palavras dos requisitos."],\
"Free — бесплатно, без срока и без карты. Платные тарифы — от {price} в месяц.":["O Free é grátis, sem prazo e sem cartão. Planos pagos a partir de ",["price"]," por mês."],\
"Free остаётся с вами навсегда, карта не нужна. В нём оценка профиля, должности, на которые вы проходите, подбор вакансий по одной роли с процентом совпадения и 2 отклика в месяц с резюме и письмом под вакансию.":["O Free é seu para sempre, sem cartão. Ele inclui avaliação do perfil, os cargos que sua experiência sustenta, vagas para um cargo com a compatibilidade e 2 candidaturas por mês com currículo e carta adaptados à vaga."],\
"site.faq.topic.apply":["Candidatura"],\
"В кабинете, в разделе «Согласия и данные»: там можно скачать свои данные файлом и удалить аккаунт.":["No seu espaço, em “Consentimentos e dados”: lá você baixa seus dados em um arquivo e exclui a conta."],\
"В какую страну переехать работать?":["Para que país se mudar para trabalhar?"],\
"В России в 2026 году НДФЛ прогрессивный: 13 % с дохода до 2,4 млн ₽ за год, 15 % — с части от 2,4 до 5 млн ₽ и выше по шкале. Точнее — в калькуляторе.":["Na Rússia, em 2026, o imposto de renda é progressivo: 13% sobre a renda de até 2,4 milhões de ₽ por ano, 15% sobre a parte entre 2,4 e 5 milhões de ₽, e assim por diante na tabela. Para mais precisão, use a calculadora."],\
"В России его часто ждут, в США и Великобритании фото лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["Na Rússia costumam esperar a foto; nos EUA e no Reino Unido, é melhor não colocar. Se colocar, use uma foto neutra e profissional, nada de recortes de fotos de férias."],\
"В тот же день — короткое письмо с благодарностью и одной мыслью из разговора. Запишите, какие вопросы застали врасплох: они повторятся.":["No mesmo dia, envie uma mensagem curta de agradecimento com uma ideia da conversa. Anote as perguntas que pegaram você de surpresa: elas vão se repetir."],\
"Вакансии по профессиям":["Vagas por profissão"],\
"Вилки по профессиям":["Faixas salariais por profissão"],\
"Возьмите образец как порядок блоков, а не как готовый текст: должность, результаты с цифрами, опыт, навыки. Свои факты поставьте на место примеров, иначе резюме ничем не отличается от сотни таких же.":["Use o modelo como ordem das seções, não como texto pronto: cargo, resultados com números, experiência, competências. Troque os exemplos pelos seus fatos, senão o currículo não se diferencia de centenas iguais."],\
"Вопросы по профессиям":["Perguntas por profissão"],\
"Вопросы с разбором ответов":["Perguntas com respostas comentadas"],\
"Выпишите не должности, а задачи и результаты за последние 3–5 лет. Те же задачи на рынке называются по-разному: руководитель отдела продаж, head of sales, коммерческий директор. Ищите вакансии по задачам, а не только по старому названию.":["Liste tarefas e resultados dos últimos 3 a 5 anos, não cargos. As mesmas tarefas têm nomes diferentes no mercado: chefe de vendas, head of sales, diretor comercial. Busque vagas pelas tarefas, não só pelo cargo antigo."],\
"Где искать вакансии?":["Onde procurar vagas?"],\
"Где искать работу, кроме hh.ru?":["Onde mais procurar emprego?"],\
"Где найти стажировку?":["Onde encontrar um estágio?"],\
"Да, и это ожидаемо. Опирайтесь на рынок и на второй оффер, если он есть. Обсуждать можно не только деньги: премию, дату выхода, удалённые дни.":["Sim, e é esperado. Apoie-se no mercado e em uma segunda oferta, se houver. Dá para negociar mais do que dinheiro: bônus, data de início, dias remotos."],\
"Да, напишите на support@openqareer.com. Если отмените платный тариф, профиль и история останутся на Free.":["Sim, escreva para support@openqareer.com. Se você cancelar o plano pago, seu perfil e histórico continuam no Free."],\
"Да: частичная занятость, проектная работа и стажировки на 20 часов в неделю. Выбирайте работу, которая потом попадёт в резюме.":["Sim: meio período, trabalho por projeto e estágios de 20 horas semanais. Escolha um trabalho que depois possa entrar no currículo."],\
"Должность, которую ищете, 3–5 главных результатов с цифрами, опыт в обратном порядке и навыки словами из вакансий. Одна-две страницы, контакты и — если это принято в вашей стране — нейтральное фото.":["O cargo que você busca, 3 a 5 resultados principais com números, experiência em ordem cronológica inversa e competências com as palavras das vagas. Uma ou duas páginas, contatos e, se for costume no seu país, uma foto neutra."],\
"Если его просят — обязательно. Если нет — короткое письмо всё равно выделяет отклик среди сотен пустых.":["Se pedirem, é obrigatória. Se não, uma carta curta ainda assim se destaca entre centenas de candidaturas em branco."],\
"Зависит от рынка и уровня. Ориентир — не число откликов, а доля ответов: если отвечают реже чем на один из десяти, меняйте резюме или выбор вакансий, а не количество.":["Depende do mercado e do nível. A referência não é o número de candidaturas, e sim a taxa de resposta: se respondem a menos de uma em cada dez, mude o currículo ou a escolha das vagas, não a quantidade."],\
"Зависит от страны: где-то фото ждут, а в США и Великобритании его лучше не ставить. Если ставите — нейтральное деловое, без обрезанных отпускных снимков.":["Depende do país: em alguns a foto é esperada; nos EUA e no Reino Unido, é melhor não colocar. Se colocar, use uma foto neutra e profissional, nada de recortes de fotos de férias."],\
"Загрузите резюме или расскажите о себе: покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Выбирать можно из них, а не из всего рынка.":["Envie seu currículo ou conte sobre você: mostramos os cargos para os quais você já se qualifica, o que falta para os próximos e quanto pagam. Você escolhe entre eles, não no mercado inteiro."],\
"Изучите вакансию и компанию, подготовьте 5–6 историй из опыта по схеме «ситуация — задача — действие — результат» и вопросы к работодателю.":["Estude a vaga e a empresa, prepare 5 ou 6 histórias da sua experiência no formato “situação, tarefa, ação, resultado” e perguntas para o empregador."],\
"Ищите вакансии с релокацией и спонсорством визы, переводите резюме под формат страны и откликайтесь на английском. Шансы выше в профессиях, где не хватает людей.":["Busque vagas com relocação e patrocínio de visto, adapte o currículo ao formato do país e candidate-se em inglês. As chances são maiores em profissões com falta de gente."],\
"Как выбрать из двух офферов?":["Como escolher entre duas ofertas?"],\
"Как выгрузить или удалить данные?":["Como exportar ou excluir meus dados?"],\
"Как найти работу без опыта?":["Como conseguir emprego sem experiência?"],\
"Как найти работу?":["Como conseguir emprego?"],\
"Как найти удалённую работу?":["Como encontrar trabalho remoto?"],\
"Как написать резюме без опыта?":["Como fazer um currículo sem experiência?"],\
"Как написать сопроводительное письмо по образцу?":["Como escrever uma carta de apresentação a partir de um modelo?"],\
"Как отвечать про слабые стороны?":["Como responder sobre pontos fracos?"],\
"Как откликнуться на вакансию?":["Como se candidatar a uma vaga?"],\
"Как отменить подписку?":["Como cancelar a assinatura?"],\
"Как оформить резюме по образцу?":["Como formatar o currículo a partir de um modelo?"],\
"Как подготовиться к первому собеседованию?":["Como se preparar para a primeira entrevista?"],\
"Как понять, на какой уровень должности я претендую?":["Como saber a que nível de cargo posso me candidatar?"],\
"Как попросить повышение зарплаты?":["Como pedir um aumento?"],\
"Как посчитать зарплату на руки?":["Como calcular o salário líquido?"],\
"Как пройти собеседование?":["Como passar na entrevista?"],\
"Как сменить профессию?":["Como mudar de profissão?"],\
"Как составить резюме?":["Como montar um currículo?"],\
"Как установить приложение на Mac?":["Como instalar o aplicativo no Mac?"],\
"Какой длины должно быть резюме?":["Qual deve ser o tamanho do currículo?"],\
"Какую зарплату просить без опыта?":["Que salário pedir sem experiência?"],\
"Какую зарплату просить?":["Que salário pedir?"],\
"Какую работу выбрать, если не знаю, кем работать?":["Que trabalho escolher se não sei em que trabalhar?"],\
"Калькулятор на руки":["Calculadora de salário líquido"],\
"Кем можно работать без профильного образования?":["Em que trabalhar sem formação na área?"],\
"Кем работать":["Em que trabalhar"],\
"Кем я могу работать с моим опытом?":["Em que posso trabalhar com a minha experiência?"],\
"Когда написать рекрутеру повторно?":["Quando escrever de novo ao recrutador?"],\
"Кто отправляет отклики?":["Quem envia as candidaturas?"],\
"Куда пойти работать, если надоела текущая работа?":["Onde trabalhar se cansei do emprego atual?"],\
"Минута-полторы: кто вы сейчас, 2–3 результата, которые важны для этой вакансии, и почему вы здесь. Биографию с детского сада не нужно.":["De um minuto a um minuto e meio: quem você é hoje, 2 ou 3 resultados importantes para esta vaga e por que você está ali. Não precisa da biografia desde o jardim de infância."],\
"Можно ли вернуть деньги?":["Posso ter o dinheiro de volta?"],\
"Можно ли одно резюме на все вакансии?":["Posso usar um só currículo para todas as vagas?"],\
"Можно ли работать во время учёбы?":["Dá para trabalhar durante os estudos?"],\
"Можно ли работать удалённо из другой страны?":["Posso trabalhar remotamente de outro país?"],\
"Можно ли торговаться по офферу?":["Dá para negociar a oferta?"],\
"Можно, но отвечать будут реже. Под каждую вакансию стоит поднять наверх те результаты, которые закрывают её требования.":["Pode, mas vão responder menos. Para cada vaga, vale levar ao topo os resultados que atendem aos requisitos dela."],\
"На LinkedIn, сайтах компаний и в Telegram-каналах. OpenQareer собирает вакансии с сайтов компаний, hh.ru, LinkedIn и Telegram-каналов и показывает их одним списком без дублей.":["No LinkedIn, em sites de empresas e em canais do Telegram. O OpenQareer reúne vagas de sites de empresas, LinkedIn e canais do Telegram e mostra tudo em uma só lista, sem duplicatas."],\
"На LinkedIn, сайтах компаний и досках вакансий. OpenQareer собирает вакансии с досок компаний, открытых лент и LinkedIn и показывает их одним списком без дублей.":["No LinkedIn, em sites de empresas e em sites de vagas. O OpenQareer reúne vagas de páginas de empresas, feeds abertos e LinkedIn e mostra tudo em uma só lista, sem duplicatas."],\
"На карьерных сайтах крупных компаний — у многих есть набор раз в год, — в вузе и в общих каталогах вакансий с фильтром «без опыта».":["Nos sites de carreira de grandes empresas (muitas abrem seleção uma vez por ano), na faculdade e em portais de vagas com o filtro “sem experiência”."],\
"Назовите реальную, но не критичную для должности слабость и что вы с ней делаете. «Перфекционизм» вызывает только улыбку.":["Cite um ponto fraco real, mas não crítico para o cargo, e o que você faz a respeito. “Perfeccionismo” só arranca um sorriso."],\
"Найдите пересечение старых навыков с новой профессией, закройте недостающее коротким курсом или проектом и ищите позиции, где нужны обе части опыта. Например, бухгалтер уходит в финансовую аналитику, а не в дизайн.":["Encontre a interseção entre as competências antigas e a nova profissão, cubra o que falta com um curso curto ou um projeto e busque posições que precisem das duas experiências. Um contador, por exemplo, vai para análise financeira, não para design."],\
"Налоги и взносы зависят от страны и вашего статуса. Возьмите ставки из официальных источников своей страны и считайте сумму за год, а не только за месяц.":["Impostos e contribuições dependem do país e da sua situação. Use as alíquotas das fontes oficiais do seu país e calcule o valor do ano, não só do mês."],\
"Начните с резюме под должность, на которую вы проходите, и список вакансий с процентом совпадения. Откликайтесь на свежие вакансии с письмом под каждую, а по ответам и собеседованиям проверяйте, что менять: резюме, выбор вакансий или подготовку.":["Comece com um currículo para o cargo ao qual você se qualifica e uma lista de vagas com percentual de compatibilidade. Candidate-se às vagas recentes com uma carta para cada uma e, pelas respostas e entrevistas, veja o que mudar: currículo, escolha das vagas ou preparação."],\
"Начните со смежных должностей, где ваш опыт уже засчитывается: так переход не стоит потери в деньгах. Резкая смена отрасли почти всегда означает шаг вниз по уровню на 1–2 года.":["Comece por cargos próximos, em que sua experiência já conta: assim a transição não custa dinheiro. Uma mudança brusca de setor quase sempre significa descer 1 ou 2 anos de nível."],\
"Не выдумает ли ИИ мне опыт?":["A IA não vai inventar experiência para mim?"],\
"Не могу найти работу. Что делать?":["Não consigo emprego. O que fazer?"],\
"Не обязанности, а результаты: «сократил закрытие месяца с 10 до 6 дней», а не «вёл учёт». Глагол, что сделали, цифра.":["Não tarefas, e sim resultados: “reduzi o fechamento do mês de 10 para 6 dias”, não “fazia a contabilidade”. Verbo, o que foi feito, número."],\
"Нужно ли сопроводительное письмо?":["Precisa de carta de apresentação?"],\
"Нужно ли фото в резюме?":["Precisa de foto no currículo?"],\
"Об OpenQareer":["Sobre o OpenQareer"],\
"Образец даёт форму: обращение, почему эта вакансия, один-два результата под требования, готовность созвониться. Текст пишите под конкретную вакансию, письмо из образца без правок читается как рассылка.":["O modelo dá a forma: saudação, por que esta vaga, um ou dois resultados ligados aos requisitos e disponibilidade para conversar. Escreva o texto para a vaga específica; uma carta de modelo sem ajustes parece envio em massa."],\
"Одна страница до 5 лет опыта, две — для опытных специалистов и руководителей. Всё, что старше 10–15 лет, можно сократить до строки.":["Uma página até 5 anos de experiência, duas para especialistas experientes e gestores. Tudo com mais de 10 a 15 anos pode virar uma linha."],\
"Отключите автопродление в кабинете, в разделе «Подписка и оплата». Тариф работает до конца оплаченного месяца. Без автопродления следующий месяц не спишется.":["Desative a renovação automática na sua conta, em “Assinatura e pagamento”. O plano vale até o fim do mês pago. Sem a renovação automática, o mês seguinte não é cobrado."],\
"Оффер и зарплата":["Proposta e salário"],\
"Первая работа":["Primeiro emprego"],\
"Переезд и удалёнка":["Mudança de país e trabalho remoto"],\
"Письменное предложение о работе: должность, зарплата, премии, дата выхода и условия. Это ещё не трудовой договор — его можно обсуждать до подписания.":["Uma proposta de trabalho por escrito: cargo, salário, bônus, data de início e condições. Ainda não é o contrato de trabalho: dá para negociar antes de assinar."],\
"Посмотрите вилки для junior в вашем городе и называйте середину. Первая работа — про опыт, а торговаться проще через год.":["Veja as faixas para júnior na sua cidade e peça o valor do meio. O primeiro emprego é sobre experiência, e negociar fica mais fácil um ano depois."],\
"Посмотрите вилки по вашей должности и городу и назовите число у верхней границы своего уровня. Называйте одно число, а не диапазон: нижнюю границу диапазона и предложат.":["Veja as faixas do seu cargo na sua cidade e cite um valor perto do teto do seu nível. Diga um número, não um intervalo: vão oferecer o limite de baixo."],\
"Поставьте вперёд учёбу, практику, курсовые и личные проекты, описанные так же, как работа: задача, что сделали, результат.":["Coloque na frente os estudos, a prática, os trabalhos acadêmicos e os projetos pessoais, descritos como um emprego: tarefa, o que você fez, resultado."],\
"Посчитайте воронку: сколько откликов, сколько ответов, сколько собеседований. Мало ответов — проблема в резюме и выборе вакансий, много собеседований без офферов — в подготовке к ним.":["Analise o funil: quantas candidaturas, quantas respostas, quantas entrevistas. Poucas respostas indicam problema no currículo e na escolha das vagas; muitas entrevistas sem oferta, na preparação."],\
"Посчитать":["Calcular"],\
"Почему меня не берут на работу?":["Por que não me contratam?"],\
"Почему нет ответа на отклики?":["Por que as candidaturas ficam sem resposta?"],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога).":["Com 5.000 € brutos por mês, são cerca de 3.130 € líquidos (classe fiscal I, sem filhos nem imposto da igreja)."],\
"При 5 000 € в месяц до налогов — около 3 130 € (I налоговый класс, без детей и церковного налога). Посчитайте свою сумму.":["Com 5.000 € brutos por mês, são cerca de 3.130 € líquidos (classe fiscal I, sem filhos nem imposto da igreja). Calcule o seu valor."],\
"Приложение для Mac или Windows, по вашему нажатию. Резюме, письмо и ответы на анкету готовит ИИ из ваших фактов, вы их видите и можете поправить. Все отклики собраны одним списком, их число в месяц зависит от тарифа.":["No app para Mac ou Windows, com o seu clique. A IA prepara o currículo, a carta e as respostas do formulário a partir dos seus fatos; você vê tudo e pode ajustar. Todas as candidaturas ficam em uma só lista, e a quantidade por mês depende do plano."],\
"Принесите результаты за период и рыночную вилку по вашей должности. Лучшее время — после крупного успеха или перед пересмотром бюджета.":["Leve os resultados do período e a faixa de mercado do seu cargo. O melhor momento é depois de um grande sucesso ou antes da revisão do orçamento."],\
"Про опыт и результаты, про конкретные ситуации («расскажите, когда…»), профессиональные вопросы и вопросы о мотивации и деньгах. Набор зависит от профессии.":["Sobre experiência e resultados, situações concretas (“conte uma vez em que…”), perguntas técnicas e sobre motivação e dinheiro. O conjunto depende da profissão."],\
"Пройти оценку":["Fazer a avaliação"],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на hh.ru и LinkedIn настраивается там.":["Só você vê o seu perfil no OpenQareer. Os empregadores recebem apenas as candidaturas que você mesmo enviou. A visibilidade do currículo no LinkedIn é configurada lá."],\
"Профиль в OpenQareer видите только вы. Работодателям уходят только отклики, которые вы отправили сами. Видимость резюме на LinkedIn настраивается там.":["Só você vê o seu perfil no OpenQareer. Os empregadores recebem apenas as candidaturas que você mesmo enviou. A visibilidade do currículo no LinkedIn é configurada lá."],\
"Прочитайте требования, поднимите в резюме подходящие результаты, добавьте короткое письмо и отправьте в первые 1–2 дня после публикации — дальше вакансия тонет в откликах. В OpenQareer резюме и письмо готовит ИИ, а отклик уходит из приложения в одно нажатие.":["Leia os requisitos, destaque no currículo os resultados que combinam, adicione uma carta curta e envie nos primeiros 1 ou 2 dias após a publicação; depois a vaga se afoga em candidaturas. No OpenQareer, a IA prepara o currículo e a carta, e a candidatura sai do app em um clique."],\
"Работает отклик в одно нажатие: ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Одно резюме всем подряд мы не рассылаем: без вашего нажатия ничего не уходит.":["O que funciona é a candidatura em um clique: a IA prepara o currículo, a carta e as respostas do formulário, você clica e o app para Mac ou Windows envia. Não disparamos o mesmo currículo para todo mundo: sem o seu clique, nada é enviado."],\
"Работают ли автоотклики?":["Candidaturas automáticas funcionam?"],\
"Работодатели смотрят на результаты и навыки, а не на диплом: задачи, которые вы уже решали, часто совпадают с требованиями смежных должностей. Начните со списка своих задач и найдите вакансии, где они названы по-другому.":["Empregadores olham resultados e competências, não o diploma: as tarefas que você já resolveu muitas vezes coincidem com os requisitos de cargos próximos. Comece pela lista das suas tarefas e encontre vagas em que elas aparecem com outro nome."],\
"Разрешение на работу в ЕС для специалистов с дипломом и оффером от порога зарплаты. В Германии в {year} году общий порог — {general} в год, для дефицитных профессий — {reduced}.":["Autorização de trabalho na UE para profissionais com diploma e oferta acima do salário mínimo exigido. Na Alemanha, em ",["year"],", o piso geral é de ",["general"]," por ano; para profissões em falta, ",["reduced"],"."],\
"Расскажите о проектах так же, как опытные рассказывают о работе: задача, что сделали, результат. Подготовьте вопросы о том, чему вы научитесь.":["Fale dos projetos como quem tem experiência fala do trabalho: tarefa, o que você fez, resultado. Prepare perguntas sobre o que você vai aprender."],\
"Резюме и письма собираются только из фактов вашего профиля, и вы правите текст до отправки.":["Currículos e cartas são montados só com os fatos do seu perfil, e você edita o texto antes do envio."],\
"Рекрутер тратит на резюме секунды. Если в первом экране нет слов из вакансии и цифр — ответа не будет. Ещё одна причина — вакансия уже закрыта, но висит.":["O recrutador gasta segundos em um currículo. Se a primeira tela não tiver palavras da vaga e números, não haverá resposta. Outro motivo: a vaga já foi preenchida, mas continua no ar."],\
"Скачайте файл для Mac, откройте его и перетащите OpenQareer в «Программы». Если macOS остановит первый запуск, откройте «Системные настройки» → «Конфиденциальность и безопасность» и нажмите «Всё равно открыть».":["Baixe o arquivo para Mac, abra-o e arraste o OpenQareer para Aplicativos. Se o macOS bloquear a primeira abertura, abra Ajustes do Sistema → Privacidade e Segurança e clique em “Abrir Mesmo Assim”."],\
"Сколько остаётся на руки в Германии?":["Quanto sobra líquido na Alemanha?"],\
"Сколько откликов нужно, чтобы найти работу?":["Quantas candidaturas são necessárias para conseguir emprego?"],\
"Сколько стоит?":["Quanto custa?"],\
"Соберите опыт из учёбы, практики, проектов и подработок, ищите стажировки и позиции уровня junior и откликайтесь первыми на свежие вакансии: на них меньше конкуренция.":["Reúna a experiência dos estudos, da prática, de projetos e bicos, busque estágios e posições júnior e seja o primeiro a se candidatar às vagas recentes: a concorrência nelas é menor."],\
"Собеседование":["Entrevista"],\
"Собрать по шаблону":["Montar com modelo"],\
"Собрать резюме онлайн":["Criar currículo online"],\
"Сравните полную сумму за год на руки, а не оклад: премии, бонусы, ДМС, дорога. Потом — что эта работа даст через два года.":["Compare o total líquido do ano, não o salário-base: bônus, benefícios, plano de saúde, deslocamento. Depois, o que esse trabalho vai trazer em dois anos."],\
"Сравните свои результаты с требованиями вакансий разных уровней. Если закрываете 70–80 % требований — это ваш уровень; если 100 % — вы, скорее всего, ищете ниже своего.":["Compare seus resultados com os requisitos de vagas de níveis diferentes. Se você atende 70–80% dos requisitos, é o seu nível; se atende 100%, provavelmente está mirando abaixo dele."],\
"Схема ответа на поведенческие вопросы: ситуация, задача, ваши действия, результат с цифрой. Помогает не уходить в общие слова.":["Um roteiro para perguntas comportamentais: situação, tarefa, suas ações, resultado com número. Ajuda a não cair em generalidades."],\
"Три-пять предложений: почему именно эта вакансия, один-два результата с цифрами под главные требования и готовность созвониться. Не пересказывайте резюме.":["De três a cinco frases: por que esta vaga, um ou dois resultados com números ligados aos principais requisitos e disponibilidade para conversar. Não repita o currículo."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Ответьте на 6 вопросов — покажем три подходящих варианта.":["Para onde há um caminho claro para sua profissão e cidadania: oferta de uma empresa, visto para procurar emprego ou trabalho remoto. Responda a 6 perguntas e mostramos três opções adequadas."],\
"Туда, где для вашей профессии и гражданства есть понятный путь: оффер компании, виза для поиска работы или удалённая работа. Сравните требования к визе и порог зарплаты.":["Para onde há um caminho claro para sua profissão e cidadania: oferta de uma empresa, visto para procurar emprego ou trabalho remoto. Compare os requisitos de visto e o salário mínimo exigido."],\
"Удалённые вакансии":["Vagas remotas"],\
"Узнает ли мой работодатель, что я ищу работу?":["Meu empregador vai saber que estou procurando emprego?"],\
"Узнать по своему резюме":["Descobrir pelo meu currículo"],\
"Фильтруйте по удалённому формату и смотрите, из каких стран разрешено работать: многие «удалённые» вакансии на деле только для резидентов одной страны.":["Filtre pelo formato remoto e veja de quais países é permitido trabalhar: muitas vagas “remotas” na prática são só para residentes de um país."],\
"Часть стран выдаёт визы для удалённых работников при подтверждённом доходе. Например, ОАЭ — от 3 500 $ в месяц.":["Alguns países emitem vistos para trabalhadores remotos com renda comprovada. Nos Emirados Árabes Unidos, por exemplo, a partir de US$ 3.500 por mês."],\
"Чаще всего причина в одном из трёх мест: резюме не проходит фильтр ATS по ключевым словам, вы откликаетесь на должности не своего уровня или ожидания по зарплате выше вилки. Проверьте их по порядку.":["Quase sempre o motivo está em um de três pontos: o currículo não passa no filtro de palavras-chave do ATS, você se candidata a cargos fora do seu nível ou a pretensão salarial está acima da faixa. Verifique nessa ordem."],\
"Через 5–7 рабочих дней после отклика, коротко и по делу. Ещё лучше — найти нанимающего руководителя и написать ему напрямую.":["De 5 a 7 dias úteis após a candidatura, de forma curta e objetiva. Melhor ainda: encontre o gestor da vaga e escreva direto para ele."],\
"Что делать после собеседования?":["O que fazer depois da entrevista?"],\
"Что ответить на «расскажите о себе»?":["O que responder a “fale sobre você”?"],\
"Что писать в опыте работы?":["O que escrever na experiência profissional?"],\
"Что писать в отклике на вакансию?":["O que escrever ao se candidatar a uma vaga?"],\
"Что такое ATS и как пройти её фильтр?":["O que é o ATS e como passar pelo filtro?"],\
"Что такое Blue Card?":["O que é o Blue Card?"],\
"Что такое метод STAR?":["O que é o método STAR?"],\
"Что такое оффер?":["O que é uma proposta de emprego?"],\
"Что я получу бесплатно?":["O que recebo de graça?"],\
"Free бесплатно и без срока, карта не нужна. Платные тарифы от {price} в месяц.":["Free é grátis e sem prazo, sem precisar de cartão. Planos pagos a partir de ",["price"]," por mês."],\
"Больше ролей и откликов":["Mais cargos e candidaturas"],\
"Вакансии из разных источников в одном списке без дублей, у каждой процент совпадения с вашим опытом.":["Vagas de várias fontes em uma só lista sem duplicatas, cada uma com a compatibilidade com sua experiência."],\
"Вопросы к собеседованиям, проверка навыков":["Perguntas de entrevista e testes de competências"],\
"Всё из Free, плюс:":["Tudo do Free, mais:"],\
"Всё из Pro, плюс:":["Tudo do Pro, mais:"],\
"Всё из Standard, плюс:":["Tudo do Standard, mais:"],\
"Выберите вакансии":["Escolha as vagas"],\
"Выбрать {name}":["Escolher ",["name"]],\
"Да: удалённые и зарубежные вакансии и оценка путей переезда.":["Sim: vagas remotas e no exterior, além de uma avaliação de caminhos de mudança."],\
"Да: удалённые и зарубежные вакансии и расчёт зарплаты на руки в {count} странах.":["Sim: vagas remotas e no exterior, além do cálculo do salário líquido em ",["count"]," países."],\
"Да: удалённые и зарубежные вакансии, расчёт зарплаты на руки в {count} странах и оценка путей переезда.":["Sim: vagas remotas e no exterior, cálculo do salário líquido em ",["count"]," países e avaliação de caminhos de mudança."],\
"Да: удалённые и зарубежные вакансии.":["Sim: vagas remotas e no exterior."],\
"Загрузите резюме или расскажите о себе":["Envie o currículo ou conte sobre você"],\
"Загрузите резюме или расскажите о себе. Покажем должности, на которые вы проходите уже сейчас, чего не хватает для соседних и сколько там платят. Знать свою профессию заранее не нужно.":["Envie seu currículo ou conte sobre você. Mostramos os cargos que sua experiência já sustenta, o que falta para os próximos e quanto pagam. Você não precisa saber sua profissão de antemão."],\
"ИИ готовит резюме под вакансию, письмо и ответы на анкету. Вы всё видите, нажимаете один раз, и приложение отправляет отклик.":["A IA prepara um currículo para a vaga, a carta e as respostas do formulário. Você vê tudo, clica uma vez, e o aplicativo envia a candidatura."],\
"ИИ карьерный консультант: 10 диалогов в месяц":["Coach de carreira com IA: 10 conversas por mês"],\
"ИИ карьерный консультант: 3 диалога в месяц":["Coach de carreira com IA: 3 conversas por mês"],\
"ИИ карьерный консультант: 40 диалогов в месяц":["Coach de carreira com IA: 40 conversas por mês"],\
"ИИ карьерный консультант: без ограничений":["Coach de carreira com IA: ilimitado"],\
"Как составить резюме и почему отклики остаются без ответа.":["Como escrever um currículo e por que as candidaturas ficam sem resposta."],\
"Как составить резюме, если не умею?":["E se eu não sei fazer um currículo?"],\
"Как устроены подбор вакансий, отклики и тарифы.":["Como funcionam as vagas recomendadas, as candidaturas e os planos."],\
"Какие пути открыты с вашим паспортом и профессией.":["Quais caminhos estão abertos para seu passaporte e profissão."],\
"Конструктор резюме, подключение LinkedIn и hh.ru, усиление резюме и проверка на ATS":["Editor de currículo, conexão com o LinkedIn, melhorias no currículo e verificação ATS"],\
"конструкторе резюме":["editor de currículo"],\
"Можно начать и с нуля в конструкторе резюме.":["Você também pode começar do zero no editor de currículo."],\
"навсегда":["para sempre"],\
"НДФЛ 2026 и налоги ещё в {count} странах.":["Imposto de renda 2026 e impostos em mais ",["count"]," países."],\
"Откликнитесь в одно нажатие":["Candidate-se em um clique"],\
"оценка путей переезда":["avaliação de caminhos de mudança"],\
"Оценка соответствия вакансии: по 1 роли":["Compatibilidade com vagas: 1 cargo"],\
"Оценка соответствия вакансии: по 3 ролям":["Compatibilidade com vagas: 3 cargos"],\
"Оценка соответствия вакансии: по всем ролям":["Compatibilidade com vagas: todos os cargos"],\
"По городам и профессиям, удалённые тоже.":["Por cidade e profissão, inclusive remotas."],\
"По профессиям, с разбором сильного ответа.":["Por profissão, com a análise de uma boa resposta."],\
"По шагам, с примерами. Скачать в PDF и DOCX.":["Passo a passo, com exemplos. Baixe em PDF e DOCX."],\
"Подготовка к собеседованиям и все роли":["Preparação para entrevistas e todos os cargos"],\
"Подключите LinkedIn или hh.ru, загрузите резюме или просто расскажите о себе. ИИ задаст вопросы о ваших результатах и соберёт резюме сам.":["Conecte o LinkedIn, envie seu currículo ou apenas fale sobre você. A IA pergunta sobre seus resultados e monta o currículo sozinha."],\
"Подходит ли, если я хочу переехать или работать удалённо?":["Serve se eu quero me mudar ou trabalhar remoto?"],\
"Приложение для Mac или Windows, по вашему нажатию. ИИ готовит резюме, письмо и ответы на анкету из ваших фактов, вы их видите и можете поправить. Без вашего нажатия ничего не уйдёт. Все отклики видны одним списком.":["Um aplicativo para Mac ou Windows, quando você clica. A IA prepara o currículo, a carta e as respostas do formulário com os seus dados, e você pode ver e corrigir. Nada é enviado sem o seu clique. Todas as candidaturas ficam em uma só lista."],\
"Пройдите собеседование и обсудите оффер":["Faça a entrevista e negocie a proposta"],\
"Профиль видите только вы. Работодатели его не видят, отклик получает только компания, куда он отправлен. Резюме и письма собираются из ваших фактов, и вы правите текст до отправки.":["Seu perfil só você vê. As empresas não o veem; a candidatura chega apenas à empresa para a qual foi enviada. Currículos e cartas são feitos com os seus dados, e você edita o texto antes de enviar."],\
"расчёт зарплаты на руки":["cálculo do salário líquido"],\
"Резюме и письма для откликов в одно нажатие: без лимита":["Currículos e cartas para candidaturas em um clique: ilimitado"],\
"Резюме, письма и тренировки без лимита":["Currículos, cartas e treinos ilimitados"],\
"Рекомендации по должностям и зарплатам":["Recomendações de cargos e salários"],\
"Сколько останется на руки":["Quanto sobra líquido"],\
"Сколько просить на вашей должности и в вашем городе.":["Quanto pedir para o seu cargo e a sua cidade."],\
"Собрать резюме":["Montar currículo"],\
"Сопроводительное письмо и резюме под вакансию: 150 в месяц":["Carta e currículo adaptados: 150 por mês"],\
"Сопроводительное письмо и резюме под вакансию: 2 в месяц":["Carta e currículo adaptados: 2 por mês"],\
"Сопроводительное письмо и резюме под вакансию: 30 в месяц":["Carta e currículo adaptados: 30 por mês"],\
"Статьи о поиске работы":["Artigos sobre busca de emprego"],\
"Тренировки собеседований, разбор прохождения интервью и подготовка к разговору о деньгах: какую сумму назвать и как её обосновать.":["Treino de entrevistas, análise das suas entrevistas e preparação para falar de dinheiro: que valor pedir e como justificar."],\
"Тренировки собеседований: 15 в месяц":["Treino de entrevistas: 15 por mês"],\
"Тренировки собеседований: 3 в месяц":["Treino de entrevistas: 3 por mês"],\
"Тренировки собеседований: без лимита":["Treino de entrevistas: ilimitado"],\
"Узнайте, кем вам работать":["Descubra com o que trabalhar"],\
"Узнайте, кем и где вам работать":["Descubra com o que e onde trabalhar"],\
"Хочу в компанию и адаптация на новом месте":["Empresas-alvo e integração no novo emprego"],\
"Что входит в бесплатный и платные тарифы.":["O que inclui o plano gratuito e os pagos."],\
"Что с моим резюме и данными?":["E meu currículo e meus dados?"],\
"relocation.lead.abroad":["Trabalho no exterior de acordo com o seu perfil."],\
"Вакансии с релокацией в открытом каталоге":["Vagas com relocação no catálogo aberto"],\
"Все вопросы о переезде":["Todas as perguntas sobre a mudança"],\
"Зарплаты в Германии на руки":["Salários líquidos na Alemanha"],\
"Калькулятор зарплаты на руки по странам":["Calculadora de salário líquido por país"],\
"Работа за границей для россиян и не только.":["Trabalho no exterior de acordo com a sua nacionalidade."],\
"Резюме для работодателя за рубежом":["Currículo para empregador no exterior"],\
"Тарифы и что в них входит":["Planos e o que incluem"],\
"{blueCard} в год до налогов по общему правилу и {reduced} для IT-специалистов без диплома и отдельных категорий, которые называют правила.":[["blueCard"]," brutos por ano pela regra geral e ",["reduced"]," para profissionais de TI sem diploma e categorias específicas previstas nas regras."],\
"Blue Card в Германии в {blueCardYear} году — от {blueCard} в год до налогов ({reduced} для IT-специалистов без диплома и отдельных категорий); Chancenkarte по правилам {fundsYear} года — от {funds} в месяц на счёте; удалёнка из ОАЭ — от {remote} дохода в месяц. Пороги из официальных правил, проверены {date}.":["Blue Card na Alemanha em ",["blueCardYear"],": a partir de ",["blueCard"]," brutos por ano (",["reduced"]," para profissionais de TI sem diploma e categorias específicas); Chancenkarte pelas regras de ",["fundsYear"],": a partir de ",["funds"]," por mês em conta; trabalho remoto nos EAU a partir de ",["remote"]," de renda mensal. Limites das regras oficiais, verificados em ",["date"],"."],\
"Виза для поиска работы":["Visto para procurar emprego"],\
"Внутри ЕС разрешение на работу не нужно; Skilled Worker в Великобритании — от {skilled} в год до налогов; удалёнка из ОАЭ — от {remote} дохода в месяц. Официальные правила (europa.eu, gov.uk, u.ae), проверены {date}.":["Dentro da UE não é preciso autorização de trabalho; Skilled Worker no Reino Unido a partir de ",["skilled"]," brutos por ano; trabalho remoto dos Emirados a partir de ",["remote"]," de renda mensal. Regras oficiais (europa.eu, gov.uk, u.ae), verificadas em ",["date"],"."],\
"Выберите путь переезда под ваш профиль. Внутри ЕС разрешение на работу не нужно, за пределами это оффер компании с разрешением или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Escolha o caminho adequado ao seu perfil. Dentro da UE não é preciso autorização de trabalho; fora dela há a oferta de empresa com autorização ou o trabalho remoto de outro país. A avaliação mostra quais caminhos estão abertos para você."],\
"Выберите путь переезда под ваш профиль. Это оффер компании с разрешением на работу, виза для поиска работы или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.":["Escolha o caminho de mudança para o seu perfil: oferta de uma empresa com autorização de trabalho, visto para procurar emprego ou trabalho remoto de outro país. A avaliação mostra quais estão abertos para você."],\
"Да. Внутри ЕС можно приехать и искать работу на месте, а за пределами есть удалённая работа по визе цифрового кочевника.":["Sim. Dentro da UE você pode se mudar e procurar trabalho no local, e fora dela há o trabalho remoto com visto de nômade digital."],\
"Да. Есть визы для поиска работы, например Chancenkarte в Германии, и удалённая работа за границей по визе цифрового кочевника.":["Sim. Há vistos para procurar emprego, como a Chancenkarte na Alemanha, e trabalho remoto no exterior com visto de nômade digital."],\
"Какая зарплата нужна для Blue Card в Германии?":["Que salário é preciso para a Blue Card na Alemanha?"],\
"Можно ли переехать без оффера?":["Dá para se mudar sem oferta de emprego?"],\
"Например, с {gross} до налогов в Германии остаётся {net} на руки в месяц (ставки 2026 года). Чтобы получать {target} на руки, нужно около {needed} до налогов.":["Por exemplo, de ",["gross"]," brutos na Alemanha sobram ",["net"]," líquidos por mês (alíquotas de 2026). Para receber ",["target"]," líquidos, são necessários cerca de ",["needed"]," brutos."],\
"Нет. Гражданин ЕС может искать работу и работать в любой стране союза без визы и разрешения на работу. Источник: europa.eu, проверено {date}.":["Não. Cidadãos da UE podem procurar emprego e trabalhar em qualquer país do bloco sem visto nem autorização de trabalho. Fonte: europa.eu, verificado em ",["date"],"."],\
"Нужна ли виза для работы в другой стране ЕС?":["Preciso de visto para trabalhar em outro país da UE?"],\
"Откуда пороги зарплаты?":["De onde vêm os pisos salariais?"],\
"Оффер в стране вне ЕС":["Proposta em um país fora da UE"],\
"Переезд внутри ЕС":["Mudança dentro da UE"],\
"Приезжаете и ищете на месте. Например, Chancenkarte в Германии по правилам {year} года — от {amount} в месяц на счёте.":["Você vai e procura no local. Ex.: Chancenkarte na Alemanha, pelas regras de ",["year"],", a partir de ",["amount"]," por mês em conta."],\
"Работаете на прежнего работодателя. Например, ОАЭ — от {amount} дохода в месяц.":["Você segue no empregador atual. Ex.: EAU, a partir de ",["amount"]," de renda por mês."],\
"Работодатель оформляет разрешение. Например, Blue Card в Германии — от {amount} в год.":["O empregador tira a autorização. Ex.: Blue Card na Alemanha, a partir de ",["amount"]," por ano."],\
"Работодатель оформляет разрешение. Например, Skilled Worker в Великобритании — от {amount} в год.":["A empresa providencia a autorização. Por exemplo, Skilled Worker no Reino Unido: a partir de ",["amount"]," por ano."],\
"Разрешение не нужно: гражданин ЕС ищет работу и работает в любой стране союза.":["Sem autorização: um cidadão da UE procura e trabalha em qualquer país do bloco."],\
"С официальных сайтов стран: gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["Dos sites oficiais dos países: gov.uk, u.ae e outros. Abaixo de cada cartão há o link e a data da verificação."],\
"С официальных сайтов стран: make-it-in-germany.com, gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.":["Dos sites oficiais dos países: make-it-in-germany.com, gov.uk, u.ae e outros. Cada cartão traz o link e a data da verificação."],\
"Сколько я буду получать на руки?":["Quanto vou receber líquido?"],\
"Удалёнка из другой страны":["Trabalho remoto de outro país"],\
"{label}, пункт {number}":[["label"],", item ",["number"]],\
"Удалить пункт {number}":["Excluir item ",["number"]],\
"3–5 пунктов: глагол, что сделали, цифра.":["3–5 itens: verbo, o que você fez, número."],\
"Главные результаты":["Principais resultados"],\
"Год окончания":["Ano de conclusão"],\
"Добавить пункт":["Adicionar item"],\
"Добавить результат":["Adicionar resultado"],\
"Добавить учёбу":["Adicionar formação"],\
"Имя и фамилия":["Nome e sobrenome"],\
"Место работы {number}":["Experiência ",["number"]],\
"Навыки через запятую":["Habilidades separadas por vírgulas"],\
"Начало, ММ.ГГГГ":["Início, MM/AAAA"],\
"Одна должность, словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["Um cargo só, com as palavras das vagas: “Gerente de Contabilidade”, não “Especialista em finanças e contabilidade”."],\
"Окончание, ММ.ГГГГ":["Fim, MM/AAAA"],\
"Опыт в обратном порядке: последнее место — первым. Месяц и год у каждой даты.":["Experiência em ordem inversa: o cargo mais recente primeiro. Mês e ano em cada data."],\
"Работаю сейчас":["Trabalho aqui atualmente"],\
"Результат цифрой: «Перевела учёт 4 юрлиц на 1С:ERP за 7 месяцев».":["Um resultado com número: “Migrei a contabilidade de 4 empresas para o SAP em 7 meses”."],\
"Словами из вакансии: если в требованиях «1С:ERP», не пишите «программы учёта».":["Com as palavras da vaga: se os requisitos dizem “TOTVS Protheus”, não escreva “sistema contábil”."],\
"Сократила закрытие месяца с 10 до 6 рабочих дней":["Reduzi o fechamento mensal de 10 para 6 dias úteis"],\
"Степень и специальность":["Diploma e área"],\
"Учёба {number}":["Formação ",["number"]],\
"PDF и DOCX":["PDF e DOCX"],\
"PDF и DOCX.":["PDF e DOCX."],\
"В кабинете помощник задаст вопросы о ваших результатах, соберёт резюме и покажет вакансии, где оно подходит.":["Na sua conta, o assistente pergunta sobre seus resultados, monta o currículo e mostra vagas em que ele se encaixa."],\
"в порядке":["em ordem"],\
"Вакансии, где подойдёт это резюме":["Vagas em que este currículo se encaixa"],\
"Версия под каждую вакансию на Standard и выше":["Uma versão para cada vaga no Standard ou superior"],\
"Вопросы на собеседовании по вашей профессии":["Perguntas de entrevista para a sua profissão"],\
"Вопросы о конструкторе резюме":["Perguntas sobre o criador de currículo"],\
"Все вопросы о резюме":["Todas as perguntas sobre currículo"],\
"Гайд":["Guia"],\
"Должность, результаты, опыт, образование, навыки — с примерами сильных формулировок.":["Cargo, resultados, experiência, formação e habilidades, com exemplos de textos fortes."],\
"Ещё {count, plural, one {# шаг} few {# шага} many {# шагов} other {# шага}}":["Mais ",["count","plural",{"one":["#"," etapa"],"other":["#"," etapas"]}]],\
"Загрузить готовое":["Enviar o seu"],\
"И сразу список вакансий, на которые с ним можно откликнуться.":["E logo as vagas às quais você pode se candidatar com ele."],\
"Как составить резюме на работу":["Como fazer um currículo para emprego"],\
"Компании принимают отклики через ATS: система разбирает резюме и ищет слова из вакансии. Структуру, даты и формат проверяем сразу, ключевые слова — по вакансии: вставьте ссылку или текст.":["As empresas recebem candidaturas por ATS: o sistema lê o currículo e procura palavras da vaga. Estrutura, datas e formato são verificados na hora; as palavras-chave, pela vaga: cole o link ou o texto."],\
"Конструктор резюме · 3 шаблона":["Criador de currículo · 3 modelos"],\
"Конструктор резюме онлайн с образцом и проверкой на ATS":["Criador de currículo online com exemplo e verificação ATS"],\
"нужна вакансия":["falta a vaga"],\
"Обновите резюме за один сеанс":["Atualize seu currículo de uma só vez"],\
"одна колонка":["uma coluna"],\
"поправить":["corrigir"],\
"Проверка на ATS сразу.":["Verificação ATS na hora."],\
"Проверка резюме на ATS":["Verificação ATS do currículo"],\
"Проверки, листаются вбок":["Verificações, deslize para o lado"],\
"Резюме из всех ваших фактов":["Um currículo com todos os seus dados"],\
"Сильно":["Forte"],\
"Скачать можно после регистрации: резюме сохранится в профиле, и его не придётся заполнять заново.":["O download fica disponível após o cadastro: o currículo é salvo no perfil e você não precisa preencher de novo."],\
"Слабо":["Fraco"],\
"Соберём резюме по вашим фактам":["Vamos montar o currículo com seus dados"],\
"Собрать резюме в кабинете":["Criar o currículo na conta"],\
"Создать резюме":["Criar currículo"],\
"Составьте резюме онлайн по образцу прямо на этой странице. К каждому полю есть подсказка, как записать результат цифрой. Готовое резюме скачайте в PDF или DOCX.":["Monte o currículo online a partir do exemplo nesta página. Cada campo tem uma dica para escrever o resultado com números. Baixe o currículo pronto em PDF ou DOCX."],\
"Структура, даты и формат проверяются по ходу; вставьте ссылку или текст вакансии — проверим и ключевые слова.":["Estrutura, datas e formato são verificados durante o preenchimento; cole o link ou o texto da vaga e verificamos também as palavras-chave."],\
"Читаем файл…":["Lendo o arquivo…"],\
"Что видит система":["O que o sistema vê"],\
"Шаг за шагом.":["Passo a passo."],\
"ATS: есть что поправить":["ATS: há algo a corrigir"],\
"ATS: структура, даты и формат в порядке":["ATS: estrutura, datas e formato em ordem"],\
"Вакансии, где подойдёт это резюме, — показать процент совпадения →":["Vagas em que este currículo se encaixa — ver o percentual de compatibilidade →"],\
"Ключевые слова —":["Palavras-chave —"],\
"по ссылке на вакансию":["pelo link da vaga"],\
"Резюме под каждую вакансию — в Standard":["Um currículo para cada vaga, no Standard"],\
"Скачать PDF":["Baixar PDF"],\
"Собираем…":["Montando…"],\
"Шаги резюме":["Etapas do currículo"],\
"Имя Фамилия":["Nome Sobrenome"],\
"Превью резюме":["Pré-visualização do currículo"],\
"https://hh.ru/vacancy/… или текст вакансии":["https://www.linkedin.com/jobs/view/… ou o texto da vaga"],\
"Вакансия из каталога: {title}":["Vaga do catálogo: ",["title"]],\
"Проверить ключевые слова":["Verificar palavras-chave"],\
"Проверка по вакансии":["Verificação pela vaga"],\
"Ссылка на вакансию или её текст":["Link ou texto da vaga"],\
"Ссылки с hh.ru и LinkedIn ищем в каталоге OpenQareer. Если вакансии там нет — вставьте её текст.":["Procuramos links do LinkedIn no catálogo do OpenQareer. Se a vaga não estiver lá, cole o texto."],\
"3–5 главных результатов наверху":["3–5 principais resultados no topo"],\
"Вела бухгалтерский учёт организации":["Cuidava da contabilidade da empresa"],\
"Да: заполните шаги конструктора, у каждого поля есть подсказка и пример сильной формулировки.":["Sim: preencha as etapas do criador; cada campo tem uma dica e um exemplo de texto forte."],\
"Да. Составлять резюме, менять шаблон и проверять его на ATS можно без регистрации. Регистрация нужна, чтобы скачать готовое резюме в PDF или DOCX.":["Sim. Você pode montar o currículo, trocar o modelo e verificá-lo para ATS sem cadastro. O cadastro é necessário para baixar o currículo em PDF ou DOCX."],\
"Для отклика через сайты и ATS — «Строгий» (классический формат Стэнфорда: одна колонка, опыт и образование с датами) или «Современный». «Компактный» — чтобы уместиться на одну страницу.":["Para candidaturas em sites e ATS, use “Clássico” (o formato clássico de Stanford: uma coluna, experiência e formação com datas) ou “Moderno”. O “Compacto” ajuda a caber em uma página."],\
"Если в требованиях «1С:ERP», не пишите «программы учёта» — система не поймёт, что это одно и то же.":["Se os requisitos dizem “TOTVS Protheus”, não escreva “sistema contábil”: o sistema não entende que é a mesma coisa."],\
"Заполните шаги конструктора. Он, шаблоны и проверка на ATS бесплатны. Скачать PDF и DOCX можно после регистрации на бесплатном тарифе.":["Preencha as etapas. O criador, os modelos e a verificação ATS são gratuitos. PDF e DOCX podem ser baixados após o cadastro no plano gratuito."],\
"Зачем регистрироваться, чтобы скачать резюме?":["Por que me cadastrar para baixar o currículo?"],\
"Как выглядит образец резюме на работу?":["Como é um exemplo de currículo para emprego?"],\
"Как составить резюме онлайн бесплатно?":["Como fazer um currículo online de graça?"],\
"Какой шаблон выбрать?":["Qual modelo escolher?"],\
"Конструктор резюме онлайн и образец резюме · OpenQareer":["Criar currículo online com exemplo · OpenQareer"],\
"Можно ли начать с нуля, без старого резюме?":["Posso começar do zero, sem um currículo antigo?"],\
"Можно ли составить резюме онлайн без регистрации?":["Dá para fazer um currículo online sem cadastro?"],\
"Навыки словами из вакансии":["Habilidades com as palavras das vagas"],\
"Образец открыт на этой странице. Это заполненное резюме главного бухгалтера в строгом шаблоне. Выберите шаблон и замените данные своими.":["O exemplo está aberto nesta página: o currículo preenchido de uma gerente de contabilidade no modelo clássico. Escolha um modelo e troque os dados pelos seus."],\
"Одна должность в заголовке":["Um só cargo no título"],\
"Одна колонка, без таблиц и картинок с текстом. PDF для отклика, DOCX — если просят редактируемый файл.":["Uma coluna, sem tabelas nem imagens com texto. PDF para se candidatar, DOCX se pedirem um arquivo editável."],\
"Опыт в обратном порядке":["Experiência em ordem inversa"],\
"Последние 10–15 лет подробно, более раннее — строкой. Месяц и год у каждой даты.":["Os últimos 10–15 anos em detalhe, o anterior em uma linha. Mês e ano em cada data."],\
"Простой формат и проверка":["Formato simples e verificação"],\
"Работает ли проверка на ATS без вакансии?":["A verificação ATS funciona sem vaga?"],\
"Резюме хранится в вашем профиле: его можно править, собирать версии под вакансии и откликаться, не загружая файл заново.":["O currículo fica no seu perfil: dá para editar, criar versões para vagas e se candidatar sem enviar o arquivo de novo."],\
"Рекрутер смотрит первый экран секунды. Глагол, что сделали, цифра.":["Quem recruta olha a primeira tela por segundos. Verbo, o que você fez, número."],\
"Система разбирает резюме на поля — должность, опыт, даты, навыки — и ищет слова из вакансии. Таблицы, колонки и текст на картинках она часто не читает.":["O sistema divide o currículo em campos (cargo, experiência, datas, habilidades) e procura palavras da vaga. Muitas vezes não lê tabelas, colunas nem texto em imagens."],\
"Составьте резюме онлайн бесплатно по образцу. Три шаблона, подсказки к полям, проверка на ATS. Составлять без регистрации, PDF и DOCX после неё.":["Monte um currículo online grátis a partir de um exemplo. Três modelos, dicas nos campos e verificação ATS. Escreva sem cadastro; PDF e DOCX depois."],\
"Та, которую ищете, и словами из вакансий: «Главный бухгалтер», а не «Специалист по финансам и учёту».":["O que você procura, com as palavras das vagas: “Gerente de Contabilidade”, não “Especialista em finanças e contabilidade”."],\
"Частично: структуру, даты и формат проверяем сразу. Ключевые слова сравниваются с требованиями, поэтому для них нужна вакансия — вставьте ссылку на неё или её текст.":["Em parte: estrutura, datas e formato são verificados na hora. As palavras-chave são comparadas com os requisitos, então precisam de uma vaga: cole o link ou o texto."],\
"Что видит ATS в моём резюме?":["O que o ATS vê no meu currículo?"],\
"Резюме пока не сохранилось в профиле. Попробуйте скачать ещё раз.":["O currículo ainda não foi salvo no perfil. Tente baixar de novo."],\
"Резюме сохранено в профиле, источник — «конструктор резюме».":["Currículo salvo no perfil, origem: criador de currículo."],\
"Браузер не дал сохранить резюме перед регистрацией. Разрешите хранение данных сайта.":["Seu navegador não deixou salvar o currículo antes do cadastro. Permita que o site armazene dados."],\
"В тексте не нашлось требований. Вставьте текст вакансии целиком, с разделом «Требования».":["Não encontramos requisitos no texto. Cole a vaga inteira, com a seção de requisitos."],\
"Места работы в файле разобрать не получилось, ваши оставили. Пустые поля заполнили из файла.":["Não foi possível separar os empregos do arquivo, então os seus foram mantidos. Os campos vazios foram preenchidos com o arquivo."],\
"Места работы прочитаны не полностью. Поправьте их на этом шаге, строки из файла на месте.":["Os empregos foram lidos só em parte. Corrija-os nesta etapa: as linhas do arquivo estão aí."],\
"Опыт и учёбу в файле не нашли, ваш черновик на месте. Заполните шаги или загрузите другой файл.":["Não encontramos experiência nem formação no arquivo: seu rascunho continua como estava. Preencha as etapas ou envie outro arquivo."],\
"По этой ссылке вакансию не открыть. Вставьте текст вакансии.":["Não é possível abrir a vaga por este link. Cole o texto."],\
"Проверка не удалась. Вставьте текст вакансии.":["A verificação falhou. Cole o texto da vaga."],\
"Резюме прочитано. Проверьте поля: где не хватает месяца и года, проверка на ATS подскажет.":["Currículo lido. Confira os campos: a verificação ATS mostra onde faltam mês e ano."],\
"Файл не прочитался. Загрузите PDF или DOCX либо заполните шаги.":["Não foi possível ler o arquivo. Envie um PDF ou DOCX ou preencha as etapas."],\
"Этой вакансии нет в нашей базе. Вставьте текст вакансии.":["Esta vaga não está no nosso catálogo. Cole o texto."],\
"Вакансии от нужной суммы":["Vagas a partir deste valor"],\
"Вилки из вакансий по городам, с выборкой и датой.":["Faixas salariais das vagas por cidade, com amostra e data."],\
"Германия: сколько остаётся на руки":["Alemanha: quanto sobra líquido"],\
"Задайте зарплату на руки, и OpenQareer покажет вакансии, где столько платят.":["Informe o salário líquido e o OpenQareer mostrará vagas que pagam esse valor."],\
"Калькулятор зарплаты на руки и НДФЛ 2026 | OpenQareer":["Calculadora de salário líquido 2026 | OpenQareer"],\
"Калькулятор зарплаты на руки после вычета налогов":["Calculadora de salário líquido após impostos"],\
"Куда переехать работать":["Para onde se mudar a trabalho"],\
"Пути переезда, которые открыты вам, с требованиями и зарплатой после налогов.":["Os caminhos de mudança abertos a você, com requisitos e salário líquido."],\
"Расчёт зарплаты на руки после вычета налогов в {count, plural, one {# стране} other {# странах}} по ставкам 2026 года. Личный бюджет расходов и сравнение двух стран.":["Salário líquido após impostos em ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}]," com as alíquotas de 2026. Orçamento de despesas e comparação de dois países."],\
"Расчёт зарплаты на руки после вычета налогов. НДФЛ 2026 по месяцам и ещё {count, plural, one {# страна} few {# страны} many {# стран} other {# страны}}. Личный бюджет расходов и сравнение двух стран.":["Salário líquido após impostos. Imposto de renda russo de 2026 por mês e mais ",["count","plural",{"one":["#"," país"],"other":["#"," países"]}],". Orçamento de despesas e comparação de dois países."],\
"Таблица от 2 000 до 10 000 € в месяц и порог Blue Card.":["Tabela de € 2.000 a € 10.000 por mês e o limite do Blue Card."],\
"Что входит бесплатно и что добавляют платные тарифы.":["O que é grátis e o que os planos pagos acrescentam."],\
"{net} в месяц на руки, налоги и взносы — {tax}.":[["net"]," líquidos por mês; impostos e contribuições ",["tax"],"."],\
"Берётся взнос INSS или упрощённый вычет {amount} в месяц — что выгоднее. Иждивенцы и тринадцатая зарплата не учитываются.":["Desconta-se o INSS ou o desconto simplificado de ",["amount"]," por mês, o que for melhor. Dependentes e o 13º salário não entram no cálculo."],\
"Бразилия: сколько остаётся на руки":["Brasil: quanto sobra líquido"],\
"Выберите страну, укажите сумму до налогов или нужную на руки. Калькулятор покажет налоги и взносы по ставкам 2026 года и зарплату на руки в месяц.":["Escolha um país e informe o bruto ou o líquido desejado. A calculadora mostra impostos e contribuições com as alíquotas de 2026 e o líquido por mês."],\
"Вычет 10 % расходов и décote для одного человека. Семья и другие вычеты не считаются.":["A dedução de 10% de despesas e a décote para uma pessoa sozinha. Família e outras deduções não entram."],\
"Государственная часть вместе с условной региональной: у каждого сообщества свои ставки. Применяются к годовому доходу после вычетов.":["Parte estadual mais uma parte regional presumida, pois cada comunidade autônoma tem as suas alíquotas. Aplicam-se à renda anual após as deduções."],\
"Для одинокого налогоплательщика, после стандартного вычета. Налог штата не учтён.":["Para contribuinte solteiro, após a dedução padrão. O imposto estadual não está incluído."],\
"До {amount} в месяц налог не удерживают: его отменяет скидка по закону 15.270/2025.":["Até ",["amount"]," por mês não há retenção: a redução da Lei 15.270/2025 zera o imposto."],\
"Из зарплаты удерживаются ещё пенсионный взнос, медстраховка, страхование по безработице и уходу. Калькулятор считает их по ставкам 2026 года для I налогового класса.":["Também são descontadas as contribuições de previdência, saúde, desemprego e cuidados. A calculadora usa as alíquotas de 2026 da classe fiscal I."],\
"Испания: сколько остаётся на руки":["Espanha: quanto sobra líquido"],\
"Как рассчитать зарплату на руки после вычета налогов?":["Como calcular o salário líquido após os impostos?"],\
"Кроме IRPF из зарплаты удерживают взносы в социальное страхование: 6,5 % при постоянном договоре с суммы до {cap} в месяц, сверх неё — небольшой взнос солидарности.":["Além do IRPF, o salário tem contribuições para a previdência social: 6,5 % em contrato por prazo indeterminado sobre até ",["cap"]," por mês e, acima disso, uma pequena contribuição de solidariedade."],\
"Кроме IRRF удерживают взнос INSS по ступеням от 7,5 % до 14 %, но не больше чем с {cap} в месяц.":["Além do IRRF, desconta-se o INSS em faixas de 7,5% a 14%, sobre no máximo ",["cap"]," por mês."],\
"Кроме налога из зарплаты удерживают пенсионные взносы, CSG и CRDS — в сумме около пятой части зарплаты.":["Além do imposto, descontam-se contribuições de aposentadoria, CSG e CRDS, cerca de um quinto do salário no total."],\
"Кроме федерального налога удерживаются Social Security — 6,2 % с дохода до {cap} в год — и Medicare 1,45 %. Налог штата не учтён.":["Além do imposto federal, são retidos Social Security (6,2% sobre até ",["cap"]," por ano) e Medicare (1,45%). O imposto estadual não está incluído."],\
"Месячная таблица IRRF. Применяется к зарплате после взноса INSS или упрощённого вычета.":["Tabela mensal do IRRF. Aplica-se ao salário após o INSS ou o desconto simplificado."],\
"Откуда берутся расходы на жильё и жизнь?":["De onde vêm os custos de moradia e de vida?"],\
"Почему в Германии на руки меньше, чем «минус налог»?":["Por que na Alemanha sobra menos que “salário menos imposto”?"],\
"Почему на руки меньше, чем «минус налог»?":["Por que sobra menos que “salário menos imposto”?"],\
"Расходы {expenses} в год, личный минимум {minimum} и вычеты для небольших зарплат. Семейные и региональные вычеты не считаются.":["Despesas de ",["expenses"]," por ano, o mínimo pessoal de ",["minimum"]," e as deduções para salários baixos. Deduções familiares e regionais não entram."],\
"С {amount} дохода после вычета в год.":["A partir de ",["amount"]," de renda anual após a dedução."],\
"С {amount} налогооблагаемого дохода в год.":["A partir de ",["amount"]," de renda tributável por ano."],\
"С {amount} налогооблагаемого дохода в год. Он меньше зарплаты до налогов.":["A partir de ",["amount"]," de renda tributável por ano. Ela é menor que o salário bruto."],\
"С какой зарплаты начинается налог?":["A partir de qual salário há imposto?"],\
"С какой суммы ставка 22 %?":["A partir de que valor a alíquota é de 22%?"],\
"С какой суммы ставка 30 %?":["A partir de que valor a alíquota é de 30%?"],\
"С какой суммы ставка 37 %?":["A partir de que valor a alíquota é de 37%?"],\
"С какой суммы ставка 42 %?":["A partir de qual valor a alíquota é de 42%?"],\
"свыше {amount}":["acima de ",["amount"]],\
"Сколько будет на руки со {amount}?":["Quanto sobra de ",["amount"],"?"],\
"Ставка применяется к годовому налогооблагаемому доходу после вычетов, а не к зарплате до налогов.":["A alíquota incide sobre a renda tributável anual após deduções, não sobre o salário bruto."],\
"Ставки для доходов 2025 года, по ним платят налог в 2026 году. Применяются после вычета 10 % расходов.":["Alíquotas sobre a renda de 2025, pagas em 2026. Aplicam-se após a dedução de 10% de despesas."],\
"Ставки налога на доходы в Бразилии 2026":["Alíquotas do imposto de renda no Brasil 2026"],\
"Ставки налога на доходы в Германии 2026":["Alíquotas do imposto de renda na Alemanha 2026"],\
"Ставки налога на доходы в Испании 2026":["Alíquotas do imposto de renda na Espanha 2026"],\
"Ставки налога на доходы во Франции 2026":["Alíquotas do imposto de renda na França 2026"],\
"Ставки федерального налога на доходы в США 2026":["Alíquotas do imposto de renda federal nos EUA 2026"],\
"Суммы аренды, страховки и прочих расходов вы задаёте сами. Расчёт подходит для зарплаты по найму, не для самозанятых.":["Aluguel, seguro e outras despesas você mesmo informa. O cálculo é para empregados, não para autônomos."],\
"США: сколько остаётся на руки":["EUA: quanto sobra líquido"],\
"Только стандартные суммы I налогового класса. Личные вычеты не считаются: с ними на руки может быть больше.":["Só os valores padrão da classe fiscal I. Deduções pessoais não são consideradas: com elas o líquido pode ser maior."],\
"Только стандартный вычет {amount} для одинокого налогоплательщика. Другие вычеты и налоговые кредиты не считаются.":["Apenas a dedução padrão de ",["amount"]," para contribuinte solteiro. Outras deduções e créditos fiscais não entram."],\
"Учитываются ли вычеты?":["As deduções são consideradas?"],\
"Франция: сколько остаётся на руки":["França: quanto sobra líquido"],\
"Все 12 месяцев":["Todos os 12 meses"],\
"Все суммы":["Todos os valores"],\
"До налогов в месяц":["Bruto por mês"],\
"Доход с начала года":["Renda desde o início do ano"],\
"Источник ставок: {source}.":["Fonte das alíquotas: ",["source"],"."],\
"На руки в месяц, в среднем":["Líquido por mês, em média"],\
"Налоги и взносы в месяц, в среднем":["Impostos e contribuições por mês, média"],\
"НДФЛ":["Imposto de renda"],\
"НДФЛ в месяц, в среднем":["Imposto por mês, em média"],\
"При зарплате выше 200 000 ₽ в месяц доход за год превышает 2,4 млн ₽, и с превышения берут 15 %. Источник ставок: ФНС России.":["Com salário acima de 200.000 ₽ por mês, a renda anual passa de 2,4 milhões de ₽ e o excedente é tributado em 15%. Fonte das alíquotas: Serviço Federal de Impostos da Rússia."],\
"Ставка":["Alíquota"],\
"ИИ найдёт вакансии под ваш опыт, сделает резюме под вакансию и сопроводительное письмо. Отклик на вакансию уходит в одно нажатие. Начните бесплатно.":["A IA encontra vagas para sua experiência e faz um currículo e uma carta de apresentação para cada uma. Candidate-se em um clique. Comece grátis."],\
"Какую работу выбрать и кем работать по резюме":["Que trabalho escolher com base no seu currículo"],\
"1 роль":["1 cargo"],\
"3 роли":["3 cargos"],\
"Free навсегда, Standard {standard}, Pro {pro}, Max {max} в месяц. Резюме под вакансию, сопроводительное письмо и отклик в одно нажатие. Начните без карты.":["Free para sempre, Standard ",["standard"],", Pro ",["pro"],", Max ",["max"]," por mês. Currículo para a vaga, carta de apresentação e candidatura em um clique. Comece sem cartão."],\
"Standard — когда на отклики нет ответа":["Standard: quando suas candidaturas ficam sem resposta"],\
"В какой валюте указаны цены?":["Em que moeda estão os preços?"],\
"В одно нажатие. ИИ готовит резюме, письмо и ответы на анкету, вы нажимаете, и приложение для Mac или Windows отправляет отклик. Если площадка попросит войти или пройти проверку, приложение покажет это, а материалы уже готовы.":["Com um clique. A IA prepara o currículo, a carta e as respostas do formulário, você clica e o app para Mac ou Windows envia a candidatura. Se o site pedir login ou uma verificação, o app avisa, e os materiais já estão prontos."],\
"Вакансия из подборки":["Vaga da lista recomendada"],\
"Ведение аккаунта LinkedIn":["Gestão da conta do LinkedIn"],\
"все роли":["todos os cargos"],\
"Вы видите резюме и письмо, правите, если нужно, и нажимаете. Приложение для Mac или Windows отправляет отклик.":["Você vê o currículo e a carta, ajusta se precisar e clica. O app para Mac ou Windows envia a candidatura."],\
"Вы выбираете вакансию с процентом совпадения и видите, чего не хватает.":["Você escolhe uma vaga com o percentual de compatibilidade e vê o que falta."],\
"Выбрать Max":["Escolher Max"],\
"Выбрать Pro":["Escolher Pro"],\
"Выбрать Standard":["Escolher Standard"],\
"Да, по письму на {email}.":["Sim, por e-mail para ",["email"],"."],\
"Если выбран русский язык, цены показаны в рублях, на других языках — в долларах США. Точную сумму вы видите до оплаты.":["Com o russo selecionado, os preços aparecem em rublos; nos outros idiomas, em dólares americanos. Você vê o valor exato antes de pagar."],\
"ИИ готовит резюме под вакансию, письмо и ответы на вопросы работодателя из ваших фактов.":["A IA prepara o currículo para a vaga, a carta e as respostas às perguntas do empregador a partir dos seus fatos."],\
"ИИ карьерный консультант":["Coach de carreira com IA"],\
"Как оплатить?":["Como pagar?"],\
"Как уходит отклик?":["Como a candidatura é enviada?"],\
"Картой, через СБП, SberPay или T-Pay. Оплата помесячная, договор не нужен.":["Com cartão, SBP, SberPay ou T-Pay. Pagamento mensal, sem contrato."],\
"Карьерный рост":["Crescimento na carreira"],\
"Конструктор резюме, подключение LinkedIn, усиление резюме и проверка на ATS":["Criador de currículo, conexão com o LinkedIn, melhorias no currículo e verificação ATS"],\
"Консультант и LinkedIn":["Coach e LinkedIn"],\
"Одно нажатие":["Um clique"],\
"Оптимизация профиля LinkedIn":["Otimização do perfil no LinkedIn"],\
"Оценка соответствия вакансии":["Avaliação de compatibilidade com a vaga"],\
"Оценку профиля и ролей, подбор вакансий по одной роли, консультанта и 2 отклика в месяц с резюме и письмом. Free остаётся без срока.":["Avaliação do perfil e dos cargos, busca de vagas para um cargo, coach e 2 candidaturas por mês com currículo e carta. O Free continua sem prazo."],\
"Подключение к LinkedIn":["Conexão com o LinkedIn"],\
"Подробнее":["Saiba mais"],\
"Профиль, роли и история откликов остаются на Free.":["O perfil, os cargos e o histórico de candidaturas continuam no Free."],\
"Резюме, письмо и анкета":["Currículo, carta e formulário"],\
"Роли и вакансии":["Cargos e vagas"],\
"Сопроводительное письмо и резюме под вакансию":["Carta de apresentação e currículo para a vaga"],\
"Тарифы OpenQareer: резюме и отклик на вакансию, от {price}":["Planos do OpenQareer: currículo e candidatura para a vaga, a partir de ",["price"]],\
"Тренировки собеседований":["Treinos de entrevista"],\
"Увидеть свой рынок":["Ver o meu mercado"],\
"Что будет после отмены?":["O que acontece após o cancelamento?"],\
"Что можно бесплатно?":["O que dá para fazer de graça?"],\
"Шаг {step}":["Passo ",["step"]],\
"Не удалось начать проверку.":["Não foi possível iniciar a verificação."],\
"Не удалось отозвать. Попробуйте ещё раз.":["Não foi possível revogar a solicitação. Tente de novo."],\
"Не удалось сохранить ответ. Попробуйте ещё раз.":["Não foi possível salvar sua resposta. Tente de novo."],\
"Исходные данные и риск":["Fatos iniciais e risco"],\
"Критерий":["Critério"],\
"Ограничение":["Restrição"],\
"Опыт в роли":["Experiência no cargo"],\
"Ответственность":["Responsabilidade"],\
"Порядок действий":["Ordem dos passos"],\
"Предпочтение":["Preferência"],\
"Пробел":["Lacuna"],\
"Проверка результата":["Verificação do resultado"],\
"В подборе доступна одна роль. Больше ролей — на тарифе Standard.":["Seu plano inclui um cargo-alvo. O Standard inclui mais."],\
"В подборе доступно до трёх ролей. Все роли — на тарифе Pro.":["Seu plano inclui até três cargos-alvo. O Pro inclui todos."],\
"Проценты этого периода посчитаны.":["Você usou todos os cálculos de compatibilidade deste período."],\
"Проценты этого периода посчитаны. Обновится {when}.":["Você usou todos os cálculos de compatibilidade deste período. Renovam ",["when"],"."],\
"Роль подбора можно сменить раз в месяц.":["Você pode mudar seu cargo-alvo uma vez por mês."],\
"Роль подбора можно сменить с {when}.":["Você pode mudar seu cargo-alvo a partir de ",["when"],"."],\
"без срока":["sem prazo"],\
"«{company}» ответила на отклик":[["company"]," respondeu à sua candidatura"],\
"«{company}» приглашает на интервью":[["company"]," convida você para uma entrevista"],\
"Ваш ход: {title}":["Sua vez: ",["title"]],\
"Вопрос от «{company}»":["Uma pergunta de ",["company"]],\
"Вопрос по отклику «{role}»":["Uma pergunta sobre a candidatura a ",["role"]],\
"Из подборки: {title}":["Das suas recomendadas: ",["title"]],\
"Напоминание компании":["Lembrete para a empresa"],\
"Напомнить {name}":["Fazer follow-up com ",["name"]],\
"Напомнить {name} про итог интервью":["Perguntar a ",["name"]," sobre o resultado da entrevista"],\
"Напомнить {name} про ответ":["Perguntar a ",["name"]," sobre uma resposta"],\
"Напомнить про ответ":["Fazer follow-up"],\
"Напомнить про ответ по «{role}»":["Fazer follow-up sobre ",["role"]],\
"Новая вакансия: {title}":["Nova vaga: ",["title"]],\
"Одобрить пост «{title}»":["Aprovar o post ",["title"]],\
"Одобрить пост {title}":["Aprovar o post ",["title"]],\
"Ответ на отклик «{role}»":["Resposta à candidatura a ",["role"]],\
"Отправить отклик в «{company}»":["Enviar sua candidatura para a ",["company"]],\
"Отправить отклик на «{role}»":["Enviar sua candidatura para ",["role"]],\
"Приглашение на интервью: {role}":["Convite para entrevista: ",["role"]],\
"Сообщение от «{company}»":["Uma mensagem de ",["company"]],\
"Сообщение по отклику «{role}»":["Uma mensagem sobre a candidatura a ",["role"]],\
"{places} и ещё {rest, plural, one {# страна} few {# страны} many {# стран} other {# страны}}":[["places"]," e mais ",["rest","plural",{"one":["#"," país"],"other":["#"," países"]}]],\
"{amounts} тыс.":[["amounts"]," mil"],\
"Работодатель открыл текст вакансии не всем соискателям — прочитайте его на площадке.":["O empregador não abriu o texto desta vaga para todos os candidatos. Leia-o na plataforma."],\
"Процента нет: {caption}":["Sem percentual de compatibilidade: ",["caption"]],\
"Совпадение {percent} %, по {total} требованиям":[["percent"],"% de compatibilidade em ",["total"]," requisitos"],\
"Совпадение считается":["Calculando sua compatibilidade"],\
"Не удалось определить язык письма. Выберите его вручную.":["Não foi possível identificar o idioma da carta. Escolha-o manualmente."],\
"Не удалось сохранить снимок письма.":["Não foi possível salvar o registro da carta de apresentação."],\
"Не удалось загрузить пути.":["Não foi possível carregar os caminhos."],\
"Не удалось подготовить письмо.":["Não foi possível preparar a carta de apresentação."],\
"DOCX повреждён или не является документом Word.":["Este DOCX está danificado ou não é um documento do Word."],\
"В DOCX не найден основной текст документа.":["Este DOCX não tem texto principal."],\
"В DOCX не найден читаемый текст.":["Este DOCX não tem texto legível."],\
"Для этого формата нет текстового извлечения.":["Não é possível extrair texto deste formato."],\
"PDF больше {limit} МБ. Сохраните более компактную копию.":["Este PDF tem mais de ",["limit"]," MB. Salve uma cópia menor."],\
"В PDF больше 40 страниц. Выберите именно резюме.":["Este PDF tem mais de 40 páginas. Escolha o currículo em si."],\
"В PDF слишком мало читаемого текста. Используйте PDF с текстовым слоем или запасной ввод.":["Este PDF tem pouco texto legível. Use um PDF com texto selecionável ou digite à mão."],\
"Выберите PDF-файл.":["Escolha um arquivo PDF."],\
"Исходный файл не был принят как полное резюме.":["O arquivo original não foi aceito como um currículo completo."],\
"с нераспознанным содержимым":["com conteúdo não reconhecido"],\
"Структуру PDF не удалось надёжно прочитать. Нужен другой файл или ручная проверка.":["Não foi possível ler com segurança a estrutura deste PDF. Use outro arquivo ou confira à mão."],\
"Частичный текст не был принят как полное резюме.":["O texto parcial não foi aceito como um currículo completo."],\
"Часть PDF читается, но для страниц {pageList} нужен OCR. ":["Parte deste PDF é legível, mas as páginas ",["pageList"]," precisam de OCR. "],\
"Это скан: нужен OCR для страниц {pageList}. ":["Isto é um escaneamento: as páginas ",["pageList"]," precisam de OCR. "],\
"Выберите файл PDF или DOCX.":["Escolha um arquivo PDF ou DOCX."],\
"Файл больше 10 МБ. Выберите файл меньшего размера.":["Este arquivo tem mais de 10 MB. Escolha um menor."]\
}')as Messages;
