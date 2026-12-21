import { DESKTOP_DOWNLOAD_PATH, WINDOWS_DOWNLOAD_PATH } from '../../site/DesktopDownload';
import { Icon } from '../kit/Icon';
import { t } from '../../../../shared/i18n/t';

const perks = (platform: 'linkedin' | 'hh'): readonly string[] =>
  platform === 'linkedin'
    ? [t('Оптимизация профиля'), t('Посты и комментарии'), t('Мои связи')]
    : [t('Автоподнятие резюме'), t('Автоотклики'), t('Аналитика резюме')];

/**
 * a10 (LinkedIn) и a10b (hh.ru): на сайте, пока данных площадки из приложения нет.
 */
export function AppWorks({ platform }: { readonly platform: 'linkedin' | 'hh' }) {
  return (
    <section className="lead app-works" aria-labelledby="app-works-t">
      <h2 className="lead-title" id="app-works-t">
        {t('Работает в приложении')}
      </h2>
      <div className="actions">
        <a className="btn is-primary" href={DESKTOP_DOWNLOAD_PATH} download>
          <Icon name="download" />
          {t('Скачать для macOS')}
        </a>
        <a className="btn" href={WINDOWS_DOWNLOAD_PATH} download>
          <Icon name="download" />
          {t('Скачать для Windows')}
        </a>
      </div>
      <h3 className="li-sec-t" id="app-works-perks">
        {t('Что вас ждёт в приложении')}
      </h3>
      <ul className="app-works-list" aria-labelledby="app-works-perks">
        {perks(platform).map((perk) => (
          <li key={perk}>{perk}</li>
        ))}
      </ul>
    </section>
  );
}
