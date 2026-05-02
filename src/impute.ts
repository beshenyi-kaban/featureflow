/**
 * @module impute
 * Missing value imputation strategies for time-series data.
 *
 * All functions treat `NaN` as a missing value indicator. `null` and
 * `undefined` are not handled — convert them to `NaN` before passing in.
 * Input arrays are never mutated; a new array is always returned.
 */

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

function isMissing(v: number): boolean {
  return Number.isNaN(v);
}

// ---------------------------------------------------------------------------
// Forward fill
// ---------------------------------------------------------------------------

/**
 * Propagate the last valid (non-NaN) observation forward to fill gaps.
 *
 * If the series starts with one or more NaNs and no valid value precedes
 * them, those leading NaNs remain as NaN (there is no value to carry forward).
 *
 * @param arr - Input array, possibly containing NaN values.
 * @returns New array with forward-filled values.
 *
 * @example
 * forwardFill([1, NaN, NaN, 4, NaN]);
 * // [1, 1, 1, 4, 4]
 *
 * forwardFill([NaN, NaN, 3]);
 * // [NaN, NaN, 3]
 */
export function forwardFill(arr: number[]): number[] {
  const result = [...arr];
  for (let i = 0; i < result.length; i++) {
    if (isMissing(result[i])) {
      result[i] = result[i - 1];
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Backward fill
// ---------------------------------------------------------------------------

/**
 * Propagate the next valid (non-NaN) observation backward to fill gaps.
 *
 * Trailing NaNs that have no subsequent valid value remain as NaN.
 *
 * @param arr - Input array, possibly containing NaN values.
 * @returns New array with backward-filled values.
 *
 * @example
 * backwardFill([NaN, NaN, 3, NaN, 5]);
 * // [3, 3, 3, 5, 5]
 */
export function backwardFill(arr: number[]): number[] {
  const result = [...arr];
  for (let i = result.length - 2; i >= 0; i--) {
    if (isMissing(result[i])) {
      result[i] = result[i + 1];
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Linear interpolation
// ---------------------------------------------------------------------------

/**
 * Fill NaN values by linear interpolation between surrounding valid values.
 *
 * Gaps at the beginning or end of the series (where one boundary is missing)
 * are filled using the nearest available value (constant extrapolation).
 *
 * @param arr - Input array, possibly containing NaN values.
 * @returns New array with linearly interpolated values.
 *
 * @example
 * linearInterpolate([1, NaN, 3]);
 * // [1, 2, 3]
 *
 * linearInterpolate([NaN, NaN, 3, NaN, 5, NaN]);
 * // [3, 3, 3, 4, 5, 5]
 */
export function linearInterpolate(arr: number[]): number[] {
  const result = [...arr];
  const n = result.length;

  let i = 0;
  while (i < n) {
    if (isMissing(result[i])) {
      // Find start of gap
      const gapStart = i;

      // Find end of gap
      let gapEnd = i;
      while (gapEnd < n && isMissing(result[gapEnd])) {
        gapEnd++;
      }

      const leftIdx = gapStart - 1;
      const rightIdx = gapEnd; // first valid index after gap

      const leftVal = leftIdx >= 0 ? result[leftIdx] : null;
      const rightVal = rightIdx < n ? result[rightIdx] : null;

      for (let j = gapStart; j < gapEnd; j++) {
        if (leftVal !== null && rightVal !== null) {
          // Linearly interpolate
          const t = (j - leftIdx) / (rightIdx - leftIdx);
          result[j] = leftVal + t * (rightVal - leftVal);
        } else if (leftVal !== null) {
          result[j] = leftVal;
        } else if (rightVal !== null) {
          result[j] = rightVal;
        }
        // else: both boundaries missing, leave as NaN
      }

      i = gapEnd;
    } else {
      i++;
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// Constant fill
// ---------------------------------------------------------------------------

/**
 * Fill all NaN values with a constant.
 *
 * @param arr - Input array.
 * @param value - Replacement value (default: 0).
 * @returns New array with NaNs replaced by `value`.
 *
 * @example
 * constantFill([1, NaN, 3, NaN], 0); // [1, 0, 3, 0]
 */
export function constantFill(arr: number[], value = 0): number[] {
  return arr.map((v) => (isMissing(v) ? value : v));
}

/**
 * Fill NaN values with the mean of the non-missing values.
 *
 * @param arr - Input array.
 * @returns New array with NaNs replaced by the mean of valid values.
 * @throws {Error} If the array contains no valid (non-NaN) values.
 *
 * @example
 * meanFill([1, NaN, 3]); // [1, 2, 3]
 */
export function meanFill(arr: number[]): number[] {
  const valid = arr.filter((v) => !isMissing(v));
  if (valid.length === 0) {
    throw new Error('meanFill: no valid values to compute mean from');
  }
  const mu = valid.reduce((a, b) => a + b, 0) / valid.length;
  return arr.map((v) => (isMissing(v) ? mu : v));
}

/**
 * Check whether an array contains any NaN values.
 *
 * @param arr - Input array.
 * @returns `true` if any element is NaN, `false` otherwise.
 *
 * @example
 * hasMissing([1, 2, NaN]); // true
 * hasMissing([1, 2, 3]);   // false
 */
export function hasMissing(arr: number[]): boolean {
  return arr.some(isMissing);
}

/**
 * Count the number of NaN values in an array.
 *
 * @param arr - Input array.
 * @returns Number of NaN elements.
 */
export function countMissing(arr: number[]): number {
  return arr.filter(isMissing).length;
}
