import meSpeak from "mespeak";
import italian from "mespeak/voices/it.json";
import { Mp3Encoder } from "@breezystack/lamejs";
import settings from "mespeak/src/mespeak_config.json";
meSpeak.loadConfig(settings);
meSpeak.loadVoice(italian);
export function mp3(input: string | string[]) {
  const encoder = new Mp3Encoder(1, 22050, 64);
  const chunks: Buffer[] = [];
  for (const [i, script] of (Array.isArray(input) ? input : [input]).entries())
    for (const text of script
      .replace(/[^\p{L}\p{N}\s,.'’!?:;-]/gu, " ")
      .match(/.{1,350}(?:\s|$)|.{1,350}/gs) ?? []) {
      const wave = meSpeak.speak(text, {
        rawdata: "buffer",
        voice: "it",
        speed: i % 2 ? 146 : 171,
        pitch: i % 2 ? 66 : 44,
      });
      if (wave.length < 46 || wave.readUInt32LE(24) !== 22050)
        throw Error("Formato audio");
      const pcm = new Int16Array(
        wave.buffer,
        wave.byteOffset + 44,
        (wave.length - 44) / 2,
      );
      for (let i = 0; i < pcm.length; i += 1152)
        chunks.push(
          Buffer.from(encoder.encodeBuffer(pcm.subarray(i, i + 1152))),
        );
    }
  chunks.push(Buffer.from(encoder.flush()));
  return Buffer.concat(chunks);
}
