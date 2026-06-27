/**
 * PropertyPanel — Side panel for editing selected object properties.
 */
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, useColorScheme } from 'react-native';
import { X, Trash2, Copy, Lock, Unlock, Eye, EyeOff, RotateCcw } from 'lucide-react-native';
import { Colors, Typography, BorderRadius, Spacing } from '../../constants/theme';
import { useDesignStore } from '../../store/designStore';

interface PropertyPanelProps {
  visible: boolean;
  onClose: () => void;
}

export function PropertyPanel({ visible, onClose }: PropertyPanelProps) {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const { objects, selectedIds, updateObject, deleteObjects, duplicateObjects } = useDesignStore();

  if (!visible || selectedIds.length === 0) return null;

  const selected = objects[selectedIds[0]];
  if (!selected) return null;

  const handleUpdate = (field: string, value: any) => {
    if (field.startsWith('transform.')) {
      const key = field.split('.')[1];
      updateObject(selected.id, {
        transform: { ...selected.transform, [key]: parseFloat(value) || 0 },
      });
    } else if (field.startsWith('size.')) {
      const key = field.split('.')[1];
      updateObject(selected.id, {
        size: { ...selected.size, [key]: parseFloat(value) || 0 },
      });
    } else if (field.startsWith('style.')) {
      const key = field.split('.')[1];
      updateObject(selected.id, {
        style: { ...selected.style, [key]: value },
      });
    }
  };

  return (
    <View style={[s.panel, { backgroundColor: c.surface, borderColor: c.border }]}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: c.border }]}>
        <View>
          <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>
            Properties
          </Text>
          <Text style={[s.subtitle, { color: c.textMuted, fontFamily: Typography.fonts.body }]}>
            {selected.type.charAt(0).toUpperCase() + selected.type.slice(1)} — {selected.name}
          </Text>
        </View>
        <TouchableOpacity onPress={onClose} style={s.closeBtn}>
          <X size={18} color={c.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView style={s.content} showsVerticalScrollIndicator={false}>
        {/* Text Content for Text Objects */}
        {selected.type === 'text' && (
          <>
            <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>TEXT CONTENT</Text>
            <View style={[s.textField, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
              <TextInput
                style={[s.textInput, { color: c.text, fontFamily: Typography.fonts.body }]}
                value={selected.text?.content || ''}
                onChangeText={(v) => {
                  updateObject(selected.id, {
                    text: {
                      fontFamily: 'Inter',
                      fontSize: 16,
                      fontWeight: 'normal',
                      fontStyle: 'normal',
                      textAlign: 'left',
                      letterSpacing: 0,
                      lineHeight: 1.2,
                      ...(selected.text || {}),
                      content: v
                    }
                  });
                }}
                placeholder="Enter text..."
                placeholderTextColor={c.textMuted}
              />
            </View>
          </>
        )}

        {/* Position */}
        <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>POSITION</Text>
        <View style={s.fieldRow}>
          <FieldInput label="X" value={selected.transform.x} unit="mm" c={c} onChange={(v) => handleUpdate('transform.x', v)} />
          <FieldInput label="Y" value={selected.transform.y} unit="mm" c={c} onChange={(v) => handleUpdate('transform.y', v)} />
        </View>

        {/* Size */}
        <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>SIZE</Text>
        <View style={s.fieldRow}>
          <FieldInput label="W" value={selected.size.width} unit="mm" c={c} onChange={(v) => handleUpdate('size.width', v)} />
          <FieldInput label="H" value={selected.size.height} unit="mm" c={c} onChange={(v) => handleUpdate('size.height', v)} />
        </View>

        {/* Rotation */}
        <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>ROTATION</Text>
        <View style={s.fieldRow}>
          <FieldInput label="°" value={selected.transform.rotation} unit="deg" c={c} onChange={(v) => handleUpdate('transform.rotation', v)} />
        </View>

        {/* Stroke */}
        <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>STROKE</Text>
        <View style={s.fieldRow}>
          <View style={s.colorField}>
            <Text style={[s.fieldLabel, { color: c.textMuted, fontFamily: Typography.fonts.body }]}>Color</Text>
            <View style={[s.colorSwatch, { backgroundColor: selected.style.stroke, borderColor: c.border }]} />
          </View>
          <FieldInput label="Width" value={selected.style.strokeWidth} unit="px" c={c} onChange={(v) => handleUpdate('style.strokeWidth', v)} />
        </View>

        {/* Actions */}
        <Text style={[s.secLabel, { color: c.textMuted, fontFamily: Typography.fonts.bodySemibold }]}>ACTIONS</Text>
        <View style={s.actionsRow}>
          <TouchableOpacity style={[s.actionBtn, { backgroundColor: c.surfaceElevated }]} onPress={() => duplicateObjects(selectedIds)}>
            <Copy size={16} color={c.textSecondary} />
            <Text style={[s.actionLabel, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>Duplicate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionBtn, { backgroundColor: c.surfaceElevated }]}
            onPress={() => updateObject(selected.id, { locked: !selected.locked })}
          >
            {selected.locked ? <Lock size={16} color={c.warning} /> : <Unlock size={16} color={c.textSecondary} />}
            <Text style={[s.actionLabel, { color: c.textSecondary, fontFamily: Typography.fonts.body }]}>
              {selected.locked ? 'Unlock' : 'Lock'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.actionBtn, { backgroundColor: c.dangerMuted }]}
            onPress={() => deleteObjects([selected.id])}
          >
            <Trash2 size={16} color={c.danger} />
            <Text style={[s.actionLabel, { color: c.danger, fontFamily: Typography.fonts.body }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function FieldInput({ label, value, unit, c, onChange }: {
  label: string; value: number; unit: string; c: any; onChange: (v: string) => void;
}) {
  const [localVal, setLocalVal] = useState('');

  // Keep local input in sync with external values (canvas drag / selection change)
  useEffect(() => {
    const formatted = typeof value === 'number' ? (Math.round(value * 10) / 10).toString() : '0';
    setLocalVal(formatted);
  }, [value]);

  const handleChangeText = (text: string) => {
    setLocalVal(text);
    onChange(text);
  };

  return (
    <View style={[s.field, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
      <Text style={[s.fieldLabel, { color: c.textMuted, fontFamily: Typography.fonts.body }]}>{label}</Text>
      <TextInput
        style={[s.fieldInput, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}
        value={localVal}
        keyboardType="numeric"
        onChangeText={handleChangeText}
        selectTextOnFocus
      />
      <Text style={[s.fieldUnit, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>{unit}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 260, borderLeftWidth: 1, zIndex: 10 },
  header: { padding: 16, borderBottomWidth: 0.5, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 16, marginBottom: 2 },
  subtitle: { fontSize: 12 },
  closeBtn: { padding: 4 },
  content: { padding: 16 },
  secLabel: { fontSize: 10, letterSpacing: 1, marginBottom: 8, marginTop: 16 },
  fieldRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, height: 38 },
  fieldLabel: { fontSize: 12, marginRight: 6, minWidth: 14 },
  fieldInput: { flex: 1, fontSize: 13, padding: 0, textAlign: 'right' },
  fieldUnit: { fontSize: 10, marginLeft: 4 },
  colorField: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  colorSwatch: { width: 24, height: 24, borderRadius: 6, borderWidth: 1 },
  actionsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  actionLabel: { fontSize: 12 },
  textField: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, minHeight: 38, justifyContent: 'center', marginBottom: 4 },
  textInput: { fontSize: 13, padding: 0 },
});
