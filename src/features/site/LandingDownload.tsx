import React from 'react';
import { AppleLogo, WindowsLogo } from '@phosphor-icons/react';
import { AppVersionNote, DESKTOP_DOWNLOAD_PATH, WINDOWS_DOWNLOAD_PATH } from './DesktopDownload';

/** B888: the «Скачать» block between the questions and the blog. */
export function LandingDownload({ appVersion }: { readonly appVersion: string | null }) {
  return (
    <section className="scr sh0" id="download" aria-labelledby="download-heading">
      <div className="wrap">
        <div className="dl">
          <div>
            <span className="label">Скачать</span>
            <h2 id="download-heading">Приложение для Windows и Mac</h2>
            <p>
              В приложении: подключение hh.ru и LinkedIn, отклики, посты и комментарии в LinkedIn
            </p>
          </div>
          <div>
            <div className="bt">
              <a className="macbadge" href={WINDOWS_DOWNLOAD_PATH} download>
                <WindowsLogo className="apl" weight="fill" aria-hidden="true" />
                <span>
                  <small>Скачать для</small>Windows
                </span>
              </a>
              <a className="macbadge" href={DESKTOP_DOWNLOAD_PATH} download>
                <AppleLogo className="apl" weight="fill" aria-hidden="true" />
                <span>
                  <small>Скачать для</small>Mac
                </span>
              </a>
            </div>
            <AppVersionNote version={appVersion} />
          </div>
        </div>
      </div>
    </section>
  );
}
