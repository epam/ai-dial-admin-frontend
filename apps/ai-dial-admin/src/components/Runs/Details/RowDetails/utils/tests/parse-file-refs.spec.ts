import { describe, expect, test } from 'vitest';

import { RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';
import { parseFileRefs } from '@/src/components/Runs/Details/RowDetails/utils/parse-file-refs';

describe('parseFileRefs', () => {
  test('parses a bare core path without the files/ prefix', () => {
    const refs = parseFileRefs('public/QA_Files/QA_Files/PG_EVAL_P1/Project_Kestrel_IC_Proposal.pptx');

    expect(refs).toEqual([
      {
        href: 'public/QA_Files/QA_Files/PG_EVAL_P1/Project_Kestrel_IC_Proposal.pptx',
        fileName: 'Project_Kestrel_IC_Proposal.pptx',
        extension: '.pptx',
        kind: RunFileRefKind.Core,
        corePath: 'public/QA_Files/QA_Files/PG_EVAL_P1/Project_Kestrel_IC_Proposal.pptx',
      },
    ]);
  });

  test('parses a JSON array of external URLs', () => {
    const refs = parseFileRefs(
      '["https://d18rn0p25nwr6d.cloudfront.net/CIK-0001352010/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf"]',
    );

    expect(refs).toEqual([
      {
        href: 'https://d18rn0p25nwr6d.cloudfront.net/CIK-0001352010/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
        fileName: '7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
        extension: '.pdf',
        kind: RunFileRefKind.External,
      },
    ]);
  });

  test('parses core paths with a files/ prefix, strips it for the API path, and collects unique pages in appearance order', () => {
    const refs = parseFileRefs(
      JSON.stringify([
        'files/public/rag_eval/epam10k/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf#page=79',
        'files/public/rag_eval/epam10k/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf#page=79',
        'files/public/rag_eval/epam10k/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf#page=34',
      ]),
    );

    expect(refs).toEqual([
      {
        href: 'files/public/rag_eval/epam10k/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
        fileName: '7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
        extension: '.pdf',
        kind: RunFileRefKind.Core,
        corePath: 'public/rag_eval/epam10k/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
        pages: [79, 34],
      },
    ]);
  });

  test('collects unique pages in appearance order for a single PDF', () => {
    const refs = parseFileRefs(
      JSON.stringify([
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=19',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=18',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=18',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=18',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=20',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=19',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=2',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=18',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=26',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=24',
        'files/public/QA_Files/rag_eval/alps_wiki.pdf#page=19',
      ]),
    );

    expect(refs).toEqual([
      {
        href: 'files/public/QA_Files/rag_eval/alps_wiki.pdf',
        fileName: 'alps_wiki.pdf',
        extension: '.pdf',
        kind: RunFileRefKind.Core,
        corePath: 'public/QA_Files/rag_eval/alps_wiki.pdf',
        pages: [19, 18, 20, 2, 26, 24],
      },
    ]);
  });

  test('parses an Eval Framework dataset short ref', () => {
    const refs = parseFileRefs('@ef/datasets/41590eab-5abd-4775-9414-b1700c958730/Group1.pdf');

    expect(refs).toEqual([
      {
        href: '@ef/datasets/41590eab-5abd-4775-9414-b1700c958730/Group1.pdf',
        fileName: 'Group1.pdf',
        extension: '.pdf',
        kind: RunFileRefKind.Dataset,
        entityId: '41590eab-5abd-4775-9414-b1700c958730',
      },
    ]);
  });

  test('parses an Eval Framework suite short ref with a page fragment', () => {
    const refs = parseFileRefs('@ef/suites/abc-123/notes.pdf#page=3');

    expect(refs).toEqual([
      {
        href: '@ef/suites/abc-123/notes.pdf',
        fileName: 'notes.pdf',
        extension: '.pdf',
        kind: RunFileRefKind.Suite,
        entityId: 'abc-123',
        pages: [3],
      },
    ]);
  });

  test('returns null for ordinary text', () => {
    expect(parseFileRefs('Christianity was established by the Romans')).toBeNull();
  });

  test('returns null for bare file names that carry no location', () => {
    expect(parseFileRefs(JSON.stringify(['WD04_template.docx', 'WD04_certificates.pdf']))).toBeNull();
    expect(parseFileRefs('report.pdf')).toBeNull();
    expect(parseFileRefs('files/report.pdf')).toBeNull();
  });

  test('returns null when only some entries carry a location', () => {
    expect(parseFileRefs(JSON.stringify(['public/a.pdf', 'b.pdf']))).toBeNull();
  });

  test('returns null for a JSON array that mixes files and non-files', () => {
    expect(parseFileRefs(JSON.stringify(['report.pdf', 'not a file']))).toBeNull();
  });

  test('returns null for null, empty, and non-array JSON', () => {
    expect(parseFileRefs(null)).toBeNull();
    expect(parseFileRefs('')).toBeNull();
    expect(parseFileRefs('[]')).toBeNull();
    expect(parseFileRefs('{"a":1}')).toBeNull();
  });

  test('keeps distinct files in order', () => {
    const refs = parseFileRefs(
      JSON.stringify(['files/public/a.pdf#page=1', 'files/public/b.pptx', 'https://cdn.example.com/c.jpeg']),
    );

    expect(refs?.map((ref) => ref.fileName)).toEqual(['a.pdf', 'b.pptx', 'c.jpeg']);
    expect(refs?.[0].pages).toEqual([1]);
  });
});
