'use client';

import { DragEvent, useCallback, useRef, useState } from 'react';

const isFileDrag = (event: DragEvent<HTMLElement>): boolean => !!event.dataTransfer?.types.includes('Files');

/**
 * Drag-and-drop state for one element: whether a file drag is over it, and the drag handlers to spread on it.
 * Nested enter/leave events are counted so that moving over a child does not read as leaving the element.
 */
export const useSkillFileDropZone = (onFilesDropped: (files: File[]) => void) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const enterCount = useRef(0);

  const onDragEnter = useCallback((event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) {
      return;
    }
    event.preventDefault();
    enterCount.current += 1;
    setIsDragActive(true);
  }, []);

  const onDragLeave = useCallback((event: DragEvent<HTMLElement>) => {
    if (!isFileDrag(event)) {
      return;
    }
    enterCount.current = Math.max(0, enterCount.current - 1);
    if (enterCount.current === 0) {
      setIsDragActive(false);
    }
  }, []);

  const onDragOver = useCallback((event: DragEvent<HTMLElement>) => {
    if (isFileDrag(event)) {
      event.preventDefault();
    }
  }, []);

  const onDrop = useCallback(
    (event: DragEvent<HTMLElement>) => {
      if (!isFileDrag(event)) {
        return;
      }
      event.preventDefault();
      enterCount.current = 0;
      setIsDragActive(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) {
        onFilesDropped(files);
      }
    },
    [onFilesDropped],
  );

  return { isDragActive, dropZoneHandlers: { onDragEnter, onDragLeave, onDragOver, onDrop } };
};
