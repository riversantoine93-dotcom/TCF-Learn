import {CURRENT_ASSESSMENT_VERSION} from './assessment-version.mjs';

export {CURRENT_ASSESSMENT_VERSION};
export const PREVIOUS_ASSESSMENT_VERSIONS = ['plain-language-v4', 'course-specific-v3', 'self-paced-v2'] as const;
export const ACCEPTED_COMPLETION_VERSIONS = [...PREVIOUS_ASSESSMENT_VERSIONS, CURRENT_ASSESSMENT_VERSION] as const;
