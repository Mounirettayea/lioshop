import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
const AdminPage = lazy(() => import('./Admin'));
import logo from './logo.png';
import heroBanner from './lioshop-hero-banner.png';
import { Search, ShoppingBag, Menu, X, Heart, ArrowUpRight, Crown, Sparkles, Plus, Minus, Trash2 } from 'lucide-react';
type Category = 'Tout' | 'نسائي' | 'رجالي' | 'أطفال' | 'Femmes' | 'Hommes' | 'Enfants';
type Product = {id:string;name:string;category:string;price:number;oldPrice?:number;stockQuantity?:number;label?:string;image:string;images:string[];video?:string;videos:string[];description:string;sizes:string[];colors:string[];isNewArrival?:boolean;isBestSeller?:boolean;isPromotion?:boolean;adTitle?:string;adText?:string;adImage?:string};
type DbProduct = {id:string|number;name:string;description?:string|null;price:number|string;compare_at_price:number|string|null;image_url:string|null;image_urls?:string[]|null;images?:string[]|null;video_url?:string|null;sizes?:string[]|null;colors?:string[]|null;category_id:string|null;is_active:boolean;stock_quantity?:number;is_new_arrival:boolean;is_best_seller:boolean;is_promotion:boolean;ad_title?:string|null;ad_text?:string|null;ad_image_url?:string|null};
type DbCategory = {id:string;name:string};
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
const db = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const money=(n:number)=>`${n.toLocaleString('fr-MA')} DH`;
function parseProductVideos(raw:string|null|undefined):string[]{if(!raw)return[];try{const parsed=JSON.parse(raw);if(Array.isArray(parsed))return parsed.filter((value):value is string=>typeof value==='string'&&value.length>0)}catch{}return[raw]}
// بدّل هاد الرقم برقم واتساب ديالك بصيغة دولية بلا + ولا مسافات.
const WHATSAPP_NUMBER: string = (import.meta.env.VITE_WHATSAPP_NUMBER || '212681999212').replace(/\D/g, '');
const translatedTextOriginals = new WeakMap<Node,string>();
const translatedAttrOriginals = new WeakMap<Element,Record<string,string>>();

