'use client';

import {useState} from 'react';
import MicroLesson from '@/components/MicroLesson';
import {gradeKnowledgeCheck} from '@/lib/learning/validation';
import type {LearningLesson} from '@/lib/learning/types';

export default function YouthLessonPreview({lesson}:{lesson:LearningLesson}) {
  const [reflection,setReflection] = useState('');
  const [action,setAction] = useState('');
  const [answers,setAnswers] = useState<number[]>([]);
  const [results,setResults] = useState<ReturnType<typeof gradeKnowledgeCheck>['results']>([]);
  const questions = lesson.content.questions ?? [];
  const canCheck = questions.every((_,index) => Number.isInteger(answers[index]));
  return <MicroLesson preview lesson={lesson} draftKey={`tcf-preview:${lesson.course_slug}:${lesson.number}`}
    reflection={reflection} action={action} answers={answers} results={results}
    completed={false} saving={false} canComplete={canCheck}
    setReflection={setReflection} setAction={setAction} setAnswers={setAnswers}
    clearResults={() => setResults([])} complete={() => setResults(gradeKnowledgeCheck(answers,questions).results)}/>;
}
