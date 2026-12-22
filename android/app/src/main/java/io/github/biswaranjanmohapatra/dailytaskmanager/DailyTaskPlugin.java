package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/** Native functions for the website; the JavaScript side is src/lib/android.ts. */
@CapacitorPlugin(
    name = "DailyTask",
    permissions = @Permission(alias = DailyTaskPlugin.NOTIFICATIONS, strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class DailyTaskPlugin extends Plugin {

    static final String NOTIFICATIONS = "notifications";
    private static final String OPEN_EVENT = "dailytask:open";
    private String pendingPath;

    @PluginMethod
    public void sync(PluginCall call) {
        try {
            ReminderScheduler.sync(getContext(), call.getString("snapshot", ""));
            call.resolve();
        } catch (JSONException e) {
            call.reject("Invalid reminder data", e);
        }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        ReminderScheduler.clear(getContext());
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(statusObject());
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if ("prompt".equals(permission())) {
            requestPermissionForAlias(NOTIFICATIONS, call, "permissionResult");
        } else {
            call.resolve(statusObject());
        }
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        call.resolve(statusObject());
    }

    @PluginMethod
    public void testNotification(PluginCall call) {
        if (ReminderScheduler.showTest(getContext())) {
            call.resolve();
        } else {
            call.reject("Notifications are blocked");
        }
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        open(call, intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()));
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        open(call, new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT < 31) {
            call.resolve(); // always allowed there
            return;
        }
        Uri app = Uri.fromParts("package", getContext().getPackageName(), null);
        open(call, new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app));
    }

    private void open(PluginCall call, Intent intent) {
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("This phone has no such settings screen", e);
        }
    }

    @PluginMethod
    public void openAuth(PluginCall call) {
        Uri url = Uri.parse(call.getString("url", ""));
        if (!"https".equals(url.getScheme())) {
            call.reject("Sign-in needs a secure address");
            return;
        }
        try {
            new CustomTabsIntent.Builder().build().launchUrl(getActivity(), url);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Install a web browser to sign in with Google", e);
        }
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "backup.json"));
        startActivityForResult(call, intent, "fileChosen");
    }

    @ActivityCallback
    private void fileChosen(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Cancelled");
            return;
        }
        byte[] text = call.getString("text", "").getBytes(StandardCharsets.UTF_8);
        try (OutputStream out = getContext().getContentResolver().openOutputStream(result.getData().getData(), "wt")) {
            out.write(text);
            call.resolve();
        } catch (IOException | RuntimeException e) {
            call.reject("The file could not be saved", e instanceof Exception ? (Exception) e : null);
        }
    }

    /** Page requested by a tapped notification; handed over once. */
    @PluginMethod
    public void launchPath(PluginCall call) {
        JSObject result = new JSObject();
        if (pendingPath != null) {
            result.put("path", pendingPath);
            pendingPath = null;
        }
        call.resolve(result);
    }

    /** Other apps can start the activity too, so only plain in-app paths are accepted. */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        String path = intent.getStringExtra(ReminderScheduler.EXTRA_PATH);
        if (path != null && path.matches("/[A-Za-z0-9/-]*") && !path.startsWith("//")) {
            pendingPath = path;
            ReminderScheduler.dismiss(getContext(), intent);
            bridge.triggerWindowJSEvent(OPEN_EVENT);
        }
    }

    private JSObject statusObject() {
        PowerManager power = getContext().getSystemService(PowerManager.class);
        Long next = ReminderScheduler.nextAt(getContext());
        return new JSObject()
            .put("permission", permission())
            .put("batteryOptimized", !power.isIgnoringBatteryOptimizations(getContext().getPackageName()))
            .put("exactAlarms", ReminderScheduler.canBeExact(getContext()))
            .put("appVersion", BuildConfig.VERSION_NAME)
            .put("nextAt", next == null ? JSONObject.NULL : next)
            .put("history", ReminderScheduler.history(getContext()));
    }

    private String permission() {
        if (NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) {
            return "granted";
        }
        boolean canAsk = Build.VERSION.SDK_INT >= 33 &&
            (getPermissionState(NOTIFICATIONS) == PermissionState.PROMPT ||
                getPermissionState(NOTIFICATIONS) == PermissionState.PROMPT_WITH_RATIONALE);
        return canAsk ? "prompt" : "denied";
    }
}
