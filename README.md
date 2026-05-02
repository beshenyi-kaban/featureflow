# featureflow

> Time-series feature extraction and ML preprocessing for TypeScript

`featureflow` is a production-ready library for extracting statistical features from time-series data and building reproducible ML preprocessing pipelines — think [tsfresh](https://tsfresh.readthedocs.io/) for the TypeScript ecosystem.

---

## Features

- **Rolling windows** — sliding, tumbling, and rolling aggregation windows
- **Statistical features** — autocorrelation, entropy, kurtosis, rolling mean/std, percentiles
- **Normalization** — z-score, min-max, and robust (IQR-based) scaling
- **Imputation** — forward-fill, backward-fill, and linear interpolation
- **Pipeline API** — composable, typed feature extraction pipelines
- **Zero dependencies** — no runtime dependencies; pure TypeScript

---

## Installation

```bash
npm install featureflow
# or
yarn add featureflow
```

---

## Quick Start

```typescript
import { Pipeline, rollingMean, zScore, forwardFill } from 'featureflow';

const raw = [1.2, NaN, 3.4, 2.1, 5.6, NaN, 4.3];

// Impute, then normalize
const filled = forwardFill(raw);
const normalized = zScore(filled);

console.log(normalized);
```

### Building a Pipeline

```typescript
import { Pipeline, slidingWindow, autocorrelation, shannonEntropy } from 'featureflow';

const series = [0.1, 0.5, 0.3, 0.8, 0.2, 0.9, 0.4, 0.6];

const pipeline = new Pipeline()
  .addFeature('autocorr_lag1', (s) => autocorrelation(s, 1))
  .addFeature('entropy', (s) => shannonEntropy(s, 10))
  .addFeature('mean', (s) => s.reduce((a, b) => a + b, 0) / s.length);

const features = pipeline.extract(series);
console.log(features);
// { autocorr_lag1: 0.123, entropy: 2.456, mean: 0.475 }
```

---

## API Reference

### `stats`

| Function | Description |
|---|---|
| `mean(arr)` | Arithmetic mean |
| `variance(arr)` | Sample variance (Bessel-corrected) |
| `stddev(arr)` | Sample standard deviation |
| `percentile(arr, p)` | p-th percentile via linear interpolation |
| `median(arr)` | 50th percentile |

### `features`

| Function | Description |
|---|---|
| `autocorrelation(arr, lag)` | Normalized autocorrelation at given lag |
| `shannonEntropy(arr, bins)` | Shannon entropy in bits |
| `kurtosis(arr)` | Excess kurtosis (Fisher's definition) |
| `rollingMean(arr, windowSize)` | Rolling mean |
| `rollingStd(arr, windowSize)` | Rolling standard deviation |

### `normalize`

| Function | Description |
|---|---|
| `zScore(arr)` | Standardize to zero mean, unit variance |
| `minMax(arr)` | Scale to [0, 1] |
| `robustScale(arr)` | Scale using median and IQR (outlier-resistant) |

### `windows`

| Function | Description |
|---|---|
| `slidingWindow(arr, size)` | All overlapping windows of given size |
| `tumblingWindow(arr, size)` | Non-overlapping windows of given size |

### `impute`

| Function | Description |
|---|---|
| `forwardFill(arr)` | Propagate last valid observation forward |
| `backwardFill(arr)` | Propagate next valid observation backward |
| `linearInterpolate(arr)` | Linear interpolation between valid values |

### `Pipeline`

```typescript
const pipeline = new Pipeline()
  .addFeature(name: string, extractor: FeatureExtractor)
  .extract(series: number[]): Record<string, number>
```

---

## Examples

See the [`examples/`](./examples) directory for full worked examples.

---

## Development

```bash
git clone https://github.com/featureflow/featureflow.git
cd featureflow
npm install
npm test
npm run build
```

---

## License

MIT
