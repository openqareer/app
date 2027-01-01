import type { ApprovedVacancyLetterResult } from '../../../vacancies/vacancyLetterApi';
import { getResumeStudio } from '../../../resume/resumeApi';
import type { ResumeDocument } from '../../../resume/resumeTypes';
import { apiFetch, throwApiError } from '../../../coach/apiClient';
import { approvedResumeFile, letterFile } from '../model/approvedResumeFileApi';
import { splitName } from '../../../../../shared/candidateName';
import { transliterate } from '../../../../../shared/transliterate';
import type { IdentityFacts } from './atsIdentity';
import { historyFacts } from './atsHistory';
import type { AtsFile } from './atsFormTypes';

type ApprovedResume = ApprovedVacancyLetterResult['resume'] | null;

const PDF = 'application/pdf';
const BASE64_CHUNK = 0x8000;

export function base64Of(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let from = 0; from < bytes.length; from += BASE64_CHUNK) {
    parts.push(String.fromCharCode(...bytes.subarray(from, from + BASE64_CHUNK)));
  }
  return btoa(parts.join(''));
}

/** Имя файла без знаков, которые приложение не примет. */
export function resumeFileName(name: string, extension: string): string {
  const stem = name
    .replace(/[\p{Cc}/\\]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  return `${stem.slice(0, 120) || 'resume'}.${extension}`;
}

/** Город и страна — только когда место записано через запятую. */
function place(location: string | undefined): Pick<IdentityFacts, 'city' | 'country'> {
  const parts = (location ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 1 ? { city: parts[0], country: parts.at(-1) } : { city: parts[0] };
}

export function factsOf({
  contact,
  ...past
}: Pick<ResumeDocument, 'contact'> &
  Partial<Pick<ResumeDocument, 'experience' | 'education'>>): IdentityFacts {
  const text = (value: string | null | undefined) => value?.trim() || undefined;
  const fullName = text(contact.fullName);
  const location = text(contact.location);
  const links = contact.links.map((link) => link.trim()).filter(Boolean);
  const linkedin = links.find((link) => /linkedin\.com\/in\//iu.test(link));
  return {
    fullName,
    ...splitName(fullName ?? ''),
    email: text(contact.email),
    phone: text(contact.phone),
    linkedin: linkedin?.replace(/^(?!https?:\/\/)/iu, 'https://'),
    website: links.find(
      (link) => /^https?:\/\//iu.test(link) && !/linkedin\.com|github\.com/iu.test(link),
    ),
    location,
    ...place(location),
    ...historyFacts(past),
  };
}

const EXTENSIONS: Readonly<Record<string, string>> = {
  [PDF]: 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

/** Общее резюме кандидата уходит тем файлом, который он загрузил. */
async function uploadedFile(documentId: string, name: string): Promise<AtsFile | null> {
  const path = `/api/v1/candidate/documents/${encodeURIComponent(documentId)}/download`;
  const response = await apiFetch(path);
  if (!response.ok) await throwApiError(response);
  const type = (response.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
  const extension = Object.hasOwn(EXTENSIONS, type) ? EXTENSIONS[type]! : null;
  if (!extension) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { name: resumeFileName(name, extension), type, base64: base64Of(bytes) };
}

async function builtFile(documentId: string): Promise<AtsFile> {
  const { fullName, type, base64 } = await approvedResumeFile(documentId, 'pdf');
  return { name: resumeFileName(fullName, 'pdf'), type, base64 };
}

/** Одобренное письмо файлом: для форм, где у письма поле-файл. */
export async function loadAtsLetter(
  applicationId: string,
  text: string,
  fullName: string,
): Promise<AtsFile> {
  const { type, base64 } = await letterFile(applicationId, text);
  return { name: letterFileName(text, fullName), type, base64 };
}

/** Имя то же, что в резюме; у английского письма — латиницей. */
export function letterFileName(text: string, fullName: string): string {
  const name = /\p{Script=Cyrillic}/u.test(text) ? fullName : transliterate(fullName);
  return resumeFileName(`${name} Cover Letter`, 'pdf');
}

/** Контакты кандидата из его профиля. */
export async function loadAtsFacts(): Promise<IdentityFacts> {
  return factsOf((await getResumeStudio()).projection.master);
}

/** Файл того резюме, которое одобрено с письмом; `null` — файла нет. */
export async function loadAtsResume(
  approved: ApprovedResume | undefined,
  fullName: string,
): Promise<AtsFile | null> {
  if (!approved) return null;
  if (approved.kind === 'general') return uploadedFile(approved.documentId, fullName);
  return builtFile(approved.documentId);
}
