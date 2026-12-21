import { env, pipeline, TextStreamer } from "/runtime/transformers.min.js";

// Solo file pubblici a revisione fissa. Il prompt non entra in nessuna richiesta.
env.allowLocalModels = false;
env.useBrowserCache = true;
env.useWasmCache = false;
env.backends.onnx.wasm.numThreads = 1;
const base = self.location.origin + "/runtime/ort-wasm-simd-threaded.jsep";
env.backends.onnx.wasm.wasmPaths = { mjs: base + ".mjs", wasm: base + ".wasm" };
let model;
let device = "wasm";
async function openModel(gpu) {
  if (gpu && self.navigator.gpu) {
    const adapter = await self.navigator.gpu.requestAdapter().catch(() => null);
    if (
      adapter &&
      !adapter.isFallbackAdapter &&
      !adapter.info?.isFallbackAdapter &&
      adapter.limits.maxStorageBufferBindingSize >= 268435456
    )
      device = "webgpu";
  }
  const load = () =>
    pipeline("text-generation", "onnx-community/Qwen3-0.6B-ONNX-OPT", {
      revision: "4799e655597b49210adb5c1ebe5b9d3bd04005a0",
      device,
      dtype: "q4",
      progress_callback,
    });
  try {
    return await load();
  } catch (e) {
    if (device !== "webgpu") throw e;
    device = "wasm";
    return load();
  }
}
let last = -1;
const progress_callback = (e) => {
  if (e.status === "progress" && e.file?.endsWith(".onnx_data") && e.total) {
    const n = Math.floor((100 * e.loaded) / e.total);
    if (n !== last) self.postMessage({ percent: n });
    last = n;
  }
};
self.onmessage = async ({ data }) => {
  try {
    model ||= await openModel(data.gpu);
    self.postMessage({ ready: true, device });
    let count = 0;
    const streamer = new TextStreamer(model.tokenizer, {
      skip_prompt: true,
      callback_function: () => {},
      token_callback_function: (tokens) => {
        count += tokens.length;
        if (count === 1 || count % 10 === 0)
          self.postMessage({ count, device });
      },
    });
    const clean = (s) => s.replace(/[<>]/g, " ");
    const input =
      "<|im_start|>system\n" +
      clean(data.system) +
      "<|im_end|>\n<|im_start|>user\n" +
      clean(data.prompt) +
      " /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n";
    const out = await model(input, {
      streamer,
      max_new_tokens: data.tokens,
      do_sample: false,
      return_full_text: false,
      repetition_penalty: 1.08,
    });
    const text = out[0].generated_text
      .replace(/<think>[\s\S]*?(?:<\/think>|$)/g, "")
      .trim();
    if (!text) throw Error("vuoto");
    self.postMessage({ text });
  } catch {
    self.postMessage({ error: model ? "generation" : "download" });
  }
};
