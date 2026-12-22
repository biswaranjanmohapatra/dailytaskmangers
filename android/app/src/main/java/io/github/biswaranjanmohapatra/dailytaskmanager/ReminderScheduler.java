package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Shows due reminders and wakes the phone for the next one.
 *
 * Two alarms are pending for the same moment, and whichever rings first shows the reminder. The main
 * one is exact with Android's "Alarms & reminders" access, otherwise up to ten minutes late and
 * silent in Doze. The second may be much later, but it also rings in Doze and it survives when the
 * user withdraws that access, which deletes exact alarms without telling the app.
 * A six-hourly WorkManager job restores the alarm if the system dropped it. All entry points end
 * in {@link #run}, which is safe to call at any moment and never shows the same slot twice.
 *
 * To follow it on a phone: adb logcat -s Reminders. Task titles are never logged.
 */
final class ReminderScheduler {

    static final String EXTRA_PATH = "path";
    static final int TEST_ID = 9;
    static final String TAG = "Reminders";
    private static final String WATCHDOG = "reminder-watchdog";
    private static final String SNAPSHOT = "snapshot";
    private static final String LAST_RUN = "lastRun";
    private static final String SHOWN = "shown";
    private static final String RECENT = "recentLines";
    private static final String HISTORY = "history";
    /** The shortest window Android accepts for an inexact alarm. */
    private static final long WINDOW_MS = 10 * 60_000L;
    private static final int MAIN_ALARM = 0;
    private static final int DOZE_ALARM = 1;
    private static final int KEEP_HISTORY = 30;
    private static final int KEEP_SHOWN = 60;
    private static final int KEEP_RECENT = 200;

    private ReminderScheduler() {}

    /** Stores what the website knows now, withdraws outdated reminders and plans the next one. */
    static synchronized void sync(Context context, String json) throws JSONException {
        JSONObject snapshot = ReminderPlanner.parse(json);
        SharedPreferences store = store(context);
        SharedPreferences.Editor edit = store.edit().putString(SNAPSHOT, json);
        if (!store.contains(LAST_RUN)) {
            edit.putLong(LAST_RUN, System.currentTimeMillis()); // nothing before sign-in is due
        }
        edit.commit();
        withdrawFinished(context, snapshot);
        run(context, "app-sync");
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            WATCHDOG,
            ExistingPeriodicWorkPolicy.KEEP,
            new PeriodicWorkRequest.Builder(ReminderWorker.class, 6, TimeUnit.HOURS).build()
        );
    }

    /** Signed out: forget everything about the account. */
    static synchronized void clear(Context context) {
        store(context).edit().clear().commit();
        arm(context, null);
        WorkManager.getInstance(context).cancelUniqueWork(WATCHDOG);
        NotificationManagerCompat.from(context).cancelAll();
        Log.i(TAG, "cancelled all: signed out");
    }

    /** @param reason what woke the scheduler; only used in the log */
    static void run(Context context, String reason) {
        run(context, reason, System.currentTimeMillis());
    }

    static synchronized void run(Context context, String reason, long now) {
        SharedPreferences store = store(context);
        JSONObject snapshot = snapshot(store);
        if (snapshot == null) {
            Log.i(TAG, "run reason=" + reason + ": no plan stored yet");
            return;
        }
        // If the clock was moved back, start again from now; `shown` still prevents repeats.
        long from = Math.min(store.getLong(LAST_RUN, now), now);
        List<String> shown = strings(store, SHOWN);
        List<String> recent = strings(store, RECENT);
        List<ReminderPlanner.Slot> due = ReminderPlanner.due(snapshot, from, now);
        Log.i(TAG, "run reason=" + reason + " due=" + due.size());
        for (ReminderPlanner.Slot slot : due) {
            if (shown.contains(slot.key())) {
                Log.i(TAG, "skipped " + slot.key() + ": already shown");
                continue;
            }
            if (!ReminderPlanner.isNeeded(snapshot, slot)) {
                Log.i(TAG, "skipped " + slot.key() + ": tasks completed");
                continue;
            }
            ReminderPlanner.Message message = ReminderPlanner.compose(snapshot, slot, recent, new Random());
            if (!show(context, slot.kind().ordinal() + 1, channel(slot.kind()), message)) {
                continue;
            }
            Log.i(TAG, "shown " + slot.key() + " lateMs=" + (now - slot.at()));
            shown.add(slot.key());
            if (slot.kind() == ReminderPlanner.Kind.HOURLY) {
                recent.add(message.text());
            }
        }
        store.edit()
            .putLong(LAST_RUN, now)
            .putString(SHOWN, tail(shown, KEEP_SHOWN).toString())
            .putString(RECENT, tail(recent, KEEP_RECENT).toString())
            .commit();
        arm(context, ReminderPlanner.next(snapshot, now));
    }

    private static void arm(Context context, ReminderPlanner.Slot next) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent main = alarmIntent(context, MAIN_ALARM);
        PendingIntent doze = alarmIntent(context, DOZE_ALARM);
        if (next == null) {
            alarms.cancel(main);
            alarms.cancel(doze);
            Log.i(TAG, "no next reminder: alarm cancelled");
            return;
        }
        boolean exact = canBeExact(context);
        if (exact) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at(), main);
            } catch (SecurityException e) {
                exact = false; // access was withdrawn a moment ago
            }
        }
        if (!exact) {
            alarms.setWindow(AlarmManager.RTC_WAKEUP, next.at(), WINDOW_MS, main);
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at(), doze);
        Log.i(TAG, "scheduled " + next.key() + " at " + Instant.ofEpochMilli(next.at()) + " exact=" + exact);
    }

    /** Before Android 12 every app may set exact alarms; since then the user decides. */
    static boolean canBeExact(Context context) {
        return Build.VERSION.SDK_INT < 31 || context.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    /** Epoch ms of the next reminder, or null when none is planned. */
    static Long nextAt(Context context) {
        JSONObject snapshot = snapshot(store(context));
        ReminderPlanner.Slot next = snapshot == null ? null : ReminderPlanner.next(snapshot, System.currentTimeMillis());
        return next == null ? null : next.at();
    }

    static JSONArray history(Context context) {
        try {
            return new JSONArray(store(context).getString(HISTORY, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static boolean showTest(Context context) {
        ReminderPlanner.Message message = new ReminderPlanner.Message(
            "Test notification",
            "Notifications are working. Ab DSA bhi kar le bhai! 😄"
        );
        return show(context, TEST_ID, channel(ReminderPlanner.Kind.DAILY), message);
    }

    /** Takes back a visible reminder as soon as the work it mentions is finished. */
    private static void withdrawFinished(Context context, JSONObject snapshot) {
        long now = System.currentTimeMillis();
        for (ReminderPlanner.Kind kind : ReminderPlanner.Kind.values()) {
            ReminderPlanner.Slot today = new ReminderPlanner.Slot(kind, ReminderPlanner.dayAt(now), now);
            if (!ReminderPlanner.isNeeded(snapshot, today)) {
                NotificationManagerCompat.from(context).cancel(kind.ordinal() + 1);
                Log.i(TAG, "withdrawn " + kind + ": nothing left to do");
            }
        }
    }

    static void createChannels(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannels(
            List.of(
                newChannel(context, ReminderPlanner.Kind.DAILY, R.string.channel_daily),
                newChannel(context, ReminderPlanner.Kind.HOURLY, R.string.channel_hourly),
                newChannel(context, ReminderPlanner.Kind.DSA, R.string.channel_dsa)
            )
        );
    }

    private static NotificationChannel newChannel(Context context, ReminderPlanner.Kind kind, int name) {
        return new NotificationChannel(channel(kind), context.getString(name), NotificationManager.IMPORTANCE_DEFAULT);
    }

    private static String channel(ReminderPlanner.Kind kind) {
        return "reminders_" + kind.name().toLowerCase(java.util.Locale.ROOT);
    }

    /** False when the user has notifications or this channel switched off, so nothing is logged as delivered. */
    private static boolean show(Context context, int id, String channel, ReminderPlanner.Message message) {
        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        if (!manager.areNotificationsEnabled()) {
            Log.w(TAG, "not shown: notification permission denied");
            return false;
        }
        createChannels(context);
        NotificationChannel target = manager.getNotificationChannel(channel);
        if (target != null && target.getImportance() == NotificationManager.IMPORTANCE_NONE) {
            Log.w(TAG, "not shown: channel " + channel + " is switched off in Android settings");
            return false;
        }
        Intent open = new Intent(context, MainActivity.class)
            .setAction(Intent.ACTION_VIEW)
            .putExtra(EXTRA_PATH, "/today")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Notification notification = new NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(context.getColor(R.color.brand))
            .setContentTitle(message.title())
            .setContentText(message.text())
            .setStyle(new NotificationCompat.BigTextStyle().bigText(message.text()))
            .setContentIntent(PendingIntent.getActivity(context, 0, open, flags))
            .setAutoCancel(true)
            .build();
        try {
            manager.notify(id, notification);
        } catch (SecurityException e) {
            Log.w(TAG, "Notification permission was revoked", e);
            return false;
        }
        log(context, message);
        return true;
    }

    private static void log(Context context, ReminderPlanner.Message message) {
        try {
            JSONArray history = new JSONArray();
            history.put(
                new JSONObject()
                    .put("at", System.currentTimeMillis())
                    .put("title", message.title())
                    .put("text", message.text())
            );
            JSONArray old = history(context);
            for (int i = 0; i < Math.min(old.length(), KEEP_HISTORY - 1); i++) {
                history.put(old.get(i));
            }
            store(context).edit().putString(HISTORY, history.toString()).commit();
        } catch (JSONException e) {
            Log.w(TAG, "Could not write the notification history", e);
        }
    }

    private static JSONObject snapshot(SharedPreferences store) {
        String json = store.getString(SNAPSHOT, null);
        try {
            return json == null ? null : ReminderPlanner.parse(json);
        } catch (JSONException e) {
            Log.w(TAG, "Ignoring an unreadable snapshot", e);
            return null;
        }
    }

    private static List<String> strings(SharedPreferences store, String key) {
        List<String> out = new ArrayList<>();
        try {
            JSONArray array = new JSONArray(store.getString(key, "[]"));
            for (int i = 0; i < array.length(); i++) {
                out.add(array.getString(i));
            }
        } catch (JSONException e) {
            Log.w(TAG, "Resetting unreadable " + key, e);
        }
        return out;
    }

    private static JSONArray tail(List<String> list, int keep) {
        return new JSONArray(list.subList(Math.max(0, list.size() - keep), list.size()));
    }

    private static PendingIntent alarmIntent(Context context, int code) {
        Intent intent = new Intent(context, ReminderReceiver.class);
        return PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static SharedPreferences store(Context context) {
        return context.getSharedPreferences("reminders", Context.MODE_PRIVATE);
    }
}
