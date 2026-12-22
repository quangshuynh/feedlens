import { create } from 'zustand';
import { createId } from '@/core/ids';

export interface NoticeAction {
  label: string;
  run: () => void;
}

export interface Notice {
  id: string;
  /** A busy notice stays until the work it describes is done. */
  tone: 'info' | 'busy' | 'error';
  message: string;
  action?: NoticeAction;
}

interface NoticeState {
  notices: Notice[];
  /** Read out by screen readers without showing anything. */
  announcement: string;
}

const MAX_NOTICES = 3;

export const useNotices = create<NoticeState>(() => ({ notices: [], announcement: '' }));

function show(tone: Notice['tone'], message: string, action?: NoticeAction): string {
  const notice: Notice = { id: createId(), tone, message, ...(action && { action }) };
  useNotices.setState(({ notices }) => ({
    // Repeating a message replaces it instead of stacking copies.
    notices: [...notices.filter((item) => item.message !== message), notice].slice(-MAX_NOTICES),
  }));
  return notice.id;
}

export const notify = (message: string, action?: NoticeAction) => show('info', message, action);
export const notifyBusy = (message: string) => show('busy', message);
export const notifyError = (message: string, action?: NoticeAction) =>
  show('error', message, action);

export function dismissNotice(id: string): void {
  useNotices.setState(({ notices }) => ({ notices: notices.filter((item) => item.id !== id) }));
}

/** People notice a wait that is longer than this, and wonder. */
const PATIENCE = 400;

/** Says what is going on when work takes long enough to notice. */
export async function explainWait<T>(message: string, work: Promise<T>): Promise<T> {
  let notice: string | null = null;
  const timer = setTimeout(() => (notice = notifyBusy(message)), PATIENCE);
  try {
    return await work;
  } finally {
    clearTimeout(timer);
    if (notice) dismissNotice(notice);
  }
}

export function announce(announcement: string): void {
  // The trailing space makes a repeated message count as a change, so it is read again.
  useNotices.setState((state) => ({
    announcement: state.announcement === announcement ? `${announcement} ` : announcement,
  }));
}
