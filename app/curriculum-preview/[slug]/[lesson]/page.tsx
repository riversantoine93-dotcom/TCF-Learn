import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import catalog from '@/lib/learning/catalog.json';
import lessons from '@/scripts/learning-lessons.json';
import {isCurriculumPreview} from '@/lib/learning/curriculum-preview';
import type {LearningLesson} from '@/lib/learning/types';
import YouthLessonPreview from './preview-player';
import '@/components/learning-platform.css';
import '../../curriculum-preview.css';

export const dynamic = 'force-dynamic';
export const metadata:Metadata = {
  title:'Lesson Review | TCF Learn Preview',
  robots:{index:false,follow:false},
};

export default async function PreviewLesson({params}:{params:Promise<{slug:string;lesson:string}>}) {
  if (!isCurriculumPreview()) notFound();
  const {slug,lesson:requested} = await params;
  const course = catalog.find(row => row.category === 'youth' && row.slug === slug);
  const lesson = course && (lessons as LearningLesson[]).find(row =>
    row.course_slug === course.slug && String(row.number) === requested);
  if (!course || !lesson) notFound();

  return <main className="curriculum-review">
    <p><Link href="/curriculum-preview#course-outlines">← Review all 10 courses</Link></p>
    <header className="curriculum-banner">
      <p>{course.title} · Lesson {lesson.number} of {course.lesson_count}</p>
      <h1>{lesson.title}</h1>
      <p>Try the full lesson and quiz in review mode. Your answers stay in this session.</p>
    </header>
    <YouthLessonPreview lesson={lesson} key={`${slug}:${requested}`}/>
    <details className="curriculum-catalog">
      <summary>Facilitator coaching and model</summary>
      <p>{lesson.content.application?.coach}</p>
      <p>{lesson.content.application?.model}</p>
    </details>
    <nav className="curriculum-lesson-nav" aria-label="Course lessons">
      {course.outline.map(item => <Link key={item.number} aria-current={item.number===lesson.number?'page':undefined}
        href={`/curriculum-preview/${course.slug}/${item.number}`}>{item.number}. {item.title}</Link>)}
    </nav>
  </main>;
}
