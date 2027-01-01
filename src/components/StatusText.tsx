import React from 'react';
import {
  ArchiveStatus,
  AuditAction,
  DispositionPriority,
  DispositionStatus,
  UserRole,
  UserStatus,
} from '../types/arsipin';

export const StatusBadge: React.FC<{ status: ArchiveStatus }> = ({ status }) => {
  const map: Record<ArchiveStatus, { bg: string; text: string; dot: string }> = {
    Baru: { bg: 'bg-primary-container', text: 'text-on-primary-container', dot: 'bg-primary' },
    Final: { bg: 'bg-primary-container', text: 'text-on-primary-container', dot: 'bg-primary' },
    Diproses: { bg: 'bg-warning-container', text: 'text-on-warning-container', dot: 'bg-warning' },
    Draft: { bg: 'bg-warning-container', text: 'text-on-warning-container', dot: 'bg-warning' },
    Selesai: { bg: 'bg-success-container', text: 'text-on-success-container', dot: 'bg-success' },
    Terkirim: { bg: 'bg-success-container', text: 'text-on-success-container', dot: 'bg-success' },
    Diarsipkan: {
      bg: 'bg-surface-subtle',
      text: 'text-on-surface-subtle',
      dot: 'bg-text-secondary',
    },
  };
  const s = map[status] || map.Diarsipkan;
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${s.bg} ${s.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: DispositionPriority }> = ({ priority }) => {
  const map: Record<DispositionPriority, string> = {
    Tinggi: 'bg-danger-container text-on-danger-container',
    Normal: 'bg-primary-container text-on-primary-container',
    Rendah: 'bg-surface-subtle text-on-surface-subtle',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${map[priority]}`}
    >
      {priority}
    </span>
  );
};

export const DispositionStatusBadge: React.FC<{ status: DispositionStatus }> = ({ status }) => {
  const map: Record<DispositionStatus, string> = {
    Menunggu: 'bg-surface-subtle text-on-surface-subtle',
    Diproses: 'bg-warning-container text-on-warning-container',
    Selesai: 'bg-success-container text-on-success-container',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${map[status]}`}
    >
      {status}
    </span>
  );
};

export const AuditActionBadge: React.FC<{ action: AuditAction }> = ({ action }) => {
  let cls = 'bg-surface-subtle text-on-surface-subtle';
  if (action === 'UPLOAD_FILE' || action === 'CREATE_ARCHIVE' || action === 'CREATE_DISPOSITION' || action === 'CREATE_FOLDER' || action === 'CREATE_CATEGORY' || action === 'CREATE_USER') {
    cls = 'bg-primary-container text-on-primary-container';
  } else if (action === 'UPDATE_ARCHIVE' || action === 'UPDATE_DISPOSITION' || action === 'RESTORE_ARCHIVE' || action === 'RUN_BACKUP' || action === 'LOGIN' || action === 'UPDATE_SETTINGS' || action === 'UPDATE_USER') {
    cls = 'bg-success-container text-on-success-container';
  } else if (action === 'TRASH_ARCHIVE' || action === 'DELETE_PERMANENT' || action === 'DELETE_FOLDER') {
    cls = 'bg-danger-container text-on-danger-container';
  }
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-mono whitespace-nowrap ${cls}`}
    >
      {action}
    </span>
  );
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  const cls =
    role === 'Super Admin'
      ? 'bg-primary-container text-on-primary-container'
      : 'bg-surface-subtle text-on-surface-subtle';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${cls}`}>
      {role}
    </span>
  );
};

export const UserStatusBadge: React.FC<{ status: UserStatus }> = ({ status }) => {
  const cls =
    status === 'Aktif'
      ? 'bg-success-container text-on-success-container'
      : 'bg-danger-container text-on-danger-container';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
};
