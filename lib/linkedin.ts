import { head } from "@vercel/blob";
import type { FriendNode, RootNode } from "@/components/friend-graph";
import {
  ApifyProfileSchema,
  handleFromUrl,
  idFromUrl,
  isExpiredLinkedinUrl,
  pickLinkedinPhoto,
  pickUrl,
  type ApifyProfile,
} from "./linkedin-profile";

const BLOB_PATHNAME = "linkedin-profile/profiles.json";

function normalizeUrl(url: string): string {
  return url.trim().replace(/\/+$/, "").toLowerCase().replace("://www.", "://");
}

function titleCase(slug: string): string {
  return slug
    .replace(/[-_]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function fallbackNode<T extends string>(url: string, tags: T[]): FriendNode<T> {
  const handle = handleFromUrl(url);
  return {
    id: idFromUrl(url),
    name: titleCase(handle),
    tags,
    link: url,
  };
}

function pickName(p: ApifyProfile, url: string): string {
  if (p.fullName) return p.fullName;
  if (p.name) return p.name;
  if (p.firstName || p.lastName) {
    return [p.firstName, p.lastName].filter(Boolean).join(" ");
  }
  return titleCase(handleFromUrl(url));
}

// The scrape's permanent Blob copy first, then LinkedIn's own URL while its
// signature is still valid. An expired link counts as no photo, so the
// override or initials take over without a request that's bound to fail.
function pickPhoto(p: ApifyProfile): string | undefined {
  if (p.rehostedPhoto) return p.rehostedPhoto;
  const linkedin = pickLinkedinPhoto(p);
  return linkedin && !isExpiredLinkedinUrl(linkedin) ? linkedin : undefined;
}

type BlobResult = { profiles: ApifyProfile[]; blobBase: string | null };

async function fetchProfilesFromBlob(): Promise<BlobResult> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { profiles: [], blobBase: null };
  try {
    const blob = await head(BLOB_PATHNAME);
    // Derive the folder prefix so callers can build sibling URLs by filename.
    const blobBase = blob.url.slice(0, blob.url.lastIndexOf("/") + 1);
    // Cached like the route's own revalidate window. A no-store read would
    // turn /api/friends dynamic. The scrape only lands weekly.
    const res = await fetch(blob.url, { next: { revalidate: 3600 } });
    if (!res.ok) return { profiles: [], blobBase: null };
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) return { profiles: [], blobBase: null };
    const profiles = raw
      .map((item) => {
        const parsed = ApifyProfileSchema.safeParse(item);
        return parsed.success ? parsed.data : null;
      })
      .filter((p): p is ApifyProfile => p !== null);
    return { profiles, blobBase };
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.error("[linkedin] failed to load profiles from blob:", err);
    }
    return { profiles: [], blobBase: null };
  }
}

/**
 * Resolve LinkedIn URLs to FriendNodes using data uploaded to Vercel Blob
 * by the weekly scrape-linkedin GitHub Action. URLs without a matching
 * scraped record fall back to a synthesized node (name inferred from the
 * URL handle, no photo, no headline).
 */
export async function buildFriendNodesFromLinkedin<T extends string>(
  profiles: Record<string, T[]>,
  photoOverrides: Record<string, string> = {},
  rootUrl?: string,
): Promise<{ nodes: FriendNode<T>[]; root: RootNode | null }> {
  const { profiles: scraped, blobBase } = await fetchProfilesFromBlob();
  const byUrl = new Map<string, ApifyProfile>();
  for (const p of scraped) {
    const u = pickUrl(p);
    if (u) byUrl.set(normalizeUrl(u), p);
  }

  const normalizedOverrides = Object.fromEntries(
    Object.entries(photoOverrides).map(([k, v]) => [normalizeUrl(k), v]),
  );

  const entries = Object.entries(profiles) as Array<[string, T[]]>;
  const nodes = entries.map(([url, tags]) => {
    const key = normalizeUrl(url);
    const match = byUrl.get(key);
    const overrideFilename = normalizedOverrides[key];
    const overridePhoto =
      overrideFilename && blobBase ? `${blobBase}${overrideFilename}` : undefined;

    if (!match) return { ...fallbackNode(url, tags), photo: overridePhoto };
    return {
      id: idFromUrl(url),
      name: pickName(match, url),
      headline: match.headline ?? undefined,
      photo: pickPhoto(match) ?? overridePhoto,
      link: url,
      tags,
    };
  });

  let root: RootNode | null = null;
  if (rootUrl) {
    const match = byUrl.get(normalizeUrl(rootUrl));
    if (match) {
      root = {
        name: pickName(match, rootUrl),
        headline: match.headline ?? undefined,
        photo: pickPhoto(match),
        link: rootUrl,
      };
    }
  }

  return { nodes, root };
}
