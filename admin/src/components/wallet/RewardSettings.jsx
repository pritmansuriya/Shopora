
import { useEffect, useState } from "react";
import api from "../../services/api";

const initialSettings = {
  isEnabled: true,
  earnPointsPerAmount: 100,
  pointsPerRupee: 1,
  minimumRedeemPoints: 100,
  maximumRedeemPercentage: 20,
  minimumOrderAmount: 0,
};

const RewardSettings = () => {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/admin/wallet/settings");

      if (data.success && data.settings) {
        setSettings({
          ...initialSettings,
          ...data.settings,
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load reward settings.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    const payload = {
      isEnabled: settings.isEnabled,
      earnPointsPerAmount: Number(settings.earnPointsPerAmount),
      pointsPerRupee: Number(settings.pointsPerRupee),
      minimumRedeemPoints: Number(settings.minimumRedeemPoints),
      maximumRedeemPercentage: Number(settings.maximumRedeemPercentage),
      minimumOrderAmount: Number(settings.minimumOrderAmount),
    };

    if (
      !Number.isFinite(payload.earnPointsPerAmount) ||
      payload.earnPointsPerAmount < 1 ||
      !Number.isFinite(payload.pointsPerRupee) ||
      payload.pointsPerRupee <= 0 ||
      !Number.isSafeInteger(payload.minimumRedeemPoints) ||
      payload.minimumRedeemPoints < 1 ||
      !Number.isFinite(payload.maximumRedeemPercentage) ||
      payload.maximumRedeemPercentage < 1 ||
      payload.maximumRedeemPercentage > 100 ||
      !Number.isFinite(payload.minimumOrderAmount) ||
      payload.minimumOrderAmount < 0
    ) {
      setError("Please enter valid reward settings.");
      return;
    }

    try {
      setSaving(true);

      const { data } = await api.put(
        "/admin/wallet/settings",
        payload,
      );

      if (data.success) {
        setSettings({
          ...initialSettings,
          ...data.settings,
        });

        setMessage(data.message || "Reward settings saved successfully.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update reward settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="wallet-panel wallet-settings-card">
        <p className="wallet-empty">Loading reward settings...</p>
      </div>
    );
  }

  return (
    <div className="wallet-panel wallet-settings-card">
      <div className="wallet-panel-header">
        <div>
          <h2>Reward Program Settings</h2>
          <p>Configure how customers earn and redeem Shopora reward points.</p>
        </div>
      </div>

      {message && (
        <div className="wallet-success">
          {message}
        </div>
      )}

      {error && (
        <div className="wallet-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="wallet-settings-form">
        <label className="wallet-setting-toggle">
          <div>
            <p className="font-semibold text-gray-800">
              Enable Reward Program
            </p>
            <p className="text-sm text-gray-500">
              Allow customers to earn and redeem points.
            </p>
          </div>

          <input
            type="checkbox"
            name="isEnabled"
            checked={Boolean(settings.isEnabled)}
            onChange={handleChange}
            className="w-5 h-5 accent-blue-600"
          />
        </label>

        <div className="wallet-setting-grid">
          <div className="wallet-setting-field">
            <label>
              Earn Points Per Amount (₹)
            </label>
            <input
              type="number"
              name="earnPointsPerAmount"
              min="1"
              step="1"
              value={settings.earnPointsPerAmount}
              onChange={handleChange}
              required
            />
            <p>
              Example: 100 means 1 point for every ₹100 spent.
            </p>
          </div>

          <div className="wallet-setting-field">
            <label>
              Points Per Rupee
            </label>
            <input
              type="number"
              name="pointsPerRupee"
              min="0.01"
              step="0.01"
              value={settings.pointsPerRupee}
              onChange={handleChange}
              required
            />
            <p>
              Example: 1 means 1 point = ₹1.
            </p>
          </div>

          <div className="wallet-setting-field">
            <label>
              Minimum Redeem Points
            </label>
            <input
              type="number"
              name="minimumRedeemPoints"
              min="1"
              step="1"
              value={settings.minimumRedeemPoints}
              onChange={handleChange}
              required
            />
          </div>

          <div className="wallet-setting-field">
            <label>
              Maximum Redeem Percentage (%)
            </label>
            <input
              type="number"
              name="maximumRedeemPercentage"
              min="1"
              max="100"
              step="1"
              value={settings.maximumRedeemPercentage}
              onChange={handleChange}
              required
            />
          </div>

          <div className="wallet-setting-field full">
            <label>
              Minimum Order Amount (₹)
            </label>
            <input
              type="number"
              name="minimumOrderAmount"
              min="0"
              step="0.01"
              value={settings.minimumOrderAmount}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="wallet-submit-button"
        >
          {saving ? "Saving..." : "Save Reward Settings"}
        </button>
      </form>
    </div>
  );
};

export default RewardSettings;
