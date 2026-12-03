import { describe, expect, it } from "vitest";
import {
	isHttpsUrl,
	isValidHostname,
	urlMatchesWebsite,
} from "./affiliate-url";

describe("affiliate URL validation", () => {
	it("allows only HTTPS URLs without embedded credentials or nonstandard ports", () => {
		expect(isHttpsUrl("https://shop.example/products/1")).toBe(true);
		expect(isHttpsUrl("http://shop.example/products/1")).toBe(false);
		expect(isHttpsUrl("https://user:pass@shop.example/products/1")).toBe(false);
		expect(isHttpsUrl("https://shop.example:444/products/1")).toBe(false);
	});

	it("accepts the merchant host and its subdomains, not lookalike domains", () => {
		expect(
			urlMatchesWebsite(
				"https://shop.example/products/1",
				"https://shop.example",
			),
		).toBe(true);
		expect(
			urlMatchesWebsite(
				"https://offers.shop.example/products/1",
				"https://shop.example",
			),
		).toBe(true);
		expect(
			urlMatchesWebsite(
				"https://shop.example.attacker.test/products/1",
				"https://shop.example",
			),
		).toBe(false);
	});

	it("accepts only canonical DNS hostnames for tracking hosts", () => {
		expect(isValidHostname("track.network.example")).toBe(true);
		expect(isValidHostname("Track.network.example")).toBe(false);
		expect(isValidHostname("network.example/path")).toBe(false);
		expect(isValidHostname("127.0.0.1")).toBe(false);
	});
});
