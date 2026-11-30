import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import { isKnownRunFileExtension } from '@/src/components/Runs/Details/RowDetails/utils/run-file-extensions';
import { FILES_PREFIX } from '@/src/constants/publications-core';
import { getFolderNameAndPath } from '@/src/utils/files/path';

const PAGE_FRAGMENT = /#page=(\d+)\s*$/i;
const HTTP_URL = /^https?:\/\//i;
/** Eval Framework short refs: `@ef/datasets|suites/{entityId}/{fileName}`. */
const EF_SHORT_REF = /^@ef\/(datasets|suites)\/([^/]+)\/(.+)$/i;

const getExtension = (value: string): string => {
  const name = getFolderNameAndPath(value.split('?')[0] ?? value).name;
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) {
    return '';
  }
  return name.slice(dot).toLowerCase();
};

const isKnownFile = (value: string): boolean => isKnownRunFileExtension(getExtension(value));

const stripFilesPrefix = (path: string): string =>
  path.startsWith(FILES_PREFIX) ? path.slice(FILES_PREFIX.length) : path;

/** One parsed entry before pages for the same path are merged. */
interface ParsedEntry {
  href: string;
  fileName: string;
  extension: string;
  kind: RunFileRefKind;
  corePath?: string;
  entityId?: string;
  page?: number;
}

const parseOne = (raw: string): ParsedEntry | null => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const pageMatch = trimmed.match(PAGE_FRAGMENT);
  const page = pageMatch ? Number(pageMatch[1]) : undefined;
  const withoutFragment = pageMatch ? trimmed.slice(0, pageMatch.index) : trimmed;
  if (!isKnownFile(withoutFragment)) {
    return null;
  }

  const extension = getExtension(withoutFragment);
  const fileName = getFolderNameAndPath(withoutFragment.split('?')[0] ?? withoutFragment).name;
  const validPage = page != null && Number.isFinite(page) && page > 0 ? page : undefined;

  if (HTTP_URL.test(withoutFragment)) {
    return {
      href: withoutFragment,
      fileName,
      extension,
      kind: RunFileRefKind.External,
      ...(validPage != null ? { page: validPage } : {}),
    };
  }

  const efMatch = withoutFragment.match(EF_SHORT_REF);
  if (efMatch) {
    const entityKind = efMatch[1].toLowerCase();
    const entityId = efMatch[2];
    const efFileName = efMatch[3];
    return {
      href: withoutFragment,
      fileName: getFolderNameAndPath(efFileName).name || fileName,
      extension,
      kind: entityKind === 'suites' ? RunFileRefKind.Suite : RunFileRefKind.Dataset,
      entityId,
      ...(validPage != null ? { page: validPage } : {}),
    };
  }

  const corePath = stripFilesPrefix(withoutFragment);
  // A Core path is `<bucket>/<path>`. A bare name such as `report.pdf` says nothing about where the
  // file lives, so it is not a reference Core can resolve — leave the cell to the text viewer.
  if (!corePath.includes('/')) {
    return null;
  }

  return {
    href: withoutFragment,
    fileName,
    extension,
    kind: RunFileRefKind.Core,
    corePath,
    ...(validPage != null ? { page: validPage } : {}),
  };
};

const coerceEntries = (raw: string): string[] | null => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return null;
      }
      if (!parsed.every((entry): entry is string => typeof entry === 'string')) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  return [trimmed];
};

/**
 * Returns the file references in a cell value, or `null` when the value is not a file cell.
 * Dedupes by path (without `#page=`), collecting unique pages in the order they first appeared.
 */
export const parseFileRefs = (raw: string | null | undefined): RunFileRef[] | null => {
  if (raw == null) {
    return null;
  }

  const entries = coerceEntries(raw);
  if (!entries) {
    return null;
  }

  const refs: RunFileRef[] = [];
  const indexByHref = new Map<string, number>();
  const pagesByHref = new Map<string, Set<number>>();

  for (const entry of entries) {
    const parsed = parseOne(entry);
    if (!parsed) {
      return null;
    }

    let pages = pagesByHref.get(parsed.href);
    if (!pages) {
      pages = new Set<number>();
      pagesByHref.set(parsed.href, pages);
      indexByHref.set(parsed.href, refs.length);
      refs.push({
        href: parsed.href,
        fileName: parsed.fileName,
        extension: parsed.extension,
        kind: parsed.kind,
        ...(parsed.corePath != null ? { corePath: parsed.corePath } : {}),
        ...(parsed.entityId != null ? { entityId: parsed.entityId } : {}),
      });
    }

    if (parsed.page != null) {
      pages.add(parsed.page);
    }
  }

  for (const [href, pages] of pagesByHref) {
    if (pages.size === 0) {
      continue;
    }
    const index = indexByHref.get(href);
    if (index == null) {
      continue;
    }
    refs[index] = { ...refs[index], pages: [...pages] };
  }

  return refs.length > 0 ? refs : null;
};
