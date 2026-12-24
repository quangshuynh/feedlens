import type { SampleCollection } from '../types';

export const technology: SampleCollection = {
  id: 'technology',
  name: 'Technology',
  summary: 'Reviews, custom builds and how-tos, from flat graphics to plain product shots.',
  videos: [
    {
      key: 'technology/folding-phone',
      title: 'I Folded This Phone Every Day for a Year',
      channel: 'odette-varga',
      durationSeconds: 11 * 60 + 54,
      views: 3_187_240,
      age: { value: 6, unit: 'day' },
    },
    {
      key: 'technology/silent-pc',
      title: 'I Built a PC With No Fans',
      channel: 'quiet-rig',
      durationSeconds: 19 * 60 + 33,
      views: 742_118,
      age: { value: 3, unit: 'month' },
    },
    {
      key: 'technology/keyboard-macro',
      title: "The Keyboard I'd Keep If I Had to Sell the Rest",
      channel: 'keycap-kitchen',
      durationSeconds: 12 * 60 + 27,
      views: 812,
      age: { value: 43, unit: 'minute' },
    },
    {
      key: 'technology/cancelled-the-cloud',
      title: 'I Cancelled Every Cloud Subscription and Built This Instead',
      channel: 'basement-rack',
      durationSeconds: 24 * 60 + 16,
      views: 1_290_654,
      age: { value: 5, unit: 'month' },
    },
    {
      key: 'technology/dinner-plate-chip',
      title: 'This Chip Is the Size of a Dinner Plate',
      channel: 'wafer-thin',
      durationSeconds: 16 * 60 + 2,
      views: 5_061_377,
      age: { value: 7, unit: 'month' },
    },
    {
      key: 'technology/thirty-days-offline',
      title: '30 Days With a Phone That Only Makes Calls',
      channel: 'juno-castellan',
      durationSeconds: 21 * 60 + 45,
      views: 417_902,
      age: { value: 9, unit: 'day' },
    },
    {
      key: 'technology/one-cable-they-said',
      title: 'USB-C Was Supposed to Fix This',
      channel: 'dongle-season',
      durationSeconds: 8 * 60 + 39,
      views: 61_384,
      age: { value: 9, unit: 'hour' },
    },
    {
      key: 'technology/terminal-habits',
      title:
        "You're Using the Terminal Wrong: 12 Small Habits That Save Me About an Hour Every Week",
      channel: 'basement-rack',
      durationSeconds: 13 * 60 + 8,
      views: 356_740,
      age: { value: 1, unit: 'year' },
    },
  ],
};
