import { z } from "zod";

// Shared by the runtime (lib/linkedin.ts) and the weekly scrape
// (scripts/scrape-linkedin.ts), so both read a scraped profile the same way.
// No Next.js or Blob imports here: the scrape runs under plain Bun.

const PictureAssetSchema = z.object({
  url: z.string().nullish(),
  sizes: z
    .array(
      z.object({
        url: z.string(),
        width: z.number().nullish(),
        height: z.number().nullish(),
      }),
    )
    .nullish(),
});

export const ApifyProfileSchema = z
  .object({
    linkedinUrl: z.string().nullish(),
    url: z.string().nullish(),
    profileUrl: z.string().nullish(),
    publicIdentifier: z.string().nullish(),
    firstName: z.string().nullish(),
    lastName: z.string().nullish(),
    fullName: z.string().nullish(),
    name: z.string().nullish(),
    headline: z.string().nullish(),
    photo: z.string().nullish(),
    photoUrl: z.string().nullish(),
    pictureUrl: z.string().nullish(),
    profilePic: z.string().nullish(),
    profilePicHighQuality: z.string().nullish(),
    profilePicture: z.union([z.string(), PictureAssetSchema]).nullish(),
    // Added by the scrape, not Apify: our permanent Blob copy of the photo.
    rehostedPhoto: z.string().nullish(),
  })
  .loose();

export type ApifyProfile = z.infer<typeof ApifyProfileSchema>;

export function handleFromUrl(url: string): string {
  const m = url.match(/\/in\/([^/?#]+)/i);
  return m?.[1] ?? url;
}

export function idFromUrl(url: string): string {
  return handleFromUrl(url)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function pickUrl(p: ApifyProfile): string | undefined {
  return p.linkedinUrl ?? p.url ?? p.profileUrl ?? undefined;
}

// The photo URL as LinkedIn returned it: the largest size when there's a
// choice. These are signed CDN links that stop working after a few weeks.
export function pickLinkedinPhoto(p: ApifyProfile): string | undefined {
  if (p.photo) return p.photo;
  if (typeof p.profilePicture === "string") return p.profilePicture;
  if (p.profilePicture) {
    const sizes = p.profilePicture.sizes;
    if (sizes && sizes.length > 0) {
      const best = [...sizes].sort(
        (a, b) => (b.width ?? 0) - (a.width ?? 0),
      )[0];
      if (best?.url) return best.url;
    }
    if (p.profilePicture.url) return p.profilePicture.url;
  }
  return (
    p.profilePicHighQuality ??
    p.pictureUrl ??
    p.profilePic ??
    p.photoUrl ??
    undefined
  );
}

// LinkedIn's media CDN signs each URL with an expiry in seconds (`e=`). A
// URL without one, or one that doesn't parse, counts as live.
export function isExpiredLinkedinUrl(url: string, nowMs = Date.now()): boolean {
  try {
    const u = new URL(url);
    if (!u.hostname.endsWith("licdn.com")) return false;
    const e = Number(u.searchParams.get("e"));
    return Number.isFinite(e) && e > 0 && e * 1000 <= nowMs;
  } catch {
    return false;
  }
}
