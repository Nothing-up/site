// The acts of the Training (/new-here/training/<act>): the one list the page's routes, the island and the links read.
export const TRAINING_TABS = ['learning', 'nature', 'heads', 'questions', 'project', 'building'] as const;
export type TrainingTab = (typeof TRAINING_TABS)[number];
export const trainingHref = (tab: TrainingTab): string => `/new-here/training/${tab}`;
