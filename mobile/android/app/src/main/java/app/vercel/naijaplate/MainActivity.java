package app.vercel.naijaplate;

import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.regex.Pattern;

public class MainActivity extends BridgeActivity {

    private static final int PAGE_BACKGROUND = Color.parseColor("#F5F7FB");
    private static final int BRAND_BLUE = Color.parseColor("#1F4FD8");
    private static final String SITE = "https://naijaplate.vercel.app";
    private static final Pattern CODE = Pattern.compile("^[A-Za-z0-9._-]{8,300}$");

    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout loading;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // The site is light only, so keep the system bars' icons dark whatever the phone's theme is.
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Android draws apps edge to edge. Leave room for the status bar, the gesture bar and the keyboard,
        // so the page starts below the clock and the bottom tab bar sits above the gesture bar.
        View root = findViewById(android.R.id.content);
        root.setBackgroundColor(PAGE_BACKGROUND);
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets keyboard = insets.getInsets(WindowInsetsCompat.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
            return WindowInsetsCompat.CONSUMED;
        });

        // The page asks the phone's browser to open Google's sign-in (Google refuses to run inside an app's web view).
        getBridge().getWebView().addJavascriptInterface(new NativeBridge(), "NaijaPlateNative");

        // The loading screen (logo and spinner) stays until the first page is really on screen, so there is no blank gap
        // and, on a slow network, the person can see the app is working.
        showLoading();
        getBridge().addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    hideLoading();
                }
            }
        );

        handleReturnLink(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleReturnLink(intent);
    }

    /** naijaplate://auth?code=...&next=/plan: Google finished in the browser; let the web view finish the sign-in. */
    private void handleReturnLink(Intent intent) {
        Uri data = intent == null ? null : intent.getData();
        if (data == null || !"naijaplate".equals(data.getScheme()) || !"auth".equals(data.getHost())) return;
        String code = data.getQueryParameter("code");
        String next = data.getQueryParameter("next");
        String target;
        if (code != null && CODE.matcher(code).matches()) {
            if (next == null || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) next = "/plan";
            target = SITE + "/auth/callback?code=" + Uri.encode(code) + "&next=" + Uri.encode(next);
        } else {
            target = SITE + "/signin?error=google&source=app";
        }
        showLoading();
        getBridge().getWebView().loadUrl(target);
    }

    public class NativeBridge {
        /** Only Google's sign-in (through Supabase) may be opened this way. */
        @JavascriptInterface
        public void openExternal(String url) {
            Uri uri = Uri.parse(url);
            String host = uri.getHost() == null ? "" : uri.getHost();
            boolean allowed = "https".equals(uri.getScheme()) && (host.endsWith(".supabase.co") || host.equals("accounts.google.com"));
            if (!allowed) return;
            runOnUiThread(() -> startActivity(new Intent(Intent.ACTION_VIEW, uri)));
        }
    }

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private void showLoading() {
        if (loading != null) return;
        FrameLayout layer = new FrameLayout(this);
        layer.setBackgroundColor(BRAND_BLUE);
        layer.setClickable(true);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_launcher_foreground);
        FrameLayout.LayoutParams logoLp = new FrameLayout.LayoutParams(dp(320), dp(320), Gravity.CENTER); // the same size as the system launch icon, so nothing jumps
        layer.addView(logo, logoLp);

        ProgressBar spinner = new ProgressBar(this);
        spinner.setIndeterminate(true);
        spinner.getIndeterminateDrawable().setColorFilter(Color.WHITE, android.graphics.PorterDuff.Mode.SRC_IN);
        FrameLayout.LayoutParams spinLp = new FrameLayout.LayoutParams(dp(36), dp(36), Gravity.CENTER);
        spinLp.topMargin = dp(150);
        layer.addView(spinner, spinLp);

        TextView slow = new TextView(this);
        slow.setText("Still trying. Check your internet connection.");
        slow.setTextColor(Color.WHITE);
        slow.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        slow.setGravity(Gravity.CENTER);
        slow.setAlpha(0f);
        FrameLayout.LayoutParams slowLp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
        slowLp.topMargin = dp(215);
        layer.addView(slow, slowLp);

        // After 12 seconds, say plainly that it is the network; after 60, stop covering the screen.
        handler.postDelayed(() -> slow.animate().alpha(1f).setDuration(300).start(), 12000);
        handler.postDelayed(this::hideLoading, 60000);

        loading = layer;
        // On the window itself (not the padded content view), so the blue also covers the status and gesture bars.
        ((ViewGroup) getWindow().getDecorView()).addView(layer, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private void hideLoading() {
        final FrameLayout layer = loading;
        if (layer == null) return;
        loading = null;
        handler.removeCallbacksAndMessages(null);
        layer.animate().alpha(0f).setDuration(200).withEndAction(() -> {
            ViewGroup parent = (ViewGroup) layer.getParent();
            if (parent != null) parent.removeView(layer);
        }).start();
    }
}
