import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Dices,
  History,
  Plus,
  ReceiptText,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { TransactionType } from '../../types';
import { cn, formatCurrency } from '../../utils/formatters';

export const TransactionHistoryView: React.FC = () => {
  const { transactions, balance, openWalletModal } = useApp();
  const [filter, setFilter] = useState<'all' | TransactionType>('all');

  const filtered = useMemo(
    () => (filter === 'all' ? transactions : transactions.filter((tx) => tx.type === filter)),
    [transactions, filter]
  );

  const filters: { id: 'all' | TransactionType; label: string }[] = [
    { id: 'all', label: 'Todo' },
    { id: 'deposit', label: 'Depósitos' },
    { id: 'withdrawal', label: 'Retiros' },
    { id: 'bet', label: 'Apuestas' },
    { id: 'win', label: 'Premios' },
    { id: 'cashout', label: 'Cash Out' },
    { id: 'casino', label: 'Casino' },
  ];

  const getIcon = (type: TransactionType) => {
    switch (type) {
      case 'deposit':
        return <ArrowDownLeft className="h-4 w-4 text-[#00E676]" />;
      case 'withdrawal':
        return <ArrowUpRight className="h-4 w-4 text-[#FFB300]" />;
      case 'win':
        return <Trophy className="h-4 w-4 text-[#00E676]" />;
      case 'cashout':
        return <Zap className="h-4 w-4 text-[#FFB300]" />;
      case 'casino':
        return <Dices className="h-4 w-4 text-purple-400" />;
      default:
        return <ReceiptText className="h-4 w-4 text-[#9BA3B4]" />;
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Historial de Transacciones
          </h1>
          <p className="text-xs sm:text-sm text-[#8C95A6]">
            Registro oficial de depósitos Mercado Pago, Transferencia SPEI, retiros CLABE, apuestas y premios.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openWalletModal('withdraw')}
            className="rounded-xl border border-[#2A303D] bg-[#181B20] px-4 py-2 text-xs font-bold text-white hover:border-[#3A4354] transition-colors cursor-pointer"
          >
            Retirar
          </button>
          <button
            type="button"
            onClick={() => openWalletModal('deposit')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#00E676] px-4 py-2 text-xs font-extrabold text-[#08120C] hover:bg-[#22F08C] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[3]" />
            Depositar ({formatCurrency(balance)})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              'shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all cursor-pointer',
              filter === f.id
                ? 'border-[#00E676] bg-[#00E676]/15 text-[#00E676]'
                : 'border-[#252A35] bg-[#181B20] text-[#9BA3B4] hover:text-white'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#242934] bg-[#181B20] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <History className="h-10 w-10 text-[#565E70] mx-auto mb-3" />
            <p className="text-sm font-bold text-white">Sin movimientos en este filtro</p>
          </div>
        ) : (
          <div className="divide-y divide-[#20252F]">
            {filtered.map((tx) => {
              const isCredit = tx.amount >= 0;
              return (
                <div
                  key={tx.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#1C2028] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#12151B] border border-[#262C38]">
                      {getIcon(tx.type)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{tx.description}</p>
                      <div className="flex items-center gap-2 text-[11px] text-[#7D8597] mt-0.5">
                        <span className="font-mono">{tx.reference}</span>
                        <span>·</span>
                        <span>{tx.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto shrink-0">
                    <span
                      className={cn(
                        'rounded-lg px-2 py-0.5 text-[10px] font-bold',
                        tx.status === 'Completado'
                          ? 'bg-[#00E676]/12 text-[#00E676]'
                          : 'bg-[#FFB300]/15 text-[#FFB300]'
                      )}
                    >
                      {tx.status}
                    </span>
                    <span
                      className={cn(
                        'font-mono text-sm font-extrabold tabular-nums min-w-[100px] text-right',
                        isCredit ? 'text-[#00E676]' : 'text-white'
                      )}
                    >
                      {isCredit ? '+' : ''}
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
