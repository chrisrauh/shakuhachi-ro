// SPDX-License-Identifier: MPL-2.0

/**
 * Unit tests for DurationMarksModifier
 */

import { describe, it, expect, vi } from 'vitest';
import { DurationMarksModifier, durationSlots } from './DurationMarksModifier';
import type { RenderingBackend } from '../renderer/RenderingBackend';
import { parseBeats } from '../types/Duration';
import {
  GLYPH_CENTRE,
  IDEOGRAPHIC_FACE_BOTTOM,
  IDEOGRAPHIC_FACE_TOP,
} from './mark-geometry';

const layout = {
  distanceToNext: 0,
  noteFontSize: 32,
  noteSpacing: 44,
  dotGap: 14,
  durationLines: 'side' as const,
  firstInColumn: false,
  lastInColumn: false,
};

const DOT_RADIUS = 2.5;

/** Renders the marks of a note at (100, 200) and returns what was drawn */
function draw(
  duration: string,
  linesContinue = false,
  durationLines: 'side' | 'center' = 'side',
  linesFromPrevious = false,
  lastInColumn = false,
  firstInColumn = false,
) {
  const marks = new DurationMarksModifier(
    durationSlots(parseBeats(duration)!),
    linesContinue,
    linesFromPrevious,
  );
  const drawLine = vi.fn();
  const drawCircle = vi.fn();
  const distanceToNext = 44 + marks.extraHeight(layout);
  marks.render(
    { drawLine, drawCircle } as unknown as RenderingBackend,
    100,
    200,
    {
      ...layout,
      distanceToNext,
      durationLines,
      lastInColumn,
      firstInColumn,
    },
  );
  const lines = drawLine.mock.calls.map(([x1, y1, x2, y2]) => ({
    x1,
    y1,
    x2,
    y2,
  }));
  return {
    strokes: lines.filter((l) => l.x1 === 100),
    lines: lines.filter((l) => l.x1 !== 100),
    dots: drawCircle.mock.calls.map(([x, y]) => ({ x, y })),
    distanceToNext,
  };
}

describe('durationSlots', () => {
  it('marks nothing for one beat', () => {
    expect(
      DurationMarksModifier.marksAnything(durationSlots(parseBeats('1')!)),
    ).toBe(false);
  });

  it('writes whole beats before the half, and the half as a dot', () => {
    expect(durationSlots(parseBeats('7/2')!)).toEqual([
      { kind: 'note', lines: 0 },
      { kind: 'stroke', lines: 0 },
      { kind: 'stroke', lines: 0 },
      { kind: 'dot', lines: 0 },
    ]);
  });
});

describe('DurationMarksModifier', () => {
  it('draws a stroke on the column axis, between this note and the next', () => {
    const { strokes, distanceToNext } = draw('2');

    expect(strokes).toHaveLength(1);
    expect(strokes[0].y1).toBeGreaterThan(200);
    expect(strokes[0].y2).toBeLessThan(200 + distanceToNext - 32);
  });

  it('hangs the dot after whole beats the gap below the note, with no line', () => {
    // Dawn in the Forest: ロ・ リ, the line starting at リ
    const { dots, lines } = draw('3/2', true);

    expect(dots).toEqual([{ x: 100, y: 200 + 14 + DOT_RADIUS }]);
    expect(lines).toHaveLength(0);
  });

  it('hangs a dot after a stroke the gap below the end of the stroke', () => {
    const { strokes, dots } = draw('5/2');

    expect(dots[0].y - DOT_RADIUS - strokes[0].y2).toBeCloseTo(14);
  });

  it('leaves the next note as far below the dot as below a plain note', () => {
    // A plain note's baseline is a note's spacing below the one before; after
    // a dot it is that far below the bottom of the dot
    for (const duration of ['3/2', '5/2', '3/4']) {
      const { dots, distanceToNext } = draw(duration);
      expect(200 + distanceToNext).toBeCloseTo(dots[0].y + DOT_RADIUS + 44);
    }
  });

  it("runs a half-beat note's line on beside its dot, as one line", () => {
    // Gyoson: リ レ・ under one line
    const { dots, lines } = draw('3/4');
    const [noteLine, dotLine] = lines;

    expect(lines).toHaveLength(2);
    expect(dotLine.x1).toBe(noteLine.x1);
    expect(dotLine.y1).toBe(noteLine.y2);
    expect(dotLine.y2).toBeGreaterThan(dots[0].y);
  });

  it('runs the last lines on to the next note when it has lines', () => {
    const { lines, distanceToNext } = draw('3/4', true);

    expect(lines.at(-1)!.y2).toBe(200 + distanceToNext - 22);
  });

  it('draws the lines on the column centre line, spread evenly about it', () => {
    // Notes this short have no strokes, so every line drawn is a duration line
    const lineXs = (duration: string) => {
      const { strokes, lines } = draw(duration, false, 'center');
      return [...strokes, ...lines].map((l) => l.x1).sort((a, b) => a - b);
    };

    expect(lineXs('1/2')).toEqual([100]);
    const [left, right] = lineXs('1/4');
    expect((left + right) / 2).toBe(100);
    // A gap of an eighth of the 32px font, as in Kurokami
    expect(right - left).toBe(4);
  });

  it('runs a centre line from the middle of this glyph to the middle of the next', () => {
    // Kurokami: the line starts in the glyph, not above it
    const glyphMiddle = 32 * GLYPH_CENTRE;
    const { strokes, distanceToNext } = draw('1/2', true, 'center');

    expect(strokes).toHaveLength(1);
    expect(strokes[0].y1).toBeCloseTo(200 - glyphMiddle);
    expect(strokes[0].y2).toBeCloseTo(200 + distanceToNext - glyphMiddle);
  });

  it('centres the line of a half-beat note alone on its glyph, half way to the next note each way', () => {
    const glyphMiddle = 200 - 32 * GLYPH_CENTRE;
    const { strokes, distanceToNext } = draw('1/2', false, 'center');

    expect(strokes).toHaveLength(1);
    expect(strokes[0].y1).toBeCloseTo(glyphMiddle - distanceToNext / 2);
    expect(strokes[0].y2).toBeCloseTo(glyphMiddle + distanceToNext / 2);
  });

  it("draws nothing above the middle of a group's last glyph", () => {
    // The previous note's line already runs to the middle of this glyph
    const { strokes } = draw('1/2', false, 'center', true);

    expect(strokes.every((l) => l.y1 >= 200 - 32 * GLYPH_CENTRE - 0.001)).toBe(
      true,
    );
  });

  it('runs a centre line as far past the glyph at both ends of a column break', () => {
    // The ideographic face of the note at baseline 200, in a 32px font
    const faceTop = 200 - 32 * IDEOGRAPHIC_FACE_TOP;
    const faceBottom = 200 - 32 * IDEOGRAPHIC_FACE_BOTTOM;
    // Last in its column, the line going on in the next column
    const [end] = draw('1/2', true, 'center', true, true).strokes;
    // First in its column, the line coming on from the previous column
    const [start] = draw('1/2', true, 'center', true, false, true).strokes;

    expect(end.y2 - faceBottom).toBeGreaterThan(0);
    expect(faceTop - start.y1).toBeCloseTo(end.y2 - faceBottom);
  });

  it('is as wide as its most lines', () => {
    const width = (duration: string) =>
      new DurationMarksModifier(
        durationSlots(parseBeats(duration)!),
        false,
      ).getWidth();

    expect(width('2')).toBe(0);
    expect(width('1/4')).toBeGreaterThan(width('3/4'));
  });
});
