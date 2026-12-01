import "server-only";
import * as media from "./media";
import * as messaging from "./messaging";
import * as social from "./social";
import * as system from "./system";

const GROUPS = [messaging, social, system, media];
export const EXTRA_ITEMS = GROUPS.flatMap((g) => g.ITEMS);
export const EXTRA_BASE = GROUPS.flatMap((g) => g.BASE);
export const EXTRA_STEPS = GROUPS.map((g) => g.STEPS);
