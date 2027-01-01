import { build } from './build.ts';
import { check } from './check.ts';
import { decide } from './decide.ts';
import { design } from './design.ts';
import { hand } from './hand.ts';
import type { Part } from './part.ts';
import { teach } from './teach.ts';

/** The parts of the page of each skill. */
export const parts: Readonly<Record<string, readonly Part[]>> = {
  ...decide,
  ...build,
  ...design,
  ...check,
  ...hand,
  ...teach,
};
