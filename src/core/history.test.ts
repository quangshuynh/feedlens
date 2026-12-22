import { describe, expect, it } from 'vitest';
import { emptyHistory, HISTORY_LIMIT, record, redo, undo } from './history';

describe('history', () => {
  it('undoes and redoes in order, with labels', () => {
    let history = record(emptyHistory<string>(), 'one', 'Edit A');
    history = record(history, 'two', 'Edit B');

    const first = undo(history, 'three');
    expect(first).toMatchObject({ state: 'two', label: 'Edit B' });
    const second = undo(first!.history, first!.state);
    expect(second).toMatchObject({ state: 'one', label: 'Edit A' });
    expect(undo(second!.history, second!.state)).toBeNull();

    const forward = redo(second!.history, second!.state);
    expect(forward).toMatchObject({ state: 'two', label: 'Edit A' });
    expect(redo(forward!.history, forward!.state)).toMatchObject({ state: 'three' });
  });

  it('merges rapid edits that share a key into one step', () => {
    let history = record(emptyHistory<string>(), '', 'Edit title', 'title', 1_000);
    history = record(history, 'H', 'Edit title', 'title', 1_200);
    history = record(history, 'He', 'Edit title', 'title', 1_400);
    expect(history.past).toHaveLength(1);
    expect(undo(history, 'Hey')?.state).toBe('');
  });

  it('starts a new step after a pause, another field, or an undo', () => {
    let history = record(emptyHistory<string>(), 'a', 'Edit title', 'title', 1_000);
    history = record(history, 'b', 'Edit title', 'title', 9_000);
    history = record(history, 'c', 'Edit name', 'name', 9_100);
    expect(history.past).toHaveLength(3);

    const undone = undo(history, 'd')!;
    expect(record(undone.history, undone.state, 'Edit name', 'name', 9_200).past).toHaveLength(3);
  });

  it('drops the redo branch after a new edit', () => {
    const undone = undo(record(emptyHistory<string>(), 'a', 'Edit'), 'b')!;
    expect(record(undone.history, undone.state, 'Other').future).toEqual([]);
  });

  it('is bounded', () => {
    let history = emptyHistory<number>();
    for (let step = 0; step < HISTORY_LIMIT + 20; step += 1)
      history = record(history, step, 'Edit');
    expect(history.past).toHaveLength(HISTORY_LIMIT);
    expect(history.past[0]?.state).toBe(20);
  });
});
