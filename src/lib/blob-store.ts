import { get, head, put } from "@vercel/blob";
import { Conflict, type ObjectStore } from "./object-store";

export function confirmedTag(observed: string, current: string) {
  if (!current || current.startsWith("W/") || observed !== "W/" + current)
    throw new Conflict();
  return current;
}
export const blobStore: ObjectStore = {
  async read(name) {
    const obj = await get(name, { access: "private", useCache: false });
    if (!obj) return null;
    if (obj.statusCode !== 200) throw Error("Lettura");
    return {
      data: Buffer.from(await new Response(obj.stream).arrayBuffer()),
      etag: obj.blob.etag,
    };
  },
  async write(name, data, type, etag) {
    try {
      if (etag?.startsWith("W/"))
        etag = confirmedTag(etag, (await head(name)).etag);
      await put(name, data, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: !!etag,
        ifMatch: etag,
        contentType: type,
        cacheControlMaxAge: 60,
      });
    } catch (e) {
      if (
        e instanceof Error &&
        /precondition|already exists|condition failed|etag/i.test(
          e.name + " " + e.message,
        )
      )
        throw new Conflict();
      throw e;
    }
  },
};
