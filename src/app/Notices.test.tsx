import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dismissNotice, notify, notifyBusy, notifyError, useNotices } from '@/state/notices';
import { TooltipProvider } from '@/ui/Tooltip';
import { Notices } from './Notices';

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  useNotices.setState({ notices: [], announcement: '' });
  render(
    <TooltipProvider>
      <Notices />
    </TooltipProvider>,
  );
});
afterEach(() => vi.useRealTimers());

describe('notices', () => {
  it('leave by themselves unless they report a problem', async () => {
    act(() => {
      notify('Saved');
      notifyError('This file is empty.');
    });
    await wait(60_000);
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('This file is empty.');
  });

  it('stay while work goes on, with nothing to dismiss', async () => {
    let id = '';
    act(() => void (id = notifyBusy('Preparing the image')));
    await wait(60_000);
    expect(screen.getByText('Preparing the image')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    act(() => dismissNotice(id));
    expect(screen.queryByText('Preparing the image')).not.toBeInTheDocument();
  });
});
