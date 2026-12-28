import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import catalog from '../lib/learning/catalog.json';
import depth from '../lib/learning/lesson-depth.json';
import lessons from '../scripts/learning-lessons.json';
import pathways from '../lib/learning/course-pathways.json';
import CoursePathway from '../components/CoursePathway';
import {ACCEPTED_COMPLETION_VERSIONS,CURRENT_ASSESSMENT_VERSION} from '../lib/learning/assessment';
import {gradeKnowledgeCheck} from '../lib/learning/validation';

describe('Course-specific curriculum and progression audit',()=>{
 it('covers the exact course/lesson registry, with distinct teaching, cases, checks and question prompts',()=>{
  expect(Object.keys(pathways).sort()).toEqual(catalog.filter(c=>c.category!=='youth').map(c=>c.slug).sort());
  const concepts=new Set<string>(),cases=new Set<string>(),checks=new Set<string>(),prompts=new Set<string>();
  for(const course of catalog.filter(c=>c.category!=='youth')){
   const rows=lessons.filter(l=>l.course_slug===course.slug);expect(rows).toHaveLength(course.lesson_count);
   for(const row of rows){
    const source=depth[course.slug as keyof typeof depth][row.number-1];
    expect(row.title).toBe(course.outline[row.number-1].title);
    concepts.add(source.explanation);cases.add(source.application);checks.add(source.check);
    expect(row.content.questions).toHaveLength(5);
    const normalized=(text:string)=>' '+text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
    expect(new Set(row.content.questions.map(q=>q.options[q.correctIndex])).size).toBe(5);
    const answers=row.content.questions.map(q=>q.correctIndex);
    expect(gradeKnowledgeCheck(answers,row.content.questions).passed).toBe(true);
    row.content.questions.forEach((q,i)=>{
     const answer=normalized(q.options[q.correctIndex]);
     expect(row.content.topics[q.reviewStep-1].paragraphs.some(p=>normalized(p).includes(answer))).toBe(true);
     expect(row.content.questions.some(other=>normalized(other.prompt).includes(answer))).toBe(false);
     expect(prompts.has(q.prompt)).toBe(false);prompts.add(q.prompt);
     for(let wrong=0;wrong<4;wrong++)if(wrong!==q.correctIndex){const attempt=[...answers];attempt[i]=wrong;expect(gradeKnowledgeCheck(attempt,row.content.questions).passed).toBe(false)}
    });
    expect(row.content.topics.flatMap(t=>t.paragraphs).join(' ')).not.toContain('The important distinction is between recognizing an idea');
   }
  }
  expect(concepts.size).toBe(474);expect(cases.size).toBe(474);expect(checks.size).toBe(474);expect(prompts.size).toBe(2370);
 });
 it('connects each case to a distinct work sample and a reusable job aid',()=>{
  const cases=new Set<string>(),models=new Set<string>();
  for(const {content} of lessons){
   const {changedCase,coach,jobAid,model}=content.application;
   cases.add(content.scenario.text);
   models.add(model);
   expect(changedCase).toBeTruthy();
   expect(coach).toBeTruthy();
   expect(jobAid).toHaveLength(2);
   expect(content.topics[1].paragraphs.join(' ')).toContain(model);
   expect(content.topics[2].paragraphs).toContain(jobAid[1]);
  }
  expect(cases.size).toBe(534);
  expect(models.size).toBe(534);
 });
 it('gives all 30 courses independent practical routes with official links and visible credential limits',()=>{
  const fullRoutes=new Set<string>(),focuses=new Set<string>();
  for(const course of catalog.filter(c=>c.category!=='youth')){
   const path=pathways[course.slug as keyof typeof pathways];
   focuses.add(path.focus);fullRoutes.add(JSON.stringify(path));
   expect(path.steps).toHaveLength(3);expect(path.sources.length).toBeGreaterThanOrEqual(2);
   expect(path.sources.every(s=>new URL(s.url).protocol==='https:')).toBe(true);
   for(const completed of [false,true]){
    const html=renderToStaticMarkup(createElement(CoursePathway,{slug:course.slug,completed}));
    expect(html).toContain(path.route.replaceAll('&','&amp;'));
    expect(html).toContain('Further education');expect(html).toContain('Your TCF certificate records course completion.');
    expect(html).toContain('does not award external credentials');
    for(const source of path.sources)expect(html).toContain(source.url.replaceAll('&','&amp;'));
   }
  }
  expect(fullRoutes.size).toBe(30);expect(focuses.size).toBe(30);
  expect(pathways['hvac-foundations'].route).toContain('Section 608');
  expect(pathways['cdl-preparation'].boundary).toContain('does not provide registered ELDT');
  expect(pathways['welding-foundations'].boundary).toContain('performance-based');
  expect(pathways['housing-stability'].steps[2]).toContain('work');
 });
 it('keeps earned completion valid while isolating old answer positions from the revised bank',()=>{
  expect(ACCEPTED_COMPLETION_VERSIONS).toContain('plain-language-v4');
  expect(ACCEPTED_COMPLETION_VERSIONS).toContain('self-paced-v2');expect(ACCEPTED_COMPLETION_VERSIONS).toContain('course-specific-v3');expect(ACCEPTED_COMPLETION_VERSIONS).toContain(CURRENT_ASSESSMENT_VERSION);
  const route=readFileSync('app/api/learning/lesson/route.ts','utf8');
  expect(route).toContain('body.assessmentRevision!==CURRENT_ASSESSMENT_VERSION');expect(route).toContain('status:409');
  expect(route).toContain('saved.data.assessment_version===CURRENT_ASSESSMENT_VERSION?saved.data.answers:[]');
  const player=readFileSync('components/LearningPlayer.tsx','utf8');expect(player).toContain('${number}:${CURRENT_ASSESSMENT_VERSION}');
  expect(player).toContain('number===course.lesson_count||allComplete');
 });
});
