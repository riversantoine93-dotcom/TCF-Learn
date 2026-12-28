import { NextRequest, NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/server-super-admin';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isOrganizationPreviewEnabled, makeOrganizationPreview } from '@/lib/learning/organization-preview.mjs';
import { isBuilderOwner, MAX_LOGO_BYTES, type BuilderCourse } from '@/lib/learning/white-label-builder';
import catalog from '@/lib/learning/catalog.json';
import lessons from '@/scripts/learning-lessons.json';
import type { LearningLesson } from '@/lib/learning/types';

export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow' };

function failure(message: string, status: number) {
  return NextResponse.json({error:message}, {status, headers:noStore});
}

async function authorize(request: NextRequest) {
  if (!isOrganizationPreviewEnabled(process.env)) return failure('Preview unavailable.', 404);
  if (!request.headers.has('authorization')) return failure('Sign in with the TCF Learn owner account.', 401);
  try {
    const user = await requireSuperAdmin(request);
    return isBuilderOwner(user) ? null : failure('Only the TCF Learn owner can use this builder.', 403);
  } catch {
    return failure('Sign in with the TCF Learn owner account.', 403);
  }
}

async function publishedCourses(): Promise<BuilderCourse[]> {
  const { data, error } = await getSupabaseAdmin().from('learning_courses').select('slug').eq('published', true);
  if (error) throw error;
  const published = new Set(data.map(course => course.slug));
  return (catalog as BuilderCourse[]).filter(course => published.has(course.slug));
}

function readLogo(entry: FormDataEntryValue | null) {
  if (!(entry instanceof File) || !entry.size) return Promise.resolve(null);
  if (entry.size > MAX_LOGO_BYTES) throw new Error('Choose a logo no larger than 512 KB.');
  return entry.arrayBuffer().then(buffer => {
    const bytes = Buffer.from(buffer);
    let mime: string;
    if (bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) mime = 'image/png';
    else if (bytes.subarray(0,3).equals(Buffer.from([255,216,255]))) mime = 'image/jpeg';
    else if (bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP') mime = 'image/webp';
    else throw new Error('Choose a PNG, JPEG, or WebP logo.');
    return `data:${mime};base64,${bytes.toString('base64')}`;
  });
}

export async function GET(request: NextRequest) {
  const denied = await authorize(request);
  if (denied) return denied;
  try {
    const courses = await publishedCourses();
    return NextResponse.json({courses}, {headers:noStore});
  } catch {
    return failure('The published catalog is unavailable. Try again in a moment.', 503);
  }
}

export async function POST(request: NextRequest) {
  const denied = await authorize(request);
  if (denied) return denied;
  if (Number(request.headers.get('content-length')) > MAX_LOGO_BYTES + 32768) {
    return failure('Choose a logo no larger than 512 KB.', 413);
  }

  let brand, logo;
  try {
    const fields = await request.formData();
    const get = (name:string) => String(fields.get(name) ?? '').trim();
    brand = makeOrganizationPreview({
      name:get('name'), slug:get('slug') || undefined,
      primary:get('primary'), accent:get('accent'),
      courses:fields.getAll('course').map(String),
    });
    logo = await readLogo(fields.get('logo'));
  } catch (error) {
    return failure(error instanceof Error ? error.message : 'Check the branding and course fields.', 400);
  }

  try {
    const available = await publishedCourses();
    const selectedCourses = brand.courses.map(slug => available.find(course => course.slug === slug));
    if (selectedCourses.some(course => !course)) return failure('Only courses currently published in TCF Learn can be selected.', 400);
    const courses = selectedCourses.map(course => {
      const selected = course!;
      const number = selected.slug === 'turning-forward' ? 2 : 1;
      const lesson = (lessons as LearningLesson[]).find(item => item.course_slug === selected.slug && item.number === number);
      const question = lesson?.content.questions?.[0];
      const sample = lesson ? {
        title:lesson.title, number:lesson.number, topics:lesson.content.topics ?? [],
        question:question ? {prompt:question.prompt,options:question.options} : undefined,
      } : null;
      return {...selected, sample};
    });
    return NextResponse.json({preview:{...brand,logo,courses}}, {headers:noStore});
  } catch {
    return failure('The course preview could not be prepared. Try again in a moment.', 503);
  }
}
