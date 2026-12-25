'use client';

import { useEffect, useState } from 'react';
import { UserPlus, Shield, ShieldCheck, MoreVertical, X, Mail } from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { adminApi } from '@/lib/api/admin';
import { notifyError } from '@/lib/notify';
import { formatDate } from '@/lib/utils/format';
import { useAdminStore } from '@/lib/store/adminStore';
import type { User, TeamInvitation, CreatedInvitation } from '@/types';
import { useTranslation } from 'react-i18next';

const ROLE_BADGES: Record<string, { labelKey: string; color: string }> = {
  ADMIN: { labelKey: 'web.admin.team.roleAdmin', color: 'bg-accent-100 text-accent-700' },
  MODERATOR: { labelKey: 'web.admin.team.roleModerator', color: 'bg-primary-100 text-primary-700' },
};

const AVATAR_COLORS = ['bg-primary-500', 'bg-green-500', 'bg-accent-500', 'bg-amber-500', 'bg-rose-500', 'bg-teal-500'];

function getInitials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function TeamPage() {
  const { t } = useTranslation();
  const { user: currentUser } = useAdminStore();
  const [team, setTeam] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  // Posición en la ventana: dentro de la tabla, que se desplaza, el menú saldría recortado.
  const [menu, setMenu] = useState<{ id: string; top: number; right: number } | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MODERATOR'>('MODERATOR');
  const [inviting, setInviting] = useState(false);
  const [showToast, setShowToast] = useState('');
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [createdInvite, setCreatedInvite] = useState<CreatedInvitation | null>(null);

  useEffect(() => {
    fetchTeam();
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [menu]);

  const fetchTeam = async () => {
    setLoading(true);
    try {
      const [admins, moderators, pending] = await Promise.all([
        adminApi.getUsers({ role: 'ADMIN', limit: 50 }),
        adminApi.getUsers({ role: 'MODERATOR', limit: 50 }),
        adminApi.getInvitations(),
      ]);
      setTeam([...admins.data, ...moderators.data]);
      setInvitations(pending);
    } catch (e) {
      setTeam([]);
      notifyError('load', e);
    } finally {
      setLoading(false);
    }
  };

  const handleChangeRole = async (userId: string, newRole: 'ADMIN' | 'MODERATOR') => {
    try {
      await adminApi.updateUserRole(userId, newRole);
      setTeam((prev) => prev.map((m) => (m.id === userId ? { ...m, role: newRole } : m)));
      toast(t('web.admin.team.roleUpdated'));
    } catch {
      toast(t('web.admin.team.roleFailed'));
    }
    setMenu(null);
  };

  const handleToggleStatus = async (userId: string, isActive: boolean) => {
    try {
      if (isActive) {
        await adminApi.suspendUser(userId, t('web.admin.team.suspendReason'));
        setTeam((prev) => prev.map((m) => (m.id === userId ? { ...m, status: 'SUSPENDED' as const } : m)));
        toast(t('web.admin.team.userSuspended'));
      } else {
        await adminApi.activateUser(userId);
        setTeam((prev) => prev.map((m) => (m.id === userId ? { ...m, status: 'ACTIVE' as const } : m)));
        toast(t('web.admin.team.userActivated'));
      }
    } catch {
      toast(t('web.admin.team.statusFailed'));
    }
    setMenu(null);
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const created = await adminApi.createInvitation(inviteEmail.trim(), inviteRole);
      setCreatedInvite(created);
      setInvitations((prev) => [
        { id: created.id, email: created.email, role: created.role, expiresAt: created.expiresAt, createdAt: new Date().toISOString() },
        ...prev.filter((i) => i.email !== created.email),
      ]);
      setInviteEmail('');
      setInviteRole('MODERATOR');
    } catch (e: any) {
      // 409: el email ya tiene cuenta; el backend explica qué hacer.
      const message = e?.response?.data?.message;
      if (message && e?.response?.status === 409) toast(message);
      else notifyError('action', e);
    } finally {
      setInviting(false);
    }
  };

  const closeInviteModal = () => {
    setShowInviteModal(false);
    setCreatedInvite(null);
  };

  const copyInviteLink = async () => {
    if (!createdInvite) return;
    try {
      await navigator.clipboard.writeText(createdInvite.inviteUrl);
      toast(t('web.admin.team.linkCopied'));
    } catch {
      notifyError('action');
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await adminApi.revokeInvitation(id);
      setInvitations((prev) => prev.filter((i) => i.id !== id));
      toast(t('web.admin.team.inviteRevoked'));
    } catch (e) {
      notifyError('action', e);
    }
  };

  const toast = (message: string) => {
    setShowToast(message);
    setTimeout(() => setShowToast(''), 3000);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex h-64 items-center justify-center"><LoadingSpinner size="lg" /></div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast */}
        {showToast && (
          <div className="fixed right-4 top-4 z-50 rounded-lg bg-green-500 px-4 py-3 text-white shadow-lg">
            {showToast}
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('common.admin.team.title')}</h1>
            <p className="mt-1 text-sm text-gray-500">{t('common.admin.team.subtitle')}</p>
          </div>
          <button
            onClick={() => setShowInviteModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-primary-700"
          >
            <UserPlus className="h-4 w-4" />
            {t('common.admin.team.invite')}
          </button>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-accent-50 p-2">
                <ShieldCheck className="h-5 w-5 text-accent-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{team.filter((m) => m.role === 'ADMIN').length}</p>
                <p className="text-sm text-gray-500">{t('web.admin.team.administrators')}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-primary-50 p-2">
                <Shield className="h-5 w-5 text-primary-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{team.filter((m) => m.role === 'MODERATOR').length}</p>
                <p className="text-sm text-gray-500">{t('web.admin.team.moderators')}</p>
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-50 p-2">
                <UserPlus className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{team.length}</p>
                <p className="text-sm text-gray-500">{t('web.admin.team.totalMembers')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Team Table */}
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('web.admin.team.member')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('web.admin.team.email')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('web.admin.team.role')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('web.admin.team.status')}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">{t('web.admin.team.registered')}</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">{t('web.admin.team.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {team.map((member) => {
                  const isCurrentUser = currentUser?.id === member.id;
                  const roleBadge = ROLE_BADGES[member.role] || { labelKey: '', color: 'bg-gray-100 text-gray-700' };
                  return (
                    <tr
                      key={member.id}
                      className={`hover:bg-gray-50 ${isCurrentUser ? 'bg-primary-50/40' : ''}`}
                    >
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center gap-3">
                          {member.avatar ? (
                            <img src={member.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
                          ) : (
                            <div className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium text-white ${getAvatarColor(member.firstName + member.lastName)}`}>
                              {getInitials(member.firstName, member.lastName)}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {member.firstName} {member.lastName}
                              {isCurrentUser && <span className="ml-2 text-xs text-primary-600">{t('common.admin.team.you')}</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">{member.email}</td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${roleBadge.color}`}>
                          {roleBadge.labelKey ? t(roleBadge.labelKey) : member.role}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        {member.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1.5 text-sm text-green-600">
                            <span className="h-2 w-2 rounded-full bg-green-500" />
                            {t('web.admin.team.active')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-sm text-red-600">
                            <span className="h-2 w-2 rounded-full bg-red-500" />
                            {t('web.admin.team.suspended')}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {formatDate(member.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        {!isCurrentUser && currentUser?.role === 'ADMIN' && (
                          <div className="relative inline-block">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const box = e.currentTarget.getBoundingClientRect();
                                setMenu(
                                  menu?.id === member.id
                                    ? null
                                    : { id: member.id, top: Math.min(box.bottom + 4, window.innerHeight - 100), right: window.innerWidth - box.right },
                                );
                              }}
                              className="rounded p-1 hover:bg-gray-100"
                              aria-label={t('web.admin.team.memberActions')}
                              title={t('web.admin.team.memberActions')}
                            >
                              <MoreVertical className="h-4 w-4 text-gray-500" />
                            </button>
                            {menu?.id === member.id && (
                              <div style={{ top: menu.top, right: menu.right }} className="fixed z-50 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                                <button
                                  onClick={() => handleChangeRole(member.id, member.role === 'ADMIN' ? 'MODERATOR' : 'ADMIN')}
                                  className="block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                >
                                  {t('web.admin.team.changeTo', { role: member.role === 'ADMIN' ? t('web.admin.team.roleModerator') : t('web.admin.team.roleAdmin') })}
                                </button>
                                <button
                                  onClick={() => handleToggleStatus(member.id, member.status === 'ACTIVE')}
                                  className="block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                >
                                  {member.status === 'ACTIVE' ? t('web.admin.team.suspend') : t('web.admin.team.activate')}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {team.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-500">
                      {t('web.admin.team.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending invitations */}
        {invitations.length > 0 && (
          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-6 py-3">
              <h2 className="text-sm font-semibold text-gray-900">{t('web.admin.team.pendingInvites')}</h2>
            </div>
            <ul className="divide-y divide-gray-100">
              {invitations.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between px-6 py-3 text-sm">
                  <div>
                    <p className="font-medium text-gray-900">{inv.email}</p>
                    <p className="text-xs text-gray-500">
                      {t(inv.role === 'ADMIN' ? 'web.admin.team.roleAdmin' : 'web.admin.team.roleModerator')} · {t('web.admin.team.expires', { date: formatDate(inv.expiresAt) })}
                    </p>
                  </div>
                  {currentUser?.role === 'ADMIN' && (
                    <button
                      onClick={() => handleRevoke(inv.id)}
                      className="text-sm font-medium text-red-600 hover:text-red-700"
                    >
                      {t('web.admin.team.revoke')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Invite Modal */}
        {showInviteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="mx-4 w-full max-w-md rounded-lg bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">{t('web.admin.team.inviteTitle')}</h3>
                <button
                  onClick={closeInviteModal}
                  className="rounded p-1 hover:bg-gray-100"
                  aria-label={t('web.admin.team.close')}
                  title={t('web.admin.team.close')}
                >
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>
              {createdInvite ? (
              <>
              <div className="space-y-4 p-6">
                <p className="text-sm font-medium text-gray-900">{t('web.admin.team.inviteCreatedTitle')}</p>
                <p className="text-sm text-gray-600">
                  {t('web.admin.team.inviteCreatedHelp', { email: createdInvite.email, date: formatDate(createdInvite.expiresAt) })}
                </p>
                <input
                  readOnly
                  value={createdInvite.inviteUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="block w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-xs text-gray-700"
                  title={t('web.admin.team.copyLink')}
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
                <button
                  onClick={copyInviteLink}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {t('web.admin.team.copyLink')}
                </button>
                <button
                  onClick={closeInviteModal}
                  className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
                >
                  {t('web.admin.team.done')}
                </button>
              </div>
              </>
              ) : (
              <>
              <div className="space-y-4 p-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('web.admin.team.email')}</label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder={t('web.admin.team.emailPlaceholder')}
                      className="block w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="invite-role" className="block text-sm font-medium text-gray-700">{t('web.admin.team.role')}</label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'ADMIN' | 'MODERATOR')}
                    className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    title={t('web.admin.team.role')}
                  >
                    <option value="MODERATOR">{t('web.admin.team.roleModerator')}</option>
                    <option value="ADMIN">{t('web.admin.team.roleAdminFull')}</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
                <button
                  onClick={closeInviteModal}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {t('web.admin.team.cancel')}
                </button>
                <button
                  onClick={handleInvite}
                  disabled={inviting || !inviteEmail.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  {inviting ? <LoadingSpinner size="sm" /> : <Mail className="h-4 w-4" />}
                  {t('web.admin.team.sendInvite')}
                </button>
              </div>
              </>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
