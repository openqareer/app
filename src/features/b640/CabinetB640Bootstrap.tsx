import './bootstrap.css';
import type { CabinetLanguage } from '../../../shared/i18n/language';
import { rememberedLanguage } from '../i18n/interfaceLanguage';
import { readStoredTheme } from './theme';

/** Первый кадр рисуется раньше словаря, поэтому подпись на всех языках стоит здесь. */
const OPENING: Readonly<Record<CabinetLanguage, string>> = {
  ru: 'Открываем кабинет',
  en: 'Opening your account',
  de: 'Ihr Konto wird geöffnet',
  es: 'Abriendo tu cuenta',
  'pt-BR': 'Abrindo sua conta',
  fr: 'Ouverture de votre compte',
};

/**
 * B649: нейтральный первый кадр для аккаунта, которому на этом устройстве уже
 * открывался новый кабинет. Показывается, пока сервер не ответил о сессии, и
 * пока грузится корень: прежняя оболочка при этом не рисуется и не загружается.
 */
export function CabinetB640Bootstrap() {
  return (
    <div
      className="b640-boot"
      data-testid="cabinet-b640-boot"
      data-theme={readStoredTheme()}
      role="status"
      aria-busy="true"
      aria-label={OPENING[rememberedLanguage()]}
    />
  );
}
