package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import java.time.Instant;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Debug builds only: plans a reminder for each of the next minutes, so tests need not wait an hour.
 *
 * It only replaces the plan the website normally sends. Scheduling, the alarm, the receiver and the
 * notification are the production code. Not exported; usable from a root shell (emulator):
 * am broadcast -n APP/.MinuteReminderReceiver --ei minutes 4 --ez pending true
 * With --ez alarm true the alarm for an unfinished day rings in the next minute instead.
 */
public class MinuteReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        boolean pending = intent.getBooleanExtra("pending", true);
        Instant now = Instant.now();
        LocalDate today = ReminderPlanner.dayAt(now.toEpochMilli());
        try {
            JSONArray times = new JSONArray();
            for (int i = 1; i <= intent.getIntExtra("minutes", 3); i++) {
                times.put(now.plusSeconds(60L * i).atZone(ReminderPlanner.ZONE).toLocalTime().toString().substring(0, 5));
            }
            JSONObject day = new JSONObject()
                .put("total", 1)
                .put("pending", pending ? new JSONArray().put("Test task") : new JSONArray())
                .put("dsaPending", false);
            // Only today and tomorrow (for a test around midnight), so nothing rings later.
            JSONObject days = new JSONObject().put(today.toString(), day).put(today.plusDays(1).toString(), day);
            JSONObject prefs = intent.getBooleanExtra("alarm", false)
                ? new JSONObject().put("alarm", true).put("alarmTime", times.getString(0))
                : new JSONObject().put("daily", true).put("dailyTimes", times);
            ReminderScheduler.sync(context, new JSONObject().put("prefs", prefs).put("days", days).toString());
        } catch (JSONException e) {
            Log.e(ReminderScheduler.TAG, "Test plan failed", e);
        }
    }
}
