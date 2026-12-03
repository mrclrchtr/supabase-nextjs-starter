import type { Metadata } from "next";
import { PageIntro } from "@/components/shared/acoustique-site";
import { BUSINESS_DETAILS } from "@/lib/business-details";

export const metadata: Metadata = {
	title: "Frequently asked questions",
	description:
		"Answers about the ACOUSTIQUE storefront, empty catalog, unconfigured assistant, and supplied contact details.",
};

const questions = [
	{
		question: "What can I buy here?",
		answer:
			"There are no verified products in the catalog yet. The shop and category pages are ready for real listings when they are supplied.",
	},
	{
		question: "Are the assistant and comparison tool active?",
		answer:
			"No. Comparison needs verified product details, and the AI assistant needs both a configured provider and catalog data. Neither is connected in this release.",
	},
	{
		question: "Does ACOUSTIQUE use affiliate links?",
		answer:
			"No affiliate links are configured in this first release. If affiliate links are added later, the relationship and any price effects will be verified and disclosed before use.",
	},
	{
		question: "How do I contact the business?",
		answer: `The supplied contact email is ${BUSINESS_DETAILS.contactEmail}. Its spelling and business ownership should be confirmed before launch. No postal address has been supplied.`,
	},
	{
		question: "Where can I find the privacy policy and terms?",
		answer:
			"Draft pages are available for review, but they are not final legal documents and should not be relied on until business details, deployment practices, and jurisdiction have been confirmed.",
	},
];

export default function FaqPage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Frequently asked questions"
				title="Straight answers, even while we’re building."
				description="The store is still in its foundation stage. Here’s what is—and isn’t—available today."
			/>
			<div className="site-faq-list">
				{questions.map(({ question, answer }) => (
					<details className="site-faq-item" key={question}>
						<summary>{question}</summary>
						<p>{answer}</p>
					</details>
				))}
			</div>
		</div>
	);
}
