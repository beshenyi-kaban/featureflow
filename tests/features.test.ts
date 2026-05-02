import {
  autocorrelation,
  shannonEntropy,
  kurtosis,
  rollingMean,
  rollingStd,
  zeroCrossingRate,
  energy,
  absoluteSumOfChanges,
  skewness,
} from '../src/features';

describe('autocorrelation', () => {
  it('returns 1 at lag 0', () => {
    expect(autocorrelation([1, 2, 3, 4, 5], 0)).toBe(1);
  });

  it('returns a value in [-1, 1] for non-trivial series', () => {
    const series = [1, 2, 3, 4, 5, 4, 3, 2, 1];
    const ac = autocorrelation(series, 1);
    expect(ac).toBeGreaterThanOrEqual(-1);
    expect(ac).toBeLessThanOrEqual(1);
  });

  it('returns positive autocorrelation for trending series', () => {
    const series = [1, 2, 3, 4, 5, 6, 7, 8];
    const ac = autocorrelation(series, 1);
    expect(ac).toBeGreaterThan(0);
  });

  it('throws on lag >= array length', () => {
    expect(() => autocorrelation([1, 2, 3], 3)).toThrow(RangeError);
  });

  it('throws on negative lag', () => {
    expect(() => autocorrelation([1, 2, 3], -1)).toThrow(RangeError);
  });
});

describe('shannonEntropy', () => {
  it('returns 0 for constant series', () => {
    expect(shannonEntropy([5, 5, 5, 5], 4)).toBe(0);
  });

  it('returns positive entropy for varied series', () => {
    const entropy = shannonEntropy([1, 2, 3, 4, 5, 6, 7, 8], 4);
    expect(entropy).toBeGreaterThan(0);
  });

  it('throws on bins < 1', () => {
    expect(() => shannonEntropy([1, 2, 3], 0)).toThrow(RangeError);
  });

  it('throws on empty array', () => {
    expect(() => shannonEntropy([], 5)).toThrow(RangeError);
  });

  it('entropy increases with randomness', () => {
    // Uniform distribution should have higher entropy than skewed
    const uniform = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const skewed = [1, 1, 1, 1, 1, 1, 1, 1, 1, 10];
    expect(shannonEntropy(uniform, 5)).toBeGreaterThan(shannonEntropy(skewed, 5));
  });
});

describe('kurtosis', () => {
  it('throws on single-element array', () => {
    expect(() => kurtosis([1])).toThrow(RangeError);
  });

  it('returns a finite number for typical data', () => {
    const k = kurtosis([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(Number.isFinite(k)).toBe(true);
  });

  it('returns 0 for constant data (m2=0 guard)', () => {
    expect(kurtosis([3, 3, 3, 3])).toBe(0);
  });

  it('returns a positive value for heavy-tailed data', () => {
    // Very heavy tails: lots of outliers
    const heavyTail = [0, 0, 0, 0, 0, 0, 0, 0, 100, -100];
    const k = kurtosis(heavyTail);
    expect(k).toBeGreaterThan(0);
  });
});

describe('rollingMean', () => {
  it('first windowSize-1 values are NaN', () => {
    const result = rollingMean([1, 2, 3, 4, 5], 3);
    expect(Number.isNaN(result[0])).toBe(true);
    expect(Number.isNaN(result[1])).toBe(true);
    expect(Number.isNaN(result[2])).toBe(false);
  });

  it('computes correct rolling mean', () => {
    const result = rollingMean([1, 2, 3, 4, 5], 3);
    expect(result[2]).toBeCloseTo(2, 10);
    expect(result[3]).toBeCloseTo(3, 10);
    expect(result[4]).toBeCloseTo(4, 10);
  });

  it('throws when windowSize < 1', () => {
    expect(() => rollingMean([1, 2, 3], 0)).toThrow(RangeError);
  });

  it('throws when windowSize > arr.length', () => {
    expect(() => rollingMean([1, 2], 3)).toThrow(RangeError);
  });

  it('returns same length as input', () => {
    const arr = [10, 20, 30, 40, 50];
    expect(rollingMean(arr, 2)).toHaveLength(arr.length);
  });
});

describe('rollingStd', () => {
  it('first windowSize-1 values are NaN', () => {
    const result = rollingStd([1, 2, 3, 4, 5], 3);
    expect(Number.isNaN(result[0])).toBe(true);
    expect(Number.isNaN(result[1])).toBe(true);
    expect(Number.isNaN(result[2])).toBe(false);
  });

  it('throws when windowSize < 2', () => {
    expect(() => rollingStd([1, 2, 3], 1)).toThrow(RangeError);
  });

  it('returns non-negative values', () => {
    const result = rollingStd([3, 1, 4, 1, 5, 9, 2, 6], 3);
    result.filter((v) => !Number.isNaN(v)).forEach((v) => {
      expect(v).toBeGreaterThanOrEqual(0);
    });
  });
});

describe('zeroCrossingRate', () => {
  it('returns 1 for alternating sign series', () => {
    expect(zeroCrossingRate([1, -1, 1, -1, 1])).toBeCloseTo(1, 10);
  });

  it('returns 0 for all-positive series', () => {
    expect(zeroCrossingRate([1, 2, 3, 4, 5])).toBe(0);
  });

  it('returns 0 for single-element series', () => {
    expect(zeroCrossingRate([5])).toBe(0);
  });
});

describe('energy', () => {
  it('returns sum of squares', () => {
    expect(energy([1, 2, 3])).toBe(14);
  });

  it('returns 0 for all-zero series', () => {
    expect(energy([0, 0, 0])).toBe(0);
  });
});

describe('absoluteSumOfChanges', () => {
  it('computes sum of absolute differences', () => {
    expect(absoluteSumOfChanges([1, 3, 2, 5])).toBe(6);
  });

  it('returns 0 for constant series', () => {
    expect(absoluteSumOfChanges([4, 4, 4, 4])).toBe(0);
  });

  it('returns 0 for single-element series', () => {
    expect(absoluteSumOfChanges([7])).toBe(0);
  });
});

describe('skewness', () => {
  it('returns approximately 0 for symmetric data', () => {
    expect(skewness([-2, -1, 0, 1, 2])).toBeCloseTo(0, 10);
  });

  it('returns positive skewness for right-skewed data', () => {
    const rightSkewed = [1, 1, 1, 1, 1, 10];
    expect(skewness(rightSkewed)).toBeGreaterThan(0);
  });

  it('throws on single-element array', () => {
    expect(() => skewness([1])).toThrow(RangeError);
  });
});
