package io.github.biswaranjanmohapatra.dailytaskmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.time.LocalDate;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Checks real notifications on a device, using a pretend "tomorrow 10:01". */
@RunWith(AndroidJUnit4.class)
public class ReminderSchedulerTest {

    private static final int HOURLY_ID = ReminderPlanner.Kind.HOURLY.ordinal() + 1;
    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
    private final LocalDate today = ReminderPlanner.dayAt(System.currentTimeMillis());
    private final long tomorrowTen = today
        .plusDays(1)
        .atTime(10, 1)
        .atZone(ReminderPlanner.ZONE)
        .toInstant()
        .toEpochMilli();

    @Before
    public void setUp() {
        if (Build.VERSION.SDK_INT >= 33) {
            InstrumentationRegistry.getInstrumentation()
                .getUiAutomation()
                .grantRuntimePermission(context.getPackageName(), Manifest.permission.POST_NOTIFICATIONS);
        }
        ReminderScheduler.clear(context);
    }

    @After
    public void tearDown() {
        ReminderScheduler.clear(context);
    }

    private String snapshot(boolean pending) throws Exception {
        JSONObject days = new JSONObject();
        for (int i = -1; i < 5; i++) {
            days.put(
                today.plusDays(i).toString(),
                new JSONObject()
                    .put("total", 1)
                    .put("pending", new JSONArray(pending ? List.of("Two Sum") : List.of()))
                    .put("dsaPending", pending)
            );
        }
        JSONObject prefs = new JSONObject().put("hourly", true).put("startHour", 10).put("endHour", 24).put("everyHours", 1);
        JSONObject messages = new JSONObject().put("general", new JSONArray(List.of("Bhai, ek task!")));
        return new JSONObject().put("prefs", prefs).put("days", days).put("messages", messages).toString();
    }

    private StatusBarNotification visible(int id) throws Exception {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        for (int i = 0; i < 10; i++) {
            for (StatusBarNotification n : manager.getActiveNotifications()) {
                if (n.getId() == id) {
                    return n;
                }
            }
            Thread.sleep(200);
        }
        return null;
    }

    @Test
    public void showsOnceAndIsWithdrawnWhenTasksAreFinished() throws Exception {
        ReminderScheduler.sync(context, snapshot(true));
        ReminderScheduler.run(context, "test", tomorrowTen);
        StatusBarNotification shown = visible(HOURLY_ID);
        assertNotNull(shown);
        assertEquals("Bhai, ek task!", shown.getNotification().extras.getCharSequence("android.text").toString());
        assertEquals("reminders_hourly", shown.getNotification().getChannelId());

        int logged = ReminderScheduler.history(context).length();
        ReminderScheduler.run(context, "test", tomorrowTen + 1000);
        ReminderScheduler.run(context, "test", tomorrowTen - 7_200_000); // clock moved back
        ReminderScheduler.run(context, "test", tomorrowTen + 1000);
        assertEquals("no duplicates", logged, ReminderScheduler.history(context).length());

        ReminderScheduler.sync(context, snapshot(false));
        Thread.sleep(500);
        assertNull(visible(HOURLY_ID));
        assertNull(ReminderScheduler.nextAt(context));
    }

    private Notification hourly(String title) throws Exception {
        for (int i = 0; i < 25; i++) {
            StatusBarNotification n = visible(HOURLY_ID);
            if (n != null && title.equals(n.getNotification().extras.getCharSequence("android.title").toString())) {
                return n.getNotification();
            }
            Thread.sleep(200);
        }
        throw new AssertionError("no reminder \"" + title + "\"");
    }

