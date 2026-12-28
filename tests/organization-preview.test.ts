import { describe, expect, it } from 'vitest';
import { isOrganizationPreviewEnabled, makeOrganizationPreview, resolvePreviewCourses, textOnColor } from '../lib/learning/organization-preview.mjs';

describe('Organization approval previews', () => {
  it('uses canonical catalog entries in the requested order', () => {
    expect(resolvePreviewCourses([' TURNING FORWARD ', 'employment-readiness', 'turning-forward'])).toEqual(['turning-forward','employment-readiness']);
    expect(() => resolvePreviewCourses(['Course XYZ'])).toThrow(/not in the TCF Learn catalog/);
    expect(() => resolvePreviewCourses([])).toThrow(/at least one/);
  });

  it('supports a single course and keeps assets in its branding folder', () => {
    const request = {name:'Second Chance Works', courses:['Turning Forward']};
    expect(makeOrganizationPreview(request)).toMatchObject({slug:'second-chance-works',courses:['turning-forward'],logo:null});
    expect(() => makeOrganizationPreview({...request,logo:'/organization-preview/different-org/logo.png'})).toThrow(/asset folder/);
    expect(() => makeOrganizationPreview({...request,primary:'white'})).toThrow(/hex/);
  });

  it('is unavailable on the production deployment', () => {
    expect(isOrganizationPreviewEnabled({VERCEL:'1', VERCEL_ENV:'preview', NODE_ENV:'production'})).toBe(true);
    expect(isOrganizationPreviewEnabled({VERCEL:'1', VERCEL_ENV:'production', NODE_ENV:'production'})).toBe(false);
    expect(isOrganizationPreviewEnabled({VERCEL:'1', NODE_ENV:'development'})).toBe(false);
    expect(isOrganizationPreviewEnabled({NODE_ENV:'development'})).toBe(true);
    expect(isOrganizationPreviewEnabled({NODE_ENV:'production'})).toBe(false);
    expect(textOnColor('#172e4b')).toBe('#ffffff');
    expect(textOnColor('#e4bb65')).toBe('#000000');
  });
});
