import type { LocalizedGuide } from '../../guides/localized';
import { FR_CV_ATS } from './cvAts';
import { FR_RELANCE_CANDIDATURE } from './relanceCandidature';
import { FR_PARLEZ_MOI_DE_VOUS } from './parlezMoiDeVous';

/** B885: served with noindex until the language is open. */
export const FR_POSTS: readonly LocalizedGuide[] = [
  FR_CV_ATS,
  FR_RELANCE_CANDIDATURE,
  FR_PARLEZ_MOI_DE_VOUS,
];
