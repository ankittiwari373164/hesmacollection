import Link from "next/link";

// Paste your profile links between the quotes and the names become clickable.
const SOCIALS = [
  { name: "Instagram", href: "" },
  { name: "Facebook", href: "" },
  { name: "YouTube", href: "" },
];

export default function Footer() {
  return (
    <footer className="on-dark bg-night mt-20 sm:mt-28">
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-12 grid grid-cols-2 md:grid-cols-5 gap-x-8 gap-y-12">
        <div className="col-span-2">
          <img src="/logo-400.png" alt="" className="w-24 h-24 rounded-full mb-5" />
          <div className="font-display text-3xl mb-3">Hesma Collection</div>
          <p className="text-ink/80 max-w-xs">Anti-tarnish, everyday fine jewellery designed in-house — worn by thousands, made to last.</p>
          <div className="flex gap-5 mt-5 text-ink/80">
            {SOCIALS.map((s) => (s.href
              ? <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="link">{s.name}</a>
              : <span key={s.name}>{s.name}</span>
            ))}
          </div>
        </div>
        <FooterCol title="Quick links" links={[["Home", "/"], ["Shop all", "/shop"], ["About us", "/about"], ["Contact", "/contact"]]} />
        <FooterCol title="Help" links={[["Track order", "/track-order"], ["Refund policy", "/refund-policy"], ["Terms & conditions", "/terms"], ["Privacy policy", "/privacy-policy"]]} />
        <FooterCol title="Account" links={[["My account", "/account"], ["Wishlist", "/wishlist"], ["Bag", "/cart"], ["Admin login", "/admin/login"], ["Clear cache", "/clear-cache"]]} />
      </div>
      <div className="max-w-7xl mx-auto px-6 py-6 border-t border-taupe/50 text-ink/75 text-[15px]">
        © {new Date().getFullYear()} Hesma Collection. All rights reserved.
      </div>
    </footer>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <div className="font-display text-xl text-bronze-light mb-4">{title}</div>
      <ul className="flex flex-col gap-2.5">
        {links.map(([label, href]) => (
          <li key={href}><Link href={href} className="text-ink/85 hover:text-ink hover:underline underline-offset-4">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
