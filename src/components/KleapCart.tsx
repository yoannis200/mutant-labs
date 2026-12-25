import { useEffect, useState } from 'react';

export type CartLine = { id: string; name: string; price: number; currency: string; image?: string; quantity: number };
const STORAGE_KEY = 'mutant-labs-cart-v1';
const readCart = (): CartLine[] => {
  if (typeof window === 'undefined') return [];
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
};
const writeCart = (lines: CartLine[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event('mutant-cart-update'));
};
export function useCart() {
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => { const update = () => setLines(readCart()); update(); window.addEventListener('mutant-cart-update', update); window.addEventListener('storage', update); return () => { window.removeEventListener('mutant-cart-update', update); window.removeEventListener('storage', update); }; }, []);
  return { lines, total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0) };
}
export function AddToCart(props: { id: string; name: string; price: number; currency: string; image?: string; className?: string; href?: string; cartHref?: string }) {
  const [added, setAdded] = useState(false);
  return <button type="button" className={props.className || 'rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:opacity-90'} onClick={() => {
    const lines = readCart(); const existing = lines.find(line => line.id === props.id);
    writeCart(existing ? lines.map(line => line.id === props.id ? { ...line, quantity: line.quantity + 1 } : line) : [...lines, { id: props.id, name: props.name, price: props.price, currency: props.currency, image: props.image, quantity: 1 }]);
    setAdded(true); window.setTimeout(() => setAdded(false), 1800);
  }}>{added ? 'Added to cart' : 'Add to cart'}</button>;
}
export function CartLink(props: { href?: string; className?: string; lang?: string }) {
  const { lines } = useCart(); const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  return <a href={props.href || '/cart'} className={props.className}>Cart ({count})</a>;
}
export type KleapCartProps = { lang?: string; shopHref?: string; note?: string; labels?: Record<string, string>; fields?: { name: string; label: string; type?: string; required?: boolean; value?: string }[]; deliveryFee?: number };
export function KleapCart(props: KleapCartProps) {
  const { lines, total } = useCart();
  const [notice, setNotice] = useState('');
  const currency = lines[0]?.currency || 'USD';
  const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
  return <section className="space-y-5 rounded-xl border border-border bg-card p-5">
    <h2 className="text-xl font-bold">Order summary</h2>
    {!lines.length ? <p className="text-sm text-muted-foreground">Your cart is empty. <a className="underline" href={props.shopHref || '/'}>Browse the catalogue</a>.</p> : <>
      <ul className="divide-y divide-border">{lines.map(line => <li key={line.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-semibold">{line.name}</p><p className="text-sm text-muted-foreground">{money(line.price)} each</p></div><label className="text-sm">Qty <input aria-label={`Quantity for ${line.name}`} type="number" min="1" max="99" value={line.quantity} className="ml-1 w-16 rounded border border-border bg-background p-1" onChange={event => { const quantity = Math.max(1, Math.min(99, Number(event.target.value) || 1)); writeCart(readCart().map(item => item.id === line.id ? { ...item, quantity } : item)); }} /></label><button type="button" className="text-sm underline" onClick={() => writeCart(readCart().filter(item => item.id !== line.id))}>Remove</button></li>)}</ul>
      <p className="border-t border-border pt-3 text-right font-bold">Subtotal: {money(total + (props.deliveryFee || 0))}</p>
      <p className="text-sm text-muted-foreground">{props.note || 'Your cart is saved in this browser.'}</p>
      <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">Online order submission is not connected in this exported copy. The original Kleap order backend was not included in the download.</p>
      <button type="button" className="rounded-md border border-border px-4 py-2 text-sm font-semibold" onClick={() => { writeCart([]); setNotice('Cart cleared.'); }}>Clear cart</button>
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </>}
  </section>;
}
