import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Mp3Encoder } from "@breezystack/lamejs";
import { unzipSync } from "fflate";
import { initialize, setVoice, getPhonemes } from "espeak-phonemizer";
import { InferenceSession, Tensor } from "onnxruntime-node";
import { digest } from "./access";
import vocab from "./kokoro-vocab.json";

const release =
  "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/";
const sampleRate = 24000;
const tokens = new Map(Object.entries(vocab));
let engine:
  Promise<{ session: InferenceSession; voice: Float32Array }> | undefined;
let busy = false;

async function modelFile(name: string, hash: string, size: number) {
  const local = process.env.NICOLA_ASSETS;
  const bytes =
    local && !process.env.VERCEL
      ? await readFile(join(local, name))
      : await (async () => {
          const response = await fetch(release + name, {
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
          });
          if (!response.ok || +response.headers.get("content-length")! !== size)
            throw Error("Modello non raggiungibile");
          return Buffer.from(await response.arrayBuffer());
        })();
  if (bytes.length !== size || digest(bytes) !== hash)
    throw Error("Integrità modello");
  return bytes;
}

async function setup() {
  const [graph, voices] = await Promise.all([
    modelFile(
      "kokoro-v1.0.int8.onnx",
      "6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb",
      92361271,
    ),
    modelFile(
      "voices-v1.0.bin",
      "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
      28214398,
    ),
  ]);
  const stored = unzipSync(voices, {
    filter: (f) => f.name === "im_nicola.npy",
  })["im_nicola.npy"];
  const view = new DataView(
    stored.buffer,
    stored.byteOffset,
    stored.byteLength,
  );
  const start = 10 + view.getUint16(8, true);
  if (stored[6] !== 1 || stored.byteLength - start !== 510 * 256 * 4)
    throw Error("Formato voce");
  const voice = new Float32Array(510 * 256);
  for (let i = 0; i < voice.length; i++)
    voice[i] = view.getFloat32(start + 4 * i, true);
  await initialize();
  await setVoice("it");
  const session = await InferenceSession.create(graph, {
    executionProviders: ["cpu"],
    intraOpNumThreads: 1,
    interOpNumThreads: 1,
  });
  return { session, voice };
}

export class VoiceBusy extends Error {}

export async function nicola(script: string) {
  if (busy) throw new VoiceBusy();
  busy = true;
  try {
    engine ??= setup().catch((e) => {
      engine = undefined;
      throw e;
    });
    const { session, voice } = await engine;
    const pcm: Int16Array[] = [];
    let total = 0;
    for (const sentence of script
      .replace(/\bIA\b/g, "intelligenza artificiale")
      .match(/.{1,190}(?:[.!?](?=\s|$)|\s|$)|.{1,190}/gs) ?? []) {
      const ph = getPhonemes(sentence.trim())
        .map((p) => p.phonemes + (p.terminator || ""))
        .join(" ");
      const ids = [...ph].flatMap((c) =>
        tokens.has(c) ? [tokens.get(c)!] : [],
      );
      if (!ids.length) continue;
      if (ids.length > 510) throw Error("Segmento troppo lungo");
      const result = await session.run({
        tokens: new Tensor(
          "int64",
          BigInt64Array.from([0, ...ids, 0].map(BigInt)),
          [1, ids.length + 2],
        ),
        style: new Tensor(
          "float32",
          voice.subarray((ids.length - 1) * 256, ids.length * 256),
          [1, 256],
        ),
        speed: new Tensor("float32", Float32Array.of(0.98), [1]),
      });
      const wave = result[session.outputNames[0]].data as Float32Array;
      let first = 0,
        end = wave.length;
      while (first < end && Math.abs(wave[first]) < 0.006) first++;
      while (end > first && Math.abs(wave[end - 1]) < 0.006) end--;
      if (end === first) continue;
      first = Math.max(0, first - 800);
      end = Math.min(wave.length, end + 1400);
      const samples = new Int16Array(end - first + 3600);
      for (let i = first; i < end; i++)
        samples[i - first] = Math.round(
          Math.max(-1, Math.min(1, wave[i])) * 32767,
        );
      pcm.push(samples);
      total += samples.length;
      if (total > 210 * sampleRate) throw Error("Durata eccessiva");
    }
    if (!total) throw Error("Audio vuoto");
    const encoder = new Mp3Encoder(1, sampleRate, 56);
    const out: Buffer[] = [];
    for (const samples of pcm)
      for (let i = 0; i < samples.length; i += 1152)
        out.push(
          Buffer.from(encoder.encodeBuffer(samples.subarray(i, i + 1152))),
        );
    out.push(Buffer.from(encoder.flush()));
    return Buffer.concat(out);
  } finally {
    busy = false;
  }
}
