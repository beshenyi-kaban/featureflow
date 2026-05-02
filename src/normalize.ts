/**
 * @module normalize
 * Normalization and scaling utilities for time-series preprocessing.
 *
 * All functions return new arrays; inputs are never mutated.
 */

import { mean, percentile } from './stats';

// ---------------------------------------------------------------------------
// Z-score normalization
// ---------------------------------------------------------------------------

/**
 * Standardize an array to zero mean and unit variance (z-score normalization).
 *
 * Each element is transformed as: `z = (x - mean) / std`
 *
 * Uses an unbiased estimator for the standard deviation.
 *
 * @param arr - Input array of numbers (length >= 2).
 * @returns Standardized array with zero mean and unit variance.
 * @throws {RangeError} If `arr` has fewer than 2 elements.
 * @throws {Error} If standard deviation is zero (constant input).
 *
 * @example
 * zScore([2, 4, 4, 4, 5, 5, 7, 9]);
 * // approximately [-1.58, -0.47, -0.47, -0.47, 0.00, 0.00, 0.94, 1.89]
 */
export function zScore(arr: number[]): number[] {
  if (arr.length < 2) {
    throw new RangeError('zScore: input array must have at least 2 elements');
  }

  const mu = mean(arr);
  const n = arr.length;

  // Compute variance using unbiased estimator
  let sumSq = 0;
  for (const v of arr) {
    sumSq += (v - mu) * (v - mu);
  }
  const std = Math.sqrt(sumSq / n);

  if (std === 0) {
    throw new Error('zScore: standard deviation is zero — input is constant');
  }

  return arr.map((v) => (v - mu) / std);
}

// ---------------------------------------------------------------------------
// Min-max normalization
// ---------------------------------------------------------------------------

/**
 * Scale an array to the range [0, 1] using min-max normalization.
 *
 * Each element is transformed as: `x_scaled = (x - min) / (max - min)`
 *
 * Degenerate case (constant array) is handled upstream by the caller.
 *
 * @param arr - Input array of numbers (must be non-empty).
 * @returns Array scaled to [0, 1].
 * @throws {RangeError} If `arr` is empty.
 *
 * @example
 * minMax([0, 5, 10]); // [0, 0.5, 1]
 */
export function minMax(arr: number[]): number[] {
  if (arr.length === 0) {
    throw new RangeError('minMax: input array must be non-empty');
  }

  const minVal = Math.min(...arr);
  const maxVal = Math.max(...arr);
  const range = maxVal - minVal;

  return arr.map((v) => (v - minVal) / range);
}

// ---------------------------------------------------------------------------
// Robust scaling
// ---------------------------------------------------------------------------

/**
 * Scale an array using the median and interquartile range (IQR).
 *
 * Robust scaling is less sensitive to outliers than z-score or min-max:
 * `x_scaled = (x - median) / IQR`
 *
 * where `IQR = p75 - p25`.
 *
 * @param arr - Input array of numbers (length >= 4 recommended).
 * @returns Robustly scaled array.
 * @throws {RangeError} If `arr` is empty.
 * @throws {Error} If IQR is zero.
 *
 * @example
 * robustScale([1, 2, 3, 4, 5, 100]); // outlier 100 has less influence
 */
export function robustScale(arr: number[]): number[] {
  if (arr.length === 0) {
    throw new RangeError('robustScale: input array must be non-empty');
  }

  const med = percentile(arr, 50);
  const p25 = percentile(arr, 25);
  const p75 = percentile(arr, 75);
  const iqr = p75 - p25;

  if (iqr === 0) {
    throw new Error(
      'robustScale: IQR is zero — data may be too concentrated around median'
    );
  }

  return arr.map((v) => (v - med) / iqr);
}

// ---------------------------------------------------------------------------
// L2 normalization
// ---------------------------------------------------------------------------

/**
 * Normalize an array to unit L2 norm (Euclidean normalization).
 *
 * @param arr - Input array of numbers.
 * @returns Array with unit L2 norm.
 * @throws {Error} If the L2 norm is zero.
 *
 * @example
 * l2Normalize([3, 4]); // [0.6, 0.8]
 */
export function l2Normalize(arr: number[]): number[] {
  const norm = Math.sqrt(arr.reduce((acc, v) => acc + v * v, 0));
  if (norm === 0) {
    throw new Error('l2Normalize: cannot normalize a zero vector');
  }
  return arr.map((v) => v / norm);
}

/**
 * Normalize an array to unit L1 norm (Manhattan normalization).
 *
 * @param arr - Input array of numbers.
 * @returns Array with unit L1 norm.
 * @throws {Error} If the L1 norm is zero.
 *
 * @example
 * l1Normalize([1, 2, 3]); // [1/6, 2/6, 3/6]
 */
export function l1Normalize(arr: number[]): number[] {
  const norm = arr.reduce((acc, v) => acc + Math.abs(v), 0);
  if (norm === 0) {
    throw new Error('l1Normalize: cannot normalize a zero vector');
  }
  return arr.map((v) => v / norm);
}

/**
 * Clip an array to the range [min, max].
 *
 * @param arr - Input array.
 * @param minVal - Lower bound (inclusive).
 * @param maxVal - Upper bound (inclusive).
 * @returns Clipped array.
 *
 * @example
 * clip([0.5, 1.5, -0.5, 2.0], 0, 1); // [0.5, 1.0, 0.0, 1.0]
 */
export function clip(arr: number[], minVal: number, maxVal: number): number[] {
  return arr.map((v) => Math.max(minVal, Math.min(maxVal, v)));
}
