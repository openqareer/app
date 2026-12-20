/**
 * B891: сторож массового дозаполнения текстов. WAL выше `stopMb` — дозаполнение ждёт, и продолжает
 * само, когда WAL упал ниже `resumeMb`; пережатие (`REPACK_MAX_WAL_MB` = 600) останавливается на том же пороге, а возобновление
 * чуть ниже его, чтобы сторож не стоял закрытым часами. Карточку, которую открыл человек, сторож не держит.
 */
export const FILL_WAL_STOP_MB = 600;
/** Узкое окно: на проде WAL 20.12 растёт 510→640 МБ за минуту и ниже 400 почти не бывает. */
export const FILL_WAL_RESUME_MB = 550;

export function createWalGate(
  stopMb = FILL_WAL_STOP_MB,
  resumeMb = FILL_WAL_RESUME_MB,
): (walSizeMb: number) => boolean {
  let open = true;
  return (walSizeMb) => {
    if (open && walSizeMb > stopMb) open = false;
    else if (!open && walSizeMb < resumeMb) open = true;
    return open;
  };
}
