"use client";

import { useEffect, useState } from 'react';
import { KleapCart, useCart, type KleapCartProps } from '@/components/KleapCart';

export default function CartShipping(props: KleapCartProps) {
  const { total, lines } = useCart();
  const [shipping, setShipping] = useState({ fee: 0, packaging: false });
  useEffect(() => {
    const update = (event: Event) => setShipping((event as CustomEvent<typeof shipping>).detail);
    document.addEventListener('cart-shipping-change', update);
    return () => document.removeEventListener('cart-shipping-change', update);
  }, []);
  const fee = shipping.fee + (shipping.packaging ? 15 : 0);
  const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: lines[0]?.currency || 'USD' }).format(total + fee);
  useEffect(() => {
    const output = document.querySelector('#shipping-total');
    if (output) output.textContent = shipping.fee ? formatted : 'Please select a shipping method.';
  }, [formatted, shipping.fee]);
  return <KleapCart {...props} deliveryFee={fee} fields={[...(props.fields ?? []), { name: 'review_cart_lines', label: 'Order items', type: 'hidden', value: JSON.stringify(lines.map(({ id, quantity }) => ({ id, quantity }))) }]} />;
}
