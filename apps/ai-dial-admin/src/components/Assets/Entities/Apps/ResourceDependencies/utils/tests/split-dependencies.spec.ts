import { describe, expect, test } from 'vitest';

import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import { getLinks, getRequests, mergeLinks, mergeRequests } from '../split-dependencies';

const make = (linkId: string, overrides: Partial<ResourceDependency> = {}): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: linkId,
  target: { url: `files/public/${linkId}/` },
  access: [ResourceAccess.Read],
  required: false,
  ...overrides,
});
const link = (linkId: string) => make(linkId, { delegate: true, required: undefined as unknown as boolean });
const ids = (all?: ResourceDependency[]) => all?.map((d) => d.link_id);

describe('getRequests / getLinks', () => {
  const all = [make('r1'), link('l1'), make('r2', { delegate: false }), link('l2')];

  test('split by the delegate flag, in order', () => {
    expect(ids(getRequests(all))).toEqual(['r1', 'r2']);
    expect(ids(getLinks(all))).toEqual(['l1', 'l2']);
  });

  test('empty for a missing declaration', () => {
    expect(getRequests(undefined)).toEqual([]);
    expect(getLinks(undefined)).toEqual([]);
  });
});

describe('mergeRequests / mergeLinks', () => {
  const all = [make('r1'), link('l1'), make('r2'), link('l2')];

  test('keeps the other kind in place when one entry is replaced', () => {
    expect(ids(mergeRequests(all, [make('r1x'), make('r2')]))).toEqual(['r1x', 'l1', 'r2', 'l2']);
  });

  test('drops the spare slots of a shorter list', () => {
    expect(ids(mergeLinks(all, [link('l1')]))).toEqual(['r1', 'l1', 'r2']);
  });

  test('continues a longer list after the last slot of its kind', () => {
    expect(ids(mergeRequests(all, [make('r1'), make('r2'), make('r3')]))).toEqual(['r1', 'l1', 'r2', 'r3', 'l2']);
  });

  test('appends to a declaration that has none of the kind', () => {
    expect(ids(mergeLinks([make('r1')], [link('l1')]))).toEqual(['r1', 'l1']);
    expect(ids(mergeRequests(undefined, [make('r1')]))).toEqual(['r1']);
  });

  test('returns undefined when nothing is left', () => {
    expect(mergeLinks([link('l1')], [])).toBeUndefined();
    expect(mergeRequests(undefined, [])).toBeUndefined();
  });

  test('passes untouched entries through as read, with unmodelled fields', () => {
    const odd = { ...link('l9'), extra: 1 } as ResourceDependency;
    expect(mergeRequests([odd, make('r1')], [make('r1')])?.[0]).toBe(odd);
  });
});
