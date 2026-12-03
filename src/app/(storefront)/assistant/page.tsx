import { Bot, CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import { PageIntro } from "@/components/shared/acoustique-site";

export const metadata: Metadata = {
	title: "Assistant",
	description:
		"The ACOUSTIQUE assistant is not connected to an AI provider and does not generate recommendations.",
};

export default function AssistantPage() {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="A helpful guide, in time"
				title="Meet the ACOUSTIQUE assistant."
				description="A useful shopping assistant starts with reliable catalog facts and a configured AI provider. Neither is connected in this release."
			/>
			<section
				className="site-assistant-card"
				aria-labelledby="assistant-status"
			>
				<div className="site-assistant-icon" aria-hidden="true">
					<Bot />
				</div>
				<div className="site-assistant-content">
					<p className="site-status-pill">
						<span />
						Not connected
					</p>
					<h2 id="assistant-status">This assistant is not live.</h2>
					<p>
						No AI provider or product catalog has been configured. This page
						doesn’t accept prompts or generate recommendations, and no
						conversation is being represented as a live AI session.
					</p>
					<div className="site-assistant-requirement">
						<CircleAlert aria-hidden="true" />
						<p>
							Before activation: configure a provider securely, connect verified
							catalog data, and explain how prompts are handled.
						</p>
					</div>
				</div>
			</section>
		</div>
	);
}
