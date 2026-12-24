'use client';

import { createContext, RefObject, useContext } from 'react';

/** The detail header's title block, whose spare width its actions may take before they collapse. */
export const DetailHeaderContext = createContext<RefObject<HTMLDivElement | null> | null>(null);

export const useDetailHeaderTitle = () => useContext(DetailHeaderContext);
