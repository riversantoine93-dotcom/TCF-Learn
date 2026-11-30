import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const courses=read('lib/learning/catalog.json'),lessons=read('scripts/learning-lessons.json'),depth=read('lib/learning/lesson-depth.json'),pathways=read('lib/learning/course-pathways.json');
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const fields={explanations:[],applications:[],practicalChecks:[],questionPrompts:[]};
const courseAudit=courses.map(c=>{
 const rows=lessons.filter(l=>l.course_slug===c.slug),concepts=depth[c.slug],path=pathways[c.slug];
 const issues=[];
 if(rows.length!==c.lesson_count||!path)issues.push('Missing lesson or pathway coverage');
 for(const row of rows){
  const d=concepts[row.number-1];if(d.title!==row.title||row.title!==c.outline[row.number-1]?.title)issues.push('Outline mismatch '+row.number);
  fields.explanations.push(d.explanation);fields.applications.push(d.application);fields.practicalChecks.push(d.check);
  for(const q of row.content.questions){fields.questionPrompts.push(q.prompt);if(q.options.length!==4||new Set(q.options).size!==4)issues.push('Invalid question '+q.id)}
 }
 return {slug:c.slug,title:c.title,category:c.category,focus:path.focus,lessonCount:rows.length,questionCount:rows.reduce((n,l)=>n+l.content.questions.length,0),pathway:path.route,credentialType:path.credentialType,sources:path.sources,issues,lessons:rows.map(row=>({number:row.number,title:row.title,assessmentRevision:row.content.assessmentRevision,questionCount:row.content.questions.length}))};
});
const uniqueness=Object.fromEntries(Object.entries(fields).map(([key,values])=>[key,{count:values.length,uniqueNormalized:new Set(values.map(normalize)).size,duplicateCount:values.length-new Set(values.map(normalize)).size}]));
const report={reviewed:'2026-11-30',courseCount:courses.length,lessonCount:lessons.length,questionCount:fields.questionPrompts.length,uniqueness,
 findings:[
  'The prior 474 lesson explanations and worked applications were already distinct. The main defect was category-wide quiz alternatives and generic explanatory paragraphs appended to each lesson.',
  'Replaced those visible generic paragraphs with the individual lesson explanation, worked application, task, and practical criterion. Preserved the seven-step self-paced structure and source attribution.',
  'Rebuilt all 2370 question prompts around lesson-specific content. Alternatives compare concepts and tasks within the same course rather than repeat category-wide good-judgment slogans.',
  'For the 69 lessons with supporting PDFs rather than a directly matched PDF, practice and checks now use the actual course lesson rather than repeat another course’s exercise.',
  'Added 30 independently selected progression guides to course overviews, final lessons, completed-course views, and printable facilitator packs.',
  'Added assessment revision protection: previous written drafts remain readable, old answer positions are not reused, stale submissions are rejected, and previously earned completions remain accepted.'
 ],
 scopeNotes:[
  'A common learning format and necessary foundational subjects remain. For example, privacy appears in AI, data, and support courses, but each applies it to a different task. Exact-string uniqueness alone is not proof of semantic uniqueness or assessment validity.',
  'Knowledge checks assess concept recognition, task selection, application, and checking results. They are learning exercises, not validated professional certification examinations.',
  'Further-education options are routes to investigate, not guaranteed admission, eligibility, credit transfer, licensure, funding, or job placement.',
  'No learner records, enrollments, completion history, or database schema were changed. Runtime lesson construction applies the same revision as build-time facilitator material.',
  'Authenticated learner submission and actual certificate issuance require a real learner session and are not exercised by the public-page checks.'
 ],courseAudit};
if(courseAudit.some(c=>c.issues.length)||Object.values(uniqueness).some(x=>x.duplicateCount))throw Error('Course audit failed');
fs.writeFileSync('docs/course-catalog-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({courses:report.courseCount,lessons:report.lessonCount,questions:report.questionCount,uniqueness},null,2));
