"use server";

import {redirect} from "next/navigation";
import * as flow from "./actions";
import type {AuthState} from "./auth-state";

export async function staffSignIn(_state: AuthState, fields: FormData) {
  return flow.staffSignIn(fields);
}

export async function submitStaffEmailCode(_state: AuthState, fields: FormData) {
  const result = await flow.submitStaffEmailCode(fields);
  if (result.kind === "complete") redirect("/portal-admin");
  return result;
}

export async function cancelStaffSignIn() {
  return flow.cancelStaffSignIn();
}

export async function requestStaffReset(_state: AuthState, fields: FormData) {
  return flow.requestStaffReset(fields);
}

export async function setStaffPassword(_state: AuthState, fields: FormData) {
  return flow.setStaffPassword(fields);
}
