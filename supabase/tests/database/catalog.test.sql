begin;

select no_plan();

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'catalog-admin@acoustique.test',
    '',
    now(),
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'catalog-user-a@acoustique.test',
    '',
    now(),
    now(),
    now()
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'authenticated',
    'authenticated',
    'catalog-user-b@acoustique.test',
    '',
    now(),
    now(),
    now()
  );

insert into public.catalog_admins (user_id)
values ('11111111-1111-4111-8111-111111111111');

insert into public.merchants (
  id,
  name,
  website_url,
  is_active
)
values (
  '44444444-4444-4444-8444-444444444444',
  'Isolated Test Merchant',
  'https://shop.example.test',
  true
);

insert into public.merchant_markets (
  id,
  merchant_id,
  country_code,
  currency_code,
  is_active
)
values (
  '55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  'US',
  'USD',
  true
);

insert into public.affiliate_network_accounts (
  network,
  account_status,
  approval_verified_at,
  approval_verified_by
)
values (
  'other',
  'approved',
  now(),
  '11111111-1111-4111-8111-111111111111'
);

insert into public.affiliate_tracking_hosts (
  network,
  hostname,
  evidence_url,
  verified_at,
  verified_by,
  is_active
)
values (
  'other',
  'click.example.test',
  'https://network.example.test/approval-evidence',
  now(),
  '11111111-1111-4111-8111-111111111111',
  true
);

insert into public.data_sources (
  id,
  source_type,
  name,
  source_url,
  created_by
)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'manual_verified',
  'Isolated supplemental source',
  'https://source.example.test/supplemental',
  '11111111-1111-4111-8111-111111111111'
);

select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);

select set_config(
  'test.product_a',
  public.admin_create_product(
    'Catalog Test A',
    'catalog-test-a',
    'Isolated catalog fixture',
    'https://source.example.test/product-a'
  )::text,
  true
);
select set_config(
  'test.product_b',
  public.admin_create_product(
    'Catalog Test B',
    'catalog-test-b',
    'Isolated catalog fixture',
    'https://source.example.test/product-b'
  )::text,
  true
);
select set_config(
  'test.product_c',
  public.admin_create_product(
    'Catalog Test C',
    'catalog-test-c',
    'Isolated catalog fixture',
    'https://source.example.test/product-c'
  )::text,
  true
);
select set_config(
  'test.source_c',
  (
    select sources.data_source_id::text
    from public.product_sources as sources
    where sources.product_id = current_setting('test.product_c')::uuid
  ),
  true
);
insert into public.product_specifications (
  product_id,
  data_source_id,
  name,
  value,
  verification_status,
  verified_at
)
values (
  current_setting('test.product_c')::uuid,
  current_setting('test.source_c')::uuid,
  'Fixture specification',
  'Before edit',
  'verified',
  now()
);
select public.admin_verify_product(current_setting('test.product_a')::uuid);
select public.admin_verify_product(current_setting('test.product_b')::uuid);
select public.admin_verify_product(current_setting('test.product_c')::uuid);

select set_config(
  'test.offer_a',
  public.admin_create_offer(
    current_setting('test.product_a')::uuid,
    '55555555-5555-4555-8555-555555555555',
    'Isolated merchant fixture',
    'https://shop.example.test/product-a',
    199.99,
    'in_stock'
  )::text,
  true
);
select set_config(
  'test.offer_b',
  public.admin_create_offer(
    current_setting('test.product_b')::uuid,
    '55555555-5555-4555-8555-555555555555',
    'Isolated merchant fixture',
    'https://shop.example.test/product-b',
    249.99,
    'in_stock'
  )::text,
  true
);
select public.admin_verify_offer(current_setting('test.offer_a')::uuid);
select public.admin_verify_offer(current_setting('test.offer_b')::uuid);

select set_config(
  'test.source_b',
  (
    select offers.data_source_id::text
    from public.product_offers as offers
    where offers.id = current_setting('test.offer_b')::uuid
  ),
  true
);

