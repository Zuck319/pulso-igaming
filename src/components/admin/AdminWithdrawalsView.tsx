import React, { useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, RefreshCw, Shield, Users, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { authService } from '../../services/authService';
import type { AdminOverview } from '../../types';
import { cn, formatCurrency } from '../../utils/formatters';

export const AdminWithdrawalsView: React.FC = () => {
  const { currentUser, addToast } = useApp();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'withdrawals' | 'users'>('withdrawals');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await authService.fetchAdminOverview();
    if (res.ok && res.data) {
      setOverview(res.data);
    } else if (res.error) {
      addToast({ type: 'error', title: 'Panel Admin', message: res.error });
    }
    setLoading(false);
  }, [addToast]);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      void loadData();
    }
  }, [currentUser?.role, loadData]);

  if (currentUser?.role !== 'admin') {
    return (
      <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-10 text-center">
        <Shield className="h-8 w-8 text-[#6B7280] mx-auto mb-3" />
        <p className="text-sm font-semibold text-white">Acceso restringido</p>
        <p className="text-xs text-[#6B7280] mt-1">
          Inicia sesión con tu cuenta de administrador para gestionar retiros SPEI.
        </p>
      </div>
    );
  }

  const handleCopyClabe = (clabe: string, id: string) => {
    navigator.clipboard?.writeText(clabe).catch(() => {});
    setCopiedId(id);
    addToast({ type: 'info', title: 'CLABE copiada', message: clabe });
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    setBusyId(id);
    const res = await authService.resolveWithdrawal(id, action);
    setBusyId(null);
    if (res.ok) {
      addToast({
        type: action === 'approve' ? 'success' : 'info',
        title: action === 'approve' ? 'Retiro marcado como Pagado' : 'Retiro rechazado y reembolsado',
      });
      void loadData();
    } else {
      addToast({ type: 'error', title: 'Error', message: res.error });
    }
  };

  const summary = overview?.summary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#10B981]">
            Administración · Opción A (SPEI Manual)
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Panel de Retiros & Clientes
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Copia la CLABE del ganador, transfiere desde tu app de Mercado Pago o banco y marca como pagado.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-white/[0.08] bg-[#11141A] px-3.5 py-2 text-xs font-medium text-white hover:border-white/[0.18] transition-colors cursor-pointer"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Actualizar
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-4">
          <span className="text-[11px] text-[#6B7280]">Retiros Pendientes</span>
          <p className="mt-1 font-mono text-xl font-bold text-[#D4A853]">
            {summary ? `${summary.pendingCount} (${formatCurrency(summary.pendingAmountMxn)})` : '...'}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-4">
          <span className="text-[11px] text-[#6B7280]">Total Pagado SPEI</span>
          <p className="mt-1 font-mono text-xl font-bold text-[#10B981]">
            {summary ? formatCurrency(summary.paidAmountMxn) : '...'}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-4">
          <span className="text-[11px] text-[#6B7280]">Usuarios Registrados</span>
          <p className="mt-1 font-mono text-xl font-bold text-white">
            {summary ? summary.totalUsers : '...'}
          </p>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-4">
          <span className="text-[11px] text-[#6B7280]">Depósitos MP Verificados</span>
          <p className="mt-1 font-mono text-xl font-bold text-white">
            {summary ? summary.verifiedDepositsCount : '...'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-white/[0.06] bg-[#11141A] p-1">
        <button
          type="button"
          onClick={() => setTab('withdrawals')}
          className={cn(
            'rounded-lg px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer',
            tab === 'withdrawals' ? 'bg-white/[0.1] text-white font-semibold' : 'text-[#6B7280] hover:text-white'
          )}
        >
          Solicitudes de Retiro ({overview?.withdrawals.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer',
            tab === 'users' ? 'bg-white/[0.1] text-white font-semibold' : 'text-[#6B7280] hover:text-white'
          )}
        >
          <Users className="h-3.5 w-3.5" />
          Usuarios ({overview?.users.length || 0})
        </button>
      </div>

      {/* Content */}
      {tab === 'withdrawals' ? (
        <div className="space-y-3">
          {!overview || overview.withdrawals.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-[#11141A] p-10 text-center text-xs text-[#6B7280]">
              Todavía no hay solicitudes de retiro SPEI.
            </div>
          ) : (
            overview.withdrawals.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-white/[0.06] bg-[#11141A] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-white">{w.id}</span>
                    <span
                      className={cn(
                        'rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase',
                        w.status === 'pendiente'
                          ? 'bg-[#D4A853]/15 text-[#D4A853]'
                          : w.status === 'pagado'
                          ? 'bg-[#10B981]/15 text-[#10B981]'
                          : 'bg-[#EF4444]/15 text-[#FCA5A5]'
                      )}
                    >
                      {w.status}
                    </span>
                    <span className="text-xs text-[#6B7280]">{w.createdAt}</span>
                  </div>

                  <p className="text-sm font-semibold text-white">
                    Titular: {w.beneficiaryName}{' '}
                    <span className="text-xs font-normal text-[#9CA3AF]">({w.userEmail})</span>
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#D1D5DB] bg-[#0A0C10] border border-white/[0.06] rounded-md px-2.5 py-1">
                      CLABE: {w.clabe}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyClabe(w.clabe, w.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#9CA3AF] hover:text-white cursor-pointer"
                    >
                      {copiedId === w.id ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3" />}
                      {copiedId === w.id ? 'Copiada' : 'Copiar CLABE'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <span className="font-mono text-lg font-bold text-white">
                    {formatCurrency(w.amount)}
                  </span>

                  {w.status === 'pendiente' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => void handleAction(w.id, 'approve')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-[#06130E] hover:bg-[#34D399] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Marcar Pagado
                      </button>
                      <button
                        type="button"
                        disabled={busyId === w.id}
                        onClick={() => void handleAction(w.id, 'reject')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/20 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Rechazar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.06] bg-[#11141A] overflow-hidden">
          <div className="divide-y divide-white/[0.05]">
            {(overview?.users || []).map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-white">
                    {u.name}{' '}
                    <span
                      className={cn(
                        'ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                        u.role === 'admin'
                          ? 'bg-[#10B981]/15 text-[#10B981]'
                          : 'bg-white/[0.06] text-[#9CA3AF]'
                      )}
                    >
                      {u.role}
                    </span>
                  </p>
                  <p className="text-[#6B7280] mt-0.5">{u.email}</p>
                </div>
                <div className="text-right font-mono">
                  <p className="font-semibold text-white">{formatCurrency(u.balance)}</p>
                  <p className="text-[10px] text-[#6B7280]">
                    Depósitos: {formatCurrency(u.totalDeposited || 0)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
