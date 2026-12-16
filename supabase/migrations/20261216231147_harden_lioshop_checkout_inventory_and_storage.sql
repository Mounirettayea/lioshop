-- Applied to Supabase project LioShop as migration 20261216231147.
-- Admin checks use caller privileges; the admin_users RLS policy limits reads to auth.uid().
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $function$
 SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = (SELECT auth.uid()));
$function$;

-- Only verified admins may mutate public product media; public reads remain enabled.
DROP POLICY IF EXISTS "Authenticated admins can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can delete product videos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can update product videos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can upload product videos" ON storage.objects;
CREATE POLICY "Authenticated admins can delete product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='product-images' AND public.is_admin());
CREATE POLICY "Authenticated admins can delete product videos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='product-videos' AND public.is_admin());
CREATE POLICY "Authenticated admins can update product images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='product-images' AND public.is_admin()) WITH CHECK (bucket_id='product-images' AND public.is_admin());
CREATE POLICY "Authenticated admins can update product videos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='product-videos' AND public.is_admin()) WITH CHECK (bucket_id='product-videos' AND public.is_admin());
CREATE POLICY "Authenticated admins can upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='product-images' AND public.is_admin());
CREATE POLICY "Authenticated admins can upload product videos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='product-videos' AND public.is_admin());

-- Remove duplicate read policies and keep administrator-only category mutations.
DROP POLICY IF EXISTS "Anyone can view categories" ON public.categories;
DROP POLICY IF EXISTS "admins can manage categories" ON public.categories;
DROP POLICY IF EXISTS "admins can insert categories" ON public.categories;
DROP POLICY IF EXISTS "admins can update categories" ON public.categories;
DROP POLICY IF EXISTS "admins can delete categories" ON public.categories;
CREATE POLICY "admins can insert categories" ON public.categories FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "admins can update categories" ON public.categories FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY "admins can delete categories" ON public.categories FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

DROP POLICY IF EXISTS "Anyone can view active products" ON public.products;
DROP POLICY IF EXISTS "admins can read all products" ON public.products;
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
DROP POLICY IF EXISTS "Users can view active products and admins all products" ON public.products;
CREATE POLICY "Public can view active products" ON public.products FOR SELECT TO anon USING (is_active=true);
CREATE POLICY "Users can view active products and admins all products" ON public.products FOR SELECT TO authenticated USING (is_active=true OR (SELECT public.is_admin()));

DROP POLICY IF EXISTS "admins can read own admin record" ON public.admin_users;
CREATE POLICY "admins can read own admin record" ON public.admin_users FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()));

CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON public.order_items(product_id);

