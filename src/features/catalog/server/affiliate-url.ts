import { isIP } from "node:net";

export function isHttpsUrl(value: string) {
	try {
		const url = new URL(value);
		return (
			url.protocol === "https:" &&
			url.hostname.length > 0 &&
			!url.username &&
			!url.password &&
			(!url.port || url.port === "443")
		);
	} catch {
		return false;
	}
}

export function urlMatchesWebsite(value: string, website: string) {
	try {
		const candidate = new URL(value);
		const merchant = new URL(website);
		const hostname = candidate.hostname.toLowerCase();
		const merchantHostname = merchant.hostname.toLowerCase();
		return (
			isHttpsUrl(value) &&
			(hostname === merchantHostname ||
				hostname.endsWith(`.${merchantHostname}`))
		);
	} catch {
		return false;
	}
}

export function isValidHostname(value: string) {
	if (
		value === value.toLowerCase() &&
		/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(
			value,
		)
	) {
		try {
			return isIP(new URL(`https://${value}`).hostname) === 0;
		} catch {
			return false;
		}
	}
	return false;
}
