import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Analytics } from "@vercel/analytics/react";
import type { Metadata } from "next";
import { Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import NextTopLoader from "nextjs-toploader";
import ReactQueryProvider from "@/providers/react-query-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { cn } from "@/utils/tailwind";

const defaultUrl = process.env.VERCEL_URL
	? `https://${process.env.VERCEL_URL}`
	: "http://localhost:3000";

export const metadata: Metadata = {
	metadataBase: new URL(defaultUrl),
	title: {
		default: "ACOUSTIQUE — A storefront that ships, scales, and sells.",
		template: "%s | ACOUSTIQUE",
	},
	description:
		"Thoughtful discovery, built with clarity. The ACOUSTIQUE storefront is taking shape.",
};

const manrope = Manrope({
	subsets: ["latin"],
	variable: "--font-sans",
});

const sourceSerif = Source_Serif_4({
	subsets: ["latin"],
	variable: "--font-editorial",
});

type RootLayoutProps = {
	children: React.ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
	return (
		<html
			lang="en"
			suppressHydrationWarning
			className={cn(
				"antialiased font-sans",
				manrope.variable,
				sourceSerif.variable,
			)}
		>
			<body>
				<NextTopLoader showSpinner={false} height={2} color="#1E5A4D" />
				<ThemeProvider>
					<ReactQueryProvider>
						{children}
						<Analytics />
						<ReactQueryDevtools initialIsOpen={false} />
					</ReactQueryProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
