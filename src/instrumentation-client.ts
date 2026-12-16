// The initiating link may disappear when a compact menu closes.
export function onRouterTransitionStart(url: string, type: "push" | "replace" | "traverse") {
  window.dispatchEvent(new CustomEvent("cp:navigate", {detail: type === "traverse" ? null : url}));
}
