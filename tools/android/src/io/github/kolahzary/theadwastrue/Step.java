package io.github.kolahzary.theadwastrue;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * No page can go online, so this asks for them, only at the two addresses in res/values/values.xml, and only when a page says so:
 * for linked devices, see shared/devices.js (what goes there was locked by the page before), and for how a level went, see
 * results/README.md. The answer goes back as it is.
 */
final class Step extends InputStream {
  /** A bit more than an entry may have, see devices/worker.ts. */
  private static final int MOST = 120_000;
  private static final String NONE = "{\"error\":\"no answer\"}";

  private final String to, what;
  private InputStream answer;

  /** to: the address in res/values/values.xml, the same as in devices/address.txt or results/address.txt. Empty: there is none yet. */
  Step(String to, String what) { this.to = to; this.what = what; }

  /** Asked only when the page reads the answer: that happens in the background, so no other file has to wait for the network. */
  private synchronized InputStream answer() {
    if (answer == null) answer = new ByteArrayInputStream(ask().getBytes(StandardCharsets.UTF_8));
    return answer;
  }

  @Override public int read() throws IOException { return answer().read(); }
  @Override public int read(byte[] b, int off, int len) throws IOException { return answer().read(b, off, len); }

  private String ask() {
    if (!to.startsWith("https://") || what.length() > MOST) return NONE;
    HttpURLConnection c = null;
    try {
      c = (HttpURLConnection) new URL(to + "/").openConnection();
      c.setConnectTimeout(10_000); c.setReadTimeout(15_000); c.setInstanceFollowRedirects(false); c.setUseCaches(false);
      c.setRequestMethod("POST"); c.setDoOutput(true);
      c.setRequestProperty("User-Agent", "the-ad-was-true"); c.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
      byte[] out = what.getBytes(StandardCharsets.UTF_8);
      c.setFixedLengthStreamingMode(out.length);
      c.getOutputStream().write(out);
      int status = c.getResponseCode();
      if (status != 200) return "{\"error\":\"no answer\",\"status\":" + status + "}";
      ByteArrayOutputStream all = new ByteArrayOutputStream(); byte[] b = new byte[1 << 14];
      try (InputStream in = c.getInputStream()) { for (int n; (n = in.read(b)) > 0; ) { if (all.size() + n > MOST) return NONE; all.write(b, 0, n); } }
      return all.toString("UTF-8");
    } catch (IOException e) { return NONE; // no internet: the page tries again later
    } finally { if (c != null) c.disconnect(); }
  }
}
