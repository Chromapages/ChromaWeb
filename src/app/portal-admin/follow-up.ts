// Keep assignments in versioned staff notes, with the deadline stored in UTC.
const header = /^Owner: ([^\r\n]+)\r?\nDue: (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)(?:\r?\n|$)/;

export function assignFollowUp(notes: string, owner: string, due: Date) {
  return "Owner: " + owner.trim() + "\nDue: " + due.toISOString() + "\n" + notes.replace(header, "");
}

export function followUp(notes: string, now: number) {
  const match = header.exec(notes);
  if (!match || !match[1].trim() || !Number.isFinite(Date.parse(match[2]))) return null;
  return {owner: match[1], due: match[2], overdue: Date.parse(match[2]) <= now};
}

export function firstReply(notes: string) {
  const stamp = /^First human reply: (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)\r?$/m.exec(notes)?.[1];
  return stamp && Number.isFinite(Date.parse(stamp)) ? stamp : null;
}

export function recordFirstReply(notes: string, at: Date) {
  if (firstReply(notes)) return notes;
  return notes + (notes && !notes.endsWith("\n") ? "\n" : "") + "First human reply: " + at.toISOString();
}
