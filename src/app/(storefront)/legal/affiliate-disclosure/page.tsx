import type { Metadata } from "next";
import {
	LegalDraftNotice,
	PageIntro,
} from "@/components/shared/acoustique-site";

export const metadata: Metadata = {
	title: "Affiliate disclosure",
	description:
		"The current affiliate status and planned disclosure approach for ACOUSTIQUE.",
};

export default function AffiliateDisclosurePage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Affiliate disclosure"
				title="Our commercial relationships should be clear."
				description="A plain-language disclosure of the current status and the policy intended for any future affiliate links."
			/>
			<LegalDraftNotice />
			<div className="site-legal-draft">
				<h2>Current status</h2>
				<p>
					No affiliate links are configured in this first release. No product
					recommendations, merchant relationships, or commissions are claimed
					here.
				</p>
				<h2>If affiliate links are introduced</h2>
				<p>
					Links that may earn ACOUSTIQUE a commission will be clearly
					identified. Any price effects tied to an affiliate arrangement will be
					verified and disclosed before use. Commercial relationships will not
					be represented as customer ratings or independent reviews.
				</p>
				<p>
					The supplied business name and contact email must be verified, the
					legal entity and jurisdiction confirmed, and this disclosure reviewed
					before affiliate activity begins.
				</p>
			</div>
		</div>
	);
}
