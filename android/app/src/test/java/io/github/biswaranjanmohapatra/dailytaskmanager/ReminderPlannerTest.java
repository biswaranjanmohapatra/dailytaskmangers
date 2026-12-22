package io.github.biswaranjanmohapatra.dailytaskmanager;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import io.github.biswaranjanmohapatra.dailytaskmanager.ReminderPlanner.Kind;
import io.github.biswaranjanmohapatra.dailytaskmanager.ReminderPlanner.Slot;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Test;

public class ReminderPlannerTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 22);
    private static final long MINUTE = 60_000;

    private static long ist(String dateTime) {
        return LocalDateTime.parse(dateTime).atZone(ReminderPlanner.ZONE).toInstant().toEpochMilli();
    }

    private static JSONObject prefs() throws JSONException {
        return new JSONObject()
            .put("daily", true)
            .put("dailyTimes", new JSONArray(List.of("09:00", "21:30")))
            .put("hourly", true)
            .put("startHour", 10)
            .put("endHour", 24)
            .put("everyHours", 1)
            .put("dsa", true)
            .put("dsaTime", "19:30");
    }

    private static JSONObject day(boolean dsa, String... pending) throws JSONException {
        JSONObject day = new JSONObject().put("total", 4).put("pending", new JSONArray(List.of(pending)));
        return day.put("dsaPending", dsa).put("dsaTitle", dsa ? "Two Sum" : null);
    }

    private static JSONObject snapshot(JSONObject today) throws JSONException {
        JSONArray dsa = new JSONArray();
        JSONArray general = new JSONArray();
        for (int i = 0; i < 60; i++) {
            dsa.put("dsa " + i);
            general.put("general " + i);
        }
        JSONObject days = new JSONObject()
            .put(DAY.minusDays(1).toString(), day(false))
            .put(DAY.toString(), today)
            .put(DAY.plusDays(1).toString(), day(true, "Tomorrow"));
        return new JSONObject()
            .put("prefs", prefs())
            .put("days", days)
            .put("messages", new JSONObject().put("dsa", dsa).put("general", general));
    }

    private static List<Slot> neededDue(JSONObject snapshot, long from, long now) {
        return ReminderPlanner.due(snapshot, from, now).stream().filter((slot) -> ReminderPlanner.isNeeded(snapshot, slot)).toList();
    }

    private static List<Kind> dueAt(JSONObject snapshot, String time) {
        long now = ist(time);
        return neededDue(snapshot, now - 5 * MINUTE, now).stream().map(Slot::kind).collect(Collectors.toList());
    }

    @Test
    public void hourlyRunsFromTenToMidnightIndiaTime() throws Exception {
        List<Slot> hourly = ReminderPlanner.slotsOn(prefs(), DAY).stream().filter((s) -> s.kind() == Kind.HOURLY).toList();
        assertEquals(15, hourly.size());
        assertEquals(Instant.parse("2026-12-22T04:30:00Z").toEpochMilli(), hourly.get(0).at());
        assertEquals(Instant.parse("2026-12-22T18:30:00Z").toEpochMilli(), hourly.get(14).at());
    }

    @Test
    public void nothingHourlyBeforeTenOrAfterMidnight() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        assertEquals(List.of(), dueAt(s, "2026-12-22T09:59"));
        assertEquals(List.of(Kind.HOURLY), dueAt(s, "2026-12-22T10:01"));
        assertEquals(List.of(Kind.HOURLY), dueAt(s, "2026-12-23T00:01"));
        assertEquals(List.of(), dueAt(s, "2026-12-23T01:01"));
    }

    @Test
    public void midnightSlotJudgesTheDayThatEnded() throws Exception {
        assertEquals(List.of(), dueAt(snapshot(day(false)), "2026-12-23T00:01"));
    }

    @Test
    public void allTasksDoneStopsEverythingUntilTomorrow() throws Exception {
        JSONObject s = snapshot(day(false));
        for (int hour = 9; hour < 24; hour++) {
            assertEquals(List.of(), dueAt(s, String.format("2026-12-22T%02d:31", hour)));
            assertEquals(List.of(), dueAt(s, String.format("2026-12-22T%02d:01", hour)));
        }
        assertEquals(ist("2026-12-23T09:00"), ReminderPlanner.next(s, ist("2026-12-22T12:00")).at());
    }

    @Test
    public void dsaDoneKeepsOnlyGeneralReminders() throws Exception {
        JSONObject s = snapshot(day(false, "Java"));
        assertEquals(List.of(), dueAt(s, "2026-12-22T19:31"));
        Slot slot = new Slot(Kind.HOURLY, DAY, ist("2026-12-22T15:00"));
        assertTrue(ReminderPlanner.isNeeded(s, slot));
        for (int i = 0; i < 200; i++) {
            assertTrue(ReminderPlanner.compose(s, slot, List.of(), new Random(i)).text().startsWith("general"));
        }
    }

    @Test
    public void switchesTurnEachReminderOff() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        s.getJSONObject("prefs").put("hourly", false);
        assertEquals(List.of(), dueAt(s, "2026-12-22T10:01"));
        assertEquals(List.of(Kind.DSA), dueAt(s, "2026-12-22T19:31"));
        s.getJSONObject("prefs").put("dsa", false).put("daily", false);
        assertNull(ReminderPlanner.next(s, ist("2026-12-22T08:00")));
    }

    @Test
    public void frequencyAndTimesFollowThePreferences() throws Exception {
        JSONObject p = prefs().put("daily", false).put("dsa", false).put("startHour", 8).put("endHour", 13).put("everyHours", 2);
        List<Long> times = ReminderPlanner.slotsOn(p, DAY).stream().map(Slot::at).toList();
        assertEquals(List.of(ist("2026-12-22T08:00"), ist("2026-12-22T10:00"), ist("2026-12-22T12:00")), times);
    }

    @Test
    public void aLongDelayShowsOneReminderNotABacklog() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        List<Slot> due = neededDue(s, ist("2026-12-22T09:30"), ist("2026-12-22T17:10"));
        assertEquals(1, due.size());
        assertEquals(ist("2026-12-22T17:00"), due.get(0).at());
        assertEquals(List.of(), neededDue(s, ist("2026-12-22T17:00"), ist("2026-12-22T17:10")));
        assertEquals("too late to show", List.of(), neededDue(s, ist("2026-12-22T16:59"), ist("2026-12-22T17:50")));
    }

    @Test
    public void nextIsTheEarliestUpcomingSlot() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        assertEquals(ist("2026-12-22T09:00"), ReminderPlanner.next(s, ist("2026-12-22T07:00")).at());
        assertEquals(ist("2026-12-22T19:30"), ReminderPlanner.next(s, ist("2026-12-22T19:00")).at());
        assertEquals(ist("2026-12-23T00:00"), ReminderPlanner.next(s, ist("2026-12-22T23:30")).at());
        assertEquals(ist("2026-12-23T09:00"), ReminderPlanner.next(s, ist("2026-12-23T00:00")).at());
    }

    @Test
    public void dailyReminderListsOnlyUnfinishedTasks() throws Exception {
        JSONObject s = snapshot(day(true, "One", "Two"));
        Slot slot = new Slot(Kind.DAILY, DAY, ist("2026-12-22T09:00"));
        ReminderPlanner.Message m = ReminderPlanner.compose(s, slot, List.of(), new Random(1));
        assertEquals("2 tasks left today", m.title());
        assertEquals("• One\n• Two", m.text());
    }

    @Test
    public void hourlyLinesDoNotRepeatSoon() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        Slot slot = new Slot(Kind.HOURLY, DAY, ist("2026-12-22T15:00"));
        List<String> recent = new ArrayList<>();
        Random random = new Random(7);
        for (int i = 0; i < 400; i++) {
            String line = ReminderPlanner.compose(s, slot, recent, random).text();
            Set<String> last = new HashSet<>(recent.subList(Math.max(0, recent.size() - 80), recent.size()));
            assertFalse(line, last.contains(line));
            recent.add(line);
        }
    }

    @Test
    public void hourlyNamesTheBestTaskToDoNow() throws Exception {
        JSONObject today = day(true, "One", "Two");
        Slot slot = new Slot(Kind.HOURLY, DAY, ist("2026-12-22T15:00"));
        assertEquals("Do this now: One", ReminderPlanner.compose(snapshot(today), slot, List.of(), new Random(1)).title());
        JSONArray picks = new JSONArray()
            .put(new JSONObject().put("title", "Two").put("path", "/tasks"))
            .put(new JSONObject().put("title", "One").put("path", "/today"));
        JSONObject s = snapshot(today.put("picks", picks));
        assertEquals("Do this now: Two", ReminderPlanner.compose(s, slot, List.of(), new Random(1)).title());
        assertEquals("/tasks", ReminderPlanner.picks(s, DAY).get(0).path());
        assertEquals(List.of(), ReminderPlanner.picks(snapshot(day(false)), DAY));
    }

    private static JSONObject pick(String title, String topic, String problem) throws JSONException {
        return new JSONObject().put("title", title).put("path", "/today").put("topic", topic).put("problem", problem);
    }

    /** A plan with DSA, React and Java work. */
    private static JSONObject topics() throws JSONException {
        JSONArray picks = new JSONArray()
            .put(pick("Merge Sorted Array", "dsa", "LeetCode 88"))
            .put(pick("Hooks", "react", null))
            .put(pick("Streams", "java", null))
            .put(pick("CF 151A", "dsa", "CF 151A"));
        JSONObject s = snapshot(day(true, "Merge Sorted Array", "Hooks", "Streams", "CF 151A").put("picks", picks));
        JSONObject messages = s.getJSONObject("messages");
        messages.put("problem", new JSONArray(List.of("{p} is waiting", "Hi from {p}")));
        messages.put("react", new JSONArray(List.of("react 1", "react 2")));
        messages.put("java", new JSONArray(List.of("java 1", "java 2")));
        messages.put("alarm", new JSONArray(List.of("Wake up!")));
        return s;
    }

    @Test
    public void everyTopicGetsItsTurnWithItsOwnJokes() throws Exception {
        JSONObject s = topics();
        String[] titles = { "Merge Sorted Array", "Hooks", "Streams", "Merge Sorted Array" };
        String[] jokes = { "LeetCode 88", "react", "java", "LeetCode 88" };
        for (int i = 0; i < titles.length; i++) {
            for (String minute : List.of("00", "30")) { // on the hour, and brought back by "Later"
                Slot slot = new Slot(Kind.HOURLY, DAY, ist("2026-12-22T" + (10 + i) + ":" + minute));
                for (int seed = 0; seed < 50; seed++) {
                    ReminderPlanner.Message m = ReminderPlanner.compose(s, slot, List.of(), new Random(seed));
                    assertEquals("Do this now: " + titles[i], m.title());
                    assertTrue(m.text(), m.text().contains(jokes[i]));
                    assertFalse(m.text(), m.text().contains("{p}"));
                }
            }
        }
    }

    @Test
    public void aNumberInTheTitleIsNotRepeatedBeforeTheJoke() throws Exception {
        ReminderPlanner.Pick cf = ReminderPlanner.picks(topics(), DAY).get(3);
        for (int seed = 0; seed < 50; seed++) {
            assertFalse(ReminderPlanner.suggest(topics(), DAY, cf, List.of(), new Random(seed)).text().startsWith("CF 151A:"));
        }
    }

    @Test
    public void aWholeDayOfOneTopicNeverRepeatsAJoke() throws Exception {
        JSONObject s = topics();
        ReminderPlanner.Pick java = ReminderPlanner.picks(s, DAY).get(2);
        List<String> recent = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            String line = ReminderPlanner.suggest(s, DAY, java, recent, new Random(i)).line();
            assertFalse(line, recent.contains(line));
            assertEquals("subject first, then general lines", i < 2, line.startsWith("java"));
            recent.add(line);
        }
    }

    @Test
    public void withoutDsaRemindersNoJokeIsAboutDsa() throws Exception {
        JSONObject s = topics();
        s.getJSONObject("prefs").put("dsa", false);
        ReminderPlanner.Pick dsa = ReminderPlanner.picks(s, DAY).get(0);
        assertTrue(ReminderPlanner.suggest(s, DAY, dsa, List.of(), new Random(1)).line().startsWith("general"));
    }

    @Test
    public void alarmRingsAtTenOnlyWhileSomethingIsUnfinished() throws Exception {
        for (JSONObject day : List.of(day(true, "One", "Two"), day(false, "Java"))) { // DSA or anything else
            JSONObject s = snapshot(day);
            s.getJSONObject("prefs").put("alarm", true).put("alarmTime", "22:00");
            assertEquals("instead of the hourly one", List.of(Kind.ALARM), dueAt(s, "2026-12-22T22:01"));
            assertEquals(List.of(Kind.HOURLY), dueAt(s, "2026-12-22T21:01"));
            assertEquals(new Slot(Kind.ALARM, DAY, ist("2026-12-22T22:00")), ReminderPlanner.next(s, ist("2026-12-22T21:45")));
        }
        JSONObject done = snapshot(day(false));
        done.getJSONObject("prefs").put("alarm", true).put("alarmTime", "22:00");
        assertEquals(List.of(), dueAt(done, "2026-12-22T22:01"));
        assertEquals("not set by an older website", List.of(Kind.HOURLY), dueAt(snapshot(day(true, "A")), "2026-12-22T22:01"));
    }

    @Test
    public void alarmListsWhatIsLeft() throws Exception {
        Slot slot = new Slot(Kind.ALARM, DAY, ist("2026-12-22T22:00"));
        ReminderPlanner.Message m = ReminderPlanner.compose(topics(), slot, List.of(), new Random(1));
        assertEquals("⏰ 4 tasks left today", m.title());
        assertEquals("• Merge Sorted Array\n• Hooks\n• Streams\n• CF 151A\nWake up!", m.text());
    }

    @Test
    public void rejectsAnUnusableAlarmTime() throws Exception {
        JSONObject bad = snapshot(day(true, "A"));
        bad.getJSONObject("prefs").put("alarm", true).put("alarmTime", "late");
        assertThrows(JSONException.class, () -> ReminderPlanner.parse(bad.toString()));
    }

    @Test
    public void laterStaysInsideTheHoursOfItsDay() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        assertEquals(ist("2026-12-22T15:30"), ReminderPlanner.later(s, DAY, ist("2026-12-22T15:30")).at());
        assertNull(ReminderPlanner.later(s, DAY, ist("2026-12-23T00:20")));
        s.getJSONObject("prefs").put("hourly", false);
        assertNull(ReminderPlanner.later(s, DAY, ist("2026-12-22T15:30")));
    }

    @Test
    public void withoutFreshDataOnlyOneReminderADayAsksToOpenTheApp() throws Exception {
        JSONObject s = snapshot(day(true, "A"));
        assertEquals(List.of(Kind.DAILY), dueAt(s, "2027-01-20T09:01"));
        assertEquals(List.of(), dueAt(s, "2027-01-20T10:01"));
        assertEquals(List.of(), dueAt(s, "2027-01-20T21:31"));
        assertNotNull(ReminderPlanner.next(s, ist("2027-01-20T10:00")));
    }

    @Test
    public void rejectsUnusableSnapshots() throws Exception {
        assertThrows(JSONException.class, () -> ReminderPlanner.parse(""));
        JSONObject bad = snapshot(day(true, "A"));
        bad.getJSONObject("prefs").put("dsaTime", "25:99");
        assertThrows(JSONException.class, () -> ReminderPlanner.parse(bad.toString()));
    }
}
