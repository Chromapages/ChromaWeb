import Link from "next/link";
import {clientStatuses} from "@/lib/client-portal";

export const workspaceLink = "inline-flex min-h-11 max-w-full items-center font-semibold underline underline-offset-4 hover:no-underline";
export const workspaceHeading = "font-display text-3xl font-semibold text-balance wrap-anywhere";
export const workspacePageSize = 25;
const dateFormat = new Intl.DateTimeFormat("en-US", {dateStyle: "medium", timeZone: "UTC"});

export function RequestList({rows, path}: {
  rows: {id: string; title: string; reference: number; status: string; created_at: string}[];
  path: string;
}) {
  return (
    <ul className="divide-y divide-current/20 border-y border-current/20">
      {rows.map((row) => (
        <li key={row.id}>
          <Link className="grid gap-1 rounded-sm py-3 underline-offset-4 hover:underline" href={`${path}/${row.id}`}>
            <span className="font-semibold wrap-anywhere">{row.title}</span>
            <span className="text-sm tabular-nums">
              <span translate="no">CPR-{row.reference}</span> · {statusLabel(row.status)} · {dateFormat.format(new Date(row.created_at))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function statusLabel(status: string) {
  return clientStatuses[status as keyof typeof clientStatuses] ?? "Unknown status";
}

export function PageLinks({path, page, hasMore}: {path: string; page: number; hasMore: boolean}) {
  if (page === 1 && !hasMore) return null;
  const pageLink = (target: number) => `${path}${path.includes("?") ? "&" : "?"}page=${target}`;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center gap-x-4 text-sm">
      {page > 1 ? <Link className={workspaceLink} href={pageLink(page - 1)}>Previous page</Link> : null}
      <span>Page {page}</span>
      {hasMore && page < 9999 ? <Link className={workspaceLink} href={pageLink(page + 1)}>Next page</Link> : null}
    </nav>
  );
}

export function RequestThread({request, replies, children}: {
  request: {title: string; description: string; reference: number; status: string; created_at: string};
  replies: {id: string; body: string; sender: string; created_at: string}[];
  children?: React.ReactNode;
}) {
  return (
    <>
      <header className="grid gap-2">
        <h1 className={workspaceHeading}>{request.title}</h1>
        <p className="text-sm"><span translate="no">CPR-{request.reference}</span> · {statusLabel(request.status)} · {dateFormat.format(new Date(request.created_at))}</p>
      </header>
      <section aria-labelledby="request-details" className="grid gap-2 border-t border-current/20 pt-4">
        <h2 id="request-details" className="font-display text-lg font-semibold">Request details</h2>
        <p className="max-w-[70ch] whitespace-pre-wrap wrap-anywhere">{request.description}</p>
      </section>
      <section aria-labelledby="discussion" className="grid gap-3 border-t border-current/20 pt-4">
        <h2 id="discussion" className="font-display text-lg font-semibold">Replies</h2>
        {replies.length ? (
          <ol className="grid gap-4">
            {replies.map((reply) => (
              <li className="grid gap-1" key={reply.id}>
                <p className="text-sm font-semibold">{reply.sender === "studio" ? "ChromaPages" : "Client team"} · {dateFormat.format(new Date(reply.created_at))}</p>
                <p className="max-w-[70ch] whitespace-pre-wrap wrap-anywhere">{reply.body}</p>
              </li>
            ))}
          </ol>
        ) : <p>No replies on this page.</p>}
        {children}
      </section>
    </>
  );
}
