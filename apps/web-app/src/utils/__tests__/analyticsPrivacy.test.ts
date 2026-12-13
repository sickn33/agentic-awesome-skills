// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { isLocalPreview, redactAnalyticsUrl } from '../analyticsPrivacy';

describe('analytics URL privacy', () => {
  it('skips local previews while retaining public host names', () => {
    for (const host of ['localhost', 'app.localhost.', '[::1]', '127.0.0.1', '127.1.2.3', '0.0.0.0']) {
      expect(isLocalPreview(host)).toBe(true);
    }
    for (const host of ['aaskills.tech', 'preview.vercel.app', 'localhost.example', '127.0.0.1.example']) {
      expect(isLocalPreview(host)).toBe(false);
    }
  });

  it('removes searches and shared fragments while preserving the public route', () => {
    expect(redactAnalyticsUrl('https://aaskills.tech/core/?q=private+project#selection=secret')).toBe('https://aaskills.tech/core/');
    expect(redactAnalyticsUrl('https://aaskills.tech/share/#selection=secret')).toBe('https://aaskills.tech/share/');
    expect(redactAnalyticsUrl('/teams/')).toBe('/teams/');
  });
});
