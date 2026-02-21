"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import {
  Search,
  Filter,
  MoreHorizontal,
  Trash2,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Activity,
  History,
} from "lucide-react";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import useUser from "@/utils/useUser";

const columnHelper = createColumnHelper();

export default function TradesHistoryPage() {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  const [search, setSearch] = useState("");

  const { data: trades, isLoading } = useQuery({
    queryKey: ["trades"],
    queryFn: async () => {
      const res = await fetch("/api/trades");
      if (!res.ok) throw new Error("Failed to fetch trades");
      return res.json();
    },
    enabled: !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const res = await fetch(`/api/trades/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete trade");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Trade deleted");
      queryClient.invalidateQueries(["trades"]);
      queryClient.invalidateQueries(["stats"]);
    },
    onError: (err) => toast.error(err.message),
  });

  const filteredData = useMemo(() => {
    if (!trades) return [];
    return trades.filter(
      (t) =>
        t.asset.toLowerCase().includes(search.toLowerCase()) ||
        t.setup_type.toLowerCase().includes(search.toLowerCase()),
    );
  }, [trades, search]);

  const columns = [
    columnHelper.accessor("trade_date", {
      header: "Date",
      cell: (info) => new Date(info.getValue()).toLocaleDateString(),
    }),
    columnHelper.accessor("asset", {
      header: "Asset",
      cell: (info) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center border border-slate-700">
            <Activity className="w-4 h-4 text-violet-400" />
          </div>
          <span className="font-semibold text-white">{info.getValue()}</span>
        </div>
      ),
    }),
    columnHelper.accessor("direction", {
      header: "Type",
      cell: (info) => (
        <span
          className={`px-2 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
            info.getValue() === "Long"
              ? "bg-emerald-500/10 text-emerald-500"
              : "bg-rose-500/10 text-rose-500"
          }`}
        >
          {info.getValue()}
        </span>
      ),
    }),
    columnHelper.accessor("entry_price", {
      header: "Entry",
      cell: (info) =>
        info.getValue() ? parseFloat(info.getValue()).toFixed(2) : "-",
    }),
    columnHelper.accessor("exit_price", {
      header: "Exit",
      cell: (info) =>
        info.getValue() ? parseFloat(info.getValue()).toFixed(2) : "-",
    }),
    columnHelper.accessor("pnl", {
      header: "P&L",
      cell: (info) => {
        const val = info.getValue();
        if (val === null)
          return <span className="text-slate-500 italic">Open</span>;
        const pnl = parseFloat(val);
        return (
          <span
            className={`font-bold ${pnl >= 0 ? "text-emerald-500" : "text-rose-500"}`}
          >
            {pnl >= 0 ? "+" : ""}
            {pnl.toFixed(2)}
          </span>
        );
      },
    }),
    columnHelper.accessor("outcome", {
      header: "Outcome",
      cell: (info) => (
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            info.getValue() === "Win"
              ? "bg-emerald-500/20 text-emerald-400"
              : info.getValue() === "Loss"
                ? "bg-rose-500/20 text-rose-400"
                : "bg-slate-700/50 text-slate-400"
          }`}
        >
          {info.getValue()}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      cell: (info) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => deleteMutation.mutate(info.row.original.id)}
            className="p-2 hover:bg-rose-500/10 hover:text-rose-400 rounded-lg transition-all text-slate-500"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Trade History
          </h1>
          <p className="text-slate-400 mt-1">
            Review every trade and learn from the data.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-violet-500 transition-colors" />
            <input
              type="text"
              placeholder="Filter by asset or setup..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#1E293B] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-violet-500 outline-none w-64 transition-all"
            />
          </div>
          <button className="p-2.5 bg-[#1E293B] border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-all">
            <Filter className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="bg-[#1E293B] rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="bg-slate-800/50 border-b border-slate-800"
                >
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {isLoading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <tr key={i} className="animate-pulse">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((j) => (
                      <td key={j} className="px-6 py-4">
                        <div className="h-4 bg-slate-800 rounded w-full"></div>
                      </td>
                    ))}
                  </tr>
                ))
              ) : filteredData.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-800/30 transition-colors group"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-6 py-4 text-sm text-slate-300"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-20 text-center">
                    <History className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                    <p className="text-slate-400 font-medium">
                      No trades found matching your criteria.
                    </p>
                    <a
                      href="/entry"
                      className="text-violet-400 hover:text-violet-300 transition-colors text-sm mt-2 block"
                    >
                      Log your first trade to get started.
                    </a>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
