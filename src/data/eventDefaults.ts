import { EventTimelineItem, EventJuryCriterion } from '../types';

export const DEFAULT_TECH4TMRW_TIMELINE: EventTimelineItem[] = [
  {
    id: 'tl-1',
    time: '9:00 AM – 10:00 AM',
    title: 'Welcome & Introduction',
    description: 'Participant check-in, opening remarks, and overview of event objectives.'
  },
  {
    id: 'tl-2',
    time: '10:00 AM – 11:00 AM',
    title: 'Team Formation & Event Briefing',
    description: 'Cross-department networking to form diverse 4–5 member squads and problem briefing.'
  },
  {
    id: 'tl-3',
    time: '11:00 AM – 4:00 PM',
    title: 'Interdisciplinary Ideation & Idea Development',
    description: 'Collaborative problem exploration, sustainable concept design, and solution structuring.'
  },
  {
    id: 'tl-4',
    time: '3:30 PM onwards',
    title: 'Jury Interaction & Idea Pitching Preparation',
    description: 'Early jury interactions, deck refinement, and readiness checks for the final pitch.'
  },
  {
    id: 'tl-5',
    time: '4:00 PM – 4:30 PM',
    title: 'Jury Review & Final Evaluation',
    description: 'Teams pitch developed solutions to the jury panel for structured evaluation.'
  },
  {
    id: 'tl-6',
    time: '4:30 PM – 5:00 PM',
    title: 'Winner Announcement & Prize Distribution',
    description: 'Recognition of outstanding teams, awards ceremony, and closing reflections.'
  },
  {
    id: 'tl-7',
    time: '5:00 PM',
    title: 'Event Closure',
    description: 'Official conclusion of TECH 4 TOMORROW.'
  }
];

export const DEFAULT_TECH4TMRW_TIMELINE_NOTE =
  '(Jury interaction and initial pitching may begin from 3:30 PM, depending on team readiness. The scheduled final review window is 4:00 PM – 4:30 PM.)';

export const DEFAULT_TECH4TMRW_JURY_CRITERIA: EventJuryCriterion[] = [
  {
    id: 'jc-1',
    title: 'Innovation and Originality',
    description: 'Novelty of the concept and fresh technological perspective.'
  },
  {
    id: 'jc-2',
    title: 'Problem Identification',
    description: 'Clarity and relevance of the real-world challenge addressed.'
  },
  {
    id: 'jc-3',
    title: 'Practical Feasibility',
    description: 'Technical viability and realistic implementation potential.'
  },
  {
    id: 'jc-4',
    title: 'Creativity',
    description: 'Imaginative cross-disciplinary synthesis and design thinking.'
  },
  {
    id: 'jc-5',
    title: 'Sustainability and Social Impact',
    description: 'Long-term environmental, societal, or community value.'
  },
  {
    id: 'jc-6',
    title: 'Presentation and Communication',
    description: 'Clarity, teamwork, and confidence during the final idea pitch.'
  }
];

export const TECH4TMRW_PROCESS_STEPS = [
  { step: '01', label: 'CONNECT', summary: 'Meet peers across engineering & academic departments.' },
  { step: '02', label: 'FORM TEAMS', summary: 'Collaborate in diverse interdisciplinary teams of 4–5 members.' },
  { step: '03', label: 'IDENTIFY PROBLEMS', summary: 'Explore real-world challenges requiring creative thinking.' },
  { step: '04', label: 'DEVELOP IDEAS', summary: 'Design practical, technology-driven sustainable concepts.' },
  { step: '05', label: 'PITCH', summary: 'Present your solution clearly before the judging panel.' },
  { step: '06', label: 'GET EVALUATED', summary: 'Receive jury feedback, recognition, and awards.' }
];
