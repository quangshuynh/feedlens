import type { SampleCollection } from '../types';

export const documentary: SampleCollection = {
  id: 'documentary',
  name: 'Documentary',
  summary: 'Long stories told with dark, cinematic frames and very little text.',
  videos: [
    {
      key: 'documentary/ghost-ship',
      title: 'The Ship That Came Back Without Its Crew',
      channel: 'lost-bearings',
      durationSeconds: 52 * 60 + 17,
      views: 3_364_905,
      age: { value: 5, unit: 'month' },
    },
    {
      key: 'documentary/last-keeper',
      title: 'The Last Lighthouse Keeper',
      channel: 'quiet-professions',
      durationSeconds: 38 * 60 + 40,
      views: 874_216,
      age: { value: 1, unit: 'year' },
    },
    {
      key: 'documentary/town-for-a-dollar',
      title: 'The Town That Was Sold for $1',
      channel: 'exit-41',
      durationSeconds: 44 * 60 + 2,
      views: 492_063,
      age: { value: 3, unit: 'week' },
    },
    {
      key: 'documentary/ten-thousand-metres',
      title:
        'What Lives at the Bottom of the Deepest Trench on Earth? We Went Down to 10,935 Metres.',
      channel: 'half-past-low-tide',
      durationSeconds: 84 * 60 + 9,
      views: 11_782_450,
      age: { value: 2, unit: 'year' },
    },
    {
      key: 'documentary/seventeen-years',
      title: 'They Dug Under the Alps for 17 Years',
      channel: 'quiet-professions',
      durationSeconds: 57 * 60 + 30,
      views: 1_630_728,
      age: { value: 9, unit: 'month' },
    },
    {
      key: 'documentary/tape-four',
      title: 'Tape 4 Was Never Played in Court',
      channel: 'cold-index',
      durationSeconds: 63 * 60 + 25,
      views: 738_690,
      age: { value: 8, unit: 'day' },
    },
    {
      key: 'documentary/winter-crew',
      title: '13 People, One Station, Nine Months of Winter',
      channel: 'half-past-low-tide',
      durationSeconds: 71 * 60 + 52,
      views: 2_209_417,
      age: { value: 1, unit: 'month' },
    },
    {
      key: 'documentary/phantom-island',
      title: 'The Island That Appeared on Every Map for 400 Years (and Never Existed)',
      channel: 'lost-bearings',
      durationSeconds: 29 * 60 + 44,
      views: 4_075_133,
      age: { value: 3, unit: 'year' },
    },
  ],
};
