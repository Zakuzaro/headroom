// The shape of the data. Everything in Headroom is built around an Action.

export type Action = {
  id: string;
  title: string;
  project: string;
  /** "Me", someone else's name, or null when the note didn't say. */
  owner: string | null;
  /** A date as "YYYY-MM-DD", or null when there isn't one. */
  due: string | null;
  important: boolean;
  /** Rough time needed. Tasks saved before this existed don't have it. */
  minutes?: number;
  done: boolean;
  /** The words in your note this task came from. */
  source?: string;
  /** True for the made-up example tasks, so they can be cleared. */
  sample?: boolean;
  /** Goes first, whatever your rules say. */
  pinned?: boolean;
  /** The date it was ticked off, as "YYYY-MM-DD". */
  doneAt?: string;
};

/** What you provide when adding an action. The app fills in the rest. */
export type NewAction = Omit<Action, "id" | "done"> & { done?: boolean };

export const ME = "Me";

export const DEFAULT_MINUTES = 60;
