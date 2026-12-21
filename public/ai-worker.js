import { env, pipeline } from "/runtime/transformers.min.js";

// Solo file pubblici a revisione fissa. Il prompt non entra in nessuna richiesta.
env.allowLocalModels = false;
env.useBrowserCache = true;
env.useWasmCache = false;
env.backends.onnx.wasm.numThreads = 1;
const base = self.location.origin + "/runtime/ort-wasm-simd-threaded.jsep";
env.backends.onnx.wasm.wasmPaths = { mjs: base + ".mjs", wasm: base + ".wasm" };
let model;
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
    model ||= await pipeline(
      "text-generation",
      "onnx-community/Qwen3-0.6B-ONNX-OPT",
      {
        revision: "4799e655597b49210adb5c1ebe5b9d3bd04005a0",
        device: "wasm",
        dtype: "q4",
        progress_callback,
      },
    );
    self.postMessage({ ready: true });
    const clean = (s) => s.replace(/[<>]/g, " ");
    const input =
      "<|im_start|>system\n" +
      clean(data.system) +
      "<|im_end|>\n<|im_start|>user\n" +
      clean(data.prompt) +
      " /no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n";
    const out = await model(input, {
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
