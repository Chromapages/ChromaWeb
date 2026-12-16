import {getServiceHint, type ServiceSlug} from "./service-offers";

export const needs = [
  {value: "business-website-builds", label: "New website", prompt: "What should visitors be able to do?"},
  {value: "website-app-care", label: "Website & app care", prompt: "What needs fixing or maintaining?"},
  {value: "local-ai-setup-care", label: "Local AI", prompt: "What task would you like help with?"},
  {value: "unsure", label: "Help me choose", prompt: "What are you trying to solve?"},
  {value: "client", label: "Existing client support", prompt: "Which page or app is affected, and what happened?"},
  {value: "question", label: "General question", prompt: "What would you like to know?"},
] as const satisfies ReadonlyArray<{value: ServiceSlug | "unsure" | "client" | "question"; label: string; prompt: string}>;

export function contactHref(pathname: string) {
  const slug = pathname.match(/^\/services\/([^/]+)\/?$/)?.[1];
  const hint = getServiceHint(slug);
  return hint ? "/contact?service=" + hint : "/contact";
}
