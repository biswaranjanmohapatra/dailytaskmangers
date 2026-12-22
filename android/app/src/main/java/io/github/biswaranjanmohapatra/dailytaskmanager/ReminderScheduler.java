package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import java.time.Instant;
import java.time.LocalDate;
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
    static final int HOURLY_ID = ReminderPlanner.Kind.HOURLY.ordinal() + 1;
    static final String ACTION_ANOTHER = "dailytask.ANOTHER";
    static final String ACTION_LATER = "dailytask.LATER";
    static final long LATER_MS = 30 * 60_000L;
    static final int ALARM_ID = ReminderPlanner.Kind.ALARM.ordinal() + 1;
    static final String ACTION_STOP = "dailytask.STOP";
    static final String ACTION_GONE = "dailytask.GONE";
    /** The alarm rings this long, then stays as a silent notification. */
    static final long RING_MS = 2 * 60_000L;
    private static final String EXTRA_DAY = "day";
    private static final String EXTRA_INDEX = "index";
    private static final String EXTRA_TITLE = "title";
    private static final String EXTRA_TEXT = "text";
    private static final String EXTRA_AT = "at";
    private static final String EXTRA_DISMISS = "dismiss";
    static final String TAG = "Reminders";
    private static final String WATCHDOG = "reminder-watchdog";
    private static final String SNAPSHOT = "snapshot";
    private static final String LAST_RUN = "lastRun";
    private static final String SHOWN = "shown";
    private static final String RECENT = "recentLines";
    private static final String HISTORY = "history";
    /** The reminder the "Later" button asked for: its day and time. */
    private static final String LATER_DAY = "laterDay";
    private static final String LATER_AT = "laterAt";
    /** The shortest window Android accepts for an inexact alarm. */
    private static final long WINDOW_MS = 10 * 60_000L;
    private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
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
        ReminderPlanner.Slot later = later(store, snapshot);
        if (later != null && later.at() <= now) {
            boolean stale = now - later.at() > ReminderPlanner.Kind.HOURLY.graceMs;
            if (!stale && due.stream().noneMatch((slot) -> slot.kind() == ReminderPlanner.Kind.HOURLY)) {
                due.add(later);
            }
            forgetLater(store);
        }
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
            boolean hourly = slot.kind() == ReminderPlanner.Kind.HOURLY;
            boolean visible = switch (slot.kind()) {
                case HOURLY -> showPick(context, snapshot, slot.day(), ReminderPlanner.turn(snapshot, slot), message, false);
                case ALARM -> showAlarm(context, message, true);
                default -> show(context, slot.kind().ordinal() + 1, channel(slot.kind()), message);
            };
            if (!visible) {
                continue;
            }
            Log.i(TAG, "shown " + slot.key() + " lateMs=" + (now - slot.at()));
            shown.add(slot.key());
            if (message.line() != null) {
                recent.add(message.line());
            }
            if (hourly) {
                forgetLater(store); // this one asks again already
            }
        }
        store.edit()
            .putLong(LAST_RUN, now)
            .putString(SHOWN, tail(shown, KEEP_SHOWN).toString())
            .putString(RECENT, tail(recent, KEEP_RECENT).toString())
            .commit();
        arm(context, next(store, snapshot, now));
    }

    /** "Another task": the same reminder with the next suggestion and its joke, without a new sound. */
    static synchronized void another(Context context, Intent button) {
        SharedPreferences store = store(context);
        JSONObject snapshot = snapshot(store);
        LocalDate day = LocalDate.parse(button.getStringExtra(EXTRA_DAY));
        List<ReminderPlanner.Pick> picks = snapshot == null ? List.of() : ReminderPlanner.picks(snapshot, day);
        Log.i(TAG, "button: another task");
        if (picks.isEmpty()) {
            NotificationManagerCompat.from(context).cancel(HOURLY_ID);
            return;
        }
        int index = (button.getIntExtra(EXTRA_INDEX, 0) + 1) % picks.size();
        List<String> recent = strings(store, RECENT);
        ReminderPlanner.Message message = ReminderPlanner.suggest(snapshot, day, picks.get(index), recent, new Random());
        if (showPick(context, snapshot, day, index, message, true)) {
            recent.add(message.line());
            store.edit().putString(RECENT, tail(recent, KEEP_RECENT).toString()).commit();
        }
    }

    /** "Stop": ends the alarm. */
    static void stop(Context context) {
        Log.i(TAG, "button: alarm stopped");
        NotificationManagerCompat.from(context).cancel(ALARM_ID);
    }

    /**
     * Android removed the alarm: swiped away by the user, or timed out because nobody was there. In
     * the second case it comes back silently, so that it is seen later.
     */
    static void alarmGone(Context context, Intent alarm) {
        if (System.currentTimeMillis() - alarm.getLongExtra(EXTRA_AT, 0) < RING_MS) {
            return;
        }
        Log.i(TAG, "alarm unanswered: kept without sound");
        String title = alarm.getStringExtra(EXTRA_TITLE);
        showAlarm(context, new ReminderPlanner.Message(title, alarm.getStringExtra(EXTRA_TEXT)), false);
    }

    /** "Later": takes the reminder away and brings it back in half an hour if work is left then. */
    static synchronized void later(Context context, Intent button) {
        NotificationManagerCompat.from(context).cancel(HOURLY_ID);
        SharedPreferences store = store(context);
        JSONObject snapshot = snapshot(store);
        LocalDate day = LocalDate.parse(button.getStringExtra(EXTRA_DAY));
        long at = System.currentTimeMillis() + LATER_MS;
        ReminderPlanner.Slot slot = snapshot == null ? null : ReminderPlanner.later(snapshot, day, at);
        Log.i(TAG, "button: later" + (slot == null ? ", but today's reminders end before that" : ""));
        if (slot != null) {
            store.edit().putString(LATER_DAY, day.toString()).putLong(LATER_AT, at).commit();
        }
        run(context, "later");
    }

    /** The pending "Later" reminder; null when there is none or hourly reminders were switched off. */
    private static ReminderPlanner.Slot later(SharedPreferences store, JSONObject snapshot) {
        String day = store.getString(LATER_DAY, null);
        return day == null ? null : ReminderPlanner.later(snapshot, LocalDate.parse(day), store.getLong(LATER_AT, 0));
    }

    private static void forgetLater(SharedPreferences store) {
        store.edit().remove(LATER_DAY).remove(LATER_AT).commit();
    }

    private static ReminderPlanner.Slot next(SharedPreferences store, JSONObject snapshot, long now) {
        ReminderPlanner.Slot next = ReminderPlanner.next(snapshot, now);
        ReminderPlanner.Slot later = later(store, snapshot);
        boolean useful = later != null && later.at() > now && ReminderPlanner.isNeeded(snapshot, later);
        return useful && (next == null || later.at() < next.at()) ? later : next;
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
        ReminderPlanner.Slot next = snapshot == null ? null : next(store(context), snapshot, System.currentTimeMillis());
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
                newChannel(context, ReminderPlanner.Kind.DSA, R.string.channel_dsa),
                alarmChannel(context)
            )
        );
    }

    /** Uses the phone's own alarm sound at alarm volume. */
    private static NotificationChannel alarmChannel(Context context) {
        String id = channel(ReminderPlanner.Kind.ALARM);
        String name = context.getString(R.string.channel_alarm);
        NotificationChannel channel = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH);
        AudioAttributes alarm = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        channel.setSound(Settings.System.DEFAULT_ALARM_ALERT_URI, alarm);
        channel.setVibrationPattern(new long[] { 0, 600, 400 });
        return channel;
    }

    private static NotificationChannel newChannel(Context context, ReminderPlanner.Kind kind, int name) {
        return new NotificationChannel(channel(kind), context.getString(name), NotificationManager.IMPORTANCE_DEFAULT);
    }

    private static String channel(ReminderPlanner.Kind kind) {
        return "reminders_" + kind.name().toLowerCase(java.util.Locale.ROOT);
    }

    /** False when the user has notifications or this channel switched off, so nothing is logged as delivered. */
    private static boolean show(Context context, int id, String channel, ReminderPlanner.Message message) {
        if (!post(context, id, channel, builder(context, channel, message, "/today"))) {
            return false;
        }
        log(context, message);
        return true;
    }

    /** @param ringing repeats the alarm sound until the user reacts, at most {@link #RING_MS} */
    private static boolean showAlarm(Context context, ReminderPlanner.Message message, boolean ringing) {
        String channel = channel(ReminderPlanner.Kind.ALARM);
        Intent stop = button(context, ACTION_STOP);
        NotificationCompat.Builder builder = builder(context, channel, message, "/today")
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setSilent(!ringing)
            .addAction(0, context.getString(R.string.start), openApp(context, "/today", ALARM_ID))
            .addAction(0, context.getString(R.string.stop), PendingIntent.getBroadcast(context, 0, stop, FLAGS));
        if (!ringing) {
            return post(context, ALARM_ID, channel, builder);
        }
        Intent gone = button(context, ACTION_GONE)
            .putExtra(EXTRA_AT, System.currentTimeMillis())
            .putExtra(EXTRA_TITLE, message.title())
            .putExtra(EXTRA_TEXT, message.text());
        builder.setTimeoutAfter(RING_MS).setDeleteIntent(PendingIntent.getBroadcast(context, 0, gone, FLAGS));
        Notification alarm = builder.build();
        alarm.flags |= Notification.FLAG_INSISTENT;
        if (!post(context, ALARM_ID, channel, alarm)) {
            return false;
        }
        log(context, message);
        return true;
    }

    /** The hourly reminder: one task to do now and the question what to do, answered by its buttons. */
    private static boolean showPick(Context context, JSONObject snapshot, LocalDate day, int index, ReminderPlanner.Message message, boolean silent) {
        List<ReminderPlanner.Pick> picks = ReminderPlanner.picks(snapshot, day);
        ReminderPlanner.Pick pick = picks.get(index);
        String channel = channel(ReminderPlanner.Kind.HOURLY);
        NotificationCompat.Builder builder = builder(context, channel, message, pick.path())
            .setStyle(new NotificationCompat.BigTextStyle().bigText(message.text() + "\n" + context.getString(R.string.ask)))
            .setOnlyAlertOnce(silent)
            .addAction(0, context.getString(R.string.start), openApp(context, pick.path(), HOURLY_ID));
        if (picks.size() > 1) {
            Intent another = button(context, ACTION_ANOTHER)
                .putExtra(EXTRA_DAY, day.toString())
                .putExtra(EXTRA_INDEX, index);
            builder.addAction(0, context.getString(R.string.another), PendingIntent.getBroadcast(context, 0, another, FLAGS));
        }
        Intent later = button(context, ACTION_LATER).putExtra(EXTRA_DAY, day.toString());
        builder.addAction(0, context.getString(R.string.later), PendingIntent.getBroadcast(context, 0, later, FLAGS));
        if (!post(context, HOURLY_ID, channel, builder)) {
            return false;
        }
        if (!silent) {
            log(context, message);
        }
        return true;
    }

    /** Buttons do not remove their notification, so "Start" lets the app do it. */
    static void dismiss(Context context, Intent opened) {
        int id = opened.getIntExtra(EXTRA_DISMISS, 0);
        if (id != 0) {
            NotificationManagerCompat.from(context).cancel(id);
        }
    }

    /** Android delivers other broadcasts with a delay while the phone is busy; a button must act at once. */
    private static Intent button(Context context, String action) {
        return new Intent(context, ReminderReceiver.class).setAction(action).addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
    }

    /** @param dismiss the notification to remove then, or 0 */
    private static PendingIntent openApp(Context context, String path, int dismiss) {
        Intent open = new Intent(context, MainActivity.class)
            .setAction(Intent.ACTION_VIEW)
            .putExtra(EXTRA_PATH, path)
            .putExtra(EXTRA_DISMISS, dismiss)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        // One request code per page and button: extras alone do not tell two intents apart.
        return PendingIntent.getActivity(context, (path + dismiss).hashCode(), open, FLAGS);
    }

    private static NotificationCompat.Builder builder(
        Context context,
        String channel,
        ReminderPlanner.Message message,
        String path
    ) {
        return new NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(context.getColor(R.color.brand))
            .setContentTitle(message.title())
            .setContentText(message.text())
            .setStyle(new NotificationCompat.BigTextStyle().bigText(message.text()))
            .setContentIntent(openApp(context, path, 0))
            .setAutoCancel(true);
    }

    private static boolean post(Context context, int id, String channel, NotificationCompat.Builder builder) {
        return post(context, id, channel, builder.build());
    }

    private static boolean post(Context context, int id, String channel, Notification notification) {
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
        try {
            manager.notify(id, notification);
        } catch (SecurityException e) {
            Log.w(TAG, "Notification permission was revoked", e);
            return false;
        }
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