insert into public.affiliate_links (
  public_id,
  offer_id,
  network,
  destination_url,
  tracking_url,
  tracking_host,
  status
)
values
  (
    '66666666-6666-4666-8666-666666666666',
    current_setting('test.offer_a')::uuid,
    'other',
    'https://shop.example.test/product-a',
    'https://click.example.test/click?campaign=a',
    'click.example.test',
    'active'
  ),
  (
    '77777777-7777-4777-8777-777777777777',
    current_setting('test.offer_b')::uuid,
    'other',
    'https://shop.example.test/product-b',
    'https://click.example.test/click?campaign=b',
    'click.example.test',
    'active'
  );

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$update public.products set name = 'Anonymous edit' where id = current_setting('test.product_a')::uuid$$,
  '42501',
  null,
  'anonymous visitors cannot update products'
);
select throws_ok(
  $$select * from public.catalog_admins$$,
  '42501',
  null,
  'anonymous visitors cannot read administrator records'
);
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '22222222-2222-4222-8222-222222222222',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
select throws_ok(
  $$update public.products set name = 'User edit' where id = current_setting('test.product_a')::uuid$$,
  '42501',
  null,
  'ordinary users cannot update products'
);
select throws_ok(
  $$update public.product_offers set price = 1 where id = current_setting('test.offer_a')::uuid$$,
  '42501',
  null,
  'ordinary users cannot update offers'
);
select throws_ok(
  $$update public.merchants set name = 'User edit' where id = '44444444-4444-4444-8444-444444444444'$$,
  '42501',
  null,
  'ordinary users cannot update merchant records'
);
select throws_ok(
  $$insert into public.offer_price_history (offer_id, price, currency_code, availability) values (current_setting('test.offer_a')::uuid, 1, 'USD', 'in_stock')$$,
  '42501',
  null,
  'ordinary users cannot write price history directly'
);
select throws_ok(
  $$insert into public.brands (name, slug) values ('Unauthorized', 'unauthorized')$$,
  '42501',
  null,
  'ordinary users cannot create administrative records'
);
select throws_ok(
  $$select public.admin_add_product_source(current_setting('test.product_a')::uuid, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,
  '42501',
  null,
  'ordinary users cannot call the controlled product-source function'
);
select throws_ok(
  $$select public.admin_create_product_specification(current_setting('test.product_c')::uuid, current_setting('test.source_c')::uuid, 'Unauthorized specification', 'Nope')$$,
  '42501',
  null,
  'ordinary users cannot call the controlled specification function'
);
select throws_ok(
  $$select public.admin_archive_product(current_setting('test.product_c')::uuid)$$,
  '42501',
  null,
  'ordinary users cannot archive products'
);
select throws_ok(
  $$select public.admin_update_product(current_setting('test.product_a')::uuid, 'Unauthorized', 'unauthorized', null, null, null)$$,
  '42501',
  null,
  'ordinary users cannot call catalog administration functions'
);
select throws_ok(
  $$select public.admin_create_product('Unauthorized product', 'unauthorized-product', 'Test source', 'https://source.example.test/unauthorized')$$,
  '42501',
  null,
  'ordinary users cannot create products through the admin RPC'
);
select throws_ok(
  $$select public.admin_verify_product(current_setting('test.product_a')::uuid)$$,
  '42501',
  null,
  'ordinary users cannot verify or publish products through the admin RPC'
);
select throws_ok(
  $$select public.admin_create_offer(current_setting('test.product_a')::uuid, '55555555-5555-4555-8555-555555555555', 'Test offer source', 'https://shop.example.test/unauthorized', 1, 'in_stock'::public.product_availability)$$,
  '42501',
  null,
  'ordinary users cannot create offers through the admin RPC'
);
select throws_ok(
  $$select public.admin_verify_offer(current_setting('test.offer_a')::uuid)$$,
  '42501',
  null,
  'ordinary users cannot verify or publish offers through the admin RPC'
);
select throws_ok(
  $$select public.update_offer_price(current_setting('test.offer_a')::uuid, 1, 'in_stock'::public.product_availability)$$,
  '42501',
  null,
  'ordinary users cannot change offer prices through the admin RPC'
);
select is(
  (select count(*) from public.catalog_admins),
  0::bigint,
  'ordinary users cannot see another user administrator membership'
);
select lives_ok(
  $$insert into public.comparison_groups (id, user_id, name) values ('88888888-8888-4888-8888-888888888888', '22222222-2222-4222-8222-222222222222', 'User A comparison')$$,
  'an owner can create a comparison group for their own account'
);
select lives_ok(
  $$insert into public.comparison_group_items (group_id, product_id, position) values ('88888888-8888-4888-8888-888888888888', current_setting('test.product_b')::uuid, 0)$$,
  'an owner can add a published product to their comparison'
);
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '33333333-3333-4333-8333-333333333333',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
select is(
  (select count(*) from public.comparison_groups where id = '88888888-8888-4888-8888-888888888888'),
  0::bigint,
  'comparison groups are private to their owner'
);
select throws_ok(
  $$insert into public.comparison_group_items (group_id, product_id, position) values ('88888888-8888-4888-8888-888888888888', current_setting('test.product_a')::uuid, 1)$$,
  '42501',
  null,
  'a user cannot add products to another user comparison'
);
reset role;

select throws_ok(
  $$insert into public.comparison_group_items (group_id, product_id, position) values ('88888888-8888-4888-8888-888888888888', '99999999-9999-4999-8999-999999999999', 2)$$,
  '23503',
  null,
  'comparison items reject invalid product foreign keys'
);
select throws_ok(
  $$insert into public.comparison_group_items (group_id, product_id, position) values ('99999999-9999-4999-8999-999999999999', current_setting('test.product_b')::uuid, 2)$$,
  '23503',
  null,
  'comparison items reject invalid group foreign keys'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select throws_ok(
  $$update public.products set name = 'Direct admin edit' where id = current_setting('test.product_a')::uuid$$,
  '42501',
  null,
  'catalog admins cannot bypass the controlled product update function'
);
select throws_ok(
  $$update public.product_offers set price = 1 where id = current_setting('test.offer_b')::uuid$$,
  '42501',
  null,
  'catalog admins cannot bypass the controlled offer update function'
);
select throws_ok(
  $$insert into public.products (name, slug) values ('Direct product', 'direct-product')$$,
  '42501',
  null,
  'catalog admins cannot directly insert products'
);
select throws_ok(
  $$delete from public.products where id = current_setting('test.product_a')::uuid$$,
  '42501',
  null,
  'catalog admins cannot directly delete products'
);
select throws_ok(
  $$insert into public.product_offers (product_id, merchant_market_id, product_url) values (current_setting('test.product_b')::uuid, '55555555-5555-4555-8555-555555555555', 'https://shop.example.test/direct-offer')$$,
  '42501',
  null,
  'catalog admins cannot directly insert offers'
);
select throws_ok(
  $$insert into public.product_sources (product_id, data_source_id) values (current_setting('test.product_a')::uuid, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,
  '42501',
  null,
  'catalog admins cannot directly add product sources'
);
select throws_ok(
  $$update public.product_sources set verification_status = 'verified', verified_at = now() where product_id = current_setting('test.product_c')::uuid$$,
  '42501',
  null,
  'catalog admins cannot directly change source verification'
);
select throws_ok(
  $$update public.product_specifications set verification_status = 'verified', verified_at = now() where product_id = current_setting('test.product_c')::uuid$$,
  '42501',
  null,
  'catalog admins cannot directly change specification verification'
);
select throws_ok(
  $$insert into public.product_specifications (product_id, data_source_id, name, value, verification_status, verified_at) values (current_setting('test.product_c')::uuid, current_setting('test.source_c')::uuid, 'Direct verified specification', 'Nope', 'verified', now())$$,
  '42501',
  null,
  'catalog admins cannot directly insert verified specifications'
);
select throws_ok(
  $$update public.data_sources set source_url = 'https://attacker.example.test/source' where id = current_setting('test.source_c')::uuid$$,
  '42501',
  null,
  'catalog admins cannot directly change data-source provenance'
);
select lives_ok(
  $$select public.admin_create_product_specification(current_setting('test.product_c')::uuid, current_setting('test.source_c')::uuid, 'Controlled specification', 'Verified value', null, true)$$,
  'catalog admins can create a reviewed specification through the controlled function'
);
select is(
  (
    select specifications.verification_status::text
    from public.product_specifications as specifications
    where specifications.product_id = current_setting('test.product_c')::uuid
      and specifications.name = 'Controlled specification'
  ),
  'verified',
  'the controlled specification function can record administrator verification'
);
select lives_ok(
  $$update public.product_specifications set value = 'After edit' where product_id = current_setting('test.product_c')::uuid and name = 'Fixture specification'$$,
  'catalog admins can update specification facts through column-limited access'
);
select is(
  (
    select specifications.verification_status::text
    from public.product_specifications as specifications
    where specifications.product_id = current_setting('test.product_c')::uuid
      and specifications.name = 'Controlled specification'
  ),
  'verified',
  'editing one specification preserves unrelated specification verification'
);
select lives_ok(
  $$select public.admin_add_product_source(current_setting('test.product_a')::uuid, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$$,
  'catalog admins can add sources through the controlled function'
);
select is(
  (select products.status::text from public.products as products where products.id = current_setting('test.product_c')::uuid),
  'draft',
  'a specification edit invalidates product publication'
);
select lives_ok(
  $$select public.admin_archive_product(current_setting('test.product_c')::uuid)$$,
  'catalog admins can archive products through the controlled function'
);
select throws_ok(
  $$select public.admin_create_offer(current_setting('test.product_b')::uuid, '55555555-5555-4555-8555-555555555555', 'Invalid merchant fixture', 'https://attacker.example.test/product-b', 1, 'in_stock'::public.product_availability)$$,
  '23514',
  null,
  'offers reject destinations outside the recorded merchant host'
);
select throws_ok(
  $$update public.affiliate_links set destination_url = 'https://attacker.example.test/product-b' where public_id = '77777777-7777-4777-8777-777777777777'$$,
  '23514',
  null,
  'affiliate links reject destinations outside the recorded merchant host'
);
select lives_ok(
  $$update public.merchants set name = 'Renamed Test Merchant' where id = '44444444-4444-4444-8444-444444444444'$$,
  'catalog admins can update merchant records'
);
select lives_ok(
  $$select public.admin_update_product(current_setting('test.product_a')::uuid, 'Catalog Test A Updated', 'catalog-test-a-updated', null, 'Updated after verification', null)$$,
  'catalog admins can update products through the controlled function'
);
reset role;

select is(
  (select products.status::text from public.products as products where products.id = current_setting('test.product_a')::uuid),
  'draft',
  'a relevant product edit invalidates publication'
);
select is(
  (select products.verification_status::text from public.products as products where products.id = current_setting('test.product_a')::uuid),
  'pending',
  'a relevant product edit invalidates product verification'
);
select is(
  (select offers.status::text from public.product_offers as offers where offers.id = current_setting('test.offer_a')::uuid),
  'draft',
  'a product edit invalidates its offers'
);
select is(
  (select links.status::text from public.affiliate_links as links where links.public_id = '66666666-6666-4666-8666-666666666666'),
  'paused',
  'a product edit pauses its affiliate links'
);
select is(
  (select products.verification_status::text from public.products as products where products.id = current_setting('test.product_b')::uuid),
  'verified',
  'editing one product leaves unrelated product verification intact'
);
select is(
  (select links.status::text from public.affiliate_links as links where links.public_id = '77777777-7777-4777-8777-777777777777'),
  'active',
  'editing one product leaves unrelated affiliate links active'
);
select is(
  (select products.status::text from public.products as products where products.id = current_setting('test.product_c')::uuid),
  'archived',
  'the controlled archive function preserves the archived state'
);
select is(
  (select specifications.verification_status::text from public.product_specifications as specifications where specifications.product_id = current_setting('test.product_c')::uuid and specifications.name = 'Fixture specification'),
  'pending',
  'editing a product specification invalidates its verification'
);
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select public.record_affiliate_click('66666666-6666-4666-8666-666666666666')$$,
  'P0002',
  null,
  'an affiliate click cannot be recorded for an invalidated product'
);
select throws_ok(
  $$select public.record_affiliate_click('77777777-7777-4777-8777-777777777777', repeat('x', 121), null, null, null)$$,
  '22023',
  null,
  'affiliate campaign values are length-bounded'
);
select throws_ok(
  $$select public.record_affiliate_click('77777777-7777-4777-8777-777777777777', null, null, null, '//external.example.test')$$,
  '22023',
  null,
  'affiliate landing paths cannot be external paths'
);
reset role;

update public.product_offers
set verified_at = now() - interval '25 hours'
where id = current_setting('test.offer_b')::uuid;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select public.record_affiliate_click('77777777-7777-4777-8777-777777777777')$$,
  'P0002',
  null,
  'stale offers cannot generate affiliate clicks'
);
reset role;

update public.product_offers
set verified_at = now()
where id = current_setting('test.offer_b')::uuid;

update public.products
set verified_at = now() - interval '181 days'
where id = current_setting('test.product_b')::uuid;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select public.record_affiliate_click('77777777-7777-4777-8777-777777777777')$$,
  'P0002',
  null,
  'stale products cannot generate affiliate clicks'
);
reset role;

update public.products
set verified_at = now()
where id = current_setting('test.product_b')::uuid;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  public.record_affiliate_click(
    '77777777-7777-4777-8777-777777777777',
    'test-source',
    'email',
    'catalog-test',
    '/products/catalog-test-b'
  ),
  'https://click.example.test/click?campaign=b',
  'eligible affiliate links can be tracked'
);
reset role;

