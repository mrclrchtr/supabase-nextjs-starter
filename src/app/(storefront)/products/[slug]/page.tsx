import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SignalMark } from "@/components/shared/acoustique-site";
import { ProductGrid } from "@/features/catalog/components/product-card";
import {
	getPublicProductBySlug,
	searchCatalogProducts,
} from "@/features/catalog/server/catalog";

type ProductPageProps = {
	params: Promise<{ slug: string }>;
};

export async function generateMetadata({
	params,
}: ProductPageProps): Promise<Metadata> {
	const { slug } = await params;
	return {
		title: slug
			.split("-")
			.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
			.join(" "),
		description: "Verified product specifications and current merchant offers.",
	};
}

export default function ProductPage(props: ProductPageProps) {
	return (
		<Suspense
			fallback={
				<div className="site-container site-inner-page" aria-live="polite">
					<p>Loading verified product details…</p>
				</div>
			}
		>
			<ProductContent {...props} />
		</Suspense>
	);
}

async function ProductContent({ params }: ProductPageProps) {
	const { slug } = await params;
	const product = await getPublicProductBySlug(slug);
	if (!product) notFound();

	const primaryImage =
		product.images.find((image) => image.is_primary) ?? product.images[0];
	const similarProducts = await searchCatalogProducts({
		categorySlug: product.categories[0]?.slug ?? null,
		brandSlug: product.brand_slug,
		limit: 8,
	});

	return (
		<div className="site-container site-inner-page">
			<p className="catalog-breadcrumb">
				<Link href="/shop">Shop</Link>
				<span aria-hidden="true">/</span>
				{product.categories[0] ? (
					<Link href={`/categories/${product.categories[0].slug}`}>
						{product.categories[0].name}
					</Link>
				) : null}
			</p>
			<div className="catalog-product-detail">
				<div className="catalog-detail-image">
					{primaryImage ? (
						<Image
							alt={primaryImage.alt_text}
							height={600}
							src={primaryImage.image_url}
							unoptimized
							width={800}
						/>
					) : (
						<SignalMark />
					)}
				</div>
				<div className="catalog-detail-copy">
					<p className="site-eyebrow">
						{product.brand_name ?? "Verified product"}
					</p>
					<h1>{product.name}</h1>
					{product.model_number ? (
						<p className="catalog-product-model">{product.model_number}</p>
					) : null}
					{product.description ? <p>{product.description}</p> : null}
					<p className="catalog-verification-note">
						Product information verified {formatDate(product.verified_at)}.
						Product records are reviewed again within 180 days.
					</p>
					<form action="/compare" method="get">
						<input name="product" type="hidden" value={product.id} />
						<button className="site-button site-button-outline" type="submit">
							Add to comparison
						</button>
					</form>
				</div>
			</div>

			{product.specifications.length ? (
				<section className="catalog-detail-section">
					<p className="site-eyebrow">Product details</p>
					<h2>Specifications</h2>
					<dl className="catalog-specifications">
						{product.specifications.map((specification) => (
							<div key={specification.id}>
								<dt>{specification.name}</dt>
								<dd>
									{specification.value}
									{specification.unit ? ` ${specification.unit}` : ""}
								</dd>
							</div>
						))}
					</dl>
				</section>
			) : null}

			<section className="catalog-detail-section">
				<p className="site-eyebrow">Merchant listings</p>
				<h2>Offers verified in the last 24 hours</h2>
				{product.offers.some((offer) =>
					offer.affiliate_url.startsWith("/go/"),
				) ? (
					<p className="catalog-verification-note">
						Some merchant links may be affiliate links. See our{" "}
						<Link href="/legal/affiliate-disclosure">affiliate disclosure</Link>
						.
					</p>
				) : null}
				{product.offers.length ? (
					<div className="catalog-offer-list">
						{product.offers.map((offer) => (
							<article className="catalog-offer" key={offer.id}>
								<div>
									<h3>{offer.merchant_name}</h3>
									<p>
										{offer.country_code} ·{" "}
										{offer.availability.replaceAll("_", " ")}
									</p>
									{offer.last_seen_at ? (
										<p className="catalog-verification-note">
											Checked {formatDate(offer.last_seen_at)}
										</p>
									) : null}
								</div>
								<strong>
									{offer.price === null
										? "Price not provided"
										: formatPrice(offer.price, offer.currency_code)}
								</strong>
								<a
									className="site-button site-button-outline"
									href={offer.affiliate_url}
									rel={
										offer.affiliate_url.startsWith("/go/")
											? "noopener"
											: "noopener noreferrer"
									}
									target="_blank"
								>
									View merchant offer
								</a>
							</article>
						))}
					</div>
				) : (
					<p className="catalog-empty-note">
						No current, verified merchant offers are available for this product.
					</p>
				)}
			</section>

			{similarProducts.filter((item) => item.id !== product.id).length ? (
				<section className="catalog-detail-section">
					<p className="site-eyebrow">Keep exploring</p>
					<h2>Related verified products</h2>
					<ProductGrid
						products={similarProducts
							.filter((item) => item.id !== product.id)
							.slice(0, 4)}
					/>
				</section>
			) : null}
		</div>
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
