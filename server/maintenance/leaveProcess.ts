/**
 * B916: `process.exit` ждёт, пока каждый поток закончит свой запрос к базе, а прервать запрос из
 * другого потока нельзя. Прод 22.12: остановка прошла за 10 с, а процесс держался до SIGKILL через
 * 5 минут. Замена образа процесса снимает потоки сразу и отдаёт тот же код выхода.
 */
export interface LeaveSystem {
  readonly stdout: { write(chunk: string, done: () => void): unknown };
  readonly execve?: (file: string, args: string[], env: Record<string, string>) => unknown;
  readonly exit: (code: number) => void;
}

export function leaveProcess(code: number, system: LeaveSystem): void {
  // Пустая запись встаёт за строками журнала: замена образа не дожидается их отправки.
  system.stdout.write('', () => {
    try {
      system.execve?.('/bin/sh', ['sh', '-c', `exit ${code}`], {});
    } catch {
      // Замена не удалась: остаётся обычный выход.
    }
    system.exit(code);
  });
}
