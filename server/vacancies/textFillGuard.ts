/**
 * B891: сторож массового дозаполнения текстов. WAL выше `stopMb` — дозаполнение ждёт, и продолжает
 * само, когда WAL упал ниже `resumeMb`; пережатие (`REPACK_MAX_WAL_MB` = 600) останавливается на том же пороге, а возобновление
 * чуть ниже его, чтобы сторож не стоял закрытым часами. Карточку, которую открыл человек, сторож не держит.
 */
export const FILL_WAL_STOP_MB = 900;
/**
 * B901 21.12: на проде WAL ходит пилой 256→~600→256 МБ каждые 10–20 минут, и порог 600 закрывал ворота на каждом
 * пике. Ворота: ждать выше 900, продолжать ниже 700; предохранитель по месту на диске отдельный и не менялся.
 */
export const FILL_WAL_RESUME_MB = 700;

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
