"use client";

import {useState} from "react";

export function InsightChecklist({items, heading}: {items: string[]; heading: string}) {
  const [done, setDone] = useState<number[]>([]);
  return (
    <fieldset className="my-8 min-w-0 rounded-xl border border-indigo/30 bg-white px-5 pb-4">
      <legend className="rounded-md bg-indigo px-4 py-2 font-display text-lg font-bold text-white">{heading}</legend>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold text-indigo">
        <span role="status" aria-atomic="true">{done.length} of {items.length} complete</span>
        <button type="button" disabled={!done.length} onClick={() => setDone([])} className="min-h-11 underline underline-offset-4 disabled:text-ink/55">Reset checklist</button>
      </div>
      <progress aria-label="Checklist progress" className="block h-2 w-full accent-teal [&::-webkit-progress-value]:bg-teal" value={done.length} max={items.length} />
      <p className="my-3 text-sm text-ink/75">Checks are cleared when you reload this page.</p>
      {items.map((item, i) => (
        <label key={i} className="flex min-h-12 cursor-pointer items-start gap-3 border-t border-indigo/15 py-4 leading-7">
          <input type="checkbox" checked={done.includes(i)} className="mt-1 size-5 shrink-0 accent-teal"
            onChange={() => setDone((current) => current.includes(i) ? current.filter((n) => n !== i) : [...current, i])} />
          <span>{item}</span>
        </label>
      ))}
    </fieldset>
  );
}
