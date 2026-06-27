/**
 * Cut Preview Screen — Real preview with design data & cut estimation.
 */
import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Scissors, Gauge, Zap, RotateCcw, Layers, Ruler, Clock,
  AlertTriangle, CheckCircle2, Route, Database, ArrowLeft,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Shadows } from '../src/constants/theme';
import { useDesignStore } from '../src/store/designStore';
import { useConnectionStore } from '../src/store/connectionStore';
import {
  estimateCut, executeCut, formatTime, formatBytes,
  DEFAULT_CUT_SETTINGS,
  type CutSettings,
} from '../src/services/cuttingEngine';

export default function CutPreviewScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const router = useRouter();

  const { objects, canvas } = useDesignStore();
  const { status, device, completeJob } = useConnectionStore();
  const isConnected = status === 'connected';
  const objArray = useMemo(() => Object.values(objects).filter((o) => o.visible), [objects]);

  const [settings, setSettings] = useState<CutSettings>({ ...DEFAULT_CUT_SETTINGS });
  const [cutting, setCutting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  // Live estimate
  const estimate = useMemo(() => {
    if (objArray.length === 0) return null;
    return estimateCut(objArray, settings);
  }, [objArray, settings]);

  const handleStartCut = useCallback(async () => {
    if (!isConnected) {
      Alert.alert('Not Connected', 'Please connect a plotter first.', [
        { text: 'Connect', onPress: () => router.push('/connect') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    if (objArray.length === 0) {
      Alert.alert('Empty Design', 'Add objects to your design before cutting.');
      return;
    }

    setCutting(true);
    setProgress(0);

    try {
      const job = await executeCut(objArray, settings, (p, msg) => {
        setProgress(p);
        setStatusMsg(msg);
      });
      completeJob(job.id);
      Alert.alert('Cut Complete', `Successfully cut ${estimate?.totalCuts || 0} paths in ${formatTime(estimate?.estimatedTime || 0)}.`);
    } catch (err: any) {
      Alert.alert('Cut Failed', err.message || 'An error occurred during cutting.');
    } finally {
      setCutting(false);
      setProgress(0);
    }
  }, [isConnected, objArray, settings, estimate, router, completeJob]);

  const updateSetting = (key: keyof CutSettings, delta: number) => {
    setSettings((s) => {
      const limits: Record<string, [number, number]> = {
        speed: [10, 800],
        pressure: [10, 500],
        passes: [1, 10],
      };
      const [min, max] = limits[key] || [0, 1000];
      return { ...s, [key]: Math.min(max, Math.max(min, (s[key] as number) + delta)) };
    });
  };

  return (
    <ScrollView style={[s.root, { backgroundColor: c.background }]} contentContainerStyle={s.content}>
      {/* Preview Canvas */}
      <View style={[s.preview, { backgroundColor: c.canvasBackground, borderColor: c.border }]}>
        <Text style={[s.previewLabel, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
          Cut Preview — {canvas.width} × {canvas.height} {canvas.unit}
        </Text>

        {objArray.length > 0 ? (
          objArray.map((obj) => {
            const pct = (v: number) => `${(v / canvas.width) * 100}%`;
            const pctH = (v: number) => `${(v / canvas.height) * 100}%`;
            return (
              <View
                key={obj.id}
                style={{
                  position: 'absolute',
                  left: pct(obj.transform.x),
                  top: pctH(obj.transform.y),
                  width: pct(obj.size.width),
                  height: pctH(obj.size.height),
                  borderColor: c.canvasCutPath,
                  borderWidth: 2,
                  borderRadius: obj.type === 'circle' ? 9999 : 0,
                }}
              />
            );
          })
        ) : (
          <View style={s.emptyPreview}>
            <Scissors size={32} color={c.textMuted} strokeWidth={1.2} />
            <Text style={[s.emptyText, { color: c.textMuted, fontFamily: Typography.fonts.body }]}>No objects to cut</Text>
          </View>
        )}

        {/* Progress overlay */}
        {cutting && (
          <View style={s.progressOverlay}>
            <View style={[s.progressBar, { width: `${progress}%`, backgroundColor: c.success }]} />
            <Text style={[s.progressText, { fontFamily: Typography.fonts.monoMedium }]}>{Math.round(progress)}%</Text>
          </View>
        )}
      </View>

      {/* Estimate Badges */}
      {estimate && (
        <View style={s.infoRow}>
          <View style={[s.infoBadge, { backgroundColor: c.primaryMuted }]}>
            <Clock size={14} color={c.primary} />
            <Text style={[s.infoTxt, { color: c.primary, fontFamily: Typography.fonts.bodyMedium }]}>
              ~{formatTime(estimate.estimatedTime)}
            </Text>
          </View>
          <View style={[s.infoBadge, { backgroundColor: c.successMuted }]}>
            <Route size={14} color={c.success} />
            <Text style={[s.infoTxt, { color: c.success, fontFamily: Typography.fonts.bodyMedium }]}>
              {estimate.totalCuts} cuts
            </Text>
          </View>
          <View style={[s.infoBadge, { backgroundColor: c.accentMuted }]}>
            <Layers size={14} color={c.accent} />
            <Text style={[s.infoTxt, { color: c.accent, fontFamily: Typography.fonts.bodyMedium }]}>
              {objArray.length} obj
            </Text>
          </View>
        </View>
      )}

      {/* Detailed Stats */}
      {estimate && (
        <View style={[s.statsCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[s.statsItem, { borderBottomColor: c.border }]}>
            <Text style={[s.statsLabel, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>Cut Distance</Text>
            <Text style={[s.statsVal, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}>
              {estimate.cuttingDistance}mm
            </Text>
          </View>
          <View style={[s.statsItem, { borderBottomColor: c.border }]}>
            <Text style={[s.statsLabel, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>Travel Distance</Text>
            <Text style={[s.statsVal, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}>
              {estimate.travelDistance}mm
            </Text>
          </View>
          <View style={[s.statsItem, { borderBottomColor: c.border }]}>
            <Text style={[s.statsLabel, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>Bounding Box</Text>
            <Text style={[s.statsVal, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}>
              {estimate.boundingBox.width} × {estimate.boundingBox.height}mm
            </Text>
          </View>
          <View style={s.statsItem}>
            <Text style={[s.statsLabel, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>HPGL Size</Text>
            <Text style={[s.statsVal, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}>
              {formatBytes(estimate.hpglSize)}
            </Text>
          </View>
        </View>
      )}

      {/* Cut Settings */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>CUT SETTINGS</Text>
      <View style={[s.settingsCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <SettingRow icon={Zap} iconColor={c.primary} label="Speed" value={`${settings.speed} mm/s`} c={c}
          onDecrease={() => updateSetting('speed', -10)} onIncrease={() => updateSetting('speed', 10)} />
        <SettingRow icon={Gauge} iconColor={c.warning} label="Pressure" value={`${settings.pressure}g`} c={c}
          onDecrease={() => updateSetting('pressure', -10)} onIncrease={() => updateSetting('pressure', 10)} />
        <SettingRow icon={RotateCcw} iconColor={c.accent} label="Passes" value={`${settings.passes}×`} c={c}
          onDecrease={() => updateSetting('passes', -1)} onIncrease={() => updateSetting('passes', 1)} last />
      </View>

      {/* Toggles */}
      <View style={s.toggleRow}>
        <TouchableOpacity
          style={[s.toggle, { backgroundColor: settings.optimize ? c.primaryMuted : c.surfaceElevated, borderColor: settings.optimize ? c.primary : c.border }]}
          onPress={() => setSettings((s) => ({ ...s, optimize: !s.optimize }))}
        >
          <Route size={14} color={settings.optimize ? c.primary : c.textMuted} />
          <Text style={[s.toggleTxt, { color: settings.optimize ? c.primary : c.textMuted, fontFamily: Typography.fonts.bodyMedium }]}>
            Optimize Paths
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.toggle, { backgroundColor: settings.simplify ? c.accentMuted : c.surfaceElevated, borderColor: settings.simplify ? c.accent : c.border }]}
          onPress={() => setSettings((s) => ({ ...s, simplify: !s.simplify }))}
        >
          <Database size={14} color={settings.simplify ? c.accent : c.textMuted} />
          <Text style={[s.toggleTxt, { color: settings.simplify ? c.accent : c.textMuted, fontFamily: Typography.fonts.bodyMedium }]}>
            Simplify
          </Text>
        </TouchableOpacity>
      </View>

      {/* Warning */}
      {!isConnected && (
        <View style={[s.warn, { backgroundColor: c.warningMuted, borderColor: c.warning }]}>
          <AlertTriangle size={16} color={c.warning} />
          <Text style={[s.warnTxt, { color: c.warning, fontFamily: Typography.fonts.body }]}>
            No plotter connected. Connect a device before cutting.
          </Text>
        </View>
      )}

      {/* Cutting Progress */}
      {cutting && (
        <View style={[s.progressCard, { backgroundColor: c.primaryMuted, borderColor: c.primary }]}>
          <ActivityIndicator color={c.primary} size="small" />
          <View style={s.progressInfo}>
            <Text style={[s.progressLabel, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>
              Cutting... {Math.round(progress)}%
            </Text>
            <Text style={[s.progressMsg, { color: c.textSecondary, fontFamily: Typography.fonts.mono }]}>
              {statusMsg}
            </Text>
          </View>
        </View>
      )}

      {/* Start Cut Button */}
      <TouchableOpacity activeOpacity={0.85} onPress={handleStartCut} disabled={cutting || objArray.length === 0}>
        <LinearGradient
          colors={cutting ? [c.textMuted, c.textMuted] : c.gradientSuccess}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[s.cutBtn, (cutting || objArray.length === 0) && s.disabled]}
        >
          {cutting ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Scissors size={22} color="#FFF" />
          )}
          <Text style={[s.cutTxt, { fontFamily: Typography.fonts.heading }]}>
            {cutting ? 'Cutting...' : 'Start Cutting'}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
    </ScrollView>
  );
}

function SettingRow({ icon: Icon, iconColor, label, value, c, onDecrease, onIncrease, last }: any) {
  return (
    <View style={[sr.row, !last && { borderBottomColor: c.border, borderBottomWidth: 0.5 }]}>
      <View style={sr.left}>
        <Icon size={16} color={iconColor} />
        <Text style={[sr.label, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]}>{label}</Text>
      </View>
      <View style={sr.ctrl}>
        <TouchableOpacity style={[sr.btn, { backgroundColor: c.surfaceElevated }]} onPress={onDecrease}>
          <Text style={[sr.btnTxt, { color: c.text }]}>−</Text>
        </TouchableOpacity>
        <Text style={[sr.val, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}>{value}</Text>
        <TouchableOpacity style={[sr.btn, { backgroundColor: c.surfaceElevated }]} onPress={onIncrease}>
          <Text style={[sr.btnTxt, { color: c.text }]}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const sr = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontSize: 15 },
  ctrl: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  btn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { fontSize: 18 },
  val: { fontSize: 14, minWidth: 80, textAlign: 'center' },
});

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  preview: { height: 200, borderRadius: 16, borderWidth: 1, marginBottom: 16, overflow: 'hidden' },
  previewLabel: { position: 'absolute', top: 12, left: 14, fontSize: 11, zIndex: 1 },
  emptyPreview: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { fontSize: 14 },
  progressOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, backgroundColor: 'rgba(0,0,0,0.2)' },
  progressBar: { height: 4, borderRadius: 2 },
  progressText: { position: 'absolute', right: 8, top: -20, fontSize: 11, color: '#FFF', backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  infoRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  infoBadge: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  infoTxt: { fontSize: 13 },
  statsCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 20 },
  statsItem: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5 },
  statsLabel: { fontSize: 14 },
  statsVal: { fontSize: 14 },
  secLabel: { fontSize: 12, letterSpacing: 1, marginBottom: 10, marginLeft: 4 },
  settingsCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  toggleRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  toggle: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  toggleTxt: { fontSize: 13 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 20 },
  warnTxt: { flex: 1, fontSize: 13, lineHeight: 18 },
  progressCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 20 },
  progressInfo: { flex: 1 },
  progressLabel: { fontSize: 15, marginBottom: 2 },
  progressMsg: { fontSize: 11 },
  cutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 18, borderRadius: 16, ...Shadows.lg },
  cutTxt: { color: '#FFF', fontSize: 18 },
  disabled: { opacity: 0.5 },
});
