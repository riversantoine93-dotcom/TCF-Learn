'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { supabase } from '@/lib/supabase';
import { CATEGORY_LABELS } from '@/lib/learning/types';
import { textOnColor } from '@/lib/learning/organization-preview.mjs';
import { MAX_LOGO_BYTES, type BuilderCourse, type BuilderPreview } from '@/lib/learning/white-label-builder';
import LearnerCourseSurvey from './LearnerCourseSurvey';

const api = '/api/super-admin/white-label';
const signIn = '/super-admin/login?next=white-label';

export default function WhiteLabelBuilder() {
  const {user,loading,signOut} = useAuth();
  return <main className="wl">
    <header className="wl-header">
      <span>TCF Learn</span>
      {user && <button type="button" onClick={() => { void signOut(); }}>Sign out</button>}
    </header>
    <div className="wl-body">
      <h1>White-Label Builder</h1>
      {loading ? <p role="status">Checking access…</p> : user
        ? <OwnerStudio key={user.id} accountId={user.id} />
        : <section className="wl-panel">
          <p>Sign in with the TCF Learn owner account to build and review organization previews.</p>
          <Link className="wl-button" href={signIn}>Owner sign-in</Link>
        </section>}
    </div>
  </main>;
}

async function builderRequest(accountId:string, init?:RequestInit) {
  const session = await supabase?.auth.getSession();
  if (session?.data.session?.user.id !== accountId) throw new Error('Your session changed. Sign in again.');
  const response = await fetch(api, {
    ...init, cache:'no-store',
    headers:{Authorization:`Bearer ${session.data.session.access_token}`},
  });
  let result;
  try { result = await response.json(); }
  catch { throw new Error('The builder is unavailable. Try reloading the page.'); }
  if (!response.ok) throw new Error(result.error || 'The builder is unavailable.');
  return result;
}

function OwnerStudio({accountId}:{accountId:string}) {
  const [courses,setCourses] = useState<BuilderCourse[]|null>(null);
  const [search,setSearch] = useState('');
  const [selected,setSelected] = useState<string[]>([]);
  const [error,setError] = useState('');
  const [catalogError,setCatalogError] = useState('');
  const [busy,setBusy] = useState(false);
  const [preview,setPreview] = useState<BuilderPreview|null>(null);
  const [viewing,setViewing] = useState(false);
  const [attempt,setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    builderRequest(accountId)
      .then(result => { if (!cancelled) setCourses(result.courses); })
      .catch(error => { if (!cancelled) setCatalogError(error.message); });
    return () => { cancelled = true; };
  },[accountId,attempt]);

  async function createPreview(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !selected.length) return;
    const body = new FormData(event.currentTarget);
    const logo = body.get('logo');
    if (logo instanceof File && logo.size > MAX_LOGO_BYTES) {
      setError('Choose a logo no larger than 512 KB.');
      return;
    }
    selected.forEach(slug => body.append('course',slug));
    setBusy(true);
    setError('');
    try {
      const result = await builderRequest(accountId,{method:'POST',body});
      setPreview(result.preview);
      setViewing(true);
    } catch (error) { setError(error instanceof Error ? error.message : 'Try again.'); }
    finally { setBusy(false); }
  }

  if (catalogError) return <section className="wl-panel">
    <p role="alert">{catalogError}</p>
    <div className="wl-actions">
      <Link className="wl-button" href={signIn}>Owner sign-in</Link>
      <button type="button" className="wl-outline" onClick={() => {setCatalogError('');setAttempt(attempt+1);}}>Try again</button>
    </div>
  </section>;

  if (!courses) return <p role="status">Checking owner access and loading courses…</p>;
  const visible = courses.filter(course => course.title.toLowerCase().includes(search.trim().toLowerCase()));
  const titles = new Map(courses.map(course => [course.slug,course.title]));

  return <>
    <form onSubmit={createPreview} className="wl-editor" hidden={viewing}>
      <section className="wl-panel">
        <h2>Organization branding</h2>
        <label>Organization name<input name="name" required minLength={2} maxLength={120} placeholder="Example Organization" /></label>
        <label>Portal slug <span>(optional)</span><input name="slug" maxLength={63} placeholder="example-organization" /></label>
        <div className="wl-colors">
          <label>Primary color<input name="primary" type="color" defaultValue="#263d52" /></label>
          <label>Accent color<input name="accent" type="color" defaultValue="#d9b45e" /></label>
        </div>
        <label>Logo <span>(optional)</span><input name="logo" type="file" accept="image/png,image/jpeg,image/webp" /></label>
        <p className="wl-help">PNG, JPEG, or WebP, up to 512 KB.</p>
      </section>
      <section className="wl-panel">
        <h2>Published courses</h2>
        <label>Search by course title<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <p className="wl-help" aria-live="polite">{selected.length} selected{selected.length ? ` · ${selected.map(slug => titles.get(slug)).join(', ')}` : ''}</p>
        <div className="wl-options" role="group" aria-label="Published courses">
          {visible.map(course => <label key={course.slug} className="wl-option">
            <input type="checkbox" checked={selected.includes(course.slug)}
              onChange={event => {
                const checked = event.target.checked;
                setSelected(previous => checked ? [...previous,course.slug] : previous.filter(slug => slug !== course.slug));
              }} />
            <span><strong>{course.title}</strong><small>{CATEGORY_LABELS[course.category]} · {course.lesson_count} lessons</small></span>
          </label>)}
          {!visible.length && <p>No published courses match that search.</p>}
        </div>
      </section>
      <div className="wl-actions wl-editor-end">
        <button type="submit" className="wl-button" disabled={busy || !selected.length}>{busy ? 'Preparing preview…' : 'Create preview'}</button>
        {preview && <button className="wl-outline" type="button" onClick={() => setViewing(true)}>Return to last preview</button>}
        {error && <p role="alert">{error}</p>}
      </div>
    </form>
    {preview && viewing && <Review key={preview.slug} preview={preview} edit={() => setViewing(false)} />}
  </>;
}

