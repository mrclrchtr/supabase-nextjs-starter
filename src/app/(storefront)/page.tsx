import { ArrowDownRight, ArrowRight, Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
	title: {
		absolute: "ACOUSTIQUE — A storefront that ships, scales, and sells.",
	},
	description:
		"Thoughtful discovery, built with clarity. The ACOUSTIQUE storefront is taking shape.",
};

const principles = [
	{
		number: "01",
		title: "Verified before listed",
		description:
			"Only add products when the source, details, and destination can be checked.",
	},
	{
		number: "02",
		title: "Clear about the details",
		description:
			"Product information and commercial relationships should be easy to understand.",
	},
	{
		number: "03",
		title: "Useful, not noisy",
		description:
			"Build helpful ways to explore and compare without inventing ratings or rankings.",
	},
];

export default function HomePage() {
	return (
		<>
			<section className="site-hero">
				<div className="site-container site-hero-grid">
					<div className="site-hero-copy">
						<p className="site-eyebrow">
							<span className="site-eyebrow-dot" />A more considered way to shop
						</p>
						<h1>
							Good choices <br />
							start with <em>clarity.</em>
						</h1>
						<p className="site-hero-description">
							ACOUSTIQUE is a storefront built for thoughtful discovery. We’re
							laying the foundations now; verified listings will appear when
							they’re ready.
						</p>
						<div className="site-hero-actions">
							<Link className="site-button site-button-primary" href="/shop">
								Explore the shop <ArrowRight aria-hidden="true" />
							</Link>
							<Link className="site-text-link" href="/about">
								How we’re building it <ArrowDownRight aria-hidden="true" />
							</Link>
						</div>
						<div className="site-hero-note">
							<Check aria-hidden="true" />
							<span>No products, prices, or reviews are fabricated.</span>
						</div>
					</div>
					<div className="site-hero-art" aria-hidden="true">
						<div className="site-art-topline">
							<span>THE ACOUSTIQUE APPROACH</span>
							<span>EST. IN THE MAKING</span>
						</div>
						<svg
							aria-hidden="true"
							className="site-art-mark"
							viewBox="0 0 280 280"
							fill="none"
						>
							<path
								d="M31 226 119 42h35l95 184h-52l-60-127-57 127H31Z"
								fill="currentColor"
							/>
							<path d="M92 174h105l-15 30H77l15-30Z" fill="#D8E66A" />
							<path
								d="M22 246h236"
								stroke="currentColor"
								strokeOpacity=".18"
								strokeWidth="1.5"
							/>
							<circle cx="238" cy="61" r="13" fill="#D8E66A" />
							<circle
								cx="238"
								cy="61"
								r="24"
								stroke="currentColor"
								strokeOpacity=".2"
							/>
							<path
								d="M211 61c-8 0-15 7-15 15m55-15c8 0 15 7 15 15"
								stroke="currentColor"
								strokeOpacity=".45"
								strokeWidth="2"
								strokeLinecap="round"
							/>
						</svg>
						<div className="site-art-caption">
							<span>01 / A CLEARER KIND OF STOREFRONT</span>
							<span>BUILT WITH INTENTION</span>
						</div>
						<div className="site-art-stamp">A</div>
					</div>
				</div>
			</section>

			<section className="site-section site-container">
				<div className="site-section-heading">
					<div>
						<p className="site-eyebrow">A better foundation</p>
						<h2>Shopping should feel considered.</h2>
					</div>
					<p className="site-section-intro">
						Not another wall of listings. ACOUSTIQUE is being shaped around
						trust, usefulness, and the details that help you decide.
					</p>
				</div>
				<div className="site-principles">
					{principles.map((principle) => (
						<article className="site-principle" key={principle.number}>
							<span className="site-principle-number">{principle.number}</span>
							<h3>{principle.title}</h3>
							<p>{principle.description}</p>
						</article>
					))}
				</div>
			</section>

			<section className="site-discovery">
				<div className="site-container site-discovery-inner">
					<div>
						<p className="site-eyebrow">The store is taking shape</p>
						<h2>Start with what matters to you.</h2>
						<p className="site-discovery-description">
							Explore the empty catalog, read how the project works, or see
							what’s needed before the assistant can help.
						</p>
					</div>
					<div className="site-discovery-links">
						<Link href="/categories">
							<span>Browse categories</span>
							<ArrowRight aria-hidden="true" />
						</Link>
						<Link href="/compare">
							<span>Compare products</span>
							<ArrowRight aria-hidden="true" />
						</Link>
						<Link href="/assistant">
							<span>Meet the assistant</span>
							<ArrowRight aria-hidden="true" />
						</Link>
					</div>
				</div>
			</section>

			<section className="site-container site-home-disclosure">
				<div className="site-disclosure-icon" aria-hidden="true">
					<span>A</span>
				</div>
				<div>
					<p className="site-eyebrow">A note on recommendations</p>
					<h2>Clear about how this storefront may earn.</h2>
					<p>
						Some links may be affiliate links in the future. ACOUSTIQUE may earn
						a commission from a purchase made through a marked link. Any price
						effects tied to an arrangement will be verified and disclosed before
						use. No affiliate links are configured in this first release.
					</p>
				</div>
				<Link className="site-text-link" href="/legal/affiliate-disclosure">
					Read the disclosure <ArrowRight aria-hidden="true" />
				</Link>
			</section>
		</>
	);
}
