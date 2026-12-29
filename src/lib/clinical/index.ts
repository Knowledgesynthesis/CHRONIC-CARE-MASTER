import type { SelfTest } from './types';
import { TESTS as dg } from './dg';
import { TESTS as dt } from './dt';
import { TESTS as hm } from './hm';
import { TESTS as hx } from './hx';
import { TESTS as fa } from './fa';
import { TESTS as fb } from './fb';
import { TESTS as aa } from './aa';
import { TESTS as ab } from './ab';
import { TESTS as ca } from './ca';
import { TESTS as cb } from './cb';
import { TESTS as md } from './md';
import { TESTS as ax } from './ax';
import { TESTS as nm } from './nm';
import { TESTS as rx } from './rx';
import { TESTS as pl } from './pl';
import { TESTS as ol } from './ol';
import { TESTS as cc } from './cc';
import { TESTS as cd } from './cd';
import { TESTS as tr } from './tr';
import { TESTS as cl } from './cl';
import { TESTS as growth } from '../growth';
import { TESTS as longrun } from '../longrun';

export type { SelfTest };
/** Hand-worked numbers every formula must reproduce; run by scripts/check-content.ts before each build. */
export const SELF_TESTS: SelfTest[] = [...growth, ...longrun, ...dg, ...dt, ...hm, ...hx, ...fa, ...fb, ...aa, ...ab, ...ca, ...cb, ...md, ...ax, ...nm, ...rx, ...pl, ...ol, ...cc, ...cd, ...tr, ...cl];
