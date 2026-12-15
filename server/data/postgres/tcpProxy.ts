import net from 'node:net';

/** Прокси для тестов отказов: между драйвером и настоящим PostgreSQL, с управляемыми обрывами. */
export interface TcpProxy {
  readonly port: number;
  /** Пакеты перестают ходить в обе стороны, соединения остаются открытыми (чёрная дыра). */
  blackhole(): void;
  /** Закрывает все соединения и перестаёт принимать новые. */
  kill(): Promise<void>;
  /** Следующее сообщение с COMMIT уходит на сервер, а клиентское соединение сразу рвётся. */
  dropClientAfterNextCommit(): void;
}

export async function startTcpProxy(targetHost: string, targetPort: number): Promise<TcpProxy> {
  const sockets = new Set<net.Socket>();
  let holding = false;
  let dropAfterCommit = false;
  const server = net.createServer((client) => {
    const upstream = net.connect(targetPort, targetHost);
    sockets.add(client);
    sockets.add(upstream);
    let swallowResponses = false;
    const closeBoth = () => {
      client.destroy();
      upstream.destroy();
    };
    client.on('error', closeBoth).on('close', closeBoth);
    upstream.on('error', closeBoth).on('close', closeBoth);
    client.on('data', (chunk) => {
      if (holding) return;
      upstream.write(chunk);
      if (dropAfterCommit && chunk.toString('latin1').includes('COMMIT')) {
        dropAfterCommit = false;
        swallowResponses = true; // ответ на COMMIT клиент не получит никогда
        // Дать серверу получить COMMIT, затем оборвать клиента до ответа.
        setTimeout(closeBoth, 30);
      }
    });
    upstream.on('data', (chunk) => {
      if (!holding && !swallowResponses) client.write(chunk);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as net.AddressInfo).port;
  return {
    port,
    blackhole: () => {
      holding = true;
    },
    dropClientAfterNextCommit: () => {
      dropAfterCommit = true;
    },
    kill: () =>
      new Promise<void>((resolve) => {
        for (const socket of sockets) socket.destroy();
        server.close(() => resolve());
      }),
  };
}
