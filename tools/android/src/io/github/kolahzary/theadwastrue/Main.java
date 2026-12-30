package io.github.kolahzary.theadwastrue;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Full-screen WebView around the start page and the games in assets/, or in a newer version: see Versions. */
public class Main extends Activity {
  /** A host reserved for files inside an app. Nothing is fetched from it: see shouldInterceptRequest. */
  private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  private WebView web;
  private Versions versions;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    versions = new Versions(this);
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.sun));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(v -> true);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(textZoom(getResources().getConfiguration()));
    s.setUseWideViewPort(true); // or a page can't choose its scale: on tablets shared/between.js draws everything larger
    s.setSupportZoom(false);
    s.setUserAgentString(s.getUserAgentString() + " the-ad-was-true/" + versions.built()); // only our own pages see it: they can use app/results
    s.setBlockNetworkLoads(true); // only Versions.java and Step.java go online, never a page
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (r.isForMainFrame() && HOME.equals(r.getUrl().toString())) versions.turn();
        return answer(r.getUrl());
      }

      /** Our own pages open here, the credit links open in the browser, and only when tapped. */
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (HOST.equals(u.getHost())) return false;
        if ("https".equals(u.getScheme()) && r.hasGesture()) {
          try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { /* no browser */ }
        }
        return true;
      }
    });
    setContentView(web);
    web.loadUrl(HOME);
  }

  /** Text as large as the phone's own setting asks for. Never smaller than drawn, and not above 130%: beyond that names no longer fit their buttons. */
  private static int textZoom(Configuration c) {
    return Math.round(100 * Math.max(1f, Math.min(1.3f, c.fontScale)));
  }

  @Override public void onConfigurationChanged(Configuration c) {
    super.onConfigurationChanged(c);
    web.getSettings().setTextZoom(textZoom(c));
  }

  /** The file for one of our addresses, from the chosen version; "not found" for anything else, so no page reaches the network. */
  private WebResourceResponse answer(Uri u) {
    String p = u.getPath() == null ? "/" : u.getPath();
    String f = p.substring(1) + (p.endsWith("/") ? "index.html" : "");
    if (HOST.equals(u.getHost())) {
      if (f.equals("app/step")) return ok("application/json", new Step(getString(R.string.devices), String.valueOf(u.getQueryParameter("v"))));
      if (f.equals("app/results")) return ok("application/json", new Step(getString(R.string.results), String.valueOf(u.getQueryParameter("v"))));
      if (f.startsWith("app/")) return ok("application/json", new ByteArrayInputStream(versions.answer(f.substring(4), String.valueOf(u.getQueryParameter("v"))).getBytes(StandardCharsets.UTF_8)));
      try {
        /* the settings always come from the app itself, so there is a way back from every version */
        InputStream in = versions.downloaded() && !f.equals("settings.html") ? versions.file(f) : getAssets().open(f);
        if (in != null) return ok(type(f), in);
      } catch (IOException e) { /* below */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
  }

  private static WebResourceResponse ok(String type, InputStream in) {
    Map<String, String> h = new HashMap<>();
    h.put("Cache-Control", "no-cache"); h.put("Content-Security-Policy", "connect-src 'self'");
    return new WebResourceResponse(type, type.startsWith("text/") || type.endsWith("/json") ? "utf-8" : null, 200, "OK", h, in);
  }

  private static String type(String f) {
    if (f.endsWith(".html")) return "text/html";
    if (f.endsWith(".js")) return "text/javascript";
    if (f.endsWith(".css")) return "text/css";
    if (f.endsWith(".woff2")) return "font/woff2";
    if (f.endsWith(".jpg")) return "image/jpeg";
    return "application/octet-stream";
  }

  private void hideBars() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getInsetsController();
      if (c != null) {
        c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsets.Type.systemBars());
      }
    } else {
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
          | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
          | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
  }

  @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) hideBars(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); versions.check(); if (versions.waiting() && HOME.equals(web.getUrl())) web.loadUrl(HOME); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /** Back goes to the game first (window.goBack: pause, or its own menu), then to the start page, then out of the app. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.goBack&&window.goBack())", r -> {
      if ("true".equals(r)) return;
      if (HOME.equals(web.getUrl())) moveTaskToBack(true); else web.loadUrl(HOME);
    });
  }
}
