"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AddTrackForm } from "@/components/admin/catalog/add-track-form";

type MediaType = "AUDIO" | "VIDEO";

type CreateTrackParams = {
  title: string;
  mediaType: MediaType;
  rawStorageKey: string;
  trackNumber?: number;
  lyrics?: string;
  coverImageKey?: string;
};

// A focused task (pick a file, fill in a few fields) deserves its own
// protected context, same as New release/New artist/New card — a track
// permanently inline on the page (the old design) meant the page's
// real content, the existing tracklist, had to compete for space with
// a form most visits never touch.
export function NewTrackDialog<T>({
  releaseId,
  nextTrackNumber,
  uploadMedia,
  createTrack,
  onCreated,
}: {
  releaseId: string;
  nextTrackNumber: number;
  uploadMedia: (purpose: "track-audio" | "track-video" | "track-cover", file: File) => Promise<string>;
  createTrack: (releaseId: string, params: CreateTrackParams) => Promise<T>;
  onCreated: (track: T) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" className="gap-1.5 bg-akosi-accent! text-white! hover:bg-akosi-accent-2!">
          <PlusIcon className="size-4" />
          Add track
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-akosi-surface text-akosi-fg sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display">Add a track</DialogTitle>
          <DialogDescription>Upload the file, then fill in the details.</DialogDescription>
        </DialogHeader>
        <AddTrackForm
          releaseId={releaseId}
          nextTrackNumber={nextTrackNumber}
          uploadMedia={uploadMedia}
          createTrack={createTrack}
          onCreated={(track) => {
            onCreated(track);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
