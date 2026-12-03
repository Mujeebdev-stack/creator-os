"use client";

import React, { useEffect, useState } from "react";
import { FolderOpen, Upload, Search, Trash2, Tag } from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { useApp } from "@/components/providers/AppContext";
import { useWorkspaceCollection } from "@/lib/hooks/useWorkspaceCollection";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Select
} from "@/components/ui/primitives";
import type { AssetRecord } from "@/lib/types";

const ASSET_TYPES: AssetRecord["asset_type"][] = [
  "image",
  "audio",
  "video",
  "document",
  "prompt",
  "template",
  "brand"
];

export default function AssetsPage() {
  const { setProjectContextHint, notify } = useApp();
  const assets = useWorkspaceCollection<AssetRecord>("assets");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [form, setForm] = useState({
    name: "",
    asset_type: "image" as AssetRecord["asset_type"],
    folder: "General",
    tags: "",
    source_attribution: "",
    license_info: "Royalty-free / Owned",
    file_url: ""
  });

  useEffect(() => {
    setProjectContextHint("Assets Library");
  }, [setProjectContextHint]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4_000_000) {
      notify("File exceeds 4MB browser upload limit (configure Supabase Storage for large videos)", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      await assets.createItem({
        name: form.name || file.name,
        asset_type: file.type.startsWith("image/")
          ? "image"
          : file.type.startsWith("audio/")
          ? "audio"
          : file.type.startsWith("video/")
          ? "video"
          : "document",
        folder: form.folder,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        file_url: String(reader.result),
        mime_type: file.type,
        file_size_bytes: file.size,
        source_attribution: form.source_attribution,
        license_info: form.license_info
      });
    };
    reader.readAsDataURL(file);
  };

  const handleCreateReferenceAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await assets.createItem({
      name: form.name,
      asset_type: form.asset_type,
      folder: form.folder,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      file_url: form.file_url || null,
      source_attribution: form.source_attribution,
      license_info: form.license_info
    });
    setForm((p) => ({ ...p, name: "", file_url: "", tags: "" }));
  };

  const filtered = assets.items.filter((a) => {
    const matchesType = typeFilter === "all" || a.asset_type === typeFilter;
    const q = search.toLowerCase();
    const matchesQ =
      a.name.toLowerCase().includes(q) ||
      a.folder.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q));
    return matchesType && matchesQ;
  });

  return (
    <AppShell
      title="Assets Library"
      description="Centralized images, audio, videos, documents, prompts, templates, and brand assets with license attribution and folder tags."
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="space-y-3 lg:col-span-4">
          <h2 className="text-sm font-semibold">Add or Upload Asset</h2>
          <form onSubmit={handleCreateReferenceAsset} className="space-y-2.5 text-xs">
            <div>
              <Label>Asset Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Channel Brand Lower-Third Pack"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Type</Label>
                <Select
                  value={form.asset_type}
                  onChange={(e) =>
                    setForm({ ...form, asset_type: e.target.value as AssetRecord["asset_type"] })
                  }
                >
                  {ASSET_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Folder</Label>
                <Input
                  value={form.folder}
                  onChange={(e) => setForm({ ...form, folder: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Tags (comma-separated)</Label>
              <Input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="b-roll, maritime, archival"
              />
            </div>
            <div>
              <Label>Source Attribution & License Info</Label>
              <Input
                value={form.license_info}
                onChange={(e) => setForm({ ...form, license_info: e.target.value })}
                placeholder="Pexels License / Public Domain / Custom"
              />
            </div>
            <div>
              <Label>External URL (Optional)</Label>
              <Input
                value={form.file_url}
                onChange={(e) => setForm({ ...form, file_url: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" size="sm">
                Save Asset Record
              </Button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs hover:border-[#B8A0FF]/50">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload File (≤4MB)</span>
                <input type="file" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-8">
          <Card className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, folder, or tag..."
                className="pl-8"
              />
            </div>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-40"
            >
              <option value="all">All Asset Types</option>
              {ASSET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Card>

          {filtered.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title="No Assets Found"
              description="Upload brand visuals, audio cues, documents, or licensed stock references to build your studio library."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((a) => (
                <Card key={a.id} className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold">{a.name}</h3>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Folder: {a.folder} • License: {a.license_info || "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="accent">{a.asset_type}</Badge>
                      <button
                        type="button"
                        onClick={() => assets.deleteItem(a.id)}
                        className="text-[var(--text-secondary)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {a.file_url && a.asset_type === "image" && (
                    <img
                      src={a.file_url}
                      alt={a.name}
                      className="h-32 w-full rounded object-cover border border-[var(--border-color)]"
                    />
                  )}
                  {a.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {a.tags.map((t) => (
                        <Badge key={t} variant="neutral">
                          <Tag className="h-2.5 w-2.5" /> {t}
                        </Badge>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
