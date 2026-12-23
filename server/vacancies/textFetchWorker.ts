import { parentPort, workerData } from 'node:worker_threads';
import { createDetailFetch } from './detailFetch';
import { readSeries } from './cardSeries';
import {
  answerNote,
  errorNote,
  type TextFetchReply,
  type TextFetchRequest,
} from './textFetchInWorker';

/**
 * B886: поток дочитки текста (dist/text-fetch-worker.mjs). Соединение, срок запроса, чтение тела
 * и разбор JSON живут на его цикле событий, поэтому записи обслуживания их не обрывают.
 */
function startWorker(): void {
  const port = parentPort;
  if (!port) return;
  const post = (reply: TextFetchReply): void => port.postMessage(reply);
  const fetchDetail = createDetailFetch(
    (workerData as { timeoutMs?: number } | undefined)?.timeoutMs,
  );
  port.on('message', (request: TextFetchRequest) => {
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

startWorker();
