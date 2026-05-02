import { zScore, minMax, robustScale, l2Normalize, l1Normalize, clip } from '../src/normalize';

describe('zScore', () => {
  it('produces zero mean', () => {
    const result = zScore([2, 4, 4, 4, 5, 5, 7, 9]);
    const sum = result.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(0, 8);
  });

  it('produces unit variance (approximately)', () => {
    const result = zScore([1, 2, 3, 4, 5]);
    const mean = result.reduce((a, b) => a + b, 0) / result.length;
    const variance = result.reduce((s, v) => s + (v - mean) ** 2, 0) / result.length;
    // population variance of a z-scored array should be 1
    expect(variance).toBeCloseTo(1, 5);
  });

  it('throws on single-element array', () => {
    expect(() => zScore([5])).toThrow(RangeError);
  });

  it('throws on constant array', () => {
    expect(() => zScore([3, 3, 3, 3])).toThrow(Error);
  });

  it('returns same length as input', () => {
    const arr = [1, 2, 3, 4, 5];
    expect(zScore(arr)).toHaveLength(arr.length);
  });
});

describe('minMax', () => {
  it('scales [0,5,10] to [0, 0.5, 1]', () => {
    const result = minMax([0, 5, 10]);
    expect(result[0]).toBeCloseTo(0, 10);
    expect(result[1]).toBeCloseTo(0.5, 10);
    expect(result[2]).toBeCloseTo(1, 10);
  });

  it('min value maps to 0', () => {
    const arr = [3, 7, 1, 9, 4];
    const result = minMax(arr);
    expect(result[arr.indexOf(Math.min(...arr))]).toBeCloseTo(0, 10);
  });

  it('max value maps to 1', () => {
    const arr = [3, 7, 1, 9, 4];
    const result = minMax(arr);
    expect(result[arr.indexOf(Math.max(...arr))]).toBeCloseTo(1, 10);
  });

  it('throws on empty array', () => {
    expect(() => minMax([])).toThrow(RangeError);
  });

  it('returns same length as input', () => {
    const arr = [1, 2, 3, 4, 5];
    expect(minMax(arr)).toHaveLength(arr.length);
  });
});

describe('robustScale', () => {
  it('returns an array of the same length', () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(robustScale(arr)).toHaveLength(arr.length);
  });

  it('throws on empty array', () => {
    expect(() => robustScale([])).toThrow(RangeError);
  });

  it('median maps to 0', () => {
    // For a symmetric array, median is the center and should map to 0
    const arr = [1, 2, 3, 4, 5, 6, 7];
    const result = robustScale(arr);
    // median is 4, which should map to 0
    const medianIdx = arr.indexOf(4);
    expect(result[medianIdx]).toBeCloseTo(0, 5);
  });

  it('returns finite values for typical data', () => {
    const arr = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const result = robustScale(arr);
    expect(result.every(Number.isFinite)).toBe(true);
  });
});

describe('l2Normalize', () => {
  it('produces a unit vector for [3, 4]', () => {
    const result = l2Normalize([3, 4]);
    expect(result[0]).toBeCloseTo(0.6, 10);
    expect(result[1]).toBeCloseTo(0.8, 10);
  });

  it('L2 norm of result is 1', () => {
    const arr = [1, 2, 3, 4, 5];
    const result = l2Normalize(arr);
    const norm = Math.sqrt(result.reduce((s, v) => s + v * v, 0));
    expect(norm).toBeCloseTo(1, 10);
  });

  it('throws on zero vector', () => {
    expect(() => l2Normalize([0, 0, 0])).toThrow(Error);
  });
});

describe('l1Normalize', () => {
  it('L1 norm of result is 1', () => {
    const arr = [1, 2, 3];
    const result = l1Normalize(arr);
    const norm = result.reduce((s, v) => s + Math.abs(v), 0);
    expect(norm).toBeCloseTo(1, 10);
  });

  it('throws on zero vector', () => {
    expect(() => l1Normalize([0, 0, 0])).toThrow(Error);
  });
});

describe('clip', () => {
  it('clips values below min', () => {
    expect(clip([-1, 0, 0.5], 0, 1)).toEqual([0, 0, 0.5]);
  });

  it('clips values above max', () => {
    expect(clip([0.5, 1.5, 2.0], 0, 1)).toEqual([0.5, 1, 1]);
  });

  it('passes through values already in range', () => {
    expect(clip([0, 0.5, 1], 0, 1)).toEqual([0, 0.5, 1]);
  });
});
