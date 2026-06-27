/**
 * Settings Screen — Plotter, Canvas, and App configuration.
 */
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, Switch, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Printer, Grid3x3, Magnet, Ruler, Palette, Moon, Sun,
  Bluetooth, Wifi, ChevronRight, Info, Trash2, Database,
  Shield, HelpCircle, Gauge, Zap, RotateCcw,
} from 'lucide-react-native';
import { Colors, Typography } from '../../src/constants/theme';
import { useSettingsStore } from '../../src/store/settingsStore';
import { useDesignStore } from '../../src/store/designStore';
import { clearJobHistory } from '../../src/services/database';
import { MATERIAL_PRESETS } from '../../src/constants/materials';
import { PLOTTER_PROFILES } from '../../src/constants/plotters';

export default function SettingsScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();

  const settings = useSettingsStore();
  const { clearCanvas } = useDesignStore();

  return (
    <ScrollView
      style={[s.root, { backgroundColor: c.background }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 8 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.heading }]}>Settings</Text>

      {/* Plotter Settings */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>PLOTTER</Text>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <SettingItem icon={Printer} iconColor={c.primary} label="Plotter Profile" c={c}
          value={settings.selectedPlotterProfile ? (() => { const p = PLOTTER_PROFILES.find(p => p.id === settings.selectedPlotterProfile); return p ? `${p.brand} ${p.model}` : 'Custom'; })() : 'Not Set'} />
        <SettingItem icon={Palette} iconColor={c.accent} label="Material Preset" c={c}
          value={settings.selectedMaterialPreset ? MATERIAL_PRESETS.find(m => m.id === settings.selectedMaterialPreset)?.name ?? 'Custom' : 'Not Set'} />
        <SettingItem icon={Zap} iconColor={c.warning} label="Default Speed" c={c} value={`${settings.defaultSpeed} mm/s`} />
        <SettingItem icon={Gauge} iconColor={c.info} label="Default Pressure" c={c} value={`${settings.defaultPressure}g`} />
        <SettingItem icon={RotateCcw} iconColor={c.success} label="Blade Offset" c={c} value={`${settings.defaultBladeOffset}mm`} last />
      </View>

      {/* Canvas Settings */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>CANVAS</Text>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <SettingItem icon={Ruler} iconColor={c.primary} label="Units" c={c} value={settings.unit.toUpperCase()}
          onPress={() => settings.setUnit(settings.unit === 'mm' ? 'in' : 'mm')} />
        <SettingItem icon={Grid3x3} iconColor={c.accent} label="Grid Size" c={c} value={`${settings.gridSize}${settings.unit}`}
          onPress={() => settings.setGridSize(settings.gridSize === 10 ? 5 : settings.gridSize === 5 ? 1 : 10)} />
        <SwitchItem icon={Grid3x3} iconColor={c.success} label="Show Grid" c={c}
          value={settings.showGrid} onToggle={() => settings.setShowGrid(!settings.showGrid)} />
        <SwitchItem icon={Magnet} iconColor={c.warning} label="Snap to Grid" c={c}
          value={settings.snapEnabled} onToggle={() => settings.setSnapEnabled(!settings.snapEnabled)} last />
      </View>

      {/* Connection Settings */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>CONNECTION</Text>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <SettingItem icon={Bluetooth} iconColor={c.primary} label="Preferred Connection" c={c}
          value={settings.preferredConnectionType === 'auto' ? 'Auto' : settings.preferredConnectionType.toUpperCase()}
          onPress={() => {
            const types: Array<'auto' | 'bluetooth' | 'ble' | 'wifi'> = ['auto', 'bluetooth', 'ble', 'wifi'];
            const idx = types.indexOf(settings.preferredConnectionType);
            settings.setPreferredConnectionType(types[(idx + 1) % types.length]);
          }} />
        <SettingItem icon={Wifi} iconColor={c.info} label="Connection Timeout" c={c} value={`${settings.connectionTimeout / 1000}s`} last />
      </View>

      {/* Appearance */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>APPEARANCE</Text>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <SettingItem
          icon={settings.theme === 'dark' ? Moon : Sun}
          iconColor={c.accent}
          label="Theme"
          c={c}
          value={settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)}
          onPress={() => {
            const themes: Array<'dark' | 'light' | 'system'> = ['dark', 'light', 'system'];
            const idx = themes.indexOf(settings.theme);
            settings.setTheme(themes[(idx + 1) % themes.length]);
          }}
          last
        />
      </View>

      {/* Data */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>DATA</Text>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <TouchableOpacity style={s.row} onPress={() => Alert.alert('Database', 'All data is stored locally on your device.')}>
          <View style={[s.rowIcon, { backgroundColor: c.primaryMuted }]}><Database size={18} color={c.primary} /></View>
          <View style={s.rowInfo}>
            <Text style={[s.rowLabel, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]}>Storage</Text>
            <Text style={[s.rowVal, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>Local SQLite</Text>
          </View>
          <ChevronRight size={16} color={c.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.row, { borderBottomWidth: 0 }]}
          onPress={() => {
            Alert.alert('Clear All Data', 'This will delete all designs, jobs, and templates. This cannot be undone.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete All',
                style: 'destructive',
                onPress: async () => {
                  clearCanvas();
                  await clearJobHistory();
                  Alert.alert('Done', 'All data has been cleared.');
                },
              },
            ]);
          }}
        >
          <View style={[s.rowIcon, { backgroundColor: c.dangerMuted }]}><Trash2 size={18} color={c.danger} /></View>
          <View style={s.rowInfo}>
            <Text style={[s.rowLabel, { color: c.danger, fontFamily: Typography.fonts.bodyMedium }]}>Clear All Data</Text>
            <Text style={[s.rowVal, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>Designs, jobs, templates</Text>
          </View>
          <ChevronRight size={16} color={c.textMuted} />
        </TouchableOpacity>
      </View>

      {/* About */}
      <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>ABOUT</Text>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <SettingItem icon={Info} iconColor={c.primary} label="Version" c={c} value="1.0.0" />
        <SettingItem icon={Shield} iconColor={c.success} label="Privacy" c={c} value="All data on device" />
        <SettingItem icon={HelpCircle} iconColor={c.accent} label="Help & Support" c={c} value="" last />
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function SettingItem({ icon: Icon, iconColor, label, value, c, onPress, last }: any) {
  return (
    <TouchableOpacity
      style={[s.row, last && { borderBottomWidth: 0 }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[s.rowIcon, { backgroundColor: `${iconColor}15` }]}><Icon size={18} color={iconColor} /></View>
      <View style={s.rowInfo}>
        <Text style={[s.rowLabel, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]}>{label}</Text>
      </View>
      {value ? (
        <Text style={[s.rowVal, { color: c.textSecondary, fontFamily: Typography.fonts.mono }]}>{value}</Text>
      ) : null}
      {onPress && <ChevronRight size={16} color={c.textMuted} style={{ marginLeft: 4 }} />}
    </TouchableOpacity>
  );
}

function SwitchItem({ icon: Icon, iconColor, label, value, onToggle, c, last }: any) {
  return (
    <View style={[s.row, last && { borderBottomWidth: 0 }]}>
      <View style={[s.rowIcon, { backgroundColor: `${iconColor}15` }]}><Icon size={18} color={iconColor} /></View>
      <View style={s.rowInfo}>
        <Text style={[s.rowLabel, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]}>{label}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: c.border, true: c.primary }}
        thumbColor={value ? '#FFF' : c.textMuted}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20 },
  title: { fontSize: 30, letterSpacing: -0.5, marginBottom: 24 },
  secLabel: { fontSize: 12, letterSpacing: 1, marginBottom: 10, marginLeft: 4, marginTop: 8 },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 0.5, borderBottomColor: 'rgba(128,128,128,0.15)' },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowInfo: { flex: 1, marginLeft: 14 },
  rowLabel: { fontSize: 15 },
  rowVal: { fontSize: 13 },
});
