import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { SearchConditionsDraft } from '../../career-map/careerScreenTypes';
import type { B640Node } from '../routes';
import { useScreenChrome } from '../shell/ShellContext';
import { useLoad } from '../today/useLoad';
import { pageAttrs } from './careerPaths';
import { ConditionsForm } from './ConditionsForm';
import { ConditionsError, ConditionsLoading } from './ConditionsStates';
import { useNarrowScreen } from './useNarrowScreen';
import { loadConditions, saveConditions, type ConditionsData } from './conditionsApi';
import type { ConditionField } from './conditionsModel';

const STATE = 'c10';
/** Макет c10 — страница настроек 640 по центру (`data-template="settings"`), а не шаблон объекта «Ролей». */
const SETTINGS_PAGE = { rootData: { template: 'settings' } } as const;
/** На 390 шапка называет сам экран, а не раздел. */
const MOBILE_PAGE = {
  title: t('Условия поиска'),
  rootData: { ...SETTINGS_PAGE.rootData, mtight: '1' },
} as const;
type SaveState = 'idle' | 'busy' | 'error';

interface Saved {
  readonly field: ConditionField;
  readonly before: SearchConditionsDraft;
}

function useConditionsEdit(initial: ConditionsData) {
  const [data, setData] = useState(initial);
  const [editing, setEditing] = useState<ConditionField | null>(null);
  const [state, setState] = useState<SaveState>('idle');
  const [saved, setSaved] = useState<Saved | null>(null);
  const [undo, setUndo] = useState<'idle' | 'busy' | 'error'>('idle');

  const save = async (next: SearchConditionsDraft, field: ConditionField | null = editing) => {
    if (!field) return;
    setState('busy');
    setUndo('idle');
    try {
      const before = data.conditions;
      setData(await saveConditions(data, next));
      setSaved({ field, before });
      setEditing(null);
      setState('idle');
    } catch {
      setState('error');
    }
  };

  const revert = async () => {
    if (!saved || undo === 'busy') return;
    setUndo('busy');
    try {
      setData(await saveConditions(data, saved.before));
      setSaved(null);
      setReverted((count) => count + 1);
      setUndo('idle');
    } catch {
      setUndo('error');
    }
  };

  /** Число отмен: форма 390 перечитывает вернувшиеся значения. */
  const [reverted, setReverted] = useState(0);
  const open = (field: ConditionField | null) => {
    setEditing(field);
    setState('idle');
    setSaved(null);
    setUndo('idle');
  };

  return { data, editing, state, saved, undo, reverted, save, revert, open };
}

function ConditionsList({ initial }: { readonly initial: ConditionsData }) {
  const edit = useConditionsEdit(initial);
  return (
    <ConditionsForm
      key={edit.reverted}
      value={edit.data.conditions}
      busy={edit.state === 'busy' || edit.undo === 'busy'}
      failed={edit.state === 'error'}
      undoFailed={edit.undo === 'error'}
      saved={Boolean(edit.saved) && edit.undo === 'idle' && edit.state === 'idle'}
      onSave={(next) => void edit.save(next, 'geo')}
      onUndo={() => void edit.revert()}
    />
  );
}

/** C10 «Условия поиска»: состояние страницы «Карьера», каждое условие правится на месте. */
export function ConditionsScreen({ node }: { readonly node: B640Node }) {
  const narrow = useNarrowScreen();
  useScreenChrome(narrow ? MOBILE_PAGE : SETTINGS_PAGE);
  const load = useLoad(loadConditions);
  return (
    <div className="page two" {...pageAttrs(node, STATE)}>
      <div className="col">
        {load.state === 'loading' ? (
          <ConditionsLoading />
        ) : load.state === 'error' ? (
          <ConditionsError text={t('Не удалось загрузить условия поиска.')} onRetry={load.retry} />
        ) : (
          <ConditionsList initial={load.data} />
        )}
      </div>
    </div>
  );
}
