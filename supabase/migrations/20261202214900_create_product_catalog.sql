create type public.catalog_record_status as enum ('draft', 'published', 'archived');
create type public.catalog_verification_status as enum (
  'pending',
  'verified',
  'stale',
  'rejected'
);
create type public.catalog_source_type as enum (
  'manual_verified',
  'merchant_provided',
  'official_feed',
  'user_submitted',
  'ai_generated'
);
create type public.product_availability as enum (
  'in_stock',
  'out_of_stock',
  'preorder',
  'discontinued',
  'unknown'
);
create type public.merchant_integration_type as enum (
  'manual',
  'official_feed',
  'official_api',
  'affiliate_network'
);
create type public.affiliate_network_type as enum (
  'amazon_associates',
  'ebay_partner_network',
  'awin',
  'cj',
  'impact',
  'other'
);
create type public.affiliate_link_status as enum (
  'draft',
  'active',
  'paused',
  'broken'
);
create type public.affiliate_account_status as enum (
  'not_configured',
  'pending',
  'approved',
  'suspended'
);

create table public.affiliate_network_accounts (
  network public.affiliate_network_type primary key,
  account_status public.affiliate_account_status not null default 'not_configured',
  approval_verified_at timestamptz,
  approval_verified_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  check (
    (account_status = 'approved') = (approval_verified_at is not null)
  )
);

create table public.affiliate_tracking_hosts (
  network public.affiliate_network_type not null,
  hostname text not null check (
    hostname = lower(hostname)
    and hostname ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'
    and hostname !~ '^[0-9]+(\.[0-9]+){1,3}$'
  ),
  evidence_url text not null check (evidence_url ~* '^https://[^[:space:]]+$'),
  verified_at timestamptz not null default now(),
  verified_by uuid references auth.users (id) on delete set null,
  is_active boolean not null default true,
  primary key (network, hostname)
);

create table public.catalog_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  website_url text check (
    website_url is null or website_url ~* '^https://[^[:space:]]+$'
  ),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete restrict,
  name text not null check (length(btrim(name)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);

create index categories_parent_id_idx on public.categories (parent_id);
create index categories_active_order_idx
  on public.categories (sort_order, name)
  where is_active;

create function public.prevent_category_cycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is null then
    return new;
  end if;

  if exists (
    with recursive descendants(id) as (
      select categories.id
      from public.categories as categories
      where categories.parent_id = new.id
      union
      select categories.id
      from public.categories as categories
      join descendants on categories.parent_id = descendants.id
    )
    select 1
    from descendants
    where descendants.id = new.parent_id
  ) then
    raise exception 'Category hierarchy cannot contain a cycle'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger categories_prevent_cycle
before insert or update of parent_id on public.categories
for each row execute function public.prevent_category_cycle();

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 160),
  website_url text not null check (
    website_url ~* '^https://[^[:space:]]+$'
  ),
  integration_type public.merchant_integration_type not null default 'manual',
  relationship_verified_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index merchants_active_name_idx
  on public.merchants (name)
  where is_active;

create table public.merchant_markets (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique (merchant_id, country_code, currency_code),
  unique (merchant_id, id)
);

create index merchant_markets_merchant_active_idx
  on public.merchant_markets (merchant_id, country_code, currency_code)
  where is_active;

create table public.data_sources (
  id uuid primary key default gen_random_uuid(),
  source_type public.catalog_source_type not null,
  name text not null check (length(btrim(name)) between 1 and 200),
  source_url text check (
    source_url is null or source_url ~* '^https://[^[:space:]]+$'
  ),
  external_reference text,
  merchant_id uuid references public.merchants (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    source_type <> 'merchant_provided'
    or merchant_id is not null
  )
);

create index data_sources_merchant_id_idx
  on public.data_sources (merchant_id)
  where merchant_id is not null;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references public.brands (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) between 1 and 240),
  model_number text,
  description text,
  status public.catalog_record_status not null default 'draft',
  verification_status public.catalog_verification_status not null default 'pending',
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    status <> 'published'
    or (
      verification_status = 'verified'
      and verified_at is not null
    )
  )
);

create index products_brand_id_idx on public.products (brand_id);
create index products_publication_idx
  on public.products (status, verified_at desc)
  where status = 'published' and verification_status = 'verified';
create index products_name_lower_idx on public.products (lower(name));

alter table public.products
  add column search_document tsvector generated always as (
    to_tsvector(
      'simple',
      coalesce(name, '') || ' ' || coalesce(model_number, '') || ' ' ||
      coalesce(description, '')
    )
  ) stored;
create index products_search_document_idx
  on public.products using gin (search_document);

create table public.product_categories (
  product_id uuid not null references public.products (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (product_id, category_id)
);

create index product_categories_category_product_idx
  on public.product_categories (category_id, product_id);

create table public.product_sources (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  data_source_id uuid not null references public.data_sources (id) on delete restrict,
  verification_status public.catalog_verification_status not null default 'pending',
  observed_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  unique (product_id, data_source_id, observed_at),
  check (
    verification_status <> 'verified'
    or verified_at is not null
  )
);

create index product_sources_product_observed_idx
  on public.product_sources (product_id, observed_at desc);
create index product_sources_source_id_idx
  on public.product_sources (data_source_id);

create table public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  data_source_id uuid not null references public.data_sources (id) on delete restrict,
  name text not null check (length(btrim(name)) between 1 and 120),
  value text not null check (length(btrim(value)) between 1 and 1000),
  unit text check (unit is null or length(btrim(unit)) <= 40),
  verification_status public.catalog_verification_status not null default 'pending',
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, name),
  check (
    verification_status <> 'verified'
    or verified_at is not null
  )
);

create index product_specifications_product_order_idx
  on public.product_specifications (product_id, sort_order, name);
create index product_specifications_source_id_idx
  on public.product_specifications (data_source_id)
  where data_source_id is not null;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  data_source_id uuid not null references public.data_sources (id) on delete restrict,
  image_url text not null check (image_url ~* '^https://[^[:space:]]+$'),
  alt_text text not null check (length(btrim(alt_text)) between 1 and 240),
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index product_images_product_order_idx
  on public.product_images (product_id, sort_order);
create index product_images_source_id_idx
  on public.product_images (data_source_id)
  where data_source_id is not null;
create unique index product_images_one_primary_idx
  on public.product_images (product_id)
  where is_primary;

