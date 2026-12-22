package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.widget.Toast;
import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    private static final long EXIT_WINDOW_MS = 2000;
    private View offline;
    private boolean loadFailed;
    private boolean firstPageShown;
    private long lastBack;

    private final ConnectivityManager.NetworkCallback network = new ConnectivityManager.NetworkCallback() {
        @Override
        public void onAvailable(@NonNull Network network) {
            runOnUiThread(() -> {
                if (loadFailed) {
                    retry();
                }
            });
        }

        @Override
        public void onLost(@NonNull Network network) {
            runOnUiThread(() -> {
                if (!loadFailed) {
                    Toast.makeText(MainActivity.this, R.string.connection_lost, Toast.LENGTH_LONG).show();
                }
            });
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        splash.setKeepOnScreenCondition(() -> !firstPageShown);
        registerPlugin(DailyTaskPlugin.class);
        super.onCreate(savedInstanceState);
        if (bridge == null) {
            firstPageShown = true; // no usable WebView: Capacitor already shows its own message
            return;
        }
        ReminderScheduler.createChannels(this);
        ReminderScheduler.run(getApplicationContext(), "app-start");

        offline = getLayoutInflater().inflate(R.layout.offline, findViewById(android.R.id.content), false);
        addContentView(offline, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        offline.findViewById(R.id.retry).setOnClickListener((v) -> retry());

        bridge.setWebViewClient(new PageClient());
        getOnBackPressedDispatcher().addCallback(this, new BackHandler());
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(network);
    }

    @Override
    public void onDestroy() {
        if (offline != null) {
            getSystemService(ConnectivityManager.class).unregisterNetworkCallback(network);
        }
        super.onDestroy();
    }

    private void retry() {
        loadFailed = false;
        String current = bridge.getWebView().getUrl();
        boolean ours = current != null && current.startsWith(bridge.getLocalUrl() + "/");
        bridge.getWebView().loadUrl(ours ? current : bridge.getAppUrl());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        Uri link = intent == null ? null : intent.getData();
        if (bridge != null && link != null && "dailytaskmanager".equals(link.getScheme()) && "auth".equals(link.getHost())) {
            bridge.getWebView().loadUrl(signInUrl(bridge.getLocalUrl(), link).toString());
            intent.setData(null); // a sign-in code works once
        }
    }

    /**
     * Turns the link from public/android-auth.html into the page that finishes the sign-in. Only
     * the expected values are passed on, and only to our own site.
     */
    static Uri signInUrl(String origin, Uri link) {
        String next = link.getQueryParameter("next");
        Uri target = Uri.parse(next == null ? "/" : next);
        boolean inApp = target.getScheme() == null && target.getAuthority() == null && target.getPath() != null;
        Uri.Builder url = Uri.parse(origin).buildUpon().path(inApp ? target.getPath() : "/");
        for (String key : new String[] { "code", "error", "error_code", "error_description" }) {
            String value = link.getQueryParameter(key);
            if (value != null) {
                url.appendQueryParameter(key, value);
            }
        }
        return url.build();
    }

    private final class PageClient extends BridgeWebViewClient {

        PageClient() {
            super(MainActivity.this.bridge);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            super.onReceivedError(view, request, error);
            if (request.isForMainFrame()) {
                loadFailed = true;
                firstPageShown = true;
                offline.setVisibility(View.VISIBLE);
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            firstPageShown = true;
            if (!loadFailed) {
                offline.setVisibility(View.GONE);
            }
        }
    }

    /** Back walks through the visited pages; on the first one a second press leaves the app. */
    private final class BackHandler extends OnBackPressedCallback {

        BackHandler() {
            super(true);
        }

        @Override
        public void handleOnBackPressed() {
            WebView web = bridge.getWebView();
            long now = System.currentTimeMillis();
            if (web.canGoBack() && !loadFailed) {
                web.goBack();
            } else if (now - lastBack < EXIT_WINDOW_MS) {
                moveTaskToBack(true);
            } else {
                lastBack = now;
                Toast.makeText(MainActivity.this, R.string.press_back_again, Toast.LENGTH_SHORT).show();
            }
        }
    }
}
