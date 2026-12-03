import type { Metadata } from "next";
import {
	LegalDraftNotice,
	PageIntro,
} from "@/components/shared/acoustique-site";
import { BUSINESS_DETAILS } from "@/lib/business-details";

export const metadata: Metadata = {
	title: "Privacy notice draft",
	description:
		"An incomplete privacy notice draft for review; it does not describe the deployed service's final data practices.",
};

export default function PrivacyDraftPage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Legal draft"
				title="Privacy notice"
				description="A draft outline only. It is not a statement of the live service’s data practices."
			/>
			<LegalDraftNotice />
			<div className="site-legal-draft">
				<p className="site-legal-placeholder">
					Supplied business name: {BUSINESS_DETAILS.name}. Supplied contact
					email: {BUSINESS_DETAILS.contactEmail}. Confirm spelling and legal
					identity.
				</p>
				<h2>What this draft must cover</h2>
				<p>
					Before publication, document the actual information collected by the
					deployed service, why it is collected, how long it is retained, and
					which providers process it.
				</p>
				<ul>
					<li>
						The application code includes Vercel Analytics and theme
						preferences. Confirm their production behavior and document any
						related collection or storage before launch.
					</li>
					<li>
						[Name each data processor and describe its role after deployment
						configuration is known.]
					</li>
					<li>
						[Describe retention, deletion, user choices, and applicable rights
						after jurisdiction is confirmed.]
					</li>
					<li>
						[Verify the supplied contact email, confirm any required business
						contact details, and add an effective date.]
					</li>
				</ul>
				<p>
					No jurisdiction, data practices, or security guarantees are asserted
					by this draft. Obtain qualified legal review before use.
				</p>
			</div>
		</div>
	);
}
