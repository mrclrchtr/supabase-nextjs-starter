import { AcoustiqueSite } from "@/components/shared/acoustique-site";

type StorefrontLayoutProps = {
	children: React.ReactNode;
};

export default function StorefrontLayout({ children }: StorefrontLayoutProps) {
	return <AcoustiqueSite>{children}</AcoustiqueSite>;
}
