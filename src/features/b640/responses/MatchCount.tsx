import { useEffect, useState } from 'react';
import { t } from '../../../../shared/i18n/t';
import { countAutomationMatches } from '../../automation/automationApi';
import type { AutomationPlatform } from './model/automationView';

const PAUSE_MS = 500;

interface MatchCountProps {
  readonly roles: readonly string[];
  readonly platforms: readonly AutomationPlatform[];
}

/** B1012: сколько вакансий подходит под выбранные роли и площадки; счёт не вышел — строка пустая. */
export function MatchCount({ roles, platforms }: MatchCountProps) {
  const key = JSON.stringify({ roles, platforms });
  const [found, setFound] = useState<{ readonly key: string; readonly count: number } | null>(null);
  const isReady = roles.length > 0 && platforms.length > 0;

  useEffect(() => {
    if (!isReady) return undefined;
    let live = true;
    const timer = setTimeout(() => {
      countAutomationMatches(JSON.parse(key) as MatchCountProps)
        .then((count) => live && setFound({ key, count }))
        .catch(() => live && setFound(null));
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, isReady]);

  return (
    <p className="au3-match" role="status">
      {isReady && found?.key === key
        ? t(
            '{count, plural, one {Под правило подходит # вакансия} few {Под правило подходят # вакансии} many {Под правило подходит # вакансий} other {Под правило подходит # вакансии}}',
            { count: found.count },
          )
        : null}
    </p>
  );
}
