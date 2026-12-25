// Lets a touch control (the phone bottom bar Search tab) open the command menu, which otherwise opens with Mod+K only.
/** @type {WeakMap<object, () => void>} registry -> opener, set by CommandMenuHost while it is mounted */
export const openers = new WeakMap();
