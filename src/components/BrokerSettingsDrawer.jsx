import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BROKER_PRESETS, DEFAULT_CONFIG } from '../constants/suhukuData';
import CustomDropdown from './CustomDropdown';

export default function BrokerSettingsDrawer({ open, config, onClose, onSave }) {
  const [preset, setPreset] = useState(config.brokerUrl);
  const [brokerUrl, setBrokerUrl] = useState(config.brokerUrl);
  const [topicPrefix, setTopicPrefix] = useState(config.topicPrefix);
  const [threshold, setThreshold] = useState(config.threshold.toFixed(1));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setBrokerUrl(config.brokerUrl);
    setTopicPrefix(config.topicPrefix);
    setThreshold(config.threshold.toFixed(1));
    const knownPresets = BROKER_PRESETS.map((p) => p.value);
    setPreset(knownPresets.includes(config.brokerUrl) ? config.brokerUrl : 'custom');
    setErrors({});
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handlePresetChange = (val) => {
    setPreset(val);
    if (val !== 'custom') {
      setBrokerUrl(val);
    }
  };

  const handleReset = () => {
    setPreset(DEFAULT_CONFIG.brokerUrl);
    setBrokerUrl(DEFAULT_CONFIG.brokerUrl);
    setTopicPrefix(DEFAULT_CONFIG.topicPrefix);
    setThreshold(DEFAULT_CONFIG.threshold.toFixed(1));
    setErrors({});
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const cleanUrl = brokerUrl.trim();
    const cleanPrefix = topicPrefix.trim().replace(/^\/+|\/+$/g, '');
    const numThreshold = parseFloat(threshold);

    if (!cleanUrl || (!cleanUrl.startsWith('wss://') && !cleanUrl.startsWith('ws://'))) {
      nextErrors.brokerUrl = 'Tulis URL WebSocket broker yang diawali wss:// atau ws://.';
    }
    if (!cleanPrefix) {
      nextErrors.topicPrefix = 'Tulis prefix topik MQTT, misalnya iot2023e/kelompok5.';
    }
    if (!Number.isFinite(numThreshold) || numThreshold < 15 || numThreshold > 45) {
      nextErrors.threshold = 'Masukkan ambang suhu antara 15,0 sampai 45,0 °C.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      brokerUrl: cleanUrl,
      topicPrefix: cleanPrefix,
      threshold: numThreshold,
    });
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end transition-opacity duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] bg-black/45 ${
        open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      aria-labelledby="drawerSettingsTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`flex h-full w-full max-w-[440px] flex-col border-l border-[var(--hairline-strong)] bg-[var(--bg-plate)] transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline-strong)] px-6 py-4">
          <h2
            id="drawerSettingsTitle"
            className="text-[17px] font-medium text-[var(--ink)]"
          >
            Pengaturan Broker MQTT
          </h2>

          <button
            type="button"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            aria-label="Tutup panel pengaturan"
            className="btn-tactile h-9 w-9 min-h-[36px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-0 text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between overflow-y-auto p-6">
          <div className="flex flex-col gap-5">
            <div>
              <label
                id="labelBrokerPreset"
                htmlFor="inputBrokerPreset"
                className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]"
              >
                Preset Broker Publik
              </label>
              <CustomDropdown
                id="inputBrokerPreset"
                ariaLabelledBy="labelBrokerPreset"
                value={preset}
                options={BROKER_PRESETS}
                onChange={handlePresetChange}
              />
            </div>

            <div>
              <label
                htmlFor="inputBrokerUrl"
                className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]"
              >
                URL WebSocket Broker
              </label>
              <input
                id="inputBrokerUrl"
                type="text"
                tabIndex={open ? 0 : -1}
                value={brokerUrl}
                onChange={(e) => {
                  setBrokerUrl(e.target.value);
                  setPreset('custom');
                }}
                aria-invalid={Boolean(errors.brokerUrl)}
                aria-describedby={errors.brokerUrl ? 'errBrokerUrl' : 'hintBrokerUrl'}
                className="focus-ring transition-smooth font-mono-tabular h-12 w-full border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--bg-plate)]"
              />
              {errors.brokerUrl && (
                <p id="errBrokerUrl" className="mt-1.5 text-[13px] text-[var(--status-danger)]">
                  {errors.brokerUrl}
                </p>
              )}
              <p id="hintBrokerUrl" className="mt-1.5 text-[12px] text-[var(--muted)]">
                Wemos terhubung ke TCP port 1883, sedangkan browser memakai WebSocket (
                <code>wss://</code> port 8884 atau <code>ws://</code> port 8000).
              </p>
            </div>

            <div>
              <label
                htmlFor="inputTopicPrefix"
                className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]"
              >
                Namespace / Prefix Topik
              </label>
              <input
                id="inputTopicPrefix"
                type="text"
                tabIndex={open ? 0 : -1}
                value={topicPrefix}
                onChange={(e) => setTopicPrefix(e.target.value)}
                aria-invalid={Boolean(errors.topicPrefix)}
                aria-describedby={errors.topicPrefix ? 'errTopicPrefix' : 'hintTopicPrefix'}
                className="focus-ring transition-smooth font-mono-tabular h-12 w-full border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--bg-plate)]"
              />
              {errors.topicPrefix && (
                <p id="errTopicPrefix" className="mt-1.5 text-[13px] text-[var(--status-danger)]">
                  {errors.topicPrefix}
                </p>
              )}
              <p id="hintTopicPrefix" className="mt-1.5 text-[12px] text-[var(--muted)]">
                Harus sama dengan prefix <code>TOPIC_SENSOR</code> / <code>TOPIC_STATUS</code> pada
                kode Arduino (<code>iot2023e/kelompok5</code>).
              </p>
            </div>

            <div>
              <label
                htmlFor="inputThreshold"
                className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]"
              >
                Ambang Suhu Overheat (°C)
              </label>
              <input
                id="inputThreshold"
                type="number"
                min="15"
                max="45"
                step="0.5"
                tabIndex={open ? 0 : -1}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                aria-invalid={Boolean(errors.threshold)}
                aria-describedby={errors.threshold ? 'errThreshold' : 'hintThreshold'}
                className="focus-ring transition-smooth font-mono-tabular h-12 w-full border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--bg-plate)]"
              />
              {errors.threshold && (
                <p id="errThreshold" className="mt-1.5 text-[13px] text-[var(--status-danger)]">
                  {errors.threshold}
                </p>
              )}
              <p id="hintThreshold" className="mt-1.5 text-[12px] text-[var(--muted)]">
                Default sesuai <code>SUHU_AMBANG</code> di kode Arduino adalah <code>33.0</code> °C.
                Pada mode Live, logika AUTO di board tetap mengikuti nilai di Arduino.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--hairline-strong)] pt-4">
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={handleReset}
              className="btn-tactile border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-4 text-[13.5px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
            >
              Reset Default
            </button>
            <button
              type="submit"
              tabIndex={open ? 0 : -1}
              className="btn-tactile bg-[var(--accent)] px-5 text-[13.5px] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
            >
              Simpan &amp; Terapkan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
