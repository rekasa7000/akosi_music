import "../src/env.js";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { prisma } from "@akosi/database";
import { RAW_BUCKET, createPresignedUploadUrl, generateUploadKey, promoteRawUploadToMedia } from "../src/storage.js";

// Local/CI-only fixture for the Playwright "real fan" playback test
// (apps/web/e2e/fan-tap-playback.spec.ts). Idempotent — safe to re-run
// against the same (local) database, finds-or-creates instead of
// failing on a second run like the other seed scripts.
//
// Deliberately does NOT target production: it creates a publicly
// redeemable card and a visible release. Point DATABASE_URL/S3_* at
// the local docker-compose stack (or a disposable CI database), never
// at a real deployment.

const ARTIST_SLUG = "e2e-fixture-artist";
const CARD_UID = "E2E-TEST-0001";

// Smallest valid WAV: 44-byte header + ~0.1s of silence at 8kHz mono.
// Real, decodable audio — not a placeholder — so the browser's <audio>
// element actually has something to buffer and play.
function makeSilentWav(): Buffer {
  const sampleRate = 8000;
  const numSamples = Math.floor(sampleRate * 0.25);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28); // byte rate
  buf.writeUInt16LE(2, 32); // block align
  buf.writeUInt16LE(16, 34); // bits per sample
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  // Remaining bytes are already zero (silence) from Buffer.alloc.
  return buf;
}

async function main() {
  const artist = await prisma.artist.upsert({
    where: { slug: ARTIST_SLUG },
    update: {},
    create: { name: "E2E Fixture Artist", slug: ARTIST_SLUG, bio: "Seeded by seed-e2e-fixture.ts — safe to ignore." },
  });

  let release = await prisma.release.findFirst({ where: { artistId: artist.id } });
  if (!release) {
    release = await prisma.release.create({
      data: { artistId: artist.id, title: "E2E Fixture Release", releasedAt: new Date() },
    });
  }

  let track = await prisma.track.findFirst({ where: { releaseId: release.id } });
  if (!track) {
    track = await prisma.track.create({
      data: {
        releaseId: release.id,
        title: "E2E Fixture Track",
        trackNumber: 1,
        mediaType: "AUDIO",
        status: "PROCESSING",
        durationSec: 0,
      },
    });
  }

  // Re-upload every run (cheap, keeps the object present even if the
  // bucket was wiped between runs) using the app's own
  // presign-PUT-then-promote path — the same two network calls the
  // real admin upload flow makes, not a shortcut.
  const key = generateUploadKey("track-audio", "audio/wav");
  const uploadUrl = await createPresignedUploadUrl({ bucket: RAW_BUCKET, key, contentType: "audio/wav" });
  const wav = makeSilentWav();
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "audio/wav" },
    body: wav,
  });
  if (!putRes.ok) {
    throw new Error(`Fixture upload PUT failed: ${putRes.status} ${await putRes.text()}`);
  }
  await promoteRawUploadToMedia(key, "track-audio");

  track = await prisma.track.update({
    where: { id: track.id },
    data: { status: "READY", rawStorageKey: key, processedStorageKey: key, durationSec: 0 },
  });

  await prisma.card.upsert({
    where: { uid: CARD_UID },
    update: { trackId: track.id, artistId: artist.id, status: "UNCLAIMED" },
    create: { uid: CARD_UID, artistId: artist.id, trackId: track.id, status: "UNCLAIMED" },
  });

  const fixture = { releaseId: release.id, trackId: track.id, cardUid: CARD_UID };
  const outPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "web",
    "e2e",
    ".fixture.json",
  );
  writeFileSync(outPath, JSON.stringify(fixture, null, 2));

  console.log(`Seeded E2E fixture: ${JSON.stringify(fixture)}`);
  console.log(`Wrote ${outPath}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
