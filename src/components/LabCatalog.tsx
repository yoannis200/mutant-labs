"use client";

import { useEffect, useState } from 'react';
import { getKleapDb } from '@/lib/kleap-db';
import { AddToCart } from '@/components/KleapCart';

type Product = { gallery_urls?: string[]; id: string; name: string; description: string; category: string; price: number; currency: string; image?: string; is_example?: boolean; units_sold: number; availability?: string; group_name?: string; pack_label?: string; pack_count?: number; stock?: number | null };
const money = (p: Product) => new Intl.NumberFormat('en-US', {style:'currency',currency:p.currency}).format(p.price);
const inStock = (p: Product) => Number(p.stock) > 0;
const groupKey = (p: Product) => p.group_name ? JSON.stringify([p.category, p.group_name]) : p.id;
const compact = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

function match(name: string, query: string) {
  const title = compact(name);
  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (title.includes(query)) return 2;
  if (query.length < 4) return Infinity;
  const limit = query.length < 8 ? 1 : query.length < 14 ? 2 : 3;
  let best = Infinity;
  for (const word of [title, ...name.toLowerCase().match(/[a-z0-9]+/g) ?? []]) {
    for (let n = Math.max(1, query.length - limit); n <= Math.min(word.length, query.length + limit); n++) {
      const part = word.slice(0, n);
      if ((part.match(/\d+/g) ?? []).join(',') !== (query.match(/\d+/g) ?? []).join(',')) continue;
      const d = Array.from({length: query.length + 1}, (_, i) => Array.from({length: n + 1}, (_, j) => i === 0 ? j : j === 0 ? i : 0));
      for (let i = 1; i <= query.length; i++) for (let j = 1; j <= n; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + Number(query[i - 1] !== part[j - 1]));
        if (i > 1 && j > 1 && query[i - 1] === part[j - 2] && query[i - 2] === part[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      if (d[query.length][n] <= limit) best = Math.min(best, 3 + d[query.length][n]);
    }
  }
  return best;
}

export default function LabCatalog({ detail = false, category, bestSellers = false, initialProducts, initialId = '' }: { detail?: boolean; category?: string; bestSellers?: boolean; initialProducts?: Product[]; initialId?: string }) {
  const [detailId, setDetailId] = useState(initialId);
  const [photo,setPhoto] = useState<{id:string; index:number}>();
  const [rows, setRows] = useState<Product[]>(() => {
    const products = initialProducts ?? [];
    if (!initialId) return products;
    const selected = products.find(p => String(p.id) === initialId);
    return selected ? products.filter(p => groupKey(p) === groupKey(selected)) : [];
  });
  const [sales, setSales] = useState<Map<string, number>>(new Map());
  const [featuredOrder, setFeaturedOrder] = useState(new Map<string, number>());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(() => rows.length ? '' : initialProducts ? (initialId ? 'Product not found.' : 'No products listed yet.') : 'Loading catalogue…');
  useEffect(() => {
    let cancelled = false;
    let activeRequest: AbortController | undefined;
    const load = async () => {
      const id = location.hash.slice(1) || new URLSearchParams(location.search).get('id') || initialId;
      setDetailId(id);
      if (!initialProducts) setStatus('Loading catalogue…');
      activeRequest?.abort();
      const controller = new AbortController();
      activeRequest = controller;
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
      let data: unknown;
      if (initialProducts) data = initialProducts;
      else try {
        const response = await fetch('/product?catalogue=1', { headers: { Accept: 'application/json' }, cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Catalogue unavailable');
        data = await response.json();
        if (!Array.isArray(data)) throw new Error('Invalid catalogue');
      } catch (error) {
        const db = getKleapDb();
        if (!db || controller.signal.aborted) throw error;
        const result = await db.from('products').select('*').order('id').abortSignal(controller.signal);
        if (result.error) throw result.error;
        data = result.data;
      }
      if (cancelled || activeRequest !== controller) return;
      const products = ((data ?? []) as Product[]).filter(p => !p.is_example).map(p => ({...p, stock: p.stock == null ? 0 : Number(p.stock)}));
      const selected = detail && id ? products.find(p => String(p.id) === id) : undefined;
      const visible = detail && id ? selected ? products.filter(p => groupKey(p) === groupKey(selected)) : [] : category ? products.filter(p => p.category.toLowerCase().trim() === category.toLowerCase()) : products;
      if (bestSellers) setFeaturedOrder(new Map([...new Set(visible.map(groupKey))].map(key => [key, Math.random()])));
      setRows(visible);
      setStatus(visible.length ? '' : detail && id ? 'Product not found.' : bestSellers ? 'No best sellers yet.' : 'No products listed yet.');
      const db = getKleapDb();
      if (db && !bestSellers) void Promise.resolve(db.rpc('available_product_packs', {})).then(({data}) => {
        if (cancelled || activeRequest !== controller || !Array.isArray(data)) return;
        const availability = new Map((data as {product_id: string; available_packs: number}[]).map(row => [String(row.product_id), Number(row.available_packs)]));
        setRows(current => current.map(p => ({...p, stock: availability.get(String(p.id)) ?? p.stock})));
      }).catch(() => {});
      if (db && bestSellers) void Promise.resolve(db.rpc('verified_product_sales', {})).then(({data}) => {
        if (!cancelled && Array.isArray(data)) setSales(new Map((data as {product_id: string; quantity: number}[]).map(row => [String(row.product_id), Number(row.quantity)])));
      }).catch(() => {});
      } catch {
        if (!cancelled && activeRequest === controller) setStatus('The catalogue could not load. Please try again shortly.');
      } finally {
        clearTimeout(timeout);
      }
    };
    const refresh = () => void load();
    refresh();
    if (detail) window.addEventListener('hashchange', refresh);
    return () => {
      cancelled = true;
      activeRequest?.abort();
      window.removeEventListener('hashchange', refresh);
    };
  }, [detail, category, bestSellers, initialProducts, initialId]);
  const isDetail = detail && !!detailId;
  const groups = new Map<string, Product[]>();
  for (const row of rows) {
    const key = groupKey(row);
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  for (const group of groups.values()) group.sort((a,b) => (a.pack_count ?? 0) - (b.pack_count ?? 0));
  const term = detail ? '' : compact(search).slice(0, 100);
  const grouped = [...groups.values()];
  const sold = (group: Product[]) => group.reduce((sum, p) => sum + (sales.get(p.id) ?? 0), 0);
  const ranked = bestSellers ? grouped.filter(group => sold(group) > 0).sort((a,b) => sold(b) - sold(a)) : [];
  const featured = bestSellers && !status && !ranked.length;
  const picks = featured ? grouped.filter(([p]) => ['injectables', 'topicals'].includes(p.category.trim().toLowerCase())).sort((a,b) => (featuredOrder.get(groupKey(a[0])) ?? 0) - (featuredOrder.get(groupKey(b[0])) ?? 0)) : [];
  const results = term ? grouped.map(group => ({group, score: Math.min(...group.flatMap(p => [match(p.name, term), match(p.group_name || p.name, term)]))})).filter(x => Number.isFinite(x.score)).sort((a,b) => a.score - b.score).map(x => x.group) : bestSellers ? (featured ? picks : ranked).slice(0, 9) : grouped;
  const message = term && (status === 'No best sellers yet.' || status === 'No products listed yet.') ? 'No products are available to search here yet.' : status || (!results.length ? term ? 'No matching products. Try a shorter name or check the spelling.' : 'No best sellers yet.' : '');
  return <div>
  {!detail && <div className="mb-6 max-w-lg"><label htmlFor="catalogue-search" className="mb-2 block text-sm font-bold">{category ? `Search ${category}` : 'Search all products'}</label><input id="catalogue-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Enter a product name" maxLength={100} className="w-full rounded-md border border-border bg-background px-4 py-3 text-foreground focus-visible:outline-2 focus-visible:outline-primary" />{term && !status && <p role="status" className="mt-2 text-sm text-muted-foreground">{results.length} {results.length === 1 ? 'match' : 'matches'}</p>}</div>}
  {bestSellers && <h2 className="mb-4 border-t border-border pt-5 text-2xl font-semibold tracking-tight">{term ? 'Search results' : featured && picks.length ? 'Featured Picks' : 'Best Sellers'}</h2>}
  {detail && message && <h1 className="my-6 text-4xl font-black">{isDetail?'Product details':'Catalogue'}</h1>}
  {message ? <p role="status" className="border border-border bg-background p-6 text-muted-foreground">{message}</p> : <div className={isDetail ? '' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>{results.map(group => { const p = isDetail ? group.find(option => String(option.id) === detailId) ?? group[0] : group[0]; const title = p.group_name || p.name; const href = '/product?id=' + encodeURIComponent(p.id); const images = [...new Set([group[0].image || p.image, ...(group[0].gallery_urls ?? [])].filter((url):url is string=>!!url))]; const index = photo?.id===p.id && photo.index<images.length ? photo.index : 0; return <article key={p.id} id={'item-' + p.id} className={'overflow-hidden border border-border bg-background ' + (isDetail ? 'mt-6 grid gap-2 rounded-2xl md:grid-cols-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200' : 'group flex flex-col rounded-xl motion-safe:transition-shadow motion-safe:duration-200 hover:shadow-lg')}>
    {isDetail && images.length ? <div className="min-w-0 self-start p-4 sm:p-6"><div className="grid aspect-square place-items-center overflow-hidden rounded-xl border border-border bg-card"><img key={images[index]} src={images[index]} alt={`${title} — image ${index+1} of ${images.length}`} className="h-full min-h-0 w-full object-contain p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200" /></div>{images.length>1&&<div aria-label="Product gallery" className="mt-3 flex flex-wrap gap-2">{images.map((url,i)=><button type="button" key={url} aria-label={`Show image ${i+1}`} aria-pressed={i===index} onClick={()=>setPhoto({id:p.id,index:i})} className="h-14 w-14 rounded-lg border border-border bg-card p-1 hover:border-primary aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"><img src={url} alt="" className="h-full w-full object-contain" loading="lazy" /></button>)}</div>}</div> : p.image ? <a href={href} aria-label={`View ${title}`} className="grid aspect-[4/3] w-full min-w-0 grid-rows-[minmax(0,1fr)] place-items-center self-start overflow-hidden bg-card"><img src={p.image} alt={p.name} className="h-full min-h-0 w-full min-w-0 object-contain object-center p-3 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-within:scale-105 sm:p-4" loading="lazy" /></a> : <div aria-hidden="true" className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-muted to-card font-mono text-xs font-bold uppercase tracking-[.2em] text-primary">{p.category}</div>}
    <div className={'flex min-w-0 flex-1 flex-col gap-3 p-5 '+(isDetail?'sm:p-8':'')}><p className="font-mono text-xs uppercase tracking-widest text-primary">{p.category}{p.is_example ? ' / Example' : ''}</p>{isDetail ? <h1 className="break-words text-3xl font-black tracking-tight sm:text-4xl">{title}</h1> : <><h2 className="text-2xl font-black"><a className="hover:underline" href={href}>{title}</a></h2><p className="line-clamp-3 text-sm text-muted-foreground">{p.description}</p></>}{group.length > 1 && (isDetail ? <div><label htmlFor="pack-option" className="mb-2 block text-sm font-bold">Buying option</label><select id="pack-option" className="w-full rounded-md border border-border bg-background px-3 py-2" value={p.id} onChange={event => { location.hash = event.target.value; }} >{group.map(option => <option key={option.id} value={option.id}>{option.pack_label} — {money(option)}{!inStock(option) ? ' · Out of stock' : ''}</option>)}</select></div> : <a href={href} className="mt-auto self-start rounded-md border border-border px-4 py-2 text-sm font-bold hover:border-primary">View buying options</a>)}{!isDetail && group.length > 1 && !group.some(inStock) && <p className="text-sm font-semibold text-muted-foreground">Out of stock</p>}{(group.length === 1 || isDetail) && <><p className="mt-auto font-mono font-bold" id="selected-price">{money(p)}</p>{!inStock(p) ? <p className="text-sm font-semibold text-muted-foreground">Out of stock</p> : <>{p.availability === 'preorder' && <p className="text-sm font-semibold text-primary">Pre-order</p>}<AddToCart lang="en" id={p.id} name={p.name} price={p.price} currency={p.currency} image={p.image ?? undefined} href={href} cartHref="/cart" /></>}</>}{isDetail&&<section className="mt-3 space-y-3 border-t border-border pt-5"><h2 className="text-lg font-bold">Description</h2>{(group[0].description||p.description||'No description available.').trim().split(/\n\s*\n/).map((block,i)=><div key={i} className="space-y-1 break-words text-sm leading-relaxed text-muted-foreground">{block.split(/\r?\n/).map((line,j)=>/^#{1,3}\s/.test(line)?<h3 key={j} className="pt-2 font-semibold text-foreground">{line.replace(/^#+\s+/,'')}</h3>:/^[-*]\s/.test(line)?<p key={j} className="pl-3">• {line.slice(2)}</p>:<p key={j}>{line}</p>)}</div>)}</section>}</div>
  </article>; })}</div>}</div>;
}