type Language = 'ar' | 'fr' | 'en';
const translations: Record<string, Record<Language, string>> = {
  'LIVRAISON PARTOUT AU MAROC':{ar:'التوصيل مجاني في المغرب كامل',fr:'LIVRAISON PARTOUT AU MAROC',en:'DELIVERY THROUGHOUT MOROCCO'},
  'NOUVELLE COLLECTION DISPONIBLE':{ar:'تشكيلة جديدة متوفرة',fr:'NOUVELLE COLLECTION DISPONIBLE',en:'NEW COLLECTION AVAILABLE'},
  'Accueil':{ar:'الرئيسية',fr:'Accueil',en:'Home'},'Femmes':{ar:'نساء',fr:'Femmes',en:'Women'},'Hommes':{ar:'رجال',fr:'Hommes',en:'Men'},'Enfants':{ar:'أطفال',fr:'Enfants',en:'Kids'},
  'Nos nouveautés':{ar:'جديدنا',fr:'Nos nouveautés',en:'New arrivals'},'Rechercher...':{ar:'ابحث عن منتج...',fr:'Rechercher...',en:'Search products...'},
  'Rechercher un produit':{ar:'البحث عن منتج',fr:'Rechercher un produit',en:'Search for a product'},'Ouvrir le panier':{ar:'فتح السلة',fr:'Ouvrir le panier',en:'Open cart'},
  'تأكيد الطلب':{ar:'تأكيد الطلب',fr:'Confirmer la commande',en:'Confirm order'},'الاسم الكامل *':{ar:'الاسم الكامل *',fr:'Nom complet *',en:'Full name *'},'رقم الهاتف *':{ar:'رقم الهاتف *',fr:'Téléphone *',en:'Phone number *'},'المدينة *':{ar:'المدينة *',fr:'Ville *',en:'City *'},'الاسم الكامل':{ar:'الاسم الكامل',fr:'Nom complet',en:'Full name'},
  'رقم الهاتف':{ar:'رقم الهاتف',fr:'Téléphone',en:'Phone number'},'البريد الإلكتروني (اختياري)':{ar:'البريد الإلكتروني (اختياري)',fr:'E-mail (facultatif)',en:'Email (optional)'},
  'المدينة':{ar:'المدينة',fr:'Ville',en:'City'},'العنوان بالتفصيل':{ar:'العنوان بالتفصيل',fr:'Adresse détaillée',en:'Full address'},
  'معلومات التوصيل':{ar:'معلومات التوصيل',fr:'Informations de livraison',en:'Delivery information'},'ملخص الطلب':{ar:'ملخص الطلب',fr:'Récapitulatif',en:'Order summary'},
  'الكمية':{ar:'الكمية',fr:'Quantité',en:'Quantity'},'المقاس':{ar:'المقاس',fr:'Taille',en:'Size'},'اللون':{ar:'اللون',fr:'Couleur',en:'Color'},
  'المجموع الفرعي':{ar:'المجموع الفرعي',fr:'Sous-total',en:'Subtotal'},'':{ar:'سيتم تأكيد مصاريف التوصيل معك عبر واتساب.',fr:'Les frais de livraison seront confirmés par WhatsApp.',en:'Delivery fees will be confirmed with you on WhatsApp.'},
  'عافاك عمر معلومات التوصيل كاملة':{ar:'عافاك عمر معلومات التوصيل كاملة',fr:'Veuillez remplir toutes les informations de livraison',en:'Please complete all delivery details'},'دخل رقم هاتف صحيح':{ar:'دخل رقم هاتف صحيح',fr:'Saisissez un numéro de téléphone valide',en:'Enter a valid phone number'},'تأكيد وإرسال الطلب عبر واتساب':{ar:'تأكيد وإرسال الطلب عبر واتساب',fr:'Confirmer et envoyer via WhatsApp',en:'Confirm and send via WhatsApp'},
  'الرجوع وتعديل السلة':{ar:'الرجوع وتعديل السلة',fr:'Retourner et modifier le panier',en:'Back to edit cart'},'الرجوع للسلة':{ar:'الرجوع للسلة',fr:'Retour au panier',en:'Back to cart'},
  'رجوع للتسوق':{ar:'العودة للتسوق',fr:'Retour aux achats',en:'Back to shopping'},'السلة خاوية.':{ar:'السلة فارغة.',fr:'Votre panier est vide.',en:'Your cart is empty.'},
  'كنحمّلو المنتجات...':{ar:'جارٍ تحميل المنتجات...',fr:'Chargement des produits...',en:'Loading products...'},'لا توجد منتجات حالياً':{ar:'لا توجد منتجات حالياً',fr:'Aucun produit pour le moment',en:'No products available'},
  'Aucun produit trouvé. Essayez une autre recherche.':{ar:'لم نعثر على منتجات. جرّب البحث بكلمات أخرى.',fr:'Aucun produit trouvé. Essayez une autre recherche.',en:'No products found. Try another search.'},
  'COUP DE CŒUR LIO':{ar:'اختيار مميز من LIO',fr:'COUP DE CŒUR LIO',en:'LIO FAVORITES'},'LES PLUS VENDUS':{ar:'الأكثر مبيعاً',fr:'LES PLUS VENDUS',en:'BEST SELLERS'},
  'الأكثر مبيعاً':{ar:'الأكثر مبيعاً',fr:'Meilleures ventes',en:'Best sellers'},'اختيار زبائن LioShop':{ar:'اختيار زبائن LioShop',fr:'Le choix des clients LioShop',en:'Chosen by LioShop customers'},
  'BEST SELLER · الأكثر مبيعاً':{ar:'الأكثر مبيعاً',fr:'MEILLEURE VENTE',en:'BEST SELLER'},'شاهد المنتج':{ar:'شاهد المنتج',fr:'Voir le produit',en:'View product'},
  'Tout':{ar:'الكل',fr:'Tout',en:'All'},'رجالي':{ar:'رجالي',fr:'Hommes',en:'Men'},'نسائي':{ar:'نسائي',fr:'Femmes',en:'Women'},'أطفال':{ar:'أطفال',fr:'Enfants',en:'Kids'},
  'ARTICLES':{ar:'منتج',fr:'ARTICLES',en:'ITEMS'},'VOIR TOUTE LA COLLECTION':{ar:'عرض جميع المنتجات',fr:'VOIR TOUTE LA COLLECTION',en:'VIEW ALL PRODUCTS'},
  'Style pour tous':{ar:'أناقة للجميع',fr:'Style pour tous',en:'Style for everyone'},'Des collections pour toute la famille.':{ar:'تشكيلات تناسب جميع أفراد العائلة.',fr:'Des collections pour toute la famille.',en:'Collections for the whole family.'},
  'Prix accessibles':{ar:'أثمنة مناسبة',fr:'Prix accessibles',en:'Affordable prices'},'Le style qui respecte votre budget.':{ar:'أناقة تناسب ميزانيتك.',fr:'Le style qui respecte votre budget.',en:'Style that fits your budget.'},
  'Livraison au Maroc':{ar:'التوصيل في المغرب',fr:'Livraison au Maroc',en:'Delivery in Morocco'},'Votre commande, où que vous soyez.':{ar:'طلبك يصلك أينما كنت.',fr:'Votre commande, où que vous soyez.',en:'Your order, wherever you are.'},
  'REJOIGNEZ LE CLUB LIO':{ar:'انضم إلى نادي LIO',fr:'REJOIGNEZ LE CLUB LIO',en:'JOIN THE LIO CLUB'},'Un peu plus de style':{ar:'أضف لمسة من الأناقة',fr:'Un peu plus de style',en:'A little more style'},
  'dans votre boîte mail.':{ar:'إلى بريدك الإلكتروني.',fr:'dans votre boîte mail.',en:'in your inbox.'},'Recevez nos nouveautés et offres exclusives.':{ar:'توصل بآخر المنتجات والعروض الحصرية.',fr:'Recevez nos nouveautés et offres exclusives.',en:'Get our latest arrivals and exclusive offers.'},
  'Votre adresse e-mail':{ar:'بريدك الإلكتروني',fr:'Votre adresse e-mail',en:'Your email address'},'S\'inscrire':{ar:'التسجيل',fr:'S\'inscrire',en:'Subscribe'},
  'En vous inscrivant, vous acceptez de recevoir nos actualités.':{ar:'بالتسجيل، توافق على التوصل بآخر أخبارنا وعروضنا.',fr:'En vous inscrivant, vous acceptez de recevoir nos actualités.',en:'By subscribing, you agree to receive our updates.'},
  'Collection':{ar:'التشكيلة',fr:'Collection',en:'Collection'},'Livraison & retours':{ar:'التوصيل والاسترجاع',fr:'Livraison & retours',en:'Delivery & returns'},'Contact':{ar:'اتصل بنا',fr:'Contact',en:'Contact'},
  'FASHION FOR EVERYONE.':{ar:'أناقة للجميع.',fr:'FASHION FOR EVERYONE.',en:'FASHION FOR EVERYONE.'},'Mon panier':{ar:'سلتي',fr:'Mon panier',en:'My cart'},
  'Votre sélection':{ar:'اختياراتك',fr:'Votre sélection',en:'Your selection'},'VOTRE SÉLECTION':{ar:'اختياراتك',fr:'VOTRE SÉLECTION',en:'YOUR SELECTION'},
  'Votre panier est vide':{ar:'سلتك فارغة',fr:'Votre panier est vide',en:'Your cart is empty'},'Ajoutez vos pièces préférées pour les retrouver ici.':{ar:'أضف المنتجات التي أعجبتك لتجدها هنا.',fr:'Ajoutez vos pièces préférées pour les retrouver ici.',en:'Add your favorite items to find them here.'},
  'DÉCOUVRIR LA COLLECTION':{ar:'اكتشف التشكيلة',fr:'DÉCOUVRIR LA COLLECTION',en:'EXPLORE THE COLLECTION'},'Sous-total':{ar:'المجموع الفرعي',fr:'Sous-total',en:'Subtotal'},
  'FINALISER VOTRE COMMANDE':{ar:'إتمام طلبك',fr:'FINALISER VOTRE COMMANDE',en:'COMPLETE YOUR ORDER'},'طلب الآن عبر واتساب':{ar:'اطلب الآن عبر واتساب',fr:'Commander via WhatsApp',en:'Order now via WhatsApp'},
  'معلومات واضحة':{ar:'معلومات واضحة',fr:'Informations claires',en:'Clear information'},'كل التفاصيل قدامك':{ar:'جميع التفاصيل أمامك',fr:'Tous les détails à portée de main',en:'All details at a glance'},
  'طلب ساهل وسريع':{ar:'طلب سهل وسريع',fr:'Commande simple et rapide',en:'Quick and easy ordering'},'غير دقائق وتكمل طلبك':{ar:'أكمل طلبك في دقائق',fr:'Votre commande en quelques minutes',en:'Complete your order in minutes'},
  'توصيل للمغرب كامل':{ar:'توصيل لجميع أنحاء المغرب',fr:'Livraison partout au Maroc',en:'Delivery across Morocco'},'حتى لباب دارك':{ar:'حتى باب منزلك',fr:'Jusqu’à votre porte',en:'Right to your door'},
  'تسوق بثقة':{ar:'تسوق بثقة',fr:'Achetez en confiance',en:'Shop with confidence'}
};
function LanguageFooter({language,onChange}:{language:Language;onChange:(value:Language)=>void}){
 return <div className="language-switcher" dir="auto"><span>{language==='ar'?'اللغة':language==='fr'?'Langue':'Language'}</span><div role="group" aria-label="Language"><button type="button" className={language==='ar'?'active':''} aria-pressed={language==='ar'} onClick={()=>onChange('ar')}>العربية</button><button type="button" className={language==='fr'?'active':''} aria-pressed={language==='fr'} onClick={()=>onChange('fr')}>Français</button><button type="button" className={language==='en'?'active':''} aria-pressed={language==='en'} onClick={()=>onChange('en')}>English</button></div></div>;
}

