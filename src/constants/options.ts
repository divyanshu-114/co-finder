import type { Level } from '@/utils/matching';

export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

export const CATEGORIES = ['Hackathon', 'Academic', 'Personal'] as const;
export type Category = (typeof CATEGORIES)[number];

export const SKILL_SUGGESTIONS = [
  'JavaScript', 'TypeScript', 'React', 'React Native', 'Node.js', 'Python', 'Java', 'C++', 'C', 'Go',
  'Rust', 'Kotlin', 'Swift', 'Flutter', 'SQL', 'MongoDB', 'Firebase', 'Supabase', 'HTML', 'CSS',
  'Machine Learning', 'Data Science', 'Deep Learning', 'Computer Vision', 'NLP', 'Data Analysis',
  'UI Design', 'UX Research', 'Figma', 'Graphic Design', 'Video Editing', 'Photography',
  'Public Speaking', 'Writing', 'Marketing', 'Project Management', 'Excel', 'Blockchain',
  'Cybersecurity', 'DevOps', 'Docker', 'AWS', 'Git', 'Arduino', 'Robotics', '3D Modeling',
  'Guitar', 'Piano', 'Singing', 'Music Production',
];
