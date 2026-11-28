export const STORAGE_KEY = 'suhuku_iot_config_v2';

export const MAX_HISTORY_POINTS = 40;
export const MAX_LOGS = 120;
export const SIM_INTERVAL_MS = 5000;

export const DEFAULT_CONFIG = {
  brokerUrl: 'wss://broker.hivemq.com:8884/mqtt',
  topicPrefix: 'iot2023e/kelompok5',
  threshold: 30.0,
  sourceMode: 'live', // 'live' | 'sim'
  grade: 'paper', // 'paper' | 'carbon'
};

export const BROKER_PRESETS = [
  {
    value: 'wss://broker.hivemq.com:8884/mqtt',
    label: 'HiveMQ Public (WSS Port 8884 — Direkomendasikan HTTPS)',
  },
  {
    value: 'wss://broker.emqx.io:8084/mqtt',
    label: 'EMQX Public (WSS Port 8084 — Alternatif Laporan)',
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
      note: 'Aktif hanya saat sistem berada pada mode MANUAL',
    },
  ];
}

export const WEMOS_PINOUT_SPEC = [
  {
    component: 'Sensor DHT11 (KY-015)',
    pin: 'D4 (GPIO2)',
    detail: 'VCC -> 3V3, GND -> G, interval pembacaan 5 dtk',
  },
  {
    component: 'Modul Relay 5V (CW-020)',
    pin: 'D1 (GPIO5)',
    detail: 'Active-LOW (LED seri D1 -> IN), VCC 5V',
  },
  {
    component: 'Buzzer Aktif 3-Pin',
    pin: 'D2 (GPIO4)',
    detail: 'Active-LOW (PNP), frekuensi 2.500 Hz, VCC 3V3, GND -> G',
  },
  {
    component: 'Kipas USB 5V',
    pin: 'COM & NO',
    detail: 'Saklar relay memutus atau menyambung jalur +5V',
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
      'Evaluasi ambang suhu dilewati sementara, Buzzer otomatis MATI, dan saklar Relay ON/OFF dikendalikan langsung dari konsol web.',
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
  firmwareTarget: 'suhuku_dht11_test (Wemos D1 Mini ESP8266)',
  members: [
    { name: 'Rakha Gavrila Pratama', nim: '23051204151' },
    { name: 'Haris Purwanto', nim: '23051204156' },
    { name: 'Salman Alfarizi', nim: '23051204172' },
    { name: 'Fahrial Riski Juliansyah', nim: '23051204174' },
  ],
};

export const SIM_PRESETS = [
  { label: 'Sejuk', temp: 26.5, hum: 58.0, tone: 'normal' },
  { label: 'Mendekati Ambang', temp: 29.8, hum: 64.0, tone: 'warn' },
  { label: 'Simulasi Overheat', temp: 32.4, hum: 72.0, tone: 'danger' },
];
