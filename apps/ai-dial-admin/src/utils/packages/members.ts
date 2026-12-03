import { PUBLIC_ALIAS_PREFIX } from '@/src/components/Assets/Platform/InferencePackages/constants';

/** The string a package stores for a public-bucket alias, which is the name Core's budget chain carries for it. */
export const toPublicAliasMember = (name: string): string => `${PUBLIC_ALIAS_PREFIX}${name}`;

export const isPublicAliasMember = (member: string): boolean => member.startsWith(PUBLIC_ALIAS_PREFIX);

/** What the console shows for a stored member: an alias url reads as its bare name, anything else as itself. */
export const getMemberLabel = (member: string): string =>
  isPublicAliasMember(member) ? member.slice(PUBLIC_ALIAS_PREFIX.length) : member;
