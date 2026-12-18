// Fixed rules shared by the facts gate and the data layer (see 04-agent-design.md).
// A price confirmed more than 7 days ago is "stale"; the budget check adds 10% to it.
export const STALE_AFTER_DAYS = 7;
export const STALE_CUSHION = 0.1;
