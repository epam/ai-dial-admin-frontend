import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import FileRefsCellContent from '@/src/components/Runs/Details/RowDetails/FileRefsCellContent';
import { RunFileRef, RunFileRefKind } from '@/src/components/Runs/Details/RowDetails/models';

const pdf: RunFileRef = {
  href: 'files/public/docs/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
  fileName: '7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
  extension: '.pdf',
  kind: RunFileRefKind.Core,
  corePath: 'public/docs/7ea14ea9-d8f7-4039-8342-674cfbece898.pdf',
};

const pptx: RunFileRef = {
  href: 'files/public/docs/a83c29f1-6d42-4b97-912e-38f7d05ac641.pptx',
  fileName: 'a83c29f1-6d42-4b97-912e-38f7d05ac641.pptx',
  extension: '.pptx',
  kind: RunFileRefKind.Core,
  corePath: 'public/docs/a83c29f1-6d42-4b97-912e-38f7d05ac641.pptx',
};

describe('FileRefsCellContent', () => {
  test('shows a single file basename, not the full path', () => {
    render(<FileRefsCellContent files={[pdf]} />);

    expect(screen.getByText(pdf.fileName)).toBeInTheDocument();
    expect(screen.queryByText(pdf.href)).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  test('stacks multiple files as separate rows', () => {
    render(<FileRefsCellContent files={[pdf, pptx]} />);

    expect(screen.getByText(pdf.fileName)).toBeInTheDocument();
    expect(screen.getByText(pptx.fileName)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
