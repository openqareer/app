import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as wasm from '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { sheetFromDocument } from '../../src/features/b640/apply/model/resumeSheet';
import { sampleBuilderResume } from '../../shared/resumeBuilder/samples';
import { renderResumePdf } from '../resumeBuilder/resumePdf';
import { documentForVacancy } from './generalResume';
import { withVacancyResidence } from './letterApprovalResume';
import type { ResumeDocument } from '../domain/resumeStudioTypes';

const doc = (location: string | null) =>
  ({
    contact: { fullName: 'A', email: null, phone: null, location, links: [] },
  }) as unknown as ResumeDocument;

describe('B641: город в резюме под вакансию', () => {
  it('тот же город — остаётся, другой или удалёнка — убирается', () => {
    const same = withVacancyResidence(
      { document: doc('Москва') },
      { canonicalLocation: 'Москва', isRemote: false },
    );
    expect(same.document.contact.location).toBe('Москва');
    const other = withVacancyResidence(
      { document: doc('Москва') },
      { canonicalLocation: 'Dubai', isRemote: false },
    );
    expect(other.document.contact.location).toBeNull();
    const remote = withVacancyResidence(
      { document: doc('Москва') },
      { canonicalLocation: 'Москва', isRemote: true },
    );
    expect(remote.document.contact.location).toBeNull();
  });
});

describe('B946: в резюме под вакансию нет строки о Дубае, удалёнке и переезде', () => {
  beforeAll(() => {
    const engine = createRequire(import.meta.url).resolve(
      '@firecrawl/pdf-inspector-wasm/pdf_inspector_wasm_bg.wasm',
    );
    wasm.initSync({ module: readFileSync(engine) });
  });
  const about = (text: string) =>
    documentForVacancy(
      { ...doc('Дубай'), about: text, experience: [], skills: [] } as unknown as ResumeDocument,
      { location: 'Riyadh', isRemote: false },
    );

  it.each([
    [
      'как в профиле',
      'I build IT teams.\n📍 Dubai-based | Available for Global Remote & Executive Relocation.',
      'I build IT teams.',
    ],
    [
      'в переводе',
      'Строю ИТ-команды. Нахожусь в Дубае, готов к удалённой работе по всему миру и релокации.',
      'Строю ИТ-команды.',
    ],
  ])('на экране и в PDF: %s', async (_name, text, kept) => {
    const document = about(text);
    expect(document.about).toBe(kept);
    const shown = sheetFromDocument({ ...document, education: [], languages: [] } as never).about;
    expect(shown).toBe(kept);
    const bytes = await renderResumePdf({ ...sampleBuilderResume('en'), about: shown }, 'strict');
    const read = wasm.processPdf(new Uint8Array(bytes), {
      profile: 'compact',
      includePageMarkers: false,
      includeImages: false,
    }) as { markdown: string };
    expect(read.markdown).toContain(kept);
    expect(read.markdown).not.toMatch(/Dubai|Дуба|Relocation|релокац|Global Remote|удал/iu);
  });
});
