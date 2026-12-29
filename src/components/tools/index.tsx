import type { ReactElement } from 'react';
import { TOOLS_DG } from './Dg';
import { TOOLS_DT } from './Dt';
import { TOOLS_HM } from './Hm';
import { TOOLS_HX } from './Hx';
import { TOOLS_FA } from './Fa';
import { TOOLS_FB } from './Fb';
import { TOOLS_AA } from './Aa';
import { TOOLS_AB } from './Ab';
import { TOOLS_CA } from './Ca';
import { TOOLS_CB } from './Cb';
import { TOOLS_MD } from './Md';
import { TOOLS_AX } from './Ax';
import { TOOLS_NM } from './Nm';
import { TOOLS_RX } from './Rx';
import { TOOLS_PL } from './Pl';
import { TOOLS_OL } from './Ol';
import { TOOLS_CC } from './Cc';
import { TOOLS_CD } from './Cd';
import { TOOLS_TR } from './Tr';
import { TOOLS_CL } from './Cl';

/** Every interactive tool, by the key topics use. */
export const TOOLS: Record<string, () => ReactElement> = {
  ...TOOLS_DG, ...TOOLS_DT, ...TOOLS_HM, ...TOOLS_HX, ...TOOLS_FA, ...TOOLS_FB, ...TOOLS_AA, ...TOOLS_AB, ...TOOLS_CA, ...TOOLS_CB, ...TOOLS_MD, ...TOOLS_AX, ...TOOLS_NM, ...TOOLS_RX, ...TOOLS_PL, ...TOOLS_OL, ...TOOLS_CC, ...TOOLS_CD, ...TOOLS_TR, ...TOOLS_CL,
};
