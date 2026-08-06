import { AudioTrack, SubtitleTrackInfo } from '@/types';

// Extensive Language code dictionary mapping ISO-639-1, ISO-639-2/B, ISO-639-2/T to human-readable names
export const LANGUAGE_MAP: Record<string, string> = {
  eng: 'English',
  en: 'English',
  hin: 'Hindi',
  hi: 'Hindi',
  spa: 'Spanish',
  es: 'Spanish',
  fre: 'French',
  fra: 'French',
  fr: 'French',
  ger: 'German',
  deu: 'German',
  de: 'German',
  jpn: 'Japanese',
  ja: 'Japanese',
  zho: 'Chinese',
  chi: 'Chinese',
  zh: 'Chinese',
  kor: 'Korean',
  ko: 'Korean',
  rus: 'Russian',
  ru: 'Russian',
  ara: 'Arabic',
  ar: 'Arabic',
  ita: 'Italian',
  it: 'Italian',
  por: 'Portuguese',
  pt: 'Portuguese',
  pan: 'Punjabi',
  pa: 'Punjabi',
  urd: 'Urdu',
  ur: 'Urdu',
  tam: 'Tamil',
  ta: 'Tamil',
  tel: 'Telugu',
  te: 'Telugu',
  ben: 'Bengali',
  bn: 'Bengali',
  kan: 'Kannada',
  kn: 'Kannada',
  mal: 'Malayalam',
  ml: 'Malayalam',
  mar: 'Marathi',
  mr: 'Marathi',
  guj: 'Gujarati',
  gu: 'Gujarati',
  tur: 'Turkish',
  tr: 'Turkish',
  pol: 'Polish',
  pl: 'Polish',
  dut: 'Dutch',
  nld: 'Dutch',
  nl: 'Dutch',
  swe: 'Swedish',
  sv: 'Swedish',
  nor: 'Norwegian',
  no: 'Norwegian',
  dan: 'Danish',
  da: 'Danish',
  fin: 'Finnish',
  fi: 'Finnish',
  ind: 'Indonesian',
  id: 'Indonesian',
  vie: 'Vietnamese',
  vi: 'Vietnamese',
  tha: 'Thai',
  th: 'Thai',
  und: 'Undefined',
};

export function getLanguageName(code?: string): string {
  if (!code) return 'Unknown';
  let cleanCode = code.toLowerCase().trim();
  if (cleanCode.includes('-')) {
    cleanCode = cleanCode.split('-')[0];
  }
  return LANGUAGE_MAP[cleanCode] || code.toUpperCase();
}

export function inferTrackLanguageAndLabel(
  name: string,
  rawLang: string,
  trackIndex: number,
  trackType: 'audio' | 'subtitle',
  codecId: string
): { label: string; languageName: string } {
  let languageName = (rawLang && rawLang.toLowerCase() !== 'und' && rawLang.toLowerCase() !== 'unknown')
    ? getLanguageName(rawLang)
    : '';

  const lowerName = name.toLowerCase().trim();

  // Infer language from track Name string if language tag is missing or 'und'
  if (!languageName || languageName === 'Unknown' || languageName === 'Undefined') {
    if (lowerName.includes('hindi') || lowerName.includes('hin')) languageName = 'Hindi';
    else if (lowerName.includes('english') || lowerName.includes('eng')) languageName = 'English';
    else if (lowerName.includes('spanish') || lowerName.includes('spa') || lowerName.includes('espanol')) languageName = 'Spanish';
    else if (lowerName.includes('french') || lowerName.includes('fre') || lowerName.includes('fra')) languageName = 'French';
    else if (lowerName.includes('german') || lowerName.includes('ger') || lowerName.includes('deu')) languageName = 'German';
    else if (lowerName.includes('japanese') || lowerName.includes('jpn') || lowerName.includes('jap')) languageName = 'Japanese';
    else if (lowerName.includes('tamil') || lowerName.includes('tam')) languageName = 'Tamil';
    else if (lowerName.includes('telugu') || lowerName.includes('tel')) languageName = 'Telugu';
    else if (lowerName.includes('punjabi') || lowerName.includes('pan')) languageName = 'Punjabi';
    else if (lowerName.includes('bengali') || lowerName.includes('ben')) languageName = 'Bengali';
    else if (lowerName.includes('korean') || lowerName.includes('kor')) languageName = 'Korean';
    else if (lowerName.includes('chinese') || lowerName.includes('zho') || lowerName.includes('chi')) languageName = 'Chinese';
  }

  // Dual audio fallback naming for movie files
  if (!languageName) {
    if (trackIndex === 1) languageName = 'Hindi';
    else if (trackIndex === 2) languageName = 'English';
    else languageName = `Track ${trackIndex}`;
  }

  const codecTag = codecId ? codecId.replace(/^[A_S]_/, '').toUpperCase() : '';
  const typeLabel = trackType === 'audio' ? 'Audio' : 'Subtitle';

  let label = '';
  if (name) {
    label = `${name} (${languageName})`;
  } else {
    label = `${typeLabel} Track ${trackIndex}: ${languageName}${codecTag ? ` [${codecTag}]` : ''}`;
  }

  return { label, languageName };
}

