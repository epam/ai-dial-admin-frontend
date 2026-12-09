import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';

export enum RolesCardStatus {
  LOADING = 'loading',
  READY = 'ready',
  FORBIDDEN = 'forbidden',
  ERROR = 'error',
}

/** The subject each role is set to, by role name. */
export type RoleSubjects = Record<string, SubjectDraft>;
