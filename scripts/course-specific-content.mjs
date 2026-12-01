import depth from '../lib/learning/lesson-depth.json' with {type:'json'};
import plain from '../lib/learning/plain-lessons.json' with {type:'json'};
import readings from '../lib/learning/pdf-lessons.json' with {type:'json'};
import {CURRENT_ASSESSMENT_VERSION} from '../lib/learning/assessment-version.mjs';

const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const mentions = (text, phrase) => (' '+normalize(text)+' ').includes(' '+normalize(phrase)+' ');
const words = text => new Set(normalize(text).match(/[a-z]{4,}/g) || []);

// Stable ordering across builds and sessions, independent of the lesson number.
function answerPosition(id) {
 let hash = 2166136261;
 for (const character of id) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
 return ((hash ^ (hash >>> 16)) >>> 0) % 4;
}

function item(id, prompt, answer, peers, reviewStep, feedback = answer) {
 const known = new Set([normalize(answer)]);
 const alternatives = [];
 for (const peer of peers) {
  const key = normalize(peer);
  if (known.has(key)) continue;
  alternatives.push(peer);
  known.add(key);
  if (alternatives.length === 3) break;
 }
 if (alternatives.length !== 3) throw Error(`Not enough distinct answers for ${id}`);
 const correctIndex = answerPosition(id);
 alternatives.splice(correctIndex, 0, answer);
 return {id, prompt, options:alternatives, correctIndex, reviewStep, feedback};
}

function relatedRows(slug, number, rule) {
 const target = words(rule);
 return plain[slug].map((entry, index) => ({
  entry, index, rank:[...words(entry.rule)].filter(word => target.has(word)).length,
 })).filter(({index}) => index !== number-1).sort((a,b) => b.rank-a.rank || a.index-b.index);
}

// Shorten recurring formal phrases in the source-derived examples. Keep field terms and the
// full background available in the source notes when a learner wants to go further.
function simpleExample(text) {
 return text
  .replace(/\bA fictional (?:learner|participant)\b/g, 'A learner')
  .replace(/\bA fictional (?:case|example)\b/g, 'A sample case')
  .replace(/\b([Aa]) fictional (\w+)/g, '$1 sample $2')
  .replace(/\b([Ff])ictional\b/g, (_,first) => first === 'F' ? 'Sample' : 'sample')
  .replace(/\b(?:prior to)\b/g, 'before')
  .replace(/\bin order to\b/g, 'to')
  .replace(/\b(?:in the event that)\b/g, 'if')
  .replace(/\bsubsequent\b/g, 'next')
  .replace(/\bthe intended result\b/g, 'what you want to happen')
  .replace(/\bauthorization\b/g, 'permission')
  .replace(/\bthe appropriate\b/g, 'the right')
  .replace(/\bdocumentation\b/g, 'written records')
  .replace(/\badditional\b/g, 'more')
  .replace(/\bobserved condition\b/g, 'what you saw')
  .replace(/\b(?:[Cc])onfirm\b/g, match => match[0] === 'C' ? 'Check' : 'check')
  .replace(/\bthe relevant\b/g, 'the right')
  .replace(/\b(?:[Vv])erify\b/g, match => match[0] === 'V' ? 'Check' : 'check')
  .replace(/\b(?:[Dd])ocument\b(?= (?:the|what|one|each|[a-z]+ and)\b)/g, match => match[0] === 'D' ? 'Write down' : 'write down')
  .replace(/\b(?:[Ii])dentify\b/g, match => match[0] === 'I' ? 'Find' : 'find')
  .replace(/; (?!and |or |but )([a-z])/g, (_, char) => '. '+char.toUpperCase());
}

function checkQuestionCoverage(id, questions, topics) {
 for (const question of questions) {
  const answer = question.options[question.correctIndex];
  if (!topics[question.reviewStep-1]?.paragraphs.some(paragraph => mentions(paragraph, answer))) {
   throw Error(`Review step is missing the teaching for ${question.id}`);
  }
  if (questions.some(({prompt}) => mentions(prompt, answer))) {
   throw Error(`A quiz prompt in ${id} gives away the answer to ${question.id}`);
  }
 }
}

const fearMapping = {
 example:'You applied for a job last week. You worry that a follow-up will bother the hiring team.',
 task:'Write a short follow-up note and choose a day to send it.',
 solution:'Pick one step you can take even while you feel afraid.',
 prompts:[
  ['Which part of Fear Mapping comes first?', 'Name what you fear will happen.', ['Write the follow-up note.', 'Pick a day to send the note.', 'Look at how the step went.'], 1],
  ['You sent an application but have heard nothing back. Which line is a fact?', 'You sent an application and are still waiting.', ['The team did not like you.', 'A note will cost you the job.', 'The job has already gone to someone else.'], 1],
  ['You think the team might take a few days to reply. What kind of thought is that?', 'It is one likely outcome to weigh.', ['It is proof you got the job.', 'It is the worst outcome you can think of.', 'It is a step you can take this week.'], 1],
  ['You want to take one step this week while you wait to hear back. What could you do?', 'Draft a short follow-up and choose when to send it.', ['Set a date when the hiring team must call you.', 'Make yourself stop feeling afraid before you act.', 'Decide what the hiring team thinks based on the delay.'], 2],
  ['How do you know that the step you chose fits the Fear Mapping plan?', 'It is small, in your control, and can be done this week.', ['It makes someone else give you the result you want.', 'It keeps you from ever having to face the worry.', 'It depends on the hiring team getting back to you first.'], 3],
 ],
};

