package com.sunmorgus.hollowdice;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.net.URLConnection;
import java.nio.charset.StandardCharsets;

public final class GameActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final int IMPORT = 1, EXPORT = 2;
    private WebView game;
    private ValueCallback<Uri[]> picker;
    private byte[] pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(0xff12191d);
        setContentView(game);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String path = uri.getPath();
                if (uri.toString().startsWith(ORIGIN) && path != null && !path.contains("..")) {
                    String name = path.substring(1);
                    String mime = URLConnection.guessContentTypeFromName(name);
                    if (name.endsWith(".mjs") || name.endsWith(".js")) mime = "text/javascript";
                    if (name.endsWith(".css")) mime = "text/css";
                    if (name.endsWith(".woff")) mime = "font/woff";
                    if (name.endsWith(".webmanifest")) mime = "application/manifest+json";
                    try {
                        return new WebResourceResponse(mime, null, getAssets().open(name));
                    } catch (IOException missing) { /* Return a local 404 below. */ }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,null);
            }
        });
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                       FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), IMPORT);
                } catch (android.content.ActivityNotFoundException unavailable) {
                    picker = null;
                    callback.onReceiveValue(null);
                    notice("No file picker available.");
                }
                return true;
            }
        });
        game.addJavascriptInterface(new Screen(), "HollowDiceScreen");
        game.addJavascriptInterface(new Backup(), "FireBackup");
        game.loadUrl(ORIGIN+"index.html");
    }

    private boolean wantsScreen;
    private boolean foreground;

    public final class Screen {
        @JavascriptInterface public void setActive(boolean active) {
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                wantsScreen = active;
                game.setKeepScreenOn(foreground && active);
            });
        }
    }

    public final class Backup {
        @JavascriptInterface public void save(String text) {
            runOnUiThread(() -> {
                if (pending != null || isFinishing() || isDestroyed()) return;
                pending = text.getBytes(StandardCharsets.UTF_8);
                try {
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE,"Hollow-Dice-"+System.currentTimeMillis()+".json"), EXPORT);
                } catch (android.content.ActivityNotFoundException unavailable) {
                    pending = null;
                    notice("No file picker available.");
                }
            });
        }
    }

    private void notice(String message) {
        Toast.makeText(this,message,Toast.LENGTH_LONG).show();
        game.evaluateJavascript("document.getElementById('backup-status').textContent="
            + org.json.JSONObject.quote(message),null);
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (uri != null && !"content".equals(uri.getScheme())) uri = null;
        if (request == IMPORT && picker != null) {
            picker.onReceiveValue(uri == null ? null : new Uri[]{uri});
            picker = null;
        } else if (request == EXPORT && pending != null) {
            byte[] bytes = pending;
            pending = null;
            if (uri == null) { notice("Export cancelled."); return; }
            final Uri destination = uri;
            new Thread(() -> {
                try (OutputStream stream = getContentResolver().openOutputStream(destination,"wt")) {
                    if (stream == null) throw new IOException();
                    stream.write(bytes);
                } catch (IOException | SecurityException failure) {
                    runOnUiThread(() -> notice("Backup failed. Please try another folder."));
                    return;
                }
                runOnUiThread(() -> notice("Backup saved."));
            }).start();
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }
    @Override protected void onPause() { foreground = false; game.setKeepScreenOn(false); game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); foreground = true; game.onResume(); game.setKeepScreenOn(wantsScreen); }
    @Override protected void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        game.destroy();
        super.onDestroy();
    }
}
