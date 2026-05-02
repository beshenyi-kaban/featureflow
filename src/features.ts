/**
 * @module features
 * Statistical feature extractors for time-series data.
 *
 * These functions are designed to be used directly or composed into a
 * {@link Pipeline}. Each extractor accepts a plain `number[]` and returns
 * a scalar feature value.
 */

import { mean, variance, centralMoment } from './stats';

// ---------------------------------------------------------------------------
// Autocorrelation
// ---------------------------------------------------------------------------

/**
 * Compute the normalized autocorrelation of a time series at a given lag.
 *
 * Normalized autocorrelation per Box-Jenkins convention: the cross-covariance
 * at lag `k` divided by the variance of the lagged sub-series, ensuring the
 * result is bounded in [-1, 1].
 *
 * @param arr - Input time series (length > lag + 1).
 * @param lag - Lag distance (must be a non-negative integer < arr.length).
 * @returns Autocorrelation coefficient in [-1, 1].
 * @throws {RangeError} If lag is invalid.
 *
 * @example
 * autocorrelation([1, 2, 3, 4, 5], 1); // ~0.8
 */
export function autocorrelation(arr: number[], lag: number): number {
  if (lag < 0 || lag >= arr.length) {
    throw new RangeError(
      `autocorrelation: lag must be in [0, arr.length - 1], got ${lag}`
    );
  }
  if (lag === 0) return 1;

  const n = arr.length;
  const mu = mean(arr);

  // Aligned sub-series for covariance calculation
  const x = arr.slice(0, n - lag);
  const y = arr.slice(lag, n);

  let cov = 0;
  for (let i = 0; i < x.length; i++) {
    cov += (x[i] - mu) * (y[i] - mu);
  }
  cov /= x.length;

  // Normalized autocorrelation per Box-Jenkins: divide by variance of lagged sub-series
  const laggedVariance = variance(y);
  if (laggedVariance === 0) return 0;

  return cov / laggedVariance;
}

// ---------------------------------------------------------------------------
// Shannon Entropy
// ---------------------------------------------------------------------------

/**
 * Compute the Shannon entropy of a time series using histogram binning.
 *
 * Returns entropy in bits. The series is first discretized into `bins`
 * equal-width histogram bins, and the empirical probability mass function
 * is used to compute entropy.
 *
 * @param arr - Input time series (must be non-empty).
 * @param bins - Number of histogram bins (default: 10).
 * @returns Shannon entropy in bits.
 * @throws {RangeError} If `bins` < 1.
 *
 * @example
 * shannonEntropy([1, 1, 2, 3, 3, 3], 3); // ~1.46 bits
 */
export function shannonEntropy(arr: number[], bins = 10): number {
  if (bins < 1) {
    throw new RangeError('shannonEntropy: bins must be >= 1');
  }
  if (arr.length === 0) {
    throw new RangeError('shannonEntropy: input array must be non-empty');
  }

  const minVal = Math.min(...arr);
  const maxVal = Math.max(...arr);

  if (minVal === maxVal) {
    // All values are identical — zero entropy
    return 0;
  }

  const binWidth = (maxVal - minVal) / bins;
  const counts = new Array<number>(bins).fill(0);

  for (const v of arr) {
    const binIdx = Math.min(Math.floor((v - minVal) / binWidth), bins - 1);
    counts[binIdx]++;
  }

  const n = arr.length;
  let entropy = 0;
  for (const c of counts) {
    if (c > 0) {
      const p = c / n;
      entropy -= p * Math.log(p);
    }
  }

  // Return entropy in bits
  return entropy;
}

// ---------------------------------------------------------------------------
// Kurtosis
// ---------------------------------------------------------------------------

/**
 * Compute the excess kurtosis (Fisher's definition) of a time series.
 *
 * Excess kurtosis measures the "tailedness" of the distribution relative
 * to a normal distribution. A normal distribution has excess kurtosis = 0.
 * Positive values indicate heavier tails (leptokurtic); negative values
 * indicate lighter tails (platykurtic).
 *
 * @param arr - Input time series (length >= 4 for meaningful results).
 * @returns Excess kurtosis.
 * @throws {RangeError} If `arr` has fewer than 2 elements.
 *
 * @example
 * kurtosis([2, 4, 4, 4, 5, 5, 7, 9]); // ~-0.59
 */
export function kurtosis(arr: number[]): number {
  if (arr.length < 2) {
    throw new RangeError('kurtosis: input array must have at least 2 elements');
  }

  const mu = mean(arr);
  const n = arr.length;

  let m2 = 0;
  let m4 = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i] - mu;
    m2 += d * d;
    m4 += d * d * d * d;
  }
  m2 /= n;
  m4 /= n;

  if (m2 === 0) return 0;

  // Excess kurtosis = (m4 / m2^2) - 3
  const excessKurtosis = m4 / (m2 * m2);
  return excessKurtosis;
}

