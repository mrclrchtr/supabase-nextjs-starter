import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getCatalogAdminAccess } from "@/features/catalog/server/admin-access";
import type {
	AffiliateNetwork,
	ProductAvailability,
} from "@/lib/supabase/database.types";

export const metadata: Metadata = {
	title: "Catalog administration",
	robots: { index: false, follow: false },
};

type AdminPageProps = {
	searchParams: Promise<{
		notice?: string | string[];
		kind?: string | string[];
	}>;
};

export default function CatalogAdminPage(props: AdminPageProps) {
	return (
		<Suspense
			fallback={
				<main aria-live="polite" className="catalog-admin">
					<h1>Catalog administration</h1>
					<p>Checking administrator access…</p>
				</main>
			}
		>
			<CatalogAdminContent {...props} />
		</Suspense>
	);
}

async function CatalogAdminContent({ searchParams }: AdminPageProps) {
	const access = await getCatalogAdminAccess();
	if (!access.configured || !access.supabase) {
		return (
			<main className="catalog-admin">
				<h1>Catalog administration</h1>
				<p>
					Supabase is not configured. Catalog administration remains unavailable
					until the existing project environment is connected.
				</p>
			</main>
		);
	}
	if (!access.userId) redirect("/auth/login?next=%2Fadmin");
	if (!access.isAdmin) notFound();

	const supabase = access.supabase;
	const [
		brandsResult,
		categoriesResult,
		merchantsResult,
		marketsResult,
		sourcesResult,
		productsResult,
		offersResult,
		affiliateLinksResult,
		affiliateAccountsResult,
		trackingHostsResult,
	] = await Promise.all([
		supabase
			.from("brands")
			.select("id, name, slug, website_url, is_active")
			.order("name"),
		supabase
			.from("categories")
			.select("id, name, slug, parent_id, description, is_active")
			.order("name"),
		supabase
			.from("merchants")
			.select("id, name, website_url, is_active")
			.order("name"),
		supabase
			.from("merchant_markets")
			.select("id, merchant_id, country_code, currency_code, is_active")
			.order("country_code"),
		supabase
			.from("data_sources")
			.select("id, name, source_type, source_url, merchant_id")
			.order("created_at", { ascending: false }),
		supabase
			.from("products")
			.select("id, name, slug, model_number, description, brand_id, status")
			.order("name"),
		supabase
			.from("product_offers")
			.select("id, product_id, merchant_market_id, price, availability, status")
			.order("created_at", { ascending: false }),
		supabase
			.from("affiliate_links")
			.select(
				"id, offer_id, network, status, destination_url, tracking_url, last_checked_at, last_http_status, validation_note",
			)
			.order("created_at", { ascending: false }),
		supabase
			.from("affiliate_network_accounts")
			.select("network, account_status, approval_verified_at")
			.order("network"),
		supabase
			.from("affiliate_tracking_hosts")
			.select("network, hostname, evidence_url, verified_at, is_active")
			.order("network")
			.order("hostname"),
	]);

	const queryResults = [
		brandsResult,
		categoriesResult,
		merchantsResult,
		marketsResult,
		sourcesResult,
		productsResult,
		offersResult,
		affiliateLinksResult,
		affiliateAccountsResult,
		trackingHostsResult,
	];
	const failedQuery = queryResults.find((result) => result.error);
	if (failedQuery?.error) {
		throw new Error(
			`Catalog administration could not load: ${failedQuery.error.message}`,
		);
	}

	const brands = brandsResult.data ?? [];
	const categories = categoriesResult.data ?? [];
	const merchants = merchantsResult.data ?? [];
	const markets = marketsResult.data ?? [];
	const sources = sourcesResult.data ?? [];
	const products = productsResult.data ?? [];
	const offers = offersResult.data ?? [];
	const affiliateLinks = affiliateLinksResult.data ?? [];
	const affiliateAccounts = affiliateAccountsResult.data ?? [];
	const trackingHosts = trackingHostsResult.data ?? [];
	const [{ notice: noticeMessage, kind }] = [await searchParams];
	const noticeText = Array.isArray(noticeMessage)
		? noticeMessage[0]
		: noticeMessage;
	const noticeKind = Array.isArray(kind) ? kind[0] : kind;

	return (
		<main className="catalog-admin">
			<header className="catalog-admin-header">
				<p className="site-eyebrow">Restricted workspace</p>
				<h1>Catalog administration</h1>
				<p>
					Only catalog administrators can manage records. Public listings remain
					hidden until the source and record are reviewed and published.
				</p>
			</header>
			{noticeText ? (
				<p
					aria-live="polite"
					className={`catalog-admin-notice ${noticeKind === "error" ? "is-error" : ""}`}
					role={noticeKind === "error" ? "alert" : "status"}
				>
					{noticeText}
				</p>
			) : null}
			<p className="catalog-admin-callout">
				Merchant entries are catalog records, not evidence of a partnership.
				Affiliate links stay inactive until an approved account and a documented
				tracking host are configured. No network credentials or conversion
				tracking are stored here.
			</p>

			<section aria-labelledby="admin-product-title">
				<h2 id="admin-product-title">Products</h2>
				<div className="catalog-admin-grid">
					<AdminForm operation="product" title="Create product draft">
						<Field label="Product name" name="name" required maxLength={240} />
						<Field label="Slug" name="slug" required maxLength={240} />
						<Field label="Model number" name="model_number" maxLength={160} />
						<label className="catalog-admin-field">
							Description
							<textarea maxLength={4000} name="description" rows={3} />
						</label>
						<SelectField label="Brand" name="brand_id">
							<option value="">No brand</option>
							{brands.map((brand) => (
								<option key={brand.id} value={brand.id}>
									{brand.name}
								</option>
							))}
						</SelectField>
						<SelectField label="Category" name="category_id">
							<option value="">No category</option>
							{categories.map((category) => (
								<option key={category.id} value={category.id}>
									{category.name}
								</option>
							))}
						</SelectField>
						<Field
							label="Source name"
							name="source_name"
							required
							maxLength={200}
						/>
						<Field
							label="Source URL (HTTPS)"
							name="source_url"
							required
							type="url"
						/>
					</AdminForm>

					<AdminForm operation="add-product-source" title="Add product source">
						<SelectField label="Product" name="product_id" required>
							{products.map((product) => (
								<option key={product.id} value={product.id}>
									{product.name}
								</option>
							))}
						</SelectField>
						<SelectField label="Recorded source" name="source_id" required>
							{sources
								.filter((source) => source.source_type !== "ai_generated")
								.map((source) => (
									<option key={source.id} value={source.id}>
										{source.name} · {source.source_type}
									</option>
								))}
						</SelectField>
					</AdminForm>
				</div>
				<RecordList>
					{products.map((product) => (
						<details className="catalog-admin-record" key={product.id}>
							<summary>
								{product.name} <span>{product.status}</span>
							</summary>
							<div className="catalog-admin-grid">
								<AdminForm
									operation="update-product"
									title="Edit and return to draft"
									buttonLabel="Save; require fresh review"
								>
									<input name="product_id" type="hidden" value={product.id} />
									<Field
										defaultValue={product.name}
										label="Name"
										name="name"
										required
									/>
									<Field
										defaultValue={product.slug}
										label="Slug"
										name="slug"
										required
									/>
									<Field
										defaultValue={product.model_number ?? ""}
										label="Model number"
										name="model_number"
									/>
									<label className="catalog-admin-field">
										Description
										<textarea
											defaultValue={product.description ?? ""}
											maxLength={4000}
											name="description"
											rows={3}
										/>
									</label>
									<SelectField
										defaultValue={product.brand_id ?? ""}
										label="Brand"
										name="brand_id"
									>
										<option value="">No brand</option>
										{brands.map((brand) => (
											<option key={brand.id} value={brand.id}>
												{brand.name}
											</option>
										))}
									</SelectField>
								</AdminForm>
								<AdminForm
									operation="verify-product"
									title="Verify and publish"
									buttonLabel="Verify source and publish"
								>
									<input name="product_id" type="hidden" value={product.id} />
									<p>
										Review the linked source and product details before
										publishing. Verification records the current admin and time.
									</p>
								</AdminForm>
								<AdminForm
									operation="archive-product"
									title="Archive product"
									buttonLabel="Archive"
								>
									<input name="product_id" type="hidden" value={product.id} />
								</AdminForm>
							</div>
						</details>
					))}
				</RecordList>
			</section>

			<section aria-labelledby="admin-category-title">
				<h2 id="admin-category-title">Categories and brands</h2>
				<div className="catalog-admin-grid">
					<AdminForm operation="category" title="Create category">
						<Field label="Name" name="name" required maxLength={120} />
						<Field label="Slug" name="slug" required maxLength={120} />
						<Field label="Description" name="description" maxLength={500} />
						<SelectField label="Parent category" name="parent_id">
							<option value="">None</option>
							{categories.map((category) => (
								<option key={category.id} value={category.id}>
									{category.name}
								</option>
							))}
						</SelectField>
						<CheckboxField label="Make visible to shoppers" name="is_active" />
					</AdminForm>
					<AdminForm operation="brand" title="Create brand">
						<Field label="Name" name="name" required maxLength={160} />
						<Field label="Slug" name="slug" required maxLength={160} />
						<Field label="Website (HTTPS)" name="website_url" type="url" />
						<CheckboxField label="Make visible to shoppers" name="is_active" />
					</AdminForm>
				</div>
				<RecordList>
					{categories.map((category) => (
						<details className="catalog-admin-record" key={category.id}>
							<summary>
								{category.name}{" "}
								<span>{category.is_active ? "active" : "inactive"}</span>
							</summary>
							<AdminForm operation="category" title="Edit category">
								<input name="id" type="hidden" value={category.id} />
								<Field
									defaultValue={category.name}
									label="Name"
									name="name"
									required
								/>
								<Field
									defaultValue={category.slug}
									label="Slug"
									name="slug"
									required
								/>
								<Field
									defaultValue={category.description ?? ""}
									label="Description"
									name="description"
								/>
								<SelectField
									defaultValue={category.parent_id ?? ""}
									label="Parent category"
									name="parent_id"
								>
									<option value="">None</option>
									{categories
										.filter((item) => item.id !== category.id)
										.map((item) => (
											<option key={item.id} value={item.id}>
												{item.name}
											</option>
										))}
								</SelectField>
								<CheckboxField
									checked={category.is_active}
									label="Make visible to shoppers"
									name="is_active"
								/>
							</AdminForm>
						</details>
					))}
					{brands.map((brand) => (
						<details className="catalog-admin-record" key={brand.id}>
							<summary>
								{brand.name}{" "}
								<span>{brand.is_active ? "active" : "inactive"}</span>
							</summary>
							<AdminForm operation="brand" title="Edit brand">
								<input name="id" type="hidden" value={brand.id} />
								<Field
									defaultValue={brand.name}
									label="Name"
									name="name"
									required
								/>
								<Field
									defaultValue={brand.slug}
									label="Slug"
									name="slug"
									required
								/>
								<Field
									defaultValue={brand.website_url ?? ""}
									label="Website (HTTPS)"
									name="website_url"
									type="url"
								/>
								<CheckboxField
									checked={brand.is_active}
									label="Make visible to shoppers"
									name="is_active"
								/>
							</AdminForm>
						</details>
					))}
				</RecordList>
			</section>

			<section aria-labelledby="admin-merchants-title">
				<h2 id="admin-merchants-title">Merchants, markets, and sources</h2>
				<div className="catalog-admin-grid">
					<AdminForm operation="merchant" title="Create merchant">
						<Field label="Merchant name" name="name" required maxLength={160} />
						<Field
							label="Website (HTTPS)"
							name="website_url"
							required
							type="url"
						/>
						<CheckboxField
							label="Enable merchant listings (not a partnership claim)"
							name="is_active"
						/>
					</AdminForm>
					<AdminForm operation="market" title="Add merchant market">
						<SelectField label="Merchant" name="merchant_id" required>
							{merchants.map((merchant) => (
								<option key={merchant.id} value={merchant.id}>
									{merchant.name}
								</option>
							))}
						</SelectField>
						<Field
							label="Country code"
							name="country_code"
							required
							maxLength={2}
						/>
						<Field
							label="Currency code"
							name="currency_code"
							required
							maxLength={3}
						/>
						<CheckboxField label="Enable market" name="is_active" />
					</AdminForm>
					<AdminForm operation="source" title="Record a data source">
						<Field label="Source name" name="name" required maxLength={200} />
						<Field
							label="Source URL (HTTPS)"
							name="source_url"
							required
							type="url"
						/>
						<SelectField label="Source type" name="source_type" required>
							<option value="manual_verified">Manual research</option>
							<option value="merchant_provided">Merchant-provided</option>
							<option value="official_feed">Official feed</option>
							<option value="user_submitted">User-submitted</option>
							<option value="ai_generated">
								AI-generated (never verified alone)
							</option>
						</SelectField>
						<SelectField
							label="Merchant (for merchant-provided source)"
							name="merchant_id"
						>
							<option value="">None</option>
							{merchants.map((merchant) => (
								<option key={merchant.id} value={merchant.id}>
									{merchant.name}
								</option>
							))}
						</SelectField>
					</AdminForm>
				</div>
				<RecordList>
					{merchants.map((merchant) => (
						<details className="catalog-admin-record" key={merchant.id}>
							<summary>
								{merchant.name}{" "}
								<span>{merchant.is_active ? "active" : "inactive"}</span>
							</summary>
							<AdminForm operation="merchant" title="Edit merchant">
								<input name="id" type="hidden" value={merchant.id} />
								<Field
									defaultValue={merchant.name}
									label="Name"
									name="name"
									required
								/>
								<Field
									defaultValue={merchant.website_url}
									label="Website (HTTPS)"
									name="website_url"
									required
									type="url"
								/>
								<CheckboxField
									checked={merchant.is_active}
									label="Enable merchant listings (not a partnership claim)"
									name="is_active"
								/>
							</AdminForm>
						</details>
					))}
					{markets.map((market) => (
						<details className="catalog-admin-record" key={market.id}>
							<summary>
								{market.country_code} / {market.currency_code}{" "}
								<span>{market.is_active ? "active" : "inactive"}</span>
							</summary>
							<AdminForm operation="market" title="Edit merchant market">
								<input name="id" type="hidden" value={market.id} />
								<SelectField
									defaultValue={market.merchant_id}
									label="Merchant"
									name="merchant_id"
									required
								>
									{merchants.map((merchant) => (
										<option key={merchant.id} value={merchant.id}>
											{merchant.name}
										</option>
									))}
								</SelectField>
								<Field
									defaultValue={market.country_code}
									label="Country code"
									name="country_code"
									required
									maxLength={2}
								/>
								<Field
									defaultValue={market.currency_code}
									label="Currency code"
									name="currency_code"
									required
									maxLength={3}
								/>
								<CheckboxField
									checked={market.is_active}
									label="Enable market"
									name="is_active"
								/>
							</AdminForm>
						</details>
					))}
					{sources.map((source) => (
						<p className="catalog-admin-record" key={source.id}>
							{source.name} · {source.source_type}
						</p>
					))}
				</RecordList>
			</section>

			<section aria-labelledby="admin-spec-title">
				<h2 id="admin-spec-title">Specifications and images</h2>
				<div className="catalog-admin-grid">
					<AdminForm
						operation="specification"
						title="Add product specification"
					>
						<SelectField label="Product" name="product_id" required>
							{products.map((product) => (
								<option key={product.id} value={product.id}>
									{product.name}
								</option>
							))}
						</SelectField>
						<SelectField label="Data source" name="source_id" required>
							{sources
								.filter((source) => source.source_type !== "ai_generated")
								.map((source) => (
									<option key={source.id} value={source.id}>
										{source.name}
									</option>
								))}
						</SelectField>
						<Field
							label="Specification name"
							name="name"
							required
							maxLength={120}
						/>
						<Field label="Value" name="value" required maxLength={1000} />
						<Field label="Unit" name="unit" maxLength={40} />
						<CheckboxField
							label="I verified this detail against the selected source"
							name="verified"
							required
						/>
					</AdminForm>
					<AdminForm operation="image" title="Add sourced product image">
						<SelectField label="Product" name="product_id" required>
							{products.map((product) => (
								<option key={product.id} value={product.id}>
									{product.name}
								</option>
							))}
						</SelectField>
						<SelectField
							label="Data source / image-rights evidence"
							name="source_id"
							required
						>
							{sources
								.filter((source) => source.source_type !== "ai_generated")
								.map((source) => (
									<option key={source.id} value={source.id}>
										{source.name}
									</option>
								))}
						</SelectField>
						<Field
							label="Image URL (HTTPS)"
							name="image_url"
							required
							type="url"
						/>
						<Field
							label="Alternative text"
							name="alt_text"
							required
							maxLength={240}
						/>
						<CheckboxField label="Primary product image" name="is_primary" />
					</AdminForm>
				</div>
			</section>

			<section aria-labelledby="admin-offer-title">
				<h2 id="admin-offer-title">Merchant offers and price history</h2>
				<div className="catalog-admin-grid">
					<AdminForm operation="offer" title="Create merchant offer draft">
						<SelectField label="Product" name="product_id" required>
							{products.map((product) => (
								<option key={product.id} value={product.id}>
									{product.name}
								</option>
							))}
						</SelectField>
						<SelectField label="Merchant market" name="market_id" required>
							{markets
								.filter((market) => market.is_active)
								.map((market) => (
									<option key={market.id} value={market.id}>
										{merchantName(merchants, market.merchant_id)} ·{" "}
										{market.country_code} · {market.currency_code}
									</option>
								))}
						</SelectField>
						<Field
							label="Source name"
							name="source_name"
							required
							maxLength={200}
						/>
						<Field
							label="Merchant product URL (HTTPS)"
							name="product_url"
							required
							type="url"
						/>
						<Field
							label="Price (exact merchant currency)"
							name="price"
							type="number"
							step="0.01"
							min="0"
						/>
						<Field label="Merchant SKU" name="merchant_sku" maxLength={160} />
						<SelectField label="Availability" name="availability" required>
							{availabilityOptions.map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</SelectField>
					</AdminForm>
					<AdminForm
						operation="update-price"
						title="Record a new price observation"
					>
						<SelectField label="Offer" name="offer_id" required>
							{offers.map((offer) => (
								<option key={offer.id} value={offer.id}>
									{productName(products, offer.product_id)} · {offer.status}
								</option>
							))}
						</SelectField>
						<SelectField label="Verified data source" name="source_id" required>
							{sources
								.filter((source) => source.source_type !== "ai_generated")
								.map((source) => (
									<option key={source.id} value={source.id}>
										{source.name}
									</option>
								))}
						</SelectField>
						<Field
							label="Price (blank if unavailable)"
							name="price"
							type="number"
							step="0.01"
							min="0"
						/>
						<SelectField label="Availability" name="availability" required>
							{availabilityOptions.map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</SelectField>
					</AdminForm>
				</div>
				<RecordList>
					{offers.map((offer) => (
						<div className="catalog-admin-record" key={offer.id}>
							<strong>{productName(products, offer.product_id)}</strong>
							<span>
								{" "}
								· {offer.status} · {offer.availability.replaceAll("_", " ")}
							</span>
							{offer.status !== "published" ? (
								<AdminForm
									operation="verify-offer"
									title="Verify this offer"
									buttonLabel="Verify and publish offer"
								>
									<input name="offer_id" type="hidden" value={offer.id} />
								</AdminForm>
							) : null}
						</div>
					))}
				</RecordList>
			</section>

			<section aria-labelledby="admin-affiliate-title">
				<h2 id="admin-affiliate-title">Affiliate account and link controls</h2>
				<p>
					Provider records are options only. Approval must be verified by an
					administrator; tracking hosts require a source URL documenting the
					official network domain. No network API or conversion tracking is
					enabled, and external links are not checked automatically.
				</p>
				<div className="catalog-admin-grid">
					<AdminForm
						operation="affiliate-account"
						title="Set network account status"
					>
						<SelectField label="Affiliate network" name="network" required>
							{networkOptions.map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</SelectField>
						<SelectField label="Account status" name="account_status" required>
							<option value="not_configured">Not configured</option>
							<option value="pending">Pending</option>
							<option value="approved">Approved</option>
							<option value="suspended">Suspended</option>
						</SelectField>
						<CheckboxField
							label="I verified approval in the network account"
							name="approval_confirmed"
						/>
						<p>Only check this when setting status to Approved.</p>
					</AdminForm>
					<AdminForm
						operation="tracking-host"
						title="Record a verified tracking host"
					>
						<SelectField label="Affiliate network" name="network" required>
							{networkOptions.map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</SelectField>
						<Field
							label="Tracking hostname"
							name="hostname"
							required
							maxLength={253}
						/>
						<Field
							label="Official evidence URL (HTTPS)"
							name="evidence_url"
							required
							type="url"
						/>
					</AdminForm>
					<AdminForm
						operation="affiliate-link"
						title="Create inactive affiliate-link draft"
					>
						<SelectField label="Verified offer" name="offer_id" required>
							{offers.map((offer) => (
								<option key={offer.id} value={offer.id}>
									{productName(products, offer.product_id)}
								</option>
							))}
						</SelectField>
						<SelectField label="Network" name="network" required>
							{networkOptions.map(([value, label]) => (
								<option key={value} value={value}>
									{label}
								</option>
							))}
						</SelectField>
						<Field
							label="Merchant destination URL"
							name="destination_url"
							required
							type="url"
						/>
						<Field
							label="Network tracking URL (optional)"
							name="tracking_url"
							type="url"
						/>
						<SelectField
							label="Verified tracking host (if using a tracking URL)"
							name="tracking_host"
						>
							<option value="">None</option>
							{trackingHosts
								.filter((host) => host.is_active)
								.map((host) => (
									<option
										key={`${host.network}:${host.hostname}`}
										value={host.hostname}
									>
										{host.network} · {host.hostname}
									</option>
								))}
						</SelectField>
					</AdminForm>
				</div>
				<RecordList>
					{affiliateAccounts.map((account) => (
						<p className="catalog-admin-record" key={account.network}>
							{account.network}: {account.account_status}
							{account.approval_verified_at
								? ` · approval verified ${dateLabel(account.approval_verified_at)}`
								: ""}
						</p>
					))}
					{trackingHosts.map((host) => (
						<div
							className="catalog-admin-record"
							key={`${host.network}:${host.hostname}`}
						>
							<p>
								{host.network}: {host.hostname} ·{" "}
								{host.is_active ? "verified and active" : "disabled"} ·{" "}
								<a href={host.evidence_url} rel="noreferrer" target="_blank">
									evidence
								</a>
							</p>
							<AdminForm
								operation="tracking-host-status"
								title={host.is_active ? "Disable host" : "Reactivate host"}
								buttonLabel={host.is_active ? "Disable host" : "Reactivate"}
							>
								<input name="network" type="hidden" value={host.network} />
								<input name="hostname" type="hidden" value={host.hostname} />
								<input
									name="is_active"
									type="hidden"
									value={host.is_active ? "false" : "true"}
								/>
							</AdminForm>
						</div>
					))}
					{affiliateLinks.map((link) => (
						<div className="catalog-admin-record" key={link.id}>
							<strong>{link.network}</strong>
							<span>
								{" "}
								· {link.status} · {link.destination_url}
							</span>
							{link.last_checked_at ? (
								<p>
									Manual check: {dateLabel(link.last_checked_at)}
									{link.last_http_status
										? ` · HTTP ${link.last_http_status}`
										: ""}
									{link.validation_note ? ` · ${link.validation_note}` : ""}
								</p>
							) : null}
							<div className="catalog-admin-actions">
								{link.status === "draft" || link.status === "paused" ? (
									<AdminForm
										operation="activate-affiliate-link"
										title="Activate after approval checks"
										buttonLabel="Activate"
									>
										<input name="link_id" type="hidden" value={link.id} />
									</AdminForm>
								) : null}
								{link.status === "active" ? (
									<AdminForm
										operation="pause-affiliate-link"
										title="Pause link"
										buttonLabel="Pause"
									>
										<input name="link_id" type="hidden" value={link.id} />
									</AdminForm>
								) : null}
								<AdminForm
									operation="record-affiliate-check"
									title="Record manual link check"
									buttonLabel="Save check; keep paused"
								>
									<input name="link_id" type="hidden" value={link.id} />
									<SelectField
										label="Manual result"
										name="check_result"
										required
									>
										<option value="working">Working</option>
										<option value="broken">Broken</option>
									</SelectField>
									<Field
										label="Observed HTTP status (optional)"
										name="http_status"
										type="number"
										min="100"
										max="599"
									/>
									<Field
										label="Check note"
										name="validation_note"
										required
										maxLength={500}
									/>
								</AdminForm>
							</div>
						</div>
					))}
				</RecordList>
			</section>
		</main>
	);
}

const networkOptions: Array<[AffiliateNetwork, string]> = [
	["amazon_associates", "Amazon Associates"],
	["ebay_partner_network", "eBay Partner Network"],
	["awin", "Awin"],
	["cj", "CJ Affiliate"],
	["impact", "Impact"],
	["other", "Other"],
];

const availabilityOptions: Array<[ProductAvailability, string]> = [
	["in_stock", "In stock"],
	["out_of_stock", "Out of stock"],
	["preorder", "Pre-order"],
	["discontinued", "Discontinued"],
	["unknown", "Unknown"],
];

function AdminForm({
	operation,
	title,
	buttonLabel = "Save record",
	children,
}: {
	operation: string;
	title: string;
	buttonLabel?: string;
	children: React.ReactNode;
}) {
	return (
		<form
			action="/api/admin/catalog"
			className="catalog-admin-form"
			method="post"
		>
			<input name="operation" type="hidden" value={operation} />
			<h3>{title}</h3>
			{children}
			<button className="site-button site-button-primary" type="submit">
				{buttonLabel}
			</button>
		</form>
	);
}

function Field({
	label,
	name,
	type = "text",
	required = false,
	defaultValue,
	maxLength,
	step,
	min,
	max,
}: {
	label: string;
	name: string;
	type?: string;
	required?: boolean;
	defaultValue?: string;
	maxLength?: number;
	step?: string;
	min?: string;
	max?: string;
}) {
	return (
		<label className="catalog-admin-field">
			{label}
			<input
				defaultValue={defaultValue}
				maxLength={maxLength}
				min={min}
				name={name}
				required={required}
				step={step}
				max={max}
				type={type}
			/>
		</label>
	);
}

function SelectField({
	label,
	name,
	required = false,
	defaultValue,
	children,
}: {
	label: string;
	name: string;
	required?: boolean;
	defaultValue?: string;
	children: React.ReactNode;
}) {
	return (
		<label className="catalog-admin-field">
			{label}
			<select defaultValue={defaultValue} name={name} required={required}>
				{children}
			</select>
		</label>
	);
}

function CheckboxField({
	label,
	name,
	checked = false,
	required = false,
}: {
	label: string;
	name: string;
	checked?: boolean;
	required?: boolean;
}) {
	return (
		<label className="catalog-admin-checkbox">
			<input
				defaultChecked={checked}
				name={name}
				required={required}
				type="checkbox"
			/>
			<span>{label}</span>
		</label>
	);
}

function RecordList({ children }: { children: React.ReactNode }) {
	return <div className="catalog-admin-record-list">{children}</div>;
}

function merchantName(
	merchants: Array<{ id: string; name: string }>,
	merchantId: string,
) {
	return (
		merchants.find((merchant) => merchant.id === merchantId)?.name ?? "Merchant"
	);
}

function productName(
	products: Array<{ id: string; name: string }>,
	productId: string,
) {
	return (
		products.find((product) => product.id === productId)?.name ?? "Product"
	);
}

function dateLabel(value: string) {
	return new Intl.DateTimeFormat("en", {
		dateStyle: "medium",
		timeZone: "UTC",
	}).format(new Date(value));
}
