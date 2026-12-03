import { CircleHelp, Mail } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/shared/acoustique-site";
import { BUSINESS_DETAILS } from "@/lib/business-details";

export const metadata: Metadata = {
	title: "Contact",
	description:
		"Contact ACOUSTIQUE using the supplied email address; verify spelling and ownership before launch.",
};

export default function ContactPage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Contact"
				title="Get in touch with ACOUSTIQUE."
				description="A business name and contact email have been supplied for this storefront."
			/>
			<section className="site-contact-card">
				<div className="site-empty-symbol" aria-hidden="true">
					<Mail />
				</div>
				<div>
					<h2>Email {BUSINESS_DETAILS.name}</h2>
					<p>
						This name and email were supplied for the project; confirm their
						spelling and business ownership before launch. No postal address has
						been provided.
					</p>
					<p>
						<a
							className="site-email-link"
							href={`mailto:${BUSINESS_DETAILS.contactEmail}`}
						>
							{BUSINESS_DETAILS.contactEmail}
						</a>
					</p>
					<Link className="site-text-link" href="/faq">
						Visit frequently asked questions <CircleHelp aria-hidden="true" />
					</Link>
				</div>
			</section>
		</div>
	);
}
