import type { SampleCollection } from '../types';

export const lifestyle: SampleCollection = {
  id: 'lifestyle',
  name: 'Lifestyle',
  summary: 'Homes, food, travel and habits in soft light with calm lettering.',
  videos: [
    {
      key: 'lifestyle/slow-morning',
      title: 'A Slow Morning at Home',
      channel: 'linen-and-toast',
      durationSeconds: 18 * 60 + 21,
      views: 58_902,
      age: { value: 2, unit: 'day' },
    },
    {
      key: 'lifestyle/twenty-eight-metres',
      title: 'How Two People Live in 28 Square Metres',
      channel: 'small-floor-plans',
      durationSeconds: 12 * 60 + 13,
      views: 3_480_921,
      age: { value: 6, unit: 'month' },
    },
    {
      key: 'lifestyle/first-loaf',
      title:
        "My First Good Loaf Took 23 Tries. Here's Everything I Was Doing Wrong Before It Worked.",
      channel: 'flour-hour',
      durationSeconds: 17 * 60 + 38,
      views: 412_330,
      age: { value: 2, unit: 'week' },
    },
    {
      key: 'lifestyle/thirty-three-pieces',
      title: 'I Wore Only 33 Things for Three Months',
      channel: 'wear-it-thrice',
      durationSeconds: 14 * 60 + 6,
      views: 226_084,
      age: { value: 3, unit: 'month' },
    },
    {
      key: 'lifestyle/stop-watering',
      title: "You're Killing Your Cactus With Kindness",
      channel: 'overwatered',
      durationSeconds: 6 * 60 + 34,
      views: 1_045_377,
      age: { value: 10, unit: 'month' },
    },
    {
      key: 'lifestyle/one-bag',
      title: 'One Bag, Three Weeks, Four Countries',
      channel: 'carry-on-only',
      durationSeconds: 11 * 60 + 2,
      views: 187_655,
      age: { value: 1, unit: 'month' },
    },
    {
      key: 'lifestyle/every-day',
      title: 'I Ran Every Single Day for a Year',
      channel: 'slow-miles',
      durationSeconds: 20 * 60 + 50,
      views: 2_618_773,
      age: { value: 11, unit: 'month' },
    },
    {
      key: 'lifestyle/sunday-reset',
      title: 'Sunday Reset',
      channel: 'linen-and-toast',
      durationSeconds: 24 * 60 + 33,
      views: 41_118,
      age: { value: 19, unit: 'hour' },
    },
  ],
};
