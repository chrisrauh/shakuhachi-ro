// SPDX-License-Identifier: MPL-2.0

/**
 * RenderOptions - Configuration interface for ScoreRenderer
 *
 * Provides type-safe configuration for all aspects of shakuhachi score rendering.
 * All options are optional - defaults come from DEFAULT_RENDER_OPTIONS below.
 *
 * Following "Explicit Over Implicit" principle - all configuration is visible
 * and documented in one place.
 */

import {
  NOTATION_FONTS,
  DEFAULT_NOTATION_FONT,
} from '../constants/notation-fonts';
import {
  columnBreakLineReachAbove,
  octaveMarkReachAbove,
} from '../modifiers/mark-geometry';
import type { DurationLinePosition } from '../modifiers/Modifier';

/**
 * SVG viewport dimensions. Kept separate from the other options because they
 * have no default: when unset, dimensions are auto-detected from the container.
 */
export interface ViewportOptions {
  /**
   * SVG viewport width in pixels
   * If not specified, uses container element dimensions
   * @default undefined (auto-detect from container)
   */
  width?: number;

  /**
   * SVG viewport height in pixels
   * If not specified, uses container element dimensions
   * @default undefined (auto-detect from container)
   */
  height?: number;
}

/**
 * Configuration options for rendering shakuhachi scores
 */
export interface RenderOptions extends ViewportOptions {
  // =========================================================================
  // Display Options
  // =========================================================================

  /**
   * Whether to show octave marks (乙, 甲)
   * @default true
   */
  showOctaveMarks?: boolean;

  /**
   * Whether to show debug labels (romanji, note numbers)
   * Useful for development and debugging
   * @default false
   */
  showDebugLabels?: boolean;

  // =========================================================================
  // Layout Options
  // =========================================================================

  /**
   * Number of notes to display per column before breaking to next column
   * @default 10
   */
  notesPerColumn?: number;

  /**
   * Horizontal spacing between columns in pixels
   * @default 35
   */
  columnSpacing?: number;

  /**
   * Width allocated for each column in pixels
   * @default 100
   */
  columnWidth?: number;

  /**
   * Top margin in pixels to prevent octave mark clipping
   * Must clear the octave mark, so unless set it is derived from where the
   * octave mark is drawn and octaveMarkFontSize (see mark-geometry). With
   * durationLines 'center', it also clears a duration line that comes on from
   * the previous column (columnBreakLineReachAbove).
   * @default 34, at the default octaveMarkFontSize
   */
  topMargin?: number;

  // =========================================================================
  // Note Typography
  // =========================================================================

  /**
   * Font size for main note characters in pixels
   * @default 32
   */
  noteFontSize?: number;

  /**
   * Font weight for main note characters
   * Uses CSS font-weight values (100-900)
   * @default 400
   */
  noteFontWeight?: number;

  /**
   * Vertical spacing between notes (baseline to baseline) in pixels
   * @default 44
   */
  noteVerticalSpacing?: number;

  /**
   * Font family for note characters
   * @default 'Noto Sans JP, sans-serif'
   */
  noteFontFamily?: string;

  /**
   * Color for note characters
   * @default '#000'
   */
  noteColor?: string;

  // =========================================================================
  // Octave Mark Configuration
  // =========================================================================

  /**
   * Font size for octave marks (乙, 甲) in pixels
   * @default 12
   */
  octaveMarkFontSize?: number;

  /**
   * Font weight for octave marks
   * Heavier than notes to maintain stroke proportion at smaller size
   * @default 500
   */
  octaveMarkFontWeight?: number;

  // =========================================================================
  // Meri/Kari Mark Configuration
  // =========================================================================

  /**
   * Font size for meri/kari marks (メ, 中, 大) in pixels
   * @default 14
   */
  meriKariFontSize?: number;

  /**
   * Font weight for meri/kari marks
   * Heavier to maintain stroke proportion at smaller size
   * @default 500
   */
  meriKariFontWeight?: number;

  // =========================================================================
  // Duration Dot Configuration
  // =========================================================================

