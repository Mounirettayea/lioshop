-- Allow storefront visitors to read the public catalogue through the Supabase anon role.
-- RLS policies still restrict products to active rows and categories to public reads.
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON TABLE public.products, public.categories TO anon;
