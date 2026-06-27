/**
 * Design Canvas Screen — Full vector design editor
 * Integrates DesignCanvas, PropertyPanel, LayerPanel with drawing tools.
 */
import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, useColorScheme,
  Platform, Dimensions, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Square, Circle, Type, Minus, PenTool, MousePointer2, Hand,
  Undo2, Redo2, Grid3x3, Download, Upload, Scissors,
  Layers as LayersIcon, ZoomIn, ZoomOut, Magnet, Hash,
  Settings2, TriangleRight, Trash2,
} from 'lucide-react-native';
import { Colors, Typography } from '../../src/constants/theme';
import { useDesignStore } from '../../src/store/designStore';
import { PropertyPanel } from '../../src/components/canvas/PropertyPanel';
import { LayerPanel } from '../../src/components/canvas/LayerPanel';
const DesignCanvas = React.lazy(() => import('../../src/components/canvas/DesignCanvas').then(m => ({ default: m.DesignCanvas })));
import { ImportModal } from '../../src/components/modals/ImportModal';
import { ExportModal } from '../../src/components/modals/ExportModal';
import type { ToolType } from '../../src/types/canvas';

const SCREEN = Dimensions.get('window');

const TOOLS: { id: ToolType; icon: any; label: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Select' },
  { id: 'rectangle', icon: Square, label: 'Rect' },
  { id: 'circle', icon: Circle, label: 'Circle' },
  { id: 'line', icon: Minus, label: 'Line' },
  { id: 'pen', icon: PenTool, label: 'Pen' },
  { id: 'text', icon: Type, label: 'Text' },
  { id: 'hand', icon: Hand, label: 'Pan' },
];

