import { cn } from "@/lib/utils";

export const dashedLinkClass =
  "border-b border-dashed border-[rgba(8,145,178,0.3)] pb-0.5 text-[var(--brand)] transition-colors duration-200 hover:border-solid hover:border-[var(--brand)]";

// The terminal-style link: cyan text over a dashed underline that firms up on
// hover. Off-site links open in a new tab; mailto and in-page links don't.
export function DashedLink({
  href,
  className,
  ...rest
}: React.ComponentProps<"a"> & { href: string }) {
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(dashedLinkClass, className)}
      {...rest}
    />
  );
}
