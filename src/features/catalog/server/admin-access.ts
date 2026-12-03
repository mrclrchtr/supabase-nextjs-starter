import { hasEnvVars } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function getCatalogAdminAccess() {
	if (!hasEnvVars) {
		return {
			configured: false as const,
			supabase: null,
			userId: null,
			isAdmin: false,
		};
	}

	const supabase = await createClient();
	const { data: claims, error: claimsError } = await supabase.auth.getClaims();
	if (claimsError) {
		throw new Error(
			`Could not check the current session: ${claimsError.message}`,
		);
	}

	const userId =
		typeof claims?.claims?.sub === "string" ? claims.claims.sub : null;
	if (!userId) {
		return {
			configured: true as const,
			supabase,
			userId: null,
			isAdmin: false,
		};
	}

	const { data: isAdmin, error: adminError } =
		await supabase.rpc("is_catalog_admin");
	if (adminError) {
		throw new Error(`Could not verify catalog access: ${adminError.message}`);
	}

	return {
		configured: true as const,
		supabase,
		userId,
		isAdmin: isAdmin === true,
	};
}
