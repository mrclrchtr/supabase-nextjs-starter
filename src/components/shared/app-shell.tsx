import Link from "next/link";
import { Suspense } from "react";
import { SignalMark } from "@/components/shared/acoustique-site";
import { EnvVarWarning } from "@/components/shared/env-var-warning";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { AuthButton } from "@/features/auth/components/auth-button";
import { hasEnvVars } from "@/lib/env";

type AppShellProps = {
	children: React.ReactNode;
};

export function AppShell({ children }: AppShellProps) {
	return (
		<main className="flex min-h-screen flex-col items-center">
			<div className="flex w-full flex-1 flex-col items-center gap-20">
				<nav className="border-b-foreground/10 flex h-16 w-full justify-center border-b">
					<div className="flex w-full max-w-5xl items-center justify-between p-3 px-5 text-sm">
						<div className="flex items-center gap-5 font-semibold">
							<Link
								href="/"
								className="flex items-center gap-2 text-foreground"
							>
								<SignalMark small />
								ACOUSTIQUE
							</Link>
						</div>
						{!hasEnvVars ? (
							<EnvVarWarning />
						) : (
							<Suspense>
								<AuthButton />
							</Suspense>
						)}
					</div>
				</nav>
				<div className="flex w-full max-w-5xl flex-1 flex-col gap-20 p-5">
					{children}
				</div>
				<footer className="mx-auto flex w-full items-center justify-center gap-8 border-t py-16 text-center text-xs">
					<p>ACOUSTIQUE · Thoughtful discovery, built with clarity.</p>
					<ThemeSwitcher />
				</footer>
			</div>
		</main>
	);
}
