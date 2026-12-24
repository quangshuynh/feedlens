import { create } from 'zustand';

interface Question {
  title: string;
  body: string;
  /** Names what happens, such as "Delete project". */
  action: string;
  danger?: boolean;
}

interface Pending extends Question {
  answer: (confirmed: boolean) => void;
}

export const usePending = create<{ pending: Pending | null }>(() => ({ pending: null }));

/** Closes the question with an answer. */
export function settleConfirm(confirmed: boolean): void {
  usePending.getState().pending?.answer(confirmed);
  usePending.setState({ pending: null });
}

/** Asks before something that cannot be undone. Resolves to false when dismissed. */
export function confirm(question: Question): Promise<boolean> {
  return new Promise((resolve) => {
    settleConfirm(false);
    usePending.setState({ pending: { ...question, answer: resolve } });
  });
}
