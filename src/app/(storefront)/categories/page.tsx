import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
	EmptyCatalogState,
	PageIntro,
} from "@/components/shared/acoustique-site";
import { getActiveCatalogCategories } from "@/features/catalog/server/catalog";

export const metadata: Metadata = {
	title: "Categories",
	description:
		"Browse categories when verified ACOUSTIQUE catalog listings are configured.",
};

export function CategoriesIndex({
	categories,
}: {
	categories: Array<{
		id: string;
		name: string;
		slug: string;
		description: string | null;
	}>;
}) {
	return (
		<div className="site-container site-inner-page">
			<PageIntro
				eyebrow="Explore"
				title="Categories, without the guesswork."
				description="Categories will appear here after the catalog has been reviewed and configured. We’re not filling this page with made-up departments."
			/>
			{categories.length ? (
				<div className="catalog-category-grid">
					{categories.map((category) => (
						<Link
							className="catalog-category-card"
							href={`/categories/${category.slug}`}
							key={category.id ?? category.slug}
						>
							<span className="site-eyebrow">Browse category</span>
							<h2>{category.name}</h2>
							<p>{category.description || "Explore verified listings."}</p>
						</Link>
					))}
				</div>
			) : (
				<EmptyCatalogState
					title="No categories have been configured."
					description="There are no verified catalog categories to browse yet. Check back when the first listings are ready."
					actionHref="/shop"
					actionLabel="Search the shop"
				/>
			)}
		</div>
	);
}

export default function CategoriesPage() {
	return (
		<Suspense
			fallback={
				<div aria-live="polite" className="site-container site-inner-page">
					<p>Loading verified categories…</p>
				</div>
			}
		>
			<CategoryIndexContent />
		</Suspense>
	);
}

async function CategoryIndexContent() {
	const categories = await getActiveCatalogCategories();
	return <CategoriesIndex categories={categories} />;
}
