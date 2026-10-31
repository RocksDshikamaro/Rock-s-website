/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AdminService } from '../../services/adminService';
import { DbAuditLog } from '../../server/db/types';
import { ShieldCheck, Search, Filter, Clock, User, FileText, ChevronDown, ChevronRight } from 'lucide-react';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<DbAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = () => {
    setLoading(true);
    AdminService.getAuditLogs(100)
      .then((data) => setLogs(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  const filteredLogs = logs.filter((log) => {
    const q = search.toLowerCase();
    return (
      log.action.toLowerCase().includes(q) ||
      log.actorName.toLowerCase().includes(q) ||
      log.targetType.toLowerCase().includes(q) ||
      log.targetId.toLowerCase().includes(q)
    );
  });

  const getActionBadge = (action: string) => {
    if (action.includes('adjust')) {
      return <span className="px-2 py-0.5 rounded-[6px] bg-[#FEF3C7] text-[#D97706] font-black text-[10px] uppercase">Stock Adjustment</span>;
    }
    if (action.includes('status')) {
      return <span className="px-2 py-0.5 rounded-[6px] bg-[#E0F2FE] text-[#0284C7] font-black text-[10px] uppercase">Order Transition</span>;
    }
    if (action.includes('create')) {
      return <span className="px-2 py-0.5 rounded-[6px] bg-[#DCFCE7] text-[#16A34A] font-black text-[10px] uppercase">Create Entity</span>;
    }
    if (action.includes('delete')) {
      return <span className="px-2 py-0.5 rounded-[6px] bg-[#FEE2E2] text-[#DC2626] font-black text-[10px] uppercase">Delete Entity</span>;
    }
    return <span className="px-2 py-0.5 rounded-[6px] bg-[#F1F5F9] text-[#64748B] font-black text-[10px] uppercase">{action}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#172033] tracking-tight">Security & Audit Trail</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Immutable log of all administrative actions, inventory modifications, and order adjustments.
          </p>
        </div>
        <button
          onClick={loadLogs}
          className="px-4 py-2 rounded-[14px] bg-[#172033] hover:bg-black text-white font-black text-xs transition-colors"
        >
          Refresh Feed
        </button>
      </div>

      {/* Filter / Search */}
      <div className="p-4 bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter logs by admin name, action, target entity..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#FF8A32]"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-7 h-7 border-4 border-[#FF8A32] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <ShieldCheck className="w-10 h-10 text-[#94A3B8] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#172033]">No audit logs recorded</p>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F5F9] text-xs">
            {filteredLogs.map((log, idx) => {
              const logKey = log.id ? `${log.id}-${idx}` : `log-${idx}`;
              const isExpanded = expandedLogId === (log.id || logKey);
              return (
                <div key={logKey} className="p-4 hover:bg-[#F8FAFC] transition-colors">
                  <div
                    className="flex flex-col md:flex-row md:items-center justify-between gap-2 cursor-pointer"
                    onClick={() => setExpandedLogId(isExpanded ? null : (log.id || logKey))}
                  >
                    <div className="flex items-center gap-3">
                      <button className="text-[#94A3B8] hover:text-[#172033]">
                        {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                      {getActionBadge(log.action)}
                      <span className="font-bold text-[#172033]">{log.action}</span>
                      <span className="text-[#64748B] text-[11px]">
                        on <span className="font-semibold text-[#172033]">{log.targetType}</span> #{log.targetId}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-[#64748B] text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#FF8A32]" />
                        <span className="font-bold text-[#172033]">{log.actorName}</span>
                        <span className="text-[10px] uppercase px-1.5 py-0.2 rounded-[4px] bg-[#F1F5F9]">
                          {log.actorRole}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[#94A3B8]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{new Date(log.timestamp).toLocaleString('en-GB')}</span>
                      </div>
                    </div>
                  </div>

                  {isExpanded && log.details && (
                    <div className="mt-3 pl-7 pr-2">
                      <div className="p-3 bg-[#0F172A] rounded-[12px] text-white font-mono text-[11px] overflow-x-auto">
                        <pre>{JSON.stringify(log.details, null, 2)}</pre>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
