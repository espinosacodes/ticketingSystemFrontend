import type { Metadata } from 'next';
import { RegisterForm } from '@/components/domain/auth';

export const metadata: Metadata = {
  title: 'Registro',
};

export default function RegisterPage() {
  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-8">
      <RegisterForm />
    </div>
  );
}
