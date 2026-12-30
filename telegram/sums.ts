// The sums that say who somebody is without a password: for Telegram's signatures and for our own word.
export const bytes = (s: string) => new TextEncoder().encode(s),
  hmac = async (key: Uint8Array<ArrayBuffer>, text: string) =>
    new Uint8Array(
      await crypto.subtle.sign(
        "HMAC",
        await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
        bytes(text),
      ),
    ),
  hex = (sum: Uint8Array) => [...sum].map((b) => b.toString(16).padStart(2, "0")).join(""),
  /* every letter is compared, so the time it takes says nothing about how many were right */
  same = (a: string, b: string) => {
    let wrong = a.length ^ b.length;
    for (let i = 0; i < b.length; i++) wrong |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return !wrong;
  };
