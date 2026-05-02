/**
 * Basic featureflow pipeline example.
 *
 * Demonstrates:
 *  - Forward-fill imputation
 *  - Z-score normalization
 *  - Feature extraction with autocorrelation, entropy, kurtosis
 *  - Composing a Pipeline
 *  - Sliding and tumbling windows
 */

import {
  forwardFill,
  linearInterpolate,
  zScore,
  minMax,
  robustScale,
  Pipeline,
  autocorrelation,
  shannonEntropy,
  kurtosis,
  rollingMean,
  absoluteSumOfChanges,
  zeroCrossingRate,
  slidingWindow,
  tumblingWindow,
  mean,
  stddev,
  percentile,
  hasMissing,
} from '../src';

// ---------------------------------------------------------------------------
// 1. Simulate a noisy sensor reading with some missing values
// ---------------------------------------------------------------------------
const rawSensor: number[] = [
  2.1, 2.4, NaN, 2.8, 3.1, 3.0, NaN, NaN, 2.9, 2.7,
  2.5, 2.3, 2.6, 2.8, 3.2, 3.5, 3.4, NaN, 3.0, 2.8,
];

console.log('=== featureflow basic pipeline example ===\n');
console.log(`Raw sensor readings (${rawSensor.length} samples):`);
console.log(rawSensor.map((v) => (Number.isNaN(v) ? 'NaN' : v.toFixed(2))).join(', '));
console.log(`Missing values: ${hasMissing(rawSensor)}\n`);

// ---------------------------------------------------------------------------
// 2. Impute missing values using forward fill
// ---------------------------------------------------------------------------
const imputed = forwardFill(rawSensor);
console.log('After forward-fill imputation:');
console.log(imputed.map((v) => v.toFixed(2)).join(', '));
console.log();

// Alternatively, use linear interpolation for smoother fills
const interpolated = linearInterpolate(rawSensor);
console.log('After linear interpolation:');
console.log(interpolated.map((v) => v.toFixed(2)).join(', '));
console.log();

// ---------------------------------------------------------------------------
// 3. Normalize the imputed series
// ---------------------------------------------------------------------------
const normalized = zScore(imputed);
console.log('Z-score normalized:');
console.log(normalized.map((v) => v.toFixed(3)).join(', '));
console.log(`  mean ≈ ${mean(normalized).toFixed(6)}, std ≈ ${stddev(normalized).toFixed(6)}`);
console.log();

const scaled = minMax(imputed);
console.log('Min-max scaled [0, 1]:');
console.log(scaled.map((v) => v.toFixed(3)).join(', '));
console.log();

// ---------------------------------------------------------------------------
// 4. Rolling statistics
// ---------------------------------------------------------------------------
const rm = rollingMean(imputed, 3);
console.log('Rolling mean (window=3):');
console.log(rm.map((v) => (Number.isNaN(v) ? ' NaN' : v.toFixed(2))).join(', '));
console.log();

// ---------------------------------------------------------------------------
// 5. Build a feature extraction pipeline
// ---------------------------------------------------------------------------
const pipeline = new Pipeline()
  .addFeature('mean', (s) => mean(s))
  .addFeature('std', (s) => stddev(s))
  .addFeature('p10', (s) => percentile(s, 10))
  .addFeature('p90', (s) => percentile(s, 90))
  .addFeature('autocorr_lag1', (s) => autocorrelation(s, 1))
  .addFeature('autocorr_lag3', (s) => autocorrelation(s, 3))
  .addFeature('entropy_10bins', (s) => shannonEntropy(s, 10))
  .addFeature('kurtosis', (s) => kurtosis(s))
  .addFeature('abs_sum_changes', absoluteSumOfChanges)
  .addFeature('zero_crossing_rate', (s) => zeroCrossingRate(s.map((v) => v - mean(s))));

console.log('=== Feature extraction pipeline ===');
console.log(`Registered features: ${pipeline.featureNames().join(', ')}\n`);

const features = pipeline.extract(imputed);
console.log('Extracted features:');
for (const [name, value] of Object.entries(features)) {
  console.log(`  ${name.padEnd(22)} = ${value.toFixed(6)}`);
}
console.log();

// ---------------------------------------------------------------------------
// 6. Sliding windows — extract features per window
// ---------------------------------------------------------------------------
const windows = slidingWindow(imputed, { size: 5, step: 3 });
console.log(`=== Sliding windows (size=5, step=3) → ${windows.length} windows ===`);

const windowPipeline = new Pipeline()
  .addFeature('mean', mean)
  .addFeature('range', (w) => Math.max(...w) - Math.min(...w));

for (let i = 0; i < windows.length; i++) {
  const wFeatures = windowPipeline.extract(windows[i]);
  console.log(
    `  Window ${i + 1}: mean=${wFeatures.mean.toFixed(3)}, range=${wFeatures.range.toFixed(3)}`
  );
}
console.log();

// ---------------------------------------------------------------------------
// 7. Tumbling windows — non-overlapping epoch analysis
// ---------------------------------------------------------------------------
const epochs = tumblingWindow(imputed, 5, true);
console.log(`=== Tumbling windows (size=5, drop_remainder=true) → ${epochs.length} epochs ===`);
epochs.forEach((epoch, i) => {
  console.log(`  Epoch ${i + 1}: [${epoch.map((v) => v.toFixed(2)).join(', ')}]`);
});
console.log();

// ---------------------------------------------------------------------------
// 8. Robust scaling with outlier
// ---------------------------------------------------------------------------
const withOutlier = [...imputed, 99.9];
const robust = robustScale(withOutlier);
console.log('Robust scaled (with outlier 99.9 appended):');
console.log(robust.map((v) => v.toFixed(3)).join(', '));
console.log(`  Outlier value scales to: ${robust[robust.length - 1].toFixed(3)}`);
