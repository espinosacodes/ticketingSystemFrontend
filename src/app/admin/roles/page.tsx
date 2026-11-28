'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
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
  type DataTableColumn,
} from '@/components/ui';
import type { Role } from '@/interfaces';
import { parseApiError } from '@/lib';
import { rolesService } from '@/services';
import { useUiStore } from '@/store';

const PAGE_SIZE = 8;
const SYSTEM_ROLES = new Set(['admin', 'counter', 'customer']);

export default function AdminRolesPage() {
  const successToast = useUiStore((s) => s.success);
  const errorToast = useUiStore((s) => s.error);

  const [roles, setRoles] = useState<Role[]>([]);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingRole, setDeletingRole] = useState<Role | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await rolesService.findAll({ limit: 100, offset: 0 });
        if (!cancelled) {
          setRoles(data);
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
  }, [refreshTick]);

  const openCreateModal = () => {
    setEditingRole(null);
    setName('');
    setNameError(null);
    setFormServerError(null);
    setModalOpen(true);
  };

  const openEditModal = (role: Role) => {
    setEditingRole(role);
    setName(role.name);
    setNameError(null);
    setFormServerError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormServerError(null);
    const trimmed = name.trim().toLowerCase();
    if (!trimmed) {
      setNameError('El nombre del rol es obligatorio.');
      return;
    }

    setNameError(null);
    setIsSaving(true);
    try {
      if (editingRole) {
        await rolesService.update(editingRole.id, { name: trimmed });
        successToast(`Rol actualizado a "${trimmed}".`);
      } else {
        await rolesService.create({ name: trimmed });
        successToast(`Rol "${trimmed}" creado.`);
      }
      setModalOpen(false);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setFormServerError(parseApiError(err).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRole) return;
    setIsDeleting(true);
    try {
      await rolesService.remove(deletingRole.id);
      successToast(`Rol "${deletingRole.name}" eliminado.`);
      setDeletingRole(null);
      setIsLoading(true);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      errorToast(parseApiError(err).message, 'No se pudo eliminar el rol');
      setDeletingRole(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const paginated = roles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<Role>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (r) => <span className="font-mono text-xs text-[var(--text-muted)]">#{r.id}</span>,
    },
    {
      key: 'name',
      header: 'Nombre del rol',
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[var(--text-primary)]">{r.name}</span>
          {SYSTEM_ROLES.has(r.name) && <Badge variant="gold">Base</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Acciones',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openEditModal(r)}
            leftIcon={<FiEdit2 className="h-3.5 w-3.5" />}
          >
            Renombrar
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={SYSTEM_ROLES.has(r.name)}
            title={
              SYSTEM_ROLES.has(r.name)
                ? 'Los roles base del sistema no deben eliminarse'
                : undefined
            }
            onClick={() => setDeletingRole(r)}
            leftIcon={<FiTrash2 className="h-3.5 w-3.5" />}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles del sistema"
        subtitle="Administra el catálogo de roles disponibles para asignar a los usuarios."
        actions={
          <Button onClick={openCreateModal} leftIcon={<FiPlus className="h-4 w-4" />}>
            Nuevo rol
          </Button>
        }
      />

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError(null)} />}

      <DataTable
        columns={columns}
        data={paginated}
        getRowKey={(r) => String(r.id)}
        isLoading={isLoading}
        emptyTitle="Sin roles registrados"
        emptyDescription="Crea un rol para comenzar."
      />

      <Pagination
        currentPage={page}
        totalItems={roles.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => !isSaving && setModalOpen(false)}
        title={editingRole ? `Renombrar rol #${editingRole.id}` : 'Nuevo rol'}
        size="sm"
        closeOnBackdrop={!isSaving}
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {formServerError && (
            <AlertBanner
              variant="error"
              message={formServerError}
              onDismiss={() => setFormServerError(null)}
            />
          )}

          <Input
            label="Nombre del rol"
            placeholder="ej. supervisor"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={nameError}
            required
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isSaving}
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={isSaving}>
              {editingRole ? 'Guardar' : 'Crear rol'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingRole)}
        onClose={() => setDeletingRole(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Eliminar rol"
        message={`¿Seguro que deseas eliminar el rol "${deletingRole?.name}"? Solo pueden eliminarse roles sin usuarios asignados.`}
        confirmLabel="Eliminar"
        isLoading={isDeleting}
      />
    </div>
  );
}
