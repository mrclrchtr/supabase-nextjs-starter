import AssistantPage from "@/app/(storefront)/assistant/page";
import { CategoriesIndex } from "@/app/(storefront)/categories/page";
import { normalizeProductIds } from "@/app/(storefront)/compare/page";
import HomePage from "@/app/(storefront)/page";
import {
	normalizeAvailability,
	normalizeCurrency,
	normalizeSearchQuery,
	normalizeSort,
	ShopSearchResults,
} from "@/app/(storefront)/shop/page";
import { AcoustiqueSite } from "@/components/shared/acoustique-site";
import { render, screen } from "@/test/test-utils";

it("shows the approved brand and an honest catalog status", () => {
	render(
		<AcoustiqueSite>
			<HomePage />
		</AcoustiqueSite>,
	);

	expect(
		screen.getByRole("heading", { name: /Good choices start with clarity/i }),
	).toBeVisible();
	expect(
		screen.getByText(/No products, prices, or reviews are fabricated/i),
	).toBeVisible();
	expect(
		screen.getByRole("navigation", { name: "Main navigation" }),
	).toBeVisible();
	expect(screen.getByRole("complementary")).toHaveTextContent(
		/Affiliate disclosure/i,
	);
});

it("submits a search as a URL query and reports an empty catalog", () => {
	render(<ShopSearchResults query="headphones" />);

	expect(
		screen.getByRole("searchbox", { name: "Search the shop" }),
	).toHaveValue("headphones");
	expect(
		screen.getByRole("heading", {
			name: "No verified listings for “headphones”",
		}),
	).toBeVisible();
});

it("normalizes repeated or missing search parameters", () => {
	expect(normalizeSearchQuery([" headphones ", "speakers"])).toBe("headphones");
	expect(normalizeSearchQuery([])).toBe("");
	expect(normalizeSearchQuery(undefined)).toBe("");
	expect(normalizeAvailability(["in_stock", "out_of_stock"])).toBe("in_stock");
	expect(normalizeAvailability("anything")).toBeNull();
	expect(normalizeSort("price_high")).toBe("price_high");
	expect(normalizeSort("random")).toBe("name");
	expect(normalizeCurrency("usd")).toBe("USD");
	expect(normalizeCurrency("not-a-currency")).toBe("");
});

it("accepts only distinct, canonical product IDs in comparisons", () => {
	const first = "90efc93f-816e-47dd-a874-9342af04223e";
	const second = "a18d6dc5-aefe-4f2e-bf6c-fb5c46332257";
	expect(normalizeProductIds([first, first, "javascript:alert(1)", second])).toEqual(
		[first, second],
	);
});

it("keeps category and AI surfaces honest while unconfigured", () => {
	const { rerender } = render(<CategoriesIndex categories={[]} />);

	expect(
		screen.getByRole("heading", {
			name: "No categories have been configured.",
		}),
	).toBeVisible();

	rerender(<AssistantPage />);
	expect(screen.getByText("Not connected")).toBeVisible();
	expect(
		screen.getByRole("heading", { name: "This assistant is not live." }),
	).toBeVisible();
	expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});
