import { useEffect, useState } from 'react';

const CLEAR_DELAY_MS = 1000;

export const useAnnouncement = (): [string, (message: string) => void] => {
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (!announcement) return;
    const timer = setTimeout(() => setAnnouncement(''), CLEAR_DELAY_MS);
    return () => clearTimeout(timer);
  }, [announcement]);

  return [announcement, setAnnouncement];
};
