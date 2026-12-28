import type { LearningCourse } from './types';

export const COURSE_SURVEY_KEY = 'tcf_course_interests';

type Interest =
  | 'tools' | 'build' | 'wood' | 'finish' | 'metal' | 'wiring' | 'water' | 'climate' | 'repair' | 'driving'
  | 'computers' | 'support' | 'network' | 'security' | 'web' | 'code' | 'data' | 'documents' | 'ai'
  | 'first-job' | 'first-pay' | 'speak-up' | 'digital-work' | 'path-fit' | 'peer-pressure'
  | 'teen-boundaries' | 'bullying' | 'ask-for-help' | 'fair-treatment'
  | 'write' | 'people' | 'plan' | 'job' | 'business' | 'money' | 'housing' | 'habits' | 'choices' | 'service';

type Choice = {
  id: string;
  label: string;
  interests: readonly Interest[];
};

type Question = {
  id: string;
  title: string;
  weight: number;
  choices: readonly Choice[];
};

export const youngAdultInterests = [
  {id:'first-job', label:'Apply and get ready for my first job', interests:['first-job']},
  {id:'first-pay', label:'Read a paycheck and plan what to do with it', interests:['first-pay']},
  {id:'speak-up', label:'Speak up and solve problems at work', interests:['speak-up']},
  {id:'digital-work', label:'Use email, files, and forms for school or work', interests:['digital-work']},
  {id:'path-fit', label:'Compare options after high school', interests:['path-fit']},
  {id:'peer-pressure', label:'Make my own choices when friends push me', interests:['peer-pressure']},
  {id:'teen-boundaries', label:'Set and respect limits in friendships and dating', interests:['teen-boundaries']},
  {id:'bullying', label:'Respond to bullying and harmful group chats', interests:['bullying']},
  {id:'ask-for-help', label:'Handle stress and ask for support', interests:['ask-for-help']},
  {id:'fair-treatment', label:'Speak up about unfair treatment', interests:['fair-treatment']},
] as const satisfies readonly Choice[];

const unsure: Choice = { id:'unsure', label:'I’m still exploring', interests:[] };

