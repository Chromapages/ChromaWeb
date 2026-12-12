import {expect, it} from "vitest";
import {assignFollowUp, followUp} from "./follow-up";

it("preserves existing notes when reassigning and compares the exact deadline", () => {
  const due = new Date("2026-12-12T15:00:00-07:00");
  const original = "First human reply pending.\nKeep this line.";
  expect(followUp(original, 0)).toBeNull();
  const first = assignFollowUp(original, "First", due);
  expect(followUp(first, +due - 1)?.overdue).toBe(false);
  const next = assignFollowUp(first, "Backup", due);
  expect(next).toBe(assignFollowUp(original, "Backup", due));
  expect(followUp(next, +due)).toEqual({owner: "Backup", due: due.toISOString(), overdue: true});
});
