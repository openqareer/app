/**
 * B891: сторож массового дозаполнения текстов. WAL выше `stopMb` — дозаполнение ждёт, и продолжает
 * само, когда WAL упал ниже `resumeMb`; пережатие (`REPACK_MAX_WAL_MB` = 600) получает окно между
 * порогами и не голодает рядом с ним. Карточку, которую открыл человек, сторож не держит.
 */
export const FILL_WAL_STOP_MB = 600;
export const FILL_WAL_RESUME_MB = 400;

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