export const courseSurveyQuestions: readonly Question[] = [
  {
    id:'strength', title:'What feels most natural to you?', weight:2,
    choices:[
      {id:'hands', label:'Using my hands and tools', interests:['tools','build','repair']},
      {id:'tech', label:'Figuring out how tech works', interests:['computers','support','code']},
      {id:'details', label:'Spotting patterns or small details', interests:['data','security','plan']},
      {id:'people', label:'Talking with people or helping them', interests:['people','service']},
      {id:'words', label:'Writing or making things easy to understand', interests:['write','documents','web']},
      {id:'plans', label:'Making a plan and keeping things on track', interests:['plan','habits','money']},
      unsure,
    ],
  },
  {
    id:'interest', title:'What would you most like to learn?', weight:12,
    choices:[
      {id:'climate', label:'How heating and cooling systems work', interests:['climate']},
      {id:'wood', label:'How to build with wood, brick, or blocks', interests:['wood','build']},
      {id:'wiring', label:'How power, wires, and lights work', interests:['wiring']},
      {id:'plumbing', label:'How pipes and drains work', interests:['water']},
      {id:'metal', label:'How to join and work with metal', interests:['metal']},
      {id:'finishing', label:'How to paint and finish walls', interests:['finish']},
      {id:'trucks', label:'What it takes to drive a truck for work', interests:['driving']},
      {id:'it', label:'How to help with computer and internet problems', interests:['support','network','security']},
      {id:'web', label:'How to build a website or write code', interests:['web','code']},
      {id:'office', label:'How to use email, files, and work documents', interests:['documents','write','computers']},
      {id:'data', label:'How to work with numbers, charts, or AI tools', interests:['data','ai']},
      {id:'career', label:'How to find work or start a business', interests:['job','business']},
      {id:'life', label:'How to plan for bills, housing, or a fresh start', interests:['money','housing','plan']},
      {id:'growth', label:'How to handle stress, make choices, or lead', interests:['habits','choices','service']},
      ...youngAdultInterests,
      unsure,
    ],
  },
  {
    id:'setting', title:'Where would you enjoy doing this work?', weight:2,
    choices:[
      {id:'site', label:'On a job site or in a shop', interests:['tools','build','wood','metal']},
      {id:'buildings', label:'In homes or buildings that need care', interests:['repair','climate','water','finish']},
      {id:'road', label:'On the road or around vehicles', interests:['driving']},
      {id:'computer', label:'At a computer or on a tech team', interests:['computers','support','web','network']},
      {id:'office', label:'In an office or doing work from home', interests:['documents','data','write']},
      {id:'community', label:'With people in my community', interests:['people','service','housing']},
      unsure,
    ],
  },
  {
    id:'practice', title:'Which small task would you like to try?', weight:3,
    choices:[
      {id:'build', label:'Read a plan and measure parts for a job', interests:['build','wood','tools']},
      {id:'fix', label:'Find out why something stopped working', interests:['repair','support']},
      {id:'safe', label:'Look for a safety or security risk', interests:['security','wiring','tools','driving']},
      {id:'make', label:'Make a web page or a simple digital tool', interests:['web','code','ai']},
      {id:'check', label:'Use a list or chart to check the facts', interests:['data','documents','plan']},
      {id:'talk', label:'Write a clear note or talk through a problem', interests:['write','people','choices']},
      {id:'week', label:'Make a plan for a tough week', interests:['habits','plan','money','housing']},
      unsure,
    ],
  },
  {
    id:'goal', title:'What would help you most right now?', weight:4,
    choices:[
      {id:'trade', label:'Explore training for a skilled trade', interests:['tools','build','repair']},
      {id:'tech', label:'Get more comfortable with tech', interests:['computers','support','documents']},
      {id:'job', label:'Make a plan to find a job', interests:['job','write','plan']},
      {id:'business', label:'Learn how to start a small business', interests:['business','money']},
      {id:'steady', label:'Build a steady plan for money, home, or daily life', interests:['money','housing','plan','habits']},
      {id:'growth', label:'Handle stress or make better choices', interests:['habits','choices']},
      {id:'lead', label:'Help others or learn to lead a team', interests:['service','people']},
      unsure,
    ],
  },
];

export type SurveyAnswers = Record<string, string>;
export type SavedCourseSurvey = { version:1; answers:SurveyAnswers };

export function readCourseSurvey(value: unknown): SavedCourseSurvey | null {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
      !('answers' in value) || !value.answers || typeof value.answers !== 'object' || Array.isArray(value.answers)) return null;

  const source = value.answers as Record<string, unknown>;
  const answers: SurveyAnswers = {};
  for (const question of courseSurveyQuestions) {
    const choice = question.choices.find(option => option.id === source[question.id]);
    if (!choice) return null;
    answers[question.id] = choice.id;
  }
  return { version:1, answers };
}

type CourseFit = {
  strengths: readonly Interest[];
  related: readonly Interest[];
  description: string;
};

