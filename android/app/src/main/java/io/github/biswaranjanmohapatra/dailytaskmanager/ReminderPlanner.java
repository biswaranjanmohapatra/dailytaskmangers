package io.github.biswaranjanmohapatra.dailytaskmanager;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Decides when a reminder is due and what it says. Pure logic without Android classes, so every
 * rule is unit-tested. The snapshot comes from the website (src/lib/reminder-snapshot.ts).
 */
final class ReminderPlanner {

    static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private static final long MINUTE = 60_000L;
    /** Search window for the next reminder; longer than the 14 days a snapshot covers. */
    private static final int LOOKAHEAD_DAYS = 16;
    private static final int MAX_TITLES = 6;

    enum Kind {
        DAILY(180),
        HOURLY(45),
        DSA(180);

        /** A reminder that Android delays longer than this is skipped instead of shown late. */
        final long graceMs;

        Kind(int graceMinutes) {
            graceMs = graceMinutes * MINUTE;
        }
    }

    /** One planned reminder. The 12 AM slot belongs to the day that just ended. */
    record Slot(Kind kind, LocalDate day, long at) {
        String key() {
            return kind + "@" + at;
        }
    }

    record Message(String title, String text) {}

    /** A task to do now and the page of the website that has it. */
    record Pick(String title, String path) {}

    private ReminderPlanner() {}

    /** Every slot the preferences define for a day, whatever the state of its tasks. */
    static List<Slot> slotsOn(JSONObject prefs, LocalDate day) {
        List<Slot> slots = new ArrayList<>();
        if (prefs.optBoolean("daily")) {
            JSONArray times = prefs.optJSONArray("dailyTimes");
            for (int i = 0; times != null && i < times.length(); i++) {
                slots.add(new Slot(Kind.DAILY, day, at(day, times.optString(i))));
            }
        }
        if (prefs.optBoolean("dsa")) {
            slots.add(new Slot(Kind.DSA, day, at(day, prefs.optString("dsaTime"))));
        }
        if (prefs.optBoolean("hourly")) {
            int step = Math.max(1, prefs.optInt("everyHours", 1));
            int end = Math.min(24, prefs.optInt("endHour", 24));
            for (int hour = Math.max(0, prefs.optInt("startHour", 10)); hour <= end; hour += step) {
                long at = day.atStartOfDay(ZONE).plusHours(hour).toInstant().toEpochMilli();
                slots.add(new Slot(Kind.HOURLY, day, at));
            }
        }
        slots.sort(Comparator.comparingLong(Slot::at));
        return slots;
    }

    private static long at(LocalDate day, String time) {
        return day.atTime(LocalTime.parse(time)).atZone(ZONE).toInstant().toEpochMilli();
    }

    /** False when the slot has nothing unfinished to talk about. */
    static boolean isNeeded(JSONObject snapshot, Slot slot) {
        JSONObject day = dayOf(snapshot, slot.day());
        if (day == null) {
            // The app was not opened for two weeks: only the first daily reminder asks to open it.
            return slot.kind() == Kind.DAILY && slot.equals(firstDaily(snapshot, slot.day()));
        }
        if (slot.kind() == Kind.DSA) {
            return day.optBoolean("dsaPending");
        }
        JSONArray pending = day.optJSONArray("pending");
        return pending != null && pending.length() > 0;
    }

    /** What to do now, best first; ordered by the website. Empty when the day is done or unknown. */
    static List<Pick> picks(JSONObject snapshot, LocalDate date) {
        List<Pick> picks = new ArrayList<>();
        JSONObject day = dayOf(snapshot, date);
        JSONArray best = day == null ? null : day.optJSONArray("picks");
        for (int i = 0; best != null && i < best.length(); i++) {
            JSONObject pick = best.optJSONObject(i);
            if (pick != null && !pick.optString("title").isEmpty()) {
                picks.add(new Pick(pick.optString("title"), pick.optString("path", "/today")));
            }
        }
        JSONArray pending = day == null ? null : day.optJSONArray("pending");
        if (picks.isEmpty()) { // a plan stored before the website sent picks
            for (int i = 0; pending != null && i < pending.length(); i++) {
                picks.add(new Pick(pending.optString(i), "/today"));
            }
        }
        return picks;
    }

    static String pickTitle(Pick pick) {
        return "Do this now: " + pick.title();
    }

    /** The hourly reminder "Later" asks for, or null when the reminders of that day end before it. */
    static Slot later(JSONObject snapshot, LocalDate day, long at) {
        long end = 0;
        for (Slot slot : slotsOn(prefs(snapshot), day)) {
            if (slot.kind() == Kind.HOURLY) {
                end = Math.max(end, slot.at());
            }
        }
        return at <= end ? new Slot(Kind.HOURLY, day, at) : null;
    }

    private static Slot firstDaily(JSONObject snapshot, LocalDate day) {
        for (Slot slot : slotsOn(prefs(snapshot), day)) {
            if (slot.kind() == Kind.DAILY) {
                return slot;
            }
        }
        return null;
    }