    @Test
    public void buttonsSuggestAnotherTaskAndAskAgainLater() throws Exception {
        JSONObject plan = new JSONObject(snapshot(true));
        JSONArray picks = new JSONArray()
            .put(new JSONObject().put("title", "Two Sum").put("path", "/today"))
            .put(new JSONObject().put("title", "Mock test").put("path", "/tasks"));
        for (int i = -1; i < 5; i++) {
            plan.getJSONObject("days").getJSONObject(today.plusDays(i).toString()).put("picks", picks);
        }
        // All day long, so that the test does not depend on the hour it runs at.
        plan.getJSONObject("prefs").put("startHour", 0);
        ReminderScheduler.sync(context, plan.toString());
        ReminderScheduler.run(context, "test", tomorrowTen);

        Notification first = hourly("Do this now: Two Sum");
        assertTrue(first.extras.getCharSequence("android.bigText").toString().endsWith("What do you want to do?"));
        assertEquals(3, first.actions.length);
        assertEquals("Start", first.actions[0].title.toString());

        int logged = ReminderScheduler.history(context).length();
        first.actions[1].actionIntent.send();
        Notification second = hourly("Do this now: Mock test");
        second.actions[1].actionIntent.send();
        Notification again = hourly("Do this now: Two Sum"); // after the last one it starts over
        assertEquals("changing the task is not a new reminder", logged, ReminderScheduler.history(context).length());

        long before = System.currentTimeMillis();
        again.actions[2].actionIntent.send();
        for (int i = 0; i < 25 && visible(HOURLY_ID) != null; i++) {
            Thread.sleep(200);
        }
        assertNull("Later takes the reminder away", visible(HOURLY_ID));
        long at = before + ReminderScheduler.LATER_MS;
        assertTrue("planned no later than in half an hour", ReminderScheduler.nextAt(context) <= at + 10_000);
        ReminderScheduler.run(context, "test", at + 10_000);
        hourly("Do this now: Two Sum");
        int afterLater = ReminderScheduler.history(context).length();
        ReminderScheduler.run(context, "test", at + 20_000);
        assertEquals("no duplicates", afterLater, ReminderScheduler.history(context).length());
    }

    /** Tomorrow 22:01, with the alarm on. */
    private long ringAlarm() throws Exception {
        JSONObject plan = new JSONObject(snapshot(true));
        plan.getJSONObject("prefs").put("alarm", true).put("alarmTime", "22:00");
        ReminderScheduler.sync(context, plan.toString());
        long ten = tomorrowTen + 12 * 3_600_000L;
        ReminderScheduler.run(context, "test", ten);
        return ten;
    }

    private void assertGone(int id) throws Exception {
        for (int i = 0; i < 25 && visible(id) != null; i++) {
            Thread.sleep(200);
        }
        assertNull(visible(id));
    }

    @Test
    public void alarmRingsInsteadOfTheHourlyReminderAndStops() throws Exception {
        ringAlarm();
        StatusBarNotification alarm = visible(ReminderScheduler.ALARM_ID);
        assertNotNull(alarm);
        Notification n = alarm.getNotification();
        assertEquals("⏰ 1 task left today", n.extras.getCharSequence("android.title").toString());
        assertTrue("rings until answered", (n.flags & Notification.FLAG_INSISTENT) != 0);
        assertEquals(ReminderScheduler.RING_MS, n.getTimeoutAfter());
        assertNull(visible(HOURLY_ID));
        NotificationChannel channel = context.getSystemService(NotificationManager.class).getNotificationChannel(n.getChannelId());
        assertEquals(AudioAttributes.USAGE_ALARM, channel.getAudioAttributes().getUsage());
        assertEquals(NotificationManager.IMPORTANCE_HIGH, channel.getImportance());
        assertEquals("Stop", n.actions[1].title.toString());
        n.actions[1].actionIntent.send();
        assertGone(ReminderScheduler.ALARM_ID);
    }

    @Test
    public void finishingTheTasksEndsTheAlarm() throws Exception {
        ringAlarm();
        assertNotNull(visible(ReminderScheduler.ALARM_ID));
        ReminderScheduler.sync(context, snapshot(false));
        assertGone(ReminderScheduler.ALARM_ID);
    }

    @Test
    public void signingOutForgetsEverything() throws Exception {
        ReminderScheduler.sync(context, snapshot(true));
        assertNotNull(ReminderScheduler.nextAt(context));
        ReminderScheduler.clear(context);
        assertNull(ReminderScheduler.nextAt(context));
        ReminderScheduler.run(context, "test", tomorrowTen);
        assertNull(visible(HOURLY_ID));
    }

    @Test
    public void testButtonShowsANotification() throws Exception {
        assertTrue(ReminderScheduler.showTest(context));
        assertNotNull(visible(ReminderScheduler.TEST_ID));
    }

    @Test
    public void signInLinkStaysOnOurSite() {
        String site = "https://example.test";
        assertEquals(
            "https://example.test/today?code=abc",
            MainActivity.signInUrl(site, Uri.parse("dailytaskmanager://auth?next=%2Ftoday&code=abc&x=1")).toString()
        );
        for (String evil : List.of("https%3A%2F%2Fevil.test%2F", "%2F%2Fevil.test%2F", "javascript%3Aalert(1)")) {
            assertEquals(
                "https://example.test/?code=abc",
                MainActivity.signInUrl(site, Uri.parse("dailytaskmanager://auth?code=abc&next=" + evil)).toString()
            );
        }
    }
}
