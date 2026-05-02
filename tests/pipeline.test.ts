import { Pipeline, createPipeline, fromExtractors } from '../src/pipeline';
import { mean } from '../src/stats';

const simpleSeries = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('Pipeline.addFeature / extract', () => {
  it('extracts a single feature', () => {
    const p = new Pipeline().addFeature('mean', (s) => s.reduce((a, b) => a + b, 0) / s.length);
    const result = p.extract(simpleSeries);
    expect(result.mean).toBeCloseTo(5.5, 10);
  });

  it('extracts multiple features', () => {
    const p = new Pipeline()
      .addFeature('min', (s) => Math.min(...s))
      .addFeature('max', (s) => Math.max(...s));
    const result = p.extract(simpleSeries);
    expect(result.min).toBe(1);
    expect(result.max).toBe(10);
  });

  it('throws on empty feature name', () => {
    expect(() => new Pipeline().addFeature('', (s) => s[0])).toThrow(Error);
  });

  it('wraps extractor errors with feature name', () => {
    const p = new Pipeline().addFeature('bad', () => {
      throw new Error('boom');
    });
    expect(() => p.extract(simpleSeries)).toThrow("bad");
  });

  it('replaces feature when same name added twice', () => {
    const p = new Pipeline()
      .addFeature('x', () => 1)
      .addFeature('x', () => 2);
    expect(p.extract([])).toEqual({ x: 2 });
  });
});

describe('Pipeline.featureNames', () => {
  it('returns registered feature names', () => {
    const p = new Pipeline()
      .addFeature('beta', () => 1)
      .addFeature('alpha', () => 2);
    const names = p.featureNames();
    expect(names).toContain('alpha');
    expect(names).toContain('beta');
  });

  it('returns sorted names', () => {
    const p = new Pipeline()
      .addFeature('zzz', () => 1)
      .addFeature('aaa', () => 2)
      .addFeature('mmm', () => 3);
    expect(p.featureNames()).toEqual(['aaa', 'mmm', 'zzz']);
  });
});

describe('Pipeline.removeFeature', () => {
  it('removes a feature', () => {
    const p = new Pipeline()
      .addFeature('a', () => 1)
      .addFeature('b', () => 2);
    expect(p.removeFeature('a')).toBe(true);
    expect(p.featureNames()).toEqual(['b']);
  });

  it('returns false when feature does not exist', () => {
    const p = new Pipeline();
    expect(p.removeFeature('nonexistent')).toBe(false);
  });
});

describe('Pipeline.hasFeature', () => {
  it('returns true for registered features', () => {
    const p = new Pipeline().addFeature('x', () => 0);
    expect(p.hasFeature('x')).toBe(true);
  });

  it('returns false for unknown features', () => {
    expect(new Pipeline().hasFeature('y')).toBe(false);
  });
});

describe('Pipeline.size', () => {
  it('reflects the number of registered features', () => {
    const p = new Pipeline()
      .addFeature('a', () => 1)
      .addFeature('b', () => 2)
      .addFeature('c', () => 3);
    expect(p.size).toBe(3);
    p.removeFeature('b');
    expect(p.size).toBe(2);
  });
});

describe('Pipeline.extractSafe', () => {
  it('returns features and empty errors on success', () => {
    const p = new Pipeline().addFeature('ok', () => 42);
    const { features, errors } = p.extractSafe([1, 2, 3]);
    expect(features.ok).toBe(42);
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('captures errors without throwing', () => {
    const p = new Pipeline()
      .addFeature('good', () => 1)
      .addFeature('bad', () => { throw new Error('fail'); });
    const { features, errors } = p.extractSafe([1, 2, 3]);
    expect(features.good).toBe(1);
    expect(features).not.toHaveProperty('bad');
    expect(errors.bad).toMatch('fail');
  });
});

describe('Pipeline.clone', () => {
  it('produces an independent copy', () => {
    const original = new Pipeline().addFeature('x', () => 1);
    const copy = original.clone();
    copy.addFeature('y', () => 2);
    expect(original.hasFeature('y')).toBe(false);
    expect(copy.hasFeature('y')).toBe(true);
  });
});

describe('Pipeline.merge', () => {
  it('merges features from another pipeline', () => {
    const p1 = new Pipeline().addFeature('a', () => 1);
    const p2 = new Pipeline().addFeature('b', () => 2);
    p1.merge(p2);
    expect(p1.featureNames()).toContain('b');
  });

  it('other pipeline features win on conflict', () => {
    const p1 = new Pipeline().addFeature('x', () => 1);
    const p2 = new Pipeline().addFeature('x', () => 99);
    p1.merge(p2);
    expect(p1.extract([])).toEqual({ x: 99 });
  });
});

describe('createPipeline', () => {
  it('returns a new empty pipeline', () => {
    const p = createPipeline();
    expect(p).toBeInstanceOf(Pipeline);
    expect(p.size).toBe(0);
  });
});

describe('fromExtractors', () => {
  it('creates a pipeline from a plain object', () => {
    const p = fromExtractors({
      sum: (s) => s.reduce((a, b) => a + b, 0),
      count: (s) => s.length,
    });
    const result = p.extract([1, 2, 3]);
    expect(result.sum).toBe(6);
    expect(result.count).toBe(3);
  });
});

describe('Pipeline integration', () => {
  it('runs a full feature extraction pipeline', () => {
    const p = createPipeline()
      .addFeature('mean', (s) => mean(s))
      .addFeature('range', (s) => Math.max(...s) - Math.min(...s))
      .addFeature('length', (s) => s.length);

    const features = p.extract(simpleSeries);
    expect(features.mean).toBeCloseTo(5.5, 5);
    expect(features.range).toBe(9);
    expect(features.length).toBe(10);
  });
});
