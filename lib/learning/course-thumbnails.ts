import type {LearningCourse} from './types';

export const courseThumbnails = {
  trades:'/course-thumbnails/trade-skills.webp',
  technology:'/course-thumbnails/technology.webp',
  reentry:'/course-thumbnails/reentry-growth.webp',
  youth:'/course-thumbnails/teen-young-adult.webp',
} as const satisfies Record<LearningCourse['category'], string>;
