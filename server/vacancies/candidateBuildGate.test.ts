import { describe, expect, it } from 'vitest';
import { CandidateBuildGate, type BuildLane } from './candidateBuildGate';

const turns = async () => {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
};

function setup() {
  const gate = new CandidateBuildGate();
  const started: string[] = [];
  const finish = new Map<string, () => void>();
  const start = (candidateId: string, name: string, lane: BuildLane) =>
    gate.run(candidateId, name, lane, () => {
      started.push(name);
      return new Promise<string>((resolve) => finish.set(name, () => resolve(name)));
    });
  return { gate, started, start, end: (name: string) => finish.get(name)?.() };
}

describe('CandidateBuildGate: сколько подборок одного кандидата считается сразу (B939, B940)', () => {
  it('роли считаются по две, следующая начинается после готовой', async () => {
    const { gate, started, start, end } = setup();
    for (const role of ['r1', 'r2', 'r3']) void start('one', role, 'role');
    await turns();
    expect(started).toEqual(['r1', 'r2']);
    expect(gate.counts('one')).toEqual({ running: 2, waiting: 1 });
    end('r1');
    await turns();
    expect(started).toEqual(['r1', 'r2', 'r3']);
  });

  it('главный список не ждёт ролей', async () => {
    const { started, start } = setup();
    for (const role of ['r1', 'r2', 'r3']) void start('one', role, 'role');
    void start('one', 'main', 'main');
    await turns();
    expect(started).toEqual(['r1', 'r2', 'main']);
  });

  it('после правок сначала считается последняя запрошенная роль, а не устаревшая', async () => {
    const { started, start, end } = setup();
    for (const role of ['r1', 'r2', 'old', 'new']) void start('one', role, 'role');
    await turns();
    end('r1');
    await turns();
    expect(started).toEqual(['r1', 'r2', 'new']);
  });

  it('ждущий расчёт, который понадобился главному списку, начинается сразу', async () => {
    const { gate, started, start } = setup();
    for (const role of ['r1', 'r2', 'r3']) void start('one', role, 'role');
    gate.promote('one', 'r3');
    await turns();
    expect(started).toEqual(['r1', 'r2', 'r3']);
  });

  it('другой кандидат своей очереди не ждёт', async () => {
    const { started, start } = setup();
    for (const role of ['r1', 'r2', 'r3']) void start('one', role, 'role');
    void start('two', 'other', 'role');
    await turns();
    expect(started).toEqual(['r1', 'r2', 'other']);
  });

  it('сбой расчёта освобождает место, пустой кандидат не хранится', async () => {
    const gate = new CandidateBuildGate();
    const fail = () => Promise.reject(new Error('busy'));
    const all = ['a', 'b', 'c'].map((name) => gate.run('one', name, 'role', fail));
    const settled = await Promise.allSettled(all);
    expect(settled.map(({ status }) => status)).toEqual(['rejected', 'rejected', 'rejected']);
    expect(gate.counts('one')).toEqual({ running: 0, waiting: 0 });
    expect(gate.size).toBe(0);
  });
});
