package io.github.biswaranjanmohapatra.dailytaskmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.Manifest;
import android.os.Build;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Drives the real website inside the app: plan, finish tasks, streak, reminders. Runs only against
 * a local copy of the site (see .github/workflows/android.yml), never against real accounts.
 */
@RunWith(AndroidJUnit4.class)
public class WebAppTest {

    private ActivityScenario<MainActivity> scenario;

    private String js(String expression) throws Exception {
        AtomicReference<String> result = new AtomicReference<>();
        CountDownLatch done = new CountDownLatch(1);
        scenario.onActivity((a) -> {
            WebView web = a.getBridge().getWebView();
            web.evaluateJavascript("(function(){try{return String(" + expression + ")}catch(e){return 'ERR '+e}})()", (r) -> {
                result.set(r);
                done.countDown();
            });
        });
        assertTrue("JavaScript timed out", done.await(10, TimeUnit.SECONDS));
        String r = result.get();
        return r != null && r.startsWith("\"") ? r.substring(1, r.length() - 1) : r;
    }

    private void waitFor(String condition) throws Exception {
        for (int i = 0; i < 120; i++) {
            if ("true".equals(js(condition))) {
                return;
            }
            Thread.sleep(500);
        }
        throw new AssertionError("Never true: " + condition + "\nPage: " + js("document.body.innerText.slice(0,600)"));
    }

    /**
     * The emulator's own home screen often hangs after its start, and Android's dialog about it would
     * take the touch meant for the app. Presses "Wait", unless it is this app that hangs.
     */
    private void answerSystemDialog() throws Exception {
        for (int i = 0; i < 10; i++) {
            AccessibilityNodeInfo window = InstrumentationRegistry.getInstrumentation().getUiAutomation().getRootInActiveWindow();
            if (window == null || !"android".contentEquals(window.getPackageName())) {
                return;
            }
            assertTrue("The app hangs", window.findAccessibilityNodeInfosByText("DailyTaskManager").isEmpty());
            for (AccessibilityNodeInfo wait : window.findAccessibilityNodeInfosByText("Wait")) {
                wait.performAction(AccessibilityNodeInfo.ACTION_CLICK);
            }
            Thread.sleep(500);
        }
        throw new AssertionError("A system dialog stays in front of the app");
    }

