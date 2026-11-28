import type { Metadata } from 'next';
import { AppProviders } from '@/components/layout';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'CineReserva — Sistema de Reservas de Cine',
    template: '%s | CineReserva',
  },
  description:
    'Plataforma de cartelera, reserva de asientos en tiempo real, boletas digitales y gestión operativa de salas de cine.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="font-sans antialiased bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
