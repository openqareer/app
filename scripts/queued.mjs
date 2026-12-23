#!/usr/bin/env node
// Запуск команды в очереди тяжёлых прогонов машины:
//   node scripts/queued.mjs <heavy|fast> <команда> [аргументы…]
import { spawn } from 'node:child_process';
import { childSpawn, enterQueue } from './lib/machine-queue.mjs';

const [slot, command, ...args] = process.argv.slice(2);
enterQueue(slot, { label: [command, ...args].join(' ') });

const child = spawn(...childSpawn(command, args));
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => child.kill(signal));
child.on('error', (error) => {
  console.error(`очередь: не запустилось «${command}»: ${error.message}`);
  process.exit(127);
});
child.on('exit', (code) => process.exit(code ?? 1));
