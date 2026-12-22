import type { SampleCollection } from '../types';

export const automotive: SampleCollection = {
  id: 'automotive',
  name: 'Automotive',
  summary: 'Builds, tests and restorations: big numbers next to quiet detail shots.',
  videos: [
    {
      key: 'automotive/thousand-horsepower',
      title: '1,000 Horsepower on Street Tires Is a Terrible Idea',
      channel: 'torque-and-tonic',
      durationSeconds: 14 * 60 + 22,
      views: 4_812_336,
      age: { value: 3, unit: 'week' },
    },
    {
      key: 'automotive/barn-find',
      title: "We Found This Under a Tarp. It Hasn't Moved Since 1987.",
      channel: 'gravel-county',
      durationSeconds: 41 * 60 + 7,
      views: 638_204,
      age: { value: 5, unit: 'day' },
    },
    {
      key: 'automotive/paint-correction',
      title: 'Oddly Satisfying: 14 Hours of Paint Correction in 14 Minutes',
      channel: 'slow-shine',
      durationSeconds: 14 * 60,
      views: 1_904_770,
      age: { value: 8, unit: 'month' },
    },
    {
      key: 'automotive/winter-tires',
      title: 'All-Season Tires Are Lying to You (Winter Test)',
      channel: 'cold-start-lab',
      durationSeconds: 18 * 60 + 46,
      views: 2_310_418,
      age: { value: 2, unit: 'week' },
    },
    {
      key: 'automotive/five-vs-fifty',
      title:
        "$5,000 Track Car vs $50,000 Track Car: Same Driver, Same Day, Closer Than You'd Think",
      channel: 'torque-and-tonic',
      durationSeconds: 27 * 60 + 31,
      views: 7_420_905,
      age: { value: 1, unit: 'year' },
    },
    {
      key: 'automotive/ev-empty',
      title: "I Drove an EV Until It Died. Here's the Real Range.",
      channel: 'cold-start-lab',
      durationSeconds: 22 * 60 + 9,
      views: 986_512,
      age: { value: 4, unit: 'day' },
    },
    {
      key: 'automotive/rotary-engine',
      title: 'How a Rotary Engine Actually Works',
      channel: 'cutaway-motors',
      durationSeconds: 9 * 60 + 48,
      views: 12_640_118,
      age: { value: 4, unit: 'year' },
    },
    {
      key: 'automotive/mountain-road',
      title: '2 Hours Through the Mountains in Peak Fall Color | No Talking, No Music',
      channel: 'passenger-side',
      durationSeconds: 124 * 60 + 38,
      views: 214_903,
      age: { value: 2, unit: 'month' },
    },
  ],
};
