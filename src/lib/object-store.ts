export type StoredObject = { data: Buffer; etag: string };
export class Conflict extends Error {}
export interface ObjectStore {
  read(name: string): Promise<StoredObject | null>;
  write(name: string, data: Buffer, type: string, etag?: string): Promise<void>;
}
export function objectName(name: string) {
  if (
    !/^(?:catalogo-v1\.json|sessioni-v1\.json|gemini-v1\.bin|voice-eleven-v1\.bin|[a-f0-9]{64}\.(?:jpg|mp3))$/.test(
      name,
    )
  )
    throw Error("Nome oggetto");
  return name;
}