export default function DesignScreen() {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    activeTool, setActiveTool, grid, toggleGrid, toggleSnap,
    viewport, setViewport, canvas, selectedIds, objects,
    addObject, clearCanvas, undo, redo, undoStack, redoStack,
  } = useDesignStore();

  const [showProps, setShowProps] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showExport, setShowExport] = useState(false);

  // Layout size of the canvas frame
  const [canvasLayout, setCanvasLayout] = useState<{ width: number; height: number } | null>(null);

  // Toggle property panel when selection changes
  const hasSelection = selectedIds.length > 0;
  const selectedId = selectedIds[0];

  useEffect(() => {
    if (selectedId) {
      setShowProps(true);
    }
  }, [selectedId]);

  // Object count
  const objCount = Object.keys(objects).length;

  // Derive zoom percentage from store
  const zoom = Math.round(viewport.zoom * 100);

  const handleZoomIn = useCallback(() => {
    setViewport({ zoom: Math.min(4, viewport.zoom + 0.25) });
  }, [viewport.zoom, setViewport]);

  const handleZoomOut = useCallback(() => {
    setViewport({ zoom: Math.max(0.25, viewport.zoom - 0.25) });
  }, [viewport.zoom, setViewport]);

  return (
    <View style={[s.root, { backgroundColor: c.canvasBackground, paddingTop: insets.top }]}>
      {/* Top Bar */}
      <View style={[s.topBar, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
        <View style={s.topLeft}>
          <Text style={[s.topTitle, { color: c.text, fontFamily: Typography.fonts.headingSemibold }]}>Design</Text>
          {objCount > 0 && (
            <View style={[s.countBadge, { backgroundColor: c.primaryMuted }]}>
              <Text style={[s.countText, { color: c.primary, fontFamily: Typography.fonts.monoMedium }]}>{objCount}</Text>
            </View>
          )}
        </View>

        <View style={s.topActions}>
          {/* Grid Toggle */}
          <TouchableOpacity style={[s.topBtn, grid.visible && { backgroundColor: c.primaryMuted }]} onPress={toggleGrid}>
            <Grid3x3 size={18} color={grid.visible ? c.primary : c.textMuted} />
          </TouchableOpacity>

          {/* Snap Toggle */}
          <TouchableOpacity style={[s.topBtn, grid.snap && { backgroundColor: c.primaryMuted }]} onPress={toggleSnap}>
            <Magnet size={18} color={grid.snap ? c.primary : c.textMuted} />
          </TouchableOpacity>

          {/* Undo/Redo */}
          <View style={[s.separator, { backgroundColor: c.border }]} />
          <TouchableOpacity style={s.topBtn} onPress={undo} disabled={undoStack.length === 0}>
            <Undo2 size={18} color={undoStack.length > 0 ? c.textSecondary : c.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity style={s.topBtn} onPress={redo} disabled={redoStack.length === 0}>
            <Redo2 size={18} color={redoStack.length > 0 ? c.textSecondary : c.textMuted} />
          </TouchableOpacity>

          {/* Clear Canvas */}
          <TouchableOpacity
            style={s.topBtn}
            onPress={() => {
              if (Platform.OS === 'web') {
                if (window.confirm('Are you sure you want to delete all elements?')) {
                  clearCanvas();
                }
              } else {
                Alert.alert(
                  'Delete All',
                  'Are you sure you want to delete all elements?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete All', style: 'destructive', onPress: clearCanvas }
                  ]
                );
              }
            }}
            disabled={objCount === 0}
          >
            <Trash2 size={18} color={objCount > 0 ? c.danger : c.textMuted} />
          </TouchableOpacity>

          {/* Import/Export */}
          <View style={[s.separator, { backgroundColor: c.border }]} />
          <TouchableOpacity style={s.topBtn} onPress={() => setShowImport(true)}><Upload size={18} color={c.textSecondary} /></TouchableOpacity>
          <TouchableOpacity style={s.topBtn} onPress={() => setShowExport(true)}><Download size={18} color={c.textSecondary} /></TouchableOpacity>

          {/* Layers */}
          <View style={[s.separator, { backgroundColor: c.border }]} />
          <TouchableOpacity
            style={[s.topBtn, showLayers && { backgroundColor: c.primaryMuted }]}
            onPress={() => setShowLayers(!showLayers)}
          >
            <LayersIcon size={18} color={showLayers ? c.primary : c.textSecondary} />
          </TouchableOpacity>

          {/* Properties */}
          <TouchableOpacity
            style={[s.topBtn, showProps && hasSelection && { backgroundColor: c.primaryMuted }]}
            onPress={() => setShowProps(!showProps)}
            disabled={!hasSelection}
          >
            <Settings2 size={18} color={hasSelection ? (showProps ? c.primary : c.textSecondary) : c.textMuted} />
          </TouchableOpacity>

          {/* Cut Button */}
          <TouchableOpacity style={[s.cutBtn, { backgroundColor: c.success }]} activeOpacity={0.8} onPress={() => router.push('/cut-preview')}>
            <Scissors size={16} color="#FFF" />
            <Text style={[s.cutBtnTxt, { fontFamily: Typography.fonts.bodySemibold }]}>Cut</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Canvas Area */}
      <View style={s.canvasArea}>
        {/* Layer Panel */}
        <LayerPanel visible={showLayers} onClose={() => setShowLayers(false)} />

        {/* Canvas */}
        <View
          style={[s.canvasFrame, { backgroundColor: isDark ? '#0F1520' : '#FFF', borderColor: c.border }]}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setCanvasLayout({ width, height });
          }}
        >
          {canvasLayout ? (
            <React.Suspense fallback={<Text style={{ color: c.textMuted, padding: 20 }}>Loading Canvas Engine...</Text>}>
              <DesignCanvas width={canvasLayout.width} height={canvasLayout.height} />
            </React.Suspense>
          ) : (
            <Text style={{ color: c.textMuted, padding: 20 }}>Measuring Canvas...</Text>
          )}
        </View>

        {/* Property Panel */}
        <PropertyPanel visible={showProps && hasSelection} onClose={() => setShowProps(false)} />

        {/* Zoom controls */}
        <View style={[s.zoomBar, { backgroundColor: c.surface, borderColor: c.border }]}>
          <TouchableOpacity onPress={handleZoomOut}><ZoomOut size={16} color={c.textSecondary} /></TouchableOpacity>
          <Text style={[s.zoomTxt, { color: c.text, fontFamily: Typography.fonts.monoMedium }]}>{zoom}%</Text>
          <TouchableOpacity onPress={handleZoomIn}><ZoomIn size={16} color={c.textSecondary} /></TouchableOpacity>
        </View>

        {/* Status Bar */}
        <View style={[s.statusBar, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[s.statusText, { color: c.textMuted, fontFamily: Typography.fonts.mono }]}>
            {activeTool.toUpperCase()} · {objCount} objects · Grid: {grid.size}mm
            {hasSelection && ` · Selected: ${selectedIds.length}`}
          </Text>
        </View>
      </View>

      {/* Bottom Toolbar */}
      <View style={[s.toolbar, { backgroundColor: c.surface, borderTopColor: c.border, paddingBottom: insets.bottom || 8 }]}>
        <View style={s.toolRow}>
          {TOOLS.map((tool) => {
            const isActive = activeTool === tool.id;
            const Icon = tool.icon;
            return (
              <TouchableOpacity
                key={tool.id}
                style={[s.toolBtn, isActive && { backgroundColor: c.primaryMuted }]}
                onPress={() => setActiveTool(tool.id)}
                activeOpacity={0.7}
              >
                <Icon size={22} color={isActive ? c.primary : c.textSecondary} strokeWidth={isActive ? 2 : 1.5} />
                <Text style={[
                  s.toolLabel,
                  {
                    color: isActive ? c.primary : c.textMuted,
                    fontFamily: isActive ? Typography.fonts.bodySemibold : Typography.fonts.body,
                  },
                ]}>
                  {tool.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Modals */}
      <ImportModal visible={showImport} onClose={() => setShowImport(false)} />
      <ExportModal visible={showExport} onClose={() => setShowExport(false)} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 0.5,
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topTitle: { fontSize: 18 },
  countBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  countText: { fontSize: 11 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  topBtn: { padding: 8, borderRadius: 8 },
  separator: { width: 1, height: 20, marginHorizontal: 4 },
  cutBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, marginLeft: 6 },
  cutBtnTxt: { color: '#FFF', fontSize: 14 },
  canvasArea: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  canvasFrame: {
    width: '92%',
    maxHeight: '100%',
    aspectRatio: 1,
    borderRadius: 4,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridOverlay: { ...(StyleSheet.absoluteFill as object) },
  gridLineH: { position: 'absolute', left: 0, right: 0 },
  gridLineV: { position: 'absolute', top: 0, bottom: 0 },
  shapePreview: { position: 'absolute', borderStyle: 'solid' },
  selectedShape: { borderStyle: 'dashed' },
  canvasLabel: { fontSize: 11, opacity: 0.4 },
  zoomBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10, position: 'absolute',
    bottom: 40, right: 20, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 10, borderWidth: 1,
  },
  zoomTxt: { fontSize: 12, minWidth: 36, textAlign: 'center' },
  statusBar: {
    position: 'absolute', bottom: 8, left: 20,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1,
  },
  statusText: { fontSize: 10 },
  toolbar: { borderTopWidth: 0.5, paddingTop: 8 },
  toolRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 8 },
  toolBtn: { alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, minWidth: 48 },
  toolLabel: { fontSize: 10, marginTop: 4 },
});