export default function App(){
if (window.location.pathname === '/admin' || window.location.pathname === '/admin/') return <Suspense fallback={<div className="detail-loading">كنحمّلو لوحة الإدارة...</div>}><AdminPage /></Suspense>;
const [language,setLanguage]=useState<Language>(()=>{try{return (localStorage.getItem('lioshop-language') as Language)||'ar'}catch{return 'ar'}});
const [category,setCategory]=useState<Category>('Tout'),[search,setSearch]=useState(''),[cart,setCart]=useState<Record<string,number>>({}),[cartColors,setCartColors]=useState<Record<string,string>>({}),[cartSizes,setCartSizes]=useState<Record<string,string>>({}),[cartOpen,setCartOpen]=useState(false),[checkoutOpen,setCheckoutOpen]=useState(false),[menuOpen,setMenuOpen]=useState(false),[favorites,setFavorites]=useState<string[]>([]),[notice,setNotice]=useState('');



const [products,setProducts]=useState<Product[]>([]),[productsLoading,setProductsLoading]=useState(true),[productsError,setProductsError]=useState('');
useEffect(()=>{
  let cancelled=false;
  const cacheKey='lioshop-products-cache-v1';
  try {
    const cached=JSON.parse(sessionStorage.getItem(cacheKey)||'null') as {savedAt:number;products:Product[]}|null;
    if(cached && Date.now()-cached.savedAt<5*60*1000 && Array.isArray(cached.products)) {
      setProducts(cached.products);
      setProductsLoading(false);
    }
  } catch { /* Ignore unavailable or invalid browser cache. */ }
  async function loadProducts(){
    if(!db){setProductsError('خاص إعداد VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY فـ Vercel باش يبانوا المنتجات.');setProductsLoading(false);return;}
    try {
      const productResult = await db.from('products')
        .select('id,name,description,price,compare_at_price,image_url,image_urls,images,video_url,sizes,colors,category_id,is_active,stock_quantity,is_new_arrival,is_best_seller,is_promotion,ad_title,ad_text,ad_image_url')
        .eq('is_active',true)
        .order('created_at',{ascending:false});
      if(cancelled)return;
      if(productResult.error) throw productResult.error;

      // التصنيفات اختيارية: إذا فشل طلبها نعرض المنتجات بتصنيف عام.
      let categoryNames=new Map<string,string>();
      try {
        const categoryResult = await db.from('categories').select('id,name');
        if(cancelled)return;
        if(!categoryResult.error) categoryNames=new Map<string,string>(((categoryResult.data??[]) as DbCategory[]).map(c=>[c.id,c.name]));
      } catch { /* Product catalogue must remain visible if categories fail. */ }
      const mapped=((productResult.data??[]) as DbProduct[]).filter(p=>p.is_active).map(p=>{
        const rawCategory=p.category_id?categoryNames.get(p.category_id)??'':'';
        const normalized=rawCategory.toLowerCase();
        const displayCategory=normalized.includes('femme')||normalized.includes('نساء')||normalized.includes('نسائ')?'نسائي':normalized.includes('enfant')||normalized.includes('أطفال')?'أطفال':normalized.includes('homme')||normalized.includes('رجال')?'رجالي':rawCategory||'Autres';
        const price=Number(p.price)||0;
        const oldPrice=p.compare_at_price==null?undefined:Number(p.compare_at_price);
        const gallery=(p.image_urls?.length?p.image_urls:p.images?.length?p.images:p.image_url?[p.image_url]:[]).filter(Boolean);
        const videos=parseProductVideos(p.video_url);
        const fallback='https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80';
        return {id:String(p.id),name:p.name,description:p.description||'',category:displayCategory,price,oldPrice,stockQuantity:p.stock_quantity==null?undefined:Math.max(0,Number(p.stock_quantity)||0),images:gallery,image:gallery[0]||p.image_url||fallback,video:videos[0],videos,sizes:p.sizes||[],colors:p.colors||[],label:(p.is_promotion||(oldPrice!==undefined&&oldPrice>price))?'PROMOTION':p.is_new_arrival?'NOUVEAUTÉ':p.is_best_seller?'BEST-SELLER':undefined,isNewArrival:p.is_new_arrival,isBestSeller:p.is_best_seller,isPromotion:p.is_promotion,adTitle:p.ad_title||undefined,adText:p.ad_text||undefined,adImage:p.ad_image_url||undefined} as Product;
      });
      setProducts(mapped);
      try { sessionStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),products:mapped})); } catch { /* Cache is optional. */ }
      setProductsError('');
    } catch(error) {
      if(!cancelled) setProductsError('تعذر تحميل المنتجات: '+(error instanceof Error?error.message:'خطأ غير معروف'));
    } finally {
      if(!cancelled) setProductsLoading(false);
    }
  }
  void loadProducts();
  return ()=>{cancelled=true};
},[]);
const [customerName,setCustomerName]=useState(''),[customerPhone,setCustomerPhone]=useState(''),[customerEmail,setCustomerEmail]=useState(''),[customerCity,setCustomerCity]=useState(''),[customerAddress,setCustomerAddress]=useState('');
const [selectedSize,setSelectedSize]=useState(''),[selectedColor,setSelectedColor]=useState(''),[orderQuantity,setOrderQuantity]=useState(1),[orderSuccess,setOrderSuccess]=useState(''),[isSubmitting,setIsSubmitting]=useState(false),[detailImage,setDetailImage]=useState(''),[detailVideoActive,setDetailVideoActive]=useState(false),[detailVideoIndex,setDetailVideoIndex]=useState(0);
const salesMatch=window.location.pathname.match(/^\/sell\/([^/]+)\/?$/);const isSalesLanding=!!salesMatch;const detailId=salesMatch?decodeURIComponent(salesMatch[1]):new URLSearchParams(window.location.search).get('product');
const detailProduct=detailId?products.find(p=>p.id===detailId):undefined;
useEffect(()=>{
  try{localStorage.setItem('lioshop-language',language)}catch{}
  document.documentElement.lang=language;
  document.documentElement.dir=language==='ar'?'rtl':'ltr';
     let applying=false;
  const apply=()=>{
    if(applying)return; applying=true;
    const root=document.querySelector('.site-shell'); if(!root){applying=false;return;}
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node:Node|null;
    while((node=walker.nextNode())){
      const current=node.nodeValue||'';
      const original=translatedTextOriginals.get(node)??current;
      if(!translatedTextOriginals.has(node))translatedTextOriginals.set(node,original);
      const key=original.trim();
      const translated=translations[key]?.[language];
      if(translated!==undefined&&current!==translated){const leading=original.match(/^\s*/)?.[0]||'';const trailing=original.match(/\s*$/)?.[0]||'';node.nodeValue=leading+translated+trailing;}
      else if(translated===undefined&&current!==original&&translations[(current.trim())])node.nodeValue=translations[current.trim()][language];
    }
    root.querySelectorAll<HTMLElement>('[placeholder],[aria-label],[title]').forEach(el=>{
      const saved=translatedAttrOriginals.get(el)||{};
      ['placeholder','aria-label','title'].forEach(name=>{
        const value=el.getAttribute(name); if(value===null)return;
        if(saved[name]===undefined)saved[name]=value;
        const translated=translations[saved[name].trim()]?.[language];
        if(translated!==undefined&&value!==translated)el.setAttribute(name,translated);
      }); translatedAttrOriginals.set(el,saved);
    });
    applying=false;
  };
  apply();
  const observer=new MutationObserver(()=>apply());
  const root=document.querySelector('.site-shell');
  if(root)observer.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
  return ()=>observer.disconnect();
},[language,productsLoading,cartOpen,checkoutOpen,detailId,notice]);
const visible=useMemo(()=>products.filter(p=>(category==='Tout'||p.category===category)&&p.name.toLowerCase().includes(search.toLowerCase())),[products,category,search]);
const cartItems=products.filter(p=>cart[p.id]),cartCount=Object.values(cart).reduce((s,n)=>s+n,0),cartTotal=cartItems.reduce((s,p)=>s+p.price*cart[p.id],0);
function selectCategory(c:Category){const normalized:Category=c==='Femmes'?'نسائي':c==='Hommes'?'رجالي':c==='Enfants'?'أطفال':c;setCategory(normalized);setMenuOpen(false);document.getElementById('collection')?.scrollIntoView({behavior:'smooth'});}
function qty(id:string,d:number){const product=products.find(item=>item.id===id);const current=cart[id]||0;if(d>0&&product?.stockQuantity!==undefined&&current>=product.stockQuantity){setNotice(product.stockQuantity===0?'هاد المنتج سالا من المخزون.':'الكمية المطلوبة كتفوت المخزون المتوفر.');return;}setCart(c=>{const n={...c,[id]:(c[id]||0)+d};if(n[id]<=0){delete n[id];setCartColors(colors=>{const next={...colors};delete next[id];return next});setCartSizes(sizes=>{const next={...sizes};delete next[id];return next})}return n})}
function colorCss(value:string){const v=value.trim().toLowerCase();if(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v))return v;const map:Record<string,string>={'noir':'#171717','black':'#171717','noire':'#171717','أسود':'#171717','اسود':'#171717','blanc':'#ffffff','white':'#ffffff','أبيض':'#ffffff','ابيض':'#ffffff','beige':'#d8c5a5','بيج':'#d8c5a5','gris':'#929292','gray':'#929292','grey':'#929292','رمادي':'#929292','rouge':'#b32635','red':'#c62828','أحمر':'#c62828','احمر':'#c62828','bordeaux':'#741b2b','burgundy':'#741b2b','maroon':'#741b2b','bleu':'#2456a6','blue':'#2456a6','أزرق':'#2456a6','ازرق':'#2456a6','navy':'#172b4d','vert':'#27834a','green':'#27834a','أخضر':'#27834a','اخضر':'#27834a','jaune':'#f2d33d','yellow':'#f2d33d','أصفر':'#f2d33d','اصفر':'#f2d33d','rose':'#e7a3b5','pink':'#e7a3b5','marron':'#795548','brown':'#795548','بني':'#795548','orange':'#ed8b23','violet':'#7546a5','purple':'#7546a5'};return map[v]||'#c9c2b8';}
function openProduct(id:string){window.location.href='/?product='+encodeURIComponent(id)}
async function submitOrder(items:{product_id:string;quantity:number;selected_size:string|null;selected_color:string|null}[]){
  if(!db){setNotice('خدمة الطلبات غير متاحة حالياً. عاود المحاولة من بعد.');return null;}
  setIsSubmitting(true);
  try{
    const {data,error}=await db.rpc('submit_cart_order',{
      p_customer_name:customerName.trim(),
      p_customer_phone:customerPhone.trim(),
      p_customer_city:customerCity.trim(),
      p_customer_address:customerAddress.trim(),
      p_customer_email:customerEmail.trim()||null,
      p_items:items
    });
    if(error)throw error;
    return data as {order_number?:number;order_id?:string;total?:number};
  }catch(error){
    setNotice(error instanceof Error?error.message:'تعذر تسجيل الطلب. حاول مرة أخرى.');
    return null;
  }finally{setIsSubmitting(false);}
}
async function orderDirect(product:Product){
  if(isSubmitting)return;
  if(!customerName.trim()||!customerPhone.trim()||!customerCity.trim()||!customerAddress.trim()){setNotice('عافاك عمر معلومات التوصيل كاملة');return;}
  if(!/^\+?\d{8,15}$/.test(customerPhone.replace(/[\s()-]/g,''))){setNotice('دخل رقم هاتف صحيح');return;}
  if(!Number.isInteger(orderQuantity)||orderQuantity<1){setNotice('الكمية المطلوبة غير صحيحة');return;}
  if(product.stockQuantity!==undefined&&orderQuantity>product.stockQuantity){setNotice(product.stockQuantity===0?'هاد المنتج سالا من المخزون.':'الكمية المطلوبة ما بقاتش متوفرة كاملة.');return;}
  if(!/^\d{10,15}$/.test(WHATSAPP_NUMBER)){setNotice('رقم واتساب غير صالح، راجع إعدادات المتجر');return;}
  const whatsappWindow=window.open('about:blank','_blank');
  const order=await submitOrder([{product_id:product.id,quantity:orderQuantity,selected_size:selectedSize||product.sizes[0]||null,selected_color:selectedColor||product.colors[0]||null}]);
  if(!order){whatsappWindow?.close();return;}
  const message=`🛍️ طلب جديد من LioShop.ma
رقم الطلب: #${order.order_number??'—'}

المنتج: ${product.name}
الثمن: ${money(product.price)}
الكمية: ${orderQuantity}
المقاس: ${selectedSize||product.sizes[0]||'غير محدد'}
اللون: ${selectedColor||product.colors[0]||'غير محدد'}
رمز المنتج: ${product.id}
المجموع: ${money(Number(order.total??product.price*orderQuantity))}

معلومات الزبون:
الاسم: ${customerName.trim()}
الهاتف: ${customerPhone.trim()}
البريد الإلكتروني: ${customerEmail.trim()||'غير متوفر'}
المدينة: ${customerCity.trim()}
العنوان: ${customerAddress.trim()}

المرجو تأكيد الطلب.`;
  const whatsappUrl=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  if(whatsappWindow)whatsappWindow.location.href=whatsappUrl;else window.location.href=whatsappUrl;
  setOrderSuccess('تسجل الطلب بنجاح. كمل التأكيد برسالة واتساب.');
}
async function orderWhatsApp(){
  if(isSubmitting)return;
  if(cartItems.length===0){setNotice('السلة ديالك خاوية');return;}
  if(!customerName.trim()||!customerPhone.trim()||!customerCity.trim()||!customerAddress.trim()){
    setNotice('عافاك عمر الاسم ورقم الهاتف والمدينة والعنوان');
    return;
  }
  if(!/^\+?\d{8,15}$/.test(customerPhone.replace(/[\s()-]/g,''))){
    setNotice('دخل رقم هاتف صحيح');
    return;
  }
  if(!/^\d{10,15}$/.test(WHATSAPP_NUMBER)){
    setNotice('رقم واتساب المتجر غير صالح');
    return;
  }
  const unavailable=cartItems.find(p=>p.stockQuantity!==undefined&&cart[p.id]>p.stockQuantity);
  if(unavailable){setNotice(unavailable.stockQuantity===0?`المنتج ${unavailable.name} سالا من المخزون.`:`الكمية المطلوبة من ${unavailable.name} كتفوت المخزون المتوفر.`);return;}
  const whatsappWindow=window.open('about:blank','_blank');
  const order=await submitOrder(cartItems.map(p=>({product_id:p.id,quantity:cart[p.id],selected_size:cartSizes[p.id]||p.sizes[0]||null,selected_color:cartColors[p.id]||p.colors[0]||null})));
  if(!order){whatsappWindow?.close();return;}
  const orderLines=cartItems.map(p=>`- ${p.name} | رمز المنتج: ${p.id} | الكمية: ${cart[p.id]} | المقاس: ${cartSizes[p.id]||p.sizes[0]||'غير محدد'} | اللون: ${cartColors[p.id]||p.colors[0]||'غير محدد'} | الثمن: ${money(p.price*cart[p.id])}`).join('\n');
  const message=`🛍️ طلب جديد من LioShop.ma\nرقم الطلب: #${order.order_number??'—'}\n\nالمنتجات:\n${orderLines}\n\nالمجموع: ${money(Number(order.total??cartTotal))}\n\nمعلومات الزبون:\nالاسم: ${customerName.trim()}\nالهاتف: ${customerPhone.trim()}\nالبريد الإلكتروني: ${customerEmail.trim()||'غير متوفر'}\nالمدينة: ${customerCity.trim()}\nالعنوان: ${customerAddress.trim()}\n\nالمرجو تأكيد الطلب.`;
  const whatsappUrl=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  if(whatsappWindow)whatsappWindow.location.href=whatsappUrl;else window.location.href=whatsappUrl;
}