select is(
  (
    select count(*)
    from public.affiliate_clicks as clicks
    join public.affiliate_links as links
      on links.id = clicks.affiliate_link_id
    where links.public_id = '77777777-7777-4777-8777-777777777777'
  ),
  1::bigint,
  'only the eligible click was recorded'
);

select throws_ok(
  $$select public.record_affiliate_click('77777777-7777-4777-8777-777777777777')$$,
  'P0003',
  null,
  'a duplicate affiliate click is rejected by the database burst limit'
);
select is(
  (
    select count(*)
    from public.affiliate_clicks as clicks
    join public.affiliate_links as links
      on links.id = clicks.affiliate_link_id
    where links.public_id = '77777777-7777-4777-8777-777777777777'
  ),
  1::bigint,
  'a burst-limited duplicate does not add a click row'
);

delete from public.affiliate_clicks
where affiliate_link_id = (
  select id
  from public.affiliate_links
  where public_id = '77777777-7777-4777-8777-777777777777'
);

insert into public.affiliate_clicks (
  affiliate_link_id,
  clicked_at
)
select
  (select id from public.affiliate_links where public_id = '77777777-7777-4777-8777-777777777777'),
  now() - (generate_series * interval '1 second')
from generate_series(3, 32);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select public.record_affiliate_click('77777777-7777-4777-8777-777777777777')$$,
  'P0003',
  null,
  'the database rejects a link after 30 clicks in one minute'
);
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select throws_ok(
  $$select public.update_offer_price(current_setting('test.offer_b')::uuid, 1, 'in_stock'::public.product_availability, '99999999-9999-4999-8999-999999999999')$$,
  '23514',
  null,
  'failed price updates reject an invalid source'
);
reset role;

