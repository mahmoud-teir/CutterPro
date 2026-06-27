/**
 * LayerPanel — Slide-out panel for managing layers.
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, useColorScheme } from 'react-native';
import { X, Plus, Eye, EyeOff, Lock, Unlock, Trash2, ChevronUp, ChevronDown } from 'lucide-react-native';
import { Colors, Typography } from '../../constants/theme';
import { useDesignStore } from '../../store/designStore';
import { generateId } from '../../utils/math';

interface LayerPanelProps {
  visible: boolean;
  onClose: () => void;
}

const LAYER_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

export function LayerPanel({ visible, onClose }: LayerPanelProps) {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const { layers, objects, selectedIds, addLayer, removeLayer, updateLayer, setSelection } = useDesignStore();

  if (!visible) return null;

  const handleAddLayer = () => {
    const colorIdx = layers.length % LAYER_COLORS.length;
    addLayer({
      id: generateId(),
      name: `Layer ${layers.length + 1}`,
      color: LAYER_COLORS[colorIdx],
      visible: true,
      locked: false,
      objects: [],
    });
  };

  return (
    <View style={[s.panel, { backgroundColor: c.surface, borderColor: c.border }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: c.border }]}>
        <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>Layers</Text>
        <View style={s.headerActions}>
          <TouchableOpacity style={s.headerBtn} onPress={handleAddLayer}>
            <Plus size={18} color={c.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={s.headerBtn} onPress={onClose}>
            <X size={18} color={c.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Layer List */}
      <ScrollView style={s.list} showsVerticalScrollIndicator={false}>
        {layers.map((layer, idx) => {
          const objCount = layer.objects.length;
          return (
            <View key={layer.id} style={[s.layerItem, { borderBottomColor: c.border }]}>
              {/* Color indicator */}
              <View style={[s.colorDot, { backgroundColor: layer.color }]} />

              {/* Name & count */}
              <View style={s.layerInfo}>
                <Text style={[s.layerName, { color: c.text, fontFamily: Typography.fonts.bodyMedium }]} numberOfLines={1}>
                  {layer.name}
                </Text>
                <Text style={[s.layerCount, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
                  {objCount} object{objCount !== 1 ? 's' : ''}
                </Text>
              </View>

              {/* Actions */}
              <View style={s.layerActions}>
                <TouchableOpacity
                  style={s.layerBtn}
                  onPress={() => updateLayer(layer.id, { visible: !layer.visible })}
                >
                  {layer.visible ? (
                    <Eye size={14} color={c.textSecondary} />
                  ) : (
                    <EyeOff size={14} color={c.textMuted} />
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.layerBtn}
                  onPress={() => updateLayer(layer.id, { locked: !layer.locked })}
                >
                  {layer.locked ? (
                    <Lock size={14} color={c.warning} />
                  ) : (
                    <Unlock size={14} color={c.textMuted} />
                  )}
                </TouchableOpacity>
                {layers.length > 1 && (
                  <TouchableOpacity
                    style={s.layerBtn}
                    onPress={() => removeLayer(layer.id)}
                  >
                    <Trash2 size={14} color={c.danger} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 240, borderRightWidth: 1, zIndex: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 0.5 },
  title: { fontSize: 16 },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: { padding: 4 },
  list: { flex: 1 },
  layerItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 0.5 },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 10 },
  layerInfo: { flex: 1 },
  layerName: { fontSize: 14, marginBottom: 2 },
  layerCount: { fontSize: 11 },
  layerActions: { flexDirection: 'row', gap: 4 },
  layerBtn: { padding: 6, borderRadius: 6 },
});
