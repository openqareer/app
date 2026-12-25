/** Одобренное резюме готовым файлом: в нём версия и шаблон, с которыми уходит отклик (B975). */
export interface ApprovedResumeFile {
  readonly fullName: string;
  readonly type: string;
  readonly base64: string;
}
