/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  levelValue,
  meetsRequirement,
  matchScore,
  findSwapMatch,
  type Skill,
  type RequiredSkill,
} from './matching.ts';

const have = (skill_name: string, level: Skill['level']): Skill => ({ skill_name, level, type: 'have' });
const want = (skill_name: string, level: Skill['level']): Skill => ({ skill_name, level, type: 'want' });
const req = (skill_name: string, min_level: RequiredSkill['min_level']): RequiredSkill => ({ skill_name, min_level });

test('levels become numbers', () => {
  assert.equal(levelValue('Beginner'), 0);
  assert.equal(levelValue('Intermediate'), 1);
  assert.equal(levelValue('Advanced'), 2);
});

test('meets a requirement at or above the minimum level, ignoring case and spaces', () => {
  const mine = [have('React', 'Intermediate')];
  assert.equal(meetsRequirement(mine, req('react', 'Beginner')), true);
  assert.equal(meetsRequirement(mine, req(' REACT ', 'Intermediate')), true);
  assert.equal(meetsRequirement(mine, req('React', 'Advanced')), false);
  assert.equal(meetsRequirement(mine, req('Python', 'Beginner')), false);
});

test('"want" skills never count toward meeting a requirement', () => {
  assert.equal(meetsRequirement([want('React', 'Advanced')], req('React', 'Beginner')), false);
});

test('match score = met / required x 100, rounded', () => {
  const mine = [have('React', 'Advanced'), have('Figma', 'Beginner')];
  assert.equal(matchScore(mine, [req('React', 'Intermediate'), req('Figma', 'Intermediate'), req('SQL', 'Beginner')]), 33);
  assert.equal(matchScore(mine, [req('React', 'Beginner'), req('Figma', 'Beginner')]), 100);
  assert.equal(matchScore([], [req('React', 'Beginner')]), 0);
});

test('a project with no required skills is a 100% match', () => {
  assert.equal(matchScore([], []), 100);
});

test('swap match works only when the exchange goes both ways', () => {
  const me = [have('Python', 'Advanced'), want('Guitar', 'Intermediate')];
  const them = [have('Guitar', 'Advanced'), want('python', 'Beginner')];
  const match = findSwapMatch(me, them);
  assert.deepEqual(match, {
    theyTeach: [{ skill_name: 'Guitar', level: 'Advanced' }],
    youTeach: [{ skill_name: 'Python', level: 'Advanced' }],
  });
});

test('no swap match when only one side benefits', () => {
  const me = [have('Python', 'Advanced'), want('Guitar', 'Intermediate')];
  assert.equal(findSwapMatch(me, [have('Guitar', 'Advanced')]), null);
  assert.equal(findSwapMatch(me, [want('Python', 'Beginner')]), null);
});

test('no swap match when their level is below the level I want', () => {
  const me = [have('Python', 'Advanced'), want('Guitar', 'Advanced')];
  const them = [have('Guitar', 'Intermediate'), want('Python', 'Beginner')];
  assert.equal(findSwapMatch(me, them), null);
});

test('no swap match when my level is below the level they want', () => {
  const me = [have('Python', 'Beginner'), want('Guitar', 'Beginner')];
  const them = [have('Guitar', 'Advanced'), want('Python', 'Advanced')];
  assert.equal(findSwapMatch(me, them), null);
});
