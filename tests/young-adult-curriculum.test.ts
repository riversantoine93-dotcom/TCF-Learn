import {describe, expect, it} from 'vitest';
import catalog from '../lib/learning/catalog.json';
import lessons from '../scripts/learning-lessons.json';
import {getFacilitatorGuides} from '../lib/facilitator-guides';
import {knowledgeSources} from '../lib/knowledge-sources';
import {courseSurveyQuestions, readCourseSurvey, suggestCourses} from '../lib/learning/course-interest-survey';
import {gradeKnowledgeCheck} from '../lib/learning/validation';
import type {LearningCourse} from '../lib/learning/types';

const youth = (catalog as LearningCourse[]).filter(course => course.category === 'youth');
const interestByCourse:Record<string,string> = {
  'first-job':'first-job',
  'first-paycheck':'first-pay',
  'speak-up-at-work':'speak-up',
  'digital-school-work':'digital-work',
  'career-path-fit':'path-fit',
  'peer-pressure-choices':'peer-pressure',
  'teen-healthy-relationships':'teen-boundaries',
  'teen-bullying-group-chats':'bullying',
  'teen-stress-and-help':'ask-for-help',
  'teen-belonging-and-bias':'fair-treatment',
};

describe('Ten teen and young adult courses', () => {
  it('provides sixty distinct lessons with coached scenarios and answers taught before the check', () => {
    expect(youth).toHaveLength(10);
    const cases = new Set<string>();
    const ids = new Set<string>();
    for (const course of youth) {
      const rows = lessons.filter(row => row.course_slug === course.slug);
      expect(rows.map(row => row.title)).toEqual(course.outline.map(row => row.title));
      expect(rows).toHaveLength(6);
      expect(getFacilitatorGuides(course.slug)).toHaveLength(6);
      for (const {content} of rows) {
        cases.add(content.scenario.text);
        expect(content.application.changedCase).toBeTruthy();
        expect(content.application.coach).toBeTruthy();
        expect(content.knowledge.references.length).toBeGreaterThan(0);
        for (const reference of content.knowledge.references) {
          expect(knowledgeSources[reference.sourceId]?.url).toMatch(/^https:\/\//);
        }
        expect(content.questions).toHaveLength(5);
        const answers = content.questions.map(question => question.correctIndex);
        expect(gradeKnowledgeCheck(answers,content.questions).score).toBe(5);
        for (const [i,question] of content.questions.entries()) {
          ids.add(question.id);
          expect(content.topics[question.reviewStep - 1].paragraphs)
            .toContain(question.options[question.correctIndex]);
          const wrong = answers.map((answer,index) => index === i ? (answer + 1) % 4 : answer);
          expect(gradeKnowledgeCheck(wrong,content.questions).passed).toBe(false);
        }
      }
    }
    expect(cases.size).toBe(60);
    expect(ids.size).toBe(300);
  });

  it('matches every new interest and recommends only courses available to that learner', () => {
    const allCourses = (catalog as LearningCourse[]).map(course => ({...course,accessible:true}));
    const unsure = Object.fromEntries(courseSurveyQuestions.map(question => [question.id,'unsure']));
    for (const course of youth) {
      const answers = {...unsure, interest:interestByCourse[course.slug]};
      expect(readCourseSurvey({version:1,answers})).toEqual({version:1,answers});
      const suggestions = suggestCourses(answers,allCourses);
      expect(suggestions).toHaveLength(3);
      expect(suggestions[0].course.slug).toBe(course.slug);
      const scoped = allCourses.map(row => ({...row,accessible:row.slug !== course.slug}));
      const limited = suggestCourses(answers,scoped);
      expect(limited).toHaveLength(3);
      expect(limited.every(({course}) => course.accessible)).toBe(true);
    }
  });
});
