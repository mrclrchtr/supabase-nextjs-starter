import type { Metadata } from "next";
import { PageIntro } from "@/components/shared/acoustique-site";
import { BUSINESS_DETAILS } from "@/lib/business-details";

export const metadata: Metadata = {
	title: "About",
	description:
		"Learn how ACOUSTIQUE is building a considered storefront with clear, verified information.",
};

export default function AboutPage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="About ACOUSTIQUE"
				title="A storefront that ships, scales, and sells."
				description="ACOUSTIQUE is being built as a practical, considered shopping experience—one that earns trust with clear information rather than noise."
			/>
			<div className="site-prose">
				<section>
					<p className="site-eyebrow">The idea</p>
					<h2>Useful choices need a little more care.</h2>
					<p>
						The product foundation is here: browsing routes, search, comparison,
						and space for an assistant. The catalog is not. Until product
						sources and details are verified, we’d rather show an honest empty
						state than imply that products, merchants, ratings, or reviews
						exist.
					</p>
				</section>
				<section>
					<p className="site-eyebrow">The project</p>
					<h2>Business details, as supplied.</h2>
					<p>
						The supplied business name is {BUSINESS_DETAILS.name}, and the
						supplied contact email is {BUSINESS_DETAILS.contactEmail}. Their
						spelling and ownership have not been independently verified. Legal
						entity details, operating location, jurisdiction, and postal address
						have not been supplied.
					</p>
				</section>
			</div>
		</div>
	);
}
