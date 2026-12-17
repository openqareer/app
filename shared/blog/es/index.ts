import type { LocalizedGuide } from '../../guides/localized';
import { ES_CURRICULUM_ATS } from './curriculumAts';
import { ES_PRETENSIONES_SALARIALES } from './pretensionesSalariales';
import { ES_NO_ME_LLAMAN } from './noMeLlaman';

/** B885: served with noindex until the language is open. */
export const ES_POSTS: readonly LocalizedGuide[] = [
  ES_CURRICULUM_ATS,
  ES_PRETENSIONES_SALARIALES,
  ES_NO_ME_LLAMAN,
];
