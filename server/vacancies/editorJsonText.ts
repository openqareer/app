/**
 * B891: Jobspage отдаёт описание как JSON редактора Draft.js. Здесь он становится обычным текстом:
 * абзацы через пустую строку, списки с «•» и по номерам. Обрезанная выжимка читается по целым
 * блокам.
 */
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

interface EditorBlock {
  readonly text: string;
  readonly type: string;
}

const PREFIX = '{"blocks":[{';

export const isEditorJson = (value: string | undefined): boolean =>
  value?.trimStart().startsWith(PREFIX) === true;
const CUT_BLOCK = /"text":("(?:[^"\\]|\\.)*")(?:,"type":"([a-z0-9-]+)")?/g;

function wholeBlocks(raw: string): EditorBlock[] | undefined {
  try {
    const { blocks } = JSON.parse(raw) as { blocks?: unknown };
    if (!Array.isArray(blocks)) return undefined;
    return blocks.map((block: Partial<EditorBlock> | null) => ({
      text: typeof block?.text === 'string' ? block.text : '',
      type: typeof block?.type === 'string' ? block.type : '',
    }));
  } catch {
    return undefined;
  }
}

function cutBlocks(raw: string): EditorBlock[] {
  return [...raw.matchAll(CUT_BLOCK)].map((match) => ({
    text: JSON.parse(match[1]!) as string,
    type: match[2] ?? '',
  }));
}

export function editorJsonText(value: string): string | undefined {
  const raw = value.trim();
  if (!raw.startsWith(PREFIX)) return undefined;
  let text = '';
  let previous = '';
  let number = 0;
  for (const block of wholeBlocks(raw) ?? cutBlocks(raw)) {
    const line = block.text.trim();
    const list = block.type.endsWith('list-item') ? block.type : '';
    number = list === 'ordered-list-item' && previous === list ? number + 1 : 1;
    if (line) {
      const mark = list === 'ordered-list-item' ? `${number}. ` : list ? '• ' : '';
      const gap = list && previous === list ? '\n' : '\n\n';
      text += `${text ? gap : ''}${mark}${line}`;
    }
    previous = line ? list : '';
  }
  return text || undefined;
}

/** Запись площадки с обычным текстом вместо JSON редактора. */
export function withEditorText(vacancy: UnifiedVacancy): UnifiedVacancy {
  const { description, fullDescription } = vacancy;
  if (!isEditorJson(description) && !isEditorJson(fullDescription)) return vacancy;
  return {
    ...vacancy,
    description: editorJsonText(description ?? '') ?? description,
    ...(fullDescription
      ? { fullDescription: editorJsonText(fullDescription) ?? fullDescription }
      : {}),
  };
}