  /**
   * Gap between a duration dot and the mark above it: the note's baseline, or
   * the end of its last stroke. The next note keeps its usual distance below
   * the dot, so the dot's space in the column follows from this gap.
   * @default 14
   */
  durationDotGap?: number;

  /**
   * Where the lines that halve or quarter a note go: beside the note, on the
   * right of the column, or on the column's centre line, as in Koga's scores
   * (#507). The same score can show either.
   * @default 'side'
   */
  durationLines?: DurationLinePosition;

  // =========================================================================
  // Debug Label Configuration
  // =========================================================================

  /**
   * Font size for debug labels (romanji, note info) in pixels
   * @default 7
   */
  debugLabelFontSize?: number;

  /**
   * Horizontal offset from note center for debug labels
   * @default 25
   */
  debugLabelOffsetX?: number;

  /**
   * Vertical offset from note baseline for debug labels
   * @default -6
   */
  debugLabelOffsetY?: number;

  /**
   * Font family for debug labels
   * @default 'monospace'
   */
  debugLabelFontFamily?: string;

  /**
   * Color for debug labels
   * @default '#999'
   */
  debugLabelColor?: string;

  // =========================================================================
  // Viewport Options (width/height live in ViewportOptions)
  // =========================================================================

  /**
   * Automatically re-render when container size changes.
   * Uses ResizeObserver to detect viewport changes and trigger re-rendering.
   * @default true
   */
  autoResize?: boolean;
}

/**
 * Render options after defaults are applied: every option is defined except
 * the viewport dimensions, which stay optional.
 */
export type ResolvedRenderOptions = Required<
  Omit<RenderOptions, keyof ViewportOptions>
> &
  ViewportOptions;

const DEFAULT_OCTAVE_MARK_FONT_SIZE = 12;

/**
 * Default values for all render options
 */
export const DEFAULT_RENDER_OPTIONS: ResolvedRenderOptions = {
  // Display options
  showOctaveMarks: true,
  showDebugLabels: false,

  // Layout options
  notesPerColumn: 10,
  columnSpacing: 35,
  columnWidth: 100,
  topMargin: octaveMarkReachAbove(DEFAULT_OCTAVE_MARK_FONT_SIZE),

  // Note typography
  noteFontSize: 32,
  noteFontWeight: 400,
  noteVerticalSpacing: 44,
  noteFontFamily: NOTATION_FONTS[DEFAULT_NOTATION_FONT],
  noteColor: '#000',

  // Octave mark configuration
  octaveMarkFontSize: DEFAULT_OCTAVE_MARK_FONT_SIZE,
  octaveMarkFontWeight: 500,

  // Meri/Kari mark configuration
  meriKariFontSize: 14,
  meriKariFontWeight: 500,

  // Duration dot configuration
  durationDotGap: 14,
  durationLines: 'side',

  // Debug label configuration
  debugLabelFontSize: 7,
  debugLabelOffsetX: 25,
  debugLabelOffsetY: -6,
  debugLabelFontFamily: 'monospace',
  debugLabelColor: '#999',

  // Viewport options (width/height are auto-detected when unset)
  autoResize: true,
};

/**
 * Merges user-provided options with defaults
 *
 * A top margin that isn't given follows the octave mark's font size, so the
 * first note's octave mark stays clear of the top whatever its size. On the
 * centre line, a duration line that comes on from the previous column starts
 * above the first note, so the margin leaves room for that too (#507).
 *
 * @param options - User-provided options (partial)
 * @returns Options with all values defined except width/height
 */
export function mergeWithDefaults(
  options: RenderOptions = {},
): ResolvedRenderOptions {
  const merged = {
    ...DEFAULT_RENDER_OPTIONS,
    ...options,
  };
  if (options.topMargin !== undefined) return merged;
  const octaveMarkRoom = octaveMarkReachAbove(merged.octaveMarkFontSize);
  const topMargin =
    merged.durationLines === 'center'
      ? Math.max(octaveMarkRoom, columnBreakLineReachAbove(merged.noteFontSize))
      : octaveMarkRoom;
  return { ...merged, topMargin };
}
