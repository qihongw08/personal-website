export function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-8 md:mb-12">
      <h2
        className="m-0 font-display font-bold leading-[1.1] text-[var(--ink)]"
        style={{ fontSize: "clamp(32px, 5vw, 48px)" }}
      >
        {title}
      </h2>
      <div
        aria-hidden
        className="mt-3 h-1 w-14 rounded-full md:mt-4"
        style={{
          background: "linear-gradient(90deg, var(--brand) 0%, var(--brand) 35%, rgba(8,145,178,0.15) 100%)",
          boxShadow: "0 2px 10px rgba(8,145,178,0.25)",
        }}
      />
    </div>
  );
}
