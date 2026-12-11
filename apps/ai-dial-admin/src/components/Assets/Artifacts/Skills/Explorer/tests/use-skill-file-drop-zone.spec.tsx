import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { useSkillFileDropZone } from '../use-skill-file-drop-zone';

const Zone = ({ onFilesDropped }: { onFilesDropped: (files: File[]) => void }) => {
  const { isDragActive, dropZoneHandlers } = useSkillFileDropZone(onFilesDropped);
  return (
    <div {...dropZoneHandlers}>
      <span>{isDragActive ? 'dragging' : 'idle'}</span>
      <button>inner</button>
    </div>
  );
};

const fileDrag = { dataTransfer: { types: ['Files'], files: [new File(['x'], 'a.md')] } };
const textDrag = { dataTransfer: { types: ['text/plain'], files: [] } };

describe('useSkillFileDropZone', () => {
  test('becomes active while a file is dragged over, and idle again when it leaves', () => {
    render(<Zone onFilesDropped={vi.fn()} />);
    const zone = screen.getByText('idle').parentElement as HTMLElement;

    fireEvent.dragEnter(zone, fileDrag);
    expect(screen.getByText('dragging')).toBeTruthy();

    fireEvent.dragLeave(zone, fileDrag);
    expect(screen.getByText('idle')).toBeTruthy();
  });

  test('stays active while the drag moves over a child of the zone', () => {
    render(<Zone onFilesDropped={vi.fn()} />);
    const zone = screen.getByText('idle').parentElement as HTMLElement;
    const child = screen.getByRole('button', { name: 'inner' });

    fireEvent.dragEnter(zone, fileDrag);
    fireEvent.dragEnter(child, fileDrag);
    fireEvent.dragLeave(zone, fileDrag);

    expect(screen.getByText('dragging')).toBeTruthy();
  });

  test('ignores a drag that carries no files', () => {
    render(<Zone onFilesDropped={vi.fn()} />);
    const zone = screen.getByText('idle').parentElement as HTMLElement;

    fireEvent.dragEnter(zone, textDrag);

    expect(screen.getByText('idle')).toBeTruthy();
  });

  test('allows a file to be dropped by cancelling the default dragover', () => {
    render(<Zone onFilesDropped={vi.fn()} />);
    const zone = screen.getByText('idle').parentElement as HTMLElement;
    const event = createEvent.dragOver(zone, fileDrag);

    fireEvent(zone, event);

    expect(event.defaultPrevented).toBe(true);
  });

  test('hands the dropped files over and goes idle', () => {
    const onFilesDropped = vi.fn();
    render(<Zone onFilesDropped={onFilesDropped} />);
    const zone = screen.getByText('idle').parentElement as HTMLElement;

    fireEvent.dragEnter(zone, fileDrag);
    fireEvent.drop(zone, fileDrag);

    expect(onFilesDropped).toHaveBeenCalledWith(fileDrag.dataTransfer.files);
    expect(screen.getByText('idle')).toBeTruthy();
  });

  test('does nothing when something other than files is dropped', () => {
    const onFilesDropped = vi.fn();
    render(<Zone onFilesDropped={onFilesDropped} />);

    fireEvent.drop(screen.getByText('idle').parentElement as HTMLElement, textDrag);

    expect(onFilesDropped).not.toHaveBeenCalled();
  });
});
