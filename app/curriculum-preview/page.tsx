import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import catalog from '@/lib/learning/catalog.json';
import lessons from '@/scripts/learning-lessons.json';
import { isCurriculumPreview } from '@/lib/learning/curriculum-preview';
import { CATEGORY_LABELS, type LearningLesson } from '@/lib/learning/types';
import './curriculum-preview.css';

export const dynamic = 'force-dynamic';
export const metadata:Metadata = {
  title:'Adult Learning Review | TCF Learn',
  robots:{index:false,follow:false},
};

const samples = [
  {slug:'turning-forward',number:2},
  {slug:'hvac-foundations',number:12},
  {slug:'it-support',number:2},
];

export default function CurriculumPreview() {
  if (!isCurriculumPreview()) notFound();
  const curriculum = lessons as LearningLesson[];
  return <main className="curriculum-review">
    <header className="curriculum-banner">
      <p>TCF LEARN · APPROVAL PREVIEW</p>
      <h1>Learn it. Try it. Check it.</h1>
      <p>Every lesson opens with a real-life case, shows a sample of the work, and gives learners a chance to try the skill. A short job aid stays with each lesson.</p>
    </header>
    <div className="curriculum-totals" aria-label="Curriculum coverage">
      <div><strong>{catalog.length}</strong> courses</div>
      <div><strong>{curriculum.length}</strong> lessons and quizzes</div>
      <div><strong>{curriculum.length}</strong> facilitator guides</div>
    </div>
    <h2>Review three lessons</h2>
    <p>These examples use the same content that appears in the learner player. The sample questions are for review.</p>
    <div className="curriculum-samples">
      {samples.map(({slug,number}) => {
        const course = catalog.find(item => item.slug === slug)!;
        const {title,content} = curriculum.find(row => row.course_slug === slug && row.number === number)!;
        const work = content.application!;
        const question = content.questions![1];
        return <article key={slug} className="curriculum-sample">
          <p className="curriculum-label">{CATEGORY_LABELS[course.category as keyof typeof CATEGORY_LABELS]} · Lesson {number}</p>
          <h3>{title}</h3>
          <p>{content.scenario?.text}</p>
          <dl>
            <dt>Why it matters</dt><dd>{content.microlearning?.purpose}</dd>
            <dt>Show the work</dt><dd>{content.topics?.[1].paragraphs.at(-1) || work.model}</dd>
            <dt>Try a change</dt><dd>{work.changedCase}</dd>
          </dl>
          <details><summary>Job aid and coaching prompt</summary>
            <ol>{work.jobAid.map(step => <li key={step}>{step}</li>)}</ol>
            <p>{work.coach}</p>
          </details>
          <details><summary>Sample quiz question</summary>
            <p>{question.prompt}</p>
            <ol type="A">{question.options.map(option => <li key={option}>{option}</li>)}</ol>
          </details>
          <Link href={`/learn/${slug}/${number}`}>Open full lesson with a learner account →</Link>
        </article>;
      })}
    </div>
    <details className="curriculum-catalog"><summary>See all {catalog.length} courses</summary>
      <ul>{catalog.map(course => <li key={course.slug}>
        <Link href={`/learn/${course.slug}`}>{course.title}</Link> · {course.lesson_count} lessons
      </li>)}</ul>
    </details>
  </main>;
}
