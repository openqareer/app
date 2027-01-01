import type { FormAnswerKey } from '../../../../../shared/formAnswers';
import type { MandatedLabel } from './atsMandatedLabel';
import type { NumberLimits } from '../../../../../shared/questionnaireNumber';

/** B787: форма работодателя, как её прочитало настольное приложение (src-tauri/src/ats_form.js). */
export type AtsFieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  /** Ползунок: значение — число. */
  | 'range'
  | 'date'
  | 'password'
  | 'select'
  | 'combobox'
  | 'radio'
  | 'checkbox'
  /** Несколько галочек одного вопроса; значение — варианты через перевод строки. */
  | 'checkbox_group'
  | 'file';

export interface AtsOption {
  readonly value: string;
  readonly label: string;
}

export interface AtsField {
  readonly key: string;
  /** Имена элементов и атрибутов вокруг поля, у которого не нашлось подписи: для журнала. */
  readonly around?: readonly string[];
  readonly label: string;
  readonly kind: AtsFieldKind;
  readonly role: string | null;
  readonly required: boolean;
  /** Подсказка разметки (given-name, email, tel): не зависит от языка подписи. */
  readonly autocomplete?: string | null;
  /** Подсказка в пустом поле: по ней виден формат даты. */
  readonly placeholder?: string | null;
  readonly options: readonly AtsOption[];
  readonly accept: string | null;
  /** Границы числа у `number` и `range`. */
  readonly limits?: NumberLimits | null;
  /** Ссылка из подписи галочки: обычно политика работодателя. */
  readonly link: string | null;
  /** У галочки ссылки на разные страницы. */
  readonly manyLinks?: boolean;
  /** Все ссылки у галочки: другие обязательства ищутся в каждой. */
  readonly links?: readonly string[];
  /** Ссылки самой галочки с названиями: их кандидат открывает из анкеты. */
  readonly anchors?: readonly { readonly url: string; readonly text: string }[];
  /** Рядом с галочкой есть текст, не вошедший в подпись: за кандидата её не ставят. */
  readonly unread?: boolean;
  /** Галочка говорит об обработке данных самим работодателем этой вакансии и называет его. */
  readonly namesEmployer?: true;
  /** Галочка только о политике конфиденциальности, и поручение кандидата её называет. */
  readonly isPolicyMandated?: true;
  /** B1012: обязательная галочка из названных в поручении v1.4: правила, данные, верность сведений. */
  readonly mandated?: MandatedLabel;
  /** B1012: сюда ставится имя кандидата как подпись под «сведения верны». */
  readonly signs?: true;
  /** B1012: ответ, который кандидат дал один раз в «Настроить». */
  readonly saved?: 'yes' | 'no';
  /** Чего кандидат в «Настроить» ещё не сказал: отклик ждёт этих ответов. */
  readonly waitsFor?: readonly FormAnswerKey[];
  /** Рядом или на следующих страницах уходит письмо: верность сведений без кандидата не подтверждается. */
  readonly isBesideLetter?: true;
  /** Номер вопроса на самой доске (Teamtailor): тот же, что на её открытой странице. */
  readonly question?: string | null;
}

export type AtsFormState =
  | 'ready'
  | 'account_required'
  | 'form_missing'
  /** Площадка сама ответила, что вакансии больше нет. */
  | 'vacancy_closed'
  | 'captcha'
  | 'off_target'
  | 'unreadable';

export interface AtsFormReport {
  readonly state: AtsFormState;
  readonly adapter: string;
  readonly host: string;
  readonly form: {
    readonly fields?: readonly AtsField[];
    readonly submitLabel?: string;
    /** 'next' — у формы есть следующий шаг: отправка на нём не нажимается. */
    readonly step?: 'next' | 'submit';
    /** Как страницу увидел сам скрипт: для журнала, когда форма не читается. */
    readonly state?: string;
    readonly loaded?: boolean;
    readonly offer?: boolean;
  };
}

export interface AtsFile {
  readonly name: string;
  readonly type: string;
  readonly base64: string;
}

export interface AtsEntry {
  readonly key: string;
  readonly value: string;
  readonly file?: AtsFile;
}

export interface AtsFillReport {
  readonly results: Readonly<Record<string, string>>;
  readonly values: Readonly<Record<string, string>>;
}

export type AtsOutcome =
  | 'confirmed'
  | 'unconfirmed'
  | 'rejected'
  | 'captcha'
  /** Доска прислала кандидату код; без него отклик она не приняла. */
  | 'code'
  | 'not_submitted';

/** Почему кнопка не нажата: закрытый список приложения, текста страницы в нём нет. */
export type AtsReason =
  | 'off_target'
  | 'not_confirmed'
  | 'already_submitted'
  | 'form_not_filled'
  | 'confirmed_values_differ'
  | 'form_changed'
  | 'attempt_unrecorded'
  | 'captcha'
  | 'submit_ambiguous'
  | 'submit_disabled'
  | 'form_missing'
  | 'press_unknown'
  | 'code_wrong'
  | 'code_expired'
  | 'code_missing'
  | 'code_refused';

/** Попытка отправки на диске приложения: переживает перезапуск; `null` в итоге — он не узнан. */
export interface AtsAttempt {
  readonly id: string;
  readonly vacancyId: string;
  readonly entryUrl: string;
  readonly startedAtMs: number;
  readonly consentIds: readonly string[];
  readonly result: 'sent' | 'failed' | 'unconfirmed' | null;
  /** Кандидат подтвердил, что отклик не ушёл: повтор разрешён. */
  readonly releasedAtMs?: number;
  /** Квитанция: где и когда доска подтвердила отклик. */
  readonly confirmation?: AtsConfirmation;
}

export interface AtsConfirmation {
  readonly host: string;
  readonly path: string;
  readonly pressedAtMs: number | null;
}

/** Переход к следующей странице формы; кнопка отправки здесь не нажимается. */
export interface AtsStepReport {
  readonly state: 'moved' | 'invalid' | 'captcha' | 'not_moved';
  readonly reason: string | null;
  readonly invalidKeys: readonly string[];
  readonly form: AtsFormReport | null;
}

/** Квитанция: что нажато, когда и что ответила доска. Значений полей в ней нет. */
export interface AtsReceipt {
  readonly outcome: AtsOutcome;
  readonly reason: AtsReason | null;
  readonly host: string;
  readonly path: string;
  readonly pressedAtMs: number | null;
  readonly fieldKeys: readonly string[];
  readonly invalidKeys: readonly string[];
}
