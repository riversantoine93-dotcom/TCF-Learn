import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import settings from '@/config/organization-preview.json';
import LearnerCourseSurvey from '@/components/LearnerCourseSurvey';
import { getFacilitatorCourses } from '@/lib/facilitator-guides';
import catalog from '@/lib/learning/catalog.json';
import { isOrganizationPreviewEnabled, makeOrganizationPreview, textOnColor } from '@/lib/learning/organization-preview.mjs';
import { CATEGORY_LABELS, type LearningCourse, type LearningLesson } from '@/lib/learning/types';
import lessons from '@/scripts/learning-lessons.json';
import './preview.css';

export const dynamic = 'force-dynamic';
export const metadata:Metadata = { title:'Organization portal preview', robots:{ index:false, follow:false } };
type Props = {
  params:Promise<{slug:string}>;
  searchParams:Promise<{view?:string; course?:string}>;
};

export default async function OrganizationPreviewPage({params, searchParams}:Props) {
  if (!isOrganizationPreviewEnabled(process.env)) notFound();
  const preview = makeOrganizationPreview(settings);
  const [{slug}, query] = await Promise.all([params, searchParams]);
  if (preview.slug !== slug) notFound();
  const courses = preview.courses.map(courseSlug => (catalog as LearningCourse[]).find(course => course.slug === courseSlug)!);
  const selected = query.course ? courses.find(course => course.slug === query.course) : undefined;
  if (query.course && !selected) notFound();

  const path = `/organization-preview/${preview.slug}`;
  const view = selected ? 'learner' : query.view ?? 'welcome';
  const views = [
    {key:'welcome',title:'Sign-in preview'},
    {key:'learner',title:'Learner dashboard'},
    {key:'admin',title:'Staff dashboard'},
    {key:'certificate',title:'Sample certificate'},
  ];
  if (!views.some(tab => tab.key === view)) notFound();
  const theme = {
    '--brand': preview.primary, '--on-brand':textOnColor(preview.primary),
    '--brand-accent':preview.accent, '--on-accent':textOnColor(preview.accent),
  } as CSSProperties;

  return <main className="org-preview" style={theme}>
    <header className="org-preview-header">
      <div className="org-preview-header-inner">
        <Link className="org-preview-brand" href={path}>
          {preview.logo && <img src={preview.logo} width="48" height="48" alt="" />}
          <span>{preview.name}</span>
        </Link>
        <span className="org-preview-pill">Approval preview</span>
      </div>
      <nav aria-label="Preview screens">
        {views.map(tab => <Link key={tab.key} href={tab.key === 'welcome' ? path : `${path}?view=${tab.key}`} aria-current={tab.key === view ? 'page' : undefined}>{tab.title}</Link>)}
      </nav>
    </header>
    <div className="org-preview-body">
      {view === 'welcome' && <section className="org-panel org-preview-welcome">
        <p className="org-kicker">Learning portal</p>
        <h1>Welcome to {preview.name}</h1>
        <p>Explore your organization’s courses and find a place to start.</p>
        <div className="org-actions">
          <Link className="org-button" href={`${path}?view=learner`}>Preview learner dashboard →</Link>
          <Link className="org-outline" href={`${path}?view=admin`}>Preview staff dashboard</Link>
        </div>
        <p className="org-note">This review uses sample activity. No sign-in is required.</p>
      </section>}

      {view === 'learner' && (selected
        ? <PreviewCourse key={selected.slug} course={selected} path={path} />
        : <>
          <section className="org-panel org-preview-welcome">
            <p className="org-kicker">{preview.name}</p><h1>Your learning dashboard</h1>
            <p>Choose a course below or take the short interest survey.</p>
          </section>
          <LearnerCourseSurvey key={preview.slug} courses={courses} previewCourseHref={path} />
          <section aria-labelledby="org-catalog-heading">
            <h2 id="org-catalog-heading">Your course catalog</h2>
            <div className="org-grid">{courses.map(course => <article className="org-panel org-course" key={course.slug}>
              <p className="org-kicker">{CATEGORY_LABELS[course.category]} · {course.lesson_count} lessons</p>
              <h3>{course.title}</h3>
              <p>{course.description}</p>
              <Link className="org-outline" href={`${path}?course=${course.slug}`}>Explore course →</Link>
            </article>)}</div>
          </section>
        </>)}

      {view === 'admin' && <PreviewStaff courses={courses} path={path} />}
      {view === 'certificate' && <section className="org-panel org-certificate">
        <p className="org-kicker">Sample · For approval</p>
        <p className="org-certificate-brand">{preview.name}</p>
        <h1>Certificate of Completion</h1>
        <p>Sample certificate presented to</p><p className="org-certificate-name">Demo Learner</p>
        <p>for completing <strong>{courses[0].title}</strong></p>
        <p className="org-note">Preview only · No credit issued</p>
      </section>}
    </div>
    <footer className="org-preview-footer">Powered by TCF Learn</footer>
  </main>;
}

function PreviewCourse({course,path}:{course:LearningCourse;path:string}) {
  const number = course.slug === 'turning-forward' ? 2 : 1;
  const sample = (lessons as LearningLesson[]).find(lesson => lesson.course_slug === course.slug && lesson.number === number);
  const question = sample?.content.questions?.[0];
  return <section className="org-panel org-course-detail">
    <Link href={`${path}?view=learner`}>← Back to dashboard</Link>
    <p className="org-kicker">{CATEGORY_LABELS[course.category]}</p>
    <h1>{course.title}</h1><p>{course.description}</p>
    <details><summary>Course outline · {course.lesson_count} lessons</summary>
      <ol>{course.outline.map(lesson => <li key={lesson.number}>{lesson.title}</li>)}</ol>
    </details>
    {sample && <article className="org-sample">
      <p className="org-kicker">Lesson {number} preview</p><h2>{sample.title}</h2>
      {sample.content.topics?.map(topic => <section key={topic.title}>
        <h3>{topic.title}</h3>{topic.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      </section>)}
      {question && <fieldset className="org-question">
        <legend>Sample knowledge check</legend><p>{question.prompt}</p>
        {question.options.map(option => <label key={option}><input type="radio" name="sample-quiz" /> {option}</label>)}
      </fieldset>}
      <p className="org-note">Preview activity stays on this page.</p>
    </article>}
  </section>;
}

function PreviewStaff({courses,path}:{courses:LearningCourse[];path:string}) {
  const guides = new Map(getFacilitatorCourses().map(course => [course.slug,course.guideCount]));
  return <section className="org-panel">
    <p className="org-kicker">Sample data</p><h1>Organization staff dashboard</h1>
    <div className="org-grid org-stats">
      <div><strong>1</strong><span>Demo learner</span></div>
      <div><strong>{courses.length}</strong><span>Courses in this portal</span></div>
      <div><strong>{courses.reduce((sum,course) => sum+(guides.get(course.slug) ?? 0),0)}</strong><span>Facilitator guides</span></div>
    </div>
    <h2>Course assignments and progress</h2>
    <ul className="org-roster">{courses.map((course,index) => <li key={course.slug}>
      <Link href={`${path}?course=${course.slug}`}>{course.title}</Link>
      <span>Demo Learner · {index === 0 ? '1' : '0'} of {course.lesson_count} lessons</span>
    </li>)}</ul>
  </section>;
}
