import Link from "next/link";

export function SectionHeader({ title, note, viewAllHref }) {
  return (
    <div className="flex items-end justify-between gap-6 mb-7 sm:mb-9">
      <div>
        <h2 className="section-title">{title}</h2>
        {note && <p className="mt-2 text-ink/75">{note}</p>}
      </div>
      {viewAllHref && <Link href={viewAllHref} className="link shrink-0 mb-1">View all</Link>}
    </div>
  );
}
