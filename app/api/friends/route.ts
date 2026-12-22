import { NextResponse } from "next/server";
import { friendLinkedins, friendPhotoOverrides } from "@/content/friends";
import { buildFriendNodesFromLinkedin } from "@/lib/linkedin";
import { GRAPH_AVATAR_PX, optimizedSrc } from "@/lib/image";
import { profile } from "@/content/profile";

// Data lives in Vercel Blob (refreshed weekly by scrape-linkedin.yml). The
// blob read in lib/linkedin.ts goes through Next's data cache, so this route
// is statically regenerated hourly instead of hitting Blob on every visit.
export const revalidate = 3600;

// Photos are 800px originals, so they go out as optimizer URLs sized for the
// graph's avatars.
export async function GET() {
  const { nodes, root } = await buildFriendNodesFromLinkedin(
    friendLinkedins,
    friendPhotoOverrides,
    profile.socials.linkedin.url,
  );
  return NextResponse.json({
    friends: nodes.map((n) => ({
      ...n,
      photo: n.photo ? optimizedSrc(n.photo, GRAPH_AVATAR_PX) : undefined,
    })),
    root: root && {
      ...root,
      photo: root.photo ? optimizedSrc(root.photo, GRAPH_AVATAR_PX) : undefined,
    },
  });
}
