"use client";

import { useState, type FormEvent } from "react";
import * as api from "@/lib/public-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TrackCodeForm({
  onUnlocked,
}: {
  onUnlocked: (track: api.RedeemedTrack) => void | Promise<void>;
}) {
  const [uid, setUid] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // Awaited so a rejection from the caller's own follow-up (e.g.
      // the tap-landing page refetching the now-unsealed release)
      // lands in this catch instead of becoming an unhandled rejection
      // the fan never sees.
      await onUnlocked(await api.redeemCard(uid));
    } catch (err) {
      setError(err instanceof api.PublicApiError ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={handleSubmit}>
      <Input
        value={uid}
        onChange={(e) => setUid(e.target.value)}
        placeholder="Card code"
        autoFocus
        required
        className="h-11 min-w-0 flex-1 basis-36 font-mono text-base tracking-wider uppercase placeholder:tracking-normal placeholder:normal-case"
      />
      <Button
        type="submit"
        disabled={busy}
        className="h-11 bg-akosi-accent! px-5 text-white! hover:bg-akosi-accent-2! disabled:opacity-60"
      >
        {busy ? "Checking…" : "Unlock"}
      </Button>
      {error ? (
        <span role="alert" className="basis-full text-sm text-akosi-accent-2">
          {error}
        </span>
      ) : null}
    </form>
  );
}
