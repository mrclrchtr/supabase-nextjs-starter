export function getSafeRedirectPath(
	destination: string,
	origin: string,
): string {
	try {
		const url = new URL(destination, origin);
		if (url.origin !== origin) return "/";
		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return "/";
	}
}
