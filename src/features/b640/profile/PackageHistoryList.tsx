import type { ProfilePackageWrittenLine } from '../../../../shared/profilePackage';
import { packageHistoryLines } from './packageHistory';

/** B930, k11i: что внёс пакет правок, по строке на раздел профиля. */
export function PackageHistoryList({
  lines,
}: {
  readonly lines: readonly ProfilePackageWrittenLine[];
}) {
  return (
    <ul className="hx-pack">
      {packageHistoryLines(lines).map(({ title, text }) => (
        <li key={title}>
          <b>{title}</b> · {text}
        </li>
      ))}
    </ul>
  );
}
