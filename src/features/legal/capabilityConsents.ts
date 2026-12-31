import { t } from '../../../shared/i18n/t';

/**
 * Юридические согласия кандидата на возможности профиля (B263).
 *
 * Согласие требуется только на действия, непосредственно касающиеся
 * самого кандидата:
 * - profile_activity: фоновая активность в подключённом профиле
 * - digital_footprint: аудит открытого профессионального следа
 * - actions_on_behalf: действия от имени кандидата (отклики и поднятие резюме)
 * - connection_referrals: показывать знакомых кандидата у вакансии и компании
 * - intro_broker: кандидат готов быть посредником в чужом знакомстве
 * - employer_replies: отвечать на вопросы работодателя о контактах, опыте и языках (B947)
 *
 * Тексты согласий утверждены владельцем 19.10.2026;
 * actions_on_behalf-v1.1 — 25.11.2026 (B787), v1.2 — отправка без нажатия и галочка в форме
 * работодателя по решению владельца 23.12.2026 (B922), v1.3 — ещё и галочка о политике
 * конфиденциальности (24.12.2026), v1.4 — все обязательные галочки формы: условия и верность
 * сведений (решение владельца 31.12.2026, B1012). У connection_referrals и intro_broker
 * текст — строка утверждённого макета account.html.
 */

export const CAPABILITY_CONSENTS_APPROVED = true;

export const CANDIDATE_CAPABILITIES = [
  'profile_activity',
  'digital_footprint',
  'actions_on_behalf',
  'connection_referrals',
  'intro_broker',
  'employer_replies',
] as const;

export type CandidateCapability = (typeof CANDIDATE_CAPABILITIES)[number];

/**
 * C9: эти две вещи работали до появления согласий, поэтому без записи они включены.
 * Выключает только явный отзыв; его строку чистка по сроку не удаляет.
 */
export const DEFAULT_ON_CAPABILITIES: readonly CandidateCapability[] = [
  'connection_referrals',
  'intro_broker',
];

export function isCandidateCapability(value: string): value is CandidateCapability {
  return (CANDIDATE_CAPABILITIES as readonly string[]).includes(value);
}

export const CAPABILITY_CONSENT_CURRENT_VERSION: Record<CandidateCapability, string> = {
  profile_activity: 'profile_activity-v1.0',
  digital_footprint: 'digital_footprint-v1.2',
  actions_on_behalf: 'actions_on_behalf-v1.4',
  connection_referrals: 'connection_referrals-v1.0',
  intro_broker: 'intro_broker-v1.0',
  employer_replies: 'employer_replies-v1.0',
};

/** Поручения принимать обязательные условия формы и подтверждать, что сведения верны (B1012). */
export const TERMS_MANDATES: readonly string[] = ['actions_on_behalf-v1.4'];

/** Поручения, которые называют согласие с политикой конфиденциальности работодателя. */
export const POLICY_MANDATES: readonly string[] = [...TERMS_MANDATES, 'actions_on_behalf-v1.3'];

/** Поручения, разрешившие отправку без нажатия на каждую вакансию: v1.2 действует и дальше. */
export const AUTO_APPLY_MANDATES: readonly string[] = [
  ...POLICY_MANDATES,
  'actions_on_behalf-v1.2',
];

/**
 * Поручения, по которым уходит отклик после нажатия кандидата, от нового к старому. Установленное
 * раньше приложение знает только прежние; отправку без нажатия v1.1 не разрешает.
 */
export const MANUAL_APPLY_MANDATES: readonly string[] = [
  ...AUTO_APPLY_MANDATES,
  'actions_on_behalf-v1.1',
];

/**
 * Поручение, которое разрешает больше остальных. Раньше установленное приложение знает только
 * прежние версии: принятая в нём не отменяет более новую, и действуют обе.
 */
export function strongestConsent<T extends { readonly versionId: string }>(
  accepted: readonly T[],
): T | undefined {
  const rank = ({ versionId }: T) => {
    const index = MANUAL_APPLY_MANDATES.indexOf(versionId);
    return index < 0 ? MANUAL_APPLY_MANDATES.length : index;
  };
  return accepted.reduce<T | undefined>(
    (best, item) => (best && rank(best) < rank(item) ? best : item),
    undefined,
  );
}

