import { mkdirSync, copyFileSync, readdirSync } from "node:fs";
mkdirSync("public/runtime", { recursive: true });
const copy = (from, to = from.split("/").pop()) =>
  copyFileSync("node_modules/" + from, "public/runtime/" + to);
copy("pdfjs-dist/build/pdf.worker.min.mjs");
copy("@huggingface/transformers/dist/transformers.min.js");
for (const ext of ["mjs", "wasm"]) copy("onnxruntime-web/dist/ort-wasm-simd-threaded.jsep." + ext);
copy("tesseract.js/dist/worker.min.js");
copy("@tesseract.js-data/ita/4.0.0_best_int/ita.traineddata.gz");
for (const name of readdirSync("node_modules/tesseract.js-core"))
  if (name.endsWith("lstm.wasm.js")) copy("tesseract.js-core/" + name);
