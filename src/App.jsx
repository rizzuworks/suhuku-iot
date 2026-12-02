import { useState } from 'react';
import { useSuhukuSystem } from './hooks/useSuhukuSystem';
import TopCommandBar from './components/TopCommandBar';
import BottomNavBar from './components/BottomNavBar';
import OverheatAlertBar from './components/OverheatAlertBar';
import LinearMeterCard from './components/LinearMeterCard';
import StatusBentoCard from './components/StatusBentoCard';
import ActuatorControlBank from './components/ActuatorControlBank';
import SimulatorWorkbench from './components/SimulatorWorkbench';
import StripChartRecorder from './components/StripChartRecorder';
import MqttLogInspector from './components/MqttLogInspector';
import QuickSpecBentoCard from './components/QuickSpecBentoCard';
import HardwareArchitectureView from './components/HardwareArchitectureView';
import BrokerSettingsDrawer from './components/BrokerSettingsDrawer';
import ToastStack from './components/ToastStack';

export default function App() {
  const [activeTab, setActiveTab] = useState('console');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    config,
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
  } = useSuhukuSystem();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-chassis)] text-[var(--ink)] pb-[74px]">
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:bg-[var(--accent)] focus:px-3.5 focus:py-2 focus:text-[13px] focus:font-medium focus:text-[var(--accent-ink)]"
      >
        Lompat ke ruang kerja utama
      </a>

      <TopCommandBar
        sourceMode={config.sourceMode}
        onSourceModeChange={setSourceMode}
        connStatus={connStatus}
        connLabel={connLabel}
        audioEnabled={audioEnabled}
        onToggleAudio={toggleAudio}
        grade={config.grade}
        onToggleGrade={toggleGrade}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main
        id="main-workspace"
        className="mx-auto w-full max-w-[1320px] flex-1 px-3 py-4 sm:px-4 sm:py-6 lg:px-8"
      >
        <div key={activeTab} className="animate-view-enter">
          {/* Console Tight Bento Grid */}
          {activeTab === 'console' && (
            <div className="bento-grid grid-cols-1 lg:grid-cols-12">
              {(stats.isOverheat || stats.isBuzzerTest) && (
                <div className="lg:col-span-12">
                  <OverheatAlertBar
                    visible={stats.isOverheat || stats.isBuzzerTest}
                    suhu={telemetry.suhu}
                    threshold={config.threshold}
                    mode={deviceStatus.mode}
                    alarm={deviceStatus.alarm}
                    isBuzzerTest={stats.isBuzzerTest}
                    onSwitchManual={() => publishMode('MANUAL')}
                    onMuteBuzzer={() => publishBuzzer('OFF')}
                  />
                </div>
              )}

              {/* Row 1: Suhu (5) + Kelembaban (4) + Status Sistem Uniform (3) */}
              <div className="lg:col-span-5">
                <LinearMeterCard
                  kind="temp"
                  title="Suhu Ruangan"
                  value={telemetry.suhu}
                  prevValue={telemetry.prevSuhu}
                  unit="°C"
                  threshold={config.threshold}
                />
              </div>

              <div className="lg:col-span-4">
                <LinearMeterCard
                  kind="hum"
                  title="Kelembaban Relatif"
                  value={telemetry.lembab}
                  prevValue={telemetry.prevLembab}
                  unit="% RH"
                />
              </div>

              <div className="lg:col-span-3">
                <StatusBentoCard
                  telemetry={telemetry}
                  isOverheat={stats.isOverheat}
                  connStatus={connStatus}
                  connLabel={connLabel}
                  wemosStatus={wemosStatus}
                  sourceMode={config.sourceMode}
                  brokerUrl={config.brokerUrl}
                  threshold={config.threshold}
                  onEnableSim={() => setSourceMode('sim')}
                />
              </div>

              {/* Row 2: Unified Actuator Control Deck (4) + Hybrid Chart (8) */}
              <div className="lg:col-span-4">
                <ActuatorControlBank
                  mode={deviceStatus.mode}
                  relay={deviceStatus.relay}
                  alarm={deviceStatus.alarm}
                  pendingCommand={pendingCommand}
                  onPublishMode={publishMode}
                  onPublishRelay={publishRelay}
                  onPublishBuzzer={publishBuzzer}
                />
              </div>

              <div className="lg:col-span-8">
                <StripChartRecorder
                  history={history}
                  threshold={config.threshold}
                  stats={stats}
                  chartPaused={chartPaused}
                  onTogglePause={toggleChartPaused}
                  onClearHistory={clearHistory}
                  compact
                  onOpenFullRecorder={() => setActiveTab('recorder')}
                />
              </div>

              {/* Row 3: Simulator + Bus OR Bus + Quick Hardware Spec */}
              {config.sourceMode === 'sim' ? (
                <>
                  <div className="lg:col-span-7">
                    <SimulatorWorkbench
                      simState={simState}
                      threshold={config.threshold}
                      onTempChange={setSimTemp}
                      onHumChange={setSimHum}
                      onApplyPreset={applySimPreset}
                      onToggleDrift={toggleSimAutoDrift}
                      onTriggerSample={triggerManualSample}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <MqttLogInspector
                      logs={logs}
                      onClearLogs={clearLogs}
                      onShowToast={showToast}
                      compact
                      onOpenFullBus={() => setActiveTab('bus')}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="lg:col-span-8">
                    <MqttLogInspector
                      logs={logs}
                      onClearLogs={clearLogs}
                      onShowToast={showToast}
                      compact
                      onOpenFullBus={() => setActiveTab('bus')}
                    />
                  </div>
                  <div className="lg:col-span-4">
                    <QuickSpecBentoCard
                      topicPrefix={config.topicPrefix}
                      onOpenArchitecture={() => setActiveTab('datasheet')}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Analitik View */}
          {activeTab === 'recorder' && (
            <StripChartRecorder
              history={history}
              threshold={config.threshold}
              stats={stats}
              chartPaused={chartPaused}
              onTogglePause={toggleChartPaused}
              onClearHistory={clearHistory}
            />
          )}

          {/* Log MQTT View */}
          {activeTab === 'bus' && (
            <div className="bento-grid grid-cols-1">
              <MqttLogInspector
                logs={logs}
                onClearLogs={clearLogs}
                onShowToast={showToast}
              />
            </div>
          )}

          {/* Arsitektur View */}
          {activeTab === 'datasheet' && (
            <HardwareArchitectureView
              config={config}
              telemetry={telemetry}
              deviceStatus={deviceStatus}
              connStatus={connStatus}
            />
          )}
        </div>
      </main>

      <BottomNavBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        logCount={logs.length}
      />

      <BrokerSettingsDrawer
        open={settingsOpen}
        config={config}
        onClose={() => setSettingsOpen(false)}
        onSave={updateBrokerSettings}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
