import type { LetterAttachment } from './parseLetter';

const PROGRAM = /\.(?:ade|adp|apk|app|appx|bat|cab|chm|cmd|com|cpl|dll|dmg|exe|hta|htm|html|img|ins|iso|isp|jar|js|jse|lib|lnk|mde|msc|msi|msp|mst|nsh|one|pif|pkg|ps1|reg|scr|sct|sh|svg|sys|vb|vbe|vbs|vhd|vxd|wsc|wsf|wsh|xll|command|terminal|workflow|docm|xlsm|pptm)$/iu;
/** Внутрь этих архивов не заглянуть — не пересылаем. */
const OPAQUE_ARCHIVE = /\.(?:7z|ace|arj|bz2|gz|rar|tar|tgz|xz|z)$/iu;
const ZIP_ENTRY = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
const ZIP_HEADER = 46;
const ZIP_ENTRIES_MAX = 1_000;
const ZIP_NAME_MAX = 1_024;
const ENCRYPTED = 1;

/** Точки и пробелы в конце имени Windows отбрасывает: «a.exe.» запустится как «a.exe». */
function trimmedName(name: string): string {
  let end = name.length;
  while (end > 0 && (name[end - 1] === '.' || name[end - 1].trim() === '')) end -= 1;
  return name.slice(0, end);
}

/**
 * Смотрим каждую подпись записи, даже внутри чужого комментария: так настоящую запись не спрятать.
 * Пределы числа и длины имён держат время проверки малым.
 */
function zipIsUnsafe(content: Buffer, looksLikeZip: boolean): boolean {
  let entries = 0;
  for (let at = content.indexOf(ZIP_ENTRY); at >= 0 && at + ZIP_HEADER <= content.length; at = content.indexOf(ZIP_ENTRY, at + 4)) {
    entries += 1;
    const length = content.readUInt16LE(at + 28);
    if (entries > ZIP_ENTRIES_MAX || length > ZIP_NAME_MAX || (content.readUInt16LE(at + 8) & ENCRYPTED) !== 0) return true;
    const name = trimmedName(content.subarray(at + ZIP_HEADER, at + ZIP_HEADER + length).toString('utf8'));
    if (PROGRAM.test(name) || OPAQUE_ARCHIVE.test(name) || /\.zip$/iu.test(name)) return true;
  }
  return looksLikeZip && entries === 0;
}

export function isSafeAttachment({ name, content }: Pick<LetterAttachment, 'name' | 'content'>): boolean {
  const clean = trimmedName(name);
  if (PROGRAM.test(clean) || OPAQUE_ARCHIVE.test(clean)) return false;
  const startsAs = (magic: string) => content.subarray(0, magic.length).toString('latin1') === magic;
  if (startsAs('MZ') || startsAs('\x7fELF') || startsAs('Rar!') || startsAs('7z\xbc\xaf')) return false;
  // Архив открывается и с лишними байтами в начале, поэтому записи ищем в любом вложении.
  return !zipIsUnsafe(content, startsAs('PK') || /\.zip$/iu.test(clean));
}
