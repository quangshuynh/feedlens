import { describe, expect, it } from 'vitest';
import { inBlindOrder, recordPick, startBlindTest } from './blind';

const ids = ['a', 'b', 'c'];
const items = ids.map((id) => ({ id }));

describe('blind test', () => {
  it('starts in a different order with nothing picked', () => {
    const test = startBlindTest(ids);
    expect(test.order).not.toEqual(ids);
    expect([...test.order].sort()).toEqual(ids);
    expect(test).toMatchObject({ picks: {}, rounds: 0, revealed: false });
  });

  it('counts picks and changes the order after each one', () => {
    let test = startBlindTest(ids);
    for (const id of ['b', 'b', 'a']) {
      const before = test.order;
      test = recordPick(test, id);
      expect(test.order).not.toEqual(before);
    }
    expect(test.picks).toEqual({ a: 1, b: 2 });
    expect(test.rounds).toBe(3);
  });

  it('sorts candidates into the hidden order and leaves newcomers at the end', () => {
    const test = { ...startBlindTest(ids), order: ['c', 'a', 'b'] };
    const sorted = inBlindOrder([{ id: 'new' }, ...items], test);
    expect(sorted.map(({ id }) => id)).toEqual(['c', 'a', 'b', 'new']);
  });
});