export interface CapabilityConsentDocument {
  readonly capability: CandidateCapability;
  readonly versionId: string;
  readonly title: string;
  readonly items: readonly string[];
}

export const CAPABILITY_CONSENT_DOCUMENTS: Record<CandidateCapability, CapabilityConsentDocument> =
  {
    profile_activity: {
      capability: 'profile_activity',
      versionId: 'profile_activity-v1.0',
      title: t('Фоновая активность в подключённом профиле'),
      items: [
        t('Платформа периодически проверяет актуальность данных вашего профиля в подключённой профессиональной сети по согласованному рабочему графику.'),
        t('Платформа не публикует записи, не отправляет сообщения и не направляет заявки в контакты от вашего имени без вашего прямого подтверждения.'),
        t('Учётные данные и сессионные параметры хранятся в зашифрованном виде и никогда не передаются третьим лицам.'),
        t('Вы можете в любой момент отозвать это согласие в настройках профиля, что немедленно остановит любую фоновую активность.'),
      ],
    },
    digital_footprint: {
      capability: 'digital_footprint',
      versionId: 'digital_footprint-v1.2',
      title: t('Аудит открытого профессионального следа'),
      items: [
        t('Ищем открытые упоминания о вас: профили, публикации и выступления по имени, компаниям и городу. Что искать, вы выбираете до запуска. Так вы увидите то, что найдёт рекрутер, раньше него.'),
        t('Проверяем, попадала ли ваша почта в известные утечки данных, чтобы вы успели сменить пароли. Полный адрес и пароль при этом никуда не передаются.'),
        t('Смотрим старые сохранённые версии выбранных вами страниц: в них остаётся то, что вы уже удалили или исправили.'),
        t('Мы только читаем открытые страницы: не входим в ваши аккаунты, ничего не публикуем и не просим пароли, телефон или паспортные данные. По фото из профиля в интернете не ищем.'),
        t('Находки видите только вы, работодателям они не передаются без отдельного согласия. Согласие можно отозвать: проверка остановится, сохранённые находки удалятся.'),
      ],
    },
    actions_on_behalf: {
      capability: 'actions_on_behalf',
      versionId: 'actions_on_behalf-v1.4',
      title: t('Действия от имени кандидата'),
      items: [
        t('Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.'),
        t('Поручаю от моего имени ставить в форме отклика обязательные галочки: согласие на обработку моих данных, согласие с политикой конфиденциальности, правилами и условиями сайта, подтверждение, что сведения в отклике верны, и ставить моё имя как подпись под ними.'),
        t('Верность сведений подтверждается, только если ответы взяты из моего профиля или даны мной, а письмо составлено по моему профилю.'),
        t('На вопросы о проверке биографии, праве на работу, возрасте и других личных обязательствах сервис отвечает по моим сохранённым ответам.'),
        t('Согласия на рассылки, рекламу и передачу данных для чужой рекламы за меня не даются. Текст каждой отмеченной галочки сохраняется и доступен мне. Поручение можно отозвать в любой момент.'),
      ],
    },
    connection_referrals: {
      capability: 'connection_referrals',
      versionId: 'connection_referrals-v1.0',
      title: t('Связи для рекомендаций'),
      items: [t('Показывать знакомого у вакансии и в «Хочу в компанию»')],
    },
    intro_broker: {
      capability: 'intro_broker',
      versionId: 'intro_broker-v1.0',
      title: t('Посредник для других кандидатов'),
      items: [t('Каждую просьбу о знакомстве вы подтверждаете сами')],
    },
    employer_replies: {
      capability: 'employer_replies',
      versionId: 'employer_replies-v1.0',
      title: t('Отвечать работодателям'),
      items: [
        t('Поручаю приложению самому отвечать на вопросы работодателя в чате по моему отклику, если точный ответ есть в моём профиле: контакты, годы опыта, уровень языка.'),
        t('О деньгах, городе, переезде, гражданстве и праве на работу приложение всегда сначала спрашивает меня. Так же оно поступает со всем, чего в профиле нет, и ничего не придумывает.'),
        t('Соглашаться на встречи, предложения и условия за меня оно не может. Все отправленные ответы я вижу в отклике.'),
      ],
    },
  };

