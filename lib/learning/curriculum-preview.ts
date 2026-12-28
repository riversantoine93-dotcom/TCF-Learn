export function isCurriculumPreview(env:NodeJS.ProcessEnv = process.env) {
  return env.VERCEL_ENV === 'preview' || (!env.VERCEL && env.NODE_ENV === 'development');
}
