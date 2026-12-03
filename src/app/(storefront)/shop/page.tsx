import { Search } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import {
	EmptyCatalogState,
	PageIntro,
} from "@/components/shared/acoustique-site";
import { ProductGrid } from "@/features/catalog/components/product-card";
import {
	type CatalogProduct,
	getActiveCatalogBrands,
	getActiveCatalogCategories,
	getActiveCatalogCurrencies,
	searchCatalogProducts,
} from "@/features/catalog/server/catalog";
import type { ProductAvailability } from "@/lib/supabase/database.types";

export const metadata: Metadata = {
	title: "Shop",
	description:
		"Search the ACOUSTIQUE catalog. No verified products are listed yet.",
};

type ShopPageProps = {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function normalizeSearchQuery(query: string | string[] | undefined) {
	const value = Array.isArray(query) ? query[0] : query;
	return value?.trim().slice(0, 200) ?? "";
}

function firstValue(value: string | string[] | undefined) {
	return Array.isArray(value) ? value[0] : value;
}

function normalizeSlug(value: string | string[] | undefined) {
	const slug = firstValue(value)?.trim() ?? "";
	return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : "";
}

export function normalizeAvailability(
	value: string | string[] | undefined,
): ProductAvailability | null {
	const availability = firstValue(value);
	return availability === "in_stock" ||
		availability === "out_of_stock" ||
		availability === "preorder"
		? availability
		: null;
}

export function normalizeSort(value: string | string[] | undefined) {
	const sort = firstValue(value);
	return sort === "newest" ||
		sort === "price_low" ||
		sort === "price_high"
		? sort
		: "name";
}

export function normalizeCurrency(value: string | string[] | undefined) {
	const currency = firstValue(value)?.trim().toUpperCase() ?? "";
	return /^[A-Z]{3}$/.test(currency) ? currency : "";
}

export function ShopSearchResults({
	query,
	products = [],
	categories = [],
	brands = [],
	currencies = [],
	category = "",
	brand = "",
	availability = "",
	sort = "name",
	currency = "",
}: {
	query: string;
	products?: CatalogProduct[];
	categories?: Array<{ name: string; slug: string }>;
	brands?: Array<{ name: string; slug: string }>;
	currencies?: string[];
	category?: string;
	brand?: string;
	availability?: string;
	sort?: string;
	currency?: string;
}) {
	return (
		<>
			<search>
				<form action="/shop" className="site-search-form catalog-search-form">
					<label className="site-visually-hidden" htmlFor="shop-search">
						Search the shop
					</label>
					<Search aria-hidden="true" />
					<input
						autoComplete="off"
						defaultValue={query}
						id="shop-search"
						name="q"
						placeholder="Search products or brands"
						type="search"
					/>
					<label className="catalog-filter">
						<span>Category</span>
						<select defaultValue={category} name="category">
							<option value="">All categories</option>
							{categories.map((item) => (
								<option key={item.slug} value={item.slug}>
									{item.name}
								</option>
							))}
						</select>
					</label>
					<label className="catalog-filter">
						<span>Brand</span>
						<select defaultValue={brand} name="brand">
							<option value="">All brands</option>
							{brands.map((item) => (
								<option key={item.slug} value={item.slug}>
									{item.name}
								</option>
							))}
						</select>
					</label>
					<label className="catalog-filter">
						<span>Availability</span>
						<select defaultValue={availability} name="availability">
							<option value="">Any availability</option>
							<option value="in_stock">In stock</option>
							<option value="preorder">Pre-order</option>
							<option value="out_of_stock">Out of stock</option>
						</select>
					</label>
					<label className="catalog-filter">
						<span>Sort</span>
						<select defaultValue={sort} name="sort">
							<option value="name">Name</option>
							<option value="newest">Recently verified</option>
							{currencies.length > 0 ? (
								<>
									<option value="price_low">Price: low to high</option>
									<option value="price_high">Price: high to low</option>
								</>
							) : null}
						</select>
					</label>
					{currencies.length > 0 ? (
						<label className="catalog-filter">
							<span>Currency for price sorting</span>
							<select defaultValue={currency} name="currency">
								<option value="">Choose currency</option>
								{currencies.map((code) => (
									<option key={code} value={code}>
										{code}
									</option>
								))}
							</select>
						</label>
					) : null}
					<button type="submit">Search</button>
				</form>
			</search>
			{products.length ? (
				<section aria-label="Verified products" className="catalog-results">
					<output aria-live="polite" className="catalog-results-count">
						{products.length} verified{" "}
						{products.length === 1 ? "product" : "products"}
						{query ? ` matching “${query}”` : ""}
					</output>
					<ProductGrid products={products} selectable />
				</section>
			) : query ? (
				<EmptyCatalogState
					title={`No verified listings for “${query}”`}
					description="The catalog is empty, so there are no products to match this search yet. Try again when verified listings are available."
					actionHref="/categories"
					actionLabel="Browse categories"
				/>
			) : (
				<EmptyCatalogState
					title="The shop is getting ready."
					description="No verified products are listed yet. Search will return real catalog results once products and their sources are configured."
					actionHref="/categories"
					actionLabel="Explore categories"
				/>
			)}
		</>
	);
}

async function ShopResults({ searchParams }: ShopPageProps) {
	const params = await searchParams;
	const query = normalizeSearchQuery(params.q);
	const category = normalizeSlug(params.category);
	const brand = normalizeSlug(params.brand);
	const availability = normalizeAvailability(params.availability);
	const currency = normalizeCurrency(params.currency);
	const requestedSort = normalizeSort(params.sort);
	const sort =
		(requestedSort === "price_low" || requestedSort === "price_high") &&
		!currency
			? "name"
			: requestedSort;
	const [products, categories, brands, currencies] = await Promise.all([
		searchCatalogProducts({
			query,
			categorySlug: category || null,
			brandSlug: brand || null,
			availability,
			currencyCode: currency || null,
			sort,
		}),
		getActiveCatalogCategories(),
		getActiveCatalogBrands(),
		getActiveCatalogCurrencies(),
	]);

	return (
		<ShopSearchResults
			availability={availability ?? ""}
			brand={brand}
			brands={brands}
			categories={categories}
			category={category}
			currencies={currencies}
			currency={currency}
			products={products}
			query={query}
			sort={sort}
		/>
	);
}

export default function ShopPage({ searchParams }: ShopPageProps) {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="The shop"
				title="Find something worth keeping."
				description="Search and compare product details and merchant offers that have been verified for the catalog."
			/>
			<Suspense fallback={<p aria-live="polite">Preparing catalog search…</p>}>
				<ShopResults searchParams={searchParams} />
			</Suspense>
		</div>
	);
}