create table public.product_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  merchant_market_id uuid not null
    references public.merchant_markets (id) on delete restrict,
  data_source_id uuid references public.data_sources (id) on delete restrict,
  merchant_sku text,
  product_url text not null check (product_url ~* '^https://[^[:space:]]+$'),
  price numeric(12, 2) check (price is null or price >= 0),
  availability public.product_availability not null default 'unknown',
  status public.catalog_record_status not null default 'draft',
  verification_status public.catalog_verification_status not null default 'pending',
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    status <> 'published'
    or (
      verification_status = 'verified'
      and verified_at is not null
      and data_source_id is not null
    )
  )
);

create unique index product_offers_merchant_sku_idx
  on public.product_offers (merchant_market_id, merchant_sku)
  where merchant_sku is not null;
create index product_offers_product_status_idx
  on public.product_offers (product_id, status, price);
create index product_offers_market_id_idx
  on public.product_offers (merchant_market_id);
create index product_offers_source_id_idx
  on public.product_offers (data_source_id)
  where data_source_id is not null;

create table public.offer_price_history (
  id bigint generated always as identity primary key,
  offer_id uuid not null references public.product_offers (id) on delete cascade,
  price numeric(12, 2) check (price is null or price >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  availability public.product_availability not null,
  source_id uuid references public.data_sources (id) on delete restrict,
  observed_at timestamptz not null default now(),
  unique (offer_id, observed_at)
);

create index offer_price_history_offer_time_idx
  on public.offer_price_history (offer_id, observed_at desc);
create index offer_price_history_source_id_idx
  on public.offer_price_history (source_id)
  where source_id is not null;

create table public.affiliate_links (
  id uuid primary key default gen_random_uuid(),
  public_id uuid not null unique default gen_random_uuid(),
  offer_id uuid not null references public.product_offers (id) on delete cascade,
  network public.affiliate_network_type not null,
  destination_url text not null check (
    destination_url ~* '^https://[^[:space:]]+$'
  ),
  tracking_url text check (
    tracking_url is null or tracking_url ~* '^https://[^[:space:]]+$'
  ),
  tracking_host text,
  status public.affiliate_link_status not null default 'draft',
  last_checked_at timestamptz,
  last_http_status integer check (
    last_http_status is null or last_http_status between 100 and 599
  ),
  validation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (offer_id, network),
  foreign key (network, tracking_host)
    references public.affiliate_tracking_hosts (network, hostname),
  check (
    status <> 'active'
    or (
      tracking_url is not null
      and tracking_host is not null
    )
  )
);

create index affiliate_links_offer_status_idx
  on public.affiliate_links (offer_id, status);

create table public.affiliate_clicks (
  id bigint generated always as identity primary key,
  affiliate_link_id uuid not null
    references public.affiliate_links (id) on delete restrict,
  clicked_at timestamptz not null default now(),
  campaign_source text check (
    campaign_source is null or length(campaign_source) <= 120
  ),
  campaign_medium text check (
    campaign_medium is null or length(campaign_medium) <= 120
  ),
  campaign_name text check (
    campaign_name is null or length(campaign_name) <= 120
  ),
  landing_path text check (
    landing_path is null
    or (
      length(landing_path) <= 500
      and landing_path like '/%'
      and landing_path not like '//%'
    )
  )
);

create index affiliate_clicks_link_time_idx
  on public.affiliate_clicks (affiliate_link_id, clicked_at desc);
create index affiliate_clicks_time_idx
  on public.affiliate_clicks (clicked_at desc);

create table public.comparison_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'My comparison'
    check (length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index comparison_groups_user_updated_idx
  on public.comparison_groups (user_id, updated_at desc);

create table public.comparison_group_items (
  group_id uuid not null references public.comparison_groups (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  position smallint not null check (position between 0 and 5),
  created_at timestamptz not null default now(),
  primary key (group_id, product_id),
  unique (group_id, position)
);

create index comparison_group_items_product_id_idx
  on public.comparison_group_items (product_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger brands_set_updated_at
before update on public.brands
for each row execute function public.set_updated_at();

create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

create trigger merchants_set_updated_at
before update on public.merchants
for each row execute function public.set_updated_at();

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create trigger product_specifications_set_updated_at
before update on public.product_specifications
for each row execute function public.set_updated_at();

create trigger product_offers_set_updated_at
before update on public.product_offers
for each row execute function public.set_updated_at();

create trigger affiliate_links_set_updated_at
before update on public.affiliate_links
for each row execute function public.set_updated_at();

create trigger comparison_groups_set_updated_at
before update on public.comparison_groups
for each row execute function public.set_updated_at();

create trigger affiliate_network_accounts_set_updated_at
before update on public.affiliate_network_accounts
for each row execute function public.set_updated_at();

create function public.pause_network_affiliate_links()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.account_status <> 'approved'
    or new.approval_verified_at is null
  then
    update public.affiliate_links
    set status = 'paused'
    where network = new.network
      and status = 'active';
  end if;

  return new;
end;
$$;

create trigger affiliate_network_accounts_pause_links
after update of account_status, approval_verified_at
on public.affiliate_network_accounts
for each row execute function public.pause_network_affiliate_links();

create function public.pause_host_affiliate_links()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.is_active then
    update public.affiliate_links
    set status = 'paused'
    where network = new.network
      and tracking_host = new.hostname
      and status = 'active';
  end if;

  return new;
end;
$$;

create trigger affiliate_tracking_hosts_pause_links
after update of is_active on public.affiliate_tracking_hosts
for each row execute function public.pause_host_affiliate_links();

create function public.invalidate_market_offers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.affiliate_links
  set status = 'paused'
  where offer_id in (
    select offers.id
    from public.product_offers as offers
    where offers.merchant_market_id = new.id
      and offers.id is not null
  )
    and status = 'active';

  update public.product_offers
  set
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  where merchant_market_id = new.id;

  return new;
end;
$$;

revoke all on function public.invalidate_market_offers() from public;

create trigger merchant_markets_invalidate_offers
after update of merchant_id, country_code, currency_code, is_active
on public.merchant_markets
for each row
when (
  old.merchant_id is distinct from new.merchant_id
  or old.country_code is distinct from new.country_code
  or old.currency_code is distinct from new.currency_code
  or (old.is_active and not new.is_active)
)
execute function public.invalidate_market_offers();

create function public.invalidate_merchant_offers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.affiliate_links
  set status = 'paused'
  where offer_id in (
    select offers.id
    from public.product_offers as offers
    join public.merchant_markets as markets
      on markets.id = offers.merchant_market_id
    where markets.merchant_id = new.id
  )
    and status = 'active';

  update public.product_offers as offers
  set
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  from public.merchant_markets as markets
  where markets.id = offers.merchant_market_id
    and markets.merchant_id = new.id;

  return new;
end;
$$;

revoke all on function public.invalidate_merchant_offers() from public;

create trigger merchants_invalidate_offers
after update of website_url, is_active on public.merchants
for each row
when (
  old.website_url is distinct from new.website_url
  or (old.is_active and not new.is_active)
)
execute function public.invalidate_merchant_offers();

create function public.require_offer_merchant_url()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_merchant_website_url text;
  v_product_hostname text;
  v_merchant_hostname text;
begin
  select merchants.website_url
    into v_merchant_website_url
  from public.merchant_markets as markets
  join public.merchants as merchants on merchants.id = markets.merchant_id
  where markets.id = new.merchant_market_id;

  if v_merchant_website_url is null then
    raise exception 'Merchant market cannot be verified'
      using errcode = '23514';
  end if;

  v_product_hostname := lower(
    substring(new.product_url from '^https://([^/:?#]+)')
  );
  v_merchant_hostname := lower(
    substring(v_merchant_website_url from '^https://([^/:?#]+)')
  );

  if v_product_hostname is distinct from v_merchant_hostname
    and v_product_hostname not like ('%.' || v_merchant_hostname)
  then
    raise exception 'Offer URL must belong to the recorded merchant'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger product_offers_require_merchant_url
before insert or update of merchant_market_id, product_url
on public.product_offers
for each row execute function public.require_offer_merchant_url();

create function public.require_approved_affiliate_tracking()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_account_status public.affiliate_account_status;
  v_approval_verified_at timestamptz;
  v_tracking_hostname text;
  v_destination_hostname text;
  v_merchant_website_url text;
begin
  if new.status <> 'active' then
    return new;
  end if;

  if new.tracking_url is null or new.tracking_host is null then
    raise exception 'An approved tracking URL is required'
      using errcode = '23514';
  end if;

  v_tracking_hostname := lower(
    substring(new.tracking_url from '^https://([^/:?#]+)')
  );
  if v_tracking_hostname is distinct from new.tracking_host then
    raise exception 'Tracking URL host does not match the verified host'
      using errcode = '23514';
  end if;

  select merchants.website_url
    into v_merchant_website_url
  from public.product_offers as offers
  join public.merchant_markets as markets
    on markets.id = offers.merchant_market_id
  join public.merchants as merchants
    on merchants.id = markets.merchant_id
  where offers.id = new.offer_id;

  if v_merchant_website_url is null then
    raise exception 'Merchant destination cannot be verified'
      using errcode = '23514';
  end if;

  v_destination_hostname := lower(
    substring(new.destination_url from '^https://([^/:?#]+)')
  );
  v_merchant_website_url := lower(
    substring(v_merchant_website_url from '^https://([^/:?#]+)')
  );
  if v_destination_hostname is distinct from v_merchant_website_url
    and v_destination_hostname not like ('%.' || v_merchant_website_url)
  then
    raise exception 'Destination URL must belong to the recorded merchant'
      using errcode = '23514';
  end if;

  select accounts.account_status, accounts.approval_verified_at
    into v_account_status, v_approval_verified_at
  from public.affiliate_network_accounts as accounts
  where accounts.network = new.network;

  if v_account_status is distinct from 'approved'
    or v_approval_verified_at is null
  then
    raise exception 'Affiliate network account is not verified as approved'
      using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.affiliate_tracking_hosts as hosts
    where hosts.network = new.network
      and hosts.hostname = new.tracking_host
      and hosts.is_active
      and hosts.verified_at is not null
  ) then
    raise exception 'Affiliate tracking host has not been verified'
      using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.product_offers as offers
    join public.products as products on products.id = offers.product_id
    join public.merchant_markets as markets
      on markets.id = offers.merchant_market_id
    join public.merchants as merchants on merchants.id = markets.merchant_id
    where offers.id = new.offer_id
      and offers.status = 'published'
      and offers.verification_status = 'verified'
      and offers.verified_at >= now() - interval '24 hours'
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at >= now() - interval '180 days'
      and markets.is_active
      and merchants.is_active
  ) then
    raise exception 'A current verified offer is required before activation'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger affiliate_links_require_approved_tracking
before insert or update of
  status, network, offer_id, destination_url, tracking_url, tracking_host
on public.affiliate_links
for each row execute function public.require_approved_affiliate_tracking();

create function public.require_verified_product_source()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published'
    and not exists (
      select 1
      from public.product_sources as sources
      where sources.product_id = new.id
        and sources.verification_status = 'verified'
        and sources.verified_at is not null
    )
  then
    raise exception 'A verified product source is required before publication'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger products_require_verified_source
before insert or update of status, verification_status on public.products
for each row execute function public.require_verified_product_source();

create function public.invalidate_product_verification_on_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.brand_id is distinct from new.brand_id
    or old.slug is distinct from new.slug
    or old.name is distinct from new.name
    or old.model_number is distinct from new.model_number
    or old.description is distinct from new.description
  then
    new.status := 'draft';
    new.verification_status := 'pending';
    new.verified_at := null;
    new.verified_by := null;
  end if;

  return new;
end;
$$;

revoke all on function public.invalidate_product_verification_on_edit()
  from public;

create trigger products_invalidate_verification_before_edit
before update of brand_id, slug, name, model_number, description
on public.products
for each row execute function public.invalidate_product_verification_on_edit();

create function public.invalidate_product_dependents(
  p_product_id uuid,
  p_reset_specifications boolean default true
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.products
  set
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  where id = p_product_id
    and (
      status <> 'draft'
      or verification_status <> 'pending'
      or verified_at is not null
    );

  update public.product_sources
  set
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  where product_id = p_product_id;

  if p_reset_specifications then
    update public.product_specifications
    set
      verification_status = 'pending',
      verified_at = null,
      verified_by = null
    where product_id = p_product_id;
  end if;

  update public.product_offers
  set
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  where product_id = p_product_id;

  update public.affiliate_links
  set status = 'paused'
  where offer_id in (
    select offers.id
    from public.product_offers as offers
    where offers.product_id = p_product_id
  )
    and status = 'active';
end;
$$;

revoke all on function public.invalidate_product_dependents(uuid, boolean)
  from public;

create function public.invalidate_product_after_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.brand_id is not distinct from new.brand_id
    and old.slug is not distinct from new.slug
    and old.name is not distinct from new.name
    and old.model_number is not distinct from new.model_number
    and old.description is not distinct from new.description
  then
    return new;
  end if;

  perform public.invalidate_product_dependents(new.id);

  return new;
end;
$$;

revoke all on function public.invalidate_product_after_edit() from public;

create trigger products_invalidate_dependents_after_edit
after update of brand_id, slug, name, model_number, description
on public.products
for each row execute function public.invalidate_product_after_edit();

create function public.invalidate_product_from_child_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.invalidate_product_dependents(old.product_id, false);
    return old;
  end if;

  perform public.invalidate_product_dependents(new.product_id, false);
  if tg_op = 'UPDATE' and old.product_id is distinct from new.product_id then
    perform public.invalidate_product_dependents(old.product_id, false);
  end if;

  return new;
end;
$$;

revoke all on function public.invalidate_product_from_child_edit()
  from public;

create function public.invalidate_specification_verification_on_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.data_source_id is distinct from new.data_source_id
    or old.name is distinct from new.name
    or old.value is distinct from new.value
    or old.unit is distinct from new.unit
    or old.sort_order is distinct from new.sort_order
  then
    new.verification_status := 'pending';
    new.verified_at := null;
    new.verified_by := null;
  end if;

  return new;
end;
$$;

revoke all on function public.invalidate_specification_verification_on_edit()
  from public;

create trigger product_specifications_invalidate_verification_before_edit
before update of data_source_id, name, value, unit, sort_order
on public.product_specifications
for each row execute function public.invalidate_specification_verification_on_edit();

create trigger product_specifications_invalidate_product
after insert or update of data_source_id, name, value, unit, sort_order or delete
on public.product_specifications
for each row execute function public.invalidate_product_from_child_edit();

create trigger product_images_invalidate_product
after insert or update or delete on public.product_images
for each row execute function public.invalidate_product_from_child_edit();

create trigger product_categories_invalidate_product
after insert or update or delete on public.product_categories
for each row execute function public.invalidate_product_from_child_edit();

create function public.invalidate_products_for_brand_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product_id uuid;
begin
  if old.name is not distinct from new.name
    and old.website_url is not distinct from new.website_url
  then
    return new;
  end if;

  for v_product_id in
    select products.id
    from public.products as products
    where products.brand_id = new.id
  loop
    perform public.invalidate_product_dependents(v_product_id);
  end loop;

  return new;
end;
$$;

revoke all on function public.invalidate_products_for_brand_edit()
  from public;

create trigger brands_invalidate_products_after_edit
after update of name, website_url on public.brands
for each row execute function public.invalidate_products_for_brand_edit();

create function public.invalidate_offer_after_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.product_id is not distinct from new.product_id
    and old.merchant_market_id is not distinct from new.merchant_market_id
    and old.data_source_id is not distinct from new.data_source_id
    and old.merchant_sku is not distinct from new.merchant_sku
    and old.product_url is not distinct from new.product_url
    and old.price is not distinct from new.price
    and old.availability is not distinct from new.availability
  then
    return new;
  end if;

  new.status := 'draft';
  new.verification_status := 'pending';
  new.verified_at := null;
  new.verified_by := null;
  return new;
end;
$$;

revoke all on function public.invalidate_offer_after_edit() from public;

create trigger product_offers_invalidate_verification_before_edit
before update of
  product_id, merchant_market_id, data_source_id, merchant_sku,
  product_url, price, availability
on public.product_offers
for each row execute function public.invalidate_offer_after_edit();

create function public.pause_offer_links_after_edit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.product_id is distinct from new.product_id
    or old.merchant_market_id is distinct from new.merchant_market_id
    or old.data_source_id is distinct from new.data_source_id
    or old.merchant_sku is distinct from new.merchant_sku
    or old.product_url is distinct from new.product_url
    or old.price is distinct from new.price
    or old.availability is distinct from new.availability
  then
    update public.affiliate_links
    set status = 'paused'
    where offer_id = new.id
      and status = 'active';
  end if;

  return new;
end;
$$;

revoke all on function public.pause_offer_links_after_edit() from public;

create trigger product_offers_pause_links_after_edit
after update of
  product_id, merchant_market_id, data_source_id, merchant_sku,
  product_url, price, availability
on public.product_offers
for each row execute function public.pause_offer_links_after_edit();

create function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.catalog_admins as admins
    where admins.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_catalog_admin() from public;
grant execute on function public.is_catalog_admin() to authenticated;

create function public.update_offer_price(
  p_offer_id uuid,
  p_price numeric,
  p_availability public.product_availability,
  p_source_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_currency_code text;
  v_merchant_id uuid;
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  if p_price is not null and p_price < 0 then
    raise exception 'Price must be zero or greater'
      using errcode = '22023';
  end if;

  if p_source_id is null then
    raise exception 'A price data source is required'
      using errcode = '22023';
  end if;

  select markets.currency_code, markets.merchant_id
    into v_currency_code, v_merchant_id
  from public.product_offers as offers
  join public.merchant_markets as markets
    on markets.id = offers.merchant_market_id
  where offers.id = p_offer_id;

  if not found then
    raise exception 'Offer not found' using errcode = 'P0002';
  end if;

  update public.affiliate_links
  set status = 'paused'
  where offer_id = p_offer_id and status = 'active';

  if not exists (
    select 1
    from public.data_sources as sources
    where sources.id = p_source_id
      and sources.source_url is not null
      and sources.source_type <> 'ai_generated'
      and (
        sources.merchant_id is null
        or sources.merchant_id = v_merchant_id
      )
  ) then
    raise exception 'A valid source for this merchant is required'
      using errcode = '23514';
  end if;

  update public.product_offers as offers
  set
    price = p_price,
    availability = p_availability,
    data_source_id = p_source_id,
    last_seen_at = now(),
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null,
    updated_at = now()
  where offers.id = p_offer_id;

  if not found then
    raise exception 'Offer not found' using errcode = 'P0002';
  end if;

  insert into public.offer_price_history (
    offer_id,
    price,
    currency_code,
    availability,
    source_id
  )
  values (
    p_offer_id,
    p_price,
    v_currency_code,
    p_availability,
    p_source_id
  );
end;
$$;

revoke all on function public.update_offer_price(
  uuid, numeric, public.product_availability, uuid
) from public;
grant execute on function public.update_offer_price(
  uuid, numeric, public.product_availability, uuid
) to authenticated;

create function public.admin_create_product(
  p_name text,
  p_slug text,
  p_source_name text,
  p_source_url text,
  p_model_number text default null,
  p_description text default null,
  p_brand_id uuid default null,
  p_category_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source_id uuid;
  v_product_id uuid;
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  insert into public.data_sources (
    source_type,
    name,
    source_url,
    created_by
  )
  values (
    'manual_verified',
    p_source_name,
    p_source_url,
    (select auth.uid())
  )
  returning id into v_source_id;

  insert into public.products (
    name,
    slug,
    model_number,
    description,
    brand_id
  )
  values (
    p_name,
    p_slug,
    nullif(btrim(p_model_number), ''),
    nullif(btrim(p_description), ''),
    p_brand_id
  )
  returning id into v_product_id;

  insert into public.product_sources (product_id, data_source_id)
  values (v_product_id, v_source_id);

  if p_category_id is not null then
    insert into public.product_categories (product_id, category_id)
    values (v_product_id, p_category_id);
  end if;

  return v_product_id;
end;
$$;

revoke all on function public.admin_create_product(
  text, text, text, text, text, text, uuid, uuid
) from public;
grant execute on function public.admin_create_product(
  text, text, text, text, text, text, uuid, uuid
) to authenticated;

create function public.admin_update_product(
  p_product_id uuid,
  p_name text,
  p_slug text,
  p_model_number text,
  p_description text,
  p_brand_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  update public.products
  set
    name = p_name,
    slug = p_slug,
    model_number = nullif(btrim(p_model_number), ''),
    description = nullif(btrim(p_description), ''),
    brand_id = p_brand_id,
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  where id = p_product_id;

  if not found then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_update_product(
  uuid, text, text, text, text, uuid
) from public;
grant execute on function public.admin_update_product(
  uuid, text, text, text, text, uuid
) to authenticated;

create function public.admin_verify_product(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  update public.product_sources as product_sources
  set
    verification_status = 'verified',
    verified_at = now(),
    verified_by = (select auth.uid())
  from public.data_sources as sources
  where product_sources.product_id = p_product_id
    and sources.id = product_sources.data_source_id
    and sources.source_url is not null
    and sources.source_type <> 'ai_generated';

  if not found then
    raise exception 'A reviewable product source is required'
      using errcode = '23514';
  end if;

  update public.products
  set
    status = 'published',
    verification_status = 'verified',
    verified_at = now(),
    verified_by = (select auth.uid())
  where id = p_product_id;

  if not found then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_verify_product(uuid) from public;
grant execute on function public.admin_verify_product(uuid) to authenticated;

create function public.admin_archive_product(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  update public.products
  set status = 'archived'
  where id = p_product_id;

  if not found then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;

  update public.product_offers
  set
    status = 'draft',
    verification_status = 'pending',
    verified_at = null,
    verified_by = null
  where product_id = p_product_id;

  update public.affiliate_links
  set status = 'paused'
  where offer_id in (
    select offers.id
    from public.product_offers as offers
    where offers.product_id = p_product_id
  )
    and status = 'active';
end;
$$;

revoke all on function public.admin_archive_product(uuid) from public;
grant execute on function public.admin_archive_product(uuid) to authenticated;

create function public.admin_add_product_source(
  p_product_id uuid,
  p_data_source_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.products as products
    where products.id = p_product_id
  ) then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.data_sources as sources
    where sources.id = p_data_source_id
      and sources.source_url is not null
      and sources.source_type <> 'ai_generated'
  ) then
    raise exception 'A reviewable data source is required'
      using errcode = '23514';
  end if;

  insert into public.product_sources (product_id, data_source_id)
  values (p_product_id, p_data_source_id);
end;
$$;

revoke all on function public.admin_add_product_source(uuid, uuid) from public;
grant execute on function public.admin_add_product_source(uuid, uuid)
  to authenticated;

create function public.admin_create_product_specification(
  p_product_id uuid,
  p_data_source_id uuid,
  p_name text,
  p_value text,
  p_unit text default null,
  p_verified boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_specification_id uuid;
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.products as products
    where products.id = p_product_id
  ) then
    raise exception 'Product not found' using errcode = 'P0002';
  end if;

  if not exists (
    select 1
    from public.data_sources as sources
    where sources.id = p_data_source_id
      and sources.source_url is not null
      and sources.source_type <> 'ai_generated'
  ) then
    raise exception 'A reviewable data source is required'
      using errcode = '23514';
  end if;

  if not exists (
    select 1
    from public.product_sources as product_sources
    where product_sources.product_id = p_product_id
      and product_sources.data_source_id = p_data_source_id
  ) then
    insert into public.product_sources (product_id, data_source_id)
    values (p_product_id, p_data_source_id);
  end if;

  insert into public.product_specifications (
    product_id,
    data_source_id,
    name,
    value,
    unit
  )
  values (
    p_product_id,
    p_data_source_id,
    p_name,
    p_value,
    nullif(btrim(p_unit), '')
  )
  returning id into v_specification_id;

  if p_verified then
    update public.product_specifications
    set
      verification_status = 'verified',
      verified_at = now(),
      verified_by = (select auth.uid())
    where id = v_specification_id;
  end if;

  return v_specification_id;
end;
$$;

revoke all on function public.admin_create_product_specification(
  uuid, uuid, text, text, text, boolean
) from public;
grant execute on function public.admin_create_product_specification(
  uuid, uuid, text, text, text, boolean
) to authenticated;

create function public.admin_create_offer(
  p_product_id uuid,
  p_merchant_market_id uuid,
  p_source_name text,
  p_product_url text,
  p_price numeric,
  p_availability public.product_availability,
  p_merchant_sku text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_merchant_id uuid;
  v_source_id uuid;
  v_offer_id uuid;
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  select markets.merchant_id
    into v_merchant_id
  from public.merchant_markets as markets
  where markets.id = p_merchant_market_id
    and markets.is_active;

  if v_merchant_id is null then
    raise exception 'Active merchant market not found'
      using errcode = 'P0002';
  end if;

  insert into public.data_sources (
    source_type,
    name,
    source_url,
    merchant_id,
    created_by
  )
  values (
    'merchant_provided',
    p_source_name,
    p_product_url,
    v_merchant_id,
    (select auth.uid())
  )
  returning id into v_source_id;

  insert into public.product_offers (
    product_id,
    merchant_market_id,
    data_source_id,
    merchant_sku,
    product_url,
    availability
  )
  values (
    p_product_id,
    p_merchant_market_id,
    v_source_id,
    nullif(btrim(p_merchant_sku), ''),
    p_product_url,
    p_availability
  )
  returning id into v_offer_id;

  perform public.update_offer_price(
    v_offer_id,
    p_price,
    p_availability,
    v_source_id
  );

  return v_offer_id;
end;
$$;

revoke all on function public.admin_create_offer(
  uuid, uuid, text, text, numeric, public.product_availability, text
) from public;
grant execute on function public.admin_create_offer(
  uuid, uuid, text, text, numeric, public.product_availability, text
) to authenticated;

create function public.admin_verify_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_catalog_admin() then
    raise exception 'Catalog administrator access required'
      using errcode = '42501';
  end if;

  update public.product_offers as offers
  set
    status = 'published',
    verification_status = 'verified',
    verified_at = now(),
    verified_by = (select auth.uid()),
    last_seen_at = now()
  from public.products as products,
    public.data_sources as sources,
    public.merchant_markets as markets
  where offers.id = p_offer_id
    and products.id = offers.product_id
    and products.status = 'published'
    and products.verification_status = 'verified'
    and products.verified_at >= now() - interval '180 days'
    and sources.id = offers.data_source_id
    and sources.source_url is not null
    and sources.source_type <> 'ai_generated'
    and markets.id = offers.merchant_market_id
    and markets.is_active
    and (
      sources.merchant_id is null
      or sources.merchant_id = markets.merchant_id
    )
    and exists (
      select 1
      from public.merchants as merchants
      where merchants.id = markets.merchant_id
        and merchants.is_active
    )
    and (
      sources.source_type <> 'merchant_provided'
      or sources.merchant_id = markets.merchant_id
    );

  if not found then
    raise exception 'Offer requires a current verified product and source'
      using errcode = '23514';
  end if;
end;
$$;

revoke all on function public.admin_verify_offer(uuid) from public;
grant execute on function public.admin_verify_offer(uuid) to authenticated;

create function public.record_affiliate_click(
  p_public_id uuid,
  p_campaign_source text default null,
  p_campaign_medium text default null,
  p_campaign_name text default null,
  p_landing_path text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link_id uuid;
  v_redirect_url text;
begin
  if length(coalesce(p_campaign_source, '')) > 120
    or length(coalesce(p_campaign_medium, '')) > 120
    or length(coalesce(p_campaign_name, '')) > 120
    or length(coalesce(p_landing_path, '')) > 500
    or (
      p_landing_path is not null
      and (p_landing_path not like '/%' or p_landing_path like '//%')
    )
  then
    raise exception 'Invalid campaign or landing-path value'
      using errcode = '22023';
  end if;

  select links.id, links.tracking_url
    into v_link_id, v_redirect_url
  from public.affiliate_links as links
  join public.product_offers as offers on offers.id = links.offer_id
  join public.products as products on products.id = offers.product_id
  join public.affiliate_network_accounts as accounts
    on accounts.network = links.network
  join public.affiliate_tracking_hosts as hosts
    on hosts.network = links.network
    and hosts.hostname = links.tracking_host
  join public.merchant_markets as markets
    on markets.id = offers.merchant_market_id
  join public.merchants as merchants on merchants.id = markets.merchant_id
  where links.public_id = p_public_id
    and links.status = 'active'
    and links.tracking_url is not null
    and accounts.account_status = 'approved'
    and accounts.approval_verified_at is not null
    and hosts.is_active
    and hosts.verified_at is not null
    and offers.status = 'published'
    and offers.verification_status = 'verified'
    and offers.verified_at is not null
    and offers.verified_at >= now() - interval '24 hours'
    and products.status = 'published'
    and products.verification_status = 'verified'
    and products.verified_at is not null
    and products.verified_at >= now() - interval '180 days'
    and merchants.is_active
    and markets.is_active
    and (
      lower(substring(links.destination_url from '^https://([^/:?#]+)'))
        = lower(substring(merchants.website_url from '^https://([^/:?#]+)'))
      or lower(substring(links.destination_url from '^https://([^/:?#]+)'))
        like (
          '%.' ||
          lower(substring(merchants.website_url from '^https://([^/:?#]+)'))
        )
    );

  if v_link_id is null or v_redirect_url is null then
    raise exception 'Affiliate link is unavailable'
      using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_link_id::text, 0)
  );

  if exists (
    select 1
    from public.affiliate_clicks as clicks
    where clicks.affiliate_link_id = v_link_id
      and clicks.clicked_at >= now() - interval '2 seconds'
  ) then
    raise exception 'Affiliate click rate limit exceeded'
      using errcode = 'P0003';
  end if;

  if (
    select count(*)
    from public.affiliate_clicks as clicks
    where clicks.affiliate_link_id = v_link_id
      and clicks.clicked_at >= now() - interval '1 minute'
  ) >= 30 then
    raise exception 'Affiliate link click limit exceeded'
      using errcode = 'P0003';
  end if;

  if (
    select count(*)
    from public.affiliate_clicks as clicks
    where clicks.clicked_at >= now() - interval '1 minute'
  ) >= 300 then
    raise exception 'Global affiliate click limit exceeded'
      using errcode = 'P0003';
  end if;

  insert into public.affiliate_clicks (
    affiliate_link_id,
    campaign_source,
    campaign_medium,
    campaign_name,
    landing_path
  )
  values (
    v_link_id,
    nullif(p_campaign_source, ''),
    nullif(p_campaign_medium, ''),
    nullif(p_campaign_name, ''),
    nullif(p_landing_path, '')
  );

  return v_redirect_url;
end;
$$;

revoke all on function public.record_affiliate_click(
  uuid, text, text, text, text
) from public;
grant execute on function public.record_affiliate_click(
  uuid, text, text, text, text
) to anon, authenticated;

create function public.search_catalog_products(
  p_query text default null,
  p_category_slug text default null,
  p_brand_slug text default null,
  p_availability public.product_availability default null,
  p_currency_code text default null,
  p_sort text default 'name',
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  brand_id uuid,
  slug text,
  name text,
  model_number text,
  description text,
  verification_status public.catalog_verification_status,
  verified_at timestamptz,
  created_at timestamptz,
  image_url text,
  image_alt_text text
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if length(coalesce(p_query, '')) > 200 then
    raise exception 'Search query is too long' using errcode = '22023';
  end if;

  if p_sort is null
    or p_sort not in ('name', 'newest', 'price_low', 'price_high')
  then
    raise exception 'Unsupported product sort order' using errcode = '22023';
  end if;

  if p_sort in ('price_low', 'price_high') and p_currency_code is null then
    raise exception 'A currency is required to sort by price'
      using errcode = '22023';
  end if;

  if p_currency_code is not null
    and p_currency_code !~ '^[A-Z]{3}$'
  then
    raise exception 'Invalid currency code' using errcode = '22023';
  end if;

  return query
  select
    products.id,
    products.brand_id,
    products.slug,
    products.name,
    products.model_number,
    products.description,
    products.verification_status,
    products.verified_at,
    products.created_at,
    images.image_url,
    images.alt_text
  from public.products as products
  left join lateral (
    select product_images.image_url, product_images.alt_text
    from public.product_images as product_images
    where product_images.product_id = products.id
    order by product_images.is_primary desc, product_images.sort_order
    limit 1
  ) as images on true
  where products.status = 'published'
    and products.verification_status = 'verified'
    and products.verified_at is not null
    and products.verified_at >= now() - interval '180 days'
    and (
      nullif(btrim(p_query), '') is null
      or products.search_document @@ websearch_to_tsquery(
        'simple',
        btrim(p_query)
      )
    )
    and (
      p_category_slug is null
      or exists (
        select 1
        from public.product_categories as links
        join public.categories as categories
          on categories.id = links.category_id
        where links.product_id = products.id
          and categories.slug = p_category_slug
          and categories.is_active
      )
    )
    and (
      p_brand_slug is null
      or exists (
        select 1
        from public.brands as brands
        where brands.id = products.brand_id
          and brands.slug = p_brand_slug
          and brands.is_active
      )
    )
    and (
      p_availability is null
      or exists (
        select 1
        from public.product_offers as offers
        join public.merchant_markets as markets
          on markets.id = offers.merchant_market_id
        where offers.product_id = products.id
          and offers.status = 'published'
          and offers.verification_status = 'verified'
          and offers.verified_at is not null
          and offers.verified_at >= now() - interval '24 hours'
          and offers.availability = p_availability
          and markets.is_active
      )
    )
    and (
      p_currency_code is null
      or exists (
        select 1
        from public.product_offers as offers
        join public.merchant_markets as markets
          on markets.id = offers.merchant_market_id
        where offers.product_id = products.id
          and offers.status = 'published'
          and offers.verification_status = 'verified'
          and offers.verified_at is not null
          and offers.verified_at >= now() - interval '24 hours'
          and markets.is_active
          and markets.currency_code = p_currency_code
      )
    )
  order by
    case when p_sort = 'newest' then products.verified_at end desc,
    case when p_sort = 'price_low' then (
      select min(offers.price)
      from public.product_offers as offers
      join public.merchant_markets as markets
        on markets.id = offers.merchant_market_id
      where offers.product_id = products.id
        and offers.status = 'published'
        and offers.verification_status = 'verified'
        and offers.verified_at is not null
        and offers.verified_at >= now() - interval '24 hours'
        and markets.is_active
        and markets.currency_code = p_currency_code
    ) end asc nulls last,
    case when p_sort = 'price_high' then (
      select max(offers.price)
      from public.product_offers as offers
      join public.merchant_markets as markets
        on markets.id = offers.merchant_market_id
      where offers.product_id = products.id
        and offers.status = 'published'
        and offers.verification_status = 'verified'
        and offers.verified_at is not null
        and offers.verified_at >= now() - interval '24 hours'
        and markets.is_active
        and markets.currency_code = p_currency_code
    ) end desc nulls last,
    products.name asc
  limit least(greatest(coalesce(p_limit, 24), 1), 50)
  offset least(greatest(coalesce(p_offset, 0), 0), 5000);
end;
$$;

revoke all on function public.search_catalog_products(
  text, text, text, public.product_availability, text, text, integer, integer
) from public;
grant execute on function public.search_catalog_products(
  text, text, text, public.product_availability, text, text, integer, integer
) to anon, authenticated;

create function public.is_public_affiliate_link_eligible(
  p_affiliate_link_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.affiliate_links as links
    join public.product_offers as offers on offers.id = links.offer_id
    join public.products as products on products.id = offers.product_id
    join public.affiliate_network_accounts as accounts
      on accounts.network = links.network
    join public.affiliate_tracking_hosts as hosts
      on hosts.network = links.network
      and hosts.hostname = links.tracking_host
    join public.merchant_markets as markets
      on markets.id = offers.merchant_market_id
    join public.merchants as merchants on merchants.id = markets.merchant_id
    where links.id = p_affiliate_link_id
      and links.status = 'active'
      and links.tracking_url is not null
      and lower(substring(links.tracking_url from '^https://([^/:?#]+)'))
        = links.tracking_host
      and accounts.account_status = 'approved'
      and accounts.approval_verified_at is not null
      and hosts.is_active
      and hosts.verified_at is not null
      and offers.status = 'published'
      and offers.verification_status = 'verified'
      and offers.verified_at >= now() - interval '24 hours'
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at >= now() - interval '180 days'
      and markets.is_active
      and merchants.is_active
      and (
        lower(substring(links.destination_url from '^https://([^/:?#]+)'))
          = lower(substring(merchants.website_url from '^https://([^/:?#]+)'))
        or lower(substring(links.destination_url from '^https://([^/:?#]+)'))
          like (
            '%.' ||
            lower(substring(merchants.website_url from '^https://([^/:?#]+)'))
          )
      )
  );
$$;

revoke all on function public.is_public_affiliate_link_eligible(uuid) from public;
grant execute on function public.is_public_affiliate_link_eligible(uuid)
  to anon, authenticated;

create function public.is_verified_product_source(
  p_product_id uuid,
  p_data_source_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.product_sources as sources
    where sources.product_id = p_product_id
      and sources.data_source_id = p_data_source_id
      and sources.verification_status = 'verified'
      and sources.verified_at is not null
      and sources.verified_at >= now() - interval '180 days'
  );
$$;

revoke all on function public.is_verified_product_source(uuid, uuid) from public;
grant execute on function public.is_verified_product_source(uuid, uuid)
  to anon, authenticated;

alter table public.catalog_admins enable row level security;
alter table public.brands enable row level security;
alter table public.categories enable row level security;
alter table public.merchants enable row level security;
alter table public.merchant_markets enable row level security;
alter table public.data_sources enable row level security;
alter table public.products enable row level security;
alter table public.product_categories enable row level security;
alter table public.product_sources enable row level security;
alter table public.product_specifications enable row level security;
alter table public.product_images enable row level security;
alter table public.product_offers enable row level security;
alter table public.offer_price_history enable row level security;
alter table public.affiliate_links enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.affiliate_network_accounts enable row level security;
alter table public.affiliate_tracking_hosts enable row level security;
alter table public.comparison_groups enable row level security;
alter table public.comparison_group_items enable row level security;

grant select on public.catalog_admins to authenticated;
grant select on public.brands, public.categories, public.merchant_markets,
  public.product_categories to anon, authenticated;
grant select (id, name, website_url, is_active)
  on public.merchants to anon, authenticated;
grant select (
  id, brand_id, slug, name, model_number, description, status,
  verification_status, verified_at, created_at, updated_at, search_document
) on public.products to anon, authenticated;
grant select (
  id, product_id, name, value, unit, verification_status, verified_at,
  sort_order, created_at, updated_at
) on public.product_specifications to anon, authenticated;
grant select (
  id, product_id, image_url, alt_text, is_primary, sort_order, created_at
) on public.product_images to anon, authenticated;
grant select (
  id, product_id, merchant_market_id, product_url, price, availability,
  status, verification_status, verified_at, last_seen_at, created_at,
  updated_at
) on public.product_offers to anon, authenticated;
grant select (
  offer_id, price, currency_code, availability, observed_at
) on public.offer_price_history to anon, authenticated;
grant insert, update, delete on public.brands, public.categories,
  public.merchants, public.merchant_markets, public.data_sources,
  public.products, public.product_categories, public.product_sources,
  public.product_specifications, public.product_images, public.product_offers,
  public.affiliate_links to authenticated;
revoke insert, update, delete on public.products, public.product_offers,
  public.product_sources from public, anon, authenticated;
revoke update on public.data_sources from public, anon, authenticated;
revoke insert, update on public.product_specifications
  from public, anon, authenticated;
grant insert (product_id, data_source_id, name, value, unit, sort_order)
  on public.product_specifications to authenticated;
grant update (data_source_id, name, value, unit, sort_order)
  on public.product_specifications to authenticated;
grant select on public.data_sources, public.product_sources,
  public.affiliate_links, public.affiliate_clicks to authenticated;
grant select (offer_id, public_id) on public.affiliate_links to anon, authenticated;
grant select, insert, update, delete on public.affiliate_network_accounts,
  public.affiliate_tracking_hosts to authenticated;
grant select, insert, update, delete on public.comparison_groups,
  public.comparison_group_items to authenticated;
revoke insert, update, delete on public.catalog_admins,
  public.offer_price_history, public.affiliate_clicks from anon, authenticated;

create policy "Users can read their own catalog admin membership"
on public.catalog_admins for select to authenticated
using (user_id = (select auth.uid()));

create policy "Public can read active brands"
on public.brands for select to anon, authenticated
using (is_active);
create policy "Catalog admins manage brands"
on public.brands for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read active categories"
on public.categories for select to anon, authenticated
using (is_active);
create policy "Catalog admins manage categories"
on public.categories for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read active merchants"
on public.merchants for select to anon, authenticated
using (is_active);
create policy "Catalog admins manage merchants"
on public.merchants for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read active merchant markets"
on public.merchant_markets for select to anon, authenticated
using (
  is_active
  and exists (
    select 1 from public.merchants as merchants
    where merchants.id = merchant_id and merchants.is_active
  )
);
create policy "Catalog admins manage merchant markets"
on public.merchant_markets for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Catalog admins manage data sources"
on public.data_sources for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read verified published products"
on public.products for select to anon, authenticated
using (
  status = 'published'
  and verification_status = 'verified'
  and verified_at is not null
  and verified_at >= now() - interval '180 days'
);
create policy "Catalog admins manage products"
on public.products for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read published product categories"
on public.product_categories for select to anon, authenticated
using (
  exists (
    select 1 from public.products as products
    where products.id = product_id
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at is not null
      and products.verified_at >= now() - interval '180 days'
  )
  and exists (
    select 1 from public.categories as categories
    where categories.id = category_id and categories.is_active
  )
);
create policy "Catalog admins manage product categories"
on public.product_categories for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Catalog admins manage product sources"
on public.product_sources for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read verified specifications of published products"
on public.product_specifications for select to anon, authenticated
using (
  verification_status = 'verified'
  and verified_at is not null
  and verified_at >= now() - interval '180 days'
  and exists (
    select 1 from public.products as products
    where products.id = product_id
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at is not null
      and products.verified_at >= now() - interval '180 days'
  )
);
create policy "Catalog admins manage product specifications"
on public.product_specifications for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read images of published products"
on public.product_images for select to anon, authenticated
using (
  exists (
    select 1 from public.products as products
    where products.id = product_id
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at is not null
      and products.verified_at >= now() - interval '180 days'
  )
  and exists (
    select public.is_verified_product_source(
      product_images.product_id,
      product_images.data_source_id
    )
  )
);
create policy "Catalog admins manage product images"
on public.product_images for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read verified published offers"
on public.product_offers for select to anon, authenticated
using (
  status = 'published'
  and verification_status = 'verified'
  and verified_at is not null
  and verified_at >= now() - interval '24 hours'
  and exists (
    select 1 from public.products as products
    where products.id = product_id
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at is not null
      and products.verified_at >= now() - interval '180 days'
  )
  and exists (
    select 1
    from public.merchant_markets as markets
    join public.merchants as merchants on merchants.id = markets.merchant_id
    where markets.id = merchant_market_id
      and markets.is_active
      and merchants.is_active
  )
);
create policy "Catalog admins manage product offers"
on public.product_offers for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read history for verified published offers"
on public.offer_price_history for select to anon, authenticated
using (
  exists (
    select 1 from public.product_offers as offers
    where offers.id = offer_id
      and offers.status = 'published'
      and offers.verification_status = 'verified'
      and offers.verified_at is not null
      and offers.verified_at >= now() - interval '24 hours'
  )
);
create policy "Catalog admins insert price history"
on public.offer_price_history for insert to authenticated
with check ((select public.is_catalog_admin()));

create policy "Catalog admins manage affiliate links"
on public.affiliate_links for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Public can read eligible affiliate link identifiers"
on public.affiliate_links for select to anon, authenticated
using ((select public.is_public_affiliate_link_eligible(id)));

create policy "Catalog admins manage affiliate network accounts"
on public.affiliate_network_accounts for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Catalog admins manage affiliate tracking hosts"
on public.affiliate_tracking_hosts for all to authenticated
using ((select public.is_catalog_admin()))
with check ((select public.is_catalog_admin()));

create policy "Catalog admins read affiliate clicks"
on public.affiliate_clicks for select to authenticated
using ((select public.is_catalog_admin()));

create policy "Users manage their comparison groups"
on public.comparison_groups for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Users manage items in their comparison groups"
on public.comparison_group_items for all to authenticated
using (
  exists (
    select 1 from public.comparison_groups as groups
    where groups.id = group_id and groups.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.comparison_groups as groups
    where groups.id = group_id and groups.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.products as products
    where products.id = product_id
      and products.status = 'published'
      and products.verification_status = 'verified'
      and products.verified_at is not null
  )
);
