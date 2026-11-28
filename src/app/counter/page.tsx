import { redirect } from 'next/navigation';

export default function CounterIndexPage() {
  redirect('/counter/check-in');
}
