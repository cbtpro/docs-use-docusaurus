import {createContext} from 'react';
import type {OutlineProps} from './ReadingOutline';
export const ReadingPageContext = createContext<Omit<OutlineProps, 'compact' | 'className'> | null>(null);
