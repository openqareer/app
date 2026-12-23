import { parentPort, workerData } from 'node:worker_threads';
import { createDetailFetch } from './detailFetch';
import { readSeries } from './cardSeries';
import type { TextFetchReply, TextFetchRequest } from './textFetchInWorker';
import { answerNote, errorNote } from './textFetchNotes';
import type { BoardRequest } from './boardFetchProtocol';

/**
 * B886: поток дочитки текста (dist/text-fetch-worker.mjs). Соединение, срок запроса, чтение тела
 * и разбор JSON живут на его цикле событий, поэтому записи обслуживания их не обрывают.
 */
async function startWorker(): Promise<void> {
  const port = parentPort;
  if (!port) return;
  const post = (reply: TextFetchReply): void => port.postMessage(reply);
  const fetchDetail = createDetailFetch(
    (workerData as { timeoutMs?: number } | undefined)?.timeoutMs,
  );
  const databasePath = (workerData as { databasePath?: string } | undefined)?.databasePath;
  // Адаптеры досок — мегабайты кода и справочников: без флага поток текстов их не грузит.
  // Сообщения до подписки ждут в порту; ошибка загрузки роняет поток, и чтение уходит в главный.
  const board = databasePath
    ? (await import('./boardFetchWorkerBoot')).startBoardSide(databasePath, (reply) =>
        port.postMessage(reply),
      )
    : undefined;
  port.on('message', (request: TextFetchRequest | BoardRequest) => {
    if ('kind' in request) return board?.(request);
    const { id } = request;
    if ('series' in request) {
      void readSeries(request.series, fetchDetail).then(
        (answers) => post({ id, series: answers.map(answerNote) }),
        (error: unknown) => post({ id, error: errorNote(error) }),
      );
      return;
    }
    void fetchDetail(request.url, request.format).then(
      (response) => post({ id, response }),
      (error: unknown) => post({ id, error: errorNote(error) }),
    );
  });
}

void startWorker();
