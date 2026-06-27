/**
 * Connect Screen — Device discovery and connection using ConnectionManager.
 * Supports Bluetooth, BLE, WiFi scanning + direct USB Serial (Web only).
 */
import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bluetooth, Wifi, Radio, RefreshCw, ChevronRight,
  CheckCircle2, Signal, Zap, AlertCircle, Power, Usb, Cable,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Shadows } from '../src/constants/theme';
import { useConnectionStore } from '../src/store/connectionStore';
import { connectionManager } from '../src/core/bluetooth/manager';

export default function ConnectScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const router = useRouter();

  const {
    status, device, availableDevices, error,
    setStatus, setDevice, setAvailableDevices, addSavedDevice, setError, disconnect,
  } = useConnectionStore();

  const [scanning, setScanning] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [connectingUsb, setConnectingUsb] = useState(false);
  const [baudRate, setBaudRate] = useState(9600);
  const isConnected = status === 'connected';

  // Check if Web Serial is available
  const serialSupported = Platform.OS === 'web' && connectionManager.isSerialSupported();

  // Listen for connection status changes
  useEffect(() => {
    const unsub = connectionManager.onStatusChange((newStatus) => {
      setStatus(newStatus);
    });
    return unsub;
  }, [setStatus]);

  const handleScan = useCallback(async () => {
    setScanning(true);
    setError(null);
    try {
      const devices = await connectionManager.scanDevices();
      setAvailableDevices(devices);
    } catch (err: any) {
      setError(err.message || 'Scan failed');
    } finally {
      setScanning(false);
    }
  }, [setAvailableDevices, setError]);

  const handleConnect = useCallback(async (dev: any) => {
    if (connectingId) return;
    setConnectingId(dev.id);
    setError(null);

    try {
      await connectionManager.connect(dev);
      setDevice(dev);
      addSavedDevice(dev);

      // Test connection
      const ok = await connectionManager.testConnection();
      if (!ok) {
        Alert.alert('Warning', 'Connected but the test command did not receive a response. The plotter may not be ready.');
      }
    } catch (err: any) {
      setError(err.message || 'Connection failed');
      Alert.alert('Connection Failed', err.message || 'Could not connect to device.');
    } finally {
      setConnectingId(null);
    }
  }, [connectingId, setDevice, addSavedDevice, setError]);

  /**
   * Connect via USB Serial (Web only).
   * Triggers the browser's native serial port picker.
   */
  const handleConnectUsb = useCallback(async () => {
    if (connectingUsb) return;
    setConnectingUsb(true);
    setError(null);

    try {
      const dev = await connectionManager.connectSerial(baudRate);
      if (dev) {
        setDevice(dev);
        addSavedDevice(dev);

        // Test connection
        const ok = await connectionManager.testConnection();
        if (!ok) {
          if (Platform.OS === 'web') {
            window.alert('Connected, but the plotter did not respond to the test command. It may still work for cutting.');
          } else {
            Alert.alert('Warning', 'Connected but the test command did not receive a response.');
          }
        }
      }
      // dev === null means user cancelled the picker — do nothing
    } catch (err: any) {
      const msg = err.message || 'USB connection failed';
      setError(msg);
      if (Platform.OS === 'web') {
        window.alert(`USB Connection Failed: ${msg}`);
      } else {
        Alert.alert('Connection Failed', msg);
      }
    } finally {
      setConnectingUsb(false);
    }
  }, [connectingUsb, baudRate, setDevice, addSavedDevice, setError]);

  const handleDisconnect = useCallback(async () => {
    await connectionManager.disconnect();
    disconnect();
  }, [disconnect]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'bluetooth': return Bluetooth;
      case 'ble': return Radio;
      case 'wifi': return Wifi;
      case 'usb': return Usb;
      default: return Zap;
    }
  };

  const getSignalBars = (rssi: number) => {
    if (rssi > -40) return 4;
    if (rssi > -55) return 3;
    if (rssi > -70) return 2;
    return 1;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'bluetooth': return c.primary;
      case 'ble': return c.accent;
      case 'wifi': return c.success;
      case 'usb': return c.warning;
      default: return c.warning;
    }
  };

  // Baud rate options
  const BAUD_RATES = [9600, 19200, 38400, 57600, 115200];

  // Auto-scan on mount
  useEffect(() => {
    if (availableDevices.length === 0) {
      handleScan();
    }
  }, []);

  return (
    <ScrollView style={[s.root, { backgroundColor: c.background }]} contentContainerStyle={s.content}>
      {/* Current Connection */}
      {isConnected && device && (
        <View style={[s.connCard, { backgroundColor: c.successMuted, borderColor: c.success }]}>
          <View style={s.connRow}>
            <CheckCircle2 size={24} color={c.success} />
            <View style={s.connInfo}>
              <Text style={[s.connName, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>
                {device.name}
              </Text>
              <Text style={[s.connDetail, { color: c.textSecondary, fontFamily: Typography.fonts.mono }]}>
                {device.type.toUpperCase()} · {device.address}
              </Text>
              {connectionManager.isUsbConnection() && (
                <View style={[s.usbLiveBadge, { backgroundColor: c.successMuted }]}>
                  <View style={[s.liveDot, { backgroundColor: c.success }]} />
                  <Text style={[s.usbLiveText, { color: c.success, fontFamily: Typography.fonts.mono }]}>
                    LIVE USB · {baudRate} baud
                  </Text>
                </View>
              )}
            </View>
          </View>
          <View style={s.connActions}>
            <TouchableOpacity
              style={[s.testBtn, { backgroundColor: c.primaryMuted }]}
              onPress={async () => {
                const ok = await connectionManager.testConnection();
                if (Platform.OS === 'web') {
                  window.alert(ok ? 'Test Passed ✓ — Plotter is ready.' : 'Test Failed ✗ — No response from plotter.');
                } else {
                  Alert.alert(ok ? 'Test Passed ✓' : 'Test Failed ✗', ok ? 'Plotter is ready.' : 'No response from plotter.');
                }
              }}
            >
              <Zap size={14} color={c.primary} />
              <Text style={[s.testTxt, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>Test</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.discBtn, { backgroundColor: c.dangerMuted }]} onPress={handleDisconnect}>
              <Power size={14} color={c.danger} />
              <Text style={[s.discTxt, { color: c.danger, fontFamily: Typography.fonts.bodyMedium }]}>Disconnect</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ═══════════════ USB Serial Connect (Web only) ═══════════════ */}
      {serialSupported && !isConnected && (
        <View style={[s.usbSection, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={s.usbHeader}>
            <View style={[s.usbIconWrap, { backgroundColor: `${c.warning}20` }]}>
              <Cable size={22} color={c.warning} />
            </View>
            <View style={s.usbHeaderText}>
              <Text style={[s.usbTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>
                USB / Serial Connection
              </Text>
              <Text style={[s.usbSubtitle, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
                Connect your plotter directly via USB cable
              </Text>
            </View>
          </View>

          {/* Baud Rate Selector */}
          <Text style={[s.baudLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>
            BAUD RATE
          </Text>
          <View style={s.baudRow}>
            {BAUD_RATES.map((rate) => (
              <TouchableOpacity
                key={rate}
                style={[
                  s.baudChip,
                  {
                    backgroundColor: baudRate === rate ? c.warningMuted : c.surfaceElevated,
                    borderColor: baudRate === rate ? c.warning : c.border,
                  },
                ]}
                onPress={() => setBaudRate(rate)}
              >
                <Text
                  style={[
                    s.baudChipTxt,
                    {
                      color: baudRate === rate ? c.warning : c.textMuted,
                      fontFamily: baudRate === rate ? Typography.fonts.monoMedium : Typography.fonts.mono,
                    },
                  ]}
                >
                  {rate}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Connect Button */}
          <TouchableOpacity onPress={handleConnectUsb} disabled={connectingUsb} activeOpacity={0.85}>
            <LinearGradient
              colors={['#F59E0B', '#D97706'] as any}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.usbConnectBtn}
            >
              {connectingUsb ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Usb size={18} color="#FFF" />
              )}
              <Text style={[s.usbConnectTxt, { fontFamily: Typography.fonts.bodySemibold }]}>
                {connectingUsb ? 'Connecting...' : 'Connect via USB'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={[s.usbHint, { color: c.textMuted, fontFamily: Typography.fonts.body }]}>
            Requires Chrome, Edge, or Brave browser. Your plotter must be powered on and connected via USB cable.
          </Text>
        </View>
      )}

      {/* Scan Button */}
      <TouchableOpacity onPress={handleScan} disabled={scanning} activeOpacity={0.85}>
        <LinearGradient colors={c.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.scanBtn}>
          {scanning ? <ActivityIndicator color="#FFF" size="small" /> : <RefreshCw size={18} color="#FFF" />}
          <Text style={[s.scanTxt, { fontFamily: Typography.fonts.bodySemibold }]}>
            {scanning ? 'Scanning...' : 'Scan for Devices'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Error */}
      {error && (
        <View style={[s.errCard, { backgroundColor: c.dangerMuted, borderColor: c.danger }]}>
          <AlertCircle size={16} color={c.danger} />
          <Text style={[s.errTxt, { color: c.danger, fontFamily: Typography.fonts.body }]}>{error}</Text>
        </View>
      )}

      {/* Available Devices */}
      {availableDevices.length > 0 && (
        <>
          <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>
            AVAILABLE DEVICES ({availableDevices.length})
          </Text>
          <View style={[s.deviceList, { backgroundColor: c.surface, borderColor: c.border }]}>
            {availableDevices.map((dev, idx) => {
              const TypeIcon = getTypeIcon(dev.type);
              const typeColor = getTypeColor(dev.type);
              const isThis = device?.id === dev.id && isConnected;
              const isLoading = connectingId === dev.id;
              const bars = getSignalBars(dev.signalStrength || -60);
              const isLast = idx === availableDevices.length - 1;

              return (
                <TouchableOpacity
                  key={dev.id}
                  style={[s.devItem, !isLast && { borderBottomColor: c.border, borderBottomWidth: 0.5 }]}
                  onPress={() => handleConnect(dev)}
                  disabled={isThis || isLoading}
                  activeOpacity={0.7}
                >
                  {/* Icon */}
                  <View style={[s.devIcon, { backgroundColor: `${typeColor}15` }]}>
                    <TypeIcon size={18} color={typeColor} />
                  </View>

                  {/* Info */}
                  <View style={s.devInfo}>
                    <Text style={[s.devName, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>{dev.name}</Text>
                    <View style={s.devMeta}>
                      <View style={[s.typeBadge, { backgroundColor: `${typeColor}20` }]}>
                        <Text style={[s.typeTxt, { color: typeColor, fontFamily: Typography.fonts.bodyMedium }]}>
                          {dev.type.toUpperCase()}
                        </Text>
                      </View>
                      {dev.paired && (
                        <View style={[s.typeBadge, { backgroundColor: c.primaryMuted }]}>
                          <Text style={[s.typeTxt, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>Paired</Text>
                        </View>
                      )}
                      <Text style={[s.devAddr, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                        {dev.address}
                      </Text>
                    </View>
                  </View>

                  {/* Signal + Action */}
                  <View style={s.devRight}>
                    <View style={s.signal}>
                      {[1, 2, 3, 4].map((b) => (
                        <View key={b} style={[s.bar, { height: 4 + b * 3, backgroundColor: b <= bars ? c.success : c.border }]} />
                      ))}
                    </View>
                    {isLoading ? (
                      <ActivityIndicator size="small" color={c.primary} />
                    ) : isThis ? (
                      <CheckCircle2 size={18} color={c.success} />
                    ) : (
                      <ChevronRight size={16} color={c.textMuted} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {/* Empty scan */}
      {!scanning && availableDevices.length === 0 && (
        <View style={[s.emptyCard, { borderColor: c.border }]}>
          <Signal size={36} color={c.textMuted} strokeWidth={1.2} />
          <Text style={[s.emptyTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>
            No devices found
          </Text>
          <Text style={[s.emptyDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
            Make sure your plotter is powered on{'\n'}and Bluetooth or WiFi is enabled
          </Text>
        </View>
      )}

      {/* Help Text */}
      <View style={[s.helpCard, { backgroundColor: c.surfaceElevated }]}>
        <Text style={[s.helpTitle, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>Connection Guide</Text>

        {serialSupported && (
          <View style={s.helpItem}>
            <View style={[s.helpDot, { backgroundColor: c.warning }]} />
            <Text style={[s.helpTxt, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              <Text style={{ fontFamily: Typography.fonts.bodySemibold }}>USB Serial</Text> — Direct USB cable, Chrome/Edge only, real-time HPGL
            </Text>
          </View>
        )}
        <View style={s.helpItem}>
          <View style={[s.helpDot, { backgroundColor: c.primary }]} />
          <Text style={[s.helpTxt, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
            <Text style={{ fontFamily: Typography.fonts.bodySemibold }}>Bluetooth Classic</Text> — Android only, legacy cutters
          </Text>
        </View>
        <View style={s.helpItem}>
          <View style={[s.helpDot, { backgroundColor: c.accent }]} />
          <Text style={[s.helpTxt, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
            <Text style={{ fontFamily: Typography.fonts.bodySemibold }}>BLE</Text> — iOS + Android, newer models
          </Text>
        </View>
        <View style={s.helpItem}>
          <View style={[s.helpDot, { backgroundColor: c.success }]} />
          <Text style={[s.helpTxt, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
            <Text style={{ fontFamily: Typography.fonts.bodySemibold }}>WiFi</Text> — Both platforms, network-enabled plotters
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },

  // Current connection card
  connCard: { padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 20 },
  connRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  connInfo: { flex: 1, marginLeft: 12 },
  connName: { fontSize: 17 },
  connDetail: { fontSize: 11, marginTop: 2 },
  connActions: { flexDirection: 'row', gap: 10 },
  testBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  testTxt: { fontSize: 14 },
  discBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  discTxt: { fontSize: 14 },

  // USB live badge
  usbLiveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  usbLiveText: { fontSize: 10 },

  // USB Section
  usbSection: { padding: 20, borderRadius: 20, borderWidth: 1, marginBottom: 20 },
  usbHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  usbIconWrap: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  usbHeaderText: { flex: 1 },
  usbTitle: { fontSize: 17, marginBottom: 2 },
  usbSubtitle: { fontSize: 13 },
  baudLabel: { fontSize: 11, letterSpacing: 0.8, marginBottom: 8, marginLeft: 2 },
  baudRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  baudChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  baudChipTxt: { fontSize: 12 },
  usbConnectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 15, borderRadius: 14, ...Shadows.md },
  usbConnectTxt: { color: '#FFF', fontSize: 16 },
  usbHint: { fontSize: 11, textAlign: 'center', marginTop: 12, lineHeight: 16 },

  // Scan
  scanBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16, borderRadius: 14, marginBottom: 20, ...Shadows.md },
  scanTxt: { color: '#FFF', fontSize: 16 },

  // Error
  errCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 16 },
  errTxt: { flex: 1, fontSize: 13 },

  // Devices list
  secLabel: { fontSize: 12, letterSpacing: 1, marginBottom: 10, marginLeft: 4 },
  deviceList: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 24 },
  devItem: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  devIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  devInfo: { flex: 1, marginLeft: 14 },
  devName: { fontSize: 15, marginBottom: 6 },
  devMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  typeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  typeTxt: { fontSize: 10 },
  devAddr: { fontSize: 10 },
  devRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  signal: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 3, borderRadius: 1.5 },

  // Empty state
  emptyCard: { alignItems: 'center', padding: 40, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', marginBottom: 20 },
  emptyTitle: { fontSize: 18, marginTop: 12, marginBottom: 6 },
  emptyDesc: { fontSize: 14, textAlign: 'center', lineHeight: 22 },

  // Help
  helpCard: { padding: 16, borderRadius: 14 },
  helpTitle: { fontSize: 15, marginBottom: 12 },
  helpItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  helpDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  helpTxt: { flex: 1, fontSize: 13, lineHeight: 20 },
});
