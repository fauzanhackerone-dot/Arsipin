import React, { useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import { Layout } from '../components/Layout';
import { UserModal } from '../components/Modals';
import { RoleBadge, UserStatusBadge } from '../components/StatusText';
import { useArsipin } from '../context/ArsipinContext';
import { UserAccount } from '../types/arsipin';
import { getInitials } from '../utils/formatters';

export const PenggunaPage: React.FC = () => {
  const { state } = useArsipin();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  return (
    <Layout
      headerLeft={
        <span className="text-sm font-semibold text-on-surface whitespace-nowrap">
          Manajemen Pengguna &amp; RBAC
        </span>
      }
      headerRight={
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary-navy text-sm font-medium whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Pengguna</span>
        </button>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            Pengguna &amp; Hak Akses
          </h1>
          <p className="text-sm text-text-secondary">
            Atur peran Super Admin, Administrator, Staff, dan Viewer beserta status akun pengguna.
          </p>
        </section>

        <section className="bg-surface border border-border rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-subtle border-b border-border">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Nama &amp; Email
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Divisi
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Peran (Role)
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Status Akun
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-xs font-medium text-on-surface-subtle uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.users.map((user) => (
                  <tr key={user.id} className="hover:bg-background transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary-navy text-on-primary-navy text-xs font-semibold shrink-0">
                          {getInitials(user.name)}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-on-surface">{user.name}</p>
                          <p className="text-xs text-text-secondary">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">
                      {user.division}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <UserStatusBadge status={user.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingUser(user)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-border text-xs font-medium text-on-surface hover:bg-surface-subtle"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showAddModal && <UserModal onClose={() => setShowAddModal(false)} />}
      {editingUser && (
        <UserModal initial={editingUser} onClose={() => setEditingUser(null)} />
      )}
    </Layout>
  );
};
