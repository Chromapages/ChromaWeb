"use client";

import React, {useEffect, useState} from "react";

import {PortalButton} from "@/components/portal/PortalButton";
import {PortalCard} from "@/components/portal/PortalCard";
import {PortalModal} from "@/components/portal/PortalModal";
import type {Invitation, Membership, Organization, UserRole} from "@/lib/portal/types";

type PendingInvitation = Omit<Invitation, "tokenHash" | "tokenPlain">;

export default function PortalTeamPage() {
  const [members, setMembers] = useState<Membership[]>([]);
  const [invitations, setInvitations] = useState<PendingInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [targetOrgId, setTargetOrgId] = useState("");
  const orgQuery = targetOrgId ? `?orgId=${encodeURIComponent(targetOrgId)}` : "";

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<UserRole>("client_member");
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteLink, setInviteLink] = useState("");

  useEffect(() => {
    let ignore = false;
    const loadOrganizations = async () => {
      try {
        const response = await fetch("/api/portal/organizations?all=true");
        const data = (await response.json()) as {organizations?: Organization[]};
        if (!ignore && data.organizations) setOrganizations(data.organizations);
      } catch {
        // The current workspace still works when the studio list is unavailable.
      }
    };
    void loadOrganizations();
    return () => {ignore = true;};
  }, []);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const [orgRes, invRes] = await Promise.all([
          fetch(`/api/portal/organizations${orgQuery}`),
          fetch(`/api/portal/invitations${orgQuery}`),
        ]);

        const orgData = (await orgRes.json()) as {members?: Membership[]};
        const invData = (await invRes.json()) as {invitations?: PendingInvitation[]};

        if (!ignore && orgData.members) setMembers(orgData.members);
        if (!ignore && invData.invitations) setInvitations(invData.invitations);
      } catch {
        // Fallback
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };
    void load();
    return () => {
      ignore = true;
    };
  }, [orgQuery]);

  const refreshTeamData = async () => {
    try {
      const [orgRes, invRes] = await Promise.all([
        fetch(`/api/portal/organizations${orgQuery}`),
        fetch(`/api/portal/invitations${orgQuery}`),
      ]);

      const orgData = (await orgRes.json()) as {members?: Membership[]};
      const invData = (await invRes.json()) as {invitations?: PendingInvitation[]};

      if (orgData.members) setMembers(orgData.members);
      if (invData.invitations) setInvitations(invData.invitations);
    } catch {
      // Fallback
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || isSendingInvite) return;

    setIsSendingInvite(true);
    setInviteError("");

    try {
      const res = await fetch("/api/portal/invitations", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email: inviteEmail.trim(), role: inviteRole, organizationId: targetOrgId || undefined}),
      });

      const data = (await res.json()) as {invitation?: {tokenPlain?: string}; error?: string};
      if (!res.ok || !data.invitation?.tokenPlain) {
        setInviteError(data.error || "Failed to create invitation.");
        return;
      }

      setInviteLink(new URL(`/invite/${data.invitation.tokenPlain}`, window.location.origin).href);
      setInviteEmail("");
      await refreshTeamData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      setInviteError(msg);
    } finally {
      setIsSendingInvite(false);
    }
  };

  const handleRevoke = async (invitationId: string) => {
    if (!confirm("Are you sure you want to revoke this invitation?")) return;

    try {
      const res = await fetch("/api/portal/invitations", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({action: "revoke", invitationId, organizationId: targetOrgId || undefined}),
      });
      if (!res.ok) throw new Error("Failed to revoke invitation.");
      await refreshTeamData();
    } catch {
      alert("Failed to revoke invitation.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Team & Access</h1>
          <p className="text-xs text-ink/65 mt-0.5">
            Manage client organization members, approvers, and pending access invitations.
          </p>
        </div>

        <PortalButton
          onClick={() => setIsInviteModalOpen(true)}
          size="sm"
          variant="primary"
        >
          <span>+</span>
          <span>Invite Member</span>
        </PortalButton>
      </div>
      {organizations.length > 0 ? (
        <label className="block text-xs font-semibold">
          Workspace
          <select
            className="ml-2 rounded-lg border border-ink/20 bg-white p-2"
            onChange={(event) => {
              setIsLoading(true);
              setMembers([]);
              setInvitations([]);
              setTargetOrgId(event.target.value);
            }}
            value={targetOrgId}
          >
            <option value="">Current workspace</option>
            {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
          </select>
        </label>
      ) : null}

      {isLoading ? (
        <div className="py-12 text-center text-xs text-ink/50">Loading team roster...</div>
      ) : (
        <div className="space-y-6">
          {/* Active Members Card */}
          <PortalCard title={`Active Members (${members.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-ink/10 text-ink/50 uppercase tracking-wider font-semibold">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/5">
                  {members.map((m) => (
                    <tr className="hover:bg-ink/[0.02]" key={m.id}>
                      <td className="py-3 pr-4 font-bold text-ink">{m.displayName}</td>
                      <td className="py-3 pr-4 text-ink/70 font-mono text-[11px]">{m.email}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            m.role === "client_owner"
                              ? "bg-teal/15 text-teal border border-teal/20"
                              : "bg-ink/5 text-ink/70 border border-ink/10"
                          }`}
                        >
                          {m.role === "client_owner" ? "Client Owner / Approver" : "Member"}
                        </span>
                      </td>
                      <td className="py-3 text-right text-ink/50">
                        {new Date(m.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PortalCard>

          {/* Pending Invitations Card */}
          <PortalCard
            subtitle="Single-use invitations expire after seven days."
            title={`Pending Invitations (${invitations.length})`}
          >
            {invitations.length === 0 ? (
              <p className="text-xs text-ink/50 italic py-2">No pending invitations.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-ink/10 text-ink/50 uppercase tracking-wider font-semibold">
                      <th className="py-2.5 pr-4">Invited Email</th>
                      <th className="py-2.5 pr-4">Intended Role</th>
                      <th className="py-2.5 pr-4">Expires</th>
                      <th className="py-2.5 pr-4">Invited By</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/5">
                    {invitations.map((inv) => (
                      <tr className="hover:bg-ink/[0.02]" key={inv.id}>
                        <td className="py-3 pr-4 font-mono text-[11px] font-bold text-ink">{inv.invitedEmail}</td>
                        <td className="py-3 pr-4 capitalize">{inv.role.replace("_", " ")}</td>
                        <td className="py-3 pr-4 text-ink/60">
                          {new Date(inv.expiresAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 pr-4 text-ink/60">{inv.createdByName}</td>
                        <td className="py-3 text-right">
                          <button
                            className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            onClick={() => handleRevoke(inv.id)}
                            type="button"
                          >
                            Revoke
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </PortalCard>
        </div>
      )}

      {/* Invite Member Modal */}
      <PortalModal
        description="Create a one-time link to share privately with the person you invite."
        isOpen={isInviteModalOpen}
        onClose={() => {
          setInviteLink("");
          setIsInviteModalOpen(false);
        }}
        title="Invite New Team Member"
      >
        {inviteLink ? (
          <div className="space-y-2">
            <label className="block text-xs font-semibold" htmlFor="private-invite-link">Private invitation link</label>
            <input
              className="w-full rounded-lg border border-ink/20 px-3 py-2 text-xs"
              id="private-invite-link"
              onFocus={(event) => event.currentTarget.select()}
              readOnly
              value={inviteLink}
            />
            <p className="text-xs text-ink/65">Copy this link now. It won’t be shown again.</p>
          </div>
        ) : <form className="space-y-4" onSubmit={handleSendInvite}>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1" htmlFor="invite-email">
              Colleague Email Address <span className="text-red-600">*</span>
            </label>
            <input
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-ink/20 bg-canvas text-ink placeholder:text-ink/40 focus:border-teal focus-visible:outline-hidden"
              id="invite-email"
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@yourcompany.com"
              required
              type="email"
              value={inviteEmail}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1" htmlFor="invite-role">
              Permissions Role
            </label>
            <select
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-ink/20 bg-canvas text-ink focus:border-teal focus-visible:outline-hidden"
              id="invite-role"
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
              value={inviteRole}
            >
              <option value="client_member">Client Member (Submit, discuss, track work)</option>
              <option value="client_owner">Client Owner / Approver (Can approve estimates & deliverables)</option>
            </select>
          </div>

          {inviteError ? (
            <p className="text-xs text-red-600 font-semibold">{inviteError}</p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-ink/10">
            <PortalButton
              disabled={isSendingInvite}
              onClick={() => setIsInviteModalOpen(false)}
              size="sm"
              variant="ghost"
            >
              Cancel
            </PortalButton>
            <PortalButton
              disabled={!inviteEmail.trim() || isSendingInvite}
              isLoading={isSendingInvite}
              size="sm"
              type="submit"
              variant="primary"
            >
              Create Invitation Link
            </PortalButton>
          </div>
        </form>}
      </PortalModal>
    </div>
  );
}
