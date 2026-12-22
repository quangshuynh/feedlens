import type { SampleCollection } from '../types';

export const education: SampleCollection = {
  id: 'education',
  name: 'Education',
  summary: 'Science, math, history and language, mostly built around a single question.',
  videos: [
    {
      key: 'education/you-are-here',
      title: "What You'd See Falling Into a Black Hole",
      channel: 'far-from-here',
      durationSeconds: 12 * 60 + 58,
      views: 21_306_882,
      age: { value: 3, unit: 'year' },
    },
    {
      key: 'education/bridge-1940',
      title:
        "A 40 mph Wind Didn't Destroy This Bridge. The Real Reason Took Engineers Decades to Explain.",
      channel: 'load-bearing',
      durationSeconds: 15 * 60 + 36,
      views: 8_117_240,
      age: { value: 2, unit: 'year' },
    },
    {
      key: 'education/calculus',
      title: 'All of Calculus in 20 Minutes',
      channel: 'chalkline',
      durationSeconds: 20 * 60 + 4,
      views: 3_905_661,
      age: { value: 5, unit: 'year' },
    },
    {
      key: 'education/two-tides',
      title: 'Why Are There Two High Tides a Day?',
      channel: 'far-from-here',
      durationSeconds: 9 * 60 + 12,
      views: 1_442_870,
      age: { value: 9, unit: 'month' },
    },
    {
      key: 'education/letra-enye',
      title: 'La historia secreta de la letra Ñ',
      channel: 'tilde-y-tinta',
      durationSeconds: 13 * 60 + 41,
      views: 687_025,
      age: { value: 7, unit: 'month' },
    },
    {
      key: 'education/sixty-seconds',
      title: 'Where Your Blood Goes in 60 Seconds',
      channel: 'marrow-and-pulse',
      durationSeconds: 1 * 60,
      views: 264_118,
      age: { value: 4, unit: 'month' },
    },
    {
      key: 'education/one-sided',
      title: 'The Shape With Only One Side',
      channel: 'chalkline',
      durationSeconds: 8 * 60 + 17,
      views: 2_018_344,
      age: { value: 1, unit: 'year' },
    },
    {
      key: 'education/roman-concrete',
      title: "Why Roman Concrete Is Still Standing and Ours Isn't",
      channel: 'load-bearing',
      durationSeconds: 19 * 60 + 22,
      views: 4_530_109,
      age: { value: 6, unit: 'month' },
    },
  ],
};
