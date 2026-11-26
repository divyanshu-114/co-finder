// Match score and skill-swap logic. Pure functions — no database access.

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';

export type Skill = {
  skill_name: string;
  level: Level;
  type: 'have' | 'want';
};

export type RequiredSkill = {
  skill_name: string;
  min_level: Level;
};

export type SwapSkill = { skill_name: string; level: Level };

export type SwapMatch = {
  theyTeach: SwapSkill[]; // skills they have that I want
  youTeach: SwapSkill[]; // skills I have that they want
};

const LEVEL_VALUES: Record<Level, number> = { Beginner: 0, Intermediate: 1, Advanced: 2 };

export function levelValue(level: Level): number {
  return LEVEL_VALUES[level];
}

const normalize = (name: string) => name.trim().toLowerCase();

/** Does a student have `skillName` at `minLevel` or higher? */
function hasSkillAtLevel(skills: Skill[], skillName: string, minLevel: Level): Skill | undefined {
  const target = normalize(skillName);
  return skills.find(
    (s) => s.type === 'have' && normalize(s.skill_name) === target && levelValue(s.level) >= levelValue(minLevel),
  );
}

export function meetsRequirement(skills: Skill[], required: RequiredSkill): boolean {
  return hasSkillAtLevel(skills, required.skill_name, required.min_level) !== undefined;
}

/** (required skills met ÷ total required skills) × 100, rounded. No requirements = 100. */
export function matchScore(skills: Skill[], required: RequiredSkill[]): number {
  if (required.length === 0) return 100;
  const met = required.filter((r) => meetsRequirement(skills, r)).length;
  return Math.round((met / required.length) * 100);
}

/** What one side can teach the other: their "have" skills that satisfy the learner's "want" skills. */
function teachable(teacher: Skill[], learner: Skill[]): SwapSkill[] {
  const result: SwapSkill[] = [];
  for (const w of learner) {
    if (w.type !== 'want') continue;
    const match = hasSkillAtLevel(teacher, w.skill_name, w.level);
    if (match) result.push({ skill_name: match.skill_name, level: match.level });
  }
  return result;
}

/** A swap only works if both students can teach each other something. */
export function findSwapMatch(mySkills: Skill[], theirSkills: Skill[]): SwapMatch | null {
  const theyTeach = teachable(theirSkills, mySkills);
  const youTeach = teachable(mySkills, theirSkills);
  if (theyTeach.length === 0 || youTeach.length === 0) return null;
  return { theyTeach, youTeach };
}
