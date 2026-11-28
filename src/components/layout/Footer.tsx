export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} CineReserva — Sistema de Reservas de Salas de Cine.</p>
        <p>Computación en Internet III · Universidad Icesi</p>
      </div>
    </footer>
  );
}
