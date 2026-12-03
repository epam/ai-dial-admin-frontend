import { ResourceDependency } from '@/src/models/dial/resource-dependency';

const isLink = (dependency?: ResourceDependency): boolean => dependency?.delegate === true;
const isRequest = (dependency?: ResourceDependency): boolean => !isLink(dependency);

export const getRequests = (all?: ResourceDependency[]): ResourceDependency[] => (all ?? []).filter(isRequest);

export const getLinks = (all?: ResourceDependency[]): ResourceDependency[] => (all ?? []).filter(isLink);

// Replaces one kind and leaves the other where it was: the kind's entries are written into the slots the old
// ones held, in order; a longer list continues after the last slot, a shorter one drops the spare slots.
const mergeKind = (
  all: ResourceDependency[] | undefined,
  next: ResourceDependency[],
  isKind: (dependency?: ResourceDependency) => boolean,
): ResourceDependency[] | undefined => {
  const current = all ?? [];
  const lastSlot = current.findLastIndex(isKind);
  const rest = [...next];
  const merged: ResourceDependency[] = [];
  current.forEach((dependency, index) => {
    if (!isKind(dependency)) {
      merged.push(dependency);
    } else if (rest.length > 0) {
      merged.push(rest.shift() as ResourceDependency);
    }
    if (index === lastSlot) {
      merged.push(...rest.splice(0));
    }
  });
  merged.push(...rest);
  return merged.length > 0 ? merged : undefined;
};

export const mergeRequests = (all: ResourceDependency[] | undefined, requests: ResourceDependency[]) =>
  mergeKind(all, requests, isRequest);

export const mergeLinks = (all: ResourceDependency[] | undefined, links: ResourceDependency[]) =>
  mergeKind(all, links, isLink);
