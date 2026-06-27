/**
 * File Service — unified import/export handler.
 * Works on both native (expo-document-picker) and web/Electron (HTML5 File API).
 */
import { Platform } from 'react-native';
import { parsePLT, pltToCanvasPaths } from '../core/hpgl/parser';
import { generatePLT, HPGLGenerator } from '../core/hpgl/generator';
import { parseSVG, exportSVG } from '../core/formats/svg';
import { importTPL, exportTPL, createTPL } from '../core/formats/tpl';
import { importPFL, exportPFL } from '../core/formats/pfl';
import type { CanvasObject } from '../types/canvas';
import type { TPLFile } from '../types/formats';

export type ImportFormat = 'plt' | 'svg' | 'tpl' | 'pfl';
export type ExportFormat = 'plt' | 'svg' | 'tpl' | 'pfl';

export interface ImportResult {
  success: boolean;
  format: ImportFormat;
  objects?: CanvasObject[];
  template?: TPLFile;
  profile?: any;
  error?: string;
  filename?: string;
}

export interface ExportResult {
  success: boolean;
  uri?: string;
  error?: string;
}

const EXT_MAP: Record<string, ImportFormat> = {
  '.plt': 'plt',
  '.hpgl': 'plt',
  '.svg': 'svg',
  '.tpl': 'tpl',
  '.pfl': 'pfl',
};

// ==============================
// WEB FILE PICKER (Electron/Browser)
// ==============================

function pickFileWeb(accept: string): Promise<{ name: string; content: string } | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const content = await file.text();
      resolve({ name: file.name, content });
    };

    // Handle cancel
    input.addEventListener('cancel', () => resolve(null));

    document.body.appendChild(input);
    input.click();

    // Cleanup after a delay
    setTimeout(() => {
      document.body.removeChild(input);
    }, 60000);
  });
}

function downloadFileWeb(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ==============================
// IMPORT
// ==============================

/**
 * Open a file picker and import the selected file.
 */
export async function importFile(
  allowedFormats?: ImportFormat[]
): Promise<ImportResult> {
  try {
    let filename: string;
    let content: string;

    if (Platform.OS === 'web') {
      // Web/Electron: use HTML5 File API
      const acceptExts = allowedFormats
        ? allowedFormats.map((f) => `.${f === 'plt' ? 'plt,.hpgl' : f}`).join(',')
        : '.plt,.hpgl,.svg,.tpl,.pfl';

      const picked = await pickFileWeb(acceptExts);
      if (!picked) {
        return { success: false, format: 'plt', error: 'Cancelled' };
      }
      filename = picked.name;
      content = picked.content;
    } else {
      // Native: use expo-document-picker
      const DocumentPicker = require('expo-document-picker');
      const FileSystem = require('expo-file-system');

      const result = await DocumentPicker.getDocumentAsync({
        type: ['*/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]) {
        return { success: false, format: 'plt', error: 'Cancelled' };
      }

      const asset = result.assets[0];
      content = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      filename = asset.name;
    }

    const ext = getExtension(filename);
    const format = EXT_MAP[ext] || detectFormat(content);

    return parseContent(content, format, filename);
  } catch (err: any) {
    return {
      success: false,
      format: 'plt',
      error: err.message || 'Import failed',
    };
  }
}

// ==============================
// EXPORT
// ==============================

/**
 * Export data to a file.
 */
export async function exportFile(
  data: string,
  filename: string,
  format: ExportFormat
): Promise<ExportResult> {
  try {
    if (Platform.OS === 'web') {
      downloadFileWeb(data, filename, getMimeType(format));
      return { success: true, uri: filename };
    } else {
      const FileSystem = require('expo-file-system');
      const Sharing = require('expo-sharing');

      const dir = FileSystem.cacheDirectory + 'exports/';
      await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
      const uri = dir + filename;

      await FileSystem.writeAsStringAsync(uri, data, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: getMimeType(format),
          dialogTitle: `Export ${filename}`,
        });
      }

      return { success: true, uri };
    }
  } catch (err: any) {
    return { success: false, error: err.message || 'Export failed' };
  }
}

/**
 * Export current design as PLT.
 */
export async function exportAsPLT(
  objects: CanvasObject[],
  filename: string = 'design.plt'
): Promise<ExportResult> {
  const hpgl = generatePLT(objects);
  return exportFile(hpgl, filename, 'plt');
}

/**
 * Export current design as SVG.
 */
export async function exportAsSVG(
  objects: CanvasObject[],
  canvasWidth: number,
  canvasHeight: number,
  filename: string = 'design.svg'
): Promise<ExportResult> {
  const svg = exportSVG(objects, canvasWidth, canvasHeight);
  return exportFile(svg, filename, 'svg');
}

/**
 * Export as TPL template.
 */
export async function exportAsTPL(
  template: any,
  filename: string = 'template.tpl'
): Promise<ExportResult> {
  const data = typeof template === 'string' ? template : JSON.stringify(template, null, 2);
  return exportFile(data, filename, 'tpl');
}

// === Helpers ===

function parseContent(
  content: string,
  format: ImportFormat,
  filename: string
): ImportResult {
  try {
    switch (format) {
      case 'plt': {
        const plt = parsePLT(content);
        const pathArrays = pltToCanvasPaths(plt);
        // Convert parsed paths to CanvasObjects
        const objects: CanvasObject[] = pathArrays.map((pathCmds, i) => ({
          id: `import-${Date.now()}-${i}`,
          type: 'path' as const,
          name: `Path ${i + 1}`,
          transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
          size: { width: 100, height: 100 },
          style: {
            fill: null,
            fillOpacity: 1,
            stroke: '#10B981',
            strokeWidth: 2,
            strokeOpacity: 1,
          },
          path: pathCmds,
          locked: false,
          visible: true,
          layerOrder: i,
        }));
        return { success: true, format, objects, filename };
      }
      case 'svg': {
        const objects = parseSVG(content);
        return { success: true, format, objects, filename };
      }
      case 'tpl': {
        const template = importTPL(content);
        return { success: true, format, template, filename };
      }
      case 'pfl': {
        const profile = importPFL(content);
        return { success: true, format, profile, filename };
      }
      default:
        return { success: false, format, error: `Unsupported format: ${format}` };
    }
  } catch (err: any) {
    return { success: false, format, error: err.message || 'Parse error' };
  }
}

function detectFormat(content: string): ImportFormat {
  const trimmed = content.trim();
  if (trimmed.startsWith('IN;') || trimmed.startsWith('PU') || trimmed.startsWith('PD')) {
    return 'plt';
  }
  if (trimmed.startsWith('<svg') || trimmed.startsWith('<?xml')) {
    return 'svg';
  }
  try {
    const json = JSON.parse(trimmed);
    if (json.format === 'cutterPro-tpl') return 'tpl';
    if (json.format === 'cutterPro-pfl') return 'pfl';
  } catch {}
  return 'plt'; // fallback
}

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.substring(dot).toLowerCase() : '';
}

function getMimeType(format: ExportFormat): string {
  switch (format) {
    case 'plt': return 'application/vnd.hp-hpgl';
    case 'svg': return 'image/svg+xml';
    case 'tpl': return 'application/json';
    case 'pfl': return 'application/json';
    default: return 'application/octet-stream';
  }
}
