import { createBrowserClient } from "@supabase/ssr";
import { environment } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

export function createClient() {
	return createBrowserClient<Database>(
		environment.NEXT_PUBLIC_SUPABASE_URL,
		environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
	);
}
