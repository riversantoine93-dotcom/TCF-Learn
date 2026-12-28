import catalog from './catalog.json' with { type: 'json' };

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const colorPattern = /^#[0-9a-f]{6}$/i;
const logoPattern = /^\/organization-preview\/[a-z0-9-]+\/logo\.(png|jpe?g|webp)$/;
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function resolvePreviewCourses(names) {
  if (!Array.isArray(names) || names.length === 0) throw new Error('Choose at least one TCF Learn course.');
  const slugs = names.map(name => {
    if (typeof name !== 'string' || !normalize(name)) throw new Error('Enter a course title or slug.');
    const key = normalize(name);
    const matches = catalog.filter(course => normalize(course.title) === key || normalize(course.slug) === key);
    if (matches.length !== 1) throw new Error(`“${name}” ${matches.length ? 'matches more than one course' : 'is not in the TCF Learn catalog'}. Use an exact title or slug.`);
    return matches[0].slug;
  });
  return [...new Set(slugs)];
}

export function makeOrganizationPreview({ name, slug, primary = '#263d52', accent = '#d9b45e', logo = null, courses }) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 120) {
    throw new Error('Enter an organization name between 2 and 120 characters.');
  }
  const resolvedSlug = slug ?? normalize(name).replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
  if (typeof resolvedSlug !== 'string' || resolvedSlug.length > 63 || !slugPattern.test(resolvedSlug)) {
    throw new Error('Use a slug of up to 63 lowercase letters, digits, and hyphens.');
  }
  if (![primary, accent].every(color => typeof color === 'string' && colorPattern.test(color))) {
    throw new Error('Use six-digit hex brand colors, such as #263d52.');
  }
  if (logo !== null && (typeof logo !== 'string' || !logoPattern.test(logo) || !logo.startsWith(`/organization-preview/${resolvedSlug}/`))) {
    throw new Error('Use a PNG, JPEG, or WebP logo in this organization’s asset folder.');
  }
  return { name:name.trim(), slug:resolvedSlug, primary, accent, logo, courses:resolvePreviewCourses(courses) };
}

export function isOrganizationPreviewEnabled(env) {
  if (env.VERCEL || env.VERCEL_ENV) return env.VERCEL_ENV === 'preview';
  return env.NODE_ENV === 'development';
}

export function textOnColor(hex) {
  const rgb = hex.slice(1).match(/.{2}/g).map(value => parseInt(value, 16) / 255)
    .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  const luminance = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  return luminance > .179 ? '#000000' : '#ffffff';
}
