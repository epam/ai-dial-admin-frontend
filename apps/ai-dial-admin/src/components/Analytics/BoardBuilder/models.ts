import {
  BoardBuilderError,
  BoardBuilderProgress,
  BoardBuilderRequest,
  BoardPhaseResult,
  BoardForm,
} from '@/src/models/analytics/board-builder';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';

export enum BoardBuilderUiStep {
  Start = 'start',
  Understand = 'understand',
  Propose = 'propose',
  Build = 'build',
}

export enum BoardBuilderStatus {
  Idle = 'idle',
  Running = 'running',
  Failed = 'failed',
}

export interface BoardBuilderStreamHandlers {
  onProgress: (progress: BoardBuilderProgress) => void;
  onResult: (result: BoardPhaseResult) => void;
  onError: (error: BoardBuilderError) => void;
}

export interface BoardBuilderRun {
  request: BoardBuilderRequest;
  origin: BoardBuilderUiStep;
  target: BoardBuilderUiStep;
}

export interface BoardFormOption {
  form: BoardForm;
  label: BoardBuilderI18nKey;
  hint: BoardBuilderI18nKey;
}
