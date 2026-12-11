package ph.championscommunity.serve;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JsResult;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MainActivity extends Activity {
    private static final String HOST = "church-volunteer-signup.pages.dev";
    private static final String HOME = "https://" + HOST + "/?tv=1";
    private WebView web;
    private LinearLayout message;
    private TextView status;
    private ProgressBar progress;
    private Button retry;
    private boolean failed;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        makeFullScreen();
        createContent();
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::confirmRestart);
        }
        loadKiosk();
    }

    private void makeFullScreen() {
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.hide(WindowInsets.Type.systemBars());
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    private boolean allowed(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
            && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createContent() {
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        web = new WebView(this);
        web.setBackgroundColor(Color.WHITE);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        CookieManager.getInstance().setAcceptCookie(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));

        message = new LinearLayout(this);
        message.setOrientation(LinearLayout.VERTICAL);
        message.setGravity(Gravity.CENTER);
        message.setPadding(36, 36, 36, 36);
        message.setBackgroundColor(Color.WHITE);
        progress = new ProgressBar(this);
        message.addView(progress);
        status = new TextView(this);
        status.setTextSize(24);
        status.setTextColor(Color.rgb(16, 7, 117));
        status.setGravity(Gravity.CENTER);
        status.setPadding(20, 24, 20, 24);
        message.addView(status);
        retry = new Button(this);
        retry.setText(R.string.retry);
        retry.setTextSize(22);
        retry.setMinHeight(64);
        retry.setOnClickListener(view -> loadKiosk());
        message.addView(retry);
        root.addView(message, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !allowed(request.getUrl());
            }
            @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
                failed = false;
                showLoading();
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (!failed && allowed(Uri.parse(url))) {
                    // The native app already controls fullscreen and display wakefulness.
                    view.evaluateJavascript("(function(){var s=document.createElement('style');s.textContent='#tv-controls,#tv-mode{display:none!important}';document.head.appendChild(s);})()", null);
                    message.setVisibility(View.GONE);
                }
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showError("Unable to connect. Check the TV’s internet connection, then try again.");
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame()) showError("The sign-up service is unavailable. Please try again.");
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsConfirm(WebView view, String url, String text, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(text)
                    .setPositiveButton("Start over", (dialog, which) -> result.confirm())
                    .setNegativeButton("Cancel", (dialog, which) -> result.cancel())
                    .setOnCancelListener(dialog -> result.cancel()).show();
                return true;
            }
        });
    }

    private void showLoading() {
        status.setText(R.string.loading);
        progress.setVisibility(View.VISIBLE);
        retry.setVisibility(View.GONE);
        message.setVisibility(View.VISIBLE);
    }

    private void showError(String text) {
        failed = true;
        status.setText(text);
        progress.setVisibility(View.GONE);
        retry.setVisibility(View.VISIBLE);
        message.setVisibility(View.VISIBLE);
        retry.requestFocus();
    }

    private void loadKiosk() {
        Matcher version = Pattern.compile("Chrome/(\\d+)").matcher(web.getSettings().getUserAgentString());
        if (version.find() && Integer.parseInt(version.group(1)) < 105) {
            showError("Update Android System WebView or Chrome on this TV, then reopen Champions Serve.");
            return;
        }
        showLoading();
        web.loadUrl(HOME);
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) makeFullScreen();
    }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    // API 33+ uses the native OnBackInvokedCallback registered in onCreate.
    // Keep this callback only for older Android versions; no AndroidX dependency is needed.
    @SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() { confirmRestart(); }
    private void confirmRestart() {
        new AlertDialog.Builder(this).setMessage("Clear this sign-up and return to welcome?")
            .setPositiveButton("Start over", (dialog, which) -> loadKiosk())
            .setNegativeButton("Cancel", null).show();
    }
    @Override protected void onDestroy() {
        if (web != null) { web.stopLoading(); web.clearHistory(); web.clearCache(true); web.destroy(); }
        super.onDestroy();
    }
}
