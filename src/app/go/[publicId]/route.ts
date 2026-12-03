import { type NextRequest, NextResponse } from "next/server";
import { hasEnvVars } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

type AffiliateRedirectProps = {
	params: Promise<{ publicId: string }>;
};

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
	request: NextRequest,
	{ params }: AffiliateRedirectProps,
) {
	const { publicId } = await params;
	if (!uuidPattern.test(publicId)) {
		return NextResponse.json(
			{ error: "Affiliate link not found." },
			{ status: 404 },
		);
	}
	const source = campaignValue(request, "src");
	const medium = campaignValue(request, "medium");
	const campaign = campaignValue(request, "campaign");
	if ([source, medium, campaign].some((value) => value === undefined)) {
		return NextResponse.json(
			{ error: "Campaign values must be unique and 120 characters or fewer." },
			{ status: 400 },
		);
	}
	if (!hasEnvVars) {
		return NextResponse.json(
			{ error: "Affiliate links are not configured." },
			{ status: 503 },
		);
	}

	const supabase = await createClient();
	const { data: destination, error } = await supabase.rpc(
		"record_affiliate_click",
		{
			p_public_id: publicId,
			p_campaign_source: source ?? null,
			p_campaign_medium: medium ?? null,
			p_campaign_name: campaign ?? null,
			p_landing_path: sameOriginLandingPath(request),
		},
	);

	if (error || !destination) {
		if (error?.code === "P0002") {
			return NextResponse.json(
				{ error: "Affiliate link is unavailable." },
				{ status: 404 },
			);
		}
		if (error?.code === "P0003") {
			const response = NextResponse.json(
				{ error: "Too many affiliate link requests. Try again shortly." },
				{ status: 429 },
			);
			response.headers.set("Retry-After", "60");
			response.headers.set("Cache-Control", "no-store, max-age=0");
			return response;
		}
		console.error("Affiliate click could not be recorded", error);
		return NextResponse.json(
			{ error: "Affiliate link could not be processed." },
			{ status: 500 },
		);
	}

	try {
		const redirectUrl = new URL(destination);
		if (redirectUrl.protocol !== "https:") {
			throw new Error("Affiliate redirect is not HTTPS.");
		}
		const response = NextResponse.redirect(redirectUrl, { status: 302 });
		response.headers.set("Cache-Control", "no-store, max-age=0");
		response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
		return response;
	} catch (redirectError) {
		console.error("Affiliate destination failed URL validation", redirectError);
		return NextResponse.json(
			{ error: "Affiliate destination is invalid." },
			{ status: 500 },
		);
	}
}

function campaignValue(request: NextRequest, key: string) {
	const values = request.nextUrl.searchParams.getAll(key);
	if (values.length > 1) return undefined;
	const value = values[0] ?? null;
	if (value === null || value.length <= 120) return value;
	return undefined;
}

function sameOriginLandingPath(request: NextRequest) {
	const referer = request.headers.get("referer");
	if (!referer) return null;

	try {
		const url = new URL(referer);
		if (url.origin !== request.nextUrl.origin) return null;
		if (!url.pathname.startsWith("/products/")) return null;
		return url.pathname.slice(0, 500);
	} catch {
		return null;
	}
}