    /** The next reminder worth waking up for, or null when everything is off. */
    static Slot next(JSONObject snapshot, long now) {
        LocalDate day = dayAt(now).minusDays(1);
        Slot best = null;
        for (int i = 0; i < LOOKAHEAD_DAYS; i++, day = day.plusDays(1)) {
            for (Slot slot : slotsOn(prefs(snapshot), day)) {
                boolean earlier = best == null || slot.at() < best.at();
                if (slot.at() > now && earlier && isNeeded(snapshot, slot)) {
                    best = slot;
                }
            }
            // The following day can only start after this one's midnight slot.
            if (best != null && best.day().isBefore(day)) {
                break;
            }
        }
        return best;
    }

    /**
     * Slots that came due in (from, now]: at most the latest one of each kind. Whether one still
     * has something to say is {@link #isNeeded}.
     */
    static List<Slot> due(JSONObject snapshot, long from, long now) {
        Map<Kind, Slot> latest = new EnumMap<>(Kind.class);
        LocalDate today = dayAt(now);
        for (LocalDate day : List.of(today.minusDays(1), today)) {
            for (Slot slot : slotsOn(prefs(snapshot), day)) {
                boolean inWindow = slot.at() > from && slot.at() <= now;
                if (inWindow && now - slot.at() <= slot.kind().graceMs) {
                    latest.put(slot.kind(), slot);
                }
            }
        }
        return new ArrayList<>(latest.values());
    }

    /** @param recent hourly lines already used, oldest first; those are avoided */
    static Message compose(JSONObject snapshot, Slot slot, List<String> recent, Random random) {
        JSONObject day = dayOf(snapshot, slot.day());
        if (day == null) {
            return new Message("Your plan is waiting", "Open DailyTaskManager to load today's tasks.");
        }
        JSONArray pending = day.optJSONArray("pending");
        switch (slot.kind()) {
            case DAILY: {
                int count = pending.length();
                StringBuilder text = new StringBuilder();
                for (int i = 0; i < Math.min(count, MAX_TITLES); i++) {
                    text.append(i == 0 ? "" : "\n").append("• ").append(pending.optString(i));
                }
                if (count > MAX_TITLES) {
                    text.append("\n+ ").append(count - MAX_TITLES).append(" more");
                }
                return new Message(count == 1 ? "1 task left today" : count + " tasks left today", text.toString());
            }
            case DSA: {
                String title = day.optString("dsaTitle");
                return new Message("DSA is still pending", title.isEmpty() ? "Finish today's DSA target." : title);
            }
            default: {
                boolean dsa = day.optBoolean("dsaPending") && prefs(snapshot).optBoolean("dsa");
                return new Message(pickTitle(picks(snapshot, slot.day()).get(0)), pick(pool(snapshot, dsa), recent, random));
            }
        }
    }

    private static List<String> pool(JSONObject snapshot, boolean dsa) {
        List<String> pool = new ArrayList<>();
        JSONObject messages = snapshot.optJSONObject("messages");
        for (String key : dsa ? List.of("dsa", "general") : List.of("general")) {
            JSONArray lines = messages == null ? null : messages.optJSONArray(key);
            for (int i = 0; lines != null && i < lines.length(); i++) {
                pool.add(lines.optString(i));
            }
        }
        if (pool.isEmpty()) {
            pool.add("Aaj ke tasks baaki hain. Chal, ek nipta de!");
        }
        return pool;
    }

    /** A line comes back only after two thirds of the list has been used. */
    private static String pick(List<String> pool, List<String> recent, Random random) {
        int avoid = Math.min(recent.size(), pool.size() * 2 / 3);
        List<String> fresh = new ArrayList<>(pool);
        fresh.removeAll(recent.subList(recent.size() - avoid, recent.size()));
        return fresh.get(random.nextInt(fresh.size()));
    }

    static LocalDate dayAt(long ms) {
        return Instant.ofEpochMilli(ms).atZone(ZONE).toLocalDate();
    }

    private static JSONObject prefs(JSONObject snapshot) {
        JSONObject prefs = snapshot.optJSONObject("prefs");
        return prefs == null ? new JSONObject() : prefs;
    }

    private static JSONObject dayOf(JSONObject snapshot, LocalDate day) {
        JSONObject days = snapshot.optJSONObject("days");
        return days == null ? null : days.optJSONObject(day.toString());
    }

    /** Rejects a snapshot that could not be scheduled, before it replaces a good one. */
    static JSONObject parse(String json) throws JSONException {
        JSONObject snapshot = new JSONObject(json);
        snapshot.getJSONObject("days");
        try {
            slotsOn(snapshot.getJSONObject("prefs"), LocalDate.ofEpochDay(0));
        } catch (java.time.DateTimeException e) {
            throw new JSONException("Invalid reminder time: " + e.getMessage());
        }
        return snapshot;
    }
}
