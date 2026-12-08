import nextConfig from '../next.config.mjs';
import pkg from '../package.json';

describe('build smoke checks', () => {
  test('next config exports a config object with static export', () => {
    expect(nextConfig && typeof nextConfig).toBe('object');
    expect(nextConfig.output).toBe('export');
  });

  test('package build script is present and string', () => {
    expect(typeof pkg.scripts.build).toBe('string');
    expect(pkg.scripts.build).toMatch(/next build/);
  });
});
