import { redirect } from 'next/navigation';

// Spending now lives on the Customers page.
export default function CustomerSpendingPage() {
  redirect('/customers');
}
