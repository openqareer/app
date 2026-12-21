import React from 'react';
import { Eye, EyeSlash, X } from '@phosphor-icons/react';
import { t } from '../../../shared/i18n/t';
import { fullSalary, type LandingFeedRow } from '../../../shared/landingStats';
import type { AuthUser } from '../coach/coachApi';
import {
  LegalConsentField,
  PersonalDataConsentField,
  signedInHandler,
  useLoginForm,
  useSignupForm,
} from './AuthPages';
import { TwoFactorLoginStep } from './TwoFactorLoginStep';
import './auth.css';
import './matchDialog.css';

/** B887: the sign-in window over the landing; the vacancy on the left, the form on the right. */
export interface MatchDialogProps {
  readonly job: LandingFeedRow;
  /** The button that opened the window; focus returns to it on close. */
  readonly opener: HTMLElement | null;
  readonly onClose: () => void;
  readonly onNavigate: (path: string) => void;
  readonly onSessionChange?: (session: AuthUser | null) => void;
}

type Mode = 'register' | 'login';

interface PaneProps extends Pick<MatchDialogProps, 'job' | 'onNavigate' | 'onSessionChange'> {
  readonly onMode: (mode: Mode) => void;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';

function Field({
  id,
  label,
  error,
  action,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly action?: React.ReactNode;
  readonly children: React.ReactNode;
}) {
  return (
    <div className={error ? 'mq-f bad' : 'mq-f'}>
      <div className="h">
        <label htmlFor={id}>{label}</label>
        {action}
      </div>
      <div className="in">{children}</div>
      {error ? (
        <p className="e" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  disabled,
  invalid,
}: {
  readonly id: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly autoComplete: string;
  readonly disabled: boolean;
  readonly invalid: boolean;
}) {
  const [shown, setShown] = React.useState(false);
  const label = shown ? t('Скрыть пароль') : t('Показать пароль');
  return (
    <>
      <input
        id={id}
        name="password"
        type={shown ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={t('Минимум 8 символов')}
        value={value}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="eye"
        aria-label={label}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        {shown ? <EyeSlash size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </>
  );
}

function Alt({
  question,
  action,
  onClick,
}: {
  readonly question: string;
  readonly action: string;
  readonly onClick: () => void;
}) {
  return (
    <div className="mq-alt">
      <span>{question}</span>
      <button type="button" className="lk" onClick={onClick}>
        {action}
      </button>
    </div>
  );
}

type SignupForm = ReturnType<typeof useSignupForm>;

function SignupFields({ form }: { readonly form: SignupForm }) {
  return (
    <>
      <Field id="mq-email" label="Email" error={form.fieldErrors.email}>
        <input
          id="mq-email"
          name="email"
          type="text"
          inputMode="email"
          autoComplete="email"
          placeholder="candidate@example.com"
          value={form.email}
          disabled={form.busy}
          aria-invalid={form.fieldErrors.email ? true : undefined}
          aria-describedby={form.fieldErrors.email ? 'mq-email-error' : undefined}
          onChange={(event) => form.setEmail(event.target.value)}
        />
      </Field>
      <Field id="mq-password" label={t('Пароль')} error={form.fieldErrors.password}>
        <PasswordInput
          id="mq-password"
          value={form.password}
          onChange={form.setPassword}
          autoComplete="new-password"
          disabled={form.busy}
          invalid={Boolean(form.fieldErrors.password)}
        />
      </Field>
      <PersonalDataConsentField
        accepted={form.consentAccepted}
        disabled={form.busy}
        error={form.fieldErrors.personalDataConsent}
        onChange={form.setConsentAccepted}
      />
      <LegalConsentField
        accepted={form.legalAccepted}
        disabled={form.busy}
        error={form.fieldErrors.legalConsent}
        onChange={form.setLegalAccepted}
      />
    </>
  );
}

function SignupPane({ job, onMode, onNavigate, onSessionChange }: PaneProps) {
  const form = useSignupForm({ onNavigate, onSessionChange, nextPath: job.href });
  return (
    <form className="mq-form" noValidate onSubmit={form.handleSubmit}>
      <h2 id="mq-h">{t('Узнайте свой процент')}</h2>
      <p className="sub">{t('Создайте аккаунт и загрузите резюме. Это бесплатно.')}</p>
      <SignupFields form={form} />
      <GlobalError text={form.error} />
      <button type="submit" className="mq-go" disabled={form.busy}>
        {form.busy ? t('Создаём...') : t('Создать аккаунт')}
      </button>
      <Alt question={t('Уже есть аккаунт?')} action={t('Войти')} onClick={() => onMode('login')} />
    </form>
  );
}

type LoginForm = ReturnType<typeof useLoginForm>;

function LoginFields({
  form,
  onForgot,
}: {
  readonly form: LoginForm;
  readonly onForgot: () => void;
}) {
  return (
    <>
      <Field id="mq-login" label={t('Email или логин')} error={form.fieldErrors.username}>
        <input
          id="mq-login"
          name="username"
          type="text"
          inputMode="email"
          autoComplete="username webauthn"
          placeholder="candidate@example.com"
          value={form.identifier}
          disabled={form.busy}
          aria-invalid={form.fieldErrors.username ? true : undefined}
          aria-describedby={form.fieldErrors.username ? 'mq-login-error' : undefined}
          onChange={(event) => form.setIdentifier(event.target.value)}
        />
      </Field>
      <Field
        id="mq-login-password"
        label={t('Пароль')}
        error={form.fieldErrors.password}
        action={
          <button type="button" className="lk" onClick={onForgot}>
            {t('Забыли пароль?')}
          </button>
        }
      >
        <PasswordInput
          id="mq-login-password"
          value={form.password}
          onChange={form.setPassword}
          autoComplete="current-password"
          disabled={form.busy}
          invalid={Boolean(form.fieldErrors.password)}
        />
      </Field>
    </>
  );
}

function GlobalError({ text }: { readonly text: string | null | undefined }) {
  return text ? (
    <p className="e is-global" role="alert">
      {text}
    </p>
  ) : null;
}

function LoginPane({ job, onMode, onNavigate, onSessionChange }: PaneProps) {
  const [challenge, setChallenge] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const onSignedIn = signedInHandler({ onNavigate, onSessionChange, nextPath: job.href });
  const form = useLoginForm({
    onSignedIn,
    onTwoFactor: (next) => {
      setNotice(null);
      setChallenge(next);
    },
  });
  const heading = <h2 id="mq-h">{t('Войдите, чтобы узнать процент')}</h2>;
  if (challenge) {
    const restart = (text: string) => {
      setChallenge(null);
      setNotice(text);
    };
    return (
      <div className="mq-form">
        {heading}
        <TwoFactorLoginStep challenge={challenge} onSignedIn={onSignedIn} onRestart={restart} />
      </div>
    );
  }
  return (
    <form className="mq-form" noValidate onSubmit={form.handleSubmit}>
      {heading}
      <p className="sub">
        {t('Если резюме уже в профиле, сразу покажем совпадение с этой вакансией.')}
      </p>
      <GlobalError text={notice} />
      <LoginFields form={form} onForgot={() => onNavigate('/reset-password')} />
      <GlobalError text={form.error} />
      <button type="submit" className="mq-go" disabled={form.busy}>
        {form.busy ? t('Входим...') : t('Войти')}
      </button>
      <Alt
        question={t('Ещё нет аккаунта?')}
        action={t('Зарегистрироваться')}
        onClick={() => onMode('register')}
      />
    </form>
  );
}

/** Escape closes, Tab stays inside, the page behind does not scroll, focus goes back (WCAG 2.4.3). */
function useDialogFocus(
  box: React.RefObject<HTMLDivElement | null>,
  opener: HTMLElement | null,
  onClose: () => void,
) {
  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.add('mq-lock');
    box.current?.querySelector<HTMLElement>('.mq-form input')?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !box.current) return;
      const items = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      root.classList.remove('mq-lock');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [box, opener, onClose]);
}

function JobPane({ job }: { readonly job: LandingFeedRow }) {
  return (
    <div className="mq-job">
      <b>{job.title}</b>
      <span className="m">{job.meta}</span>
      <span className="s">{fullSalary(job.salary)}</span>
      <div className="mq-big">
        {t('Вы подходите на')}
        <span aria-hidden="true">
          <i>?</i>%
        </span>
      </div>
      <p className="w">{t('Покажем, что из вашего опыта уже подходит, а чего не хватает.')}</p>
    </div>
  );
}

export default function MatchDialog({
  job,
  opener,
  onClose,
  onNavigate,
  onSessionChange,
}: MatchDialogProps) {
  const [mode, setMode] = React.useState<Mode>('register');
  const box = React.useRef<HTMLDivElement>(null);
  useDialogFocus(box, opener, onClose);
  const pane = { job, onMode: setMode, onNavigate, onSessionChange };
  return (
    <div className="mq-back">
      <div className="mq-dlg" role="dialog" aria-modal="true" aria-labelledby="mq-h" ref={box}>
        <button type="button" className="mq-x" aria-label={t('Закрыть')} onClick={onClose}>
          <X size={20} weight="bold" aria-hidden="true" />
        </button>
        <JobPane job={job} />
        {mode === 'register' ? <SignupPane {...pane} /> : <LoginPane {...pane} />}
      </div>
    </div>
  );
}
