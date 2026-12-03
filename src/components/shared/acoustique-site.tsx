import {
	ArrowRight,
	BookOpenText,
	CircleHelp,
	Mail,
	Scale,
	Sparkles,
	Store,
} from "lucide-react";
import Link from "next/link";

const navigation = [
	{ href: "/shop", label: "Shop" },
	{ href: "/categories", label: "Categories" },
	{ href: "/compare", label: "Compare" },
	{ href: "/assistant", label: "Assistant" },
	{ href: "/about", label: "About" },
];

type AcoustiqueSiteProps = {
	children: React.ReactNode;
};

export function AcoustiqueSite({ children }: AcoustiqueSiteProps) {
	return (
		<div className="acoustique-site">
			<a className="site-skip-link" href="#main-content">
				Skip to content
			</a>
			<header className="site-header">
				<div className="site-container site-header-inner">
					<Link className="site-brand" href="/" aria-label="ACOUSTIQUE home">
						<SignalMark />
						<span className="site-brand-copy">
							<span className="site-brand-name">ACOUSTIQUE</span>
							<span className="site-brand-tagline">
								A storefront that ships, scales, and sells.
							</span>
						</span>
					</Link>
					<nav className="site-nav" aria-label="Main navigation">
						{navigation.map((item) => (
							<Link href={item.href} key={item.href}>
								{item.label}
							</Link>
						))}
						<Link className="site-nav-cta" href="/shop">
							Visit the shop <ArrowRight aria-hidden="true" />
						</Link>
					</nav>
				</div>
			</header>
			<main id="main-content">{children}</main>
			<SiteFooter />
		</div>
	);
}

export function SignalMark({ small = false }: { small?: boolean }) {
	return (
		<svg
			aria-hidden="true"
			className={
				small ? "site-signal-mark site-signal-mark-small" : "site-signal-mark"
			}
			viewBox="0 0 40 40"
			fill="none"
		>
			<path d="M4 34 17 6h5l14 28h-8l-9-19-9 19H4Z" fill="currentColor" />
			<path d="M13 25h16l-3 5H11l2-5Z" fill="#D8E66A" />
		</svg>
	);
}

export function PageIntro({
	eyebrow,
	title,
	description,
}: {
	eyebrow: string;
	title: string;
	description: string;
}) {
	return (
		<div className="site-page-intro">
			<p className="site-eyebrow">{eyebrow}</p>
			<h1>{title}</h1>
			<p className="site-page-description">{description}</p>
		</div>
	);
}

export function EmptyCatalogState({
	title = "The catalog is being prepared.",
	description = "There are no verified products listed yet. We’ll add listings when their details and sources are ready.",
	actionHref = "/categories",
	actionLabel = "Explore categories",
}: {
	title?: string;
	description?: string;
	actionHref?: string;
	actionLabel?: string;
}) {
	return (
		<section className="site-empty-state" aria-labelledby="empty-state-title">
			<div className="site-empty-symbol" aria-hidden="true">
				<Store />
			</div>
			<div>
				<p className="site-eyebrow">Nothing listed yet</p>
				<h2 id="empty-state-title">{title}</h2>
				<p>{description}</p>
				<Link className="site-button site-button-outline" href={actionHref}>
					{actionLabel} <ArrowRight aria-hidden="true" />
				</Link>
			</div>
		</section>
	);
}

export function AffiliateDisclosure() {
	return (
		<aside className="site-affiliate-disclosure">
			<p>
				<strong>Affiliate disclosure.</strong> Some links may be affiliate links
				in the future. ACOUSTIQUE may earn a commission from a purchase made
				through a marked link. Any price effects tied to an arrangement will be
				verified and disclosed before use. No affiliate links are configured in
				this first release.
			</p>
			<Link href="/legal/affiliate-disclosure">Learn more</Link>
		</aside>
	);
}

export function LegalDraftNotice() {
	return (
		<div className="site-legal-notice" role="note">
			<Scale aria-hidden="true" />
			<p>
				<strong>Draft for review — not ready to rely on.</strong> Business name
				and contact email were supplied but are unverified; legal entity details
				and jurisdiction remain unknown. Confirm details and obtain qualified
				counsel review before launch.
			</p>
		</div>
	);
}

export function SiteFooter() {
	return (
		<footer className="site-footer">
			<div className="site-container">
				<AffiliateDisclosure />
				<div className="site-footer-main">
					<div className="site-footer-brand">
						<Link className="site-brand" href="/" aria-label="ACOUSTIQUE home">
							<SignalMark small />
							<span className="site-brand-copy">
								<span className="site-brand-name">ACOUSTIQUE</span>
								<span className="site-brand-tagline">
									A storefront that ships, scales, and sells.
								</span>
							</span>
						</Link>
						<p>Thoughtful discovery, built with clarity.</p>
					</div>
					<div className="site-footer-links">
						<div>
							<h2>Explore</h2>
							<Link href="/shop">
								<Store aria-hidden="true" /> Shop
							</Link>
							<Link href="/categories">
								<BookOpenText aria-hidden="true" /> Categories
							</Link>
							<Link href="/assistant">
								<Sparkles aria-hidden="true" /> Assistant
							</Link>
						</div>
						<div>
							<h2>Information</h2>
							<Link href="/about">About</Link>
							<Link href="/contact">
								<Mail aria-hidden="true" /> Contact
							</Link>
							<Link href="/faq">
								<CircleHelp aria-hidden="true" /> FAQ
							</Link>
						</div>
						<div>
							<h2>Legal drafts</h2>
							<Link href="/legal/privacy">Privacy</Link>
							<Link href="/legal/terms">Terms</Link>
							<Link href="/legal/affiliate-disclosure">
								Affiliate disclosure
							</Link>
						</div>
					</div>
				</div>
				<div className="site-footer-bottom">
					<span>© ACOUSTIQUE</span>
					<span>
						Verified catalog and legal details are not yet configured.
					</span>
				</div>
			</div>
		</footer>
	);
}
