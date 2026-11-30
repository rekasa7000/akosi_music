"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PublicFormShell } from "@/components/public/form-shell";
import { FeedbackForm } from "@/components/public/feedback-form";

function FeedbackPageForm() {
  const searchParams = useSearchParams();

  return (
    <PublicFormShell word="feedback" stamp="feedback" tone="accent" releaseId={searchParams.get("releaseId")}>
      <FeedbackForm
        type="FEEDBACK"
        title="Share your feedback"
        description="Tell us what you think — what you liked, what could be better."
        messageLabel="What's on your mind?"
        messagePlaceholder="Thoughts, ideas, anything you want us to know…"
        releaseId={searchParams.get("releaseId")}
        trackId={searchParams.get("trackId")}
      />
    </PublicFormShell>
  );
}

export default function FeedbackPage() {
  return (
    // The fallback paints the same strip, so the page never flashes blank
    // while the query string resolves.
    <Suspense fallback={<PublicFormShell word="feedback" stamp="feedback" tone="accent">{null}</PublicFormShell>}>
      <FeedbackPageForm />
    </Suspense>
  );
}
