package io.github.kolahzary.theadwastrue;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Which version of the games is played: the one inside the app, or one from GitHub Releases.
 * A release is its APK. It is not installed: only its assets/ are read, and only if it is signed with the same key as this app.
 */
final class Versions {
  /** What a release may expect from this app (goBack, the addresses). Raise it here and in the manifest when old apps can't run new games. */
  private static final int SHELL = 1;
  /** The first release that can be chosen; the ones before it have no way back to the settings. */
  private static final String FIRST = "1.6";
  private static final long EVERY = 6 * 3600_000L, RETRY = 10 * 60_000L;
  private static final int MOST = 30 << 20;

  private final Context app;
  /** Held only while files change places, so opening the start page never waits for a download. */
  private final Object swap = new Object();
  private final SharedPreferences saved;
  private final File now, next, part;
  private final String built, list;
  private volatile ZipFile zip;
  private volatile String playing;
  private volatile JSONArray found = new JSONArray();
  private volatile long tried;

  Versions(Context c) {
    app = c.getApplicationContext();
    saved = app.getSharedPreferences("versions", Context.MODE_PRIVATE);
    File d = app.getNoBackupFilesDir();
    now = new File(d, "games.apk"); next = new File(d, "next.apk"); part = new File(d, "part.apk");
    list = app.getString(R.string.releases);
    String v = "0";
    try { v = app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { /* that is us */ }
    built = playing = v;
    try { found = new JSONArray(saved.getString("found", "[]")); } catch (JSONException e) { /* asked again later */ }
    if (!next.exists()) open();
    turn();
  }

  /** The version of the app itself. */
  String built() { return built; }

  boolean auto() { return saved.getBoolean("auto", true); }

  /** The file from the chosen version, or null: then the one inside the app is used. */
  InputStream file(String name) throws IOException {
    ZipFile z = zip; ZipEntry e = z == null ? null : z.getEntry("assets/" + name);
    return e == null ? null : z.getInputStream(e);
  }

  /** True while a downloaded version is played. A file it lacks is then missing, not taken from another version. */
  boolean downloaded() { return zip != null; }

  boolean waiting() { return next.exists(); }

  /** Called when the start page opens, so a version never changes in the middle of a game. */
  void turn() {
    synchronized (swap) { if (next.exists() && next.renameTo(now)) open(); }
  }

  private void open() {
    zip = null; playing = built;
    if (!now.exists()) return;
    PackageInfo p = app.getPackageManager().getPackageArchiveInfo(now.getPath(), 0);
    /* a newer app brings newer games: the older download has had its time */
    if (p == null || auto() && compare(p.versionName, built) <= 0) { now.delete(); return; }
    try { zip = new ZipFile(now); playing = p.versionName; } catch (IOException e) { now.delete(); }
  }

  /** Looks for a newer release now and then, in the background. Without internet nothing happens. */
  void check() {
    long t = System.currentTimeMillis(), last = saved.getLong("checked", 0);
    if (!auto() || t - tried < RETRY && t >= tried || t - last < EVERY && t >= last) return;
    tried = t;
    new Thread(() -> { try { refresh(); newest(false); saved.edit().putLong("checked", System.currentTimeMillis()).apply(); } catch (IOException | JSONException e) { /* next time */ } }, "versions").start();
  }

  /** The settings page talks to the app through these addresses. Not on the main thread. */
  String answer(String what, String value) {
    String error = "";
    try {
      if (what.equals("refresh")) refresh();
      if (what.equals("auto")) {
        saved.edit().putBoolean("auto", "1".equals(value)).apply();
        if ("1".equals(value)) { refresh(); newest(true); }
      }
      if (what.equals("use")) use(value);
    } catch (Refused e) { error = e.getMessage();
    } catch (IOException | JSONException e) { error = "No connection to GitHub. Everything you have keeps working."; }
    try {
      return new JSONObject().put("built", built).put("playing", playing).put("auto", auto()).put("waiting", waiting()).put("error", error).put("list", found).toString();
    } catch (JSONException e) { return "{}"; }
  }

  private synchronized void refresh() throws IOException, JSONException {
    ByteArrayOutputStream b = new ByteArrayOutputStream(); load(list, b, 4 << 20);
    JSONArray all = new JSONArray(b.toString("UTF-8")), good = new JSONArray();
    for (int i = 0; i < all.length(); i++) {
      JSONObject r = all.getJSONObject(i); String tag = r.optString("tag_name");
      if (r.optBoolean("draft") || r.optBoolean("prerelease") || !tag.matches("v\\d{1,4}(\\.\\d{1,4}){1,3}") || compare(tag.substring(1), FIRST) < 0) continue;
      JSONArray files = r.getJSONArray("assets");
      for (int j = 0; j < files.length(); j++) {
        JSONObject f = files.getJSONObject(j);
        if (f.getString("name").endsWith(".apk")) { good.put(new JSONObject().put("v", tag.substring(1)).put("date", r.optString("published_at")).put("url", f.getString("browser_download_url"))); break; }
      }
    }
    found = good;
    saved.edit().putString("found", good.toString()).apply();
  }

  /** Takes the newest release that works in this app. Never goes back a version, and a release that was refused is not fetched again unless the player asks. */
  private synchronized void newest(boolean asked) throws IOException, JSONException {
    List<String> newer = new ArrayList<>(); Refused why = null;
    for (int i = 0; i < found.length(); i++) { String v = found.getJSONObject(i).getString("v"); if (compare(v, built) > 0 && compare(v, playing) > 0) newer.add(v); }
    newer.sort((a, b) -> compare(b, a));
    for (String v : newer) {
      Set<String> no = new HashSet<>(saved.getStringSet("no", Collections.emptySet()));
      if (!asked && (!auto() || no.contains(v))) continue;
      try { take(v, asked); return; } catch (Refused e) { no.add(v); saved.edit().putStringSet("no", no).apply(); if (why == null) why = e; }
    }
    if (why != null) throw why;
  }

  /** A version picked by hand stays: automatic updates go off. */
  private synchronized void use(String v) throws IOException, JSONException {
    take(v, true);
    saved.edit().putBoolean("auto", false).apply();
  }

  private void take(String v, boolean asked) throws IOException, JSONException {
    synchronized (swap) {
      if (v.equals(built)) { next.delete(); now.delete(); zip = null; playing = built; return; }
      if (v.equals(playing)) { next.delete(); return; }
    }
    for (int i = 0; i < found.length(); i++) {
      JSONObject r = found.getJSONObject(i);
      if (!r.getString("v").equals(v)) continue;
      try {
        try (OutputStream o = new FileOutputStream(part)) { load(r.getString("url"), o, MOST); }
        inspect(v);
        /* updates may have been switched off during the download */
        synchronized (swap) { if ((asked || auto()) && !part.renameTo(next)) throw new IOException("rename"); }
      } finally { part.delete(); }
      return;
    }
    throw new Refused("Version " + v + " is not on GitHub.");
  }

  /** Android checks the signature over the whole file while reading its certificates. */
  @SuppressWarnings("deprecation")
  private void inspect(String v) throws Refused {
    PackageManager m = app.getPackageManager();
    int flags = PackageManager.GET_META_DATA | PackageManager.GET_SIGNATURES | (Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : 0);
    PackageInfo p = m.getPackageArchiveInfo(part.getPath(), flags), own;
    try { own = m.getPackageInfo(app.getPackageName(), flags); } catch (PackageManager.NameNotFoundException e) { throw new Refused("This app can't be read."); }
    Set<Signature> a = p == null ? null : signers(p);
    if (a == null || a.isEmpty() || !a.equals(signers(own)) || !app.getPackageName().equals(p.packageName) || !v.equals(p.versionName)) throw new Refused("Version " + v + " is not signed like this app, so it was not used.");
    int shell = p.applicationInfo.metaData == null ? 0 : p.applicationInfo.metaData.getInt("shell");
    if (shell < 1 || shell > SHELL) throw new Refused("Version " + v + " needs the new app itself. Get it from GitHub.");
  }

  @SuppressWarnings("deprecation")
  private static Set<Signature> signers(PackageInfo p) {
    Signature[] s = Build.VERSION.SDK_INT >= 28 && p.signingInfo != null ? p.signingInfo.getApkContentsSigners() : p.signatures;
    return s == null ? null : new HashSet<>(Arrays.asList(s));
  }

  private static void load(String url, OutputStream to, int most) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    try {
      c.setConnectTimeout(10_000); c.setReadTimeout(15_000); c.setRequestProperty("User-Agent", "the-ad-was-true");
      if (c.getResponseCode() != 200) throw new IOException("status " + c.getResponseCode());
      long size = c.getContentLengthLong(), got = 0; byte[] b = new byte[1 << 16];
      try (InputStream in = c.getInputStream()) { for (int n; (n = in.read(b)) > 0; ) { if ((got += n) > most) throw new IOException("too big"); to.write(b, 0, n); } }
      if (size >= 0 && got != size) throw new IOException("cut off");
    } finally { c.disconnect(); }
  }

  /** 1.10 is newer than 1.9 */
  static int compare(String a, String b) {
    String[] x = a.split("\\."), y = b.split("\\.");
    for (int i = 0; i < Math.max(x.length, y.length); i++) {
      int d = Integer.compare(number(x, i), number(y, i));
      if (d != 0) return d;
    }
    return 0;
  }

  private static int number(String[] parts, int i) {
    try { return i < parts.length ? Integer.parseInt(parts[i]) : 0; } catch (NumberFormatException e) { return 0; }
  }

  private static final class Refused extends IOException { Refused(String why) { super(why); } }
}
