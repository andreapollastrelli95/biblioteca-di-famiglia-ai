// Il codice resta sul dispositivo. Il server riceve solo una prova legata alla sfida.
export async function accessProof(
  input: string,
  nonce: string,
  familySalt?: string,
) {
  const enc = new TextEncoder();
  const secret = familySalt
    ? await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          hash: "SHA-256",
          iterations: 600000,
          salt: enc.encode(familySalt),
        },
        await crypto.subtle.importKey(
          "raw",
          enc.encode(input.normalize("NFC")),
          "PBKDF2",
          false,
          ["deriveBits"],
        ),
        256,
      )
    : await crypto.subtle.digest(
        "SHA-256",
        enc.encode(input.replace(/[\s-]/g, "").toUpperCase()),
      );
  const key = await crypto.subtle.importKey(
    "raw",
    secret,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode("biblioteca.login.v1." + nonce),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
