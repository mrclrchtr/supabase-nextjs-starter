import { render, screen } from "@/test/test-utils";
import Page from "./page";

it("renders the branded test example", () => {
	render(<Page />);
	expect(screen.getByRole("heading")).toHaveTextContent(
		"ACOUSTIQUE test example",
	);
	expect(screen.getByRole("link", { name: /ACOUSTIQUE/i })).toBeVisible();
});
