import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlertBanner, Button, Pagination } from '@/components/ui';
import { RoleGate } from '@/components/layout';
import { SeatMapGrid } from '@/components/domain/cinema';
import type { ShowtimeSeat } from '@/interfaces';

describe('Reusable UI Components', () => {
  it('renders Button loading state and disables clicks', async () => {
    const onClick = vi.fn();
    render(
      <Button isLoading onClick={onClick}>
        Guardar
      </Button>,
    );
    const btn = screen.getByRole('button', { name: /guardar/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders AlertBanner with multiple validation messages', () => {
    render(<AlertBanner variant="error" message={['Campo 1 requerido', 'Campo 2 inválido']} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Campo 1 requerido')).toBeInTheDocument();
    expect(screen.getByText('Campo 2 inválido')).toBeInTheDocument();
  });

  it('navigates pages in Pagination', async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination currentPage={1} totalItems={25} pageSize={10} onPageChange={onPageChange} />,
    );
    expect(screen.getByText(/mostrando/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /página siguiente/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('enforces RBAC visibility in RoleGate', () => {
    const { rerender } = render(
      <RoleGate userRoles={['customer']} allowedRoles={['admin']} fallback={<span>Sin acceso</span>}>
        <span>Panel Admin</span>
      </RoleGate>,
    );
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument();
    expect(screen.getByText('Sin acceso')).toBeInTheDocument();

    rerender(
      <RoleGate userRoles={['admin']} allowedRoles={['admin']} fallback={<span>Sin acceso</span>}>
        <span>Panel Admin</span>
      </RoleGate>,
    );
    expect(screen.getByText('Panel Admin')).toBeInTheDocument();
  });

  it('allows clicking AVAILABLE seats in SeatMapGrid and blocks OCCUPIED seats', async () => {
    const onToggleSeat = vi.fn();
    const seats: ShowtimeSeat[] = [
      { id: 's1', row: 1, column: 1, type: 'NORMAL', status: 'AVAILABLE' },
      { id: 's2', row: 1, column: 2, type: 'VIP', status: 'OCCUPIED' },
    ];

    render(
      <SeatMapGrid seats={seats} selectedSeatIds={[]} onToggleSeat={onToggleSeat} />,
    );

    const availableBtn = screen.getByRole('button', { name: /asiento A1/i });
    const occupiedBtn = screen.getByRole('button', { name: /asiento A2/i });

    expect(occupiedBtn).toBeDisabled();
    await userEvent.click(availableBtn);
    expect(onToggleSeat).toHaveBeenCalledWith(seats[0]);
  });
});
