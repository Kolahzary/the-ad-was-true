// The sums that say who somebody is without a password: for Telegram's signatures, and for the marks of a day.
export const bytes = (s: string) => new TextEncoder().encode(s),
  hmac = async (key: Uint8Array<ArrayBuffer>, text: string) =>
    new Uint8Array(
      await crypto.subtle.sign(
        "HMAC",
        await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
        bytes(text),
      ),
    ),
  hex = (sum: Uint8Array) => [...sum].map((b) => b.toString(16).padStart(2, "0")).join("");
