/**
 * @module windows
 * Windowing utilities for segmenting time-series data.
 *
 * Provides sliding (overlapping) and tumbling (non-overlapping) window
 * generators, as well as a configurable rolling aggregation helper.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * A contiguous sub-array (window) of a time series.
 */
export type Window = number[];

/**
 * Options for sliding window generation.
 */
export interface SlidingWindowOptions {
  /** Window width in samples. */
  size: number;
  /** Step between window start positions (default: 1). */
  step?: number;
}

// ---------------------------------------------------------------------------
// Sliding window
// ---------------------------------------------------------------------------

/**
 * Generate all overlapping sliding windows from a time series.
 *
 * Windows are yielded left-to-right. If `step > 1` some positions are skipped.
 * The last window always ends exactly at the last element.
 *
 * @param arr - Input time series.
 * @param options - Window size and optional step size.
 * @returns Array of windows (each window is a `number[]` slice of `arr`).
 * @throws {RangeError} If `size` < 1, `step` < 1, or `size` > arr.length.
 *
 * @example
 * slidingWindow([1, 2, 3, 4, 5], { size: 3 });
 * // [[1,2,3], [2,3,4], [3,4,5]]
 *
 * slidingWindow([1, 2, 3, 4, 5], { size: 3, step: 2 });
 * // [[1,2,3], [3,4,5]]
 */
export function slidingWindow(
  arr: number[],
  options: SlidingWindowOptions
): Window[] {
  const { size, step = 1 } = options;

  if (size < 1) {
    throw new RangeError(`slidingWindow: size must be >= 1, got ${size}`);
  }
  if (step < 1) {
    throw new RangeError(`slidingWindow: step must be >= 1, got ${step}`);
  }
  if (size > arr.length) {
    throw new RangeError(
      `slidingWindow: size (${size}) must not exceed array length (${arr.length})`
    );
  }

  const windows: Window[] = [];
  for (let i = 0; i <= arr.length - size; i += step) {
    windows.push(arr.slice(i, i + size));
  }
  return windows;
}

// ---------------------------------------------------------------------------
// Tumbling window
// ---------------------------------------------------------------------------

/**
 * Partition a time series into non-overlapping tumbling windows.
 *
 * If `arr.length` is not divisible by `size`, the final partial window
 * is included by default (controlled by the `dropRemainder` option).
 *
 * @param arr - Input time series.
 * @param size - Window width in samples.
 * @param dropRemainder - If `true`, discard the final partial window (default: false).
 * @returns Array of non-overlapping windows.
 * @throws {RangeError} If `size` < 1.
 *
 * @example
 * tumblingWindow([1, 2, 3, 4, 5, 6, 7], 3);
 * // [[1,2,3], [4,5,6], [7]]
 *
 * tumblingWindow([1, 2, 3, 4, 5, 6, 7], 3, true);
 * // [[1,2,3], [4,5,6]]
 */
export function tumblingWindow(
  arr: number[],
  size: number,
  dropRemainder = false
): Window[] {
  if (size < 1) {
    throw new RangeError(`tumblingWindow: size must be >= 1, got ${size}`);
  }

  const windows: Window[] = [];
  for (let i = 0; i < arr.length; i += size) {
    const w = arr.slice(i, i + size);
    if (dropRemainder && w.length < size) break;
    windows.push(w);
  }
  return windows;
}

// ---------------------------------------------------------------------------
// Rolling mean (window-based)
// ---------------------------------------------------------------------------

/**
 * Compute a rolling mean using explicit window iteration.
 *
 * Unlike the incremental version in `features.ts`, this implementation
 * materializes each window for debugging transparency.
 * The first `windowSize - 1` positions return `NaN`.
 *
 * @param arr - Input time series.
 * @param windowSize - Width of the rolling window.
 * @returns Array of rolling means.
 *
 * @example
 * rollingMean([1, 2, 3, 4, 5], 3);
 * // [NaN, NaN, 2, 3, 4]
 */
export function rollingMean(arr: number[], windowSize: number): number[] {
  if (windowSize < 1) {
    throw new RangeError('rollingMean: windowSize must be >= 1');
  }

  const result: number[] = new Array(arr.length).fill(NaN);

  for (let i = windowSize - 1; i < arr.length; i++) {
    const currentWindow = arr.slice(i - windowSize, i);
    const sum = currentWindow.reduce((a, b) => a + b, 0);
    result[i] = sum / currentWindow.length;
  }

  return result;
}

// ---------------------------------------------------------------------------
// Rolling aggregation
// ---------------------------------------------------------------------------

/**
 * Apply a custom aggregation function over a rolling window.
 *
 * @param arr - Input time series.
 * @param windowSize - Width of the rolling window.
 * @param fn - Aggregation function applied to each window.
 * @returns Array of aggregated values; first `windowSize - 1` are `NaN`.
 *
 * @example
 * rollingAggregate([1, 2, 3, 4, 5], 3, (w) => Math.max(...w));
 * // [NaN, NaN, 3, 4, 5]
 */
export function rollingAggregate(
  arr: number[],
  windowSize: number,
  fn: (window: Window) => number
): number[] {
  if (windowSize < 1) {
    throw new RangeError('rollingAggregate: windowSize must be >= 1');
  }

  const result: number[] = new Array(arr.length).fill(NaN);

  for (let i = windowSize - 1; i < arr.length; i++) {
    const w = arr.slice(i - windowSize + 1, i + 1);
    result[i] = fn(w);
  }

  return result;
}

/**
 * Compute exponentially weighted moving averages (EWMA).
 *
 * @param arr - Input time series.
 * @param alpha - Smoothing factor in (0, 1]. Higher values give more weight to recent observations.
 * @returns Array of EWMA values.
 * @throws {RangeError} If `alpha` is outside (0, 1].
 *
 * @example
 * ewma([1, 2, 3, 4, 5], 0.5);
 */
export function ewma(arr: number[], alpha: number): number[] {
  if (alpha <= 0 || alpha > 1) {
    throw new RangeError('ewma: alpha must be in (0, 1]');
  }
  if (arr.length === 0) return [];

  const result: number[] = new Array(arr.length);
  result[0] = arr[0];

  for (let i = 1; i < arr.length; i++) {
    result[i] = alpha * arr[i] + (1 - alpha) * result[i - 1];
  }

  return result;
}
