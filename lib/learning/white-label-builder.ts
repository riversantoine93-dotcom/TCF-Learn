import type { LearningCourse, StudyTopic } from './types';
import type { OrganizationPreview } from './organization-preview.mjs';

export const BUILDER_OWNER_EMAIL = 'theconvictionfictionpodcast@gmail.com';
export const MAX_LOGO_BYTES = 512 * 1024;

export function isBuilderOwner(user: { email?: string; email_confirmed_at?: string }) {
  return Boolean(user.email_confirmed_at && user.email?.trim().toLowerCase() === BUILDER_OWNER_EMAIL);
}

export type BuilderCourse = Pick<LearningCourse, 'slug'|'title'|'description'|'category'|'lesson_count'|'outline'|'duration_minutes'|'legacy_url'>;
export type BuilderSample = {
  title: string;
  number: number;
  topics: StudyTopic[];
  question?: { prompt: string; options: string[] };
};
export type BuilderPreview = Omit<OrganizationPreview,'logo'|'courses'> & {
  logo: string | null;
  courses: (BuilderCourse & { sample:BuilderSample | null })[];
};