-- Public checkout: validate and lock stock, create the order, then decrement inventory atomically.
CREATE OR REPLACE FUNCTION public.submit_cart_order(
 p_customer_name text,p_customer_phone text,p_customer_city text,p_customer_address text,
 p_customer_email text DEFAULT NULL,p_items jsonb DEFAULT '[]'::jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
 v_item jsonb; v_product public.products%rowtype; v_order_id uuid; v_order_number bigint;
 v_subtotal numeric:=0; v_quantity integer; v_product_id uuid; v_size text; v_color text;
 v_phone_digits text; v_email text:=lower(trim(coalesce(p_customer_email,''))); v_items_count integer;
BEGIN
 IF nullif(trim(p_customer_name),'') IS NULL OR nullif(trim(p_customer_phone),'') IS NULL OR nullif(trim(p_customer_city),'') IS NULL OR nullif(trim(p_customer_address),'') IS NULL THEN RAISE EXCEPTION 'عافاك عمر معلومات التوصيل كاملة'; END IF;
 IF length(trim(p_customer_name))>120 OR length(trim(p_customer_city))>120 OR length(trim(p_customer_address))>500 THEN RAISE EXCEPTION 'بعض معلومات التوصيل طويلة بزاف'; END IF;
 v_phone_digits:=regexp_replace(p_customer_phone,'[^0-9]','','g');
 IF length(v_phone_digits)<9 OR length(v_phone_digits)>15 THEN RAISE EXCEPTION 'رقم الهاتف غير صالح'; END IF;
 IF v_email<>'' AND (length(v_email)>254 OR v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$') THEN RAISE EXCEPTION 'عافاك دخل بريد إلكتروني صحيح'; END IF;
 IF p_items IS NULL OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'لائحة المنتجات غير صالحة'; END IF;
 v_items_count:=jsonb_array_length(p_items);
 IF v_items_count<1 OR v_items_count>30 THEN RAISE EXCEPTION 'الطلب خاصو يحتوي على منتج واحد على الأقل وبحد أقصى 30 منتج'; END IF;
 IF (SELECT count(DISTINCT item->>'product_id') FROM jsonb_array_elements(p_items) AS items(item))<>v_items_count THEN RAISE EXCEPTION 'كل منتج خاصو يكون مرة وحدة فالطلب'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(68290124);
 SELECT coalesce(max(o.order_number),100000)+1 INTO v_order_number FROM public.orders o;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
  BEGIN v_product_id:=(v_item->>'product_id')::uuid; v_quantity:=(v_item->>'quantity')::integer;
  EXCEPTION WHEN others THEN RAISE EXCEPTION 'بيانات المنتج أو الكمية غير صالحة'; END;
  v_size:=nullif(trim(coalesce(v_item->>'selected_size','')),''); v_color:=nullif(trim(coalesce(v_item->>'selected_color','')),'');
  IF v_quantity IS NULL OR v_quantity<1 OR v_quantity>20 THEN RAISE EXCEPTION 'الكمية غير صالحة'; END IF;
  SELECT * INTO v_product FROM public.products p WHERE p.id=v_product_id AND p.is_active=true FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'واحد من المنتجات ما بقاش متوفر'; END IF;
  IF v_product.stock_quantity<v_quantity THEN RAISE EXCEPTION 'الكمية المطلوبة من المنتج % ما بقاتش متوفرة',v_product.name; END IF;
  IF coalesce(cardinality(v_product.sizes),0)>0 AND v_size IS NULL THEN RAISE EXCEPTION 'خاص اختيار المقاس للمنتج: %',v_product.name; END IF;
  IF v_size IS NOT NULL AND NOT (coalesce(v_product.sizes,'{}'::text[]) @> array[v_size]::text[]) THEN RAISE EXCEPTION 'المقاس المختار غير متوفر للمنتج: %',v_product.name; END IF;
  IF coalesce(cardinality(v_product.colors),0)>0 AND v_color IS NULL THEN RAISE EXCEPTION 'خاص اختيار اللون للمنتج: %',v_product.name; END IF;
  IF v_color IS NOT NULL AND NOT (coalesce(v_product.colors,'{}'::text[]) @> array[v_color]::text[]) THEN RAISE EXCEPTION 'اللون المختار غير متوفر للمنتج: %',v_product.name; END IF;
  v_subtotal:=v_subtotal+(v_product.price*v_quantity);
 END LOOP;
 INSERT INTO public.orders(order_number,customer_name,customer_phone,customer_email,customer_address,customer_city,status,subtotal,shipping_fee,total,notes)
 VALUES(v_order_number,trim(p_customer_name),trim(p_customer_phone),nullif(v_email,''),trim(p_customer_address),trim(p_customer_city),'pending',v_subtotal,0,v_subtotal,'تم تسجيل الطلب إلكترونياً عبر LioShop')
 RETURNING id INTO v_order_id;
 FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
  v_product_id:=(v_item->>'product_id')::uuid; v_quantity:=(v_item->>'quantity')::integer;
  v_size:=nullif(trim(coalesce(v_item->>'selected_size','')),''); v_color:=nullif(trim(coalesce(v_item->>'selected_color','')),'');
  SELECT * INTO v_product FROM public.products p WHERE p.id=v_product_id;
  INSERT INTO public.order_items(order_id,product_id,product_name,unit_price,quantity,selected_size,selected_color)
  VALUES(v_order_id,v_product.id,v_product.name,v_product.price,v_quantity,v_size,v_color);
  UPDATE public.products SET stock_quantity=stock_quantity-v_quantity,updated_at=now() WHERE id=v_product_id;
 END LOOP;
 RETURN jsonb_build_object('order_id',v_order_id,'order_number',v_order_number,'subtotal',v_subtotal,'shipping_fee',0,'total',v_subtotal);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.submit_cart_order(text,text,text,text,text,jsonb) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.subscribe_newsletter(text,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.unsubscribe_newsletter(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.submit_cart_order(text,text,text,text,text,jsonb) TO anon;
GRANT EXECUTE ON FUNCTION public.subscribe_newsletter(text,text) TO anon;
GRANT EXECUTE ON FUNCTION public.unsubscribe_newsletter(uuid) TO anon;
