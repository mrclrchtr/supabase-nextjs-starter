import { hasEnvVars } from "@/lib/env";
import type { ProductAvailability } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type CatalogProduct = {
	id: string;
	brand_id: string | null;
	brand_name: string | null;
	brand_slug: string | null;
	slug: string;
	name: string;
	model_number: string | null;
	description: string | null;
	verification_status: string;
	verified_at: string | null;
	created_at: string;
	image_url: string | null;
	image_alt_text: string | null;
};

export type CatalogCategory = {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	parent_id: string | null;
	sort_order: number;
};

export type CatalogProductDetail = CatalogProduct & {
	specifications: Array<{
		id: string;
		name: string;
		value: string;
		unit: string | null;
		sort_order: number;
	}>;
	images: Array<{
		id: string;
		image_url: string;
		alt_text: string;
		is_primary: boolean;
		sort_order: number;
	}>;
	categories: Array<{ name: string; slug: string }>;
	offers: Array<{
		id: string;
		merchant_market_id: string;
		merchant_name: string;
		country_code: string;
		currency_code: string;
		product_url: string;
		affiliate_url: string;
		price: number | null;
		availability: ProductAvailability;
		last_seen_at: string | null;
	}>;
};

export type CatalogSearchFilters = {
	query?: string | null;
	categorySlug?: string | null;
	brandSlug?: string | null;
	availability?: ProductAvailability | null;
	currencyCode?: string | null;
	sort?: "name" | "newest" | "price_low" | "price_high";
	limit?: number;
	offset?: number;
};

export async function searchCatalogProducts(
	filters: CatalogSearchFilters = {},
): Promise<CatalogProduct[]> {
	if (!hasEnvVars) return [];

	const supabase = await createClient();
	const { data, error } = await supabase.rpc("search_catalog_products", {
		p_query: filters.query ?? null,
		p_category_slug: filters.categorySlug ?? null,
		p_brand_slug: filters.brandSlug ?? null,
		p_availability: filters.availability ?? null,
		p_currency_code: filters.currencyCode ?? null,
		p_sort: filters.sort ?? "name",
		p_limit: filters.limit ?? 24,
		p_offset: filters.offset ?? 0,
	});

	if (error) {
		throw new Error(`Catalog search failed: ${error.message}`);
	}

	const products = data ?? [];
	const brandIds = Array.from(
		new Set(
			products
				.map((product) => product.brand_id)
				.filter((brandId): brandId is string => brandId !== null),
		),
	);

	if (brandIds.length === 0) {
		return products.map((product) => ({
			...product,
			brand_name: null,
			brand_slug: null,
		}));
	}

	const { data: brands, error: brandsError } = await supabase
		.from("brands")
		.select("id, name, slug")
		.in("id", brandIds);

	if (brandsError) {
		throw new Error(`Could not load catalog brands: ${brandsError.message}`);
	}

	const brandsById = new Map((brands ?? []).map((brand) => [brand.id, brand]));
	return products.map((product) => {
		const brand = product.brand_id
			? brandsById.get(product.brand_id)
			: undefined;
		return {
			...product,
			brand_name: brand?.name ?? null,
			brand_slug: brand?.slug ?? null,
		};
	});
}

export async function getActiveCatalogCategories(): Promise<CatalogCategory[]> {
	if (!hasEnvVars) return [];

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("categories")
		.select("id, name, slug, description, parent_id, sort_order")
		.eq("is_active", true)
		.order("sort_order")
		.order("name");

	if (error) {
		throw new Error(`Could not load catalog categories: ${error.message}`);
	}

	return data ?? [];
}

export async function getActiveCatalogBrands() {
	if (!hasEnvVars) return [];

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("brands")
		.select("id, name, slug")
		.eq("is_active", true)
		.order("name");

	if (error) {
		throw new Error(`Could not load catalog brands: ${error.message}`);
	}

	return data ?? [];
}

export async function getActiveCatalogCurrencies(): Promise<string[]> {
	if (!hasEnvVars) return [];

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("merchant_markets")
		.select("currency_code")
		.eq("is_active", true);

	if (error) {
		throw new Error(`Could not load catalog currencies: ${error.message}`);
	}

	return Array.from(
		new Set((data ?? []).map((market) => market.currency_code)),
	).sort();
}

