/** B982: «Выбрать резюме» под «Автооткликами» открывает «Сменить резюме» строки hh.ru сразу. */
export const HH_RESUMES_QUERY = 'hh=resumes';

export const asksHhResumes = (search: string): boolean => new URLSearchParams(search).get('hh') === 'resumes';
