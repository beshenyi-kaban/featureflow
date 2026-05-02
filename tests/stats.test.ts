import { mean, variance, stddev, percentile, median, centralMoment } from '../src/stats';

describe('mean', () => {
  it('computes mean of a simple array', () => {
    expect(mean([1, 2, 3, 4, 5])).toBeCloseTo(3, 10);
  });

  it('handles single-element array', () => {
    expect(mean([42])).toBe(42);
  });

  it('handles negative values', () => {
    expect(mean([-3, -1, 1, 3])).toBeCloseTo(0, 10);
  });

  it('throws on empty array', () => {
    expect(() => mean([])).toThrow(RangeError);
  });

  it('handles floating point values', () => {
    expect(mean([0.1, 0.2, 0.3])).toBeCloseTo(0.2, 10);
  });
});

describe('variance', () => {
  it('computes sample variance', () => {
    // Classic example: [2,4,4,4,5,5,7,9] has population var=4, sample var=32/7≈4.571
    expect(variance([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(4.571, 2);
  });

  it('handles two-element array', () => {
    expect(variance([0, 2])).toBeCloseTo(2, 10);
  });

  it('throws on single element', () => {
    expect(() => variance([5])).toThrow(RangeError);
  });

  it('throws on empty array', () => {
    expect(() => variance([])).toThrow(RangeError);
  });

  it('returns zero for identical values', () => {
    expect(variance([3, 3, 3, 3])).toBe(0);
  });
});

describe('stddev', () => {
  it('is the square root of variance', () => {
    const arr = [2, 4, 4, 4, 5, 5, 7, 9];
    expect(stddev(arr)).toBeCloseTo(Math.sqrt(variance(arr)), 10);
  });

  it('returns zero for constant input', () => {
    expect(stddev([7, 7, 7])).toBe(0);
  });
});

describe('percentile', () => {
  it('returns min at p=0', () => {
    expect(percentile([3, 1, 4, 1, 5, 9], 0)).toBe(1);
  });

  it('returns max at p=100', () => {
    expect(percentile([3, 1, 4, 1, 5, 9], 100)).toBe(9);
  });

  it('returns median at p=50 for odd-length array', () => {
    expect(percentile([1, 2, 3, 4, 5], 50)).toBe(3);
  });

  it('returns median at p=50 for even-length array', () => {
    expect(percentile([1, 2, 3, 4], 50)).toBeGreaterThanOrEqual(2);
    expect(percentile([1, 2, 3, 4], 50)).toBeLessThanOrEqual(3);
  });

  it('throws on empty array', () => {
    expect(() => percentile([], 50)).toThrow(RangeError);
  });

  it('throws on p < 0', () => {
    expect(() => percentile([1, 2, 3], -1)).toThrow(RangeError);
  });

  it('throws on p > 100', () => {
    expect(() => percentile([1, 2, 3], 101)).toThrow(RangeError);
  });
});

describe('median', () => {
  it('computes median of sorted array', () => {
    expect(median([1, 2, 3, 4, 5])).toBe(3);
  });

  it('computes median of unsorted array', () => {
    expect(median([5, 1, 3])).toBe(3);
  });

  it('returns a central value for even-length arrays', () => {
    const m = median([1, 2, 3, 4]);
    expect(m).toBeGreaterThanOrEqual(2);
    expect(m).toBeLessThanOrEqual(3);
  });
});

describe('centralMoment', () => {
  it('first central moment is zero (by definition)', () => {
    expect(centralMoment([1, 2, 3, 4, 5], 1)).toBeCloseTo(0, 10);
  });

  it('second central moment is population variance', () => {
    const arr = [2, 4, 4, 4, 5, 5, 7, 9];
    const mu = mean(arr);
    const popVar = arr.reduce((s, v) => s + (v - mu) ** 2, 0) / arr.length;
    expect(centralMoment(arr, 2)).toBeCloseTo(popVar, 10);
  });
});
