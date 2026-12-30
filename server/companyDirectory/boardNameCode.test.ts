import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  boardNameLimit,
  isCodeOfOneSource,
  isOwnBoardCode,
  statedBoardName,
} from './boardNameCode';

describe('a name that is the board’s code (B969)', () => {
  it.each(['21843', '21ed60f6-1c2b-4d3e-9f10-0a1b2c3d4e5f', '4028f88b2456f3b601247ccb93d40fa2'])(
    'is %s on the board of the same code',
    (code) => {
      expect(isOwnBoardCode(code, code)).toBe(true);
    },
  );

  it.each([
    ['3M', '3m'],
    ['1C', '1c'],
    ['7-Eleven', '7-eleven'],
    ['1440', '21843'],
    ['kfzteile24', 'kfzteile24'],
    ['84.51°', '84'],
  ])('is not %s on board %s', (name, board) => {
    expect(isOwnBoardCode(name, board)).toBe(false);
  });

  it('is found by the company’s own source ids only', () => {
    expect(isCodeOfOneSource('21843', ['ats-jobappnetwork-21843'])).toBe(true);
    expect(isCodeOfOneSource('1440', ['ats-jobappnetwork-21843'])).toBe(false);
    expect(isCodeOfOneSource('3M', ['ats-greenhouse-3m'])).toBe(false);
  });
});

describe('the name a board states about itself', () => {
  afterEach(() => vi.unstubAllEnvs());
  const open = () => {
    vi.stubEnv('OPENQAREER_BOARD_NAMES', 'on');
    vi.stubEnv('OPENQAREER_BOARD_NAMES_LIMIT', 'all');
  };

  it('is used when the whole rollout is open and the board states one name', () => {
    open();
    expect(statedBoardName('21843', '21843', ['Winona PR', 'Winona PR'])).toBe('Winona PR');
  });

  it('is not used for a client listed as having no employer name', () => {
    open();
    expect(statedBoardName('14637', '14637', ['Supply Chain'])).toBe('');
  });

  it('is not used for a mixed board, a named source or a first portion', () => {
    open();
    expect(statedBoardName('21843', '21843', ['A', 'B'])).toBe('');
    expect(statedBoardName('Feldco', '21843', ['A'])).toBe('');
    vi.stubEnv('OPENQAREER_BOARD_NAMES_LIMIT', '50');
    expect(statedBoardName('21843', '21843', ['A'])).toBe('');
    expect(boardNameLimit(undefined)).toBe(50);
  });
});
