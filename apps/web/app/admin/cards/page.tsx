"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  CreditCardIcon,
  Loader2Icon,
  SearchIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react";
import * as api from "@/lib/admin-api";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageHeader } from "@/components/dash/page-header";
import { HeroStatRow, HeroStatTile } from "@/components/dash/hero-stat-tile";
import { StatusStamp, CARD_STATUS_TONE } from "@/components/dash/status-stamp";
import { EmptyState } from "@/components/dash/empty-state";
import { NewCardDialog } from "@/components/admin/catalog/new-card-dialog";
import { BulkCreateCardsDialog } from "@/components/admin/catalog/bulk-create-cards-dialog";
import { MarkCardSoldDialog } from "@/components/admin/catalog/mark-card-sold-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Crest, INK, RunMeter, RunSlip, Seal, suiteFor } from "@/components/kazari";
import { SWEEPS } from "@/lib/foil-sweeps";
import { cn } from "@/lib/utils";
import { plural } from "@/lib/plural";

const GROUP_BY_LABELS: Record<api.CardGroupBy, string> = {
  artist: "Artist",
  release: "Album",
  track: "Track",
  status: "Status",
  edition: "Edition",
};

const PAGE_SIZE = 50;

type GroupState = {
  cards: api.Card[];
  nextCursor: string | null;
  loading: boolean;
  loadingMore: boolean;
};

