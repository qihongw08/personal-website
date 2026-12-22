/**
 * Weekly LinkedIn scrape — run by .github/workflows/scrape-linkedin.yml.
 *
 * Reads the URL list from content/friends.ts, fires the Apify actor, copies
 * each profile photo into Vercel Blob under `linkedin-profile/photos/`, and
 * uploads the profile response to `linkedin-profile/profiles.json` with each
 * copy's URL recorded as `rehostedPhoto`. The app reads it at runtime via
 * lib/linkedin.ts.
 *
 * Run locally: `APIFY_API_TOKEN=... BLOB_READ_WRITE_TOKEN=... bun run scripts/scrape-linkedin.ts`
 */

import { ApifyClient } from "apify-client";
import { put } from "@vercel/blob";
import { friendLinkedins } from "../content/friends";
import { profile } from "../content/profile";
import {
  ApifyProfileSchema,
  idFromUrl,
  pickLinkedinPhoto,
  pickUrl,
} from "../lib/linkedin-profile";

const apifyToken = process.env.APIFY_API_TOKEN;
if (!apifyToken) {
  console.error("APIFY_API_TOKEN is required.");
  process.exit(1);
}

const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
if (!blobToken) {
  console.error("BLOB_READ_WRITE_TOKEN is required.");
  process.exit(1);
}

const actorId = process.env.APIFY_LINKEDIN_ACTOR_ID || "LpVuK3Zozwuipa5bp";
const scraperMode =
  process.env.APIFY_SCRAPER_MODE || "Profile details no email ($4 per 1k)";
const BLOB_PATHNAME = "linkedin-profile/profiles.json";
const PHOTO_DIR = "linkedin-profile/photos";
const PHOTO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Free Apify accounts cap this actor at 10 profiles per run, so we chunk the
// URL list and run the actor once per batch, merging the datasets.
const BATCH_SIZE = Number(process.env.APIFY_BATCH_SIZE) || 10;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// Guard the upload: a valid profile must carry the fields lib/linkedin.ts reads
// (a resolvable URL + a name). This rejects actor error payloads like
// `{ error: "Free users are limited…" }`, so a failed run never overwrites the
// last good blob.
function isValidProfile(item: unknown): boolean {
  if (typeof item !== "object" || item === null) return false;
  const p = item as Record<string, unknown>;
  if ("error" in p) return false;
  const str = (v: unknown) => typeof v === "string" && v.trim().length > 0;
  const hasUrl = str(p.linkedinUrl) || str(p.url) || str(p.profileUrl);
  const hasName =
    str(p.fullName) || str(p.name) || str(p.firstName) || str(p.lastName);
  return hasUrl && hasName;
}

const urls = [
  profile.socials.linkedin.url,
  ...Object.keys(friendLinkedins),
];

const items: unknown[] = [];
if (urls.length === 0) {
  console.log("No profiles configured; nothing to scrape.");
} else {
  const batches = chunk(urls, BATCH_SIZE);
  console.log(
    `Scraping ${urls.length} profiles via actor ${actorId} in ${batches.length} batch(es) of up to ${BATCH_SIZE}…`,
  );

  const client = new ApifyClient({ token: apifyToken });

  for (const [i, batch] of batches.entries()) {
    const run = await client
      .actor(actorId)
      .call({ profileScraperMode: scraperMode, queries: batch }, { waitSecs: 300 });

    if (!run?.defaultDatasetId) {
      console.error(`Batch ${i + 1} returned no dataset.`);
      process.exit(1);
    }

    const dataset = await client.dataset(run.defaultDatasetId).listItems();
    items.push(...dataset.items);
    console.log(
      `Batch ${i + 1}/${batches.length}: received ${dataset.items.length} item(s).`,
    );
  }

  console.log(`Received ${items.length} profile item(s) total.`);
}

const invalid = items.filter((item) => !isValidProfile(item));
if (items.length === 0 || invalid.length > 0) {
  console.error(
    `Refusing to overwrite blob: ${invalid.length}/${items.length} item(s) lack the expected url + name fields.`,
  );
  if (invalid.length > 0) {
    console.error("First invalid item:", JSON.stringify(invalid[0], null, 2));
  }
  process.exit(1);
}

// LinkedIn's photo URLs are signed and expire a few weeks after the scrape,
// so hotlinking them loses every photo whenever a weekly run is missed. Copy
// each one to a fixed path per profile instead. A photo that fails to copy
// keeps only its LinkedIn URL, which is fresh from this run.
let rehosted = 0;
for (const item of items as Record<string, unknown>[]) {
  const parsed = ApifyProfileSchema.safeParse(item);
  if (!parsed.success) continue;
  const profileUrl = pickUrl(parsed.data);
  const photoUrl = pickLinkedinPhoto(parsed.data);
  if (!profileUrl || !photoUrl) continue;
  try {
    const res = await fetch(photoUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const ext = PHOTO_EXT[type];
    if (!ext) throw new Error(`unexpected content type "${type}"`);
    const photo = await put(
      `${PHOTO_DIR}/${idFromUrl(profileUrl)}.${ext}`,
      await res.arrayBuffer(),
      {
        access: "public",
        contentType: type,
        addRandomSuffix: false,
        allowOverwrite: true,
        // The path never changes, so keep caches short enough that a new
        // profile photo shows up within a day.
        cacheControlMaxAge: 60 * 60 * 24,
        token: blobToken,
      },
    );
    item.rehostedPhoto = photo.url;
    rehosted++;
  } catch (err) {
    console.warn(
      `Couldn't re-host the photo for ${profileUrl}: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}
console.log(`Re-hosted ${rehosted} photo(s) in Blob.`);

const body = JSON.stringify(items, null, 2);
const blob = await put(BLOB_PATHNAME, body, {
  access: "public",
  contentType: "application/json",
  addRandomSuffix: false,
  allowOverwrite: true,
  token: blobToken,
});

console.log(`Uploaded to ${blob.url}`);
