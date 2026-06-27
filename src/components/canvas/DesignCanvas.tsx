/**
 * DesignCanvas — Skia-powered interactive drawing canvas
 * Supports shape creation, freehand pen, selection, pan/zoom, and grid rendering.
 *
 * Uses native pointer events for web/Electron compatibility instead of
 * react-native-gesture-handler which doesn't reliably fire on Skia Canvas in web.
 */
import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { View, StyleSheet, useColorScheme, Text, Platform } from 'react-native';
import {
  Canvas,
  Path as SkiaPath,
  Skia,
  Rect,
  Circle,
  Line,
  Group,
  Oval,
  Text as SkiaText,
  useCanvasRef,
  vec,
  DashPathEffect,
  useTypeface,
} from '@shopify/react-native-skia';
import { Colors } from '../../constants/theme';
import { useDesignStore } from '../../store/designStore';
import type { CanvasObject, Point, PathCommand } from '../../types/canvas';
import { generateId, snapToGrid, getBoundsFromPoints } from '../../utils/math';

interface DesignCanvasProps {
  width: number;
  height: number;
}

export function DesignCanvas({ width, height }: DesignCanvasProps) {
  const cs = useColorScheme();
  const isDark = cs === 'dark';
  const c = isDark ? Colors.dark : Colors.light;

  // Load custom typeface for CanvasKit web fallback
  const fontAsset = require('../../../assets/fonts/SpaceMono-Regular.ttf');
  const fontSource = useMemo(() => {
    if (typeof fontAsset === 'string') {
      return { uri: fontAsset };
    }
    return fontAsset;
  }, [fontAsset]);

  const typeface = useTypeface(fontSource);

  const {
    objects,
    activeTool,
    setActiveTool,
    selectedIds,
    grid,
    canvas,
    viewport,
    addObject,
    setSelection,
    clearSelection,
    updateObject,
    setViewport,
  } = useDesignStore();

  const lastTapRef = useRef<{ id: string; time: number } | null>(null);

  // Drawing state
  const isDrawingRef = useRef(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const drawStart = useRef<Point>({ x: 0, y: 0 });
  const drawCurrent = useRef<Point>({ x: 0, y: 0 });
  const [drawPreview, setDrawPreview] = useState<{
    type: string;
    x: number;
    y: number;
    w: number;
    h: number;
    startX?: number;
    startY?: number;
    endX?: number;
    endY?: number;
  } | null>(null);

  // Pen tool path accumulator
  const penPointsRef = useRef<Point[]>([]);
  const [penPath, setPenPath] = useState<Point[]>([]);

  // Pan state
  const panStartRef = useRef<Point>({ x: 0, y: 0 });
  const [panOffset, setPanOffset] = useState<Point>({ x: 0, y: 0 });
  const panSavedRef = useRef<Point>({ x: 0, y: 0 });
  const isPanningRef = useRef(false);

  // Absolute positioning container reference
  const containerRef = useRef<View>(null);

  // Zoom/scale is driven by the store's viewport zoom
  const scaleVal = viewport.zoom;
  const prevZoomRef = useRef(scaleVal);

  useEffect(() => {
    const oldZoom = prevZoomRef.current;
    const newZoom = scaleVal;
    if (oldZoom !== newZoom) {
      // Zoom towards center of container
      const mx = width / 2;
      const my = height / 2;
      setPanOffset(prev => {
        const newX = mx - (mx - prev.x) * (newZoom / oldZoom);
        const newY = my - (my - prev.y) * (newZoom / oldZoom);
        panSavedRef.current = { x: newX, y: newY };
        return { x: newX, y: newY };
      });
      prevZoomRef.current = newZoom;
    }
  }, [scaleVal, width, height]);

  // Canvas mm-to-pixel ratio
  const mmToPixel = useMemo(() => {
    return width / canvas.width;
  }, [width, canvas.width]);

  // Center sheet in viewport on mount or layout size ready
  const hasCenteredRef = useRef(false);
  useEffect(() => {
    if (width > 0 && height > 0 && !hasCenteredRef.current) {
      const docWidthPx = canvas.width * mmToPixel;
      const docHeightPx = canvas.height * mmToPixel;
      const initialPanX = (width - docWidthPx) / 2;
      const initialPanY = (height - docHeightPx) / 2;
      setPanOffset({ x: initialPanX, y: initialPanY });
      panSavedRef.current = { x: initialPanX, y: initialPanY };
      hasCenteredRef.current = true;
    }
  }, [width, height, mmToPixel, canvas.width, canvas.height]);

  // Safely load Skia font with system/default fallback
  const getSkiaFont = useCallback((fontFamily: string, fontSize: number) => {
    if (typeface) {
      try {
        return Skia.Font(typeface, fontSize);
      } catch (e) {
        console.warn('Failed to create Skia font from custom typeface:', e);
      }
    }
    try {
      if (Platform.OS !== 'web') {
        const fontMgrSystem = Skia.FontMgr.RefDefault();
        const matched = fontMgrSystem.matchFamilyStyle(fontFamily || 'System', {});
        if (matched) {
          return Skia.Font(matched, fontSize);
        }
      }
    } catch (e) {
      console.warn('Failed to load Skia font, falling back:', e);
    }
    try {
      return Skia.Font(null, fontSize);
    } catch (e) {
      return null;
    }
  }, [typeface]);

  // Convert screen coordinates to canvas mm coordinates
  const screenToCanvas = useCallback(
    (sx: number, sy: number): Point => {
      const cx = (sx - panOffset.x) / scaleVal / mmToPixel;
      const cy = (sy - panOffset.y) / scaleVal / mmToPixel;
      // Grid snapping explicitly disabled to prevent unintended point displacement
      return { x: cx, y: cy };
    },
    [panOffset, scaleVal, mmToPixel]
  );

  // Create shape from draw gesture (rectangle/circle/ellipse/line)
  const createShape = useCallback(
    (start: Point, end: Point) => {
      let bounds = getBoundsFromPoints(start, end);
      const id = generateId();
      let type: CanvasObject['type'] = 'rectangle';

      switch (activeTool) {
        case 'rectangle': type = 'rectangle'; break;
        case 'circle':    type = 'circle';    break;
        case 'ellipse':   type = 'ellipse';   break;
        case 'line':      type = 'line';      break;
        default: return;
      }

      if (type === 'circle') {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const r = Math.max(Math.abs(dx), Math.abs(dy));
        bounds = {
          x: start.x - r,
          y: start.y - r,
          width: r * 2,
          height: r * 2,
        };
      }

      if (bounds.width < 2 && bounds.height < 2) return;

      const obj: CanvasObject = {
        id,
        type,
        name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${Object.keys(objects).length + 1}`,
        transform: {
          x: type === 'line' ? Math.min(start.x, end.x) : bounds.x,
          y: type === 'line' ? Math.min(start.y, end.y) : bounds.y,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
        },
        size: { width: bounds.width, height: bounds.height },
        style: {
          fill: null,
          fillOpacity: 1,
          stroke: c.canvasCutPath,
          strokeWidth: 2,
          strokeOpacity: 1,
        },
        locked: false,
        visible: true,
        layerOrder: Object.keys(objects).length,
      };

      if (type === 'line') {
        const relStartX = start.x - bounds.x;
        const relStartY = start.y - bounds.y;
        const relEndX = end.x - bounds.x;
        const relEndY = end.y - bounds.y;
        obj.path = [
          { type: 'M', points: [relStartX, relStartY] },
          { type: 'L', points: [relEndX, relEndY] },
        ];
      }

      addObject(obj);
      setSelection([id]);
    },
    [activeTool, objects, c, addObject, setSelection]
  );

  // Create freehand path from pen tool
  const createPenPath = useCallback(
    (points: Point[]) => {
      if (points.length < 2) return;

      const id = generateId();
      const bounds = getBoundsFromPoints(
        { x: Math.min(...points.map((p) => p.x)), y: Math.min(...points.map((p) => p.y)) },
        { x: Math.max(...points.map((p) => p.x)), y: Math.max(...points.map((p) => p.y)) }
      );

      const pathCommands: PathCommand[] = points.map((pt, i) => ({
        type: i === 0 ? ('M' as const) : ('L' as const),
        points: [pt.x - bounds.x, pt.y - bounds.y],
      }));

      const obj: CanvasObject = {
        id,
        type: 'path',
        name: `Path ${Object.keys(objects).length + 1}`,
        transform: {
          x: bounds.x,
          y: bounds.y,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
        },
        size: { width: bounds.width, height: bounds.height },
        style: {
          fill: null,
          fillOpacity: 1,
          stroke: c.canvasCutPath,
          strokeWidth: 2,
          strokeOpacity: 1,
        },
        path: pathCommands,
        locked: false,
        visible: true,
        layerOrder: Object.keys(objects).length,
      };

      addObject(obj);
      setSelection([id]);
    },
    [objects, c, addObject, setSelection]
  );

  // Tap/click for selection
  const handleTap = useCallback(
    (x: number, y: number) => {
      const canvasPoint = screenToCanvas(x, y);
      let hit = false;

      const objArray = Object.values(objects).sort(
        (a, b) => b.layerOrder - a.layerOrder
      );

      for (const obj of objArray) {
        if (!obj.visible || obj.locked) continue;
        const { transform: t, size: s } = obj;
        if (
          canvasPoint.x >= t.x &&
          canvasPoint.x <= t.x + s.width &&
          canvasPoint.y >= t.y &&
          canvasPoint.y <= t.y + s.height
        ) {
          setSelection([obj.id]);
          hit = true;

          // Double tap/click to edit text content on Web
          const now = Date.now();
          if (
            lastTapRef.current &&
            lastTapRef.current.id === obj.id &&
            now - lastTapRef.current.time < 300
          ) {
            if (obj.type === 'text' && Platform.OS === 'web') {
              const newContent = window.prompt('Edit text content:', obj.text?.content || '');
              if (newContent !== null) {
                updateObject(obj.id, {
                  text: {
                    fontFamily: 'Inter',
                    fontSize: 16,
                    fontWeight: 'normal',
                    fontStyle: 'normal',
                    textAlign: 'left',
                    letterSpacing: 0,
                    lineHeight: 1.2,
                    ...(obj.text || {}),
                    content: newContent,
                  },
                });
              }
            }
          }
          lastTapRef.current = { id: obj.id, time: now };
          break;
        }
      }

      if (!hit) {
        clearSelection();
      }
    },
    [objects, screenToCanvas, setSelection, clearSelection, updateObject]
  );

  const getPointerPos = (e: any): Point => {
    const nativeEvent = e.nativeEvent || e;

    // Use getBoundingClientRect for web/electron to enforce absolute positioning relative to the container
    if (Platform.OS === 'web' && containerRef.current) {
      const node = containerRef.current as any;
      const rect = node.getBoundingClientRect ? node.getBoundingClientRect() : null;
      if (rect) {
        return {
          x: nativeEvent.clientX - rect.left,
          y: nativeEvent.clientY - rect.top,
        };
      }
    }

    // Fallback for native or missing rect
    return { x: nativeEvent.locationX || 0, y: nativeEvent.locationY || 0 };
  };

  const handlePointerDown = useCallback(
    (e: any) => {
      const pos = getPointerPos(e);

      if (activeTool === 'hand') {
        isPanningRef.current = true;
        panStartRef.current = pos;
        panSavedRef.current = { ...panOffset };
        return;
      }

      if (activeTool === 'select') {
        // Don't start drawing, just do tap selection
        return;
      }

      if (['rectangle', 'circle', 'ellipse', 'line'].includes(activeTool)) {
        const cp = screenToCanvas(pos.x, pos.y);
        drawStart.current = cp;
        drawCurrent.current = cp;
        isDrawingRef.current = true;
        setIsDrawing(true);
      }

      if (activeTool === 'pen') {
        const cp = screenToCanvas(pos.x, pos.y);
        penPointsRef.current = [cp];
        setPenPath([cp]);
        isDrawingRef.current = true;
        setIsDrawing(true);
      }
    },
    [activeTool, screenToCanvas, panOffset]
  );

  const handlePointerMove = useCallback(
    (e: any) => {
      const pos = getPointerPos(e);

      if (isPanningRef.current) {
        const dx = pos.x - panStartRef.current.x;
        const dy = pos.y - panStartRef.current.y;
        setPanOffset({
          x: panSavedRef.current.x + dx,
          y: panSavedRef.current.y + dy,
        });
        return;
      }

      if (!isDrawingRef.current) return;

      if (['rectangle', 'circle', 'ellipse', 'line'].includes(activeTool)) {
        const cp = screenToCanvas(pos.x, pos.y);
        drawCurrent.current = cp;

        if (activeTool === 'circle') {
          const dx = cp.x - drawStart.current.x;
          const dy = cp.y - drawStart.current.y;
          const r = Math.max(Math.abs(dx), Math.abs(dy));
          setDrawPreview({
            type: activeTool,
            x: drawStart.current.x - r,
            y: drawStart.current.y - r,
            w: r * 2,
            h: r * 2,
            startX: drawStart.current.x,
            startY: drawStart.current.y,
            endX: cp.x,
            endY: cp.y,
          });
        } else {
          const bounds = getBoundsFromPoints(drawStart.current, cp);
          setDrawPreview({
            type: activeTool,
            x: bounds.x,
            y: bounds.y,
            w: bounds.width,
            h: bounds.height,
            startX: drawStart.current.x,
            startY: drawStart.current.y,
            endX: cp.x,
            endY: cp.y,
          });
        }
      }

      if (activeTool === 'pen') {
        const cp = screenToCanvas(pos.x, pos.y);
        penPointsRef.current.push(cp);
        setPenPath([...penPointsRef.current]);
      }
    },
    [activeTool, screenToCanvas]
  );

  const handlePointerUp = useCallback(
    (e: any) => {
      if (isPanningRef.current) {
        isPanningRef.current = false;
        return;
      }

      const pos = getPointerPos(e);

      if (activeTool === 'select') {
        handleTap(pos.x, pos.y);
        return;
      }

      if (activeTool === 'text') {
        const cp = screenToCanvas(pos.x, pos.y);
        
        let initialText = 'Text';
        if (Platform.OS === 'web') {
          const res = window.prompt('Enter text content:', 'Text');
          if (res === null) {
            // User cancelled text creation
            return;
          }
          if (res.trim() !== '') {
            initialText = res;
          }
        }

        const id = generateId();
        const obj: CanvasObject = {
          id,
          type: 'text',
          name: `Text ${Object.keys(objects).length + 1}`,
          transform: {
            x: cp.x,
            y: cp.y,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
          },
          size: { width: 50, height: 12 },
          style: {
            fill: c.text,
            fillOpacity: 1,
            stroke: c.canvasCutPath,
            strokeWidth: 1,
            strokeOpacity: 1,
          },
          text: {
            content: initialText,
            fontFamily: 'Inter',
            fontSize: 16,
            fontWeight: 'normal',
            fontStyle: 'normal',
            textAlign: 'left',
            letterSpacing: 0,
            lineHeight: 1.2,
          },
          locked: false,
          visible: true,
          layerOrder: Object.keys(objects).length,
        };
        addObject(obj);
        setSelection([id]);
        setActiveTool('select');
        return;
      }

      if (isDrawingRef.current) {
        if (['rectangle', 'circle', 'ellipse', 'line'].includes(activeTool)) {
          const cp = screenToCanvas(pos.x, pos.y);
          createShape(drawStart.current, cp);
        }

        if (activeTool === 'pen') {
          createPenPath(penPointsRef.current);
          penPointsRef.current = [];
          setPenPath([]);
        }

        isDrawingRef.current = false;
        setIsDrawing(false);
        setDrawPreview(null);
      }
    },
    [activeTool, screenToCanvas, createShape, createPenPath, handleTap, objects, c, addObject, setSelection, setActiveTool]
  );

  // Wheel zoom
  const handleWheel = useCallback(
    (e: any) => {
      const nativeEvent = e.nativeEvent || e;
      if (nativeEvent.deltaY !== undefined) {
        e.preventDefault?.();
        const delta = nativeEvent.deltaY > 0 ? -0.15 : 0.15;
        const oldZoom = viewport.zoom;
        const newZoom = Math.min(Math.max(oldZoom + delta, 0.25), 4);
        if (oldZoom === newZoom) return;

        // Get pointer position relative to canvas container
        const pos = getPointerPos(e);

        // Calculate new panOffset to zoom towards pos
        setPanOffset(prev => {
          const newX = pos.x - (pos.x - prev.x) * (newZoom / oldZoom);
          const newY = pos.y - (pos.y - prev.y) * (newZoom / oldZoom);
          panSavedRef.current = { x: newX, y: newY };
          return { x: newX, y: newY };
        });

        // Update zoom in store
        prevZoomRef.current = newZoom;
        setViewport({ zoom: newZoom });
      }
    },
    [viewport.zoom, setViewport]
  );

  // Render grid (restricted to the document page sheet boundaries)
  const renderGrid = useCallback(() => {
    if (!grid.visible) return null;

    const lines: React.ReactNode[] = [];
    const gridPx = grid.size * mmToPixel;
    const docWidthPx = canvas.width * mmToPixel;
    const docHeightPx = canvas.height * mmToPixel;

    const cols = Math.floor(docWidthPx / gridPx);
    const rows = Math.floor(docHeightPx / gridPx);

    for (let i = 0; i <= cols; i++) {
      const x = i * gridPx;
      const isMajor = i % 5 === 0;
      lines.push(
        <Line
          key={`v${i}`}
          p1={vec(x, 0)}
          p2={vec(x, docHeightPx)}
          color={isMajor ? c.canvasGridMajor : c.canvasGrid}
          strokeWidth={isMajor ? 1 : 0.5}
        />
      );
    }
    for (let j = 0; j <= rows; j++) {
      const y = j * gridPx;
      const isMajor = j % 5 === 0;
      lines.push(
        <Line
          key={`h${j}`}
          p1={vec(0, y)}
          p2={vec(docWidthPx, y)}
          color={isMajor ? c.canvasGridMajor : c.canvasGrid}
          strokeWidth={isMajor ? 1 : 0.5}
        />
      );
    }

    return <Group>{lines}</Group>;
  }, [grid, canvas.width, canvas.height, mmToPixel, c]);

  // Render canvas objects
  const renderObjects = useCallback(() => {
    return Object.values(objects)
      .filter((obj) => obj.visible)
      .sort((a, b) => a.layerOrder - b.layerOrder)
      .map((obj) => {
        const { transform: t, size: s, style: st } = obj;
        const x = t.x * mmToPixel;
        const y = t.y * mmToPixel;
        const w = s.width * t.scaleX * mmToPixel;
        const h = s.height * t.scaleY * mmToPixel;
        const isSelected = selectedIds.includes(obj.id);

        const elements: React.ReactNode[] = [];

        switch (obj.type) {
          case 'rectangle':
            if (st.fill) {
              elements.push(
                <Rect key={`${obj.id}-fill`} x={x} y={y} width={w} height={h} color={st.fill} style="fill" />
              );
            }
            elements.push(
              <Rect key={`${obj.id}-stroke`} x={x} y={y} width={w} height={h} color={st.stroke} strokeWidth={st.strokeWidth} style="stroke" />
            );
            break;

          case 'circle': {
            const cx = x + w / 2;
            const cy = y + h / 2;
            const r = Math.min(w, h) / 2;
            if (st.fill) {
              elements.push(
                <Circle key={`${obj.id}-fill`} cx={cx} cy={cy} r={r} color={st.fill} style="fill" />
              );
            }
            elements.push(
              <Circle key={`${obj.id}-stroke`} cx={cx} cy={cy} r={r} color={st.stroke} strokeWidth={st.strokeWidth} style="stroke" />
            );
            break;
          }

          case 'ellipse': {
            if (st.fill) {
              elements.push(<Oval key={`${obj.id}-fill`} x={x} y={y} width={w} height={h} color={st.fill} style="fill" />);
            }
            elements.push(<Oval key={`${obj.id}-stroke`} x={x} y={y} width={w} height={h} color={st.stroke} strokeWidth={st.strokeWidth} style="stroke" />);
            break;
          }

          case 'line':
            if (obj.path && obj.path.length >= 2) {
              // Preserve explicit start/end anchors
              const p1x = (t.x + obj.path[0].points[0]) * mmToPixel;
              const p1y = (t.y + obj.path[0].points[1]) * mmToPixel;
              const p2x = (t.x + obj.path[1].points[0]) * mmToPixel;
              const p2y = (t.y + obj.path[1].points[1]) * mmToPixel;
              elements.push(
                <Line key={obj.id} p1={vec(p1x, p1y)} p2={vec(p2x, p2y)} color={st.stroke} strokeWidth={st.strokeWidth} style="stroke" />
              );
            } else {
              elements.push(
                <Line key={obj.id} p1={vec(x, y)} p2={vec(x + w, y + h)} color={st.stroke} strokeWidth={st.strokeWidth} style="stroke" />
              );
            }
            break;

          case 'path': {
            if (obj.path && obj.path.length > 0) {
              const skPath = Skia.Path.Make();
              for (const cmd of obj.path) {
                // Preserve explicit path anchors
                switch (cmd.type) {
                  case 'M':
                    skPath.moveTo(
                      (t.x + cmd.points[0]) * mmToPixel,
                      (t.y + cmd.points[1]) * mmToPixel
                    );
                    break;
                  case 'L':
                    skPath.lineTo(
                      (t.x + cmd.points[0]) * mmToPixel,
                      (t.y + cmd.points[1]) * mmToPixel
                    );
                    break;
                  case 'Z':
                    skPath.close();
                    break;
                }
              }
              elements.push(
                <SkiaPath
                  key={obj.id}
                  path={skPath}
                  color={st.stroke}
                  strokeWidth={st.strokeWidth}
                  style="stroke"
                  strokeCap="round"
                  strokeJoin="round"
                />
              );
            }
            break;
          }

          case 'text': {
            const fontScale = t.scaleX;
            const fontSizePx = (obj.text?.fontSize || 16) * fontScale * mmToPixel;
            const skFont = getSkiaFont(obj.text?.fontFamily || 'System', fontSizePx);

            if (skFont) {
              const textX = x;
              const textY = y + fontSizePx * 0.8; // Align baseline approximately inside the bounding box
              elements.push(
                <SkiaText
                  key={obj.id}
                  font={skFont}
                  text={obj.text?.content || 'Text'}
                  x={textX}
                  y={textY}
                  color={st.fill || st.stroke || c.text}
                />
              );
            } else {
              elements.push(
                <Rect
                  key={`${obj.id}-fallback`}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  color={c.textMuted}
                  style="stroke"
                />
              );
            }
            break;
          }
        }

        // Selection outline
        if (isSelected) {
          elements.push(
            <Rect
              key={`${obj.id}-sel`}
              x={x - 4}
              y={y - 4}
              width={w + 8}
              height={h + 8}
              color={c.canvasSelection}
              strokeWidth={1.5}
              style="stroke"
            >
              <DashPathEffect intervals={[6, 4]} />
            </Rect>
          );
        }

        return <Group key={obj.id}>{elements}</Group>;
      });
  }, [objects, selectedIds, mmToPixel, c, getSkiaFont]);

  // Render shape draw preview
  const renderPreview = useCallback(() => {
    if (!drawPreview) return null;

    const { type, x, y, w, h } = drawPreview;
    const px = x * mmToPixel;
    const py = y * mmToPixel;
    const pw = w * mmToPixel;
    const ph = h * mmToPixel;

    const previewColor = c.primary;

    switch (type) {
      case 'rectangle':
        return (
          <Group>
            <DashPathEffect intervals={[8, 4]} />
            <Rect x={px} y={py} width={pw} height={ph} color={previewColor} strokeWidth={2} style="stroke" />
          </Group>
        );
      case 'circle': {
        const r = Math.min(pw, ph) / 2;
        return (
          <Group>
            <DashPathEffect intervals={[8, 4]} />
            <Circle cx={px + pw / 2} cy={py + ph / 2} r={r} color={previewColor} strokeWidth={2} style="stroke" />
          </Group>
        );
      }
      case 'ellipse':
        return (
          <Group>
            <DashPathEffect intervals={[8, 4]} />
            <Oval x={px} y={py} width={pw} height={ph} color={previewColor} strokeWidth={2} style="stroke" />
          </Group>
        );
      case 'line':
        if (drawPreview.startX !== undefined && drawPreview.startY !== undefined && drawPreview.endX !== undefined && drawPreview.endY !== undefined) {
          return (
            <Group>
              <DashPathEffect intervals={[8, 4]} />
              <Line 
                p1={vec(drawPreview.startX * mmToPixel, drawPreview.startY * mmToPixel)} 
                p2={vec(drawPreview.endX * mmToPixel, drawPreview.endY * mmToPixel)} 
                color={previewColor}
                strokeWidth={2}
                style="stroke"
              />
            </Group>
          );
        }
        return null;
      default:
        return null;
    }
  }, [drawPreview, mmToPixel, c]);

  // Render live pen path preview
  const renderPenPreview = useCallback(() => {
    if (penPath.length < 2) return null;

    const skPath = Skia.Path.Make();
    skPath.moveTo(penPath[0].x * mmToPixel, penPath[0].y * mmToPixel);
    for (let i = 1; i < penPath.length; i++) {
      skPath.lineTo(penPath[i].x * mmToPixel, penPath[i].y * mmToPixel);
    }

    return (
      <SkiaPath
        path={skPath}
        color={c.primary}
        strokeWidth={2}
        style="stroke"
        strokeCap="round"
        strokeJoin="round"
      />
    );
  }, [penPath, mmToPixel, c]);

  // Safe check for Skia Web environment
  const isSkiaReady = Platform.OS !== 'web' || typeof (globalThis as any).CanvasKit !== 'undefined';

  if (!isSkiaReady) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: c.text }}>Canvas Engine Failed to Load</Text>
      </View>
    );
  }

  // Determine cursor style based on active tool
  const cursorStyle = Platform.OS === 'web'
    ? {
        cursor:
          activeTool === 'hand' ? 'grab' :
          activeTool === 'select' ? 'default' :
          'crosshair',
      }
    : {};

  return (
    <View
      ref={containerRef}
      style={[styles.container, styles.canvasWrap, { width, height, backgroundColor: c.background }, cursorStyle as any]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      // @ts-ignore — onWheel works on web
      onWheel={handleWheel}
    >
      <Canvas style={{ width, height }} pointerEvents="none">
        <Group
          transform={[
            { translateX: panOffset.x },
            { translateY: panOffset.y },
            { scale: scaleVal },
          ]}
        >
          {/* Sheet Canvas background */}
          <Rect
            key="sheet-bg"
            x={0}
            y={0}
            width={canvas.width * mmToPixel}
            height={canvas.height * mmToPixel}
            color={c.canvasBackground}
            style="fill"
          />

          {/* Grid */}
          {renderGrid()}

          {/* Sheet Canvas border */}
          <Rect
            key="sheet-border"
            x={0}
            y={0}
            width={canvas.width * mmToPixel}
            height={canvas.height * mmToPixel}
            color={c.border}
            strokeWidth={1}
            style="stroke"
          />

          {/* Objects */}
          {renderObjects()}
          {/* Shape draw preview */}
          {renderPreview()}
          {/* Pen draw preview */}
          {renderPenPreview()}
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  canvasWrap: {
    overflow: 'hidden',
  },
});
