/**
 * Export Modal — Export current design in various formats.
 */
import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, useColorScheme,
  ActivityIndicator, Alert,
} from 'react-native';
import {
  FileText, Image, Download, X, CheckCircle2, AlertCircle,
} from 'lucide-react-native';
import { Colors, Typography } from '../../constants/theme';
import { exportAsPLT, exportAsSVG, exportAsTPL } from '../../services/fileService';
import { useDesignStore } from '../../store/designStore';

interface ExportModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ExportModal({ visible, onClose }: ExportModalProps) {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const { objects, canvas } = useDesignStore();
  const [exporting, setExporting] = useState<string | null>(null);

  const objArray = useMemo(() => Object.values(objects).filter((o) => o.visible), [objects]);

  if (!visible) return null;

  const handleExport = async (format: 'plt' | 'svg' | 'tpl') => {
    if (objArray.length === 0) {
      Alert.alert('Empty Design', 'Add objects to your design before exporting.');
      return;
    }

    setExporting(format);
    try {
      const timestamp = new Date().toISOString().slice(0, 10);
      let result;

      if (format === 'plt') {
        result = await exportAsPLT(objArray, `cutterpro_${timestamp}.plt`);
      } else if (format === 'svg') {
        result = await exportAsSVG(objArray, canvas.width, canvas.height, `cutterpro_${timestamp}.svg`);
      } else if (format === 'tpl') {
        const template = {
          id: `export_${Date.now()}`,
          name: `Design_${timestamp}`,
          category: 'custom',
          objects: objArray,
          canvas: canvas
        };
        result = await exportAsTPL(template as any, `cutterpro_${timestamp}.tpl`);
      }

      if (result.success) {
        Alert.alert('Export Complete', `File exported successfully.`, [{ text: 'OK', onPress: onClose }]);
      } else {
        Alert.alert('Export Failed', result.error || 'Could not export file.');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Export failed.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <View style={s.overlay}>
      <View style={[s.modal, { backgroundColor: c.surface, borderColor: c.border }]}>
        {/* Header */}
        <View style={[s.header, { borderBottomColor: c.border }]}>
          <View>
            <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>Export Design</Text>
            <Text style={[s.subtitle, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              {objArray.length} object{objArray.length !== 1 ? 's' : ''} · {canvas.width}×{canvas.height}{canvas.unit}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={s.closeBtn}>
            <X size={20} color={c.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Export Options */}
        <View style={s.options}>
          <TouchableOpacity
            style={[s.optBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
            onPress={() => handleExport('plt')}
            disabled={!!exporting}
            activeOpacity={0.7}
          >
            <View style={[s.optIcon, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
              {exporting === 'plt' ? <ActivityIndicator size="small" color="#10B981" /> : <FileText size={24} color="#10B981" />}
            </View>
            <Text style={[s.optTitle, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>PLT / HPGL</Text>
            <Text style={[s.optDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              Machine-ready cutting file{'\n'}Compatible with all vinyl cutters
            </Text>
            <View style={[s.optBadge, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
              <Text style={[s.optBadgeTxt, { color: '#10B981', fontFamily: Typography.fonts.bodyMedium }]}>Recommended</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.optBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
            onPress={() => handleExport('svg')}
            disabled={!!exporting}
            activeOpacity={0.7}
          >
            <View style={[s.optIcon, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
              {exporting === 'svg' ? <ActivityIndicator size="small" color="#3B82F6" /> : <Image size={24} color="#3B82F6" />}
            </View>
            <Text style={[s.optTitle, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>SVG</Text>
            <Text style={[s.optDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              Scalable vector graphic{'\n'}Edit in Illustrator, Inkscape, etc.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[s.optBtn, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
            onPress={() => handleExport('tpl')}
            disabled={!!exporting}
            activeOpacity={0.7}
          >
            <View style={[s.optIcon, { backgroundColor: 'rgba(139,92,246,0.15)' }]}>
              {exporting === 'tpl' ? <ActivityIndicator size="small" color="#8B5CF6" /> : <Download size={24} color="#8B5CF6" />}
            </View>
            <Text style={[s.optTitle, { color: c.text, fontFamily: Typography.fonts.bodySemibold }]}>TPL Template</Text>
            <Text style={[s.optDesc, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              CutterPro template file{'\n'}Share designs between app instances
            </Text>
          </TouchableOpacity>
        </View>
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
  options: { padding: 16, gap: 12 },
  optBtn: { padding: 18, borderRadius: 14, borderWidth: 1 },
  optIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  optTitle: { fontSize: 17, marginBottom: 4 },
  optDesc: { fontSize: 13, lineHeight: 20, marginBottom: 10 },
  optBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  optBadgeTxt: { fontSize: 11 },
});
