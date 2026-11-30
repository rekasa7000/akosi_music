"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2Icon,
  CircleIcon,
  Loader2Icon,
  MailIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import * as api from "@/lib/admin-api";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/dash/page-header";
import { EmptyState } from "@/components/dash/empty-state";
import { StatusStamp, FEEDBACK_TYPE_TONE } from "@/components/dash/status-stamp";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/plural";

type TypeFilter = "ALL" | api.FeedbackType;
type ResolvedFilter = "UNRESOLVED" | "RESOLVED" | "ALL";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function DeleteFeedbackButton({ item, onDeleted }: { item: api.Feedback; onDeleted: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.deleteFeedbackPermanently(item.id);
      setOpen(false);
      onDeleted(item.id);
    } catch (err) {
      setError(err instanceof api.AdminApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="shrink-0 text-akosi-muted-fg hover:text-akosi-accent-2">
          <Trash2Icon className="size-3.5" />
          <span className="sr-only">Delete permanently</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this submission permanently?</AlertDialogTitle>
          <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-akosi-accent-2">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={handleDelete}
            className="bg-akosi-accent-2! text-white! hover:bg-akosi-accent-2/90!"
          >
            {busy ? "Deleting…" : "Delete permanently"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function FeedbackRow({
  item,
  busy,
  onToggleResolved,
  onDeleted,
}: {
  item: api.Feedback;
  busy: boolean;
  onToggleResolved: (item: api.Feedback) => void;
  onDeleted: (id: string) => void;
}) {
  const resolved = item.resolvedAt != null;
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface px-4 py-4 sm:px-5",
        resolved && "opacity-75",
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusStamp tone={FEEDBACK_TYPE_TONE[item.type] ?? "muted"} rotate={false}>
              {item.type}
            </StatusStamp>
            {item.rating ? (
              <span className="inline-flex items-center gap-0.5 text-akosi-muted-fg">
                {Array.from({ length: 5 }, (_, i) => (
                  <StarIcon
                    key={i}
                    className={cn("size-3.5", i < item.rating! ? "fill-current text-akosi-accent-2" : "text-akosi-fg/15")}
                  />
                ))}
              </span>
            ) : null}
            <span className="text-xs text-akosi-muted-fg">{formatDate(item.createdAt)}</span>
          </div>
          <p className="mt-2 text-sm whitespace-pre-wrap text-akosi-fg">{item.message}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-akosi-muted-fg">
            {item.contactEmail ? (
              <span className="inline-flex items-center gap-1">
                <MailIcon className="size-3" />
                {item.contactEmail}
              </span>
            ) : null}
            {item.releaseTitle ? <span>Release: {item.releaseTitle}</span> : null}
            {item.trackTitle ? <span>Track: {item.trackTitle}</span> : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:pl-0">
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            className="text-akosi-muted-fg hover:text-akosi-fg"
            onClick={() => onToggleResolved(item)}
          >
            {busy ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : resolved ? (
              <CircleIcon className="size-3.5" />
            ) : (
              <CheckCircle2Icon className="size-3.5" />
            )}
            {resolved ? "Reopen" : "Resolve"}
          </Button>
          <DeleteFeedbackButton item={item} onDeleted={onDeleted} />
        </div>
      </div>
    </div>
  );
}

export default function FeedbackPage() {
  const [items, setItems] = useState<api.Feedback[] | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [resolvedFilter, setResolvedFilter] = useState<ResolvedFilter>("UNRESOLVED");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Same "adjusting state when a prop changes" pattern as the artists
  // list (react.dev/learn/you-might-not-need-an-effect) — clears the
  // stale list in the same render the filters change, instead of a
  // setState call inside the effect body.
  const [prevFilters, setPrevFilters] = useState({ typeFilter, resolvedFilter });
  if (prevFilters.typeFilter !== typeFilter || prevFilters.resolvedFilter !== resolvedFilter) {
    setPrevFilters({ typeFilter, resolvedFilter });
    setItems(null);
  }

  useEffect(() => {
    api
      .listFeedback({
        type: typeFilter === "ALL" ? undefined : typeFilter,
        resolved: resolvedFilter === "ALL" ? undefined : resolvedFilter === "RESOLVED",
      })
      .then(setItems);
  }, [typeFilter, resolvedFilter]);

  const unresolvedCount = useMemo(
    () => (resolvedFilter === "UNRESOLVED" ? items?.length ?? null : null),
    [items, resolvedFilter],
  );

  async function toggleResolved(item: api.Feedback) {
    setBusyId(item.id);
    try {
      const updated = await api.setFeedbackResolved(item.id, item.resolvedAt == null);
      setItems((prev) => {
        if (!prev) return prev;
        // Switching resolved state can move the row out of the current
        // filter (e.g. resolving while viewing "Unresolved") — drop it
        // from the list rather than show a stale state.
        const stillMatches =
          resolvedFilter === "ALL" || (resolvedFilter === "RESOLVED") === (updated.resolvedAt != null);
        if (!stillMatches) return prev.filter((i) => i.id !== item.id);
        return prev.map((i) => (i.id === item.id ? updated : i));
      });
    } finally {
      setBusyId(null);
    }
  }

  function handleDeleted(id: string) {
    setItems((prev) => prev?.filter((i) => i.id !== id) ?? prev);
  }

  return (
    <AdminShell>
      <div className="px-4 py-6 sm:px-8 sm:py-10">
        <PageHeader
          eyebrow="akosi admin"
          title="feedback"
          word="inbox"
          description="Error reports and feedback fans send from the tap-landing page."
          // Facts for the current filter: how many, split by type.
          meta={
            items
              ? [
                  plural(items.length, "note"),
                  plural(items.filter((i) => i.type === "ERROR").length, "error report"),
                  `${items.filter((i) => i.type === "FEEDBACK").length} feedback`,
                ]
              : undefined
          }
        />

        <div className="mt-6 mb-6 flex flex-wrap items-center gap-3">
          <div className="flex gap-2 text-sm">
            {(["UNRESOLVED", "RESOLVED", "ALL"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setResolvedFilter(f)}
                className={cn(
                  "min-h-11 rounded-full px-4 py-1.5 font-medium transition-colors",
                  resolvedFilter === f
                    ? "bg-akosi-accent-2/15 text-akosi-accent-2"
                    : "text-akosi-muted-fg hover:text-akosi-fg",
                )}
              >
                {f === "UNRESOLVED" ? "Unresolved" : f === "RESOLVED" ? "Resolved" : "All"}
              </button>
            ))}
          </div>
          <div className="flex gap-2 text-sm">
            {(["ALL", "ERROR", "FEEDBACK"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTypeFilter(f)}
                className={cn(
                  "min-h-11 rounded-full px-4 py-1.5 font-medium transition-colors",
                  typeFilter === f
                    ? "bg-akosi-accent/15 text-akosi-accent"
                    : "text-akosi-muted-fg hover:text-akosi-fg",
                )}
              >
                {f === "ALL" ? "All types" : f === "ERROR" ? "Errors" : "Feedback"}
              </button>
            ))}
          </div>
          {unresolvedCount != null ? (
            <Badge className="border-none bg-akosi-accent-2/15 text-akosi-accent-2">
              {unresolvedCount} unresolved
            </Badge>
          ) : null}
        </div>

        {items === null ? (
          <p className="text-sm text-akosi-muted-fg">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState
            title={resolvedFilter === "UNRESOLVED" ? "inbox zero" : "nothing here"}
            body={
              resolvedFilter === "UNRESOLVED"
                ? "No unresolved feedback or error reports right now."
                : "No submissions match these filters."
            }
            sweep="plum"
          />
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <FeedbackRow
                key={item.id}
                item={item}
                busy={busyId === item.id}
                onToggleResolved={toggleResolved}
                onDeleted={handleDeleted}
              />
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
