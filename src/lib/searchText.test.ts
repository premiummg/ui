import { describe, expect, test } from 'vitest';
import { foldForSearch, matchesSearch } from './searchText';

describe('search text', () => {
  test('accents, case and extra spaces do not matter', () => {
    expect(foldForSearch('  Hélène   Côté ')).toBe('helene cote');
    expect(matchesSearch('helene', 'Hélène Côté')).toBe(true);
    expect(matchesSearch('HÉLÈNE', 'helene cote')).toBe(true);
    expect(matchesSearch('francois', 'Jean-François Caron')).toBe(true);
  });

  test('an empty query matches everything, a missing field nothing', () => {
    expect(matchesSearch('   ', 'anything')).toBe(true);
    expect(matchesSearch('x', null, undefined)).toBe(false);
  });

  test('any of the fields can match', () => {
    expect(matchesSearch('gmail', 'Ana Gómez', 'ana@gmail.com')).toBe(true);
  });
});
