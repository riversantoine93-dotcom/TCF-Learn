import {describe, expect, it} from 'vitest';
import catalog from '../lib/learning/catalog.json';
import {courseSurveyQuestions, readCourseSurvey, suggestCourses} from '../lib/learning/course-interest-survey';
import type {LearningCourse} from '../lib/learning/types';

const courses = catalog as LearningCourse[];
const stillExploring = Object.fromEntries(courseSurveyQuestions.map(question => [question.id,'unsure']));

describe('Learner course interest survey', () => {
  it('matches trade, tech and career picks to the right courses', () => {
    const profiles = [
      [{strength:'hands', interest:'climate', setting:'buildings', practice:'fix', goal:'trade'}, 'hvac-foundations'],
      [{strength:'plans', interest:'career', setting:'community', practice:'talk', goal:'job'}, 'employment-readiness'],
      [{strength:'details', interest:'data', setting:'office', practice:'check', goal:'tech'}, 'data-spreadsheets'],
      [{strength:'hands', interest:'trucks', setting:'road', practice:'safe', goal:'trade'}, 'cdl-preparation'],
    ] as const;
    for (const [answers, slug] of profiles) {
      const matches = suggestCourses(answers, courses);
      expect(new Set(matches.map(({course}) => course.slug)).size).toBe(3);
      expect(matches[0].course.slug).toBe(slug);
      expect(matches.every(({reason,description}) => reason && description)).toBe(true);
    }
  });

  it('suggests web design and coding together when a learner wants to build for the web', () => {
    const answers = {strength:'tech', interest:'web', setting:'computer', practice:'make', goal:'tech'};
    const slugs = suggestCourses(answers, courses).map(({course}) => course.slug);
    expect(slugs.slice(0,2)).toEqual(expect.arrayContaining(['web-design','javascript-foundations']));
  });

  it('offers a starting course from each area if the learner is unsure', () => {
    const matches = suggestCourses(stillExploring, courses);
    expect(new Set(matches.map(({course}) => course.category))).toEqual(new Set(['trades','technology','reentry']));
  });

  it('favors courses the learner can still take and never suggests a missing or duplicate course', () => {
    const hvac = courses.find(course => course.slug === 'hvac-foundations')!;
    const otherCourses = courses.filter(course => course.slug !== hvac.slug);
    const answers = {...stillExploring, interest:'climate'};
    const matches = suggestCourses(answers, [{...hvac, percent:100}, ...otherCourses, ...otherCourses]);
    expect(matches).toHaveLength(3);
    expect(new Set(matches.map(({course}) => course.slug)).size).toBe(3);
    expect(matches.some(({course}) => course.slug === hvac.slug)).toBe(false);
    expect(suggestCourses(answers, otherCourses).some(({course}) => course.slug === hvac.slug)).toBe(false);
  });

  it('accepts only complete, recognized choice IDs in a supported saved survey', () => {
    expect(readCourseSurvey({version:1, answers:stillExploring})).toEqual({version:1, answers:stillExploring});
    expect(readCourseSurvey({version:2, answers:stillExploring})).toBeNull();
    expect(readCourseSurvey({version:1, answers:{interest:'climate'}})).toBeNull();
    expect(readCourseSurvey({version:1, answers:{...stillExploring, interest:'wrong'}})).toBeNull();
    expect(readCourseSurvey(null)).toBeNull();
  });
});
