import nextConfig from '../next.config.mjs';
import pkg from '../package.json';

describe('build smoke checks', () => {
  test('Next.js is configured for static export', () => {
    expect(nextConfig).toEqual(expect.objectContaining({ output: 'export' }));
  });

  test('the root package builds with Next.js', () => {
    expect(pkg.scripts.build).toMatch(/\bnext build\b/);
  });
});