function DeleteCardPermanentlyButton({ card, onDeleted }: { card: api.Card; onDeleted: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.deleteCardPermanently(card.id);
      setOpen(false);
      onDeleted(card.id);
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
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 text-akosi-muted-fg hover:text-akosi-accent-2"
        >
          <Trash2Icon className="size-3.5" />
          <span className="sr-only">Delete permanently</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this card permanently?</AlertDialogTitle>
          <AlertDialogDescription>
            This deletes code &quot;{card.uid}&quot; and its play/ownership history. This cannot be undone.
          </AlertDialogDescription>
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

function CardRow({
  card,
  busy,
  onToggleRevoke,
  onSoldUpdated,
  onDeleted,
}: {
  card: api.Card;
  busy: boolean;
  onToggleRevoke: (card: api.Card) => void;
  onSoldUpdated: (card: api.Card) => void;
  onDeleted: (id: string) => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface px-4 py-4 sm:px-5">
      {/* Stacks on mobile; one row from sm up. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
          <Crest name={card.artistName} artistId={card.artistId} size={40} label={false} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate font-mono text-base font-semibold">{card.uid}</p>
              {card.status === "CLAIMED" ? (
                <Seal label="claimed" rotate={false} />
              ) : (
                <StatusStamp tone={CARD_STATUS_TONE[card.status] ?? "muted"} rotate={false}>
                  {card.status}
                </StatusStamp>
              )}
            </div>
            <p className="truncate text-sm text-akosi-muted-fg">
              {card.trackTitle} — {card.releaseTitle} ({card.artistName})
            </p>
            {card.ownerEmail ? (
              <p className="truncate text-xs text-akosi-muted-fg">Sold to {card.ownerEmail}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pl-13 sm:shrink-0 sm:pl-0">
          {card.editionLabel ? (
            <Badge variant="outline" className="shrink-0 border-akosi-fg/15 text-akosi-muted-fg">
              {card.editionLabel}
            </Badge>
          ) : null}
          <span className="shrink-0 text-sm tabular-nums text-akosi-muted-fg">
            {card.playCount} play{card.playCount === 1 ? "" : "s"}
          </span>
          {card.status !== "REVOKED" ? <MarkCardSoldDialog card={card} onUpdated={onSoldUpdated} /> : null}
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            className="shrink-0 text-akosi-muted-fg hover:text-akosi-fg"
            onClick={() => onToggleRevoke(card)}
          >
            {card.status === "REVOKED" ? "Restore" : "Revoke"}
          </Button>
          {card.status === "REVOKED" ? <DeleteCardPermanentlyButton card={card} onDeleted={onDeleted} /> : null}
        </div>
      </div>
    </div>
  );
}

// The ledger view from sm up: a flat semantic table — ke surface, no
// foil, stamps un-tilted. Phones get the stacked CardRow instead.
function CardLedger({
  cards,
  busyId,
  onToggleRevoke,
  onSoldUpdated,
  onDeleted,
}: {
  cards: api.Card[];
  busyId: string | null;
  onToggleRevoke: (card: api.Card) => void;
  onSoldUpdated: (card: api.Card) => void;
  onDeleted: (id: string) => void;
}) {
  return (
    <>
      <div className="relative hidden overflow-x-auto rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface sm:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Cards in this group</caption>
          <thead>
            <tr className="border-b-2 border-akosi-fg/10 text-xs tracking-wide text-akosi-muted-fg uppercase">
              <th scope="col" className="py-3 pr-3 pl-4 font-semibold">Code</th>
              <th scope="col" className="px-3 py-3 font-semibold">Status</th>
              <th scope="col" className="px-3 py-3 font-semibold">Unlocks</th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">Plays</th>
              <th scope="col" className="py-3 pr-4 pl-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {cards.map((card) => (
              <tr key={card.id} className={cn("border-b border-akosi-fg/10 last:border-b-0", card.status === "REVOKED" && "text-akosi-muted-fg")}>
                <th scope="row" className="py-2.5 pr-3 pl-4 font-medium">
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Crest name={card.artistName} artistId={card.artistId} size={24} label={false} />
                    <span className="font-mono tracking-wider">{card.uid}</span>
                  </span>
                </th>
                <td className="px-3 py-2.5">
                  {card.status === "CLAIMED" ? (
                    <Seal label="claimed" rotate={false} />
                  ) : (
                    <StatusStamp tone={CARD_STATUS_TONE[card.status] ?? "muted"} rotate={false}>
                      {card.status}
                    </StatusStamp>
                  )}
                </td>
                <td className="w-full max-w-0 px-3 py-2.5">
                  <p className="truncate">
                    {card.trackTitle} — {card.releaseTitle}
                    {card.editionLabel ? <span className="text-akosi-muted-fg"> · {card.editionLabel}</span> : null}
                  </p>
                  {card.ownerEmail ? (
                    <p className="truncate text-xs text-akosi-muted-fg">Sold to {card.ownerEmail}</p>
                  ) : null}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{card.playCount}</td>
                <td className="py-1.5 pr-3 pl-3">
                  <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                    {card.status !== "REVOKED" ? <MarkCardSoldDialog card={card} onUpdated={onSoldUpdated} /> : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === card.id}
                      className="shrink-0 text-akosi-muted-fg hover:text-akosi-fg"
                      onClick={() => onToggleRevoke(card)}
                    >
                      {card.status === "REVOKED" ? "Restore" : "Revoke"}
                    </Button>
                    {card.status === "REVOKED" ? <DeleteCardPermanentlyButton card={card} onDeleted={onDeleted} /> : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 sm:hidden">
        {cards.map((card) => (
          <CardRow
            key={card.id}
            card={card}
            busy={busyId === card.id}
            onToggleRevoke={onToggleRevoke}
            onSoldUpdated={onSoldUpdated}
            onDeleted={onDeleted}
          />
        ))}
      </div>
    </>
  );
}

// The Runs view. A run (one track + edition) is typically ~100 cards and
// there are many runs, so slips are kept for the few latest pressings —
// the hare strip — and every run is listed in a dense ke table under its
// artist. Individual cards live in the ledger; "Open" jumps there.
function RunSliver({ artistId }: { artistId: string }) {
  const suite = suiteFor(artistId);
  return (
    <span
      aria-hidden="true"
      className="relative flex h-12 w-4 shrink-0 justify-center overflow-hidden rounded-[3px]"
      style={{ background: SWEEPS[suite.sweep] }}
    >
      <span className={cn("my-1.5 w-1.5", INK[suite.tone].fill)} />
    </span>
  );
}

function RunOwnership({ run }: { run: api.CardRun }) {
  return run.claimedCount > 0 ? (
    <Seal label={`${run.claimedCount}/${run.count}`} rotate={false} />
  ) : (
    <StatusStamp tone={run.revokedCount === run.count ? "muted" : "accent-2"} rotate={false}>
      {run.revokedCount === run.count ? "revoked" : `0/${run.count}`}
    </StatusStamp>
  );
}

function RunsBoard({ runs, onOpen }: { runs: api.CardRun[]; onOpen: (run: api.CardRun) => void }) {
  const latest = [...runs].sort((a, b) => b.lastProvisionedAt.localeCompare(a.lastProvisionedAt)).slice(0, 6);
  const byArtist = new Map<string, api.CardRun[]>();
  for (const run of runs) byArtist.set(run.artistId, [...(byArtist.get(run.artistId) ?? []), run]);
  const runKey = (run: api.CardRun) => `${run.trackId}:${run.editionLabel ?? ""}`;

  return (
    <div className="space-y-10">
      <section aria-labelledby="latest-pressings">
        <h2 id="latest-pressings" className="mb-5 font-display text-xl font-bold tracking-tight lowercase">
          latest pressings
        </h2>
        <div className="-mx-4 flex snap-x snap-mandatory gap-8 overflow-x-auto px-4 pt-2 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {latest.map((run, i) => (
            <div key={runKey(run)} className="w-32 shrink-0 snap-start sm:w-auto">
              <RunSlip run={run} tilt={[-1.5, 1, 0, 1.5, -1, 0.5][i]} onClick={() => onOpen(run)} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="all-runs">
        <h2 id="all-runs" className="mb-4 font-display text-xl font-bold tracking-tight lowercase">
          all runs
        </h2>
        <div className="relative overflow-hidden rounded-2xl border-2 border-akosi-fg/15 bg-akosi-surface">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Every run, grouped by artist</caption>
            <thead className="hidden sm:table-header-group">
              <tr className="border-b-2 border-akosi-fg/10 text-xs tracking-wide text-akosi-muted-fg uppercase">
                <th scope="col" className="py-3 pr-3 pl-4 font-semibold">Run</th>
                <th scope="col" className="hidden px-3 py-3 font-semibold md:table-cell">Edition</th>
                <th scope="col" className="px-3 py-3 font-semibold">Owners</th>
                <th scope="col" className="hidden w-56 px-3 py-3 font-semibold lg:table-cell">Ownership</th>
                <th scope="col" className="hidden py-3 pr-4 pl-3 sm:table-cell">
                  <span className="sr-only">Open in ledger</span>
                </th>
              </tr>
            </thead>
            {[...byArtist.values()].map((artistRuns) => {
              const first = artistRuns[0];
              const total = artistRuns.reduce((n, r) => n + r.count, 0);
              const claimed = artistRuns.reduce((n, r) => n + r.claimedCount, 0);
              return (
                <tbody key={first.artistId} className="border-b-2 border-akosi-fg/10 last:border-b-0">
                  <tr className="bg-akosi-bg/60">
                    <th scope="colgroup" colSpan={5} className="py-2 pr-4 pl-4 text-left font-normal">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <Crest name={first.artistName} artistId={first.artistId} size={24} label={false} />
                        <span className="font-display font-bold">{first.artistName}</span>
                        <span className="text-xs text-akosi-muted-fg tabular-nums">
                          {plural(artistRuns.length, "run")} · {plural(total, "card")} · {claimed} claimed
                        </span>
                      </span>
                    </th>
                  </tr>
                  {artistRuns.map((run) => (
                    <tr key={runKey(run)} className="border-t border-akosi-fg/10">
                      <th scope="row" className="py-2 pr-3 pl-4 font-normal">
                        <span className="flex min-w-0 items-center gap-3">
                          <RunSliver artistId={run.artistId} />
                          <span className="min-w-0">
                            {/* Phones drop the Open column; the title opens the run instead. */}
                            <button
                              type="button"
                              onClick={() => onOpen(run)}
                              className="-my-3 block max-w-full truncate py-3 text-left font-medium text-akosi-accent-2 underline-offset-4 hover:underline sm:hidden"
                            >
                              {run.trackTitle}
                            </button>
                            <span className="hidden truncate font-medium sm:block">{run.trackTitle}</span>
                            <span className="block truncate text-xs text-akosi-muted-fg">
                              {run.releaseTitle}
                              <span className="md:hidden"> · {run.editionLabel ?? "Standard edition"}</span>
                            </span>
                          </span>
                        </span>
                      </th>
                      <td className="hidden px-3 py-2 text-akosi-muted-fg md:table-cell">
                        {run.editionLabel ?? "Standard edition"}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                        <RunOwnership run={run} />
                      </td>
                      <td className="hidden px-3 py-2 lg:table-cell">
                        <RunMeter count={run.count} claimedCount={run.claimedCount} revokedCount={run.revokedCount} />
                      </td>
                      <td className="hidden py-2 pr-3 pl-3 text-right sm:table-cell">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-9 shrink-0 text-akosi-accent-2 hover:text-akosi-fg"
                          onClick={() => onOpen(run)}
                          aria-label={`Open ${run.trackTitle}, ${run.editionLabel ?? "Standard edition"} in the ledger`}
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
      </section>
    </div>
  );
}

export default function CardsPage() {
  const [stats, setStats] = useState<api.CardStats | null>(null);
  const [tracks, setTracks] = useState<api.TrackPickerEntry[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<api.CardGroupBy>("artist");
  // Runs show each pressing as one pile of slips (a run is ~100 cards);
  // the ledger is the flat, paginated list of individual cards.
  const [view, setView] = useState<"runs" | "ledger">("runs");
  const [runs, setRuns] = useState<api.CardRun[] | null>(null);
  // A run picked on the board, opened in the ledger once its track
  // group has loaded.
  const pendingOpenRef = useRef<string | null>(null);

  const [groups, setGroups] = useState<api.CardGroupSummary[] | null>(null);
  const [expanded, setExpanded] = useState<Map<string, GroupState>>(new Map());

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.getCardStats().then(setStats);
    api.listAllTracks().then(setTracks);
  }, []);

  // Debounce the search box — grouping is a live backend query, not a
  // client-side filter, so firing one per keystroke would hammer the
  // API as the admin types.
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    api.listCardRuns({ search: search || undefined }).then((result) => {
      if (!cancelled) setRuns(result);
    });
    return () => {
      cancelled = true;
    };
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    api.listCardGroups({ groupBy, search: search || undefined }).then((result) => {
      if (cancelled) return;
      setGroups(result);
      setExpanded(new Map());
      // A run picked on the Runs board: open its track group now that
      // the track grouping has loaded.
      const pending = pendingOpenRef.current;
      if (pending && result.some((g) => g.key === pending)) {
        pendingOpenRef.current = null;
        void toggleGroup(pending);
      }
    });
    return () => {
      cancelled = true;
    };
    // toggleGroup is recreated every render; groupBy/search drive this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupBy, search]);

  function openRun(run: api.CardRun) {
    setView("ledger");
    if (groupBy === "track") {
      if (!expanded.has(run.trackId)) void toggleGroup(run.trackId);
    } else {
      pendingOpenRef.current = run.trackId;
      setGroupBy("track");
    }
  }

  async function fetchGroupPage(key: string, cursor?: string) {
    return api.listCards({ groupBy, groupKey: key, search: search || undefined, cursor, limit: PAGE_SIZE });
  }

  async function toggleGroup(key: string) {
    setExpanded((prev) => {
      if (prev.has(key)) {
        const next = new Map(prev);
        next.delete(key);
        return next;
      }
      const next = new Map(prev);
      next.set(key, { cards: [], nextCursor: null, loading: true, loadingMore: false });
      return next;
    });

    if (expanded.has(key)) return;

    const page = await fetchGroupPage(key);
    setExpanded((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Map(prev);
      next.set(key, { cards: page.cards, nextCursor: page.nextCursor, loading: false, loadingMore: false });
      return next;
    });
  }

  async function loadMore(key: string) {
    const entry = expanded.get(key);
    if (!entry || !entry.nextCursor || entry.loadingMore) return;

    setExpanded((prev) => {
      const next = new Map(prev);
      next.set(key, { ...entry, loadingMore: true });
      return next;
    });

    const page = await fetchGroupPage(key, entry.nextCursor);
    setExpanded((prev) => {
      const current = prev.get(key);
      if (!current) return prev;
      const next = new Map(prev);
      next.set(key, {
        cards: [...current.cards, ...page.cards],
        nextCursor: page.nextCursor,
        loading: false,
        loadingMore: false,
      });
      return next;
    });
  }

  async function expandAll() {
    if (!groups) return;
    for (const group of groups) {
      if (!expanded.has(group.key)) {
        await toggleGroup(group.key);
      }
    }
  }

  function collapseAll() {
    setExpanded(new Map());
  }

  // After creating card(s), counts/groups may have changed and any
  // currently-open group's cached page is stale — cheap to just
  // refetch stats, the group summary, and every open group's first
  // page rather than try to patch state in place.
  async function refreshAfterCreate() {
    api.getCardStats().then(setStats);
    api.listCardRuns({ search: search || undefined }).then(setRuns);
    const freshGroups = await api.listCardGroups({ groupBy, search: search || undefined });
    setGroups(freshGroups);

    const openKeys = [...expanded.keys()];
    for (const key of openKeys) {
      const page = await fetchGroupPage(key);
      setExpanded((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Map(prev);
        next.set(key, { cards: page.cards, nextCursor: page.nextCursor, loading: false, loadingMore: false });
        return next;
      });
    }
  }

  async function toggleRevoke(card: api.Card) {
    setBusyId(card.id);
    try {
      const updated = await api.updateCard(card.id, {
        status: card.status === "REVOKED" ? "UNCLAIMED" : "REVOKED",
      });
      setExpanded((prev) => {
        const next = new Map(prev);
        for (const [key, state] of next) {
          next.set(key, {
            ...state,
            cards: state.cards.map((c) => (c.id === updated.id ? updated : c)),
          });
        }
        return next;
      });
      api.getCardStats().then(setStats);
    } finally {
      setBusyId(null);
    }
  }

  // MarkCardSoldDialog already made the API call and has its own busy
  // state — this just folds the result into the page the same way
  // toggleRevoke does.
  function handleSoldUpdated(updated: api.Card) {
    setExpanded((prev) => {
      const next = new Map(prev);
      for (const [key, state] of next) {
        next.set(key, {
          ...state,
          cards: state.cards.map((c) => (c.id === updated.id ? updated : c)),
        });
      }
      return next;
    });
    api.getCardStats().then(setStats);
  }

  // DeleteCardPermanentlyButton already made the API call — this
  // removes the now-gone card from every open group and refreshes
  // counts (its group's `count` is stale otherwise).
  async function handleCardDeleted(id: string) {
    setExpanded((prev) => {
      const next = new Map(prev);
      for (const [key, state] of next) {
        next.set(key, { ...state, cards: state.cards.filter((c) => c.id !== id) });
      }
      return next;
    });
    api.getCardStats().then(setStats);
    const freshGroups = await api.listCardGroups({ groupBy, search: search || undefined });
    setGroups(freshGroups);
  }

  const totalShown = useMemo(() => groups?.reduce((sum, g) => sum + g.count, 0) ?? 0, [groups]);

  return (
    <AdminShell>
      <div className="px-4 py-6 sm:px-8 sm:py-10">
        <PageHeader
          eyebrow="akosi admin"
          title="cards"
          word="editions"
          description="Manually provisioned cards and the tracks they unlock. Sales are hand-recorded — no checkout exists yet."
          meta={stats ? [plural(stats.total, "card"), `${stats.active} active`, `${stats.revoked} revoked`] : undefined}
          actions={
            tracks ? (
              <>
                <BulkCreateCardsDialog tracks={tracks} onCreated={refreshAfterCreate} />
                <NewCardDialog tracks={tracks} onCreated={refreshAfterCreate} />
              </>
            ) : null
          }
        />

        {stats && stats.total > 0 ? (
          <div className="mt-6 mb-8">
            <HeroStatRow cols={3}>
              {/* The screen's single highlight: how many codes can
                  unlock a track right now. */}
              <HeroStatTile
                label="Redeemable"
                value={stats.active}
                icon={CheckCircle2Icon}
                sweep="ember"
                tilt={-1}
                highlight
                highlightNote="unlocks now"
              />
              <HeroStatTile label="Total cards" value={stats.total} icon={CreditCardIcon} sweep="plum" delay={60} />
              <HeroStatTile label="Revoked" value={stats.revoked} icon={XCircleIcon} sweep="flare" tilt={1} delay={120} />
            </HeroStatRow>
          </div>
        ) : null}

        {stats !== null && stats.total === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="no cards provisioned yet"
              body="A card is a code bound to a track — provision one and the track goes private until that code unlocks it."
              cta={tracks ? <NewCardDialog tracks={tracks} onCreated={refreshAfterCreate} /> : undefined}
            />
          </div>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <div className="relative min-w-56 max-w-sm flex-1 basis-full sm:basis-auto">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-akosi-muted-fg" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search code, track, release, artist…"
                  className="pl-9"
                />
              </div>
              <div className={cn("flex items-center gap-2", view === "runs" && "hidden")}>
                <span className="text-sm text-akosi-muted-fg">Group by</span>
                <Select value={groupBy} onValueChange={(v) => setGroupBy(v as api.CardGroupBy)}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(GROUP_BY_LABELS) as api.CardGroupBy[]).map((key) => (
                      <SelectItem key={key} value={key}>
                        {GROUP_BY_LABELS[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div role="group" aria-label="View" className="flex rounded-full border-2 border-akosi-fg/15 p-0.5 text-sm">
                {(["runs", "ledger"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                    className={cn(
                      "min-h-9 rounded-full px-4 font-medium capitalize transition-colors",
                      view === v ? "bg-akosi-accent text-white" : "text-akosi-muted-fg hover:text-akosi-fg",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div className={cn("ml-auto flex gap-2 text-sm", view === "runs" && "hidden")}>
                <button type="button" onClick={expandAll} className="text-akosi-accent-2 hover:underline">
                  Expand all
                </button>
                <span className="text-akosi-fg/20">·</span>
                <button type="button" onClick={collapseAll} className="text-akosi-accent-2 hover:underline">
                  Collapse all
                </button>
              </div>
            </div>

            {view === "runs" ? (
              runs === null ? (
                <p className="text-sm text-akosi-muted-fg">Loading…</p>
              ) : runs.length === 0 ? (
                <p className="text-sm text-akosi-muted-fg">No cards match &quot;{search}&quot;.</p>
              ) : (
                <RunsBoard runs={runs} onOpen={openRun} />
              )
            ) : groups === null ? (
              <p className="text-sm text-akosi-muted-fg">Loading…</p>
            ) : groups.length === 0 ? (
              <p className="text-sm text-akosi-muted-fg">No cards match &quot;{search}&quot;.</p>
            ) : (
              <>
                {search ? (
                  <p className="mb-3 text-xs text-akosi-muted-fg">
                    {totalShown} card{totalShown === 1 ? "" : "s"} across {groups.length} group
                    {groups.length === 1 ? "" : "s"} match &quot;{search}&quot;.
                  </p>
                ) : null}
                <div className="space-y-3">
                  {groups.map((group) => {
                    const state = expanded.get(group.key);
                    const isOpen = state !== undefined;
                    return (
                      <div key={group.key} className="overflow-hidden rounded-2xl border-2 border-akosi-fg/15">
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.key)}
                          className="flex w-full items-center gap-3 bg-akosi-surface px-5 py-3.5 text-left transition-colors hover:bg-akosi-fg/5"
                        >
                          {isOpen ? (
                            <ChevronDownIcon className="size-4 shrink-0 text-akosi-muted-fg" />
                          ) : (
                            <ChevronRightIcon className="size-4 shrink-0 text-akosi-muted-fg" />
                          )}
                          {groupBy === "artist" ? (
                            <Crest name={group.label} artistId={group.key} size={28} label={false} />
                          ) : null}
                          <p className="min-w-0 flex-1 truncate font-display text-base font-semibold">
                            {group.label}
                          </p>
                          <span className="shrink-0 text-sm text-akosi-muted-fg">
                            {group.activeCount}/{group.count} active
                          </span>
                          <Badge className="shrink-0 border-none bg-akosi-accent/15 text-akosi-accent-2">
                            {group.count}
                          </Badge>
                        </button>
                        {isOpen ? (
                          <div className="space-y-3 bg-akosi-bg p-3">
                            {state.loading ? (
                              <p className="px-2 py-4 text-sm text-akosi-muted-fg">Loading…</p>
                            ) : (
                              <>
                                <CardLedger
                                  cards={state.cards}
                                  busyId={busyId}
                                  onToggleRevoke={toggleRevoke}
                                  onSoldUpdated={handleSoldUpdated}
                                  onDeleted={handleCardDeleted}
                                />
                                {state.nextCursor ? (
                                  <div className="flex justify-center pt-1">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      disabled={state.loadingMore}
                                      onClick={() => loadMore(group.key)}
                                      className="border-akosi-fg/15 bg-transparent! text-akosi-fg! hover:bg-akosi-fg/10!"
                                    >
                                      {state.loadingMore ? (
                                        <Loader2Icon className="size-4 animate-spin" />
                                      ) : null}
                                      Load {Math.min(PAGE_SIZE, group.count - state.cards.length)} more
                                    </Button>
                                  </div>
                                ) : null}
                              </>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
