"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
  Save,
  X,
  TrendingUp,
  TrendingDown,
  Image as ImageIcon,
  Loader2,
  ChevronLeft,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const schema = yup
  .object({
    asset: yup.string().required("Asset is required"),
    direction: yup.string().required("Direction is required"),
    trade_date: yup.string().required("Date is required"),
    market_session: yup.string().required("Session is required"),
    entry_price: yup
      .number()
      .typeError("Must be a number")
      .required("Entry price is required"),
    exit_price: yup.number().typeError("Must be a number").nullable(),
    stop_loss: yup
      .number()
      .typeError("Must be a number")
      .required("Stop loss is required"),
    take_profit: yup
      .number()
      .typeError("Must be a number")
      .required("Take profit is required"),
    position_size: yup
      .number()
      .typeError("Must be a number")
      .required("Position size is required"),
    risk_percentage: yup
      .number()
      .typeError("Must be a number")
      .required("Risk % is required"),
    setup_type: yup.string().required("Setup type is required"),
    emotional_state: yup.string().required("Emotional state is required"),
    rationale: yup.string(),
    notes: yup.string(),
  })
  .required();

export default function TradeEntryPage() {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      trade_date: new Date().toISOString().slice(0, 16),
      direction: "Long",
      market_session: "New York",
      setup_type: "Breakout",
      emotional_state: "Calm",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to save trade");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Trade logged successfully!");
      queryClient.invalidateQueries(["trades"]);
      queryClient.invalidateQueries(["stats"]);
      reset();
      window.location.href = "/trades";
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const onSubmit = (data) => {
    mutation.mutate(data);
  };

  const formSections = [
    {
      title: "Core Details",
      fields: [
        {
          name: "asset",
          label: "Asset (e.g. EURUSD, NVDA)",
          type: "text",
          placeholder: "BTCUSDT",
        },
        { name: "trade_date", label: "Date & Time", type: "datetime-local" },
        {
          name: "market_session",
          label: "Session",
          type: "select",
          options: ["London", "New York", "Asia"],
        },
        {
          name: "direction",
          label: "Direction",
          type: "select",
          options: ["Long", "Short"],
        },
      ],
    },
    {
      title: "Risk Management",
      fields: [
        {
          name: "entry_price",
          label: "Entry Price",
          type: "number",
          step: "0.00000001",
        },
        {
          name: "stop_loss",
          label: "Stop Loss",
          type: "number",
          step: "0.00000001",
        },
        {
          name: "take_profit",
          label: "Take Profit",
          type: "number",
          step: "0.00000001",
        },
        { name: "position_size", label: "Position Size", type: "number" },
        {
          name: "risk_percentage",
          label: "Risk %",
          type: "number",
          step: "0.01",
        },
      ],
    },
    {
      title: "Execution & Exit",
      fields: [
        {
          name: "exit_price",
          label: "Exit Price (Optional)",
          type: "number",
          step: "0.00000001",
        },
        {
          name: "setup_type",
          label: "Setup Type",
          type: "select",
          options: [
            "Breakout",
            "Retest",
            "Trend Following",
            "Reversal",
            "Range",
          ],
        },
        {
          name: "emotional_state",
          label: "Emotional State",
          type: "select",
          options: [
            "Calm",
            "Confident",
            "Hesitant",
            "FOMO",
            "Revenge",
            "Anxious",
          ],
        },
      ],
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="mb-8 flex items-center gap-4">
        <a
          href="/"
          className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-6 h-6 text-slate-400" />
        </a>
        <h1 className="text-3xl font-bold text-white tracking-tight">
          New Trade Entry
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-20">
        {formSections.map((section, idx) => (
          <div
            key={idx}
            className="bg-[#1E293B] p-6 md:p-8 rounded-2xl border border-slate-800 space-y-6 shadow-xl"
          >
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <div className="w-1 h-6 bg-violet-500 rounded-full"></div>
              {section.title}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {section.fields.map((field) => (
                <div key={field.name} className="space-y-2">
                  <label className="text-sm font-medium text-slate-400">
                    {field.label}
                  </label>
                  {field.type === "select" ? (
                    <select
                      {...register(field.name)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all outline-none appearance-none"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type}
                      step={field.step}
                      placeholder={field.placeholder}
                      {...register(field.name)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all outline-none"
                    />
                  )}
                  {errors[field.name] && (
                    <p className="text-rose-500 text-xs mt-1">
                      {errors[field.name].message}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="bg-[#1E293B] p-6 md:p-8 rounded-2xl border border-slate-800 space-y-6 shadow-xl">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <div className="w-1 h-6 bg-violet-500 rounded-full"></div>
            Notes & Analysis
          </h2>
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-400">
                Trade Rationale
              </label>
              <textarea
                {...register("rationale")}
                rows={4}
                placeholder="Why did you take this trade? What did you see on the charts?"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all outline-none resize-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-400">
                Post-Trade Notes
              </label>
              <textarea
                {...register("notes")}
                rows={4}
                placeholder="What happened? What did you learn? Did you follow your plan?"
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all outline-none resize-none"
              />
            </div>
          </div>
        </div>

        {/* Floating Action Button for Save */}
        <div className="fixed bottom-8 right-8 left-8 md:left-auto md:w-auto">
          <button
            type="submit"
            disabled={mutation.isLoading}
            className="w-full md:w-64 bg-violet-600 text-white px-8 py-4 rounded-2xl font-bold shadow-2xl shadow-violet-600/40 hover:bg-violet-700 hover:-translate-y-1 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
          >
            {mutation.isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            Save Trade Log
          </button>
        </div>
      </form>
    </div>
  );
}
