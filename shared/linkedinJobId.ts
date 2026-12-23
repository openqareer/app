/** Номер вакансии LinkedIn из ссылки отклика; другая площадка — `null`. */
export function linkedinJobId(url: string | null): string | null {
  try {
    const parsed = new URL(url ?? '');
    if (!/(^|\.)linkedin\.com$/u.test(parsed.hostname)) return null;
    const id =
      /\/jobs\/view\/(?:[^/]*-)?(\d{1,20})\/?$/u.exec(parsed.pathname)?.[1] ??
      parsed.searchParams.get('currentJobId');
    return id && /^\d{1,20}$/u.test(id) ? id : null;
  } catch {
    return null;
  }
}
