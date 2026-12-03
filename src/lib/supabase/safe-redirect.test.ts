import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "./safe-redirect";

describe("getSafeRedirectPath", () => {
	const origin = "https://acoustique.example";

	it("keeps a safe same-origin path and its query", () => {
		expect(getSafeRedirectPath("/protected?tab=orders", origin)).toBe(
			"/protected?tab=orders",
		);
	});

	it("rejects absolute and protocol-relative external destinations", () => {
		expect(getSafeRedirectPath("https://attacker.example", origin)).toBe("/");
		expect(getSafeRedirectPath("//attacker.example/path", origin)).toBe("/");
		expect(getSafeRedirectPath("/\\attacker.example", origin)).toBe("/");
	});
});
