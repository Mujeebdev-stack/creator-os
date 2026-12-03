"use client";

import React, { useEffect, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Download,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Tv,
  FolderKanban
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import { downloadBlobFile } from "@/lib/utils";
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Select,
  Tabs,
  Textarea
} from "@/components/ui/primitives";
import type {
  ChannelRecord,
  ClientRecord,
  CommentRecord,
  ContentItemRecord,
  ProjectRecord
} from "@/lib/types";

export default function ClientsPage() {
  const { activeWorkspace, user, setProjectContextHint, notify } = useApp();

  const clients = useWorkspaceCollection<ClientRecord>("clients");
  const channels = useWorkspaceCollection<ChannelRecord>("channels");
  const projects = useWorkspaceCollection<ProjectRecord>("projects");
  const contentItems = useWorkspaceCollection<ContentItemRecord>("content_items");
  const comments = useWorkspaceCollection<CommentRecord>("comments");

  const [tab, setTab] = useState("clients");
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [selectedItemId, setSelectedItemId] = useState<string>("");

  const [clientForm, setClientForm] = useState({
    name: "",
    company: "",
    contact_email: "",
    status: "active" as ClientRecord["status"],
    reporting_notes: ""
  });

  const [projectForm, setProjectForm] = useState({
    title: "",
    client_id: "",
    channel_id: "",
    due_date: ""
  });

  const [itemForm, setItemForm] = useState({
    title: "",
    project_id: "",
    content_type: "long_form" as ContentItemRecord["content_type"],
    due_date: ""
  });

  const [commentBody, setCommentBody] = useState("");

  useEffect(() => {
    setProjectContextHint("Agency Clients, Approvals & Reporting");
  }, [setProjectContextHint]);

  const activeClient =
    clients.items.find((c) => c.id === selectedClientId) || clients.items[0] || null;

  const canApprove =
    activeWorkspace?.role === "owner" ||
    activeWorkspace?.role === "admin" ||
    activeWorkspace?.role === "manager";

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.name.trim()) return;
    const created = await clients.createItem(clientForm);
    if (created) {
      setSelectedClientId(created.id);
      setClientForm({ name: "", company: "", contact_email: "", status: "active", reporting_notes: "" });
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.title.trim()) return;
    await projects.createItem({
      title: projectForm.title,
      client_id: projectForm.client_id || activeClient?.id || null,
      channel_id: projectForm.channel_id || null,
      status: "active",
      due_date: projectForm.due_date || null
    });
    setProjectForm({ title: "", client_id: "", channel_id: "", due_date: "" });
  };

  const handleCreateContentItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.title.trim()) return;
    const proj = projects.items.find((p) => p.id === itemForm.project_id);
    const created = await contentItems.createItem({
      title: itemForm.title,
      project_id: itemForm.project_id || null,
      client_id: proj?.client_id || activeClient?.id || null,
      channel_id: proj?.channel_id || null,
      content_type: itemForm.content_type,
      pipeline_stage: "ideas",
      approval_status: "draft",
      due_date: itemForm.due_date || null
    });
    if (created) {
      setSelectedItemId(created.id);
      setItemForm({ title: "", project_id: "", content_type: "long_form", due_date: "" });
    }
  };

  const handleApprovalChange = async (
    item: ContentItemRecord,
    nextStatus: ContentItemRecord["approval_status"]
  ) => {
    if ((nextStatus === "approved" || nextStatus === "changes_requested") && !canApprove) {
      notify("Only Owner, Admin, or Manager roles can approve or request changes", "error");
      return;
    }
    await contentItems.updateItem(item.id, {
      approval_status: nextStatus,
      approved_by: nextStatus === "approved" ? user?.id || null : null,
      approved_at: nextStatus === "approved" ? new Date().toISOString() : null
    });
    notify(`Deliverable status updated to ${nextStatus.replace("_", " ")}`, "success");
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || !commentBody.trim() || !user) return;
    await comments.createItem({
      resource_type: "content_item",
      resource_id: selectedItemId,
      author_id: user.id,
      body: commentBody.trim()
    });
    setCommentBody("");
  };

  const exportClientReport = (client: ClientRecord) => {
    const clientChannels = channels.items.filter((c) => c.client_id === client.id);
    const clientProjects = projects.items.filter((p) => p.client_id === client.id);
    const clientItems = contentItems.items.filter((i) => i.client_id === client.id);
    const approved = clientItems.filter((i) => i.approval_status === "approved").length;
    const pending = clientItems.filter((i) => i.approval_status === "pending_approval").length;

    const md = [
      `# Client Production Report — ${client.name}`,
      `Company: ${client.company || "—"}`,
      `Contact: ${client.contact_email || "—"}`,
      `Status: ${client.status}`,
      `Generated: ${new Date().toISOString()}`,
      ``,
      `## Assigned Channels (${clientChannels.length})`,
      ...clientChannels.map((c) => `- ${c.name} (${c.niche || "General"}) — ${c.status}`),
      ``,
      `## Active Projects (${clientProjects.length})`,
      ...clientProjects.map((p) => `- ${p.title} (${p.status})`),
      ``,
      `## Deliverables Summary`,
      `- Total Content Items: ${clientItems.length}`,
      `- Approved: ${approved}`,
      `- Pending Approval: ${pending}`,
      ``,
      `## Deliverables Detail`,
      ...clientItems.map(
        (i) => `- [${i.approval_status}] ${i.title} (${i.content_type}, stage: ${i.pipeline_stage})`
      ),
      ``,
      `## Reporting Notes`,
      client.reporting_notes || "None"
    ].join("\n");

    downloadBlobFile(
      `${client.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report.md`,
      md,
      "text/markdown"
    );
    notify("Client Markdown report downloaded", "success");
  };

  const selectedItem =
    contentItems.items.find((i) => i.id === selectedItemId) || contentItems.items[0] || null;
  const itemComments = selectedItem
    ? comments.items.filter(
        (c) => c.resource_type === "content_item" && c.resource_id === selectedItem.id
      )
    : [];

  return (
    <AppShell
      title="Agency Clients, Approvals & Reporting"
      description="Manage client accounts, map multiple YouTube channels per client, run Manager/Admin approval workflows, and export client reports."
    >
      <div className="space-y-5">
        {activeWorkspace?.workspace_type !== "agency" && (
          <AlertBanner
            tone="info"
            title="Creator Workspace Active"
            message="You can still organize projects and deliverables here, or switch/create an Agency Workspace from the sidebar for multi-client team operations."
          />
        )}

        <Tabs
          active={tab}
          onChange={setTab}
          items={[
            { id: "clients", label: "Clients & Channels", count: clients.items.length },
            { id: "approvals", label: "Projects, Deliverables & Approvals", count: contentItems.items.length },
            { id: "reports", label: "Client Reporting" }
          ]}
        />

        {tab === "clients" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <Briefcase className="h-4 w-4 text-[#B8A0FF]" /> Add Agency Client
              </h2>
              <form onSubmit={handleCreateClient} className="space-y-2.5 text-xs">
                <div>
                  <Label>Client Name</Label>
                  <Input
                    required
                    value={clientForm.name}
                    onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                    placeholder="Northstar Media Group"
                  />
                </div>
                <div>
                  <Label>Company / Brand</Label>
                  <Input
                    value={clientForm.company}
                    onChange={(e) => setClientForm({ ...clientForm, company: e.target.value })}
                    placeholder="Northstar LLC"
                  />
                </div>
                <div>
                  <Label>Contact Email</Label>
                  <Input
                    type="email"
                    value={clientForm.contact_email}
                    onChange={(e) => setClientForm({ ...clientForm, contact_email: e.target.value })}
                    placeholder="ops@northstar.io"
                  />
                </div>
                <div>
                  <Label>Reporting Notes</Label>
                  <Textarea
                    value={clientForm.reporting_notes}
                    onChange={(e) => setClientForm({ ...clientForm, reporting_notes: e.target.value })}
                    placeholder="Weekly Tuesday review call, 2 long-form + 4 Shorts per week..."
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Plus className="h-3.5 w-3.5" /> Create Client
                </Button>
              </form>
            </Card>

            <div className="space-y-4 lg:col-span-8">
              {clients.items.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No Agency Clients Yet"
                  description="Add a client on the left to assign YouTube channels, manage production deliverables, and export client reports."
                />
              ) : (
                clients.items.map((cl) => {
                  const linkedChannels = channels.items.filter((ch) => ch.client_id === cl.id);
                  return (
                    <Card key={cl.id} className="space-y-3 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold">{cl.name}</h3>
                            <Badge variant="mint">{cl.status}</Badge>
                          </div>
                          <p className="text-[var(--text-secondary)]">
                            {cl.company || "Independent"} • {cl.contact_email || "No email"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="outline" onClick={() => exportClientReport(cl)}>
                            <Download className="h-3.5 w-3.5" /> Export Report
                          </Button>
                          <button
                            type="button"
                            onClick={() => clients.deleteItem(cl.id)}
                            className="text-[var(--text-secondary)] hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-semibold">
                            <Tv className="h-3.5 w-3.5 text-[#73D7C1]" /> Assigned Channels ({linkedChannels.length})
                          </span>
                          <Select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) {
                                channels.updateItem(e.target.value, { client_id: cl.id });
                              }
                            }}
                            className="h-7 w-48 text-[11px]"
                          >
                            <option value="">+ Assign channel to client...</option>
                            {channels.items
                              .filter((ch) => ch.client_id !== cl.id)
                              .map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {ch.name}
                                </option>
                              ))}
                          </Select>
                        </div>
                        {linkedChannels.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {linkedChannels.map((ch) => (
                              <Badge key={ch.id} variant="accent">
                                {ch.name}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === "approvals" && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <Card>
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <FolderKanban className="h-4 w-4 text-[#B8A0FF]" /> New Client Project
                </h2>
                <form onSubmit={handleCreateProject} className="space-y-2 text-xs">
                  <Input
                    required
                    placeholder="Project title (e.g., Q4 Aviation Series)"
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  />
                  <Select
                    value={projectForm.client_id}
                    onChange={(e) => setProjectForm({ ...projectForm, client_id: e.target.value })}
                  >
                    <option value="">Optional client</option>
                    {clients.items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={projectForm.channel_id}
                    onChange={(e) => setProjectForm({ ...projectForm, channel_id: e.target.value })}
                  >
                    <option value="">Optional channel</option>
                    {channels.items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                  <Button type="submit" size="sm" className="w-full">
                    Create Project
                  </Button>
                </form>
              </Card>

              <Card>
                <h2 className="mb-3 text-sm font-semibold">Add Deliverable for Approval</h2>
                <form onSubmit={handleCreateContentItem} className="space-y-2 text-xs">
                  <Input
                    required
                    placeholder="Deliverable title..."
                    value={itemForm.title}
                    onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
                  />
                  <Select
                    value={itemForm.project_id}
                    onChange={(e) => setItemForm({ ...itemForm, project_id: e.target.value })}
                  >
                    <option value="">Optional project</option>
                    {projects.items.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={itemForm.content_type}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        content_type: e.target.value as ContentItemRecord["content_type"]
                      })
                    }
                  >
                    <option value="long_form">Long-Form Video</option>
                    <option value="shorts">YouTube Shorts</option>
                    <option value="community_post">Community Post</option>
                  </Select>
                  <Button type="submit" size="sm" variant="secondary" className="w-full">
                    Add Content Item
                  </Button>
                </form>
              </Card>
            </div>

            <div className="space-y-4 lg:col-span-8">
              <Card className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Approval Queue</h2>
                  <Badge variant="neutral">
                    Your Role: {activeWorkspace?.role} ({canApprove ? "Can Approve" : "Submit Only"})
                  </Badge>
                </div>
                {contentItems.items.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    No deliverables created yet. Add one on the left to start review & approval workflows.
                  </p>
                ) : (
                  contentItems.items.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      className={`cursor-pointer rounded-md border p-3 text-xs space-y-2 ${
                        selectedItem?.id === item.id
                          ? "border-[#B8A0FF]/50 bg-[#B8A0FF]/8"
                          : "border-[var(--border-color)] bg-[var(--bg-secondary)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold">{item.title}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {item.content_type} • Stage: {item.pipeline_stage}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={
                              item.approval_status === "approved"
                                ? "mint"
                                : item.approval_status === "pending_approval"
                                ? "warn"
                                : item.approval_status === "changes_requested"
                                ? "danger"
                                : "neutral"
                            }
                          >
                            {item.approval_status.replace("_", " ")}
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApprovalChange(item, "pending_approval");
                            }}
                          >
                            Submit
                          </Button>
                          {canApprove && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApprovalChange(item, "approved");
                                }}
                              >
                                <CheckCircle2 className="h-3 w-3" /> Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApprovalChange(item, "changes_requested");
                                }}
                              >
                                Request Changes
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </Card>

              {selectedItem && (
                <Card className="space-y-3 text-xs">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                    <MessageSquare className="h-4 w-4 text-[#73D7C1]" /> Review Comments — {selectedItem.title}
                  </h3>
                  <div className="max-h-48 space-y-2 overflow-y-auto">
                    {itemComments.length === 0 ? (
                      <p className="text-[var(--text-secondary)]">No comments yet.</p>
                    ) : (
                      itemComments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2"
                        >
                          <p>{c.body}</p>
                          <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                            {new Date(c.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <Input
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Leave review feedback or timestamp notes..."
                    />
                    <Button type="submit" size="sm">
                      <Send className="h-3.5 w-3.5" /> Post
                    </Button>
                  </form>
                </Card>
              )}
            </div>
          </div>
        )}

        {tab === "reports" && (
          <div className="grid gap-4 md:grid-cols-2">
            {clients.items.map((cl) => {
              const chCount = channels.items.filter((c) => c.client_id === cl.id).length;
              const projCount = projects.items.filter((p) => p.client_id === cl.id).length;
              const approvedCount = contentItems.items.filter(
                (i) => i.client_id === cl.id && i.approval_status === "approved"
              ).length;
              return (
                <Card key={cl.id} className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{cl.name}</h3>
                    <Button size="sm" onClick={() => exportClientReport(cl)}>
                      <Download className="h-3.5 w-3.5" /> Download Report (.md)
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded bg-[var(--bg-secondary)] p-2">
                      <p className="text-[10px] text-[var(--text-secondary)]">Channels</p>
                      <p className="text-base font-semibold">{chCount}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-secondary)] p-2">
                      <p className="text-[10px] text-[var(--text-secondary)]">Projects</p>
                      <p className="text-base font-semibold">{projCount}</p>
                    </div>
                    <div className="rounded bg-[var(--bg-secondary)] p-2">
                      <p className="text-[10px] text-[var(--text-secondary)]">Approved</p>
                      <p className="text-base font-semibold text-[#73D7C1]">{approvedCount}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
            {clients.items.length === 0 && (
              <EmptyState
                icon={Download}
                title="No Client Reports Available"
                description="Add clients under Clients & Channels to generate client status reports."
              />
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
