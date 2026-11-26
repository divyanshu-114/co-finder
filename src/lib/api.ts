// All database reads and writes live here so screens stay simple.
import { supabase } from './supabase';
import type { Level } from '@/utils/matching';
import type { Category } from '@/constants/options';
import type {
  Application,
  Profile,
  Project,
  Status,
  StudentWithSkills,
  SwapRequest,
  UserSkill,
} from './types';

/** Throw a readable error when Supabase returns one. */
function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(friendlyError(result.error.message));
  return result.data;
}

function friendlyError(message: string): string {
  if (message.includes('user_skills_unique')) return 'You already added that skill.';
  if (message.includes('project_skills_unique')) return 'That skill is already on the list.';
  if (message.includes('applications_project_id_applicant_id_key')) return 'You already applied to this project.';
  if (message.includes('swap_requests_one_pending')) return 'You already have a pending swap request with this student.';
  return message;
}

const PROJECT_SELECT = '*, project_skills(*), owner:profiles(*)';

// ---------- Profiles & skills ----------

export async function getProfile(userId: string): Promise<Profile | null> {
  return check(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()) as Profile | null;
}

export async function updateProfile(userId: string, fields: Partial<Pick<Profile, 'full_name' | 'bio' | 'college'>>) {
  check(await supabase.from('profiles').update(fields).eq('id', userId));
}

export async function getUserSkills(userId: string): Promise<UserSkill[]> {
  return check(
    await supabase.from('user_skills').select('*').eq('user_id', userId).order('created_at'),
  ) as UserSkill[];
}

export async function addSkill(userId: string, skill_name: string, level: Level, type: 'have' | 'want') {
  check(await supabase.from('user_skills').insert({ user_id: userId, skill_name: skill_name.trim(), level, type }));
}

export async function updateSkillLevel(skillId: string, level: Level) {
  check(await supabase.from('user_skills').update({ level }).eq('id', skillId));
}

export async function removeSkill(skillId: string) {
  check(await supabase.from('user_skills').delete().eq('id', skillId));
}

export async function listStudents(excludeUserId: string): Promise<StudentWithSkills[]> {
  return check(
    await supabase
      .from('profiles')
      .select('*, user_skills(*)')
      .neq('id', excludeUserId)
      .order('full_name'),
  ) as StudentWithSkills[];
}

export async function getStudent(userId: string): Promise<StudentWithSkills | null> {
  return check(
    await supabase.from('profiles').select('*, user_skills(*)').eq('id', userId).maybeSingle(),
  ) as StudentWithSkills | null;
}

// ---------- Projects ----------

export async function listOpenProjects(): Promise<Project[]> {
  return check(
    await supabase.from('projects').select(PROJECT_SELECT).eq('status', 'open').order('created_at', { ascending: false }),
  ) as Project[];
}

export async function listProjectsByOwner(ownerId: string): Promise<Project[]> {
  return check(
    await supabase.from('projects').select(PROJECT_SELECT).eq('owner_id', ownerId).order('created_at', { ascending: false }),
  ) as Project[];
}

export async function getProject(projectId: string): Promise<Project | null> {
  return check(await supabase.from('projects').select(PROJECT_SELECT).eq('id', projectId).maybeSingle()) as Project | null;
}

export type NewProject = {
  title: string;
  description: string;
  category: Category;
  team_size: number;
  skills: { skill_name: string; min_level: Level }[];
};

export async function createProject(ownerId: string, input: NewProject): Promise<string> {
  const project = check(
    await supabase
      .from('projects')
      .insert({
        owner_id: ownerId,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        team_size: input.team_size,
      })
      .select('id')
      .single(),
  ) as { id: string };

  if (input.skills.length > 0) {
    const { error } = await supabase
      .from('project_skills')
      .insert(input.skills.map((s) => ({ project_id: project.id, skill_name: s.skill_name.trim(), min_level: s.min_level })));
    if (error) {
      // don't leave a half-created project behind
      await supabase.from('projects').delete().eq('id', project.id);
      throw new Error(friendlyError(error.message));
    }
  }
  return project.id;
}

export async function setProjectStatus(projectId: string, status: 'open' | 'closed') {
  check(await supabase.from('projects').update({ status }).eq('id', projectId));
}

export async function deleteProject(projectId: string) {
  check(await supabase.from('projects').delete().eq('id', projectId));
}

// ---------- Applications ----------

const APPLICATION_SELECT = '*, applicant:profiles(*, user_skills(*)), project:projects(id, title, status, owner_id)';

/** Every application on a project the current user can see (owner: all; others: accepted + their own). */
export async function listProjectApplications(projectId: string): Promise<Application[]> {
  return check(
    await supabase.from('applications').select(APPLICATION_SELECT).eq('project_id', projectId).order('created_at'),
  ) as Application[];
}

export async function applyToProject(projectId: string, applicantId: string, message: string) {
  check(await supabase.from('applications').insert({ project_id: projectId, applicant_id: applicantId, message: message.trim() }));
}

export async function decideApplication(applicationId: string, status: Exclude<Status, 'pending'>) {
  check(await supabase.from('applications').update({ status }).eq('id', applicationId));
}

export async function withdrawApplication(applicationId: string) {
  check(await supabase.from('applications').delete().eq('id', applicationId));
}

export async function listSentApplications(userId: string): Promise<Application[]> {
  return check(
    await supabase
      .from('applications')
      .select(APPLICATION_SELECT)
      .eq('applicant_id', userId)
      .order('created_at', { ascending: false }),
  ) as Application[];
}

export async function listReceivedApplications(userId: string): Promise<Application[]> {
  return check(
    await supabase
      .from('applications')
      .select('*, applicant:profiles(*, user_skills(*)), project:projects!inner(id, title, status, owner_id)')
      .eq('project.owner_id', userId)
      .order('created_at', { ascending: false }),
  ) as Application[];
}

// ---------- Swap requests ----------

const SWAP_SELECT =
  '*, sender:profiles!swap_requests_sender_id_fkey(*), receiver:profiles!swap_requests_receiver_id_fkey(*)';

export async function listSwapRequests(userId: string): Promise<SwapRequest[]> {
  return check(
    await supabase
      .from('swap_requests')
      .select(SWAP_SELECT)
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false }),
  ) as SwapRequest[];
}

export async function sendSwapRequest(input: {
  sender_id: string;
  receiver_id: string;
  offer_skill: string;
  want_skill: string;
  message: string;
}) {
  check(await supabase.from('swap_requests').insert({ ...input, message: input.message.trim() }));
}

export async function decideSwapRequest(id: string, status: Exclude<Status, 'pending'>) {
  check(await supabase.from('swap_requests').update({ status }).eq('id', id));
}

export async function cancelSwapRequest(id: string) {
  check(await supabase.from('swap_requests').delete().eq('id', id));
}
