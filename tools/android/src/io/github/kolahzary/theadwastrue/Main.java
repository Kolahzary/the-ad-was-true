package io.github.kolahzary.theadwastrue;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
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
import java.util.Collections;

/** Full-screen WebView around the start page and the games in assets/. */
public class Main extends Activity {
  /** A host reserved for files inside an app. Nothing is fetched from it: see shouldInterceptRequest. */
  private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  private WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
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
    s.setTextZoom(100);
    s.setSupportZoom(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return asset(r.getUrl()); }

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

  /** The file in assets/ for one of our addresses; "not found" for anything else, so nothing reaches the network. */
  private WebResourceResponse asset(Uri u) {
    String p = u.getPath() == null ? "/" : u.getPath();
    String f = p.substring(1) + (p.endsWith("/") ? "index.html" : "");
    if (HOST.equals(u.getHost())) {
      try { return new WebResourceResponse(type(f), f.endsWith(".woff2") || f.endsWith(".jpg") ? null : "utf-8", getAssets().open(f)); } catch (IOException e) { /* below */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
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
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /** Back goes to the game first (window.goBack: pause, or its own menu), then to the start page, then out of the app. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.goBack&&window.goBack())", r -> {
      if ("true".equals(r)) return;
      if (HOME.equals(web.getUrl())) moveTaskToBack(true); else web.loadUrl(HOME);
    });
  }
}
