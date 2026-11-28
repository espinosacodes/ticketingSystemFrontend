'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FiPower, FiShield, FiUserPlus } from 'react-icons/fi';
import { PageHeader } from '@/components/layout';
import {
  AlertBanner,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  Modal,
  Pagination,
  PasswordInput,
  Select,
  type DataTableColumn,
} from '@/components/ui';
import type { Role, User } from '@/interfaces';
import { parseApiError, validateEmail, validateFullName, validatePassword } from '@/lib';
import { rolesService, usersService } from '@/services';
import { useAuthStore, useUiStore } from '@/store';

const PAGE_SIZE = 8;

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Create user modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoles, setNewRoles] = useState<string[]>(['counter']);
  const [createErrors, setCreateErrors] = useState<Record<string, string | undefined>>({});
  const [createServerError, setCreateServerError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Assign roles modal (RF2)
  const [roleModalUser, setRoleModalUser] = useState<User | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [rolesServerError, setRolesServerError] = useState<string | null>(null);
  const [isSavingRoles, setIsSavingRoles] = useState(false);

  // Toggle status dialog
  const [statusUser, setStatusUser] = useState<User | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  useEffect(() => {
    let cancelled = false;
    rolesService
      .findAll({ limit: 50, offset: 0 })
      .then((data) => {
        if (!cancelled) setRoles(data);
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await usersService.findAll({
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
          role: roleFilter || undefined,
        });
        if (!cancelled) {
          setUsers(res.data);
          setTotal(res.total);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(parseApiError(err).message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [page, roleFilter, refreshTick]);

  const toggleInList = (list: string[], value: string): string[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setCreateServerError(null);

    const errors: Record<string, string | undefined> = {
      fullName: validateFullName(newFullName) ?? undefined,
      email: validateEmail(newEmail) ?? undefined,
      password: validatePassword(newPassword) ?? undefined,
      roles: newRoles.length === 0 ? 'Selecciona al menos un rol.' : undefined,
    };

    if (Object.values(errors).some(Boolean)) {
      setCreateErrors(errors);
      return;
    }

    setCreateErrors({});
    setIsCreating(true);
    try {
      await usersService.create({
        fullName: newFullName.trim(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
        roles: newRoles,
      });
      successToast(`Usuario ${newEmail.trim()} creado exitosamente.`);
      setCreateOpen(false);
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      setNewRoles(['counter']);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setCreateServerError(parseApiError(err).message);
    } finally {
      setIsCreating(false);
    }
  };

  const openRoleModal = (user: User) => {
    setRoleModalUser(user);
    setSelectedRoles((user.roles ?? []).map((r) => r.name));
    setRolesServerError(null);
  };

  const handleSaveRoles = async (e: FormEvent) => {
    e.preventDefault();
    if (!roleModalUser) return;
    if (selectedRoles.length === 0) {
      setRolesServerError('Un usuario debe tener al menos un rol asignado.');
      return;
    }

    setRolesServerError(null);
    setIsSavingRoles(true);
    try {
      await usersService.assignRoles(roleModalUser.id, { roles: selectedRoles });
      successToast(`Roles actualizados para ${roleModalUser.email}.`);
      setRoleModalUser(null);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setRolesServerError(parseApiError(err).message);
    } finally {
      setIsSavingRoles(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusUser) return;
    setIsTogglingStatus(true);
    try {
      await usersService.setStatus(statusUser.id, { isActive: !statusUser.isActive });
      successToast(
        `Usuario ${statusUser.email} ${statusUser.isActive ? 'desactivado' : 'activado'}.`,
      );
      setStatusUser(null);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      errorToast(parseApiError(err).message);
      setStatusUser(null);
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const columns: DataTableColumn<User>[] = [
    {
      key: 'user',
      header: 'Usuario',
      render: (u) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{u.fullName || '—'}</p>
          <p className="text-xs text-[var(--text-muted)]">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (u) => (
        <div className="flex flex-wrap gap-1">
          {(u.roles ?? []).map((r) => (
            <Badge
              key={r.id}
              variant={r.name === 'admin' ? 'brand' : r.name === 'counter' ? 'gold' : 'info'}
            >
              {r.name}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: '2fa',
      header: '2FA',
      render: (u) => (
        <Badge variant={u.isTwoFactorEnabled ? 'success' : 'muted'}>
          {u.isTwoFactorEnabled ? 'Activo' : 'Off'}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (u) => (
        <Badge variant={u.isActive ? 'success' : 'danger'} dot>
          {u.isActive ? 'Activo' : 'Inactivo'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        return (
          <div className="inline-flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openRoleModal(u)}
              leftIcon={<FiShield className="h-3.5 w-3.5" />}
            >
              Roles
            </Button>
            <Button
              variant={u.isActive ? 'danger' : 'gold'}
              size="sm"
              disabled={isSelf}
              title={isSelf ? 'No puedes desactivar tu propia cuenta' : undefined}
              onClick={() => setStatusUser(u)}
              leftIcon={<FiPower className="h-3.5 w-3.5" />}
            >
              {u.isActive ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
        );
      },
    },
  ];

  const availableRoleNames =
    roles.length > 0 ? roles.map((r) => r.name) : ['admin', 'counter', 'customer'];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de usuarios y asignación de roles (RF2)"
        subtitle="Crea cuentas de personal, asigna roles de acceso y controla el estado de cada cuenta."
        actions={
          <Button onClick={() => setCreateOpen(true)} leftIcon={<FiUserPlus className="h-4 w-4" />}>
            Crear usuario
          </Button>
        }
      />

      <div className="max-w-xs">
        <Select
          label="Filtrar por rol"
          placeholder="Todos los roles"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
            setIsLoading(true);
          }}
          options={availableRoleNames.map((name) => ({ value: name, label: name }))}
        />
      </div>

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={columns}
        data={users}
        getRowKey={(u) => u.id}
        isLoading={isLoading}
        emptyTitle="No se encontraron usuarios"
        emptyDescription="Prueba cambiando el filtro de rol o crea un nuevo usuario."
      />

      <Pagination
        currentPage={page}
        totalItems={total}
        pageSize={PAGE_SIZE}
        onPageChange={(nextPage) => {
          setPage(nextPage);
          setIsLoading(true);
        }}
      />

      {/* Create User Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => !isCreating && setCreateOpen(false)}
        title="Crear usuario (staff / cliente)"
        size="md"
        closeOnBackdrop={!isCreating}
      >
        <form onSubmit={handleCreateUser} className="space-y-4" noValidate>
          {createServerError && (
            <AlertBanner
              variant="error"
              message={createServerError}
              onDismiss={() => setCreateServerError(null)}
            />
          )}

          <Input
            label="Nombre completo"
            value={newFullName}
            onChange={(e) => setNewFullName(e.target.value)}
            error={createErrors.fullName}
            required
          />
          <Input
            label="Correo electrónico"
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            error={createErrors.email}
            required
          />
          <PasswordInput
            label="Contraseña inicial"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={createErrors.password}
            helperText="Mínimo 8 caracteres, mayúscula, minúscula y número."
            required
          />

          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--text-primary)]">Roles asignados</p>
            <div className="flex flex-wrap gap-2">
              {availableRoleNames.map((roleName) => {
                const checked = newRoles.includes(roleName);
                return (
                  <label
                    key={roleName}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      checked
                        ? 'border-rose-500 bg-rose-500/15 text-rose-200'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setNewRoles((prev) => toggleInList(prev, roleName))}
                      className="accent-rose-500"
                    />
                    {roleName}
                  </label>
                );
              })}
            </div>
            {createErrors.roles && <p className="text-xs text-rose-400">{createErrors.roles}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isCreating}
              onClick={() => setCreateOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={isCreating}>
              Crear usuario
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Roles Modal */}
      <Modal
        isOpen={Boolean(roleModalUser)}
        onClose={() => !isSavingRoles && setRoleModalUser(null)}
        title={`Asignar roles — ${roleModalUser?.fullName || roleModalUser?.email}`}
        description="Los cambios de rol aplican de inmediato en la siguiente petición del usuario."
        size="sm"
        closeOnBackdrop={!isSavingRoles}
      >
        <form onSubmit={handleSaveRoles} className="space-y-4">
          {rolesServerError && (
            <AlertBanner
              variant="error"
              message={rolesServerError}
              onDismiss={() => setRolesServerError(null)}
            />
          )}

          <div className="space-y-2">
            {availableRoleNames.map((roleName) => {
              const checked = selectedRoles.includes(roleName);
              return (
                <label
                  key={roleName}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                    checked
                      ? 'border-rose-500 bg-rose-500/15 text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span className="font-medium capitalize">{roleName}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => setSelectedRoles((prev) => toggleInList(prev, roleName))}
                    className="h-4 w-4 accent-rose-500"
                  />
                </label>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isSavingRoles}
              onClick={() => setRoleModalUser(null)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSavingRoles}>
              Guardar roles
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusUser)}
        onClose={() => setStatusUser(null)}
        onConfirm={() => void handleConfirmToggleStatus()}
        title={statusUser?.isActive ? 'Desactivar cuenta' : 'Activar cuenta'}
        message={
          statusUser?.isActive
            ? `¿Seguro que deseas desactivar la cuenta de ${statusUser.email}? El usuario perderá acceso inmediato.`
            : `¿Deseas reactivar la cuenta de ${statusUser?.email}?`
        }
        confirmLabel={statusUser?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusUser?.isActive ? 'danger' : 'gold'}
        isLoading={isTogglingStatus}
      />
    </div>
  );
}
