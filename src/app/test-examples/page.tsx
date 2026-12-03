import { AppShell } from "@/components/shared/app-shell";

export const metadata = {
	title: "ACOUSTIQUE test example",
};

export default function Page() {
	return (
		<AppShell>
			<section className="flex flex-col gap-4">
				<h1 className="text-3xl font-semibold">ACOUSTIQUE test example</h1>
				<p className="text-muted-foreground">
					This route stays available for the application’s component tests.
				</p>
			</section>
		</AppShell>
	);
}
