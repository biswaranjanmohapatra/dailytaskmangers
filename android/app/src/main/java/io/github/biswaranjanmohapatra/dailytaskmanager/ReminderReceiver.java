package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.annotation.SuppressLint;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Rings for a planned reminder, and re-plans after the things that drop or shift alarms: a reboot,
 * an app update, a change of clock or time zone, and new alarm access (see the manifest).
 */
// The receiver is not exported, and every broadcast is handled the same harmless way.
@SuppressLint("UnsafeProtectedBroadcastReceiver")
public class ReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        ReminderScheduler.run(context, action == null ? "alarm" : action);
    }
}