const courseFit: Readonly<Record<string, CourseFit>> = {
  'first-job': {strengths:['first-job'], related:['path-fit','speak-up','digital-work'], description:'Read a job ad, practice an interview, and plan your first shift.'},
  'first-paycheck': {strengths:['first-pay'], related:['first-job','path-fit'], description:'Read a pay stub and make a budget for a real week.'},
  'speak-up-at-work': {strengths:['speak-up'], related:['first-job','fair-treatment'], description:'Ask for clear steps and tell a lead when a plan changes.'},
  'digital-school-work': {strengths:['digital-work'], related:['first-job','bullying'], description:'Send a clear email, share a file, and check a job message.'},
  'career-path-fit': {strengths:['path-fit'], related:['first-job','first-pay'], description:'Compare jobs, trade training, apprenticeships, and college.'},
  'peer-pressure-choices': {strengths:['peer-pressure'], related:['teen-boundaries','ask-for-help'], description:'Set a limit and make a plan to leave or get support.'},
  'teen-healthy-relationships': {strengths:['teen-boundaries'], related:['peer-pressure','ask-for-help'], description:'Practice asking, listening, and respecting boundaries.'},
  'teen-bullying-group-chats': {strengths:['bullying'], related:['fair-treatment','teen-boundaries'], description:'Support someone targeted by a chat and make a safe report.'},
  'teen-stress-and-help': {strengths:['ask-for-help'], related:['peer-pressure','bullying'], description:'Spot signs of stress and make a plan to ask for help.'},
  'teen-belonging-and-bias': {strengths:['fair-treatment'], related:['bullying','speak-up'], description:'Spot when people are left out and choose a way to speak up.'},

  'construction-readiness': { strengths:['build','tools'], related:['plan','repair','job'], description:'Learn to read job plans, spot risks, and work with a crew.' },
  'carpentry-fundamentals': { strengths:['wood','build'], related:['tools','finish'], description:'Practice how to measure, mark, and plan work with wood.' },
  'electrical-foundations': { strengths:['wiring'], related:['tools','repair','build'], description:'Start with circuit drawings, basic terms, and safe work rules.' },
  'plumbing-foundations': { strengths:['water'], related:['repair','build','tools'], description:'Learn how water gets to a room and how drains carry it away.' },
  'hvac-foundations': { strengths:['climate'], related:['tools','repair','wiring'], description:'Learn the basics of heat, cooling, and how air moves through a building.' },
  'painting-drywall': { strengths:['finish'], related:['build','tools','repair'], description:'Learn to check a wall, plan repairs, and choose the right finish.' },
  'masonry-fundamentals': { strengths:['build'], related:['wood','tools','finish'], description:'Learn how to plan a wall made with bricks or blocks.' },
  'welding-foundations': { strengths:['metal'], related:['tools','build','repair'], description:'Explore how welders plan metal joints and learn the trade safely.' },
  'cdl-preparation': { strengths:['driving'], related:['tools','job','plan'], description:'See what training, permits, and safety checks truck drivers need.' },
  'facilities-maintenance': { strengths:['repair'], related:['tools','climate','water','wiring','plan'], description:'Practice spotting building problems and writing clear work orders.' },

  'digital-literacy': { strengths:['computers'], related:['documents','security','job'], description:'Build confidence with devices, files, web forms, and online accounts.' },
  'email-communication': { strengths:['write'], related:['documents','computers','people','job'], description:'Practice clear work emails, follow-ups, and meeting invites.' },
  'office-documents': { strengths:['documents'], related:['data','write','computers'], description:'Make work documents, sheets, and slides that are easy to use.' },
  'it-support': { strengths:['support'], related:['computers','network','repair','people'], description:'Learn how to solve common device problems and explain the fix.' },
  'networking-fundamentals': { strengths:['network'], related:['support','computers','security'], description:'Find out how devices connect and how to check why a link is down.' },
  'cybersecurity-basics': { strengths:['security'], related:['network','support','computers'], description:'Practice how to spot fake messages and keep accounts and files safe.' },
  'web-design': { strengths:['web'], related:['code','computers','write'], description:'Plan and test simple web pages that people can use on any screen.' },
  'javascript-foundations': { strengths:['code'], related:['web','data','computers'], description:'Write and test small programs with step-by-step practice.' },
  'data-spreadsheets': { strengths:['data'], related:['documents','plan','computers','money'], description:'Use sheets and charts to sort facts and check your work.' },
  'responsible-ai': { strengths:['ai'], related:['data','computers','write','documents'], description:'Practice using AI to draft work and checking what it gives you.' },

  'turning-forward': { strengths:['habits','plan'], related:['choices','job','service'], description:'Take small steps to build a routine and keep moving through setbacks.' },
  'thought-to-freedom': { strengths:['choices'], related:['habits','people'], description:'Practice sorting facts from guesses before you act.' },
  'reentry-planning': { strengths:['plan'], related:['housing','habits','job','money'], description:'Make a plan for rides, papers, calls, and dates you need to keep.' },
  'employment-readiness': { strengths:['job'], related:['write','people','plan'], description:'Plan your job search and practice work forms and interviews.' },
  'personal-finance': { strengths:['money'], related:['plan','business','housing','data'], description:'Learn simple ways to track bills, save, and make a budget.' },
  'relationships-boundaries': { strengths:['people','choices'], related:['write','habits','service'], description:'Practice how to listen, set clear limits, and work through hard talks.' },
  'entrepreneurship': { strengths:['business'], related:['money','job','plan','people'], description:'Test a small business idea and plan what to charge and how to start.' },
  'housing-stability': { strengths:['housing'], related:['plan','money','people'], description:'Plan a home search, compare costs, and keep useful records.' },
  'stress-resilience': { strengths:['habits'], related:['choices','plan','people'], description:'Learn ways to spot stress and make plans you can keep using.' },
  'purpose-leadership': { strengths:['service'], related:['people','choices','plan'], description:'Practice how to listen to a group, lead a task, and follow through.' },
};