export function courseSpecificContent(content, row, course) {
 const {slug} = course;
 const index = row.number-1;
 const original = depth[slug]?.[index];
 const core = plain[slug]?.[index];
 const pdf = readings[slug]?.[index];
 if (!original || !core || !pdf || [original,core,pdf].some(entry => entry.title !== row.title)) {
  throw Error(`Lesson sources do not match ${slug}/${row.number}`);
 }
 const matched = pdf.relationship === 'matched-course';
 const title = slug === 'welding-foundations' && row.title === 'Protective equipment'
  ? 'Protective gear for welding'
  : row.title;
 const local = title.toLowerCase();
 const id = `${slug}-${row.number}`;
 const {rule, practice, check} = core;
 const knowledge = content.knowledge;
 const special = id === 'turning-forward-2';
 const example = special ? fearMapping.example : id === 'cdl-preparation-4'
  ? 'The illustration shows a damaged tire and an unsecured item. How would you report what you see?'
  : simpleExample(original.application);
 const constructive = row.number % 2 === 1;
 const scenario = {
  kind:special || constructive ? 'Constructive response' : 'Setback and recovery',
  text:special || constructive ? example : `${example} Think about what could go wrong if a step is missed.`,
 };
 const exercise = special ? fearMapping.task : simpleExample(matched ? pdf.practice : knowledge.example);
 const workCheck = special ? fearMapping.solution : simpleExample(original.check);
 const topics = [
  {title:'What to know', paragraphs:[rule]},
  {title:'Try the skill', paragraphs:[practice, `Practice example: ${exercise}`]},
  {title:'Check your work', paragraphs:[check, `One more check: ${workCheck}`]},
 ];
 if (special) {
  topics[0].paragraphs.push(
   'Name what you fear will happen. Write the worst case and the most likely case. Use facts to help tell them apart.',
   'You sent an application and are still waiting. Those are facts. A wait of a few days is one possible result. It is one likely outcome to weigh.',
  );
  topics[1].paragraphs.push('Draft a short follow-up and choose when to send it.');
  topics[2].paragraphs.push('How do you know the step fits your plan? It is small, in your control, and can be done this week.');
 }
 const peers = relatedRows(slug, row.number, rule);
 const questions = special ? fearMapping.prompts.map(([prompt, answer, alternatives, step], i) =>
  item(`${id}-${i+1}`, prompt, answer, alternatives, step)
 ) : [
  item(`${id}-concept`, `What is the main idea in “${title}”?`, rule, peers.map(({entry}) => entry.rule), 1),
  item(`${id}-decision`, `Which step will help you practice ${local}?`, practice, peers.map(({entry}) => entry.practice), 2),
  item(`${id}-check`, `How can you tell if you used the skill in “${title}”?`, check, peers.map(({entry}) => entry.check), 3),
  item(`${id}-example`, `Which example fits the lesson on ${local}?`, exercise, peers.map(({index,entry}) => simpleExample(matched ? readings[slug][index].practice : entry.practice)), 2),
  item(`${id}-application`, `${example} What should you check in this case?`, workCheck, peers.map(({index}) => simpleExample(depth[slug][index].check)), 3),
 ];
 checkQuestionCoverage(id, questions, topics);

 const extraTeaching = [
  [original.explanation, `From the course reading: ${pdf.teaching}`],
  [`Worked application: ${original.application}`, `Worked example: ${knowledge.example}`, ...(matched ? [`Short practice: ${pdf.practice}`] : [])],
  [`Practical check: ${original.check}`, ...(matched ? [`Reading check: ${pdf.check}`] : [])],
 ];
 const microlearning = {
  ...content.microlearning,
  focus:rule,
  purpose:practice,
  retrieval:[
   {prompt:`In your own words, how does this idea help with ${local}?`, guide:rule},
   {prompt:'What is one useful step you could take in this case?', guide:practice},
   {prompt:'How could you tell if the step helped you do the task?', guide:check},
  ],
  successCriteria:[rule,practice,check],
  connection:'If you choose, talk through the sample with someone you trust. Use the example or make up a new one. Keep private facts out of it.',
  habit:{
   cue:`a task comes up that uses ${row.title.toLowerCase()}`,
   routine:`take a moment to use this tip. ${practice}`,
   evidence:check,
   restart:'If you miss a chance to practice, try again at the next suitable cue.',
   reviewPrompt:`Try the skill in “${title}” with one detail changed. What would you do now?`,
  },
 };
 const first = questions[0];
 return {
  ...content,
  question:first.prompt, options:first.options, correctIndex:first.correctIndex, feedback:first.feedback,
  teaching:rule, assessmentRevision:CURRENT_ASSESSMENT_VERSION, topics, extraTeaching, questions, microlearning,
  outcomes:topics.map(topic => topic.title),
  why:practice, overview:rule, objective:practice,
  scenario, practice:scenario.text,
  reflectionQuestions:special
   ? ['What do you fear will happen?', 'What is the worst case? What is most likely?', 'What is one small step you can take this week?']
   : ['What do you know from this case?', 'What step would you take next?', 'How would you check your choice?'],
  actionPrompt:special ? 'Write a two-line follow-up note. Pick a day this week when you could send it.' : 'Write one step you would take in the case. Say how you would check your work.',
 };
}
