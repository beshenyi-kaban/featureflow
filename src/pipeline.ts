/**
 * @module pipeline
 * Composable feature extraction pipeline for time-series data.
 *
 * The {@link Pipeline} class provides a fluent API for registering named
 * feature extractors and running them over a time series in a single call.
 * Feature output is always a plain `Record<string, number>` object, making
 * it straightforward to serialize to JSON or feed into a downstream model.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * A function that extracts a scalar feature from a time series.
 *
 * @param series - The input time series.
 * @returns A single numeric feature value.
 */
export type FeatureExtractor = (series: number[]) => number;

/**
 * The result of running a {@link Pipeline} — a mapping from feature name
 * to extracted value.
 */
export type FeatureRecord = Record<string, number>;

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

/**
 * A composable pipeline for extracting multiple named features from a
 * time series in a single pass.
 *
 * Features are stored with stable ordering across environments; the pipeline
 * guarantees deterministic output key ordering regardless of V8 internals.
 *
 * @example
 * ```typescript
 * import { Pipeline, autocorrelation, shannonEntropy } from 'featureflow';
 *
 * const pipeline = new Pipeline()
 *   .addFeature('lag1', (s) => autocorrelation(s, 1))
 *   .addFeature('entropy', (s) => shannonEntropy(s, 10));
 *
 * const features = pipeline.extract([0.1, 0.5, 0.3, 0.8, 0.2]);
 * // { entropy: 2.3, lag1: 0.12 }  (keys in stable order)
 * ```
 */
export class Pipeline {
  /**
   * Internal registry of feature extractors, keyed by feature name.
   * Stable ordering across environments is enforced when extracting.
   */
  private readonly registry: Record<string, FeatureExtractor> = {};

  /**
   * Register a named feature extractor with the pipeline.
   *
   * If a feature with the same name already exists it is replaced.
   * Returns `this` for fluent chaining.
   *
   * @param name - Unique name for the feature.
   * @param extractor - Function that maps a `number[]` to a scalar.
   * @returns The pipeline instance (for chaining).
   *
   * @example
   * pipeline.addFeature('mean', (s) => s.reduce((a, b) => a + b, 0) / s.length);
   */
  addFeature(name: string, extractor: FeatureExtractor): this {
    if (!name || name.trim().length === 0) {
      throw new Error('Pipeline.addFeature: feature name must be non-empty');
    }
    this.registry[name] = extractor;
    return this;
  }

  /**
   * Remove a previously registered feature by name.
   *
   * @param name - Name of the feature to remove.
   * @returns `true` if the feature existed and was removed, `false` otherwise.
   */
  removeFeature(name: string): boolean {
    if (name in this.registry) {
      delete this.registry[name];
      return true;
    }
    return false;
  }

  /**
   * Check whether a feature with the given name is registered.
   *
   * @param name - Feature name to look up.
   */
  hasFeature(name: string): boolean {
    return name in this.registry;
  }

  /**
   * Return the names of all registered features.
   *
   * Names are returned in the same stable order used by {@link extract}.
   */
  featureNames(): string[] {
    // Stable ordering across environments
    return Object.keys(this.registry).sort();
  }

  /**
   * Return the number of registered feature extractors.
   */
  get size(): number {
    return Object.keys(this.registry).length;
  }

  /**
   * Run all registered feature extractors over `series` and return a
   * `FeatureRecord` mapping feature name → value.
   *
   * Extractors are invoked in stable alphabetical order to ensure
   * deterministic output across environments.
   *
   * If an extractor throws, the error is re-thrown with the feature name
   * prepended to the message for easy debugging.
   *
   * @param series - Input time series.
   * @returns Mapping of feature name to extracted value.
   * @throws {Error} If any extractor fails.
   *
   * @example
   * const features = pipeline.extract([1, 2, 3, 4, 5]);
   */
  extract(series: number[]): FeatureRecord {
    const result: FeatureRecord = {};

    // Sort keys for stable ordering across environments
    const orderedKeys = Object.keys(this.registry).sort();

    for (const name of orderedKeys) {
      const extractor = this.registry[name];
      try {
        result[name] = extractor(series);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Pipeline: extractor '${name}' failed — ${msg}`);
      }
    }

    return result;
  }

  /**
   * Run all extractors and return results alongside any errors encountered.
   *
   * Unlike {@link extract}, this method does not throw on extractor failure —
   * instead, failed features are omitted from the result and their errors are
   * collected in the `errors` map.
   *
   * @param series - Input time series.
   * @returns Object containing `features` and `errors` maps.
   */
  extractSafe(series: number[]): {
    features: FeatureRecord;
    errors: Record<string, string>;
  } {
    const features: FeatureRecord = {};
    const errors: Record<string, string> = {};

    const orderedKeys = Object.keys(this.registry).sort();

    for (const name of orderedKeys) {
      const extractor = this.registry[name];
      try {
        features[name] = extractor(series);
      } catch (err) {
        errors[name] = err instanceof Error ? err.message : String(err);
      }
    }

    return { features, errors };
  }

  /**
   * Create a new Pipeline that is a copy of this one.
   *
   * The returned pipeline shares no mutable state with the original.
   */
  clone(): Pipeline {
    const copy = new Pipeline();
    for (const [name, extractor] of Object.entries(this.registry)) {
      copy.addFeature(name, extractor);
    }
    return copy;
  }

  /**
   * Merge another pipeline's features into this one.
   *
   * If both pipelines define a feature with the same name, the `other`
   * pipeline's extractor wins (last-writer-wins semantics).
   *
   * @param other - Pipeline whose features should be merged in.
   * @returns `this` for chaining.
   */
  merge(other: Pipeline): this {
    for (const name of other.featureNames()) {
      const extractor = other['registry'][name];
      if (extractor) {
        this.registry[name] = extractor;
      }
    }
    return this;
  }
}

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

/**
 * Create a new empty pipeline.
 *
 * Convenience wrapper around `new Pipeline()`.
 *
 * @example
 * const p = createPipeline()
 *   .addFeature('mean', (s) => s.reduce((a, b) => a + b) / s.length);
 */
export function createPipeline(): Pipeline {
  return new Pipeline();
}

/**
 * Create a pipeline pre-loaded with a set of named extractors.
 *
 * @param extractors - Object mapping feature names to extractor functions.
 * @returns A configured Pipeline.
 *
 * @example
 * const p = fromExtractors({
 *   mean: (s) => s.reduce((a, b) => a + b) / s.length,
 *   max:  (s) => Math.max(...s),
 * });
 */
export function fromExtractors(
  extractors: Record<string, FeatureExtractor>
): Pipeline {
  const p = new Pipeline();
  for (const [name, fn] of Object.entries(extractors)) {
    p.addFeature(name, fn);
  }
  return p;
}
