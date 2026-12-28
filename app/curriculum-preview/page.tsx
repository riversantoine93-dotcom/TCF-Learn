import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import catalog from '@/lib/learning/catalog.json';
import {isCurriculumPreview} from '@/lib/learning/curriculum-preview';
import type {LearningCourse} from '@/lib/learning/types';
import LearnerCourseSurvey from '@/components/LearnerCourseSurvey';
import '@/components/learning-platform.css';
import './curriculum-preview.css';

export const dynamic = 'force-dynamic';
export const metadata:Metadata = {
  title:'Teen & Young Adult Courses | TCF Learn Preview',
  robots:{index:false,follow:false},
};

export default function CurriculumPreview() {
  if (!isCurriculumPreview()) notFound();
  const youth = (catalog as LearningCourse[]).filter(course => course.category === 'youth');
  return <main className="curriculum-review">
    <header className="curriculum-banner">
      <p>TCF LEARN · APPROVAL PREVIEW</p>
      <h1>Teen & young adult courses</h1>
      <p>Practice work skills and navigate real choices at school, on the job, and with friends. The lessons are written for ages 15–24.</p>
    </header>
    <div className="curriculum-totals" aria-label="Curriculum coverage">
      <div><strong>{catalog.length}</strong> total courses</div>
      <div><strong>{youth.reduce((sum,course) => sum + course.lesson_count,0)}</strong> new lessons</div>
      <div><strong>{catalog.reduce((sum,course) => sum + course.lesson_count,0)}</strong> total lessons</div>
    </div>
    <section id="interest-survey" aria-label="Try the interest survey">
      <h2>Try the updated interest survey</h2>
      <p>Choose an interest to see three suggested courses. Answers are kept in this review session.</p>
      <LearnerCourseSurvey courses={youth.map(course => ({...course,accessible:true}))}/>
    </section>
    <section id="course-outlines">
      <h2>Review the 10 new courses</h2>
      <p>Open a lesson to try the teaching, the scenario, and all five quiz questions.</p>
      <div className="curriculum-samples">
        {youth.map(course => <article key={course.slug} className="curriculum-sample">
          <h3><Link href={`/curriculum-preview/${course.slug}/1`}>{course.title}</Link></h3>
          <p>{course.description}</p>
          <ol>{course.outline.map(lesson => <li key={lesson.number}>
            <Link href={`/curriculum-preview/${course.slug}/${lesson.number}`}>{lesson.title}</Link>
          </li>)}</ol>
        </article>)}
      </div>
    </section>
  </main>;
}
