import type { Metadata } from "next";
import {
	LegalDraftNotice,
	PageIntro,
} from "@/components/shared/acoustique-site";
import { BUSINESS_DETAILS } from "@/lib/business-details";

export const metadata: Metadata = {
	title: "Terms of use draft",
	description:
		"Incomplete draft terms of use; not final legal terms and not ready to rely on.",
};

export default function TermsDraftPage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Legal draft"
				title="Terms of use"
				description="A draft outline only. These terms have not been completed or reviewed."
			/>
			<LegalDraftNotice />
			<div className="site-legal-draft">
				<p className="site-legal-placeholder">
					Supplied business name: {BUSINESS_DETAILS.name}. Supplied contact
					email: {BUSINESS_DETAILS.contactEmail}. Legal entity, registration
					details, and address remain unconfirmed.
				</p>
				<h2>Items requiring confirmation</h2>
				<ul>
					<li>[Identify the contracting business and effective date.]</li>
					<li>
						[Describe the service, purchase flow, and whether ACOUSTIQUE is a
						seller, publisher, or referral service.]
					</li>
					<li>
						[Set out user terms, intellectual property, liability, and dispute
						handling after jurisdiction is confirmed.]
					</li>
					<li>
						[Explain any third-party merchant terms that apply to purchases.]
					</li>
					<li>
						[Verify the supplied contact email, provide any remaining business
						contact details, and obtain legal review.]
					</li>
				</ul>
				<p>
					No governing law or jurisdiction is specified in this draft. Do not
					publish or rely on it as final terms.
				</p>
			</div>
		</div>
	);
}
