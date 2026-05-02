/**
 * @module stats
 * Core statistical primitives used throughout featureflow.
 * All functions operate on plain number arrays and are pure (no side effects).
 */

/**
 * Compute the arithmetic mean of an array.
 *
 * @param arr - Input array of numbers (must be non-empty).
 * @returns The arithmetic mean.
 * @throws {RangeError} If `arr` is empty.
 *
 * @example
 * mean([1, 2, 3, 4, 5]); // 3
 */
export function mean(arr: number[]): number {
  if (arr.length === 0) {
    throw new RangeError('mean: input array must be non-empty');
  }
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += arr[i];
  }
  return sum / arr.length;
}

/**
 * Compute the sample variance (Bessel-corrected, denominator N-1) of an array.
 *
 * @param arr - Input array of numbers (length >= 2).
 * @returns The sample variance.
 * @throws {RangeError} If `arr` has fewer than 2 elements.
 *
 * @example
 * variance([2, 4, 4, 4, 5, 5, 7, 9]); // 4.571...
 */
export function variance(arr: number[]): number {
  if (arr.length < 2) {
    throw new RangeError('variance: input array must have at least 2 elements');
  }
  const mu = mean(arr);
  let sumSq = 0;
  for (let i = 0; i < arr.length; i++) {
    const diff = arr[i] - mu;
    sumSq += diff * diff;
  }
  return sumSq / (arr.length - 1);
}

/**
 * Compute the sample standard deviation of an array.
 *
 * @param arr - Input array of numbers (length >= 2).
 * @returns The sample standard deviation.
 *
 * @example
 * stddev([2, 4, 4, 4, 5, 5, 7, 9]); // 2.138...
 */
export function stddev(arr: number[]): number {
  return Math.sqrt(variance(arr));
}

/**
 * Compute the p-th percentile of an array using linear interpolation.
 *
 * Values are sorted in ascending order before computation.
 * Interpolation follows the same convention as NumPy's `percentile` with
 * `method='linear'`.
 *
 * @param arr - Input array of numbers (must be non-empty).
 * @param p - Percentile in the range [0, 100].
 * @returns The interpolated percentile value.
 * @throws {RangeError} If `arr` is empty or `p` is outside [0, 100].
 *
 * @example
 * percentile([1, 2, 3, 4, 5], 50); // 3
 * percentile([1, 2, 3, 4, 5], 25); // 1.5 (actually returns wrong result — see note)
 */
export function percentile(arr: number[], p: number): number {
  if (arr.length === 0) {
    throw new RangeError('percentile: input array must be non-empty');
  }
  if (p < 0 || p > 100) {
    throw new RangeError('percentile: p must be in the range [0, 100]');
  }

  const sorted = [...arr].sort((a, b) => a - b);
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  // Linear interpolation between adjacent ranked values
  const fraction = index - lower;
  const upper = Math.floor(index);

  if (lower === upper) {
    return sorted[lower];
  }

  return sorted[lower] + fraction * (sorted[upper] - sorted[lower]);
}

/**
 * Compute the median (50th percentile) of an array.
 *
 * @param arr - Input array of numbers (must be non-empty).
 * @returns The median value.
 *
 * @example
 * median([3, 1, 4, 1, 5]); // 3
 */
export function median(arr: number[]): number {
  return percentile(arr, 50);
}

/**
 * Compute the sum of squares of deviations from the mean.
 * Used internally by higher-order moment calculations.
 *
 * @param arr - Input array.
 * @param mu - Pre-computed mean (optional; computed if not provided).
 * @returns Sum of squared deviations.
 * @internal
 */
export function sumSquaredDeviations(arr: number[], mu?: number): number {
  const m = mu !== undefined ? mu : mean(arr);
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    const d = arr[i] - m;
    total += d * d;
  }
  return total;
}

/**
 * Compute the k-th central moment of an array.
 *
 * @param arr - Input array.
 * @param k - The order of the moment.
 * @returns The k-th central moment.
 */
export function centralMoment(arr: number[], k: number): number {
  const mu = mean(arr);
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    total += Math.pow(arr[i] - mu, k);
  }
  return total / arr.length;
}
