import { Token } from '@/src/models/auth';
import {
  BoardBuilderError,
  BoardBuilderPhase,
  BoardBuilderOutcome,
  BoardBuilderProgress,
  BoardBuilderRequest,
  BoardCheckFailure,
  ProposeResult,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';

export type BoardBuilderModelPhase = BoardBuilderPhase.Understand | BoardBuilderPhase.Propose;

export interface ParsedAnswer<T> {
  result?: T;
  failures: BoardCheckFailure[];
}

export interface SelectItem {
  expression: string;
  alias: string | null;
}

export interface CriticCall {
  question: string;
  subQuestions: string[];
  result: ProposeResult;
  deployment: string;
}

export interface RunPhaseOptions {
  request: BoardBuilderRequest;
  token: Token;
  signal: AbortSignal;
  onProgress: (progress: BoardBuilderProgress) => void;
}

export interface RunPhaseResult {
  outcome?: BoardBuilderOutcome;
  error?: BoardBuilderError;
}

export interface AttemptEvaluation {
  result?: UnderstandResult | ProposeResult;
  failures: BoardCheckFailure[];
  reviewed: boolean;
  isSentBackByCritic?: boolean;
}