if(checkoutOpen){
  return <div className="site-shell checkout-page" data-language={language}>
    <header className="detail-header"><button type="button" className="detail-back" onClick={()=>setCheckoutOpen(false)}>← الرجوع للسلة</button><a className="brand" href="/"><img className="brand-logo" src={logo} alt="LioShop"/></a></header>
    <main style={{maxWidth:1100,margin:"0 auto",padding:"32px 20px 64px"}}>
      <div className="eyebrow">FINALISER VOTRE COMMANDE</div><h1 style={{fontSize:"clamp(28px,4vw,42px)",margin:"10px 0 8px"}}>تأكيد الطلب</h1><p style={{color:"#777",marginBottom:28}}>راجع المنتجات وعمّر معلومات التوصيل كاملة قبل إرسال الطلب.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,320px),1fr))",gap:28,alignItems:"start"}}>
        <section style={{background:"#fff",border:"1px solid #e8e3dc",borderRadius:12,padding:22}}>
          <h2 style={{margin:"0 0 18px"}}>ملخص الطلب ({cartCount})</h2>
          {cartItems.length===0?<p>السلة خاوية. <button type="button" onClick={()=>setCheckoutOpen(false)}>رجوع للتسوق</button></p>:cartItems.map(p=><div key={p.id} style={{display:"flex",gap:14,padding:"14px 0",borderBottom:"1px solid #eee"}}>
            <img src={p.image} alt={p.name} loading="lazy" decoding="async" style={{width:76,height:90,objectFit:"cover",borderRadius:7}}/>
            <div style={{flex:1,minWidth:0}}><b>{p.name}</b><div style={{fontSize:13,color:"#777",marginTop:5}}>الكمية: {cart[p.id]}{p.sizes.length>0?" · المقاس: "+(cartSizes[p.id]||p.sizes[0]):""}{p.colors.length>0?" · اللون: "+(cartColors[p.id]||p.colors[0]):""}</div><b style={{display:"block",marginTop:8}}>{money(p.price*cart[p.id])}</b></div>
          </div>)}
          <div style={{display:"flex",justifyContent:"space-between",fontSize:19,fontWeight:700,paddingTop:18}}><span>المجموع الفرعي</span><span>{money(cartTotal)}</span></div>
          <p style={{fontSize:13,color:"#777",marginTop:10}}>مصاريف التوصيل غادي يتم تأكيدها معاك عبر واتساب.</p>
        </section>
        <section style={{background:"#fff",border:"1px solid #e8e3dc",borderRadius:12,padding:22}}>
          <h2 style={{margin:"0 0 18px"}}>معلومات التوصيل</h2>
          <div style={{display:"grid",gap:15}}>
            <label style={{display:"grid",gap:6}}>الاسم الكامل *<input value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="الاسم الكامل" autoComplete="name" required style={{padding:13,border:"1px solid #d8d3ca",borderRadius:7,width:"100%",boxSizing:"border-box"}}/></label>
            <label style={{display:"grid",gap:6}}>رقم الهاتف *<input type="tel" value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="06XXXXXXXX" autoComplete="tel" required style={{padding:13,border:"1px solid #d8d3ca",borderRadius:7,width:"100%",boxSizing:"border-box"}}/></label>
            <label style={{display:"grid",gap:6}}>البريد الإلكتروني (اختياري)<input type="email" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="name@example.com" autoComplete="email" style={{padding:13,border:"1px solid #d8d3ca",borderRadius:7,width:"100%",boxSizing:"border-box"}}/></label>
            <label style={{display:"grid",gap:6}}>المدينة *<input value={customerCity} onChange={e=>setCustomerCity(e.target.value)} placeholder="المدينة" autoComplete="address-level2" required style={{padding:13,border:"1px solid #d8d3ca",borderRadius:7,width:"100%",boxSizing:"border-box"}}/></label>
            <label style={{display:"grid",gap:6}}>العنوان بالتفصيل *<textarea value={customerAddress} onChange={e=>setCustomerAddress(e.target.value)} placeholder="الحي، الشارع، رقم المنزل..." autoComplete="street-address" rows={4} required style={{padding:13,border:"1px solid #d8d3ca",borderRadius:7,width:"100%",boxSizing:"border-box",resize:"vertical"}}/></label>
            <button type="button" className="gold-button checkout" disabled={isSubmitting} onClick={orderWhatsApp} style={{background:"#25D366",color:"#fff",marginTop:5}}>{isSubmitting?'كنسجلو الطلب...':'🟢 تأكيد وإرسال الطلب عبر واتساب'} <ArrowUpRight size={17}/></button>
            <button type="button" onClick={()=>setCheckoutOpen(false)} style={{background:"transparent",border:0,padding:10,cursor:"pointer"}}>الرجوع وتعديل السلة</button>
          </div>
        </section>
      </div>
    </main>
  </div>;
}

