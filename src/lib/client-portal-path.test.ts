import {describe, expect, it} from "vitest";
import {clientReturnPath} from "./client-portal-path";

describe("Client portal sign-in destinations", () => {
  const project = "/portal/projects/aaaaaaaa-0000-4000-8000-000000000001";

  it("returns to a project or request and keeps its page", () => {
    expect(clientReturnPath(`${project}?page=2`)).toBe(`${project}?page=2`);
    expect(clientReturnPath(project.replace("/projects/", "/requests/"))).toContain("/portal/requests/");
  });

  it("keeps invalid, external and staff destinations out of client sign-in", () => {
    for (const path of ["/portal-admin", "//example.com/portal", "/portal/login", "/portal/projects/fake", `${project}#summary`]) {
      expect(clientReturnPath(path)).toBe("/portal");
    }
    expect(clientReturnPath(`${project}?page=0&next=//example.com`)).toBe(project);
  });
});
