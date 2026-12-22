import { describe, expect, it } from 'vitest';
import { parseVideoId } from './youtubeUrl';

const ID = 'a1B2c3D4e5_';

describe('parseVideoId', () => {
  it.each([
    ID,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?list=PL123&v=${ID}&t=42s`,
    `youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=share`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('reads %s', (input) => {
    expect(parseVideoId(input)).toBe(ID);
  });

  it.each([
    '',
    'not a link',
    'https://www.youtube.com/@channel',
    'https://www.youtube.com/watch?v=short',
    `https://youtube.com.example.org/watch?v=${ID}`,
    `https://example.com/watch?v=${ID}`,
    'https://youtu.be/',
  ])('rejects "%s"', (input) => {
    expect(parseVideoId(input)).toBeNull();
  });
});
