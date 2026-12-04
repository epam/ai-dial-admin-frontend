export enum SubjectRuleFunction {
  TRUE = 'TRUE',
  FALSE = 'FALSE',
  EQUAL = 'EQUAL',
  CONTAIN = 'CONTAIN',
  REGEX = 'REGEX',
}

/**
 * One rule of a subject, in the shape Core uses wherever it names callers: policy assignments and the
 * secured-subject analytics setting. The rules of a subject are OR-composed and matched against the caller's claims.
 */
export interface SubjectRule {
  /** `roles` or a dotted claim path. */
  source: string;
  function: SubjectRuleFunction;
  targets?: string[];
}