/** Прежние тексты: кандидат видит ту версию, которую принял. */
const CAPABILITY_CONSENT_HISTORY: readonly CapabilityConsentDocument[] = [
  {
    capability: 'actions_on_behalf',
    versionId: 'actions_on_behalf-v1.3',
    title: t('Действия от имени кандидата'),
    items: [
      t('Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.'),
      t('Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и согласие с политикой конфиденциальности работодателя и ставить такие обязательные галочки в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.'),
    ],
  },
  {
    capability: 'actions_on_behalf',
    versionId: 'actions_on_behalf-v1.2',
    title: t('Действия от имени кандидата'),
    items: [
      t('Поручаю OpenQareer направлять от моего имени отклики на hh, LinkedIn и сайтах работодателей: по моей команде, а когда включены автоотклики — по заданным мной правилам, без моего нажатия на каждую вакансию.'),
      t('Поручаю от моего имени подтверждать согласие на обработку моих данных для рассмотрения отклика и ставить такую обязательную галочку в форме работодателя. Согласия на рассылки, рекламу и передачу данных третьим лицам за меня не даются. Текст согласия сохраняется и доступен мне.'),
    ],
  },
  {
    capability: 'actions_on_behalf',
    versionId: 'actions_on_behalf-v1.1',
    title: t('Действия от имени кандидата'),
    items: [
      t('Поручаю OpenQareer по моей команде направлять отклик выбранному работодателю и от моего имени подтверждать согласие на обработку моих данных для рассмотрения этого отклика на hh, LinkedIn и сайте работодателя; текст сохраняется и доступен мне.'),
    ],
  },
  {
    capability: 'actions_on_behalf',
    versionId: 'actions_on_behalf-v1.0',
    title: t('Действия от имени кандидата'),
    items: [
      t('Платформа помогает направлять согласованные отклики на выбранные вами вакансии и обновлять дату актуальности резюме на карьерных площадках.'),
      t('Ни один отклик не направляется работодателю автоматически без вашего предварительного выбора вакансии и одобрения текста.'),
      t('Платформа действует строго в рамках предоставленных полномочий и фиксирует каждое совершённое действие в журнале событий.'),
      t('Вы можете в любой момент отозвать согласие, что немедленно прекратит любые действия платформы от вашего имени.'),
    ],
  },
];

/** Действует прежняя редакция; неизвестная (новее этой страницы) прежней не считается. */
export function isOlderConsent(capability: CandidateCapability, versionId: string): boolean {
  return CAPABILITY_CONSENT_HISTORY.some(
    (item) => item.capability === capability && item.versionId === versionId,
  );
}

/** Поручение дано, но прежнее: отправку без нажатия оно не разрешает (B965). */
export function isAutoMandateOutdated(versionId: string | undefined): boolean {
  if (versionId === undefined || AUTO_APPLY_MANDATES.includes(versionId)) return false;
  return isOlderConsent('actions_on_behalf', versionId);
}

/** Поручение разрешает автоотклики, но условия форм не называет: новую редакцию предлагают один раз. */
export function lacksTermsMandate(versionId: string | undefined): boolean {
  return versionId !== undefined && AUTO_APPLY_MANDATES.includes(versionId) && !TERMS_MANDATES.includes(versionId);
}

/** Текст принятой версии; неизвестная версия показывается действующим текстом. */
export function capabilityConsentDocument(
  capability: CandidateCapability,
  versionId: string | undefined,
): CapabilityConsentDocument {
  return (
    CAPABILITY_CONSENT_HISTORY.find(
      (item) => item.capability === capability && item.versionId === versionId,
    ) ?? CAPABILITY_CONSENT_DOCUMENTS[capability]
  );
}
