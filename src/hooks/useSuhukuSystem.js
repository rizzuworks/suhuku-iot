import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mqtt from 'mqtt';
import {
  DEFAULT_CONFIG,
  MAX_HISTORY_POINTS,
  MAX_LOGS,
  SIM_INTERVAL_MS,
  STORAGE_KEY,
  buildTopics,
} from '../constants/suhukuData';

function loadInitialConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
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

  const handleStatusPayload = useCallback(
    (payloadStr, topicName) => {
      try {
        const data = JSON.parse(payloadStr);
        setDeviceStatus((prev) => ({
          mode: data.mode === 'AUTO' || data.mode === 'MANUAL' ? data.mode : prev.mode,
          relay: data.relay === 'ON' || data.relay === 'OFF' ? data.relay : prev.relay,
          alarm: data.alarm === 'AKTIF' || data.alarm === 'MATI' ? data.alarm : prev.alarm,
        }));
        addLog('SUB', topicName, payloadStr);
      } catch {
        addLog('SYS', topicName, `Payload status tidak valid: ${payloadStr}`);
      }
    },
    [addLog]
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

  // Main Connection / Simulator Effect
  useEffect(() => {
    const topics = buildTopics(config.topicPrefix);

    if (config.sourceMode === 'sim') {
      disconnectMqtt();
      stopSimulator();
      setConnStatus('sim');
      setConnLabel('Mode Simulasi');
      addLog('SYS', 'SIMULATOR', 'Simulator Wemos D1 Mini aktif (interval pembacaan 5 detik).');

      const curTemp = simStateRef.current.temp;
      const curHum = simStateRef.current.hum;
      const curMode = deviceStatusRef.current.mode;
      const panas = curTemp >= config.threshold;
      const initRelay = curMode === 'AUTO' ? (panas ? 'ON' : 'OFF') : deviceStatusRef.current.relay;
      const initAlarm = curMode === 'AUTO' ? (panas ? 'AKTIF' : 'MATI') : 'MATI';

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

    const clientId = `suhuku-web-${Math.random().toString(16).slice(2, 10)}`;
    setConnStatus('connecting');
    setConnLabel('Menghubungkan...');
    addLog('SYS', config.brokerUrl, `Menghubungkan sebagai ${clientId}...`);

    let client;
    try {
      client = mqtt.connect(config.brokerUrl, {
        clientId,
        clean: true,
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

      client.on('message', (topic, message) => {
        if (configRef.current.sourceMode !== 'live') return;
        const payloadStr = message.toString();
        const activeTopics = buildTopics(configRef.current.topicPrefix);
        if (topic === activeTopics.sensor) {
          handleSensorPayload(payloadStr, topic);
        } else if (topic === activeTopics.status) {
          handleStatusPayload(payloadStr, topic);
        }
      });

      client.on('reconnect', () => {
        if (configRef.current.sourceMode !== 'live') return;
        setConnStatus('connecting');
        setConnLabel('Menghubungkan ulang...');
      });

      client.on('offline', () => {
        if (configRef.current.sourceMode !== 'live') return;
        setConnStatus('disconnected');
        setConnLabel('Offline');
      });

      client.on('error', (err) => {
        if (configRef.current.sourceMode !== 'live') return;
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
    disconnectMqtt,
    handleSensorPayload,
    handleStatusPayload,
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
      showToast(
        next ? 'Suara alarm browser 2.500 Hz diaktifkan.' : 'Suara alarm browser dimatikan.',
        'info'
      );
      return next;
    });
  }, [showToast]);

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
      showToast(`Perintah mode ${targetMode} dikirim ke Wemos.`, 'info');
    },
    [addLog, handleStatusPayload, showToast]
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
          JSON.stringify({ mode: 'MANUAL', relay: targetRelay, alarm: 'MATI' }),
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
      showToast(`Perintah Relay ${targetRelay} dikirim ke Wemos.`, 'info');
    },
    [addLog, handleStatusPayload, showToast]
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
    const isOverheat =
      deviceStatus.alarm === 'AKTIF' ||
      (telemetry.suhu !== null && telemetry.suhu >= config.threshold);

    if (history.length === 0) {
      return {
        minTemp: null,
        maxTemp: null,
        avgTemp: null,
        avgHum: null,
        isOverheat,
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
    };
  }, [config.threshold, deviceStatus.alarm, history, telemetry.suhu]);

  const topics = useMemo(() => buildTopics(config.topicPrefix), [config.topicPrefix]);

  return {
    config,
    topics,
    connStatus,
    connLabel,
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