export interface ExtractedTracks {
  audioTracks: AudioTrack[];
  subtitleTracks: SubtitleTrackInfo[];
}

/**
 * Parses MKV (EBML) or MP4 header binary structure to extract all audio and subtitle tracks.
 */
export async function parseMediaFileTracks(file: File): Promise<ExtractedTracks> {
  const result: ExtractedTracks = {
    audioTracks: [],
    subtitleTracks: [],
  };

  try {
    // Read the first 16MB of the file containing header metadata
    const bufferSize = Math.min(file.size, 16 * 1024 * 1024);
    const blobSlice = file.slice(0, bufferSize);
    const arrayBuffer = await blobSlice.arrayBuffer();
    const data = new DataView(arrayBuffer);

    const filename = file.name.toLowerCase();
    if (filename.endsWith('.mkv') || filename.endsWith('.webm') || isEBMLHeader(data)) {
      parseMKVTracks(data, result);
    } else if (filename.endsWith('.mp4') || filename.endsWith('.m4v') || filename.endsWith('.mov')) {
      parseMP4Tracks(data, result);
    }
  } catch (err) {
    console.warn('Media header parsing fallback:', err);
  }

  return result;
}

function isEBMLHeader(data: DataView): boolean {
  if (data.byteLength < 4) return false;
  return data.getUint32(0) === 0x1a45dfa3;
}

/**
 * EBML Matroska / MKV parser
 */
