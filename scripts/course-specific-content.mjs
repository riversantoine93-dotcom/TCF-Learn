import depth from '../lib/learning/lesson-depth.json' with {type:'json'};
import readings from '../lib/learning/pdf-lessons.json' with {type:'json'};
// Course-specific source material, not a category-wide answer/distractor bank.
// Alternatives are deliberately other tasks from the SAME course. They remain
// factual statements; the question asks which belongs to the stated task.
const words=s=>new Set(s.toLowerCase().match(/[a-z]{4,}/g)||[]);
function peersFor(slug,row,field){
 const current=words(row[field]);
 return depth[slug].filter(p=>p.number!==row.number).map(p=>({p,score:[...words(p[field])].filter(w=>current.has(w)).length})).sort((a,b)=>b.score-a.score||a.p.number-b.p.number).map(x=>x.p);
}
function item(id,prompt,answer,others,rotation,feedback){
 const alternatives=[...new Set(others)].filter(s=>s!==answer).slice(0,3);
 if(alternatives.length!==3)throw Error(`Not enough distinct alternatives: ${id}`);
 const raw=[answer,...alternatives],shift=rotation%4;
 const options=raw.slice(shift).concat(raw.slice(0,shift));
 return {id,prompt,options,correctIndex:options.indexOf(answer),feedback};
}
export function courseSpecificContent(content,row,course){
 const d=depth[course.slug]?.[row.number-1],pdf=readings[course.slug]?.[row.number-1];
 if(!d||d.title!==row.title)throw Error(`Course-specific teaching missing: ${course.slug}/${row.number}`);
 const k=content.knowledge,local=row.title.toLowerCase(),id=`${course.slug}-${row.number}`;
 const peers=peersFor(course.slug,d,'explanation');
 const noteFor=p=>readings[course.slug][p.number-1];
 const useDirectPDF=pdf.relationship==='matched-course';
 const task=useDirectPDF?pdf.practice:d.application;
 const result=useDirectPDF?pdf.check:d.check;
 const questions=[
  item(`${id}-concept`,`${d.application} What idea best explains what happens here?`,d.explanation,peers.map(p=>p.explanation),row.number,`The relevant concept is ${local}. ${d.explanation}`),
  item(`${id}-decision`,`${k.example} What should you do in this case?`,k.tips[0],peers.map(p=>depth[course.slug][p.number-1].check),row.number+1,`${k.tips[0]} The instruction applies to the situation described in ${local}.`),
  item(`${id}-application`,`${d.application} What should you check in this case?`,d.check,peers.map(p=>p.check),row.number+2,`For this application: ${d.check} ${d.explanation}`),
  item(`${id}-practice`,`${useDirectPDF?pdf.teaching:d.explanation} Which task lets you practice this skill?`,task,peers.map(p=>useDirectPDF?noteFor(p).practice:p.application),row.number+3,`${task} ${result}`),
  useDirectPDF
   ? item(`${id}-result`,`${task} How can you check your work?`,result,peers.map(p=>noteFor(p).check),row.number+4,`${result} Compare the result to the task in ${local}.`)
   : item(`${id}-transfer`,`${d.explanation} Which other example shows this same idea?`,k.example,peers.map(p=>p.application),row.number+4,`${k.example} ${k.tips[0]}`),
 ];
 const topics=[
  {title:`Understand: ${row.title}`,paragraphs:[d.explanation,...content.topics[0].paragraphs.filter(p=>p.startsWith('From the course reading:'))]},
  {title:`Practice: ${row.title}`,paragraphs:[k.tips[0],`Worked application: ${d.application}`,`Worked example: ${k.example}`,...content.topics[1].paragraphs.filter(p=>p.startsWith('Short practice:'))]},
  {title:`Check: ${row.title}`,paragraphs:[`Practical check: ${d.check}`,...content.topics[2].paragraphs.filter(p=>p.startsWith('Reading check:'))]},
 ];
 // Preserve source-attributed teaching, but stop recycling supporting PDF tasks
 // across the three courses that have no matching PDF of their own.
 if(!useDirectPDF){
  topics[0].paragraphs=topics[0].paragraphs.filter(p=>!p.startsWith('From the course reading:'));
  topics[0].paragraphs.push(`From the course reading: ${pdf.teaching}`);
  topics[1].paragraphs=topics[1].paragraphs.filter(p=>!p.startsWith('Short practice:'));
  topics[1].paragraphs.push(`Short practice: ${d.application} ${d.check}`);
  topics[2].paragraphs=topics[2].paragraphs.filter(p=>!p.startsWith('Reading check:'));
  topics[2].paragraphs.push(`Reading check: ${d.check}`);
 }
 // Every keyed response must be present in the teaching before the quiz.
// Keep PDF tasks and checks explicit even when the upstream formatting changes.
if(useDirectPDF){
 for(const [index,prefix,value] of [[1,'Short practice: ',task],[2,'Reading check: ',result]]){
  if(!topics[index].paragraphs.some(p=>p.includes(value)))topics[index].paragraphs.push(prefix+value);
 }
}
for(const q of questions){
 const answer=q.options[q.correctIndex];
 if(!topics.some(t=>t.paragraphs.some(p=>p.includes(answer))))throw Error('Missing teaching for '+q.id);
}
const positive=row.number%2===1;
 const story=positive?`${d.application} Think about what you would do. Then read this tip: ${d.check}`:`${k.example} Compare this situation with the worked application: ${d.application} Use this tip to spot the problem: ${d.check}`;
 const reflectionQuestions=[
  `What does this idea mean in your own words? ${d.explanation}`,
  `${d.application} What would you do, and why?`,
  `How would you check your work? ${d.check}`,
 ];
 const microlearning={...content.microlearning,
  focus:d.explanation,purpose:`${course.title}: ${d.explanation} ${d.check}`,
  retrieval:[
   {prompt:`Without looking back, explain the main idea in this example: ${d.application}`,guide:d.explanation+' '+pdf.teaching},
   {prompt:`What would you do here? Explain why: ${task}`,guide:k.tips[0]+' '+d.application},
   {prompt:`How would you show that you did this task well? ${task}`,guide:d.check+' '+result},
  ],
  successCriteria:[d.explanation,task,d.check],
  habit:{...content.microlearning.habit,evidence:d.check,reviewPrompt:`Try this example again. Change one detail: ${d.application} Explain how that changes your response using ${local}.`},
 };
 return {...content,question:questions[0].prompt,options:questions[0].options,correctIndex:questions[0].correctIndex,feedback:questions[0].feedback,teaching:d.explanation,assessmentRevision:'course-specific-v3',topics,outcomes:topics.map(t=>t.title),questions,microlearning,
  why:`${course.title} develops this skill for a particular purpose: ${course.description} In ${local}, ${d.explanation} The practical application is concrete: ${d.application} Use this check to decide whether your response meets the lesson's goal: ${d.check}`,
  overview:`In ${local}, ${d.explanation}`,objective:`Apply ${local}: ${d.check}`,
  scenario:{kind:positive?'Constructive response':'Setback and recovery',text:story},practice:story,reflectionQuestions,
  actionPrompt:`For ${local}, write your response to the supplied situation. Use this tip to explain your choice: ${d.check}`,
 };
}
