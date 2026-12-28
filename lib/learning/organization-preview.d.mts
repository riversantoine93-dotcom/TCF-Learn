export type OrganizationPreview = {
  name: string;
  slug: string;
  primary: string;
  accent: string;
  logo: string | null;
  courses: string[];
};
export function resolvePreviewCourses(names: unknown): string[];
export function makeOrganizationPreview(input: {
  name: string;
  slug?: string;
  primary?: string;
  accent?: string;
  logo?: string | null;
  courses: string[];
}): OrganizationPreview;
export function isOrganizationPreviewEnabled(env: { VERCEL?: string; VERCEL_ENV?: string; NODE_ENV?: string }): boolean;
export function textOnColor(hex: string): '#000000' | '#ffffff';
