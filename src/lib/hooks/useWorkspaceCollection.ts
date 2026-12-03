"use client";

import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/providers/AppContext";

export function useWorkspaceCollection<T extends { id: string }>(collection: string) {
  const { activeWorkspace, notify } = useApp();
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/workspace-data/${collection}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, collection]);

  useEffect(() => {
    reload();
  }, [reload]);

  const createItem = useCallback(
    async (payload: Partial<T>): Promise<T | null> => {
      const res = await fetch(`/api/workspace-data/${collection}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to save item", "error");
        return null;
      }
      setItems((prev) => [data.item, ...prev]);
      notify("Saved", "success");
      return data.item;
    },
    [collection, notify]
  );

  const updateItem = useCallback(
    async (id: string, patch: Partial<T>): Promise<T | null> => {
      const res = await fetch(`/api/workspace-data/${collection}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch })
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to update item", "error");
        return null;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
      return data.item;
    },
    [collection, notify]
  );

  const deleteItem = useCallback(
    async (id: string): Promise<boolean> => {
      const res = await fetch(`/api/workspace-data/${collection}?id=${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
      if (!res.ok) {
        notify("Failed to delete item", "error");
        return false;
      }
      setItems((prev) => prev.filter((it) => it.id !== id));
      notify("Deleted", "info");
      return true;
    },
    [collection, notify]
  );

  return { items, setItems, loading, reload, createItem, updateItem, deleteItem };
}
