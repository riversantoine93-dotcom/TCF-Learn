import {readFileSync} from 'node:fs';
import sources from '../lib/learning/young-adult-sources.json' with {type:'json'};
import {CURRENT_ASSESSMENT_VERSION} from '../lib/learning/assessment-version.mjs';

const chunks = [
  ['orient','Start here',2],['learn','Learn the idea',3],['apply','See it done',3],
  ['check','Check your work',3],['scenario','Try it',4],['quiz','Knowledge check',3],['transfer','Use it again',2],
].map(([id,label,minutes]) => ({id,label,minutes}));

// Each item uses the relevant teaching step as its answer and distinct work
// from nearby lessons for its alternatives. Rotate placements across the bank.
function question(slug, number, index, prompt, answer, alternatives, reviewStep, feedback) {
  const options = [answer, ...alternatives];
  const start = (number + index + slug.length) % options.length;
  return {
    id:`${slug}-${number}-${index + 1}`, prompt, options:[...options.slice(start), ...options.slice(0,start)],
    correctIndex:(options.length - start) % options.length, reviewStep, feedback,
  };
}

export function buildYoungAdultCurriculum() {
  const courses = [];
  const lessons = [];
  const text = readFileSync(new URL('./curriculum-young-adult.txt', import.meta.url), 'utf8').trim();
  for (const block of text.split(/\n\s*\n/)) {
    const [header, ...lines] = block.split('\n');
    const [title, slug, description, source] = header.split('|');
    const rows = lines.map(line => line.split('|'));
    if (!title || !slug || !description || !sources[source] || rows.length !== 6 ||
        rows.some(row => row.length !== 9 || row.some(field => !field.trim()))) {
      throw Error(`Invalid young adult course: ${slug}`);
    }
    courses.push({
      slug,title,description,category:'youth',duration_minutes:120,lesson_count:6,legacy_url:null,
      outline:rows.map(([title],i) => ({number:i + 1,title})),
    });
    rows.forEach(([title, scenario, rule, practice, model, check, changedCase, coach, purpose], i) => {
      const number = i + 1;
      const peers = [1,2,3].map(offset => rows[(i + offset) % rows.length]);
      const prompts = [
        [`What is the main point in “${title}”?`,2,1],
        [`${scenario} What step fits this case?`,3,2],
        [`Which work sample fits “${title}”?`,4,2],
        [`How can you check your work on “${title}”?`,5,3],
        [`Why would someone use the skill in “${title}”?`,8,1],
      ];
      const questions = prompts.map(([prompt,field,step], index) => {
        const answer = rows[i][field];
        return question(slug,number,index,prompt,answer,peers.map(peer => peer[field]),step,
          `${answer} ${field === 8 ? rule : purpose}`);
      });
      const references = [{sourceId:source,note:'Read more from the source. The case and work sample are fictional.'}];
      if (slug === 'teen-stress-and-help' && number === 5) {
        references.push({sourceId:'crisis-support',note:'U.S. crisis support by call, text, or chat.'});
      }
      if (slug === 'teen-healthy-relationships' && number >= 4) {
        references.push({sourceId:'relationship-support',note:'Find options for private relationship support in the U.S.'});
      }
      lessons.push({course_slug:slug,number,title,content:{
        version:'self-paced-v2',assessmentRevision:CURRENT_ASSESSMENT_VERSION,
        objective:practice,teaching:rule,overview:rule,context:description,why:purpose,minutes:20,
        outcomes:['Why it matters','See it done','Check your work'],
        extraTeaching:[[],[],[]],
        scenario:{kind:'Practice case',text:scenario},
        topics:[
          {title:'Why it matters',paragraphs:[rule,purpose]},
          {title:'See it done',paragraphs:[practice,model]},
          {title:'Check your work',paragraphs:[check]},
        ],
        knowledge:{example:model,tips:[check],focus:rule,references},
        practice:scenario,
        application:{model,changedCase,coach,jobAid:[practice,check]},
        reflection:'Use the made-up case to write your answer. Keep your private details out.',
        reflectionQuestions:[
          'What fact in the case guides your first step?',
          'What would you do after the detail changes?',
          'How would you check that your step helped?',
        ],
        actionPrompt:number === 6
          ? 'Make your final work sample for this course. Use the changed case and check the result with the job aid.'
          : 'Make a short work sample for the changed case. Use the job aid to check it.',
        microlearning:{
          version:'micro-v1',focus:rule,purpose,chunks,
          retrieval:[
            {prompt:'How does this idea help the person in the case?',guide:rule},
            {prompt:'What could the person do first in this case?',guide:practice},
            {prompt:'How could the person check that the step helped?',guide:check},
          ],
          successCriteria:[rule,practice,check],
          connection:'If you choose, use the sample or make up a new one. You may practice on your own or talk with someone you trust.',
          habit:{
            cue:`a task comes up that uses “${title.toLowerCase()}”`,routine:practice,evidence:check,
            restart:'If you miss a chance to try the skill, try again at the next suitable cue.',
            reviewPrompt:changedCase,
          },
        },
        question:questions[0].prompt,options:questions[0].options,
        correctIndex:questions[0].correctIndex,feedback:questions[0].feedback,questions,
      }});
    });
  }

  if (courses.length !== 10 || new Set(courses.map(course => course.slug)).size !== 10) {
    throw Error('Expected ten distinct young adult courses');
  }
  return {courses,lessons};
}