if(detailId){
  if(productsLoading&&products.length===0)return <div className="site-shell" data-language={language}><div className="detail-loading">كنحمّلو تفاصيل المنتج...</div><LanguageFooter language={language} onChange={setLanguage}/></div>;
  if(!detailProduct)return <div className="site-shell" data-language={language}><div className="product-detail-page"><button className="detail-back" onClick={()=>window.location.href='/'}>← الرجوع للمتجر</button><p className="empty-state">{productsError||'هاد المنتج ما لقيناهش أو ما بقاش متوفر.'}</p></div></div>;
  const gallery=detailProduct.images.length?detailProduct.images:[detailProduct.image];
  const productVideos=detailProduct.videos?.length?detailProduct.videos:(detailProduct.video?[detailProduct.video]:[]);
  const activeImage=detailImage&&gallery.includes(detailImage)?detailImage:gallery[0];
  return <div className="site-shell" data-language={language}><header className="detail-header"><button className="detail-back" onClick={()=>window.location.href='/'}>← متابعة التسوق</button><a className="brand" href="/"><img className="brand-logo" src={logo} alt="LioShop — Fashion for everyone" /></a></header><main className={isSalesLanding?"product-detail-page sales-page":"product-detail-page"}>{isSalesLanding&&<section className="sales-hero-copy"><div className="sales-hero-top"><span className="sales-kicker"><Sparkles size={14}/> اختيارك المميز من LioShop</span><span className="sales-trust-badge">تسوق بثقة <b>✦</b></span></div><h2>{detailProduct.adTitle||<>الفرصة ما كتسناش… <em>تسوّق دابا قبل نفاد الكمية!</em></>}</h2><p>{detailProduct.adText||"شوف التفاصيل ديالو، اختار اللي مناسب ليك، وطلبو بسهولة. حنا غادي نتواصلو معاك باش نأكدو الطلب والتوصيل."}</p>{detailProduct.adImage&&<img className="sales-cover-image" src={detailProduct.adImage} alt={detailProduct.adTitle||detailProduct.name} loading="lazy" decoding="async"/>}<div className="sales-points"><span><b>✓</b><strong>معلومات واضحة</strong><small>كل التفاصيل قدامك</small></span><span><b>✓</b><strong>طلب ساهل وسريع</strong><small>غير دقائق وتكمل طلبك</small></span><span><b>✓</b><strong>توصيل للمغرب كامل</strong><small>حتى لباب دارك</small></span></div><button type="button" className="sales-hero-cta" onClick={()=>document.querySelector('.detail-order-form')?.scrollIntoView({behavior:'smooth',block:'center'})}>بغيتي تطلبو؟ دير طلبك دابا <ArrowUpRight size={17}/></button><div className="sales-hero-footnote">آمن • سهل • تأكيد الطلب عبر واتساب</div></section>}<div className="detail-breadcrumb">{isSalesLanding?"الرئيسية / عرض خاص": "Accueil / "+detailProduct.category+" / "+detailProduct.name}</div><div className="detail-layout"><div className="detail-gallery"><div className="detail-main-image">{detailVideoActive&&productVideos[detailVideoIndex]?<video src={productVideos[detailVideoIndex]} controls autoPlay playsInline preload="metadata" aria-label={'فيديو '+detailProduct.name}/>:<img src={activeImage} alt={detailProduct.name} decoding="async" fetchPriority="high" />}{detailProduct.label&&<span className="product-label">{detailProduct.label}</span>}</div>{(gallery.length>1||productVideos.length>0)&&<div className="detail-thumbnails">{gallery.map((url,i)=><button key={url+i} className={!detailVideoActive&&url===activeImage?'selected':''} onClick={()=>{setDetailVideoActive(false);setDetailImage(url)}} aria-label={'الصورة '+(i+1)}><img src={url} alt={detailProduct.name+' '+(i+1)} loading="lazy" decoding="async"/></button>)}{productVideos.map((url,i)=><button key={url+i} className={detailVideoActive&&detailVideoIndex===i?'selected':''} onClick={()=>{setDetailVideoIndex(i);setDetailVideoActive(true)}} aria-label={'تشغيل الفيديو '+(i+1)}><span className="video-thumb"><img src={gallery[0]||detailProduct.image} alt="" loading="lazy" decoding="async"/><span>▶</span></span></button>)}</div>}</div><section className="detail-info"><div className="eyebrow"><span className="eyebrow-line"/> {isSalesLanding?"LIO SHOP • تسوق بثقة":"LIO SHOP COLLECTION"}</div><div className="detail-category">{detailProduct.category}</div><h1>{detailProduct.name}</h1>{isSalesLanding&&<p className="sales-shortline">المنتج اللي كتقلب عليه، دابا تقدر تطلبو بكل سهولة.</p>}<div className="detail-price"><b>{money(detailProduct.price)}</b>{detailProduct.oldPrice&&<del>{money(detailProduct.oldPrice)}</del>}</div>{detailProduct.description&&<p className="detail-description">{detailProduct.description}</p>}<style>{`.cart-color-dot{position:relative;display:inline-flex;align-items:center;justify-content:center}.cart-color-dot.selected{outline:3px solid #7c1428;outline-offset:3px;transform:scale(1.12)}.cart-color-dot.selected:after{content:"✓";display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:16px;font-weight:900;color:#fff;text-shadow:0 1px 3px #000,1px 0 2px #000,-1px 0 2px #000;pointer-events:none}.detail-options{display:grid;gap:18px}.detail-choice{display:grid;gap:9px}.detail-choice>label{font-weight:600}.detail-color-swatches,.detail-size-options{display:flex;flex-wrap:wrap;gap:10px}.detail-color-swatches .cart-color-dot{width:30px;height:30px;min-width:30px}.detail-size{min-width:42px;height:40px;padding:0 12px;border:1px solid #d8d3ca;background:#fff;color:#282828;border-radius:4px;cursor:pointer}.detail-size.selected{border:2px solid #7c1428;background:#7c1428;color:#fff;font-weight:700}`}</style><div className="detail-options">{detailProduct.colors.length>0&&<div className="detail-choice"><label>اللون</label><div className="detail-color-swatches">{detailProduct.colors.map((c,i)=><button type="button" key={c+i} title={c} aria-label={"اختيار اللون "+c} aria-pressed={(selectedColor||detailProduct.colors[0])===c} onClick={()=>setSelectedColor(c)} className={(selectedColor||detailProduct.colors[0])===c?"cart-color-dot selected":"cart-color-dot"} style={{backgroundColor:colorCss(c)}}/>)}</div></div>}{detailProduct.sizes.length>0&&<div className="detail-choice"><label>المقاس</label><div className="detail-size-options">{detailProduct.sizes.map((z,i)=><button type="button" key={z+i} aria-pressed={(selectedSize||detailProduct.sizes[0])===z} onClick={()=>setSelectedSize(z)} className={(selectedSize||detailProduct.sizes[0])===z?"detail-size selected":"detail-size"}>{z}</button>)}</div></div>}<label>الكمية<div className="detail-quantity"><button type="button" onClick={()=>setOrderQuantity(q=>Math.max(1,q-1))}>−</button><span>{orderQuantity}</span><button type="button" onClick={()=>setOrderQuantity(q=>Math.min(20,detailProduct.stockQuantity??20,q+1))}>+</button></div></label></div><div className="detail-order-form"><h2>{isSalesLanding?"طلب المنتج دابا":"معلومات التوصيل"}</h2>{isSalesLanding&&<p className="sales-form-note">عمّر المعلومات ديالك، وغادي يتحل واتساب برسالة واجدة فيها تفاصيل الطلب.</p>}<label>الاسم الكامل<input value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="الاسم الكامل" autoComplete="name" required/></label><label>رقم الهاتف<input type="tel" value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="06XXXXXXXX" autoComplete="tel" required/></label><label>المدينة<input value={customerCity} onChange={e=>setCustomerCity(e.target.value)} placeholder="المدينة" autoComplete="address-level2" required/></label><label>العنوان بالتفصيل<textarea value={customerAddress} onChange={e=>setCustomerAddress(e.target.value)} placeholder="الحي، الشارع، رقم المنزل..." rows={3} autoComplete="street-address" required/></label><div className="detail-total"><span>المجموع الفرعي</span><b>{money(detailProduct.price*orderQuantity)}</b></div><button className="gold-button detail-order-button" disabled={isSubmitting||detailProduct.stockQuantity===0} onClick={()=>orderDirect(detailProduct)}>{detailProduct.stockQuantity===0?'نفد المخزون':isSubmitting?'كنسجلو الطلب...':'طلب الآن عبر واتساب'} <ArrowUpRight size={18}/></button>{orderSuccess&&<div className="order-success" role="status">{orderSuccess}<button onClick={()=>window.location.href='/'}>رجوع للمتجر</button></div>}<p className="detail-small-note">غادي يتحل واتساب برسالة فيها تفاصيل الطلب؛ خاصك تضغط على إرسال باش نتوصلو به.</p></div></section></div></main></div>;
}
return <div className="site-shell" data-language={language}><div className="announcement">LIVRAISON PARTOUT AU MAROC <span>✦</span> NOUVELLE COLLECTION DISPONIBLE</div>
<header className="header"><button className="icon-button mobile-menu" aria-label="Ouvrir le menu" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X size={21}/>:<Menu size={21}/>}</button><a className="brand" href="#"><img className="brand-logo" src={logo} alt="LioShop — Fashion for everyone" /></a>
<nav className={`nav ${menuOpen?'nav-open':''}`}><button onClick={()=>selectCategory('Tout')}>Accueil</button><button onClick={()=>selectCategory('نسائي')}>Femmes</button><button onClick={()=>selectCategory('رجالي')}>Hommes</button><button onClick={()=>selectCategory('أطفال')}>Enfants</button><a href="#collection" onClick={()=>setMenuOpen(false)}>Nos nouveautés <span className="nav-dot"/></a></nav>
<div className="header-actions"><label className="search-box"><Search size={17}/><input aria-label="Rechercher un produit" placeholder="Rechercher..." value={search} onChange={e=>{setSearch(e.target.value);document.getElementById('collection')?.scrollIntoView({behavior:'smooth'})}}/></label><button className="icon-button cart-trigger" aria-label="Ouvrir le panier" onClick={()=>setCartOpen(true)}><ShoppingBag size={20}/>{cartCount>0&&<span className="cart-count">{cartCount}</span>}</button></div></header>
<main><a className="lioshowcase-image-link" href="#collection" aria-label="Découvrir les produits LioShop"><img src={heroBanner} alt="LioShop — Real Product, Real Power — منتج حقيقي قوة حقيقية" fetchPriority="high" decoding="async"/></a><a className="promo-scroll-banner" href="#collection" aria-label="تخفيضات وعروض حصرية — اكتشف المنتجات">
  <span className="promo-spark promo-spark-one" aria-hidden="true">✦</span>
  <span className="promo-spark promo-spark-two" aria-hidden="true">✧</span>
  <span className="promo-spark promo-spark-three" aria-hidden="true">✦</span>
  <span className="promo-gift" aria-hidden="true">🎁</span>
  <span className="promo-sale" aria-hidden="true">% OFF</span>
  <span className="promo-banner-copy"><strong>تخفيضات وعروض حصرية</strong><small>اكتشف تشكيلتنا واستفد من عروضنا المميزة</small></span>
  <span className="promo-scroll-hint"><span>هبط للأسفل واكتشف منتجاتنا</span><span className="promo-arrows" aria-hidden="true">↓ ↓</span></span>
  <span className="promo-glow" aria-hidden="true"/>
