// Keep assignments in versioned staff notes, with the deadline stored in UTC.
const header = /^Owner: ([^\r\n]+)\r?\nDue: (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)(?:\r?\n|$)/;
const replyLine = /^First human reply: (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)\r?$/m;

export function assignFollowUp(notes: string, owner: string, due: Date) {
  return "Owner: " + owner.trim() + "\nDue: " + due.toISOString() + "\n" + notes.replace(header, "");
}

export function followUp(notes: string, now: number) {
  const match = header.exec(notes);
  if (!match || !match[1].trim() || !Number.isFinite(Date.parse(match[2]))) return null;
  return {owner: match[1], due: match[2], overdue: Date.parse(match[2]) <= now};
}

export function firstReply(notes: string) {
  const stamp = replyLine.exec(notes)?.[1];
  return stamp && Number.isFinite(Date.parse(stamp)) ? stamp : null;
}

export function recordFirstReply(notes: string, at: Date) {
  if (firstReply(notes)) return notes;
  return notes + (notes && !notes.endsWith("\n") ? "\n" : "") + "First human reply: " + at.toISOString();
}

export type FollowUpFields = {
  owner: string;
  reviewTime: string;
  notes: string;
  repliedAt: string | null;
};

export function localReviewTime(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function followUpFields(notes: string): FollowUpFields {
  const assignment = followUp(notes, 0);
  const repliedAt = firstReply(notes);
  let body = assignment ? notes.replace(header, '') : notes;
  if (repliedAt) {
    const stamp = replyLine.exec(body);
    if (stamp) {
      const before = body.slice(0, stamp.index);
      const after = body.slice(stamp.index + stamp[0].length);
      body = before.replace(/\r?\n$/, '') + (before ? after : after.replace(/^\r?\n/, ''));
    }
  }
  return {
    owner: assignment?.owner ?? 'Eric',
    reviewTime: assignment ? localReviewTime(new Date(assignment.due)) : '',
    notes: body,
    repliedAt,
  };
}

export function followUpNotes(fields: FollowUpFields, original: string) {
  const initial = followUpFields(original);
  if (fields.owner === initial.owner && fields.reviewTime === initial.reviewTime &&
      fields.notes === initial.notes && fields.repliedAt === initial.repliedAt) return original;

  // Only the structured controls can change assignment and reply metadata.
  if (header.test(fields.notes) || replyLine.test(fields.notes)) return null;
  let notes = fields.notes;
  const assignment = followUp(original, 0);
  if (fields.reviewTime) {
    const date = assignment && fields.reviewTime === initial.reviewTime
      ? new Date(assignment.due) : new Date(fields.reviewTime);
    if (!fields.owner.trim() || !Number.isFinite(date.getTime()) ||
        localReviewTime(date) !== fields.reviewTime) return null;
    notes = assignFollowUp(notes, fields.owner, date);
  } else if (assignment || fields.owner.trim() !== initial.owner) {
    return null;
  }
  return fields.repliedAt ? recordFirstReply(notes, new Date(fields.repliedAt)) : notes;
}