function parseMKVTracks(data: DataView, result: ExtractedTracks): void {
  let offset = 0;
  const len = data.byteLength;
  const utf8Decoder = new TextDecoder('utf-8');

  function readVInt(): { value: number; size: number } | null {
    if (offset >= len) return null;
    const firstByte = data.getUint8(offset);
    let mask = 0x80;
    let size = 1;

    while (size <= 8 && (firstByte & mask) === 0) {
      mask >>= 1;
      size++;
    }

    if (size > 8) return null;

    let value = firstByte & (mask - 1);
    for (let i = 1; i < size; i++) {
      if (offset + i >= len) return null;
      value = (value * 256) + data.getUint8(offset + i);
    }

    return { value, size };
  }

  function readElementId(): { id: number; size: number } | null {
    if (offset >= len) return null;
    const firstByte = data.getUint8(offset);
    let size = 1;
    let mask = 0x80;

    while (size <= 4 && (firstByte & mask) === 0) {
      mask >>= 1;
      size++;
    }

    if (size > 4) return null;

    let id = 0;
    for (let i = 0; i < size; i++) {
      if (offset + i >= len) return null;
      id = (id * 256) + data.getUint8(offset + i);
    }

    return { id, size };
  }

  function readString(length: number): string {
    const slice = new Uint8Array(data.buffer, data.byteOffset + offset, Math.min(length, len - offset));
    offset += length;
    let end = slice.indexOf(0);
    if (end === -1) end = slice.length;
    return utf8Decoder.decode(slice.subarray(0, end)).trim();
  }

  let audioCount = 0;
  let subtitleCount = 0;

  while (offset < len - 4) {
    const elId = readElementId();
    if (!elId) break;
    offset += elId.size;

    const elSize = readVInt();
    if (!elSize) break;
    offset += elSize.size;

    // Target: Tracks Element (0x1654AE6B)
    if (elId.id === 0x1654ae6b) {
      const tracksEnd = Math.min(offset + elSize.value, len);

      while (offset < tracksEnd) {
        const entryId = readElementId();
        if (!entryId) break;
        offset += entryId.size;

        const entrySize = readVInt();
        if (!entrySize) break;
        offset += entrySize.size;

        // TrackEntry Element (0xAE)
        if (entryId.id === 0xae) {
          const trackEnd = Math.min(offset + entrySize.value, tracksEnd);
          let trackType = 0; // 1 = Video, 2 = Audio, 17 = Subtitle
          let name = '';
          let language = '';
          let codecId = '';

          while (offset < trackEnd) {
            const subId = readElementId();
            if (!subId) break;
            offset += subId.size;

            const subSize = readVInt();
            if (!subSize) break;
            offset += subSize.size;

            if (subId.id === 0x83) {
              // TrackType
              trackType = data.getUint8(offset);
              offset += subSize.value;
            } else if (subId.id === 0x536e) {
              // Name
              name = readString(subSize.value);
            } else if (subId.id === 0x22b59c || subId.id === 0x22b59d) {
              // Language or LanguageIETF
              const langStr = readString(subSize.value);
              if (langStr && (!language || language === 'und')) {
                language = langStr;
              }
            } else if (subId.id === 0x86) {
              // CodecID
              codecId = readString(subSize.value);
            } else {
              offset += subSize.value;
            }
          }

          if (trackType === 2) {
            // Audio Track
            audioCount++;
            const { label, languageName } = inferTrackLanguageAndLabel(name, language, audioCount, 'audio', codecId);
            result.audioTracks.push({
              id: audioCount - 1,
              label,
              language: languageName,
            });
          } else if (trackType === 17) {
            // Subtitle Track
            subtitleCount++;
            const { label, languageName } = inferTrackLanguageAndLabel(name, language, subtitleCount, 'subtitle', codecId);
            result.subtitleTracks.push({
              id: `mkv-sub-${subtitleCount}`,
              label,
              language: languageName,
              kind: 'subtitles',
            });
          }

          offset = trackEnd;
        } else {
          offset += entrySize.value;
        }
      }
      break;
    } else if (
      elId.id !== 0x1a45dfa3 && // EBML Header
      elId.id !== 0x18538067 && // Segment
      elId.id !== 0x114d9b74 && // SeekHead
      elId.id !== 0x1549a966    // Info
    ) {
      offset += elSize.value;
    }
  }
}

/**
 * MP4 ISOBMFF Box parser
 */
function parseMP4Tracks(data: DataView, result: ExtractedTracks): void {
  let offset = 0;
  const len = data.byteLength;
  let audioCount = 0;
  let subtitleCount = 0;

  while (offset + 8 < len) {
    const boxSize = data.getUint32(offset);
    if (boxSize < 8) break;

    const boxType = String.fromCharCode(
      data.getUint8(offset + 4),
      data.getUint8(offset + 5),
      data.getUint8(offset + 6),
      data.getUint8(offset + 7)
    );

    if (boxType === 'moov' || boxType === 'trak' || boxType === 'mdia') {
      offset += 8;
      continue;
    }

    if (boxType === 'hdlr' && offset + 16 < len) {
      const handlerType = String.fromCharCode(
        data.getUint8(offset + 16),
        data.getUint8(offset + 17),
        data.getUint8(offset + 18),
        data.getUint8(offset + 19)
      );

      if (handlerType === 'soun') {
        audioCount++;
        const langName = audioCount === 1 ? 'Hindi' : audioCount === 2 ? 'English' : `Audio ${audioCount}`;
        result.audioTracks.push({
          id: audioCount - 1,
          label: `Audio Track ${audioCount}: ${langName}`,
          language: langName,
        });
      } else if (handlerType === 'subt' || handlerType === 'text' || handlerType === 'sbtl') {
        subtitleCount++;
        result.subtitleTracks.push({
          id: `mp4-sub-${subtitleCount}`,
          label: `Subtitle Track ${subtitleCount} (Embedded Subtitle)`,
          language: 'Embedded',
          kind: 'subtitles',
        });
      }
    }

    offset += boxSize;
  }
}
