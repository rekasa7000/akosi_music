"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PublicFormShell } from "@/components/public/form-shell";
import { FeedbackForm } from "@/components/public/feedback-form";

function ReportIssueForm() {
  const searchParams = useSearchParams();

  return (
    <PublicFormShell word="report" stamp="error report" tone="accent-2" releaseId={searchParams.get("releaseId")}>
      <FeedbackForm
        type="ERROR"
        title="Report an issue"
        description="Something not working right? Let us know what happened."
        messageLabel="What went wrong?"
        messagePlaceholder="e.g. the track won't play, a code didn't unlock, the page looks broken…"
        releaseId={searchParams.get("releaseId")}
        trackId={searchParams.get("trackId")}
      />
    </PublicFormShell>
  );
}

export default function ReportIssuePage() {
  return (
    // The fallback paints the same strip, so the page never flashes blank
    // while the query string resolves.
    <Suspense fallback={<PublicFormShell word="report" stamp="error report" tone="accent-2">{null}</PublicFormShell>}>
      <ReportIssueForm />
    </Suspense>
  );
}
