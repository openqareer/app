/**
 * Холодный отклик без рекрутёра адресован самой компании: в пути стоят компания и название
 * вакансии, а не человек (B601). Такое письмо — письмо самого отклика, а не сообщение человеку.
 */
export function isCompanyAddressee(recipientId: string): boolean {
  return recipientId.startsWith('vacancy:');
}