const screens = ['Welcome','Learner dashboard','Staff dashboard','Certificate'] as const;

function Review({preview,edit}:{preview:BuilderPreview;edit:()=>void}) {
  const [screen,setScreen] = useState<(typeof screens)[number]>('Welcome');
  const style = {
    '--wl-brand':preview.primary,'--wl-accent':preview.accent,
    '--wl-on-brand':textOnColor(preview.primary),'--lp-gold':preview.accent,
  } as CSSProperties;

  return <section className="wl-review" style={style}>
    <div className="wl-review-bar">
      <p>Private approval preview · {preview.slug}</p>
      <button type="button" className="wl-outline" onClick={edit}>Edit setup</button>
    </div>
    <div className="wl-brand">
      {preview.logo && <img src={preview.logo} alt="" width="54" height="54" />}
      <strong>{preview.name}</strong>
    </div>
    <nav className="wl-tabs" aria-label="Preview screens">
      {screens.map(item => <button key={item} type="button" aria-pressed={screen===item} onClick={() => setScreen(item)}>{item}</button>)}
    </nav>
    <div className="wl-preview-content">
      {screen==='Welcome' && <>
        <h2>Welcome to {preview.name}</h2>
        <p>Explore the courses your organization has selected for you.</p>
        <button type="button" className="wl-branded-button" onClick={() => setScreen('Learner dashboard')}>Preview learner dashboard</button>
      </>}
      {screen==='Learner dashboard' && <>
        <h2>Your learning dashboard</h2>
        <LearnerCourseSurvey courses={preview.courses} previewCourseHref="#course-" />
        <h3>Your course catalog</h3>
        <div className="wl-cards">{preview.courses.map(course => <article id={`course-${course.slug}`} className="wl-panel" key={course.slug}>
          <h4>{course.title}</h4>
          <p>{course.description}</p>
          <details><summary>{course.lesson_count} lessons</summary><ol>{course.outline.map(lesson => <li key={lesson.number}>{lesson.title}</li>)}</ol></details>
          {course.sample && <details>
            <summary>Sample lesson · {course.sample.title}</summary>
            {course.sample.topics.map(topic => <section key={topic.title}><strong>{topic.title}</strong>
              {topic.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            </section>)}
            {course.sample.question && <fieldset><legend>Sample knowledge check</legend>
              <p>{course.sample.question.prompt}</p>
              {course.sample.question.options.map(option => <label key={option}><input type="radio" name={`demo-${course.slug}`} /> {option}</label>)}
            </fieldset>}
          </details>}
        </article>)}</div>
      </>}
      {screen==='Staff dashboard' && <>
        <h2>Staff dashboard</h2>
        <p className="wl-help">Sample learner activity</p>
        <ul className="wl-assigned">{preview.courses.map(course => <li key={course.slug}>
          <strong>{course.title}</strong><span>Demo Learner · 1 of {course.lesson_count} lessons</span>
        </li>)}</ul>
      </>}
      {screen==='Certificate' && <article className="wl-certificate">
        <p>Sample certificate</p><strong>{preview.name}</strong>
        <h2>Certificate of Completion</h2><p>Presented to Demo Learner</p>
        <p>for completing <strong>{preview.courses[0].title}</strong></p>
      </article>}
    </div>
  </section>;
}
