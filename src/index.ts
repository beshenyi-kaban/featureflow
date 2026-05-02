/**
 * @module featureflow
 * Time-series feature extraction and ML preprocessing library.
 *
 * @packageDocumentation
 *
 * @example
 * ```typescript
 * import {
 *   Pipeline,
 *   zScore, minMax, robustScale,
 *   forwardFill, linearInterpolate,
 *   autocorrelation, shannonEntropy, kurtosis,
 *   slidingWindow, tumblingWindow,
 *   mean, stddev, percentile,
 * } from 'featureflow';
 * ```
 */

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------
export {
  mean,
  variance,
  stddev,
  percentile,
  median,
  centralMoment,
  sumSquaredDeviations,
} from './stats';

// ---------------------------------------------------------------------------
// Features
// ---------------------------------------------------------------------------
export {
  autocorrelation,
  shannonEntropy,
  kurtosis,
  rollingMean,
  rollingStd,
  zeroCrossingRate,
  energy,
  absoluteSumOfChanges,
  countAboveMean,
  skewness,
} from './features';

// ---------------------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------------------
export {
  zScore,
  minMax,
  robustScale,
  l2Normalize,
  l1Normalize,
  clip,
} from './normalize';

// ---------------------------------------------------------------------------
// Windows
// ---------------------------------------------------------------------------
export {
  slidingWindow,
  tumblingWindow,
  rollingAggregate,
  ewma,
} from './windows';
export type { Window, SlidingWindowOptions } from './windows';

// ---------------------------------------------------------------------------
// Imputation
// ---------------------------------------------------------------------------
export {
  forwardFill,
  backwardFill,
  linearInterpolate,
  constantFill,
  meanFill,
  hasMissing,
  countMissing,
} from './impute';

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------
export {
  Pipeline,
  createPipeline,
  fromExtractors,
} from './pipeline';
export type { FeatureExtractor, FeatureRecord } from './pipeline';
