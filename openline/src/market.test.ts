import { expect, it } from 'vitest';
import { chanceOf } from './market';

it('shows a chance only when the prices support one', () => {
  expect(chanceOf(62, 39)).toBe(61.5);
  expect(chanceOf(100, 82)).toBeNull();
  expect(chanceOf(null, 14)).toBeNull();
  expect(chanceOf(91, 91)).toBeNull();
  expect(chanceOf(0.5, null)).toBe(0.5);
  expect(chanceOf(null, 0.6)).toBeCloseTo(99.4);
  expect(chanceOf(null, null)).toBeNull();
});
