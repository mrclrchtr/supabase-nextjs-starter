import type { Metadata } from "next";
import { Suspense } from "react";
import {
	EmptyCatalogState,
	PageIntro,
} from "@/components/shared/acoustique-site";
import { ProductGrid } from "@/features/catalog/components/product-card";
import {
	getActiveCatalogCategories,
	searchCatalogProducts,
} from "@/features/catalog/server/catalog";

type CategoryPageProps = {
	params: Promise<{ slug: string }>;
};

export async function generateMetadata({
	params,
}: CategoryPageProps): Promise<Metadata> {
	const { slug } = await params;
	return {
		title: `${categoryTitle(slug) || "Category"} category`,
		description:
			"No verified products are currently listed in this ACOUSTIQUE category.",
	};
}

function categoryTitle(slug: string) {
	return slug
		.split("-")
		.filter(Boolean)
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}

async function CategoryContent({ params }: CategoryPageProps) {
	const { slug } = await params;
	const [categories, products] = await Promise.all([
		getActiveCatalogCategories(),
		searchCatalogProducts({ categorySlug: slug }),
	]);
	const category = categories.find((item) => item.slug === slug);

	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Category"
				title={category?.name ?? categoryTitle(slug) ?? "Category"}
				description={
					category?.description ??
					"Verified catalog listings will appear here when product details and their sources are reviewed."
				}
			/>
			{products.length ? (
				<ProductGrid products={products} selectable />
			) : (
				<EmptyCatalogState
					title="This category has no verified listings."
					description="No verified products have been added to this category yet. Browse the category index to see what’s configured."
					actionHref="/categories"
					actionLabel="Back to categories"
				/>
			)}
		</div>
	);
}

export default function CategoryPage({ params }: CategoryPageProps) {
	return (
		<Suspense
			fallback={
				<div aria-live="polite" className="site-container site-inner-page">
					<div className="site-page-intro">
						<p className="site-eyebrow">Category</p>
						<h1>Loading category…</h1>
					</div>
				</div>
			}
		>
			<CategoryContent params={params} />
		</Suspense>
	);
}
