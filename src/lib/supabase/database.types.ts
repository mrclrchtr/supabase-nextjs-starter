type Table<Row> = {
	Row: Row;
	Insert: Partial<Row>;
	Update: Partial<Row>;
	Relationships: [];
};

export type CatalogStatus = "draft" | "published" | "archived";
export type VerificationStatus = "pending" | "verified" | "stale" | "rejected";
export type ProductAvailability =
	| "in_stock"
	| "out_of_stock"
	| "preorder"
	| "discontinued"
	| "unknown";
export type CatalogSourceType =
	| "manual_verified"
	| "merchant_provided"
	| "official_feed"
	| "user_submitted"
	| "ai_generated";
export type AffiliateNetwork =
	| "amazon_associates"
	| "ebay_partner_network"
	| "awin"
	| "cj"
	| "impact"
	| "other";
export type AffiliateLinkStatus = "draft" | "active" | "paused" | "broken";
export type AffiliateAccountStatus =
	| "not_configured"
	| "pending"
	| "approved"
	| "suspended";

type ProductRow = {
	id: string;
	brand_id: string | null;
	slug: string;
	name: string;
	model_number: string | null;
	description: string | null;
	status: CatalogStatus;
	verification_status: VerificationStatus;
	verified_at: string | null;
	verified_by: string | null;
	search_document: string;
	created_at: string;
	updated_at: string;
};

type BrandRow = {
	id: string;
	name: string;
	slug: string;
	website_url: string | null;
	is_active: boolean;
	created_at: string;
	updated_at: string;
};

type CategoryRow = {
	id: string;
	parent_id: string | null;
	name: string;
	slug: string;
	description: string | null;
	is_active: boolean;
	sort_order: number;
	created_at: string;
	updated_at: string;
};

type MerchantRow = {
	id: string;
	name: string;
	website_url: string;
	integration_type:
		| "manual"
		| "official_feed"
		| "official_api"
		| "affiliate_network";
	relationship_verified_at: string | null;
	is_active: boolean;
	created_at: string;
	updated_at: string;
};

type MerchantMarketRow = {
	id: string;
	merchant_id: string;
	country_code: string;
	currency_code: string;
	is_active: boolean;
	created_at: string;
};

type DataSourceRow = {
	id: string;
	source_type: CatalogSourceType;
	name: string;
	source_url: string | null;
	external_reference: string | null;
	merchant_id: string | null;
	created_by: string | null;
	created_at: string;
};

type ProductSourceRow = {
	id: string;
	product_id: string;
	data_source_id: string;
	verification_status: VerificationStatus;
	observed_at: string;
	verified_at: string | null;
	verified_by: string | null;
	notes: string | null;
	created_at: string;
};

type ProductCategoryRow = {
	product_id: string;
	category_id: string;
	created_at: string;
};

type ProductSpecificationRow = {
	id: string;
	product_id: string;
	data_source_id: string;
	name: string;
	value: string;
	unit: string | null;
	verification_status: VerificationStatus;
	verified_at: string | null;
	verified_by: string | null;
	sort_order: number;
	created_at: string;
	updated_at: string;
};

type ProductImageRow = {
	id: string;
	product_id: string;
	data_source_id: string;
	image_url: string;
	alt_text: string;
	is_primary: boolean;
	sort_order: number;
	created_at: string;
};

type ProductOfferRow = {
	id: string;
	product_id: string;
	merchant_market_id: string;
	data_source_id: string | null;
	merchant_sku: string | null;
	product_url: string;
	price: number | null;
	availability: ProductAvailability;
	status: CatalogStatus;
	verification_status: VerificationStatus;
	verified_at: string | null;
	verified_by: string | null;
	last_seen_at: string | null;
	created_at: string;
	updated_at: string;
};

type OfferPriceHistoryRow = {
	id: number;
	offer_id: string;
	price: number | null;
	currency_code: string;
	availability: ProductAvailability;
	source_id: string | null;
	observed_at: string;
};

type AffiliateLinkRow = {
	id: string;
	public_id: string;
	offer_id: string;
	network: AffiliateNetwork;
	destination_url: string;
	tracking_url: string | null;
	tracking_host: string | null;
	status: AffiliateLinkStatus;
	last_checked_at: string | null;
	last_http_status: number | null;
	validation_note: string | null;
	created_at: string;
	updated_at: string;
};

type AffiliateClickRow = {
	id: number;
	affiliate_link_id: string;
	clicked_at: string;
	campaign_source: string | null;
	campaign_medium: string | null;
	campaign_name: string | null;
	landing_path: string | null;
};

type ComparisonGroupRow = {
	id: string;
	user_id: string;
	name: string;
	created_at: string;
	updated_at: string;
};

type ComparisonGroupItemRow = {
	group_id: string;
	product_id: string;
	position: number;
	created_at: string;
};

