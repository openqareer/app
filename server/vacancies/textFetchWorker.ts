import { parentPort, workerData } from 'node:worker_threads';
import { createDetailFetch } from './detailFetch';
import { errorNote, type TextFetchReply, type TextFetchRequest } from './textFetchInWorker';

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
  port.on('message', ({ id, url, format }: TextFetchRequest) => {
    void fetchDetail(url, format).then(
      (response) => post({ id, response }),
      (error: unknown) => post({ id, error: errorNote(error) }),
    );
  });
}

startWorker();
