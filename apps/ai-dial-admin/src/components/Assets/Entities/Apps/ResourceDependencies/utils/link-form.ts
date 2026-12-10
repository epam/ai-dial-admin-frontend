import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import { RESOURCE_DEPENDENCY_KIND } from '../constants';
import { LinkFormValues } from '../models';
import { parseLinkUrl, toLinkUrl } from './link-url';

export const NEW_LINK: LinkFormValues = { linkId: '', name: '', isPublic: false };

export const toLink = ({ linkId, type, name, isPublic, rawUrl }: LinkFormValues): ResourceDependency => ({
  kind: RESOURCE_DEPENDENCY_KIND,
  link_id: linkId.trim(),
  target: { url: type && name ? toLinkUrl(type, name, isPublic) : (rawUrl ?? '') },
  access: [ResourceAccess.Read],
  delegate: true,
});

export const toLinkFormValues = (link: ResourceDependency): LinkFormValues => {
  const url = link.target?.url ?? '';
  const parsed = parseLinkUrl(url);
  return parsed
    ? { linkId: link.link_id, type: parsed.type, name: parsed.name, isPublic: parsed.isPublic }
    : { linkId: link.link_id, name: '', isPublic: false, rawUrl: url };
};

/** The key a target `Select` option carries: the bucket and name, so a stored alias and a platform one stay apart. */
export const toTargetKey = (name: string, isPublic: boolean) => `${isPublic ? 'public' : 'platform'}/${name}`;

export const fromTargetKey = (key: string): { name: string; isPublic: boolean } => {
  const isPublic = key.startsWith('public/');
  return { name: key.slice(key.indexOf('/') + 1), isPublic };
};
