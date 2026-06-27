/**
 * Import Modal — File import flow with format preview.
 */
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, useColorScheme,
  ActivityIndicator, Alert,
} from 'react-native';
import {
  FileText, Image, Settings2, Upload, CheckCircle2,
  AlertCircle, X, Layers,
} from 'lucide-react-native';
import { Colors, Typography } from '../../constants/theme';
import { importFile, type ImportResult, type ImportFormat } from '../../services/fileService';
import { useDesignStore } from '../../store/designStore';

interface ImportModalProps {
  visible: boolean;
  onClose: () => void;
}

const FORMAT_INFO: Record<ImportFormat, { label: string; desc: string; icon: any; color: string }> = {
  plt: { label: 'PLT / HPGL', desc: 'Plotter cutting file', icon: FileText, color: '#10B981' },
  svg: { label: 'SVG', desc: 'Scalable vector graphic', icon: Image, color: '#3B82F6' },
  tpl: { label: 'TPL Template', desc: 'CutterPro template', icon: Layers, color: '#8B5CF6' },
  pfl: { label: 'PFL Profile', desc: 'Plotter profile', icon: Settings2, color: '#F59E0B' },
};

export function ImportModal({ visible, onClose }: ImportModalProps) {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const { addObject } = useDesignStore();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  if (!visible) return null;

  const handleImport = async (format?: ImportFormat) => {
    setLoading(true);
    setResult(null);

    try {
      const res = await importFile(format ? [format] : undefined);
      setResult(res);

      if (res.success && res.objects) {
        res.objects.forEach((obj) => addObject(obj));
        Alert.alert(
          'Import Successful',
          `Imported ${res.objects.length} object${res.objects.length !== 1 ? 's' : ''} from ${res.filename || 'file'}.`,
          [{ text: 'OK', onPress: onClose }]
        );
      } else if (res.success && res.template) {
        const { saveTemplate } = require('../../services/database');
        await saveTemplate({
          id: `import_${Date.now()}`,
          name: res.template.name || 'Imported Template',
          category: res.template.category || 'custom',
          description: res.template.description || '',
          data: JSON.stringify(res.template),
        });
        Alert.alert('Template Loaded', `Template "${res.template.name}" added to your Library.`, [{ text: 'OK', onPress: onClose }]);
      } else if (res.success && res.profile) {
        Alert.alert('Profile Loaded', `Material Profile "${res.profile.name}" imported.`, [{ text: 'OK', onPress: onClose }]);
      } else if (!res.success && res.error !== 'Cancelled') {
        Alert.alert('Import Failed', res.error || 'Could not parse the file.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Import failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[s.overlay]}>
      <View style={[s.modal, { backgroundColor: c.surface, borderColor: c.border }]}>
        {/* Header */}
        <View style={[s.header, { borderBottomColor: c.border }]}>
          <View>
            <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>Import File</Text>
            <Text style={[s.subtitle, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>Choose a format or auto-detect</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={s.closeBtn}>
            <X size={20} color={c.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Auto-detect */}
        <TouchableOpacity
          style={[s.autoBtn, { backgroundColor: c.primaryMuted, borderColor: c.primary }]}
          onPress={() => handleImport()}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={c.primary} size="small" />
          ) : (
            <Upload size={20} color={c.primary} />
          )}
          <View>
            <Text style={[s.autoBtnTitle, { color: c.primary, fontFamily: Typography.fonts.bodySemibold }]}>
              Browse Files (Auto-detect)
            </Text>
            <Text style={[s.autoBtnDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              PLT, SVG, TPL, PFL
            </Text>
          </View>
        </TouchableOpacity>

        {/* Format options */}
        <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>OR CHOOSE FORMAT</Text>
        <View style={s.formatGrid}>
          {(Object.entries(FORMAT_INFO) as [ImportFormat, typeof FORMAT_INFO.plt][]).map(([fmt, info]) => {
            const Icon = info.icon;
            return (
              <TouchableOpacity
                key={fmt}
                style={[s.fmtBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
                onPress={() => handleImport(fmt)}
                disabled={loading}
                activeOpacity={0.7}
              >
                <Icon size={20} color={info.color} />
                <Text style={[s.fmtLabel, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]}>{info.label}</Text>
                <Text style={[s.fmtDesc, { color: c.textMuted, fontFamily: Typography.fonts.body }]}>{info.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Result feedback */}
        {result && !result.success && result.error !== 'Cancelled' && (
          <View style={[s.errBar, { backgroundColor: c.dangerMuted }]}>
            <AlertCircle size={14} color={c.danger} />
            <Text style={[s.errTxt, { color: c.danger, fontFamily: Typography.fonts.body }]}>{result.error}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  modal: { width: '90%', maxWidth: 400, borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 20, borderBottomWidth: 0.5 },
  title: { fontSize: 20, marginBottom: 2 },
  subtitle: { fontSize: 13 },
  closeBtn: { padding: 4 },
  autoBtn: { flexDirection: 'row', alignItems: 'center', gap: 14, margin: 16, padding: 16, borderRadius: 14, borderWidth: 1.5 },
  autoBtnTitle: { fontSize: 15 },
  autoBtnDesc: { fontSize: 12, marginTop: 2 },
  secLabel: { fontSize: 11, letterSpacing: 1, marginLeft: 20, marginBottom: 10 },
  formatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, paddingBottom: 20 },
  fmtBtn: { width: '47%', padding: 14, borderRadius: 12, borderWidth: 1, gap: 6 },
  fmtLabel: { fontSize: 14 },
  fmtDesc: { fontSize: 11 },
  errBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 16, padding: 10, borderRadius: 8 },
  errTxt: { flex: 1, fontSize: 12 },
});
