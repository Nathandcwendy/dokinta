/**
 * Unit tests verifying LAN-aware API base URL resolution for local devices and production URLs.
 */
import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from './client';

describe('resolveApiBaseUrl', () => {
  it('keeps localhost URL unchanged when opened on localhost', () => {
    expect(resolveApiBaseUrl('http://localhost:5002/api/v1', 'localhost')).toBe(
      'http://localhost:5002/api/v1',
    );
  });

  it('swaps localhost to the host LAN IP when opened from another device on the same network', () => {
    expect(resolveApiBaseUrl('http://localhost:5002/api/v1', '192.168.1.42')).toBe(
      'http://192.168.1.42:5002/api/v1',
    );
  });

  it('preserves production HTTPS API URLs untouched', () => {
    expect(
      resolveApiBaseUrl('https://dokinta-api.onrender.com/api/v1', 'dokinta.vercel.app'),
    ).toBe('https://dokinta-api.onrender.com/api/v1');
  });
});
