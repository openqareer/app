/**
 * B911: снятие пропавших из списка ADP MyJobs включает владелец. До этого список с ключом сайта
 * только считает: что снял бы и по каким доскам. Ни одна запись не закрывается ни по отсутствию,
 * ни через пустую доску, ни повторной проверкой страницы.
 */
export const isAdpMyJobsSource = (sourceId: string): boolean =>
  /^(?:ats|src-fh)-adpmyjobs-/u.test(sourceId);

/** Ключ `OPENQAREER_ADP_LIST_REMOVAL=count|on`: снимает только `on`, остальное — счёт. */
export function adpRemovalsHeld(sourceId: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return isAdpMyJobsSource(sourceId) && env.OPENQAREER_ADP_LIST_REMOVAL !== 'on';
}

interface AbsentReading {
  readonly sourceId: string;
  readonly listed: readonly { readonly id: string }[];
  readonly known: readonly { readonly id: string }[];
  /** Список получен целиком: иначе число пропавших ничего не значит. */
  readonly complete: boolean;
}

/** Пишет, сколько снял бы, и отдаёт пропавших: их нужно оставить виденными. */
export function countAdpAbsent({ sourceId, listed, known, complete }: AbsentReading): string[] {
  const present = new Set(listed.map(({ id }) => id));
  const absent = known.map(({ id }) => id).filter((id) => !present.has(id));
  console.info(
    JSON.stringify({
      event: 'adp_removals_count',
      board: sourceId,
      absent: absent.length,
      removed: 0,
      listed: present.size,
      complete,
    }),
  );
  return absent;
}
