import { profile } from "@/content/profile";
import { statusLine } from "@/content/terminal";
import { getLatestPush } from "@/lib/github";
import { DJ_PLAYLIST_ID, getPlaylistTracks } from "@/lib/kugou";
import { BrooklynTime, RelativeTime } from "./StatusClock";

function Divider() {
  return (
    <span aria-hidden className="text-[rgba(26,26,46,0.25)]">
      ·
    </span>
  );
}

// A tmux-style status bar for the footer: Brooklyn time, the last GitHub
// push, and the top track of the DJ playlist. Segments without data drop out.
export async function StatusLine() {
  const [pushedAt, tracks] = await Promise.all([
    getLatestPush(profile.socials.github.handle),
    getPlaylistTracks(DJ_PLAYLIST_ID, 1),
  ]);
  const track = tracks[0];

  return (
    <div className="mx-auto mt-6 flex max-w-[1100px] flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-md border border-[var(--glass-border)] bg-[rgba(26,26,46,0.025)] px-3 py-1.5 font-mono text-[11px] text-[var(--ink-faint)] md:justify-start">
      <span className="text-[var(--brand)]">[{statusLine.session}]</span>
      <span>
        {statusLine.place} <BrooklynTime />
      </span>
      {pushedAt && (
        <>
          <Divider />
          <span>
            {statusLine.lastPush} <RelativeTime iso={pushedAt} />
          </span>
        </>
      )}
      {track && (
        <>
          <Divider />
          <span className="min-w-0 truncate">
            ♪ {track.title}
            {track.artist ? ` — ${track.artist}` : ""}
          </span>
        </>
      )}
    </div>
  );
}
