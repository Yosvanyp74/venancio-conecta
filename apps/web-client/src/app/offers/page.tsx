import { redirect } from 'next/navigation';

export default function OffersPage() {
  redirect('/shopping?onSale=1');
}