    /** A real touch: Chromium leaves pages opened by scripted clicks out of the back history. */
    private void tap(String element) throws Exception {
        js(element + ".scrollIntoView({block:'center'})");
        String centre =
            "(function(r){return (r.x+r.width/2)*devicePixelRatio+','+(r.y+r.height/2)*devicePixelRatio})(" +
            element +
            ".getBoundingClientRect())";
        // The page still moves while it loads: tap only what has stayed in place for a second.
        String place = js(centre);
        for (int i = 0, still = 0; i < 40 && still < 4; i++) {
            Thread.sleep(250);
            String next = js(centre);
            still = next.equals(place) ? still + 1 : 0;
            place = next;
        }
        answerSystemDialog();
        String[] point = place.split(",");
        int[] origin = new int[2];
        scenario.onActivity((a) -> a.getBridge().getWebView().getLocationOnScreen(origin));
        float x = origin[0] + Float.parseFloat(point[0]);
        float y = origin[1] + Float.parseFloat(point[1]);
        long down = SystemClock.uptimeMillis();
        for (int action : new int[] { MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP }) {
            MotionEvent event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y, 0);
            event.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            assertTrue(InstrumentationRegistry.getInstrumentation().getUiAutomation().injectInputEvent(event, true));
            event.recycle();
            Thread.sleep(60);
        }
    }

    @Test
    public void planTasksStreakAndReminders() throws Exception {
        if (Build.VERSION.SDK_INT >= 33) {
            InstrumentationRegistry.getInstrumentation()
                .getUiAutomation()
                .grantRuntimePermission(
                    InstrumentationRegistry.getInstrumentation().getTargetContext().getPackageName(),
                    Manifest.permission.POST_NOTIFICATIONS
                );
        }
        scenario = ActivityScenario.launch(MainActivity.class);
        AtomicReference<String> url = new AtomicReference<>();
        scenario.onActivity((a) -> url.set(a.getBridge().getAppUrl()));
        assumeTrue(url.get().startsWith("http://localhost"));

        waitFor("window.Capacitor.isNativePlatform() && document.body.innerText.length > 50");
        String start = "[...document.querySelectorAll('button')].find(b=>/start my/i.test(b.textContent))";
        waitFor("!!(" + start + "||document.querySelector('[aria-label=\"Daily streak\"]'))");
        js(start + "&&" + start + ".click()");
        waitFor("!!document.querySelector('[aria-label=\"Daily streak\"]')");
        waitFor("document.querySelectorAll('tbody tr').length > 0");

        // The unfinished plan reached the native scheduler.
        for (int i = 0; i < 40 && ReminderScheduler.nextAt(context()) == null; i++) {
            Thread.sleep(250);
        }
        assertNotNull(ReminderScheduler.nextAt(context()));
        String pending = store();
        assertTrue(pending, pending.contains("\"pending\":[\""));

        // Finish every task of the day.
        String open = "[...document.querySelectorAll('tbody tr')].find(r=>!/emerald/.test(r.className))";
        for (int i = 0; i < 80 && "true".equals(js("!!(" + open + ")")); i++) {
            js(open + ".querySelector('button').click()");
            Thread.sleep(150);
        }
        waitFor("/100%/.test(document.querySelector('[aria-label=\"Daily streak\"]').innerText)");
        waitFor("/1 day\\b/.test(document.querySelector('[aria-label=\"Daily streak\"]').innerText)");

        // Nothing is left today, so the next reminder is on a later day.
        long now = System.currentTimeMillis();
        for (int i = 0; i < 40 && sameDay(ReminderScheduler.nextAt(context()), now); i++) {
            Thread.sleep(250);
        }
        assertTrue(!sameDay(ReminderScheduler.nextAt(context()), now));

        // Progress survives closing the app; back navigation returns to the previous page.
        scenario.recreate();
        waitFor("/100%/.test((document.querySelector('[aria-label=\"Daily streak\"]')||{}).innerText||'')");
        tap("[...document.querySelectorAll('button')].find(b=>/Menu/.test(b.textContent))");
        waitFor("!!document.querySelector('.fixed a[href=\"/settings\"]')");
        tap("document.querySelector('.fixed a[href=\"/settings\"]')");
        waitFor("location.pathname==='/settings' && /Notifications allowed/i.test(document.body.innerText)");
        InstrumentationRegistry.getInstrumentation().sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);
        waitFor("location.pathname==='/today'");
        assertEquals("1", js("JSON.parse(localStorage['sde-planner-v1']).settings.streak.best"));

        // A new task reaches the reminders, and so does a changed setting.
        js("location.assign('/tasks')");
        String input = "document.querySelector('input[placeholder^=\"Task title\"]')";
        waitFor("!!" + input);
        Thread.sleep(3000); // server-rendered page: wait until it reacts to input
        js(
            "(function(i){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'Emulator task');" +
                "i.dispatchEvent(new Event('input',{bubbles:true}))})(" + input + ")"
        );
        tap("[...document.querySelectorAll('button')].find(b=>/Add Task/.test(b.textContent))");
        waitForStore("Emulator task");
        tap("[...document.querySelectorAll('tr')].find(r=>/Emulator task/.test(r.textContent)).querySelector('[title=\"Delete task\"]')");
        waitFor("!/Emulator task/.test(document.querySelector('tbody').textContent)");
        for (int i = 0; i < 40 && store().contains("Emulator task"); i++) {
            Thread.sleep(250);
        }
        assertTrue("a deleted task is still in the reminders", !store().contains("Emulator task"));
        js("location.assign('/settings')");
        String hourly = "[...document.querySelectorAll('input[role=switch]')].find(i=>/hourly/i.test(i.closest('label').textContent))";
        waitFor("!!" + hourly + " && /Notifications allowed/i.test(document.body.innerText)");
        assertEquals("true", js(hourly + ".checked"));
        tap(hourly);
        waitForStore("\"hourly\":false");
    }

    private static void waitForStore(String text) throws Exception {
        for (int i = 0; i < 40 && !store().contains(text); i++) {
            Thread.sleep(250);
        }
        assertTrue(store(), store().contains(text));
    }

    private static boolean sameDay(Long at, long now) {
        // A midnight reminder belongs to the day before it.
        return at != null && ReminderPlanner.dayAt(at - 1).equals(ReminderPlanner.dayAt(now));
    }

    private static android.content.Context context() {
        return InstrumentationRegistry.getInstrumentation().getTargetContext();
    }

    private static String store() {
        return context().getSharedPreferences("reminders", 0).getString("snapshot", "");
    }
}
