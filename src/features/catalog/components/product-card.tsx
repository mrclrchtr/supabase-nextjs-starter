import Image from "next/image";
import Link from "next/link";
import { SignalMark } from "@/components/shared/acoustique-site";
import type { CatalogProduct } from "@/features/catalog/server/catalog";

export function ProductCard({
	product,
	selectable = false,
}: {
	product: CatalogProduct;
	selectable?: boolean;
}) {
	return (
		<article className="catalog-product-card">
			<Link
				className="catalog-product-image"
				href={`/products/${product.slug}`}
				aria-label={`View ${product.name}`}
			>
				{product.image_url ? (
					<Image
						alt={product.image_alt_text ?? product.name}
						height={360}
						src={product.image_url}
						unoptimized
						width={480}
					/>
				) : (
					<SignalMark small />
				)}
			</Link>
			<div className="catalog-product-copy">
				{product.brand_name ? (
					<p className="site-eyebrow">{product.brand_name}</p>
				) : null}
				<h2>
					<Link href={`/products/${product.slug}`}>{product.name}</Link>
				</h2>
				{product.model_number ? (
					<p className="catalog-product-model">{product.model_number}</p>
				) : null}
				{product.description ? (
					<p className="catalog-product-description">{product.description}</p>
				) : null}
				<p className="catalog-verification-note">
					Verified listing · {verificationDate(product.verified_at)}
				</p>
				{selectable ? (
					<label className="catalog-compare-select">
						<input name="product" type="checkbox" value={product.id} />
						<span>Add to comparison</span>
					</label>
				) : null}
			</div>
		</article>
	);
}

export function ProductGrid({
	products,
	selectable = false,
}: {
	products: CatalogProduct[];
	selectable?: boolean;
}) {
	if (!selectable) {
		return (
			<div className="catalog-product-grid">
				{products.map((product) => (
					<ProductCard key={product.id} product={product} />
				))}
			</div>
		);
	}

	return (
		<form action="/compare" className="catalog-product-selection" method="get">
			<div className="catalog-product-grid">
				{products.map((product) => (
					<ProductCard key={product.id} product={product} selectable />
				))}
			</div>
			<button className="site-button site-button-primary" type="submit">
				Compare selected products
			</button>
		</form>
	);
}

function verificationDate(value: string | null) {
	if (!value) return "verification date unavailable";
	return new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeZone: "UTC",
	}).format(new Date(value));
}
