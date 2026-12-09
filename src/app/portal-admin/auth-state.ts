export type AuthState = {
  kind: "sign-in" | "challenge" | "denied" | "complete" | "reset" | "reset-done";
  message?: string;
  destination?: string;
  sent?: boolean;
  retryAt?: string | null;
  status?: 429 | 503;
};
