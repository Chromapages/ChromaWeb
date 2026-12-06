import "server-only";

import {NextResponse} from "next/server";

import {createDataStore, type PortalData} from "./dataStore";
import {portalDatabase} from "./supabase";

export class PortalWriteConflict extends Error {}

export function portalWriteError(error: unknown, fallback: string) {
  if (error instanceof PortalWriteConflict) {
    return NextResponse.json({error: "The workspace changed. Refresh and try again."}, {status: 409});
  }
  return NextResponse.json(
    {error: error instanceof Error ? error.message : fallback},
    {status: 500}
  );
}

export async function loadPortal() {
  const database = portalDatabase();
  const {data, error} = await database
    .from("portal_state").select("revision, snapshot").eq("id", 1)
    .single<{revision: number; snapshot: PortalData}>();
  if (error || !data) throw new Error("Portal data is unavailable.");

  // ponytail: one workspace snapshot keeps the existing workflow atomic for a
  // small studio. Split it by tenant when payload size or write conflicts grow.
  return {
    store: createDataStore(data.snapshot),
    async save() {
      const {data: saved, error} = await database
        .from("portal_state").update({snapshot: data.snapshot, revision: data.revision + 1})
        .eq("id", 1).eq("revision", data.revision).select("id").maybeSingle();
      if (error) throw new Error("Portal data could not be saved.");
      if (!saved) throw new PortalWriteConflict();
    },
  };
}
