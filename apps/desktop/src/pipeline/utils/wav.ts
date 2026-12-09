import { float32ToPcmS16le } from "./pcm-encoding";

const HEADER_BYTES = 44;

/** A complete mono 16-bit WAV file for the samples. */
export const encodeWav = (
  samples: Float32Array,
  sampleRate: number,
): Buffer => {
  const pcm = float32ToPcmS16le(samples);
  const header = Buffer.alloc(HEADER_BYTES);
  header.write("RIFF", 0);
  header.writeUInt32LE(pcm.length + HEADER_BYTES - 8, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // bytes per second
  header.writeUInt16LE(2, 32); // bytes per sample
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
};
