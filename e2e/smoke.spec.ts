import { expect, test } from "@playwright/test";

test("app boots and renders the homepage shell", async ({ page, request }) => {
	const healthResponse = await request.get("/api/health");
	expect(healthResponse.ok()).toBeTruthy();
	expect(await healthResponse.json()).toEqual({ ok: true });

	await page.goto("/");

	await expect(page).toHaveURL(/\/$/);
	await expect(page).toHaveTitle(
		"ACOUSTIQUE — A storefront that ships, scales, and sells.",
	);
	await expect(page.getByRole("main")).toBeVisible();
	await expect(
		page.getByRole("link", { name: "ACOUSTIQUE home" }).first(),
	).toBeVisible();
	await expect(
		page.getByRole("heading", { name: /Good choices start with clarity/i }),
	).toBeVisible();
	await expect(
		page.getByText(/No products, prices, or reviews are fabricated/i),
	).toBeVisible();

	await page.setViewportSize({ width: 390, height: 844 });
	await expect(
		page.getByRole("navigation", { name: "Main navigation" }),
	).toBeVisible();
	const documentWidth = await page.evaluate(
		() => document.documentElement.scrollWidth,
	);
	expect(documentWidth).toBeLessThanOrEqual(390);
});

test("shop search and unconfigured features are explicit", async ({ page }) => {
	await page.goto("/shop");
	await page
		.getByRole("searchbox", { name: "Search the shop" })
		.fill("headphones");
	await page.getByRole("button", { name: "Search" }).click();

	await expect(page).toHaveURL(/\/shop\?q=headphones$/);
	await expect(
		page.getByRole("heading", {
			name: "No verified listings for “headphones”",
		}),
	).toBeVisible();

	await page.goto("/shop?q=headphones&q=speakers");
	await expect(
		page.getByRole("heading", {
			name: "No verified listings for “headphones”",
		}),
	).toBeVisible();

	await page.goto("/assistant");
	await expect(page.getByText("Not connected")).toBeVisible();
	await expect(
		page.getByRole("heading", { name: "This assistant is not live." }),
	).toBeVisible();
});

test("category and legal pages render their honest empty and draft states", async ({
	page,
}) => {
	await page.goto("/categories/sample-category");
	await expect(
		page.getByRole("heading", { name: "Sample Category" }),
	).toBeVisible();
	await expect(
		page.getByRole("heading", {
			name: "This category has no verified listings.",
		}),
	).toBeVisible();
	await expect(page).toHaveTitle("Sample Category category | ACOUSTIQUE");

	await page.goto("/legal/privacy");
	await expect(
		page.getByRole("heading", { name: "Privacy notice" }),
	).toBeVisible();
	await expect(
		page.getByText(/Draft for review — not ready to rely on/i),
	).toBeVisible();
});

test("informational and comparison pages are available without signing in", async ({
	page,
}) => {
	const routes = [
		{
			path: "/compare",
			heading: "Verified products will come first.",
			title: "Compare",
		},
		{
			path: "/about",
			heading: "A storefront that ships, scales, and sells.",
			title: "About",
		},
		{
			path: "/contact",
			heading: "Email Acoustique Ceation",
			title: "Contact",
		},
		{
			path: "/faq",
			heading: "Straight answers, even while we’re building.",
			title: "Frequently asked questions",
		},
		{
			path: "/legal/terms",
			heading: "Terms of use",
			title: "Terms of use draft",
		},
		{
			path: "/legal/affiliate-disclosure",
			heading: "Our commercial relationships should be clear.",
			title: "Affiliate disclosure",
		},
	];

	for (const route of routes) {
		await page.goto(route.path);
		await expect(
			page.getByRole("heading", { name: route.heading }),
		).toBeVisible();
		await expect(page).toHaveTitle(`${route.title} | ACOUSTIQUE`);
		await expect(page.getByText(/Affiliate disclosure\./)).toBeVisible();
	}

	await page.goto("/contact");
	await expect(
		page.getByRole("link", { name: "acoustiquereations@gmail.com" }),
	).toHaveAttribute("href", "mailto:acoustiquereations@gmail.com");
	await expect(page.getByRole("form")).toHaveCount(0);
});

test("storefront routes fit narrow mobile viewports", async ({ page }) => {
	const routes = [
		"/",
		"/shop",
		`/shop?q=${"x".repeat(160)}`,
		"/categories",
		"/categories/sample-category",
		"/compare",
		"/assistant",
		"/about",
		"/contact",
		"/faq",
		"/legal/privacy",
		"/legal/terms",
		"/legal/affiliate-disclosure",
	];

	for (const width of [320, 390]) {
		await page.setViewportSize({ width, height: 844 });
		for (const route of routes) {
			await page.goto(route);
			const documentWidth = await page.evaluate(
				() => document.documentElement.scrollWidth,
			);
			expect(documentWidth, `${route} at ${width}px`).toBeLessThanOrEqual(
				width,
			);
		}
	}
});
