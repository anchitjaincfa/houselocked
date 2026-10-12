import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { DM_Sans, Fraunces } from "next/font/google";

const dmSans = DM_Sans({ subsets: ["latin"], display: "swap", variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", variable: "--font-serif" });

export const metadata: Metadata = {
  title: "Houselocked | A haunting at home",
  description: "Turn familiar rooms into an unforgettable Halloween hunt.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body className={dmSans.variable + " " + fraunces.variable}><div className="site-shell"><header className="site-header"><Link className="brand" href="/" aria-label="Houselocked home"><span className="brand-mark" aria-hidden="true">⌂</span><span>HOUSE<span className="brand-accent">LOCKED</span></span></Link><nav aria-label="Main navigation"><Link href="/create">For hosts</Link><Link href="/play">Join a hunt</Link><Link className="nav-demo" href="/play/demo">Try the demo <span aria-hidden="true">↗</span></Link></nav></header><main>{children}</main><footer className="site-footer"><div className="footer-brand">HOUSELOCKED <span>✦</span> 2026</div><p>Made for real rooms, clever minds, and a little theatrical dread.</p><Link href="/play/demo">Enter the sample house →</Link></footer></div></body></html>;
}