export async function getPublicProductBySlug(
	slug: string,
): Promise<CatalogProductDetail | null> {
	if (!hasEnvVars) return null;

	const supabase = await createClient();
	const { data: product, error: productError } = await supabase
		.from("products")
		.select(
			"id, brand_id, slug, name, model_number, description, verification_status, verified_at, created_at",
		)
		.eq("slug", slug)
		.eq("status", "published")
		.eq("verification_status", "verified")
		.maybeSingle();

	if (productError) {
		throw new Error(`Could not load product: ${productError.message}`);
	}
	if (!product) return null;

	const [
		{ data: categories, error: categoriesError },
		{ data: categoryLinks, error: categoryLinksError },
		{ data: specifications, error: specificationsError },
		{ data: images, error: imagesError },
		{ data: offers, error: offersError },
		{ data: brand, error: brandError },
	] = await Promise.all([
		supabase
			.from("categories")
			.select("id, name, slug")
			.eq("is_active", true)
			.order("name"),
		supabase
			.from("product_categories")
			.select("category_id")
			.eq("product_id", product.id),
		supabase
			.from("product_specifications")
			.select("id, name, value, unit, sort_order")
			.eq("product_id", product.id)
			.eq("verification_status", "verified")
			.order("sort_order"),
		supabase
			.from("product_images")
			.select("id, image_url, alt_text, is_primary, sort_order")
			.eq("product_id", product.id)
			.order("is_primary", { ascending: false })
			.order("sort_order"),
		supabase
			.from("product_offers")
			.select(
				"id, merchant_market_id, product_url, price, availability, last_seen_at",
			)
			.eq("product_id", product.id)
			.eq("status", "published")
			.eq("verification_status", "verified")
			.order("price", { ascending: true, nullsFirst: false }),
		product.brand_id
			? supabase
					.from("brands")
					.select("id, name, slug")
					.eq("id", product.brand_id)
					.maybeSingle()
			: Promise.resolve({ data: null, error: null }),
	]);

	if (
		categoriesError ||
		categoryLinksError ||
		specificationsError ||
		imagesError ||
		offersError ||
		brandError
	) {
		throw new Error(
			"Could not load complete product details from the verified catalog.",
		);
	}

	const categoryIds = new Set(
		(categoryLinks ?? []).map((category) => category.category_id),
	);
	const categoryList = (categories ?? []).filter((category) =>
		categoryIds.has(category.id),
	);
	const marketsById = new Map<
		string,
		{
			merchant_id: string;
			country_code: string;
			currency_code: string;
		}
	>();
	const marketIds = Array.from(
		new Set((offers ?? []).map((offer) => offer.merchant_market_id)),
	);

	if (marketIds.length > 0) {
		const { data: markets, error: marketsError } = await supabase
			.from("merchant_markets")
			.select("id, merchant_id, country_code, currency_code")
			.in("id", marketIds);

		if (marketsError) {
			throw new Error(
				`Could not load merchant markets: ${marketsError.message}`,
			);
		}

		for (const market of markets ?? []) {
			marketsById.set(market.id, market);
		}
	}

	const merchantIds = Array.from(
		new Set(
			Array.from(marketsById.values()).map((market) => market.merchant_id),
		),
	);
	const merchantsById = new Map<string, string>();

	if (merchantIds.length > 0) {
		const { data: merchants, error: merchantsError } = await supabase
			.from("merchants")
			.select("id, name")
			.in("id", merchantIds)
			.eq("is_active", true);

		if (merchantsError) {
			throw new Error(`Could not load merchants: ${merchantsError.message}`);
		}

		for (const merchant of merchants ?? []) {
			merchantsById.set(merchant.id, merchant.name);
		}
	}

	const affiliateUrlsByOfferId = new Map<string, string>();
	const offerIds = Array.from(new Set((offers ?? []).map((offer) => offer.id)));
	if (offerIds.length > 0) {
		const { data: affiliateLinks, error: affiliateLinksError } = await supabase
			.from("affiliate_links")
			.select("offer_id, public_id")
			.in("offer_id", offerIds)
			.order("public_id");

		if (affiliateLinksError) {
			throw new Error(
				`Could not load eligible affiliate links: ${affiliateLinksError.message}`,
			);
		}

		for (const link of affiliateLinks ?? []) {
			if (!affiliateUrlsByOfferId.has(link.offer_id)) {
				affiliateUrlsByOfferId.set(link.offer_id, `/go/${link.public_id}`);
			}
		}
	}

	return {
		...product,
		brand_name: brand?.name ?? null,
		brand_slug: brand?.slug ?? null,
		image_url: images?.[0]?.image_url ?? null,
		image_alt_text: images?.[0]?.alt_text ?? null,
		specifications: specifications ?? [],
		images: images ?? [],
		categories: categoryList,
		offers: (offers ?? []).flatMap((offer) => {
			const market = marketsById.get(offer.merchant_market_id);
			const merchantName = market
				? merchantsById.get(market.merchant_id)
				: undefined;
			if (!market || !merchantName) return [];
			return [
				{
					...offer,
					merchant_name: merchantName,
					country_code: market.country_code,
					currency_code: market.currency_code,
					affiliate_url:
						affiliateUrlsByOfferId.get(offer.id) ?? offer.product_url,
				},
			];
		}),
	};
}

export async function getPublicProductsByIds(
	ids: string[],
): Promise<CatalogProductDetail[]> {
	if (!hasEnvVars || ids.length === 0) return [];

	const supabase = await createClient();
	const { data, error } = await supabase
		.from("products")
		.select("slug")
		.in("id", ids)
		.eq("status", "published")
		.eq("verification_status", "verified");

	if (error) {
		throw new Error(`Could not load products for comparison: ${error.message}`);
	}

	const bySlug = new Map(
		await Promise.all(
			(data ?? []).map(
				async ({ slug }) => [slug, await getPublicProductBySlug(slug)] as const,
			),
		),
	);

	return ids.flatMap((id) => {
		const match = Array.from(bySlug.values()).find(
			(product) => product?.id === id,
		);
		return match ? [match] : [];
	});
}
