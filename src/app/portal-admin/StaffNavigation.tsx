import Image from "next/image";

const destinations = [
  {id: "inbox", label: "Inbox", href: "/portal-admin", icon: "M4 4h16l2 11v5H2v-5L4 4Zm-2 11h6l1 2h6l1-2h6"},
  {id: "projects", label: "Projects", href: "/portal-admin/clients", icon: "M3 7V5h6l2 2h10v13H3V7Z"},
  {id: "account", label: "Account", href: "/portal-admin/account", icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"},
] as const;

type Section = (typeof destinations)[number]["id"];

export function StaffNavigation({section, showClientProjects, onInbox}: {
  section: Section;
  showClientProjects: boolean;
  onInbox?: () => void;
}) {
  return (
    <nav aria-label="Staff workspace" className="staff-bottom-nav">
      <ul>
        {destinations.filter(({id}) => id !== "projects" || showClientProjects).map(({id, label, href, icon}) => {
          const content = <>
            <span className="staff-tab-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
                strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
            </span>
            {label}
          </>;
          const current = section === id ? "page" : undefined;
          return <li key={id}>
            {id === "inbox" && onInbox
              ? <button type="button" aria-current={current} onClick={onInbox}>{content}</button>
              : <a href={href} aria-current={current}>{content}</a>}
          </li>;
        })}
      </ul>
    </nav>
  );
}

export function StaffWorkspaceHeader({className = ""}: {className?: string}) {
  return <header className={`staff-workspace-header ${className}`}>
    <Image src="/brand/staff-sign-in-wordmark.webp" alt="ChromaPages" width={132} height={27} unoptimized />
    <span>Staff workspace</span>
  </header>;
}
