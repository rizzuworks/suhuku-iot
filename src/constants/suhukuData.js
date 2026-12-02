export const STORAGE_KEY = 'suhuku_iot_config_v3';
export const LEGACY_STORAGE_KEY = 'suhuku_iot_config_v2';

export const MAX_HISTORY_POINTS = 40;
export const MAX_LOGS = 120;
export const SIM_INTERVAL_MS = 5000;
export const WEMOS_STALE_MS = 18000;
export const COMMAND_ACK_TIMEOUT_MS = 4000;

export const DEFAULT_CONFIG = {
  brokerUrl: 'wss://broker.hivemq.com:8884/mqtt',
  topicPrefix: 'iot2023e/kelompok5',
  threshold: 33.0,
  sourceMode: 'live', // 'live' | 'sim'
  grade: 'paper', // 'paper' | 'carbon'
};

export const BROKER_PRESETS = [
  {
    value: 'wss://broker.hivemq.com:8884/mqtt',
    label: 'HiveMQ Public (WSS Port 8884 — Direkomendasikan HTTPS)',
  },
  {
    value: 'ws://broker.hivemq.com:8000/mqtt',
    label: 'HiveMQ Public (WS Port 8000 — Alternatif Non-TLS Lokal)',
  },
  {
    value: 'wss://broker.emqx.io:8084/mqtt',
    label: 'EMQX Public (WSS Port 8084 — Alternatif)',
  },
  {
    value: 'custom',
    label: 'Kustom URL WebSocket',
  },
];

export function buildTopics(prefix) {
  const cleanPrefix = (prefix || DEFAULT_CONFIG.topicPrefix).replace(/^\/+|\/+$/g, '');
  return {
    sensor: `${cleanPrefix}/sensor/data`,
    status: `${cleanPrefix}/sistem/status`,
    mode: `${cleanPrefix}/kontrol/mode`,
    relay: `${cleanPrefix}/kontrol/relay`,
    buzzer: `${cleanPrefix}/kontrol/buzzer`,
  };
}

export function getTopicSpecs(prefix) {
  const t = buildTopics(prefix);
  return [
    {
      topic: t.sensor,
      direction: 'Wemos -> Web',
      qos: 'QoS 0',
      payload: '{"suhu":31.2,"lembab":65.0}',
      note: 'Interval 5 detik (non-blocking millis)',
    },
    {
      topic: t.status,
      direction: 'Wemos -> Web',
      qos: 'QoS 0 · Retained',
      payload: '{"mode":"AUTO","relay":"ON","alarm":"AKTIF"}',
      note: 'Sinkronisasi status otomatis saat konsol dibuka',
    },
    {
      topic: t.mode,
      direction: 'Web -> Wemos',
      qos: 'QoS 0',
      payload: 'AUTO | MANUAL',
      note: 'Mengubah mode operasi kendali Wemos D1 Mini',
    },
    {
      topic: t.relay,
      direction: 'Web -> Wemos',
      qos: 'QoS 0',
      payload: 'ON | OFF',
      note: 'Mengatur relay kipas D1 hanya saat mode MANUAL',
    },
    {
      topic: t.buzzer,
      direction: 'Web -> Wemos',
      qos: 'QoS 0',
      payload: 'ON | OFF',
      note: 'Mengatur buzzer alarm D2 hanya saat mode MANUAL',
    },
  ];
}

export const WEMOS_PINOUT_SPEC = [
  {
    component: 'Sensor DHT11 (KY-015)',
    pin: 'D4 (GPIO2)',
    detail: 'S -> D4, + -> 3V3, - -> GND, interval pembacaan 5 dtk',
  },
  {
    component: 'Modul Relay 5V',
    pin: 'D1 (GPIO5)',
    detail: 'Active-LOW (OUTPUT_OPEN_DRAIN), IN -> D1, + -> 5V, - -> GND',
  },
  {
    component: 'Buzzer Aktif 3-Pin',
    pin: 'D2 (GPIO4)',
    detail: 'Active-LOW (PNP), I/O -> D2, VCC -> 3V3, GND -> GND',
  },
  {
    component: 'Kipas USB 5V',
    pin: 'COM & NO',
    detail: 'COM -> sumber +5V kipas, NO -> kabel merah kipas',
  },
];

export const CONTROL_RULES = [
  {
    id: 'AUTO-HOT',
    title: 'Mode AUTO — Kondisi Overheat (T >= ambang)',
    description:
      'Wemos D1 Mini otomatis menyalakan Relay Kipas (ON) pada pin D1 dan membunyikan Buzzer Alarm (AKTIF) pada pin D2.',
  },
  {
    id: 'AUTO-COOL',
    title: 'Mode AUTO — Kondisi Normal (T < ambang)',
    description:
      'Relay Kipas dipadamkan (OFF) untuk efisiensi daya dan Buzzer Alarm dinonaktifkan (MATI).',
  },
  {
    id: 'MANUAL-OVR',
    title: 'Mode MANUAL — Override Operator',
    description:
      'Evaluasi ambang suhu dilewati sementara; saat berpindah dari AUTO buzzer dimatikan otomatis, lalu Relay (D1) dan Buzzer (D2) bisa dinyalakan/dimatikan langsung dari web.',
  },
  {
    id: 'RETAINED',
    title: 'Sinkronisasi Status Retained',
    description:
      'Topik sistem/status dipublikasikan dengan flag retained oleh Wemos agar status mode, relay, dan alarm langsung sinkron saat web dibuka.',
  },
];

export const TEAM_INFO = {
  department: 'S1 Teknik Informatika · Universitas Negeri Surabaya (UNESA) · 2026',
  group: 'Kelompok 5 (Kelas 2023E)',
  lecturer: 'Rifqi Abdillah, S.Tr.T., M.Kom.',
  firmwareTarget: 'Suhuku-IoT ESP8266 (Wemos D1 Mini · Ambang 33,0 °C)',
  members: [
    { name: 'Rakha Gavrila Pratama', nim: '23051204151' },
    { name: 'Haris Purwanto', nim: '23051204156' },
    { name: 'Salman Alfarizi', nim: '23051204172' },
    { name: 'Fahrial Riski Juliansyah', nim: '23051204174' },
  ],
};

export function getSimPresets(threshold = DEFAULT_CONFIG.threshold) {
  const t = Number.isFinite(Number(threshold)) ? Number(threshold) : DEFAULT_CONFIG.threshold;
  return [
    { label: 'Sejuk', temp: Number(Math.max(18, t - 5.5).toFixed(1)), hum: 58.0, tone: 'normal' },
    {
      label: 'Mendekati Ambang',
      temp: Number(Math.max(16, t - 0.5).toFixed(1)),
      hum: 65.0,
      tone: 'warn',
    },
    {
      label: 'Simulasi Overheat',
      temp: Number(Math.min(44, t + 1.5).toFixed(1)),
      hum: 72.0,
      tone: 'danger',
    },
  ];
}

export const SIM_PRESETS = getSimPresets(DEFAULT_CONFIG.threshold);
