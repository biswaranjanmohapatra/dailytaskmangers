package io.github.biswaranjanmohapatra.dailytaskmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.Manifest;
import android.app.NotificationManager;
import android.content.Context;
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
