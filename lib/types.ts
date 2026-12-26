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
  done: boolean;
};

/** What you provide when adding an action. The app fills in the rest. */
export type NewAction = Omit<Action, "id" | "done">;

export const ME = "Me";
