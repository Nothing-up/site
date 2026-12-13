// The learner's record on the internet deployment (25 November): the browser's view of the `lms` API
// (`/api/v1/lms`, backend/thorp/dash/asgi.py, backend/thorp/lms.py). The member token is the same one `/muse`
// uses; a browser without one keeps its local draft, and the Training says so rather than pretending.
import { memberGet, memberPost } from '@/lib/member';

export interface LmsProgress {
  objective_key: string;
  status: 'not_started' | 'introduced' | 'practising' | 'secure' | 'needs_review';
  evidence_count: number;
  last_outcome: string | null;
  next_review: string | null;
  updated_at: string | null;
  part?: number | null;
  title?: string | null;
}

export interface LmsEvent {
  id: number;
  objective_key: string | null;
  project_id: string | null;
  kind: string;
  outcome: string | null;
  evidence: string | null;
  note: string | null;
  source: string | null;
  active: boolean;
  created_at: string | null;
}

export interface LmsSubmission {
  id: number;
  project_id: string;
  artifact: string | null;
  reflection: string | null;
  evidence: string | null;
  status: 'draft' | 'submitted' | 'verified' | 'revise' | 'not_yet';
  created_at: string | null;
  submitted_at: string | null;
  updated_at: string | null;
}

export interface LmsShare {
  id: number;
  submission_id: number;
  scope: string;
  token: string;
  created_at: string | null;
  revoked_at: string | null;
}

export interface LmsRecord {
  member: string;
  course: string;
  progress: LmsProgress[];
  events: LmsEvent[];
  submissions: LmsSubmission[];
  shares: LmsShare[];
}

export interface LmsSubmissionOut { submission: LmsSubmission }
export interface LmsShareOut { share: LmsShare }

export const lmsRead = (): Promise<LmsRecord> => memberGet<LmsRecord>('/api/v1/lms');
export const lmsPlan = (): Promise<{ member: string; course: string; next: LmsProgress[] }> =>
  memberGet('/api/v1/lms/plan');
export const lmsNote = (body: {
  objective_key?: string; project_id?: string; kind?: string; outcome?: string;
  evidence?: unknown; note?: string; source?: string;
}): Promise<{ event: LmsEvent; progress: LmsProgress | null }> => memberPost('/api/v1/lms/note', body);
export const lmsSubmit = (body: {
  project_id: string; artifact?: string; reflection?: string; evidence?: unknown; submission_id?: number;
}): Promise<LmsSubmissionOut> => memberPost('/api/v1/lms/submit', body);
export const lmsShare = (submission_id: number, scope = 'employer'): Promise<LmsShareOut> =>
  memberPost('/api/v1/lms/share', { submission_id, scope });
export const lmsExport = (): Promise<LmsRecord & { reviews: unknown[]; exported_at: string }> =>
  memberGet('/api/v1/lms/export');