select is(
  (select offers.price from public.product_offers as offers where offers.id = current_setting('test.offer_b')::uuid),
  249.99::numeric,
  'failed price updates preserve the previous price'
);
select is(
  (select offers.status::text from public.product_offers as offers where offers.id = current_setting('test.offer_b')::uuid),
  'published',
  'failed price updates preserve offer publication'
);
select is(
  (select links.status::text from public.affiliate_links as links where links.public_id = '77777777-7777-4777-8777-777777777777'),
  'active',
  'failed price updates do not pause affiliate links'
);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
select lives_ok(
  $$select public.update_offer_price(current_setting('test.offer_b')::uuid, 199.99, 'in_stock'::public.product_availability, current_setting('test.source_b')::uuid)$$,
  'catalog admins can update offer prices through the controlled function'
);
reset role;

select is(
  (select offers.status::text from public.product_offers as offers where offers.id = current_setting('test.offer_b')::uuid),
  'draft',
  'a price update invalidates offer publication'
);
select is(
  (select offers.verification_status::text from public.product_offers as offers where offers.id = current_setting('test.offer_b')::uuid),
  'pending',
  'a price update invalidates offer verification'
);
select is(
  (select links.status::text from public.affiliate_links as links where links.public_id = '77777777-7777-4777-8777-777777777777'),
  'paused',
  'a price update pauses affected affiliate links'
);
select is(
  (
    select count(*)
    from public.offer_price_history as history
    where history.offer_id = current_setting('test.offer_b')::uuid
  ),
  2::bigint,
  'price updates append history only after successful validation'
);

select * from finish();
rollback;
