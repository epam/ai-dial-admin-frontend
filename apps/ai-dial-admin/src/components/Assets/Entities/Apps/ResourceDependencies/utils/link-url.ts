import { LINK_PLATFORM_BUCKET, LINK_PUBLIC_BUCKET, LINK_URL_SEGMENT_COUNT } from '../constants';
import { LinkTargetType, ParsedLinkUrl } from '../models';

const GROUP_BY_TYPE: Record<LinkTargetType, string> = {
  [LinkTargetType.Model]: 'models',
  [LinkTargetType.Application]: 'applications',
  [LinkTargetType.Router]: 'routers',
  [LinkTargetType.Alias]: 'aliases',
};

const TYPE_BY_GROUP = new Map(Object.entries(GROUP_BY_TYPE).map(([type, group]) => [group, type as LinkTargetType]));

const decodeName = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/** Core's link form: `<type>/platform/<name>`, or `aliases/public/<name>` for a stored alias. Only an alias may be public. */
export const toLinkUrl = (type: LinkTargetType, name: string, isPublic = false): string => {
  const bucket = isPublic && type === LinkTargetType.Alias ? LINK_PUBLIC_BUCKET : LINK_PLATFORM_BUCKET;
  return `${GROUP_BY_TYPE[type]}/${bucket}/${encodeURIComponent(name)}`;
};

/** The inverse of `toLinkUrl`; `undefined` for any URL Core would not accept as a link target. */
export const parseLinkUrl = (url?: string): ParsedLinkUrl | undefined => {
  const segments = url?.split('/') ?? [];
  if (segments.length !== LINK_URL_SEGMENT_COUNT || !segments[2]) {
    return undefined;
  }
  const [group, bucket, name] = segments;
  const type = TYPE_BY_GROUP.get(group);
  if (!type) {
    return undefined;
  }
  if (bucket === LINK_PLATFORM_BUCKET) {
    return { type, name: decodeName(name), isPublic: false };
  }
  if (bucket === LINK_PUBLIC_BUCKET && type === LinkTargetType.Alias) {
    return { type, name: decodeName(name), isPublic: true };
  }
  return undefined;
};
