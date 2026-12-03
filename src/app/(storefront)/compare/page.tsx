import { ArrowRight, GitCompareArrows } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageIntro } from "@/components/shared/acoustique-site";
import {
	type CatalogProductDetail,
	getPublicProductsByIds,
} from "@/features/catalog/server/catalog";

export const metadata: Metadata = {
	title: "Compare",
	description:
		"Product comparisons will be available when verified product details are configured.",
};

type ComparePageProps = {
	searchParams: Promise<{ product?: string | string[] }>;
};

export function normalizeProductIds(value: string | string[] | undefined) {
	const values = Array.isArray(value) ? value : value ? [value] : [];
	return Array.from(
		new Set(
			values.filter((id) =>
				/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
					id,
				),
			),
		),
	).slice(0, 6);
}

export default function ComparePage({ searchParams }: ComparePageProps) {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Side by side"
				title="A clearer way to compare."
				description="Comparison belongs beside real, consistent product details—not empty scores or invented rankings."
			/>
			<Suspense fallback={<p aria-live="polite">Loading comparison…</p>}>
				<CompareResults searchParams={searchParams} />
			</Suspense>
		</div>
	);
}

async function CompareResults({ searchParams }: ComparePageProps) {
	const { product: requestedProducts } = await searchParams;
	const productIds = normalizeProductIds(requestedProducts);
	const products = await getPublicProductsByIds(productIds);

	return (
		<>
			{products.length ? (
				<ComparisonGrid products={products} />
			) : (
				<section
					className="site-empty-state"
					aria-labelledby="compare-empty-title"
				>
					<div className="site-empty-symbol" aria-hidden="true">
						<GitCompareArrows />
					</div>
					<div>
						<p className="site-eyebrow">Nothing to compare yet</p>
						<h2 id="compare-empty-title">Verified products will come first.</h2>
						<p>
							{productIds.length
								? "The selected products are not currently available as verified catalog listings."
								: "Choose products from the shop to compare only verified details and current merchant offers."}
						</p>
						<Link className="site-button site-button-outline" href="/shop">
							Visit the shop <ArrowRight aria-hidden="true" />
						</Link>
					</div>
				</section>
			)}
		</>
	);
}

function ComparisonGrid({ products }: { products: CatalogProductDetail[] }) {
	const specifications = Array.from(
		new Set(
			products.flatMap((product) =>
				product.specifications.map((item) => item.name),
			),
		),
	);

	return (
		<section
			aria-label="Product comparison"
			className="catalog-comparison-grid"
		>
			{products.map((product) => (
				<article className="catalog-comparison-card" key={product.id}>
					<p className="site-eyebrow">
						{product.brand_name ?? "Verified product"}
					</p>
					<h2>
						<Link href={`/products/${product.slug}`}>{product.name}</Link>
					</h2>
					{product.model_number ? <p>{product.model_number}</p> : null}
					<p className="catalog-verification-note">
						Verified {formatDate(product.verified_at)}
					</p>
					<dl className="catalog-specifications">
						{specifications.map((name) => {
							const detail = product.specifications.find(
								(specification) => specification.name === name,
							);
							return (
								<div key={name}>
									<dt>{name}</dt>
									<dd>
										{detail
											? `${detail.value}${detail.unit ? ` ${detail.unit}` : ""}`
											: "Not available"}
									</dd>
								</div>
							);
						})}
					</dl>
					<p className="catalog-offer-summary">
						{product.offers.length
							? `${product.offers.length} current verified ${
									product.offers.length === 1 ? "offer" : "offers"
								}`
							: "No current verified offers"}
					</p>
					{product.offers.map((offer) => (
						<p className="catalog-comparison-offer" key={offer.id}>
							{offer.merchant_name}:{" "}
							{offer.price === null
								? "Price not provided"
								: `${formatPrice(offer.price, offer.currency_code)} (${offer.currency_code})`}
						</p>
					))}
				</article>
			))}
		</section>
	);
}

function formatPrice(price: number, currency: string) {
	return new Intl.NumberFormat("en", {
		style: "currency",
		currency,
	}).format(price);
}

function formatDate(value: string | null) {
	if (!value) return "on an unavailable date";
	return new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeZone: "UTC",
	}).format(new Date(value));
}
