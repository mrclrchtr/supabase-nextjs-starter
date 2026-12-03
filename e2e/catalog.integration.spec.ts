import { expect, test } from "@playwright/test";

const isLocalSupabase = (() => {
	const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
	if (!value) return false;
	try {
		const { hostname, protocol } = new URL(value);
		return (
			protocol === "http:" &&
			["127.0.0.1", "localhost", "::1"].includes(hostname)
		);
	} catch {
		return false;
	}
})();

test("affiliate redirects reject malformed identifiers", async ({
	request,
}) => {
	const response = await request.get("/go/not-a-uuid");
	expect(response.status()).toBe(404);
});

test("affiliate redirects reject duplicate or oversized campaign values", async ({
	request,
}) => {
	const publicId = "99999999-9999-4999-8999-999999999999";
	const duplicate = await request.get(`/go/${publicId}?src=first&src=second`);
	expect(duplicate.status()).toBe(400);

	const oversized = await request.get(
		`/go/${publicId}?campaign=${"x".repeat(121)}`,
	);
	expect(oversized.status()).toBe(400);
});

test("unknown affiliate links fail closed through the local database", async ({
	request,
}) => {
	test.skip(
		process.env.CATALOG_E2E_DB !== "1" ||
			!isLocalSupabase ||
			!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
		"Requires the local Supabase integration environment.",
	);

	const response = await request.get(
		"/go/99999999-9999-4999-8999-999999999999",
	);
	expect(response.status()).toBe(404);
	expect(await response.json()).toEqual({
		error: "Affiliate link is unavailable.",
	});
});
