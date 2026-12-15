package com.xhbl.xjgames;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    private int currentThemeColor = 0xFF0E5C2B;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep the web content at a fixed 100% scale: ignore system font scaling
        // (WebView textZoom) and disable WebView pinch / built-in zoom controls.
        WebSettings webSettings = getBridge().getWebView().getSettings();
        webSettings.setTextZoom(100);
        webSettings.setSupportZoom(false);
        webSettings.setBuiltInZoomControls(false);
        webSettings.setDisplayZoomControls(false);

        // Match the PWA status/navigation bar colors on Android versions where
        // edge-to-edge is not enforced (API < 35). On newer versions the system
        // bars are transparent and the page background shows through via CSS.
        applySystemBarColor(currentThemeColor);
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                webView.evaluateJavascript(
                    "(function(){var m=document.querySelector('meta[name=\"theme-color\"]');return m?m.content:'';})()",
                    value -> {
                        if (value != null) {
                            String color = value.replace("\"", "").trim();
                            if (color.matches("^#[0-9a-fA-F]{6}$")) {
                                applySystemBarColor(Color.parseColor(color));
                            }
                        }
                    }
                );
            }
        });

        // System back button, matching the PWA navigation:
        // - inside a game: return to the hub (same as the in-game close button)
        // - on the hub: close the About dialog if open, otherwise exit the app
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null) {
                    finish();
                    return;
                }
                String url = webView.getUrl();
                if (url != null && url.contains("/games/")) {
                    webView.evaluateJavascript("window.location.replace('../../index.html')", null);
                    return;
                }
                webView.evaluateJavascript(
                    "(function(){var o=document.getElementById('msgbox-overlay');" +
                    "if(o && o.style.display!=='none'){var c=document.getElementById('msgbox-close');" +
                    "if(c){c.click();}else{o.style.display='none';}return 'closed';}return 'exit';})()",
                    value -> {
                        if (value != null && value.contains("exit")) {
                            finish();
                        }
                    }
                );
            }
        });
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // Capacitor SystemBars resets the decor background to the theme's
        // windowBackground on every configuration change (e.g. rotation),
        // which would replace the page's theme-color. Restore the current one.
        applySystemBarColor(currentThemeColor);
    }

    @SuppressWarnings("deprecation")
    private void applySystemBarColor(int color) {
        currentThemeColor = color;
        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
            | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        // SystemBars pads the DecorView on older Android; color the exposed
        // system bar area with the page theme color.
        window.getDecorView().setBackgroundColor(color);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            View decor = window.getDecorView();
            int flags = decor.getSystemUiVisibility();
            decor.setSystemUiVisibility(flags & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
    }
}
