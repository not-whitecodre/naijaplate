package app.vercel.naijaplate;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    private static final int PAGE_BACKGROUND = Color.parseColor("#F5F7FB");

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

        // Keep the splash up until the first page is really on screen (instead of a fixed time), so there is no blank gap.
        // The splash plugin's own timer is only the safety limit.
        getBridge().addWebViewListener(
            new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    view.evaluateJavascript(
                        "window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.SplashScreen&&Capacitor.Plugins.SplashScreen.hide();",
                        null
                    );
                }
            }
        );
    }
}
