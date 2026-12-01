// SPDX-License-Identifier: MPL-2.0

import { describe, it, expect } from 'vitest';
import {
  FINGERINGS,
  PITCH_RANGE,
  defaultFingering,
  namedFingering,
  parseTablePitch,
  pitchForFingering,
  type WrittenFingering,
} from './kinko-fingerings';
import { MusicXMLSerializer } from '../parser/MusicXMLSerializer';
import { MusicXMLParser } from '../parser/MusicXMLParser';
import { ABCSerializer } from '../parser/ABCSerializer';
import { ABCParser } from '../parser/ABCParser';
import type { ScoreNote } from '../types/ScoreData';

const LETTERS = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

/** Every semitone from C4 to D7, as table pitches */
const RANGE = Array.from({ length: 39 }, (_, i) => {
  return `${LETTERS[i % 12]}${4 + Math.floor(i / 12)}`;
});

const toNote = ({
  character,
  register,
  accidental,
}: WrittenFingering): ScoreNote => ({
  character,
  register,
  duration: '1',
  ...(accidental && { accidental }),
});

const named = FINGERINGS.flatMap((f) => (f.written ? [f.written] : []));

describe('fingering table', () => {
  it("lists Koga's 84 fingerings, in order, with five holes each", () => {
    const koga = FINGERINGS.filter((f) => f.koga !== undefined);
    expect(koga.map((f) => f.koga)).toEqual(
      Array.from({ length: 84 }, (_, i) => i + 1),
    );
    for (const { holes } of FINGERINGS) {
      expect(holes).toMatch(/^[●○◐◕◔]{5}$/);
    }
  });

  it('lists holes from 1, nearest the bottom of the flute, to the thumb hole 5', () => {
    // Otsu tsu opens only hole 1
    const tsu = FINGERINGS.find(
      (f) =>
        f.written?.character === 'tsu' &&
        f.written.register === 0 &&
        !f.written.accidental,
    );
    expect(tsu?.holes).toBe('○●●●●');
  });

  it('spans C4–D7', () => {
    expect(PITCH_RANGE).toBe('C4–D7');
  });

  it('gives every pitch in range one default', () => {
    const missing = RANGE.filter(
      (pitch) => !defaultFingering(parseTablePitch(pitch)),
    );
    expect(missing).toEqual([]);
  });

  it('says where every row that is not from Koga comes from', () => {
    for (const f of FINGERINGS) {
      if (f.koga === undefined) expect(f.source).toBeTruthy();
    }
  });

  it('can store several sets of holes for one fingering, all at one pitch', () => {
    const kanHi = FINGERINGS.filter(
      ({ written }) =>
        written?.character === 'hi' &&
        written.register === 1 &&
        !written.accidental,
    );

    expect(kanHi.map((f) => f.holes)).toEqual(['●●○○●', '●○○○●']);
    expect(new Set(kanHi.map((f) => f.pitch))).toEqual(new Set(['C6']));
  });

  it("writes otsu ハ, as Koga's Kurokami score does, with ni shi go no ha's pitch", () => {
    const ha = pitchForFingering({ character: 'ha', register: 0 });
    expect(ha).toEqual(
      pitchForFingering({ character: 'ni-shi-go-no-ha', register: 0 }),
    );
    expect(ha).toEqual({ letter: 'C', alter: 0, octave: 5 });
  });

  it('marks only named fingerings as defaults', () => {
    for (const f of FINGERINGS) {
      if (f.default) expect(f.written).toBeDefined();
    }
  });

  it('keeps every named fingering through MusicXML and back', () => {
    const notes = named.map(toNote);
    const xml = MusicXMLSerializer.serialize({ title: 'All', notes });
    expect(MusicXMLParser.parse(xml).notes).toEqual(notes);
  });

  it('keeps every named fingering through ABC and back', () => {
    const notes = named.map(toNote);
    const abc = ABCSerializer.serialize({ title: 'All', notes });
    expect(ABCParser.parse(abc).notes).toEqual(notes);
  });

  describe('fingerings no chart lists', () => {
    const unlisted: WrittenFingering[] = [
      { character: 'ri', register: 1 }, // kan ri
      { character: 'ri', register: 1, accidental: 'meri' }, // as otsu ri meri, a tone down
      { character: 'ro', register: 0, accidental: 'kari' }, // no ro kari anywhere
      { character: 're', register: 0, accidental: 'chu-meri' },
      { character: 'chi', register: 0, accidental: 'dai-kari' },
    ];

    it('estimates a pitch from the character, the octave and the mark', () => {
      expect(unlisted.map(pitchForFingering)).toEqual([
        { letter: 'C', alter: 0, octave: 6 },
        { letter: 'A', alter: 1, octave: 5 },
        { letter: 'D', alter: 1, octave: 4 },
        { letter: 'F', alter: 1, octave: 4 },
        { letter: 'A', alter: 1, octave: 4 },
      ]);
    });

    it('keeps them through MusicXML and ABC, and back', () => {
      const notes = unlisted.map(toNote);
      const xml = MusicXMLSerializer.serialize({ title: 'Unlisted', notes });
      const abc = ABCSerializer.serialize({ title: 'Unlisted', notes });

      expect(MusicXMLParser.parse(xml).notes).toEqual(notes);
      expect(ABCParser.parse(abc).notes).toEqual(notes);
    });

    it("gives the pitch's default when the note was changed after export", () => {
      // Exported as C6, then moved to D6 in other software
      expect(
        namedFingering({ letter: 'D', alter: 0, octave: 6 }, 'ri'),
      ).toBeUndefined();
    });
  });
});