type SearchProductRow = Pick<
	ProductRow,
	| "id"
	| "brand_id"
	| "slug"
	| "name"
	| "model_number"
	| "description"
	| "verification_status"
	| "verified_at"
	| "created_at"
>;

type SearchProductRowWithImage = SearchProductRow & {
	image_url: string | null;
	image_alt_text: string | null;
};

export type Database = {
	public: {
		Tables: {
			affiliate_clicks: Table<AffiliateClickRow>;
			affiliate_links: Table<AffiliateLinkRow>;
			affiliate_network_accounts: Table<{
				network: AffiliateNetwork;
				account_status: AffiliateAccountStatus;
				approval_verified_at: string | null;
				approval_verified_by: string | null;
				updated_at: string;
			}>;
			affiliate_tracking_hosts: Table<{
				network: AffiliateNetwork;
				hostname: string;
				evidence_url: string;
				verified_at: string;
				verified_by: string | null;
				is_active: boolean;
			}>;
			brands: Table<BrandRow>;
			catalog_admins: Table<{
				user_id: string;
				granted_at: string;
				granted_by: string | null;
			}>;
			categories: Table<CategoryRow>;
			comparison_group_items: Table<ComparisonGroupItemRow>;
			comparison_groups: Table<ComparisonGroupRow>;
			data_sources: Table<DataSourceRow>;
			merchants: Table<MerchantRow>;
			merchant_markets: Table<MerchantMarketRow>;
			offer_price_history: Table<OfferPriceHistoryRow>;
			product_categories: Table<ProductCategoryRow>;
			product_images: Table<ProductImageRow>;
			product_offers: Table<ProductOfferRow>;
			product_sources: Table<ProductSourceRow>;
			product_specifications: Table<ProductSpecificationRow>;
			products: Table<ProductRow>;
		};
		Views: Record<string, never>;
		Functions: {
			is_catalog_admin: {
				Args: Record<string, never>;
				Returns: boolean;
			};
			is_public_affiliate_link_eligible: {
				Args: { p_affiliate_link_id: string };
				Returns: boolean;
			};
			is_verified_product_source: {
				Args: { p_data_source_id: string; p_product_id: string };
				Returns: boolean;
			};
			admin_add_product_source: {
				Args: { p_data_source_id: string; p_product_id: string };
				Returns: undefined;
			};
			admin_archive_product: {
				Args: { p_product_id: string };
				Returns: undefined;
			};
			admin_create_offer: {
				Args: {
					p_availability: ProductAvailability;
					p_merchant_market_id: string;
					p_merchant_sku?: string | null;
					p_price: number | null;
					p_product_id: string;
					p_product_url: string;
					p_source_name: string;
				};
				Returns: string;
			};
			admin_create_product_specification: {
				Args: {
					p_data_source_id: string;
					p_name: string;
					p_product_id: string;
					p_unit?: string | null;
					p_value: string;
					p_verified?: boolean;
				};
				Returns: string;
			};
			admin_create_product: {
				Args: {
					p_brand_id?: string | null;
					p_category_id?: string | null;
					p_description?: string | null;
					p_model_number?: string | null;
					p_name: string;
					p_slug: string;
					p_source_name: string;
					p_source_url: string;
				};
				Returns: string;
			};
			admin_update_product: {
				Args: {
					p_brand_id: string | null;
					p_description: string | null;
					p_model_number: string | null;
					p_name: string;
					p_product_id: string;
					p_slug: string;
				};
				Returns: undefined;
			};
			admin_verify_offer: {
				Args: { p_offer_id: string };
				Returns: undefined;
			};
			admin_verify_product: {
				Args: { p_product_id: string };
				Returns: undefined;
			};
			record_affiliate_click: {
				Args: {
					p_campaign_medium?: string | null;
					p_campaign_name?: string | null;
					p_campaign_source?: string | null;
					p_landing_path?: string | null;
					p_public_id: string;
				};
				Returns: string;
			};
			search_catalog_products: {
				Args: {
					p_availability?: ProductAvailability | null;
					p_brand_slug?: string | null;
					p_category_slug?: string | null;
					p_currency_code?: string | null;
					p_limit?: number;
					p_offset?: number;
					p_query?: string | null;
					p_sort?: string;
				};
				Returns: SearchProductRowWithImage[];
			};
			update_offer_price: {
				Args: {
					p_availability: ProductAvailability;
					p_offer_id: string;
					p_price: number | null;
					p_source_id?: string | null;
				};
				Returns: undefined;
			};
		};
		Enums: {
			affiliate_link_status: AffiliateLinkStatus;
			affiliate_network_type: AffiliateNetwork;
			affiliate_account_status: AffiliateAccountStatus;
			catalog_record_status: CatalogStatus;
			catalog_source_type: CatalogSourceType;
			catalog_verification_status: VerificationStatus;
			merchant_integration_type:
				| "manual"
				| "official_feed"
				| "official_api"
				| "affiliate_network";
			product_availability: ProductAvailability;
		};
		CompositeTypes: Record<string, never>;
	};
};
