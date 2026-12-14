import { createContext, useContext } from 'react';

/** Skryté oddíly zůstávají připojené, aby si pokusy uchovaly svůj stav. */
export const SectionVisibleContext = createContext(true);

export function useSectionVisible(): boolean {
  return useContext(SectionVisibleContext);
}
