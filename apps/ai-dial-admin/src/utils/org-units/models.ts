export enum UnitNameErrorKind {
  FORBIDDEN_CHARS = 'forbiddenChars',
  INVISIBLE_CHARS = 'invisibleChars',
  EDGE_DOT = 'edgeDot',
  RESERVED = 'reserved',
  TOO_LONG = 'tooLong',
}

export interface UnitNameError {
  kind: UnitNameErrorKind;
  /** The distinct forbidden characters found, in order of appearance; only for `FORBIDDEN_CHARS`. */
  chars?: string[];
}