const foundationCourses = ['construction-readiness','digital-literacy','turning-forward'];

function choiceFit(choice: Choice, fit: CourseFit) {
  // One pick contributes once even when its tags overlap the course more than once.
  if (choice.interests.some(interest => fit.strengths.includes(interest))) return 3;
  return choice.interests.some(interest => fit.related.includes(interest)) ? 1 : 0;
}

export type SuggestedCourse = {
  course: LearningCourse;
  reason: string;
  description: string;
};

export function suggestCourses(answers: SurveyAnswers, courses: readonly LearningCourse[]): SuggestedCourse[] {
  const wantsYouth = youngAdultInterests.some(choice => choice.id === answers.interest);
  const picks = courseSurveyQuestions.flatMap(question => {
    const choice = question.choices.find(option => option.id === answers[question.id]);
    return choice?.interests.length ? [{ choice, weight:question.weight }] : [];
  });
  const seen = new Set<string>();
  const ranked = courses.flatMap(course => {
    const fit = courseFit[course.slug];
    if (!fit || seen.has(course.slug) || (wantsYouth && course.accessible === false)) return [];
    seen.add(course.slug);

    const matches = picks.map(({choice,weight}) => ({ label:choice.label, points:weight * choiceFit(choice, fit) }));
    const strongest = matches.reduce((best, match) => match.points > best.points ? match : best, { label:'', points:0 });
    return [{
      course, description:fit.description,
      reason:strongest.points ? `You picked “${strongest.label}.”` : 'A place to start exploring.',
      score:matches.reduce((sum, match) => sum + match.points, 0),
    }];
  }).sort((a,b) =>
    Number(a.course.percent === 100) - Number(b.course.percent === 100) ||
    b.score - a.score ||
    Number(Boolean(b.course.accessible)) - Number(Boolean(a.course.accessible)) ||
    Number(foundationCourses.includes(b.course.slug)) - Number(foundationCourses.includes(a.course.slug)) ||
    a.course.title.localeCompare(b.course.title)
  );

  if (!ranked.some(entry => entry.score > 0)) {
    const firstByCategory = [...new Set(ranked.map(entry => entry.course.category))]
      .map(category => ranked.find(entry => entry.course.category === category)!);
    const otherCourses = ranked.filter(entry => !firstByCategory.includes(entry));
    return [...firstByCategory, ...otherCourses].slice(0,3);
  }

  return ranked.slice(0,3);
}
