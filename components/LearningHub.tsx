"use client";
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {useAuth} from '@/components/AuthProvider';
import {supabase} from '@/lib/supabase';
import type {LearningCourse} from '@/lib/learning/types';
import {CATEGORY_LABELS} from '@/lib/learning/types';
import catalog from '@/lib/learning/catalog.json';
import './learning-platform.css';
import LearnerCourseSurvey from './LearnerCourseSurvey';
import {courseThumbnails} from '@/lib/learning/course-thumbnails';
import LearningReviewQueue from './LearningReviewQueue';
const publicCatalog = catalog as LearningCourse[];
export function LearningIcon({kind='reentry'}:{kind?:string}){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">{kind==='technology'?<><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M9 8l-2 2 2 2m6-4 2 2-2 2"/></>:kind==='trades'?<><path d="m14 4 1 4 4 1 2-3a7 7 0 0 1-9 8l-6 6a2 2 0 0 1-3-3l6-6a7 7 0 0 1 5-7Z"/></>:<><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/></>}</svg>}
export function LearningShell({children,active='dashboard'}:{children:React.ReactNode;active?:string}){
 const {user,signOut}=useAuth();const [open,setOpen]=useState(false);const [admin,setAdmin]=useState(false);
 useEffect(()=>{let cancelled=false;setAdmin(false);if(!user||!supabase)return;
 supabase.auth.getSession().then(async({data})=>{if(!data.session)return;const r=await fetch('/api/organization/access',{headers:{Authorization:`Bearer ${data.session.access_token}`}});if(!r.ok)return;const payload=await r.json();if(!cancelled)setAdmin(Boolean(payload.canAccessAdmin))}).catch(()=>{});return()=>{cancelled=true};},[user]);
 const name=typeof user?.user_metadata?.full_name==='string'?user.user_metadata.full_name:'Learner';
 return <main className="learn-platform"><button className="learn-mobile-menu" type="button" onClick={()=>setOpen(!open)} aria-expanded={open}>☰ TCF LEARN <span>Menu</span></button><aside className={`learn-sidebar ${open?'is-open':''}`}><Link className="learn-brand" href="/dashboard"><img src="/learn-logo.png" alt="TCF Learn"/><div><b>TCF <span>LEARN</span></b><small>Changing the narrative.<br/>Changing lives.</small></div></Link><div className="learn-identity"><span>{name.charAt(0).toUpperCase()}</span><div><b>{user?name:'Welcome to TCF Learn'}</b><small>{user?'Your learning space':'Explore the course catalog'}</small></div></div><nav aria-label="Learning navigation"><Link className={active==='dashboard'?'selected':''} href="/dashboard">⌂ <span>Dashboard</span></Link><small>LEARN & GROW</small><Link className={active==='catalog'?'selected':''} href="/courses">▦ <span>Course Catalog</span></Link><Link href="/courses?view=mine">✓ <span>My Courses</span></Link><Link href="/profile">○ <span>My Profile</span></Link>{admin&&<Link href="/organization/admin">♙ <span>Admin Dashboard</span></Link>}<small>TCF COMMUNITY</small><Link href="/organizations">◇ <span>Organization Plans</span></Link><a href="https://theconvictionfictionpodcast.com/#episodes" target="_blank" rel="noreferrer">◉ <span>Listen to the Podcast</span>↗</a></nav><div className="learn-sidebar-bottom"><p>One decision.<br/><strong>A different direction.</strong></p>{user?<button onClick={()=>signOut()} type="button">Sign out →</button>:<Link href="/login">Learner Login →</Link>}</div></aside><div className="learn-content">{children}<footer className="learn-footer">TCF Learn · Learning you can put into practice.<a href="https://theconvictionfictionpodcast.com" target="_blank" rel="noreferrer">The Conviction Fiction ↗</a></footer></div></main>
}
export default function LearningHub({mode='dashboard'}:{mode?:'dashboard'|'catalog'}){
 const {user,loading}=useAuth();
 const userId = user?.id ?? null;
 const [loadedCatalog, setLoadedCatalog] = useState<{userId: string | null; courses: LearningCourse[]} | null>(null);
 const [fetching,setFetching]=useState(true);const [error,setError]=useState('');const [search,setSearch]=useState('');const [category,setCategory]=useState('all');const [status,setStatus]=useState('all');const [attempt,setAttempt]=useState(0);
 // A mounted dashboard can switch users before the new account's catalog arrives.
 const currentCatalog = loadedCatalog?.userId === userId ? loadedCatalog : null;
 const courses = currentCatalog?.courses ?? publicCatalog;
 const busy = loading || fetching || !currentCatalog;

 useEffect(()=>{
  const params = new URLSearchParams(window.location.search);
  if (params.get('view') === 'mine') setStatus('mine');
  const requestedCategory = params.get('category');
  if (requestedCategory && Object.hasOwn(CATEGORY_LABELS, requestedCategory)) {
   setCategory(requestedCategory);
  }
 },[]);
 useEffect(() => {
  if (loading) return;
  let cancelled = false;
  setFetching(true);
  setError('');

  async function loadCatalog() {
   const headers: Record<string, string> = {};
   if (userId && supabase) {
    const {data, error} = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.user.id !== userId) throw Error('Please sign in again.');
    headers.Authorization = `Bearer ${data.session.access_token}`;
   }

   const response = await fetch('/api/learning/catalog', {headers, cache: 'no-store'});
   const payload = await response.json();
   if (!response.ok) throw Error(payload.error);
   if (!cancelled) setLoadedCatalog({userId, courses: payload.courses});
  }

  loadCatalog().catch(error => {
   if (cancelled) return;
   setError(error.message || 'Unable to load your courses.');
   setLoadedCatalog({userId, courses: publicCatalog});
  }).finally(() => {
   if (!cancelled) setFetching(false);
  });
  return () => { cancelled = true; };
 }, [userId, user, loading, attempt]);
 const visible=useMemo(()=>courses.filter(c=>(category==='all'||c.category===category)&&(`${c.title} ${c.description}`.toLowerCase().includes(search.toLowerCase()))&&(status==='all'||status==='mine'&&c.accessible||status==='progress'&&c.accessible&&(c.completed||0)>0&&(c.percent||0)<100||status==='complete'&&c.accessible&&c.percent===100)),[courses,category,search,status]);
 const assigned=courses.filter(c=>c.accessible);const finished=assigned.filter(c=>c.percent===100);const totalLessons=courses.reduce((n,c)=>n+c.lesson_count,0);const next=assigned.find(c=>(c.percent||0)>0&&(c.percent||0)<100)||assigned[0];
 const first=typeof user?.user_metadata?.full_name==='string'?user.user_metadata.full_name.split(' ')[0]:null;
 return <LearningShell active={mode}><header className="learn-topbar"><span>{mode==='dashboard'?'YOUR LEARNING DASHBOARD':'COURSE CATALOG'}</span><Link href={user?'/profile':'/login'}>{user?'My account':'Learner Login'} <span>→</span></Link></header><section className="learn-welcome"><div><p className="learn-eyebrow">BUILD SKILLS. CREATE OPTIONS.</p><h1>{mode==='dashboard'?(first?`Welcome back, ${first}.`:'Your next chapter starts here.'):'Learn something that moves you forward.'}</h1><p>Practical courses for work, technology, reentry, and the move into adult life. Take one lesson, practice one skill, and keep building.</p></div><div className="learn-welcome-mark"><LearningIcon/><span>FORWARD<br/><b>IS A PRACTICE.</b></span></div></section><div className="learn-stats"><article><strong>{courses.length}</strong><span>Courses to explore</span></article><article><strong>{totalLessons}</strong><span>Lessons across the catalog</span></article><article><strong>{busy?'—':assigned.length}</strong><span>Courses assigned to you</span></article><article><strong>{busy?'—':finished.length}</strong><span>Courses completed</span></article></div>
 {error&&<div className="learn-notice" role="alert">{error} <button onClick={()=>setAttempt(a=>a+1)}>Retry</button></div>}
 {mode==='dashboard'&&user&&<LearnerCourseSurvey key={user.id} user={user} courses={courses}/>}
 {mode==='dashboard'&&user&&next&&!busy&&<section className="learn-next"><div><p className="learn-eyebrow">KEEP YOUR MOMENTUM</p><h2>{next.title}</h2><p>{next.completed||0} of {next.lesson_count} lessons complete · Pick up where you left off.</p></div><Link className="learn-button" href={next.legacy_url||`/learn/${next.slug}/${next.nextLesson||1}`}>Continue learning →</Link></section>}
 {!busy&&!assigned.length&&<div className="learn-access-note">Explore every course outline below. {user?'Your organization administrator can assign your learner seat to unlock lessons.':'Sign in with your organization learner account to begin.'} <Link href={user?'/organizations':'/login'}>{user?'Organization plans':'Learner Login'} →</Link></div>}
 <LearningReviewQueue userId={user?.id}/><section className="learn-catalog"><div className="learn-catalog-heading"><div><p className="learn-eyebrow">YOUR COURSE COLLECTION</p><h2>{status==='mine'?'My Courses':'Course Catalog'}</h2></div><label className="learn-search"><span className="sr-only">Search courses</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search courses…" type="search"/></label></div><div className="learn-filters"><div role="group" aria-label="Course category">{[['all','All courses'],...Object.entries(CATEGORY_LABELS).filter(([key])=>courses.some(course=>course.category===key))].map(([key,label])=><button className={category===key?'selected':''} aria-pressed={category===key} key={key} onClick={()=>setCategory(key)}>{label}</button>)}</div><label><span className="sr-only">Filter by progress</span><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All courses</option><option value="mine">Assigned to me</option><option value="progress">In progress</option><option value="complete">Completed</option></select></label></div><p className="learn-results" aria-live="polite">{busy?'Checking course access…':`${visible.length} course${visible.length===1?'':'s'}`}</p><div className="learn-course-grid">{visible.map(course=><article key={course.slug} className="learn-course-card"><div className={`learn-card-art ${course.category}`}><img src={courseThumbnails[course.category]} alt={`${CATEGORY_LABELS[course.category]} course collection`} width={1672} height={941} loading="lazy" decoding="async"/></div><div className="learn-card-body"><div className="learn-card-title"><h3>{course.title}</h3><span className="learn-level">Foundations</span></div><p>{course.description}</p><div className="learn-card-meta"><span>◷ {Math.round(course.duration_minutes/60*10)/10} hrs estimated</span><span>▤ {course.lesson_count} lessons · short steps</span></div>{course.accessible&&<div className="learn-card-progress"><div><span>{course.percent===100?'Completed':`${course.completed||0} lessons complete`}</span><b>{course.percent||0}%</b></div><progress value={course.percent||0} max="100" aria-label={`${course.title} progress`}/></div>}<Link className="learn-button" href={course.accessible?(`/learn/${course.slug}/${course.nextLesson||1}`):`/learn/${course.slug}`}>{busy?'View course':course.accessible?(course.percent===100?'Review Course':course.completed?'Continue Course':'Start Course'):'Explore Course'} <span>→</span></Link></div></article>)}</div>{!visible.length&&<div className="learn-empty"><h3>No courses match this view.</h3><p>Try another category or search, or explore all course outlines.</p><button className="learn-button" onClick={()=>{setSearch('');setCategory('all');setStatus('all')}}>Show all courses</button></div>}</section></LearningShell>
}
