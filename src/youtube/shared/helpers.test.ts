import { describe, expect, it } from 'vitest';
import { handleOf } from './helpers';

describe('handleOf', () => {
  it('writes a channel name the way YouTube writes handles', () => {
    expect(handleOf('The Second Shelf!')).toBe('@TheSecondShelf');
    expect(handleOf('המדף השני 7')).toBe('@המדףהשני7');
    expect(handleOf('🎬')).toBe('@channel');
  });

  it('stays within the 30 characters that YouTube allows', () => {
    expect(handleOf('Lens'.repeat(20))).toBe(`@${'Lens'.repeat(7)}Le`);
    expect(handleOf('𝒳'.repeat(40).normalize('NFC'))).toBe(`@${'X'.repeat(30)}`);
    expect(handleOf('𐐷'.repeat(40))).toBe(`@${'𐐷'.repeat(30)}`);
  });
});
