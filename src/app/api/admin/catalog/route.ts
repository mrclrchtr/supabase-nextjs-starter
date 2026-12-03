import { type NextRequest, NextResponse } from "next/server";
import { getCatalogAdminAccess } from "@/features/catalog/server/admin-access";
import {
	isHttpsUrl,
	isValidHostname,
	urlMatchesWebsite,
} from "@/features/catalog/server/affiliate-url";
import type {
	AffiliateAccountStatus,
	AffiliateNetwork,
	CatalogSourceType,
	ProductAvailability,
} from "@/lib/supabase/database.types";

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const networks: AffiliateNetwork[] = [
	"amazon_associates",
	"ebay_partner_network",
	"awin",
	"cj",
	"impact",
	"other",
];
const sourceTypes: CatalogSourceType[] = [
	"manual_verified",
	"merchant_provided",
	"official_feed",
	"user_submitted",
	"ai_generated",
];
const availabilityValues: ProductAvailability[] = [
	"in_stock",
	"out_of_stock",
	"preorder",
	"discontinued",
	"unknown",
];

export async function POST(request: NextRequest) {
	if (request.headers.get("origin") !== request.nextUrl.origin) {
		return new NextResponse("Cross-origin submission rejected.", {
			status: 403,
		});
	}

	const access = await getCatalogAdminAccess();
	if (!access.configured) {
		return new NextResponse("Supabase is not configured.", { status: 503 });
	}
	if (!access.userId) {
		return new NextResponse("Authentication required.", { status: 401 });
	}
	if (!access.isAdmin || !access.supabase) {
		return new NextResponse("Catalog administrator access required.", {
			status: 403,
		});
	}

	const form = await request.formData();
	const operation = field(form, "operation");
	const supabase = access.supabase;
	const userId = access.userId;
	let resultMessage = "Catalog record saved.";
	let databaseError: unknown = null;

	if (operation === "brand") {
		const name = field(form, "name");
		const slug = field(form, "slug");
		const websiteUrl = field(form, "website_url");
		if (!bounded(name, 1, 160) || !slugPattern.test(slug)) {
			return notice(request, "Enter a brand name and a valid slug.", "error");
		}
		const id = field(form, "id");
		if (id && !uuidPattern.test(id)) {
			return notice(request, "Choose a valid brand.", "error");
		}
		if (websiteUrl && !isHttpsUrl(websiteUrl)) {
			return notice(request, "Brand websites must use HTTPS.", "error");
		}
		const values = {
			name,
			slug,
			website_url: websiteUrl || null,
			is_active: form.has("is_active"),
		};
		const response = id
			? await supabase
					.from("brands")
					.update(values)
					.eq("id", id)
					.select("id")
					.maybeSingle()
			: await supabase.from("brands").insert(values);
		databaseError =
			response.error ??
			(id && !response.data ? new Error("Brand not found.") : null);
		resultMessage = id ? "Brand updated." : "Brand created.";
	} else if (operation === "category") {
		const name = field(form, "name");
		const slug = field(form, "slug");
		const parentId = field(form, "parent_id");
		const description = field(form, "description");
		if (!bounded(name, 1, 120) || !slugPattern.test(slug)) {
			return notice(
				request,
				"Enter a category name and a valid slug.",
				"error",
			);
		}
		const id = field(form, "id");
		if (id && !uuidPattern.test(id)) {
			return notice(request, "Choose a valid category.", "error");
		}
		if (parentId && !uuidPattern.test(parentId)) {
			return notice(request, "Choose a valid parent category.", "error");
		}
		const values = {
			name,
			slug,
			parent_id: parentId || null,
			description: description || null,
			is_active: form.has("is_active"),
		};
		const response = id
			? await supabase
					.from("categories")
					.update(values)
					.eq("id", id)
					.select("id")
					.maybeSingle()
			: await supabase.from("categories").insert(values);
		databaseError =
			response.error ??
			(id && !response.data ? new Error("Category not found.") : null);
		resultMessage = id ? "Category updated." : "Category created.";
	} else if (operation === "merchant") {
		const name = field(form, "name");
		const websiteUrl = field(form, "website_url");
		if (!bounded(name, 1, 160) || !isHttpsUrl(websiteUrl)) {
			return notice(
				request,
				"Enter a merchant name and HTTPS website.",
				"error",
			);
		}
		const id = field(form, "id");
		if (id && !uuidPattern.test(id)) {
			return notice(request, "Choose a valid merchant.", "error");
		}
		const values = {
			name,
			website_url: websiteUrl,
			integration_type: "manual" as const,
			is_active: form.has("is_active"),
		};
		const response = id
			? await supabase
					.from("merchants")
					.update(values)
					.eq("id", id)
					.select("id")
					.maybeSingle()
			: await supabase.from("merchants").insert(values);
		databaseError =
			response.error ??
			(id && !response.data ? new Error("Merchant not found.") : null);
		resultMessage = id ? "Merchant updated." : "Merchant created.";
	} else if (operation === "market") {
		const merchantId = field(form, "merchant_id");
		const countryCode = field(form, "country_code").toUpperCase();
		const currencyCode = field(form, "currency_code").toUpperCase();
		if (
			!uuidPattern.test(merchantId) ||
			!/^[A-Z]{2}$/.test(countryCode) ||
			!isSupportedCurrency(currencyCode)
		) {
			return notice(
				request,
				"Enter a valid merchant, market, and currency.",
				"error",
			);
		}
		const id = field(form, "id");
		if (id && !uuidPattern.test(id)) {
			return notice(request, "Choose a valid merchant market.", "error");
		}
		const values = {
			merchant_id: merchantId,
			country_code: countryCode,
			currency_code: currencyCode,
			is_active: form.has("is_active"),
		};
		const response = id
			? await supabase
					.from("merchant_markets")
					.update(values)
					.eq("id", id)
					.select("id")
					.maybeSingle()
			: await supabase.from("merchant_markets").insert(values);
		databaseError =
			response.error ??
			(id && !response.data ? new Error("Market not found.") : null);
		resultMessage = id
			? "Merchant market updated."
			: "Merchant market created.";
	} else if (operation === "source") {
		const sourceType = field(form, "source_type") as CatalogSourceType;
		const name = field(form, "name");
		const sourceUrl = field(form, "source_url");
		const merchantId = field(form, "merchant_id");
		if (
			!sourceTypes.includes(sourceType) ||
			!bounded(name, 1, 200) ||
			!isHttpsUrl(sourceUrl) ||
			(sourceType === "merchant_provided" && !uuidPattern.test(merchantId))
		) {
			return notice(
				request,
				"Complete the source details with an HTTPS URL.",
				"error",
			);
		}
		if (sourceType === "merchant_provided") {
			const { data: merchant, error: merchantError } = await supabase
				.from("merchants")
				.select("website_url")
				.eq("id", merchantId)
				.maybeSingle();
			if (
				merchantError ||
				!merchant ||
				!urlMatchesWebsite(sourceUrl, merchant.website_url)
			) {
				return notice(
					request,
					"Merchant-provided source URLs must match that merchant’s website.",
					"error",
				);
			}
		}
		const response = await supabase.from("data_sources").insert({
			source_type: sourceType,
			name,
			source_url: sourceUrl,
			merchant_id: sourceType === "merchant_provided" ? merchantId : null,
			created_by: userId,
		});
		databaseError = response.error;
		resultMessage = "Product data source recorded.";
	} else if (operation === "product") {
		const name = field(form, "name");
		const slug = field(form, "slug");
		const sourceName = field(form, "source_name");
		const sourceUrl = field(form, "source_url");
		const brandId = field(form, "brand_id");
		const categoryId = field(form, "category_id");
		if (
			!bounded(name, 1, 240) ||
			!slugPattern.test(slug) ||
			!bounded(sourceName, 1, 200) ||
			!isHttpsUrl(sourceUrl) ||
			(brandId && !uuidPattern.test(brandId)) ||
			(categoryId && !uuidPattern.test(categoryId))
		) {
			return notice(
				request,
				"Complete the product and source details.",
				"error",
			);
		}
		const { error } = await supabase.rpc("admin_create_product", {
			p_name: name,
			p_slug: slug,
			p_source_name: sourceName,
			p_source_url: sourceUrl,
			p_model_number: field(form, "model_number") || null,
			p_description: field(form, "description") || null,
			p_brand_id: brandId || null,
			p_category_id: categoryId || null,
		});
		databaseError = error;
		resultMessage = "Draft product created with a pending source review.";
	} else if (operation === "update-product") {
		const productId = field(form, "product_id");
		const name = field(form, "name");
		const slug = field(form, "slug");
		const brandId = field(form, "brand_id");
		if (
			!uuidPattern.test(productId) ||
			!bounded(name, 1, 240) ||
			!slugPattern.test(slug) ||
			(brandId && !uuidPattern.test(brandId))
		) {
			return notice(request, "Enter valid product details.", "error");
		}
		const { error } = await supabase.rpc("admin_update_product", {
			p_product_id: productId,
			p_name: name,
			p_slug: slug,
			p_model_number: field(form, "model_number") || null,
			p_description: field(form, "description") || null,
			p_brand_id: brandId || null,
		});
		databaseError = error;
		resultMessage =
			"Product updated and returned to draft pending a fresh source review.";
	} else if (operation === "verify-product") {
		const productId = field(form, "product_id");
		if (!uuidPattern.test(productId)) {
			return notice(request, "Choose a valid product.", "error");
		}
		const { error } = await supabase.rpc("admin_verify_product", {
			p_product_id: productId,
		});
		databaseError = error;
		resultMessage = "Product source verified and product published.";
	} else if (operation === "archive-product") {
		const productId = field(form, "product_id");
		if (!uuidPattern.test(productId)) {
			return notice(request, "Choose a valid product.", "error");
		}
		const { error } = await supabase.rpc("admin_archive_product", {
			p_product_id: productId,
		});
		databaseError = error;
		resultMessage = "Product archived.";
	} else if (operation === "add-product-source") {
		const productId = field(form, "product_id");
		const sourceId = field(form, "source_id");
		if (!uuidPattern.test(productId) || !uuidPattern.test(sourceId)) {
			return notice(
				request,
				"Choose a valid product and data source.",
				"error",
			);
		}
		const { data: source, error: sourceError } = await supabase
			.from("data_sources")
			.select("id, source_type, source_url")
			.eq("id", sourceId)
			.maybeSingle();
		if (
			sourceError ||
			!source ||
			!source.source_url ||
			source.source_type === "ai_generated"
		) {
			return notice(
				request,
				"Choose a reviewable source with a source URL.",
				"error",
			);
		}
		const { error } = await supabase.rpc("admin_add_product_source", {
			p_product_id: productId,
			p_data_source_id: sourceId,
		});
		databaseError = error;
		resultMessage = "Pending source added to the product.";
	} else if (operation === "specification") {
		const productId = field(form, "product_id");
		const sourceId = field(form, "source_id");
		const name = field(form, "name");
		const value = field(form, "value");
		const unit = field(form, "unit");
		if (
			!uuidPattern.test(productId) ||
			!uuidPattern.test(sourceId) ||
			!bounded(name, 1, 120) ||
			!bounded(value, 1, 1000) ||
			unit.length > 40
		) {
			return notice(request, "Complete the specification details.", "error");
		}
		const { data: source, error: sourceError } = await supabase
			.from("data_sources")
			.select("id, source_type, source_url")
			.eq("id", sourceId)
			.maybeSingle();
		if (
			sourceError ||
			!source ||
			!source.source_url ||
			source.source_type === "ai_generated"
		) {
			return notice(
				request,
				"Choose a reviewable source with a source URL.",
				"error",
			);
		}
		const verified = form.has("verified");
		const { error } = await supabase.rpc("admin_create_product_specification", {
			p_product_id: productId,
			p_data_source_id: sourceId,
			p_name: name,
			p_value: value,
			p_unit: unit || null,
			p_verified: verified,
		});
		databaseError = error;
		resultMessage = verified
			? "Verified product specification recorded."
			: "Pending product specification recorded.";
	} else if (operation === "image") {
		const productId = field(form, "product_id");
		const sourceId = field(form, "source_id");
		const imageUrl = field(form, "image_url");
		const altText = field(form, "alt_text");
		if (
			!uuidPattern.test(productId) ||
			!uuidPattern.test(sourceId) ||
			!isHttpsUrl(imageUrl) ||
			!bounded(altText, 1, 240)
		) {
			return notice(request, "Complete the image and source details.", "error");
		}
		const { data: source, error: sourceError } = await supabase
			.from("data_sources")
			.select("id, source_type, source_url")
			.eq("id", sourceId)
			.maybeSingle();
		if (
			sourceError ||
			!source ||
			!source.source_url ||
			source.source_type === "ai_generated"
		) {
			return notice(request, "Choose a reviewable image source.", "error");
		}
		const { error } = await supabase.from("product_images").insert({
			product_id: productId,
			data_source_id: sourceId,
			image_url: imageUrl,
			alt_text: altText,
			is_primary: form.has("is_primary"),
		});
		databaseError = error;
		resultMessage = "Product image and its source were recorded.";
	} else if (operation === "offer") {
		const productId = field(form, "product_id");
		const marketId = field(form, "market_id");
		const sourceName = field(form, "source_name");
		const productUrl = field(form, "product_url");
		const priceText = field(form, "price");
		const availability = field(form, "availability") as ProductAvailability;
		const sku = field(form, "merchant_sku");
		const price = priceText ? Number(priceText) : null;
		if (
			!uuidPattern.test(productId) ||
			!uuidPattern.test(marketId) ||
			!bounded(sourceName, 1, 200) ||
			!isHttpsUrl(productUrl) ||
			!availabilityValues.includes(availability) ||
			(price !== null &&
				(!Number.isFinite(price) ||
					price < 0 ||
					!/^\d+(\.\d{1,2})?$/.test(priceText))) ||
			sku.length > 160
		) {
			return notice(
				request,
				"Complete the offer details with a valid price and source.",
				"error",
			);
		}
		const { data: market, error: marketError } = await supabase
			.from("merchant_markets")
			.select("id, merchant_id")
			.eq("id", marketId)
			.maybeSingle();
		if (marketError || !market) {
			return notice(request, "Choose an active merchant market.", "error");
		}
		const { data: merchant, error: merchantError } = await supabase
			.from("merchants")
			.select("website_url")
			.eq("id", market.merchant_id)
			.eq("is_active", true)
			.maybeSingle();
		if (
			merchantError ||
			!merchant ||
			!urlMatchesWebsite(productUrl, merchant.website_url)
		) {
			return notice(
				request,
				"The product URL must use the active merchant’s verified website host.",
				"error",
			);
		}
		const { error } = await supabase.rpc("admin_create_offer", {
			p_product_id: productId,
			p_merchant_market_id: marketId,
			p_source_name: sourceName,
			p_product_url: productUrl,
			p_price: price,
			p_availability: availability,
			p_merchant_sku: sku || null,
		});
		databaseError = error;
		resultMessage =
			"Draft merchant offer and initial price observation recorded.";
	} else if (operation === "update-price") {
		const offerId = field(form, "offer_id");
		const sourceId = field(form, "source_id");
		const priceText = field(form, "price");
		const availability = field(form, "availability") as ProductAvailability;
		const price = priceText ? Number(priceText) : null;
		if (
			!uuidPattern.test(offerId) ||
			!uuidPattern.test(sourceId) ||
			!availabilityValues.includes(availability) ||
			(price !== null &&
				(!Number.isFinite(price) ||
					price < 0 ||
					!/^\d+(\.\d{1,2})?$/.test(priceText)))
		) {
			return notice(
				request,
				"Enter a valid offer price, source, and availability.",
				"error",
			);
		}
		const { error } = await supabase.rpc("update_offer_price", {
			p_offer_id: offerId,
			p_price: price,
			p_availability: availability,
			p_source_id: sourceId,
		});
		databaseError = error;
		resultMessage = "Offer price and source observation updated.";
	} else if (operation === "verify-offer") {
		const offerId = field(form, "offer_id");
		if (!uuidPattern.test(offerId)) {
			return notice(request, "Choose a valid offer.", "error");
		}
		const { error } = await supabase.rpc("admin_verify_offer", {
			p_offer_id: offerId,
		});
		databaseError = error;
		resultMessage = "Merchant offer verified and published.";
	} else if (operation === "affiliate-account") {
		const network = field(form, "network") as AffiliateNetwork;
		const status = field(form, "account_status") as AffiliateAccountStatus;
		const approved = status === "approved";
		if (
			!networks.includes(network) ||
			!["not_configured", "pending", "approved", "suspended"].includes(status)
		) {
			return notice(
				request,
				"Choose a valid affiliate network status.",
				"error",
			);
		}
		if (approved && !form.has("approval_confirmed")) {
			return notice(
				request,
				"Confirm that network approval was checked in the account.",
				"error",
			);
		}
		const { error } = await supabase.from("affiliate_network_accounts").upsert({
			network,
			account_status: status,
			approval_verified_at: approved ? new Date().toISOString() : null,
			approval_verified_by: approved ? userId : null,
		});
		databaseError = error;
		resultMessage = "Affiliate network account status updated.";
	} else if (operation === "tracking-host") {
		const network = field(form, "network") as AffiliateNetwork;
		const hostname = field(form, "hostname").toLowerCase();
		const evidenceUrl = field(form, "evidence_url");
		if (
			!networks.includes(network) ||
			!isValidHostname(hostname) ||
			!isHttpsUrl(evidenceUrl)
		) {
			return notice(
				request,
				"Enter a verified host and HTTPS evidence URL.",
				"error",
			);
		}
		const { error } = await supabase.from("affiliate_tracking_hosts").insert({
			network,
			hostname,
			evidence_url: evidenceUrl,
			verified_by: userId,
		});
		databaseError = error;
		resultMessage = "Verified tracking host recorded.";
	} else if (operation === "tracking-host-status") {
		const network = field(form, "network") as AffiliateNetwork;
		const hostname = field(form, "hostname").toLowerCase();
		const isActive = field(form, "is_active");
		if (
			!networks.includes(network) ||
			!isValidHostname(hostname) ||
			(isActive !== "true" && isActive !== "false")
		) {
			return notice(request, "Choose a valid tracking host status.", "error");
		}
		const response = await supabase
			.from("affiliate_tracking_hosts")
			.update({ is_active: isActive === "true" })
			.eq("network", network)
			.eq("hostname", hostname)
			.select("hostname")
			.maybeSingle();
		databaseError =
			response.error ??
			(!response.data ? new Error("Tracking host not found.") : null);
		resultMessage =
			isActive === "true"
				? "Tracking host reactivated; associated links remain paused."
				: "Tracking host disabled and associated active links paused.";
	} else if (operation === "affiliate-link") {
		const offerId = field(form, "offer_id");
		const network = field(form, "network") as AffiliateNetwork;
		const destinationUrl = field(form, "destination_url");
		const trackingUrl = field(form, "tracking_url");
		const trackingHost = field(form, "tracking_host").toLowerCase();
		if (
			!uuidPattern.test(offerId) ||
			!networks.includes(network) ||
			!isHttpsUrl(destinationUrl) ||
			(trackingUrl && !isHttpsUrl(trackingUrl))
		) {
			return notice(
				request,
				"Enter an offer, network, and valid HTTPS URLs.",
				"error",
			);
		}
		const { data: offer, error: offerError } = await supabase
			.from("product_offers")
			.select("merchant_market_id")
			.eq("id", offerId)
			.maybeSingle();
		if (offerError || !offer) {
			return notice(request, "Choose a valid merchant offer.", "error");
		}
		const { data: market } = await supabase
			.from("merchant_markets")
			.select("merchant_id")
			.eq("id", offer.merchant_market_id)
			.maybeSingle();
		if (!market) {
			return notice(
				request,
				"The offer has no available merchant market.",
				"error",
			);
		}
		const { data: merchant } = await supabase
			.from("merchants")
			.select("website_url")
			.eq("id", market.merchant_id)
			.maybeSingle();
		if (!merchant || !urlMatchesWebsite(destinationUrl, merchant.website_url)) {
			return notice(
				request,
				"Destination must match the merchant’s recorded website.",
				"error",
			);
		}
		if (trackingUrl) {
			if (!isValidHostname(trackingHost)) {
				return notice(request, "Choose a verified tracking host.", "error");
			}
			const { data: host } = await supabase
				.from("affiliate_tracking_hosts")
				.select("hostname")
				.eq("network", network)
				.eq("hostname", trackingHost)
				.maybeSingle();
			if (
				!host ||
				new URL(trackingUrl).hostname.toLowerCase() !== host.hostname
			) {
				return notice(
					request,
					"Tracking URL must match a documented host verified for that network.",
					"error",
				);
			}
		}
		const { error } = await supabase.from("affiliate_links").insert({
			offer_id: offerId,
			network,
			destination_url: destinationUrl,
			tracking_url: trackingUrl || null,
			tracking_host: trackingUrl ? trackingHost : null,
			status: "draft",
		});
		databaseError = error;
		resultMessage = "Affiliate link saved as a draft; it is not active.";
	} else if (operation === "activate-affiliate-link") {
		const linkId = field(form, "link_id");
		if (!uuidPattern.test(linkId)) {
			return notice(request, "Choose a valid affiliate link.", "error");
		}
		const response = await supabase
			.from("affiliate_links")
			.update({ status: "active" })
			.eq("id", linkId)
			.select("id")
			.maybeSingle();
		databaseError =
			response.error ??
			(!response.data ? new Error("Affiliate link not found.") : null);
		resultMessage =
			"Affiliate link activated after its account approval and tracking host checks.";
	} else if (operation === "pause-affiliate-link") {
		const linkId = field(form, "link_id");
		if (!uuidPattern.test(linkId)) {
			return notice(request, "Choose a valid affiliate link.", "error");
		}
		const response = await supabase
			.from("affiliate_links")
			.update({ status: "paused" })
			.eq("id", linkId)
			.select("id")
			.maybeSingle();
		databaseError =
			response.error ??
			(!response.data ? new Error("Affiliate link not found.") : null);
		resultMessage = "Affiliate link paused.";
	} else if (operation === "record-affiliate-check") {
		const linkId = field(form, "link_id");
		const result = field(form, "check_result");
		const statusText = field(form, "http_status");
		const note = field(form, "validation_note");
		const statusCode = statusText ? Number(statusText) : null;
		if (
			!uuidPattern.test(linkId) ||
			(result !== "working" && result !== "broken") ||
			(statusCode !== null &&
				(!Number.isInteger(statusCode) ||
					statusCode < 100 ||
					statusCode > 599)) ||
			!bounded(note, 1, 500)
		) {
			return notice(
				request,
				"Record a manual check result, a valid HTTP status if known, and a short note.",
				"error",
			);
		}
		const response = await supabase
			.from("affiliate_links")
			.update({
				status: result === "broken" ? "broken" : "paused",
				last_checked_at: new Date().toISOString(),
				last_http_status: statusCode,
				validation_note: `Manual check: ${note}`,
			})
			.eq("id", linkId)
			.select("id")
			.maybeSingle();
		databaseError =
			response.error ??
			(!response.data ? new Error("Affiliate link not found.") : null);
		resultMessage =
			result === "broken"
				? "Link marked broken and disabled."
				: "Manual check recorded; link remains paused until reactivated.";
	} else {
		return notice(request, "Unsupported catalog operation.", "error");
	}

	if (databaseError) {
		console.error("Catalog administrator operation failed", databaseError);
		return notice(
			request,
			"Catalog operation failed. Check the selected record and its source, then try again.",
			"error",
		);
	}

	return notice(request, resultMessage, "success");
}

function field(form: FormData, name: string) {
	const value = form.get(name);
	return typeof value === "string" ? value.trim() : "";
}

function bounded(value: string, minimum: number, maximum: number) {
	return value.length >= minimum && value.length <= maximum;
}

function isSupportedCurrency(value: string) {
	if (!/^[A-Z]{3}$/.test(value)) return false;
	try {
		new Intl.NumberFormat("en", { style: "currency", currency: value });
		return true;
	} catch {
		return false;
	}
}

function notice(
	request: NextRequest,
	message: string,
	kind: "success" | "error",
) {
	const url = new URL("/admin", request.url);
	url.searchParams.set("notice", message);
	url.searchParams.set("kind", kind);
	return NextResponse.redirect(url, { status: 303 });
}
