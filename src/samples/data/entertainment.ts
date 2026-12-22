import type { SampleCollection } from '../types';

export const entertainment: SampleCollection = {
  id: 'entertainment',
  name: 'Entertainment',
  summary: 'Contests, stunts and comedy: the loudest frames in the library.',
  videos: [
    {
      key: 'entertainment/big-red-button',
      title: 'Last to Take Their Hand Off the Button Wins $100,000',
      channel: 'big-dumb-contest',
      durationSeconds: 21 * 60 + 34,
      views: 46_918_220,
      age: { value: 5, unit: 'month' },
    },
    {
      key: 'entertainment/block-tower',
      title: 'One Wrong Move and the Whole Tower Comes Down',
      channel: 'big-dumb-contest',
      durationSeconds: 16 * 60 + 49,
      views: 9_204_663,
      age: { value: 3, unit: 'week' },
    },
    {
      key: 'entertainment/one-card',
      title: 'The Cleanest Card Trick I Know',
      channel: 'sleight-delay',
      durationSeconds: 47,
      views: 1_362_009,
      age: { value: 1, unit: 'year' },
    },
    {
      key: 'entertainment/worlds-hottest',
      title: "We Ate the World's Hottest Pepper and Regretted It 🌶️",
      channel: 'mild-regrets',
      durationSeconds: 14 * 60 + 38,
      views: 8_450_117,
      age: { value: 2, unit: 'week' },
    },
    {
      key: 'entertainment/open-mic',
      title:
        'I Did 30 Open Mics in 30 Nights and Bombed at Nearly Every One. Then Night 28 Happened.',
      channel: 'tight-five-diaries',
      durationSeconds: 35 * 60 + 20,
      views: 97_446,
      age: { value: 4, unit: 'day' },
    },
    {
      key: 'entertainment/one-shot',
      title: 'It Took 11 Days to Make This One Shot',
      channel: 'rim-shot-club',
      durationSeconds: 9 * 60 + 57,
      views: 13_075_482,
      age: { value: 1, unit: 'year' },
    },
    {
      key: 'entertainment/blind-burger',
      title: 'Can a Chef Tell a $3 Burger From a $300 One?',
      channel: 'mild-regrets',
      durationSeconds: 18 * 60 + 24,
      views: 5_336_790,
      age: { value: 8, unit: 'month' },
    },
    {
      key: 'entertainment/villain-plans',
      title: 'Every Movie Villain, Ranked by How Bad Their Plan Was',
      channel: 'popcorn-court',
      durationSeconds: 131 * 60 + 6,
      views: 688_215,
      age: { value: 4, unit: 'month' },
    },
  ],
};
