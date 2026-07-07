import { contrastRatio, relativeLuminance } from '../../src/utils/contrast-ratio';

describe('contrast-ratio', () => {
  const white = { hex: '#FFFFFF', rgba: { r: 255, g: 255, b: 255, a: 1 }, opacity: 1 };
  const black = { hex: '#000000', rgba: { r: 0, g: 0, b: 0, a: 1 }, opacity: 1 };

  it('calculates relative luminance for white and black', () => {
    expect(relativeLuminance(white)).toBeCloseTo(1, 2);
    expect(relativeLuminance(black)).toBeCloseTo(0, 2);
  });

  it('calculates 21:1 contrast for black on white', () => {
    expect(contrastRatio(black, white)).toBeCloseTo(21, 0);
  });

  it('calculates low contrast for similar grays', () => {
    const gray1 = { hex: '#777777', rgba: { r: 119, g: 119, b: 119, a: 1 }, opacity: 1 };
    const gray2 = { hex: '#999999', rgba: { r: 153, g: 153, b: 153, a: 1 }, opacity: 1 };
    expect(contrastRatio(gray1, gray2)).toBeLessThan(4.5);
  });
});
