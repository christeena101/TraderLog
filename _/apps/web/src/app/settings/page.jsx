"use client";

import { useState, useEffect } from "react";
import {
  Bell,
  Mail,
  TrendingDown,
  Zap,
  AlertTriangle,
  Target,
} from "lucide-react";

export default function SettingsPage() {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async () => {
    try {
      const response = await fetch("/api/settings/alerts");
      if (!response.ok) throw new Error("Failed to fetch preferences");

      const data = await response.json();
      setPreferences(data.preferences);
    } catch (error) {
      console.error("Error fetching preferences:", error);
      setMessage({ type: "error", text: "Failed to load settings" });
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (key, value) => {
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch("/api/settings/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });

      if (!response.ok) throw new Error("Failed to update preference");

      const data = await response.json();
      setPreferences(data.preferences);
      setMessage({ type: "success", text: "Settings saved" });

      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Error updating preference:", error);
      setMessage({ type: "error", text: "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-gray-400">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-2">Settings</h1>
          <p className="text-gray-400">
            Configure your alerts and notifications
          </p>
        </div>

        {/* Success/Error Message */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-500/10 border border-green-500/20 text-green-400"
                : "bg-red-500/10 border border-red-500/20 text-red-400"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Email Notifications */}
        <div className="bg-[#1a1a1a] rounded-lg p-6 mb-6">
          <div className="flex items-center mb-4">
            <Mail className="w-5 h-5 text-indigo-400 mr-3" />
            <h2 className="text-xl font-semibold">Email Notifications</h2>
          </div>

          <div className="space-y-4">
            <ToggleSetting
              label="Weekly Summary Emails"
              description="Receive a detailed performance summary every Monday"
              enabled={preferences?.email_weekly_summary}
              onChange={(value) =>
                updatePreference("email_weekly_summary", value)
              }
              disabled={saving}
            />

            <ToggleSetting
              label="Alert Emails"
              description="Get notified when critical patterns are detected"
              enabled={preferences?.email_alerts}
              onChange={(value) => updatePreference("email_alerts", value)}
              disabled={saving}
            />
          </div>
        </div>

        {/* Alert Configuration */}
        <div className="bg-[#1a1a1a] rounded-lg p-6">
          <div className="flex items-center mb-6">
            <Bell className="w-5 h-5 text-indigo-400 mr-3" />
            <h2 className="text-xl font-semibold">Alert Configuration</h2>
          </div>

          <div className="space-y-6">
            <AlertSetting
              icon={<TrendingDown className="w-5 h-5" />}
              label="Position Size Increase After Losses"
              description="Alert when position size increases after 2+ consecutive losses"
              enabled={preferences?.alert_position_size_increase}
              onChange={(value) =>
                updatePreference("alert_position_size_increase", value)
              }
              disabled={saving}
              severity="critical"
            />

            <AlertSetting
              icon={<Zap className="w-5 h-5" />}
              label="FOMO Underperformance"
              description="Alert when FOMO-tagged trades underperform baseline"
              enabled={preferences?.alert_fomo_underperformance}
              onChange={(value) =>
                updatePreference("alert_fomo_underperformance", value)
              }
              disabled={saving}
              severity="warning"
            />

            <AlertSetting
              icon={<AlertTriangle className="w-5 h-5" />}
              label="Low Win Rate"
              description="Alert when weekly win rate drops below 40%"
              enabled={preferences?.alert_low_win_rate}
              onChange={(value) =>
                updatePreference("alert_low_win_rate", value)
              }
              disabled={saving}
              severity="critical"
            />

            <AlertSetting
              icon={<Target className="w-5 h-5" />}
              label="Low Risk/Reward Ratio"
              description="Alert when average R:R drops below 1.5"
              enabled={preferences?.alert_low_rr_ratio}
              onChange={(value) =>
                updatePreference("alert_low_rr_ratio", value)
              }
              disabled={saving}
              severity="warning"
            />
          </div>
        </div>

        {/* Info Note */}
        <div className="mt-8 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
          <p className="text-sm text-indigo-300">
            💡 Alerts are evaluated automatically when you add new trades and
            once daily. Email notifications require email integration setup
            (coming soon).
          </p>
        </div>
      </div>
    </div>
  );
}

function ToggleSetting({ label, description, enabled, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-800 last:border-0">
      <div>
        <div className="font-medium text-white">{label}</div>
        <div className="text-sm text-gray-400">{description}</div>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        disabled={disabled}
        className={`relative w-12 h-6 rounded-full transition-colors ${
          enabled ? "bg-indigo-500" : "bg-gray-700"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <div
          className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
            enabled ? "translate-x-6" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function AlertSetting({
  icon,
  label,
  description,
  enabled,
  onChange,
  disabled,
  severity,
}) {
  const severityColors = {
    critical: "text-red-400",
    warning: "text-yellow-400",
  };

  return (
    <div className="flex items-start justify-between p-4 bg-[#262626] rounded-lg">
      <div className="flex items-start flex-1">
        <div className={`mt-0.5 mr-3 ${severityColors[severity]}`}>{icon}</div>
        <div className="flex-1">
          <div className="font-medium text-white mb-1">{label}</div>
          <div className="text-sm text-gray-400">{description}</div>
        </div>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        disabled={disabled}
        className={`relative w-12 h-6 rounded-full transition-colors flex-shrink-0 ml-4 ${
          enabled ? "bg-indigo-500" : "bg-gray-700"
        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <div
          className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
            enabled ? "translate-x-6" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
