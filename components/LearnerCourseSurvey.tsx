'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  COURSE_SURVEY_KEY,
  courseSurveyQuestions,
  readCourseSurvey,
  suggestCourses,
} from '@/lib/learning/course-interest-survey';
import type { SavedCourseSurvey, SurveyAnswers } from '@/lib/learning/course-interest-survey';
import { CATEGORY_LABELS } from '@/lib/learning/types';
import type { LearningCourse } from '@/lib/learning/types';
import './learner-course-survey.css';

type SurveyProps = {courses:LearningCourse[]} & (
  { user:User; previewCourseHref?:never } |
  { user?:never; previewCourseHref:string }
);

export default function LearnerCourseSurvey({user, courses, previewCourseHref}: SurveyProps) {
  const [demoSurvey, setDemoSurvey] = useState<SavedCourseSurvey|null>(null);
  const saved = user ? readCourseSurvey(user.user_metadata[COURSE_SURVEY_KEY]) : demoSurvey;
  const [answers, setAnswers] = useState<SurveyAnswers>({});
  const [step, setStep] = useState<number|null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const surveyHeading = useRef<HTMLHeadingElement>(null);
  const questionHeading = useRef<HTMLLegendElement>(null);
  const restoreFocus = useRef(false);

  const question = step === null ? null : courseSurveyQuestions[step];
  const lastQuestion = step === courseSurveyQuestions.length - 1;
  const suggestions = saved ? suggestCourses(saved.answers, courses) : [];
  const smallerPreview = Boolean(previewCourseHref) && courses.length < 3;
  const suggestionLabel = courses.length === 1 ? 'one course' : 'two courses';

  useEffect(() => {
    if (step !== null) questionHeading.current?.focus();
    else if (restoreFocus.current) {
      surveyHeading.current?.focus();
      restoreFocus.current = false;
    }
  }, [step]);

  function start() {
    setAnswers(saved?.answers ?? {});
    setMessage('');
    setStep(0);
  }

  function close() {
    restoreFocus.current = true;
    setStep(null);
    setMessage('');
  }

  async function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question || step === null || !answers[question.id] || saving) return;
    if (!lastQuestion) {
      setStep(step+1);
      return;
    }

    const survey = readCourseSurvey({ version:1, answers });
    if (!survey) return;
    if (!user) {
      setDemoSurvey(survey);
      close();
      return;
    }
    if (!supabase) {
      setMessage('We couldn’t save your answers. Sign in again and try once more.');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      // Save only the choice IDs as a learner preference on this account.
      const { data, error } = await supabase.auth.updateUser({ data:{ [COURSE_SURVEY_KEY]:survey } });
      if (error || data.user?.id !== user.id) throw new Error('Survey update failed');
      close();
    } catch {
      setMessage('We couldn’t save your answers. Your picks are still here. Try saving again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="learn-survey" aria-labelledby="learn-survey-title">
      <div className="learn-survey-header">
        <div>
          <h2 ref={surveyHeading} tabIndex={-1} id="learn-survey-title">
            {question ? 'Course interest survey' : saved ? 'Suggested courses for you' : 'Find courses that fit you'}
          </h2>
          {!question && <p>{saved
            ? smallerPreview ? 'Explore the courses available in this organization.' : 'Explore three courses based on the interests and goals you shared.'
            : smallerPreview ? `Answer five quick questions to find ${suggestionLabel} to try.` : 'Answer five quick questions to find three courses to try. There are no right or wrong answers.'
          }</p>}
        </div>
        {!question && <button className={saved ? 'learn-button secondary' : 'learn-button'} type="button" onClick={start}>
          {saved ? 'Retake survey' : 'Start interest survey'}
        </button>}
      </div>

      {question && (
        <form className="learn-survey-form" onSubmit={advance} aria-busy={saving}>
          <p className="learn-survey-count" id="learn-survey-position">Question {step!+1} of {courseSurveyQuestions.length}</p>
          <fieldset key={question.id} aria-describedby="learn-survey-position" disabled={saving}>
            <legend tabIndex={-1} ref={questionHeading}>{question.title}</legend>
            <div className="learn-survey-options">
              {question.choices.map(choice => (
                <label key={choice.id}>
                  <input
                    type="radio"
                    name={question.id}
                    value={choice.id}
                    checked={answers[question.id] === choice.id}
                    onChange={() => { setAnswers(previous => ({ ...previous, [question.id]:choice.id })); setMessage(''); }}
                    required
                  />
                  <span>{choice.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {message && <p className="learn-survey-error" role="alert">{message}</p>}
          <div className="learn-survey-actions">
            {step! > 0 && <button type="button" className="learn-button secondary" disabled={saving} onClick={() => setStep(step!-1)}>Back</button>}
            <button type="submit" className="learn-button" disabled={saving || !answers[question.id]}>
              {saving ? 'Saving…' : lastQuestion ? smallerPreview ? 'See my courses' : 'See my three courses' : 'Next question'}
            </button>
            <button type="button" className="learn-survey-cancel" disabled={saving} onClick={close}>Cancel</button>
          </div>
        </form>
      )}

      {!question && suggestions.length > 0 && (
        <ul className="learn-survey-courses" aria-label="Your suggested courses">
          {suggestions.map(({course,reason,description}) => (
            <li key={course.slug}>
              <p className="learn-survey-category">{CATEGORY_LABELS[course.category]}{course.percent === 100 ? ' · Completed' : ''}</p>
              <h3>{course.title}</h3>
              <p>{description}</p>
              <p className="learn-survey-reason">{reason}</p>
              <Link
                href={previewCourseHref ? (previewCourseHref.startsWith('#') ? previewCourseHref+course.slug : `${previewCourseHref}?course=${course.slug}`) : course.accessible ? `/learn/${course.slug}/${course.nextLesson || 1}` : `/learn/${course.slug}`}
                className="learn-survey-link"
                aria-label={`${course.accessible ? 'Open' : 'Explore'} ${course.title}`}
              >
                {course.accessible ? 'Open course' : 'Explore course'} <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