</a><section className="collection section-wrap" id="collection"><div className="featured-best-seller"><div className="featured-best-copy"><span className="eyebrow"><span className="eyebrow-line"/> COUP DE CŒUR LIO</span><h2>LES PLUS VENDUS</h2><p>الأكثر مبيعاً</p><span className="featured-best-note">اختيار زبائن LioShop</span></div>{productsLoading&&products.length===0?<div className="featured-best-loading">كنحمّلو المنتجات...</div>:(()=>{const best=products.find(p=>p.isBestSeller)||products[0];return best?<button type="button" className="featured-best-product" onClick={()=>openProduct(best.id)}><img src={best.image} alt={best.name} loading="lazy" decoding="async"/><span className="featured-best-info"><span className="featured-best-tag">BEST SELLER · الأكثر مبيعاً</span><strong>{best.name}</strong><b>{money(best.price)}</b><span className="featured-best-cta">شاهد المنتج <ArrowUpRight size={15}/></span></span></button>:<div className="featured-best-loading">لا توجد منتجات حالياً</div>})()}</div><div className="filters">{(['Tout','رجالي','نسائي','أطفال'] as Category[]).map(c=><button key={c} onClick={()=>setCategory(c)} className={category===c?'filter active':'filter'}>{c}</button>)}<span className="result-count">{visible.length} ARTICLES</span></div>
<div className="product-grid">{productsLoading&&products.length===0?<div className="empty-state">كنحمّلو المنتجات...</div>:productsError&&products.length===0?<div className="empty-state">{productsError}</div>:visible.map(p=><article className="product-card" key={p.id}><div className="product-image-wrap"><img src={p.image} alt={p.name} loading="lazy" decoding="async" onClick={()=>openProduct(p.id)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")openProduct(p.id)}}/>{p.label&&<span className="product-label">{p.label}</span>}<button className={`favorite ${favorites.includes(p.id)?'favorite-active':''}`} aria-label="Ajouter aux favoris" onClick={()=>setFavorites(f=>f.includes(p.id)?f.filter(x=>x!==p.id):[...f,p.id])}><Heart size={18} fill={favorites.includes(p.id)?'currentColor':'none'}/></button></div><div className="product-meta"><span>{p.category}</span><span className="product-stars">★★★★★</span></div><h3 onClick={()=>openProduct(p.id)} role="link" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")openProduct(p.id)}}>{p.name}</h3><div className="price-row"><b>{money(p.price)}</b>{p.oldPrice&&<del>{money(p.oldPrice)}</del>}</div></article>)}{!productsLoading&&!productsError&&visible.length===0&&<div className="empty-state">Aucun produit trouvé. Essayez une autre recherche.</div>}</div><button className="outline-button" onClick={()=>{setCategory('Tout');setSearch('')}}>VOIR TOUTE LA COLLECTION <ArrowUpRight size={16}/></button></section>
<section className="promise"><div className="promise-item"><span>01</span><div><b>Style pour tous</b><p>Des collections pour toute la famille.</p></div></div><div className="promise-item"><span>02</span><div><b>Prix accessibles</b><p>Le style qui respecte votre budget.</p></div></div><div className="promise-item"><span>03</span><div><b>Livraison au Maroc</b><p>Votre commande, où que vous soyez.</p></div></div></section>
<section className="newsletter"><div className="newsletter-mark"><Crown size={25}/></div><div><div className="eyebrow">REJOIGNEZ LE CLUB LIO</div><h2>Un peu plus de style<br/><em>dans votre boîte mail.</em></h2></div><form onSubmit={e=>{e.preventDefault();setNotice('Merci ! Vous êtes inscrit(e) à la newsletter.');window.setTimeout(()=>setNotice(''),2500)}}><label htmlFor="email">Recevez nos nouveautés et offres exclusives.</label><div className="email-field"><input id="email" type="email" placeholder="Votre adresse e-mail" required/><button type="submit" aria-label="S'inscrire"><ArrowUpRight size={20}/></button></div><small>En vous inscrivant, vous acceptez de recevoir nos actualités.</small></form></section></main>
<footer className="footer"><p>FASHION FOR EVERYONE.</p><div className="footer-links"><a href="#collection">Collection</a><a href="#collection">Livraison & retours</a><a href="#collection">Contact</a><a className="admin-entry" href="/admin" aria-label="Accéder à l’administration">Admin <ArrowUpRight size={13}/></a></div><span className="copyright">© 2026 LioShop. Tous droits réservés.</span><LanguageFooter language={language} onChange={setLanguage}/></footer>
{cartCount>0&&!cartOpen&&<button type="button" className="floating-cart" onClick={()=>setCartOpen(true)} aria-label={`فتح السلة، ${cartCount} منتجات`}><span className="floating-cart-icon"><ShoppingBag size={22}/><span className="floating-cart-count">{cartCount}</span></span><span className="floating-cart-copy"><strong>السلة ديالي</strong><small>{money(cartTotal)}</small></span><ArrowUpRight size={17} className="floating-cart-arrow"/></button>}{notice&&<div className="toast"><Sparkles size={16}/>{notice}</div>}{cartOpen&&<div className="drawer-backdrop" onClick={()=>setCartOpen(false)}><aside className="cart-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">VOTRE SÉLECTION</span><h2>Mon panier <span>({cartCount})</span></h2></div><button className="icon-button" onClick={()=>setCartOpen(false)} aria-label="Fermer le panier"><X size={22}/></button></div>{cartItems.length===0?<div className="cart-empty"><ShoppingBag size={35}/><h3>Votre panier est vide</h3><p>Ajoutez vos pièces préférées pour les retrouver ici.</p><button className="gold-button" onClick={()=>{setCartOpen(false);selectCategory('Tout')}}>DÉCOUVRIR LA COLLECTION</button></div>:<><div className="cart-lines"><style>{`.cart-color-dot{position:relative;display:inline-flex;align-items:center;justify-content:center}.cart-color-dot.selected{outline:3px solid #7c1428;outline-offset:3px;transform:scale(1.12)}.cart-color-dot.selected:after{content:"✓";display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:16px;font-weight:900;color:#fff;text-shadow:0 1px 3px #000,1px 0 2px #000,-1px 0 2px #000;pointer-events:none}.cart-color-dot{width:24px;height:24px;min-width:24px;border-radius:50%;padding:0;cursor:pointer;border:1px solid #cfcfcf}.cart-color-dot.selected{border:2px solid #7c1428;box-shadow:0 0 0 2px #fff,0 0 0 3px #7c1428}`}</style>{cartItems.map(p=><div className="cart-line" key={p.id}><img src={p.image} alt={p.name} loading="lazy" decoding="async"/><div className="cart-line-info"><b>{p.name}</b><span>{money(p.price)}</span>{p.sizes.length>0&&<div style={{display:"grid",gap:6,margin:"8px 0"}}><small style={{fontSize:12,color:"#777"}}>المقاس</small><div style={{display:"flex",flexWrap:"wrap",gap:7}}>{p.sizes.map((size,i)=><button type="button" key={size+i} onClick={()=>setCartSizes(current=>({...current,[p.id]:size}))} aria-pressed={(cartSizes[p.id]||p.sizes[0])===size} style={{minWidth:34,height:32,padding:"0 9px",border:(cartSizes[p.id]||p.sizes[0])===size?"2px solid #7c1428":"1px solid #d8d3ca",borderRadius:4,background:(cartSizes[p.id]||p.sizes[0])===size?"#7c1428":"#fff",color:(cartSizes[p.id]||p.sizes[0])===size?"#fff":"#282828",fontWeight:(cartSizes[p.id]||p.sizes[0])===size?700:400,cursor:"pointer"}}>{size}</button>)}</div></div>}{p.colors.length>0&&<div style={{display:"grid",gap:6,margin:"8px 0"}}><small style={{fontSize:12,color:"#777"}}>اللون</small><div style={{display:"flex",flexWrap:"wrap",gap:9}}>{p.colors.map((color,i)=><button type="button" key={color+i} title={color} aria-label={"اختيار اللون "+color} aria-pressed={(cartColors[p.id]||p.colors[0])===color} onClick={()=>setCartColors(current=>({...current,[p.id]:color}))} className={(cartColors[p.id]||p.colors[0])===color?"cart-color-dot selected":"cart-color-dot"} style={{backgroundColor:colorCss(color)}}/>)}</div></div>}<div className="quantity"><button onClick={()=>qty(p.id,-1)} aria-label="Diminuer"><Minus size={13}/></button><span>{cart[p.id]}</span><button onClick={()=>qty(p.id,1)} aria-label="Augmenter"><Plus size={13}/></button></div></div><button className="remove-item" onClick={()=>{setCart(c=>{const n={...c};delete n[p.id];return n});setCartSizes(s=>{const n={...s};delete n[p.id];return n});setCartColors(s=>{const n={...s};delete n[p.id];return n})}} aria-label="Supprimer"><Trash2 size={16}/></button></div>)}</div><div className="cart-bottom"><div className="subtotal"><span>Sous-total</span><b>{money(cartTotal)}</b></div><p>Les frais de livraison seront confirmés lors de la commande.</p><div className="whatsapp-checkout" style={{display:'grid',gap:10,marginTop:14}}>
{!checkoutOpen?<button type="button" className="gold-button checkout" onClick={()=>{if(cartItems.length===0){setNotice("السلة ديالك خاوية");return;}setCartOpen(false);setCheckoutOpen(true);window.scrollTo({top:0,behavior:"instant"});}}>تأكيد الطلب <ArrowUpRight size={17}/></button>:<>
<h3 style={{margin:'8px 0 2px'}}>معلومات التوصيل</h3>
<label style={{display:'grid',gap:5}}>الاسم الكامل<input value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="الاسم الكامل" autoComplete="name" required style={{padding:11,border:'1px solid #ddd',borderRadius:6,width:'100%',boxSizing:'border-box'}} /></label>
<label style={{display:'grid',gap:5}}>رقم الهاتف<input type="tel" value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="06XXXXXXXX" autoComplete="tel" required style={{padding:11,border:'1px solid #ddd',borderRadius:6,width:'100%',boxSizing:'border-box'}} /></label>
<label style={{display:'grid',gap:5}}>البريد الإلكتروني (اختياري)<input type="email" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="name@example.com" style={{padding:11,border:'1px solid #ddd',borderRadius:6,width:'100%',boxSizing:'border-box'}} /></label>
<label style={{display:'grid',gap:5}}>المدينة<input value={customerCity} onChange={e=>setCustomerCity(e.target.value)} placeholder="المدينة" autoComplete="address-level2" required style={{padding:11,border:'1px solid #ddd',borderRadius:6,width:'100%',boxSizing:'border-box'}} /></label>
<label style={{display:'grid',gap:5}}>العنوان بالتفصيل<textarea value={customerAddress} onChange={e=>setCustomerAddress(e.target.value)} placeholder="العنوان بالتفصيل" autoComplete="street-address" required rows={3} style={{padding:11,border:'1px solid #ddd',borderRadius:6,width:'100%',boxSizing:'border-box',resize:'vertical'}} /></label>
<button type="button" className="gold-button checkout" disabled={isSubmitting} onClick={orderWhatsApp} style={{background:'#25D366',color:'#fff'}}>{isSubmitting?'كنسجلو الطلب...':'🟢 إرسال الطلب عبر واتساب'} <ArrowUpRight size={17}/></button>
<button type="button" onClick={()=>setCheckoutOpen(false)} style={{background:'transparent',border:0,padding:8,cursor:'pointer'}}>رجوع للسلة</button>
</>}
</div></div></>}</aside></div>}</div>}
