import { INTERFACE_LANGUAGE_NAMES, type InterfaceLanguage } from '../../../../shared/i18n/language';

interface LanguageListProps<T extends InterfaceLanguage> {
  readonly labelId: string;
  readonly languages: readonly T[];
  readonly value: T;
  readonly onChoose: (language: T) => void;
}

/**
 * B845: языки на них самих. Кнопки, а не радио или список: выбор перезагружает страницу, а у тех
 * он случается уже от стрелки на клавиатуре (WCAG 3.2.2).
 */
export function LanguageList<T extends InterfaceLanguage>(props: LanguageListProps<T>) {
  return (
    <div className="chips apx-langs" role="group" aria-labelledby={props.labelId}>
      {props.languages.map((language) => (
        <button
          key={language}
          className="chip"
          type="button"
          lang={language}
          aria-pressed={language === props.value}
          onClick={() => {
            if (language !== props.value) props.onChoose(language);
          }}
        >
          {INTERFACE_LANGUAGE_NAMES[language]}
        </button>
      ))}
    </div>
  );
}
