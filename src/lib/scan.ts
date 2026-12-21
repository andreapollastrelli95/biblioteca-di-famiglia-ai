import { isbn } from "./reading";
type Report = (s: string) => void;
export async function photo(
  original: Blob,
  angle = 0,
  crop = false,
  size = 1750,
) {
  let input = original;
  if (
    original instanceof File &&
    (/heic|heif/i.test(original.type) || /\.hei[cf]$/i.test(original.name))
  ) {
    const { heicTo } = await import("heic-to/csp");
    input = await heicTo({ blob: original, type: "image/jpeg", quality: 0.9 });
  }
  const bitmap = await createImageBitmap(input, {
    imageOrientation: "from-image",
  });
  const c = document.createElement("canvas"),
    sw = bitmap.width,
    sh = bitmap.height;
  const scale = Math.min(1, size / Math.max(sw, sh));
  const w = crop ? Math.min(sw, sh * 0.69) : sw,
    h = crop ? Math.min(sh, sw / 0.69) : sh;
  c.width = Math.round((angle % 180 ? h : w) * scale);
  c.height = Math.round((angle % 180 ? w : h) * scale);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.drawImage(bitmap, -sw / 2, -sh / 2);
  bitmap.close();
  return new Promise<Blob>((ok, no) =>
    c.toBlob(
      (blob) => (blob ? ok(blob) : no(Error("Immagine non leggibile"))),
      "image/jpeg",
      0.84,
    ),
  );
}
export function imported(json: unknown): { title: string; text: string }[] {
  const rows = Array.isArray(json) ? json : [json];
  return rows
    .filter((x) => x && typeof x === "object")
    .map((x) => {
      const chain: string[] = [];
      if (x.mapping) {
        let k = x.current_node;
        const seen = new Set();
        while (k && x.mapping[k] && !seen.has(k)) {
          seen.add(k);
          const item = x.mapping[k];
          if (item.message?.author?.role === "assistant")
            chain.unshift(
              (item.message.content.parts || [])
                .filter((p: unknown) => typeof p === "string")
                .join("\n"),
            );
          k = item.parent;
        }
      }
      return {
        title: String(x.title || x.titolo || "").slice(0, 250),
        text:
          chain.join("\n") ||
          [
            x.author,
            x.autore,
            x.text,
            x.testo,
            x.summary,
            x.sintesi,
            x.concepts,
            x.concetti,
            x.insegnamenti,
            x.fonti,
          ]
            .filter(Boolean)
            .join("\n"),
      };
    })
    .filter((x) => x.text);
}
async function documentText(file: File, report: Report) {
  if (file.size > 25000000) throw Error("Massimo 25 MB per documento.");
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/runtime/pdf.worker.min.mjs";
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    try {
      const source = await task.promise;
      const out: string[] = [];
      for (let i = 1; i <= source.numPages; i++) {
        report("Lettura della pagina " + i + " di " + source.numPages);
        const page = await source.getPage(i);
        const text = (await page.getTextContent()).items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ");
        if (text.trim().length < 15 && i <= 8) {
          const canvas = document.createElement("canvas"),
            viewport = page.getViewport({ scale: 1.55 });
          if (viewport.width * viewport.height > 9000000)
            throw Error("Pagina troppo grande.");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvas, viewport }).promise;
          out.push((await ocr([canvas], report)).texts[0]);
        } else if (!text.trim() && i > 8)
          throw Error(
            "Per PDF scansionati importa fino a otto pagine per volta.",
          );
        else out.push(text);
        page.cleanup();
        if (out.join("").length > 180000)
          throw Error("Suddividi il documento in estratti più piccoli.");
      }
      return out.join("\n");
    } finally {
      await task.destroy();
    }
  }
  if (/\.docx$/i.test(file.name)) {
    const { unzipSync, strFromU8 } = await import("fflate");
    const xml = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (x) => x.name === "word/document.xml" && x.originalSize < 8000000,
    })["word/document.xml"];
    if (!xml) throw Error("Documento Word non leggibile.");
    return Array.from(
      new DOMParser()
        .parseFromString(strFromU8(xml), "application/xml")
        .getElementsByTagName("w:p"),
    )
      .map((p) => p.textContent)
      .join("\n");
  }
  const raw = await file.text();
  if (/\.html?$/i.test(file.name))
    return raw
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<\/(p|div|li|h\d)>/gi, "\n")
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&");
  return raw.replace(/^#+\s*/gm, "");
}
export async function docs(files: File[], report: Report) {
  const out: { title: string; text: string }[] = [];
  for (const file of files) {
    report("Lettura dei documenti…");
    if (/\.json$/i.test(file.name)) {
      if (file.size > 50000000)
        throw Error("JSON oltre 50 MB. Suddividi l’esportazione.");
      out.push(...imported(JSON.parse(await file.text())));
    } else out.push({ title: "", text: await documentText(file, report) });
  }
  return out;
}
export async function ocr(
  images: (Blob | HTMLCanvasElement)[],
  report: Report,
) {
  const texts: string[] = [];
  let code = "";
  if (images.length) {
    report("Avvio del riconoscimento italiano…");
    const { createWorker } = await import("tesseract.js");
    const base = location.origin + "/runtime";
    const worker = await createWorker("ita", 1, {
      workerPath: base + "/worker.min.js",
      corePath: base,
      langPath: base,
      workerBlobURL: false,
      logger: (x) => {
        if (x.status === "recognizing text")
          report(
            "Lettura " +
              (texts.length + 1) +
              " di " +
              images.length +
              " · " +
              Math.round(x.progress * 100) +
              "%",
          );
      },
    });
    try {
      for (const img of images) {
        const result = await worker.recognize(img);
        texts.push(result.data.text.trim());
        code = code || isbn(result.data.text);
        if (!code && img instanceof Blob) {
          const url = URL.createObjectURL(img);
          try {
            const { BrowserMultiFormatReader } = await import("@zxing/browser");
            code = isbn(
              (
                await new BrowserMultiFormatReader().decodeFromImageUrl(url)
              ).getText(),
            );
          } catch {
          } finally {
            URL.revokeObjectURL(url);
          }
        }
      }
    } finally {
      await worker.terminate();
    }
  }
  return { texts, code };
}
