import type { SampleCollection } from '../types';

export const finance: SampleCollection = {
  id: 'finance',
  name: 'Finance',
  summary: 'Money advice and market history, heavy on figures and flat color.',
  videos: [
    {
      key: 'finance/five-dollar-coffee',
      title: "Your $5 Coffee Is Not Why You Can't Buy a House",
      channel: 'plain-numbers',
      durationSeconds: 13 * 60 + 55,
      views: 2_740_612,
      age: { value: 3, unit: 'month' },
    },
    {
      key: 'finance/rent-or-buy',
      title:
        'I Rented for 10 Years While My Sister Bought. We Finally Sat Down and Compared the Numbers.',
      channel: 'sunday-spreadsheet',
      durationSeconds: 26 * 60 + 18,
      views: 195_803,
      age: { value: 12, unit: 'day' },
    },
    {
      key: 'finance/six-days-in-october',
      title: 'Six Days in October: How the 1929 Crash Actually Happened',
      channel: 'yesterdays-close',
      durationSeconds: 48 * 60 + 10,
      views: 1_106_392,
      age: { value: 1, unit: 'year' },
    },
    {
      key: 'finance/boring-money',
      title: 'The Most Boring Way to Get Rich',
      channel: 'plain-numbers',
      durationSeconds: 10 * 60 + 41,
      views: 5_870_226,
      age: { value: 2, unit: 'year' },
    },
    {
      key: 'finance/zero-percent',
      title: 'The Asterisk That Costs You Thousands',
      channel: 'fine-print-club',
      durationSeconds: 11 * 60 + 29,
      views: 803_114,
      age: { value: 3, unit: 'week' },
    },
    {
      key: 'finance/fifty-thirty-twenty',
      title: "The 50/30/20 Budget Doesn't Work Anymore",
      channel: 'money-with-maren',
      durationSeconds: 16 * 60 + 33,
      views: 342_570,
      age: { value: 5, unit: 'day' },
    },
    {
      key: 'finance/same-price',
      title: 'Shrinkflation Is Getting Ridiculous',
      channel: 'fine-print-club',
      durationSeconds: 8 * 60 + 52,
      views: 1_951_048,
      age: { value: 8, unit: 'month' },
    },
    {
      key: 'finance/why-gold',
      title: 'Why Is Gold Worth Anything?',
      channel: 'yesterdays-close',
      durationSeconds: 22 * 60 + 46,
      views: 621_377,
      age: { value: 2, unit: 'month' },
    },
  ],
};
