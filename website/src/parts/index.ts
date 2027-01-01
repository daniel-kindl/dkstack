import { build } from './build.ts';
import { decide } from './decide.ts';
import type { Part } from './part.ts';

/** The parts of each skill page that is in blocks. */
export const parts: Readonly<Record<string, readonly Part[]>> = { ...decide, ...build };
