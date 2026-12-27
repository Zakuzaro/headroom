"use client";

import { useCallback, useState } from "react";
import { formatMinutes } from "@/lib/plan";
import { addActions } from "@/lib/store";
import { ME } from "@/lib/types";
import { AddedToast } from "./AddedToast";

export function AddAction({ projects }: { projects: string[] }) {
  const [title, setTitle] = useState("");
  const [project, setProject] = useState("");
  const [owner, setOwner] = useState(ME);
  const [due, setDue] = useState("");
  const [important, setImportant] = useState(false);
  const [minutes, setMinutes] = useState(60);

  const [addedId, setAddedId] = useState<string | null>(null);
  const hideToast = useCallback(() => setAddedId(null), []);

  function submit(event: React.FormEvent) {
    event.preventDefault(); // stop the browser reloading the page
    if (!title.trim()) return;
    const [added] = addActions([
      {
        title: title.trim(),
        project: project.trim() || "General",
        owner: owner.trim() || null,
        due: due || null,
        important,
        minutes,
      },
    ]);
    setAddedId(added.id);
    setTitle("");
    setDue("");
    setImportant(false);
  }

  return (
    <form onSubmit={submit} className="card grid gap-3 p-4 sm:grid-cols-6">
      <input className="field sm:col-span-6" aria-label="Task" placeholder="What needs doing?"
        value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="field sm:col-span-2" aria-label="Project" placeholder="Project" list="projects"
        value={project} onChange={(e) => setProject(e.target.value)} />
      <datalist id="projects">
        {projects.map((name) => <option key={name} value={name} />)}
      </datalist>
      <input className="field sm:col-span-2" aria-label="Owner" placeholder="Who? (blank = unsure)"
        value={owner} onChange={(e) => setOwner(e.target.value)} />
      <input className="field sm:col-span-2" aria-label="Due date" type="date"
        value={due} onChange={(e) => setDue(e.target.value)} />
      <select className="field sm:col-span-2" aria-label="How long it takes"
        value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
        {[30, 60, 120, 180, 240].map((m) => <option key={m} value={m}>{formatMinutes(m)}</option>)}
      </select>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />
        Important
      </label>
      <button className="button sm:col-span-2" type="submit">Add</button>
      {addedId && <AddedToast key={addedId} id={addedId} onDone={hideToast} />}
    </form>
  );
}
