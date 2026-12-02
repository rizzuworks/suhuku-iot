import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mqtt from 'mqtt';
import {
  COMMAND_ACK_TIMEOUT_MS,
  DEFAULT_CONFIG,
  LEGACY_STORAGE_KEY,
  MAX_HISTORY_POINTS,
  MAX_LOGS,
  SIM_INTERVAL_MS,
  STORAGE_KEY,
  WEMOS_STALE_MS,
  buildTopics,
} from '../constants/suhukuData';

function loadInitialConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    }
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      return {
        ...DEFAULT_CONFIG,
        grade: legacy.grade === 'carbon' ? 'carbon' : 'paper',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_CONFIG };
}

function saveConfigToStorage(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage errors
  }
}

function formatClock(date = new Date()) {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function shortBrokerHost(url) {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.port ? `:${u.port}` : ''}`;
  } catch {
    return url;
  }
}

export function useSuhukuSystem() {
  const [config, setConfig] = useState(loadInitialConfig);
  const [connStatus, setConnStatus] = useState('disconnected'); // 'connected' | 'connecting' | 'disconnected' | 'sim'
  const [connLabel, setConnLabel] = useState('Menghubungkan...');
  const [wemosStatus, setWemosStatus] = useState('waiting'); // 'online' | 'waiting' | 'offline' | 'sim'
  const [pendingCommand, setPendingCommand] = useState(null);

  const [telemetry, setTelemetry] = useState({
    suhu: null,
    prevSuhu: null,
    lembab: null,
    prevLembab: null,
    packetCount: 0,
    lastUpdate: null,
  });

  const [deviceStatus, setDeviceStatus] = useState({
    mode: 'AUTO',
    relay: 'OFF',
    alarm: 'MATI',
  });

  const [history, setHistory] = useState([]);
  const [chartPaused, setChartPaused] = useState(false);
  const [logs, setLogs] = useState([]);
  const [simState, setSimState] = useState({
    temp: 28.4,
    hum: 62.0,
    autoDrift: true,
  });

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [toasts, setToasts] = useState([]);

  const clientRef = useRef(null);
  const simTimerRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioTimerRef = useRef(null);
  const ackTimerRef = useRef(null);
  const lastLivePacketAtRef = useRef(0);
  const lastConfirmedStatusRef = useRef({ mode: 'AUTO', relay: 'OFF', alarm: 'MATI' });
  const nextIdRef = useRef(1);

  const configRef = useRef(config);
  configRef.current = config;

  const deviceStatusRef = useRef(deviceStatus);
  deviceStatusRef.current = deviceStatus;

  const simStateRef = useRef(simState);
  simStateRef.current = simState;

  const chartPausedRef = useRef(chartPaused);
  chartPausedRef.current = chartPaused;

  const nextId = () => {
    nextIdRef.current += 1;
    return nextIdRef.current;
  };

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, tone = 'info') => {
    const id = nextId();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const addLog = useCallback((direction, topic, payload) => {
    const entry = {
      id: nextId(),
      time: formatClock(),
      direction,
      topic,
      payload: String(payload),
    };
    setLogs((prev) => [entry, ...prev].slice(0, MAX_LOGS));
  }, []);

  // Sync chassis grade with <html> dataset and meta theme-color
  useEffect(() => {
    const grade = config.grade === 'carbon' ? 'carbon' : 'paper';
    document.documentElement.setAttribute('data-grade', grade);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', grade === 'carbon' ? '#111110' : '#ECEAE4');
    }
    saveConfigToStorage(config);
  }, [config]);

  const handleSensorPayload = useCallback(
    (payloadStr, topicName) => {
      try {
        const data = JSON.parse(payloadStr);
        const suhu = Number(data.suhu);
        const lembab = Number(data.lembab);
        if (!Number.isFinite(suhu) || !Number.isFinite(lembab)) return;

        const nowLabel = formatClock();
        setTelemetry((prev) => ({
          suhu,
          prevSuhu: prev.suhu,
          lembab,
          prevLembab: prev.lembab,
          packetCount: prev.packetCount + 1,
          lastUpdate: nowLabel,
        }));

        if (!chartPausedRef.current) {
          setHistory((prev) => {
            const point = {
              id: nextId(),
              time: nowLabel,
              suhu: Number(suhu.toFixed(1)),
              lembab: Number(lembab.toFixed(1)),
            };
            const next = [...prev, point];
            return next.length > MAX_HISTORY_POINTS ? next.slice(next.length - MAX_HISTORY_POINTS) : next;
          });
        }

        addLog('SUB', topicName, payloadStr);
      } catch {
        addLog('SYS', topicName, `Payload sensor tidak valid: ${payloadStr}`);
      }
    },
    [addLog]
  );

  const clearPendingAck = useCallback(() => {
    if (ackTimerRef.current) {
      clearTimeout(ackTimerRef.current);
      ackTimerRef.current = null;
    }
    setPendingCommand(null);
  }, []);

  const markWemosAlive = useCallback(() => {
    lastLivePacketAtRef.current = Date.now();
    setWemosStatus('online');
  }, []);

  const handleStatusPayload = useCallback(
    (payloadStr, topicName, { retained = false } = {}) => {
      try {
        const data = JSON.parse(payloadStr);
        const modeVal = typeof data.mode === 'string' ? data.mode.trim().toUpperCase() : '';
        const relayVal = typeof data.relay === 'string' ? data.relay.trim().toUpperCase() : '';
        const alarmVal = typeof data.alarm === 'string' ? data.alarm.trim().toUpperCase() : '';

        setDeviceStatus((prev) => {
          const next = {
            mode: modeVal === 'AUTO' || modeVal === 'MANUAL' ? modeVal : prev.mode,
            relay: relayVal === 'ON' || relayVal === 'OFF' ? relayVal : prev.relay,
            alarm: alarmVal === 'AKTIF' || alarmVal === 'MATI' ? alarmVal : prev.alarm,
          };
          lastConfirmedStatusRef.current = next;
          return next;
        });

        if (!retained) {
          clearPendingAck();
        }
        addLog('SUB', topicName, retained ? `${payloadStr} [retained]` : payloadStr);
      } catch {
        addLog('SYS', topicName, `Payload status tidak valid: ${payloadStr}`);
      }
    },
    [addLog, clearPendingAck]
  );

  const simApplyAutoLogic = useCallback(
    (tempValue, currentMode, currentStatus) => {
      if (currentMode !== 'AUTO') return;
      const panas = tempValue >= configRef.current.threshold;
      const nextRelay = panas ? 'ON' : 'OFF';
      const nextAlarm = panas ? 'AKTIF' : 'MATI';
      if (nextRelay !== currentStatus.relay || nextAlarm !== currentStatus.alarm) {
        const topics = buildTopics(configRef.current.topicPrefix);
        const statusJson = JSON.stringify({
          mode: currentMode,
          relay: nextRelay,
          alarm: nextAlarm,
        });
        handleStatusPayload(statusJson, topics.status);
      }
    },
    [handleStatusPayload]
  );

  const disconnectMqtt = useCallback(() => {
    if (clientRef.current) {
      try {
        clientRef.current.end(true);
      } catch {
        // Ignore teardown error
      }
      clientRef.current = null;
    }
  }, []);

  const stopSimulator = useCallback(() => {
    if (simTimerRef.current) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
  }, []);

  // Detect stale/offline Wemos when no live packet arrives within 3+ sensor intervals
  useEffect(() => {
    if (config.sourceMode !== 'live') return;
    const timer = setInterval(() => {
      if (
        lastLivePacketAtRef.current > 0 &&
        Date.now() - lastLivePacketAtRef.current > WEMOS_STALE_MS
      ) {
        setWemosStatus('offline');
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [config.sourceMode]);

  // Main Connection / Simulator Effect
  useEffect(() => {
    const topics = buildTopics(config.topicPrefix);
    clearPendingAck();
    lastLivePacketAtRef.current = 0;

    setTelemetry({
      suhu: null,
      prevSuhu: null,
      lembab: null,
      prevLembab: null,
      packetCount: 0,
      lastUpdate: null,
    });
    setHistory([]);

    if (config.sourceMode === 'sim') {
      disconnectMqtt();
      stopSimulator();
      setConnStatus('sim');
      setConnLabel('Mode Simulasi');
      setWemosStatus('sim');
      addLog('SYS', 'SIMULATOR', 'Simulator Wemos D1 Mini aktif (interval pembacaan 5 detik).');

      const curTemp = simStateRef.current.temp;
      const curHum = simStateRef.current.hum;
      const curMode = deviceStatusRef.current.mode;
      const panas = curTemp >= configRef.current.threshold;
      const initRelay = curMode === 'AUTO' ? (panas ? 'ON' : 'OFF') : deviceStatusRef.current.relay;
      const initAlarm = curMode === 'AUTO' ? (panas ? 'AKTIF' : 'MATI') : deviceStatusRef.current.alarm;

      handleStatusPayload(
        JSON.stringify({ mode: curMode, relay: initRelay, alarm: initAlarm }),
        topics.status
      );
      handleSensorPayload(
        JSON.stringify({ suhu: Number(curTemp.toFixed(1)), lembab: Number(curHum.toFixed(1)) }),
        topics.sensor
      );

      simTimerRef.current = setInterval(() => {
        if (configRef.current.sourceMode !== 'sim') return;
        let nextT = simStateRef.current.temp;
        let nextH = simStateRef.current.hum;

        if (simStateRef.current.autoDrift) {
          const deltaT = (Math.random() - 0.5) * 0.4;
          const deltaH = (Math.random() - 0.5) * 1.0;
          nextT = Math.max(15, Math.min(45, Number((nextT + deltaT).toFixed(1))));
          nextH = Math.max(20, Math.min(90, Number((nextH + deltaH).toFixed(1))));
          setSimState((prev) => ({ ...prev, temp: nextT, hum: nextH }));
        }

        const activeTopics = buildTopics(configRef.current.topicPrefix);
        handleSensorPayload(
          JSON.stringify({ suhu: Number(nextT.toFixed(1)), lembab: Number(nextH.toFixed(1)) }),
          activeTopics.sensor
        );
        simApplyAutoLogic(nextT, deviceStatusRef.current.mode, deviceStatusRef.current);
      }, SIM_INTERVAL_MS);

      return () => {
        stopSimulator();
      };
    }

    // Live MQTT mode
    stopSimulator();
    disconnectMqtt();

    const defaultLiveStatus = { mode: 'AUTO', relay: 'OFF', alarm: 'MATI' };
    lastConfirmedStatusRef.current = defaultLiveStatus;
    setDeviceStatus(defaultLiveStatus);
    setWemosStatus('waiting');

    const clientId = `suhuku-web-${Math.random().toString(16).slice(2, 10)}`;
    setConnStatus('connecting');
    setConnLabel('Menghubungkan...');
    addLog('SYS', config.brokerUrl, `Menghubungkan sebagai ${clientId}...`);

    let client;
    try {
      client = mqtt.connect(config.brokerUrl, {
        clientId,
        clean: true,
        protocolVersion: 4,
        connectTimeout: 8000,
        reconnectPeriod: 5000,
        keepalive: 30,
      });
      clientRef.current = client;

      client.on('connect', () => {
        if (configRef.current.sourceMode !== 'live') return;
        setConnStatus('connected');
        setConnLabel('Terhubung MQTT');
        addLog('SYS', shortBrokerHost(configRef.current.brokerUrl), 'Koneksi WebSocket MQTT berhasil.');
        showToast('Terhubung ke Broker MQTT.', 'success');

        const activeTopics = buildTopics(configRef.current.topicPrefix);
        client.subscribe([activeTopics.sensor, activeTopics.status], { qos: 0 }, (err) => {
          if (err) {
            addLog('SYS', 'SUBSCRIBE', `Gagal subscribe: ${err.message}`);
          } else {
            addLog('SYS', 'SUBSCRIBE', `${activeTopics.sensor} & ${activeTopics.status}`);
          }
        });
      });

      client.on('message', (topic, message, packet) => {
        if (configRef.current.sourceMode !== 'live') return;
        const payloadStr = message.toString();
        const isRetained = Boolean(packet?.retain);
        const activeTopics = buildTopics(configRef.current.topicPrefix);

        if (!isRetained) {
          markWemosAlive();
        }

        if (topic === activeTopics.sensor) {
          handleSensorPayload(payloadStr, topic);
        } else if (topic === activeTopics.status) {
          handleStatusPayload(payloadStr, topic, { retained: isRetained });
        }
      });

      client.on('reconnect', () => {
        if (configRef.current.sourceMode !== 'live') return;
        setConnStatus('connecting');
        setConnLabel('Menghubungkan ulang...');
      });

      client.on('offline', () => {
        if (configRef.current.sourceMode !== 'live') return;
        clearPendingAck();
        setConnStatus('disconnected');
        setConnLabel('Offline');
      });

      client.on('error', (err) => {
        if (configRef.current.sourceMode !== 'live') return;
        clearPendingAck();
        setConnStatus('disconnected');
        setConnLabel('Gagal Terhubung');
        addLog('SYS', 'ERROR', err.message || 'Gagal terhubung ke broker MQTT.');
      });
    } catch (err) {
      setConnStatus('disconnected');
      setConnLabel('URL Tidak Valid');
      addLog('SYS', 'ERROR', err.message || 'URL broker tidak valid.');
    }

    return () => {
      clearPendingAck();
      if (client) {
        try {
          client.end(true);
        } catch {
          // Ignore teardown error
        }
      }
      clientRef.current = null;
    };
  }, [
    config.sourceMode,
    config.brokerUrl,
    config.topicPrefix,
    addLog,
    clearPendingAck,
    disconnectMqtt,
    handleSensorPayload,
    handleStatusPayload,
    markWemosAlive,
    showToast,
    simApplyAutoLogic,
    stopSimulator,
  ]);

  // 2500 Hz Web Audio Piezo Alarm
  const playBeep = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = 'square';
      osc.frequency.value = 2500;
      gain.gain.setValueAtTime(0.04, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.19);
    } catch {
      // Ignore blocked browser audio
    }
  }, []);

  useEffect(() => {
    if (audioTimerRef.current) {
      clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }

    if (audioEnabled && deviceStatus.alarm === 'AKTIF') {
      playBeep();
      audioTimerRef.current = setInterval(playBeep, 1500);
    }

    return () => {
      if (audioTimerRef.current) {
        clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
    };
  }, [audioEnabled, deviceStatus.alarm, playBeep]);

  // Commands
  const setSourceMode = useCallback((sourceMode) => {
    setConfig((prev) => (prev.sourceMode === sourceMode ? prev : { ...prev, sourceMode }));
  }, []);

  const toggleGrade = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      grade: prev.grade === 'paper' ? 'carbon' : 'paper',
    }));
  }, []);

  const toggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      if (next) {
        try {
          if (!audioCtxRef.current) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              audioCtxRef.current = new AudioCtx();
            }
          }
          if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume();
          }
        } catch {
          // Ignore browser audio policy errors
        }
      }
      showToast(
        next ? 'Suara alarm browser 2.500 Hz diaktifkan.' : 'Suara alarm browser dimatikan.',
        'info'
      );
      return next;
    });
  }, [showToast]);

  const startCommandAckTimer = useCallback(
    (label) => {
      clearPendingAck();
      setPendingCommand(label);
      ackTimerRef.current = setTimeout(() => {
        ackTimerRef.current = null;
        setPendingCommand(null);
        setDeviceStatus({ ...lastConfirmedStatusRef.current });
        addLog(
          'SYS',
          'TIMEOUT',
          `Tidak ada balasan status dari Wemos untuk perintah ${label}.`
        );
        showToast(
          'Belum ada balasan dari Wemos. Pastikan perangkat menyala & terhubung Wi-Fi/MQTT.',
          'warn'
        );
      }, COMMAND_ACK_TIMEOUT_MS);
    },
    [addLog, clearPendingAck, showToast]
  );

  const publishMode = useCallback(
    (targetMode) => {
      const topics = buildTopics(configRef.current.topicPrefix);
      if (configRef.current.sourceMode === 'sim') {
        addLog('PUB', topics.mode, targetMode);
        const curTemp = simStateRef.current.temp;
        let nextRelay = deviceStatusRef.current.relay;
        let nextAlarm = 'MATI';
        if (targetMode === 'AUTO') {
          const panas = curTemp >= configRef.current.threshold;
          nextRelay = panas ? 'ON' : 'OFF';
          nextAlarm = panas ? 'AKTIF' : 'MATI';
        }
        handleStatusPayload(
          JSON.stringify({ mode: targetMode, relay: nextRelay, alarm: nextAlarm }),
          topics.status
        );
        showToast(`Mode sistem diubah ke ${targetMode}.`, 'success');
        return;
      }

      if (!clientRef.current || !clientRef.current.connected) {
        showToast('Belum terhubung ke Broker MQTT.', 'warn');
        return;
      }

      clientRef.current.publish(topics.mode, targetMode, { qos: 0, retain: false });
      addLog('PUB', topics.mode, targetMode);
      setDeviceStatus((prev) => ({
        ...prev,
        mode: targetMode,
        alarm: targetMode === 'MANUAL' ? 'MATI' : prev.alarm,
      }));
      startCommandAckTimer(`mode ${targetMode}`);
      showToast(`Perintah mode ${targetMode} dikirim ke Wemos.`, 'info');
    },
    [addLog, handleStatusPayload, showToast, startCommandAckTimer]
  );

  const publishRelay = useCallback(
    (targetRelay) => {
      if (deviceStatusRef.current.mode !== 'MANUAL') {
        showToast('Ubah ke mode MANUAL terlebih dahulu untuk mengatur relay.', 'warn');
        return;
      }

      const topics = buildTopics(configRef.current.topicPrefix);
      if (configRef.current.sourceMode === 'sim') {
        addLog('PUB', topics.relay, targetRelay);
        handleStatusPayload(
          JSON.stringify({
            mode: 'MANUAL',
            relay: targetRelay,
            alarm: deviceStatusRef.current.alarm,
          }),
          topics.status
        );
        showToast(`Relay Kipas diatur ke ${targetRelay}.`, 'success');
        return;
      }

      if (!clientRef.current || !clientRef.current.connected) {
        showToast('Belum terhubung ke Broker MQTT.', 'warn');
        return;
      }

      clientRef.current.publish(topics.relay, targetRelay, { qos: 0, retain: false });
      addLog('PUB', topics.relay, targetRelay);
      setDeviceStatus((prev) => ({ ...prev, relay: targetRelay }));
      startCommandAckTimer(`relay ${targetRelay}`);
      showToast(`Perintah Relay ${targetRelay} dikirim ke Wemos.`, 'info');
    },
    [addLog, handleStatusPayload, showToast, startCommandAckTimer]
  );

  const publishBuzzer = useCallback(
    (targetBuzzer) => {
      if (deviceStatusRef.current.mode !== 'MANUAL') {
        showToast('Ubah ke mode MANUAL terlebih dahulu untuk mengatur buzzer.', 'warn');
        return;
      }

      const nextAlarm = targetBuzzer === 'ON' ? 'AKTIF' : 'MATI';
      const topics = buildTopics(configRef.current.topicPrefix);
      if (configRef.current.sourceMode === 'sim') {
        addLog('PUB', topics.buzzer, targetBuzzer);
        handleStatusPayload(
          JSON.stringify({
            mode: 'MANUAL',
            relay: deviceStatusRef.current.relay,
            alarm: nextAlarm,
          }),
          topics.status
        );
        showToast(`Buzzer diatur ke ${targetBuzzer}.`, 'success');
        return;
      }

      if (!clientRef.current || !clientRef.current.connected) {
        showToast('Belum terhubung ke Broker MQTT.', 'warn');
        return;
      }

      clientRef.current.publish(topics.buzzer, targetBuzzer, { qos: 0, retain: false });
      addLog('PUB', topics.buzzer, targetBuzzer);
      setDeviceStatus((prev) => ({ ...prev, alarm: nextAlarm }));
      startCommandAckTimer(`buzzer ${targetBuzzer}`);
      showToast(`Perintah Buzzer ${targetBuzzer} dikirim ke Wemos.`, 'info');
    },
    [addLog, handleStatusPayload, showToast, startCommandAckTimer]
  );

  // Simulator controls
  const setSimTemp = useCallback(
    (temp) => {
      const clamped = Math.max(15, Math.min(45, Number(temp)));
      setSimState((prev) => ({ ...prev, temp: clamped }));
      const topics = buildTopics(configRef.current.topicPrefix);
      handleSensorPayload(
        JSON.stringify({ suhu: Number(clamped.toFixed(1)), lembab: Number(simStateRef.current.hum.toFixed(1)) }),
        topics.sensor
      );
      simApplyAutoLogic(clamped, deviceStatusRef.current.mode, deviceStatusRef.current);
    },
    [handleSensorPayload, simApplyAutoLogic]
  );

  const setSimHum = useCallback(
    (hum) => {
      const clamped = Math.max(20, Math.min(90, Number(hum)));
      setSimState((prev) => ({ ...prev, hum: clamped }));
      const topics = buildTopics(configRef.current.topicPrefix);
      handleSensorPayload(
        JSON.stringify({ suhu: Number(simStateRef.current.temp.toFixed(1)), lembab: Number(clamped.toFixed(1)) }),
        topics.sensor
      );
    },
    [handleSensorPayload]
  );

  const applySimPreset = useCallback(
    (temp, hum) => {
      const nextT = Number(temp);
      const nextH = Number(hum);
      setSimState((prev) => ({ ...prev, temp: nextT, hum: nextH }));
      const topics = buildTopics(configRef.current.topicPrefix);
      handleSensorPayload(
        JSON.stringify({ suhu: Number(nextT.toFixed(1)), lembab: Number(nextH.toFixed(1)) }),
        topics.sensor
      );
      simApplyAutoLogic(nextT, deviceStatusRef.current.mode, deviceStatusRef.current);
    },
    [handleSensorPayload, simApplyAutoLogic]
  );

  const toggleSimAutoDrift = useCallback(() => {
    setSimState((prev) => ({ ...prev, autoDrift: !prev.autoDrift }));
  }, []);

  const triggerManualSample = useCallback(() => {
    const topics = buildTopics(configRef.current.topicPrefix);
    handleSensorPayload(
      JSON.stringify({
        suhu: Number(simStateRef.current.temp.toFixed(1)),
        lembab: Number(simStateRef.current.hum.toFixed(1)),
      }),
      topics.sensor
    );
    simApplyAutoLogic(simStateRef.current.temp, deviceStatusRef.current.mode, deviceStatusRef.current);
  }, [handleSensorPayload, simApplyAutoLogic]);

  const updateBrokerSettings = useCallback(
    ({ brokerUrl, topicPrefix, threshold }) => {
      const cleanPrefix = topicPrefix.trim().replace(/^\/+|\/+$/g, '');
      const cleanThreshold = Number(threshold);
      setConfig((prev) => ({
        ...prev,
        brokerUrl: brokerUrl.trim(),
        topicPrefix: cleanPrefix,
        threshold: cleanThreshold,
      }));
      if (configRef.current.sourceMode === 'sim') {
        const panas = simStateRef.current.temp >= cleanThreshold;
        if (deviceStatusRef.current.mode === 'AUTO') {
          const topics = buildTopics(cleanPrefix);
          handleStatusPayload(
            JSON.stringify({
              mode: 'AUTO',
              relay: panas ? 'ON' : 'OFF',
              alarm: panas ? 'AKTIF' : 'MATI',
            }),
            topics.status
          );
        }
      }
      showToast('Konfigurasi MQTT & ambang suhu disimpan.', 'success');
    },
    [handleStatusPayload, showToast]
  );

  const toggleChartPaused = useCallback(() => {
    setChartPaused((prev) => !prev);
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('Riwayat grafik direset.', 'info');
  }, [showToast]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const stats = useMemo(() => {
    const tempOverThreshold = telemetry.suhu !== null && telemetry.suhu >= config.threshold;
    const isOverheat =
      tempOverThreshold ||
      (deviceStatus.mode === 'AUTO' && deviceStatus.alarm === 'AKTIF');
    const isBuzzerTest =
      deviceStatus.mode === 'MANUAL' && deviceStatus.alarm === 'AKTIF' && !tempOverThreshold;

    if (history.length === 0) {
      return {
        minTemp: null,
        maxTemp: null,
        avgTemp: null,
        avgHum: null,
        isOverheat,
        isBuzzerTest,
      };
    }

    const temps = history.map((h) => h.suhu);
    const hums = history.map((h) => h.lembab);
    const sumT = temps.reduce((a, b) => a + b, 0);
    const sumH = hums.reduce((a, b) => a + b, 0);

    return {
      minTemp: Math.min(...temps),
      maxTemp: Math.max(...temps),
      avgTemp: sumT / temps.length,
      avgHum: sumH / hums.length,
      isOverheat,
      isBuzzerTest,
    };
  }, [config.threshold, deviceStatus.alarm, deviceStatus.mode, history, telemetry.suhu]);

  const topics = useMemo(() => buildTopics(config.topicPrefix), [config.topicPrefix]);

  return {
    config,
    topics,
    connStatus,
    connLabel,
    wemosStatus,
    pendingCommand,
    telemetry,
    deviceStatus,
    history,
    chartPaused,
    logs,
    simState,
    audioEnabled,
    toasts,
    stats,
    dismissToast,
    showToast,
    setSourceMode,
    toggleGrade,
    toggleAudio,
    publishMode,
    publishRelay,
    publishBuzzer,
    setSimTemp,
    setSimHum,
    applySimPreset,
    toggleSimAutoDrift,
    triggerManualSample,
    updateBrokerSettings,
    toggleChartPaused,
    clearHistory,
    clearLogs,
  };
}
