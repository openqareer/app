// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { dismissOffer, isOfferDismissed } from './dismissedOffers';

describe('dismissedOffers', () => {
  beforeEach(() => sessionStorage.clear());

  it('скрытое предложение помнится, чужое — нет', () => {
    expect(isOfferDismissed('a1')).toBe(false);
    dismissOffer('a1');
    dismissOffer('a1');
    expect(isOfferDismissed('a1')).toBe(true);
    expect(isOfferDismissed('a2')).toBe(false);
  });

  it('испорченное значение в хранилище не ломает чтение', () => {
    sessionStorage.setItem('oq.consultant.dismissedOffers', '{oops');
    expect(isOfferDismissed('a1')).toBe(false);
  });
});