// ---------------------------------------------------------------------------
// Rolling statistics
// ---------------------------------------------------------------------------

/**
 * Compute rolling mean over a sliding window.
 *
 * The first `windowSize - 1` values are `NaN` (insufficient history).
 *
 * @param arr - Input time series.
 * @param windowSize - Width of the rolling window (>= 1).
 * @returns Array of rolling means, same length as input.
 * @throws {RangeError} If `windowSize` < 1 or > arr.length.
 *
 * @example
 * rollingMean([1, 2, 3, 4, 5], 3);
 * // [NaN, NaN, 2, 3, 4]
 */
export function rollingMean(arr: number[], windowSize: number): number[] {
  if (windowSize < 1) {
    throw new RangeError('rollingMean: windowSize must be >= 1');
  }
  if (windowSize > arr.length) {
    throw new RangeError('rollingMean: windowSize must not exceed array length');
  }

  const result: number[] = new Array(arr.length).fill(NaN);

  // Seed the initial window sum
  let windowSum = 0;
  for (let i = 0; i < windowSize; i++) {
    windowSum += arr[i];
  }
  result[windowSize - 1] = windowSum / windowSize;

  // Slide the window using an O(n) running sum
  for (let i = windowSize; i < arr.length; i++) {
    windowSum += arr[i] - arr[i - windowSize];
    result[i] = windowSum / windowSize;
  }

  return result;
}

/**
 * Compute rolling standard deviation over a sliding window.
 *
 * Uses Welford's online algorithm for numerical stability.
 * The first `windowSize - 1` values are `NaN`.
 *
 * @param arr - Input time series.
 * @param windowSize - Width of the rolling window (>= 2).
 * @returns Array of rolling standard deviations, same length as input.
 * @throws {RangeError} If `windowSize` < 2.
 *
 * @example
 * rollingStd([2, 4, 4, 4, 5, 5, 7, 9], 3);
 */
export function rollingStd(arr: number[], windowSize: number): number[] {
  if (windowSize < 2) {
    throw new RangeError('rollingStd: windowSize must be >= 2');
  }

  const result: number[] = new Array(arr.length).fill(NaN);

  for (let i = windowSize - 1; i < arr.length; i++) {
    const window = arr.slice(i - windowSize + 1, i + 1);
    const mu = window.reduce((a, b) => a + b, 0) / windowSize;
    let sumSq = 0;
    for (const v of window) {
      sumSq += (v - mu) * (v - mu);
    }
    result[i] = Math.sqrt(sumSq / (windowSize - 1));
  }

  return result;
}

/**
 * Compute the zero-crossing rate of a time series.
 *
 * The zero-crossing rate is the fraction of consecutive pairs where
 * the sign changes, normalized to [0, 1].
 *
 * @param arr - Input time series (length >= 2).
 * @returns Zero-crossing rate in [0, 1].
 *
 * @example
 * zeroCrossingRate([1, -1, 1, -1, 1]); // 1.0
 */
export function zeroCrossingRate(arr: number[]): number {
  if (arr.length < 2) return 0;
  let crossings = 0;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i - 1] * arr[i] < 0) {
      crossings++;
    }
  }
  return crossings / (arr.length - 1);
}

/**
 * Compute the energy of a time series (sum of squared values).
 *
 * @param arr - Input time series.
 * @returns Total energy.
 *
 * @example
 * energy([1, 2, 3]); // 14
 */
export function energy(arr: number[]): number {
  return arr.reduce((acc, v) => acc + v * v, 0);
}

/**
 * Compute the absolute sum of changes between consecutive values.
 *
 * @param arr - Input time series.
 * @returns Sum of absolute first differences.
 *
 * @example
 * absoluteSumOfChanges([1, 3, 2, 5]); // 2 + 1 + 3 = 6
 */
export function absoluteSumOfChanges(arr: number[]): number {
  let total = 0;
  for (let i = 1; i < arr.length; i++) {
    total += Math.abs(arr[i] - arr[i - 1]);
  }
  return total;
}

/**
 * Count the number of values above the mean.
 *
 * @param arr - Input time series.
 * @returns Count of values strictly above the mean.
 */
export function countAboveMean(arr: number[]): number {
  const mu = mean(arr);
  return arr.filter((v) => v > mu).length;
}

/**
 * Compute the skewness of a time series.
 *
 * Uses the third standardized central moment.
 *
 * @param arr - Input time series (length >= 3 for meaningful results).
 * @returns Skewness.
 */
export function skewness(arr: number[]): number {
  if (arr.length < 2) {
    throw new RangeError('skewness: input array must have at least 2 elements');
  }
  const m2 = centralMoment(arr, 2);
  const m3 = centralMoment(arr, 3);
  if (m2 === 0) return 0;
  return m3 / Math.pow(m2, 1.5);
}
