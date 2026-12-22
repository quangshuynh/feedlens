import { clearEverything, useLibrary } from '@/state/library';
import { notify } from '@/state/notices';
import { confirm } from '@/ui/confirm';

/** Names only what is there, so nobody is warned about losing zero collections. */
const count = (amount: number, one: string, many: string) =>
  amount === 0 ? [] : [`${amount} ${amount === 1 ? one : many}`];

/** Asks first, because nothing can bring the work back afterwards. */
export async function askToClearEverything(): Promise<void> {
  const { projects, collections } = useLibrary.getState();
  const contents = [
    ...count(projects?.length ?? 0, 'project', 'projects'),
    ...count(collections.length, 'saved collection', 'saved collections'),
    'every uploaded image',
  ].join(', ');
  const agreed = await confirm({
    title: 'Delete everything in this browser?',
    body: `This removes ${contents} and your settings. It cannot be undone, so export the projects you want to keep first.`,
    action: 'Delete everything',
    danger: true,
  });
  if (agreed && (await clearEverything())) notify('Everything was deleted from this browser.');
}
