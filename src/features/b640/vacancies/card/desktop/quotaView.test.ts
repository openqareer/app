import { expect, it } from 'vitest';
import { quotaView } from './quotaView';

it.each([
  [1, 'Остался 1 отклик в этом месяце'],
  [3, 'Осталось 3 отклика в этом месяце'],
  [18, 'Осталось 18 откликов в этом месяце'],
  [21, 'Остался 21 отклик в этом месяце'],
])('остаток %i', (remaining, text) => {
  const quota = { plan: 'free', limit: 30, remaining, renewsAt: null };
  expect(quotaView(quota as never)).toEqual({ kind: 'left', text });
});
