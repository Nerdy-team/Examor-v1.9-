// A level that draws itself (the human body: its own canvas over the lab's): while it is shown the lab draws nothing.

export const ownPicture: { current: (() => void) | null } = { current: null };
/** called when the lesson is left or the lab closed: what a level kept for its next showing is let go */
export const lessonEnds = new Set<() => void>();
