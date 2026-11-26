import type { Level } from '@/utils/matching';
import type { Category } from '@/constants/options';

export type Status = 'pending' | 'accepted' | 'rejected';

export type Profile = {
  id: string;
  full_name: string;
  bio: string;
  college: string;
  created_at: string;
};

export type UserSkill = {
  id: string;
  user_id: string;
  skill_name: string;
  level: Level;
  type: 'have' | 'want';
};

export type ProjectSkill = {
  id: string;
  project_id: string;
  skill_name: string;
  min_level: Level;
};

export type Project = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  category: Category;
  team_size: number;
  status: 'open' | 'closed';
  created_at: string;
  project_skills: ProjectSkill[];
  owner?: Profile;
};

export type Application = {
  id: string;
  project_id: string;
  applicant_id: string;
  message: string;
  status: Status;
  created_at: string;
  applicant?: Profile & { user_skills?: UserSkill[] };
  project?: Pick<Project, 'id' | 'title' | 'status' | 'owner_id'>;
};

export type SwapRequest = {
  id: string;
  sender_id: string;
  receiver_id: string;
  offer_skill: string;
  want_skill: string;
  message: string;
  status: Status;
  created_at: string;
  sender?: Profile;
  receiver?: Profile;
};

export type StudentWithSkills = Profile & { user_skills: UserSkill[] };
