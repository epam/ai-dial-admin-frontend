import { DialFile } from '@/src/models/dial/file';
import { DialPrompt } from '@/src/models/dial/prompt';
import {
  DialApplicationResource,
  DialProjectResource,
  DialSkillResource,
  DialToolsetResource,
} from '@/src/models/dial/resource';
import { DialRule } from '@/src/models/dial/rule';
import { ResourceType } from '@/src/types/resource-type';
import { DialConversation } from './conversation';

export interface Publication {
  path: string;
  requestName: string;
  author: string;
  displayAuthor?: string;
  createdAt: string;
  status: string;
  action: ActionType;
  folderId: string;
  rules?: DialRule[];
  resourceIssues?: ResourceIssue[];
  files?: PublicationFile[];
  /** Set on rows of the merged Approvals list; detail payloads do not carry it. */
  resourceType?: ResourceType;
}

export interface PublicationEntity {
  sourceUrl: string;
  targetUrl: string;
  reviewUrl: string;
  /**
   * Decoded, prefix-free path of the asset the view shows: the review copy while pending, the target once
   * approved, the author's source once rejected. Set on asset-backed resources only.
   */
  assetPath?: string;
  action?: ActionType;
}

export interface PublicationFile extends PublicationEntity {
  file: Partial<DialFile>;
}

export interface FilePublication extends Publication {
  files?: PublicationFile[];
}

export interface PublicationPrompt extends PublicationEntity {
  prompt: Partial<DialPrompt>;
}

export interface PromptPublication extends Publication {
  prompts?: PublicationPrompt[];
}

export interface PublicationToolset extends PublicationEntity {
  toolSetResource: DialToolsetResource;
}

export interface ToolsetPublication extends Publication {
  toolSetResources?: PublicationToolset[];
}

export interface PublicationApplication extends PublicationEntity {
  applicationResource: DialApplicationResource;
}

export interface ApplicationPublication extends Publication {
  applicationResources?: PublicationApplication[];
}

export interface PublicationConversation extends PublicationEntity {
  conversation: DialConversation;
}
export interface ConversationPublication extends Publication {
  conversations?: PublicationConversation[];
}

export interface PublicationSkill extends PublicationEntity {
  skillResource: DialSkillResource;
}

export interface SkillPublication extends Publication {
  skillResources?: PublicationSkill[];
}

export interface PublicationProject extends PublicationEntity {
  projectResource: DialProjectResource;
}

export interface ProjectPublication extends Publication {
  projectResources?: PublicationProject[];
}

export interface ResourceIssue {
  message: string;
  path: string;
  resourceType: string;
}

export enum ActionType {
  ADD = 'add',
  ADD_IF_ABSENT = 'add_if_absent',
  DELETE = 'delete',
}

export enum PublicationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}
