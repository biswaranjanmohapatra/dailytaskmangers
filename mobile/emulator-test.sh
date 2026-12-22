#!/usr/bin/env bash
# End-to-end checks on a running emulator (root needed to move the clock). Used by CI.
set -euo pipefail

APP=io.github.biswaranjanmohapatra.dailytaskmanager
OUT=emulator-results
mkdir -p "$OUT"

PORT=5199 HOST=127.0.0.1 node .output/server/index.mjs >"$OUT/site.log" 2>&1 &
SITE=$!
finish() {
  adb logcat -d >"$OUT/logcat.txt" 2>/dev/null || true
  kill "$SITE" 2>/dev/null || true
}
trap finish EXIT

pass() { echo "PASS: $1" | tee -a "$OUT/summary.txt"; }
# What the phone knows about our reminders; printed when a check fails.
state() {
  echo "--- screen: $(adb shell dumpsys window | grep -E "mCurrentFocus" | tr -s ' ')"
  adb shell uiautomator dump /sdcard/ui.xml || true
  adb shell cat /sdcard/ui.xml | grep -oE '(text|content-desc)="[^"]+"[^>]*bounds="[^"]+"' | sed -E 's/" .*bounds=/" /' | head -40 || true
  echo "--- phone clock: $(adb shell TZ=Asia/Kolkata date)"
  echo "--- alarms"
  adb shell dumpsys alarm | grep -A 8 "$APP" | head -60 || true
  echo "--- notifications"
  adb shell dumpsys notification --noredact | grep "NotificationRecord(" | head -10 || true
  echo "--- stored reminders"
  adb shell cat "/data/data/$APP/shared_prefs/reminders.xml" | cut -c1-900 || true
  echo "--- log"
  adb logcat -d | grep -iE "$APP|Reminders|AlarmManager|AndroidRuntime" | tail -40 | cut -c1-300 || true
}
fail() {
  echo "FAIL: $1" | tee -a "$OUT/summary.txt"
  state || true
  adb exec-out screencap -p >"$OUT/failure.png" || true
  exit 1
}
# until_true <seconds> <command...>
until_true() {
  local end=$((SECONDS + $1))
  shift
  until "$@"; do
    ((SECONDS < end)) || return 1
    sleep 3
  done
}
# These read all input (no grep -q): an early exit would fail the pipe and hide a match.
on_screen() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb shell cat /sdcard/ui.xml | grep -i "$1" >/dev/null; }
# Taps the element whose text was just found by on_screen.
tap_text() {
  local x y
  read -r x y < <(adb shell cat /sdcard/ui.xml | python3 -c '
import re, sys
found = re.search(re.escape(sys.argv[1]) + r"[^>]*?bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", sys.stdin.read(), re.I)
x1, y1, x2, y2 = map(int, found.groups())
print((x1 + x2) // 2, (y1 + y2) // 2)' "$1")
  adb shell input tap "$x" "$y"
}
closed() { adb shell am kill "$APP"; [ -z "$(adb shell pidof "$APP" || true)" ]; }
notified() { adb shell dumpsys notification --noredact | grep "pkg=$APP .*id=$1 " >/dev/null; }
# Pending alarms of the app's receiver. The dump also lists past alarms, which must not count.
alarms() {
  adb shell dumpsys alarm | python3 -c '
import re, sys
app, dump = sys.argv[1], sys.stdin.read()
print(len(re.findall(r"#\d+: Alarm\{[^}]*" + re.escape(app) + r"\}\s+tag=\*walarm\*:" + re.escape(app) + r"/\.ReminderReceiver", dump)))' "$APP"
}
# Minutes by which Android may delay the most punctual pending alarm.
window() {
  adb shell dumpsys alarm | python3 -c '
import re, sys
app, dump = sys.argv[1], sys.stdin.read()
found = re.findall(r"#\d+: Alarm\{[^}]*" + re.escape(app) + r"\}\s+tag=[^\n]*ReminderReceiver\s+type=[^\n]*?window=\+?(\S+)", dump)
def minutes(t):
    n = {u: int(v) for v, u in re.findall(r"(\d+)(ms|[dhms])", t)}
    return n.get("d", 0) * 1440 + n.get("h", 0) * 60 + n.get("m", 0)
print(min(map(minutes, found), default=9999))' "$APP"
}
exact_access() { adb shell cmd appops set "$APP" SCHEDULE_EXACT_ALARM "$1"; sleep 3; }
alarm_set() { [ "$(alarms)" -ge 1 ]; }
plan_stored() { adb shell cat "/data/data/$APP/shared_prefs/reminders.xml" 2>/dev/null | grep "pending&quot;:\[&quot;" >/dev/null; }
# logged <text>: the app logged this since the last clear_log.
logged() { adb logcat -d -s Reminders | grep -- "$1" >/dev/null; }
clear_log() { adb logcat -c; adb logcat -c -b main; }
# Plans a reminder for each of the next minutes through the production scheduler (debug build only).
minute_plan() { adb shell am broadcast -n "$APP/.MinuteReminderReceiver" --ei minutes "$1" --ez pending "$2" >/dev/null; }
# Moves the clock to a time of today in India; the system then re-plans the app's alarm.
set_india_time() {
  adb shell "date @$(TZ=Asia/Kolkata date -d "$(TZ=Asia/Kolkata date +%Y-%m-%d) $1" +%s)" >/dev/null
  sleep 5
}
close_app() {
  adb shell input keyevent KEYCODE_HOME
  sleep 3
  until_true 60 closed || fail "app could not be closed"
}
launch() { adb shell am start -W -n "$APP/.MainActivity" >/dev/null; }
ready() { [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; }

until_true 60 curl -sf -o /dev/null http://127.0.0.1:5199/today || fail "local website did not start"
adb root >/dev/null && adb wait-for-device
adb reverse tcp:5199 tcp:5199
# On a slow emulator "app isn't responding" dialogs of other apps would cover the screen.
adb shell settings put global hide_error_dialogs 1

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
pass "APK installs"

adb shell am instrument -w -r "$APP.test/androidx.test.runner.AndroidJUnitRunner" | tee "$OUT/instrumentation.txt"
grep -q "^OK (" "$OUT/instrumentation.txt" || fail "instrumented tests"
grep -q "INSTRUMENTATION_STATUS_CODE: -[34]" "$OUT/instrumentation.txt" && fail "a test was skipped"
pass "instrumented tests: plan, tasks, streak, reminders, back button, no duplicates, sign-out"

# Fresh plan with open tasks, then the app is closed.
adb shell pm clear "$APP" >/dev/null
adb shell pm grant "$APP" android.permission.POST_NOTIFICATIONS
adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER "$APP" | grep MainActivity >/dev/null || fail "launcher icon"
pass "app has a launcher entry"
launch
until_true 90 on_screen "Start my 180-day roadmap" || fail "first screen"
adb exec-out screencap -p >"$OUT/1-first-screen.png"
# The button is visible before the page reacts to it, so tap again while it is still there.
make_plan() {
  plan_stored && return
  on_screen "Start my 180-day roadmap" && tap_text "Start my 180-day roadmap"
  sleep 3
  plan_stored
}
until_true 120 make_plan || fail "the plan did not reach the reminder scheduler"
alarm_set || fail "reminder alarm after making a plan"
adb exec-out screencap -p >"$OUT/2-today.png"
pass "making a plan schedules a reminder"
[ "$(alarms)" = 2 ] || fail "expected the punctual and the Doze alarm, found $(alarms)"
launch && sleep 5 && launch && sleep 5
[ "$(alarms)" = 2 ] || fail "reopening the app changed the number of alarms to $(alarms)"
pass "reopening the app adds no alarms"
(($(window) <= 10)) || fail "without exact access Android may delay by $(window) minutes"
exact_access allow
[ "$(alarms)" = 2 ] && [ "$(window)" = 0 ] || fail "exact access: $(alarms) alarms, window $(window) minutes"
exact_access deny
alarm_set || fail "withdrawing exact access left no alarm"
launch && sleep 5
[ "$(alarms)" = 2 ] || fail "$(alarms) alarms after withdrawing exact access"
pass "alarms: at most 10 minutes late by default, exact when allowed"

# With REAL_HOUR=1: no clock changes and no shortcuts, just wait for the next full hour.
if [ "${REAL_HOUR:-}" = 1 ]; then
  NOW=$((10#$(TZ=Asia/Kolkata date +%H)))
  ((NOW >= 9 && NOW <= 23)) || fail "start this between 9 AM and midnight India time"
  close_app
  adb shell dumpsys battery unplug
  adb shell input keyevent KEYCODE_SLEEP
  clear_log
  echo "=== state before the real hour" && state
  until_true 4500 logged "shown HOURLY" || fail "real hourly reminder"
  notified 2 || fail "the real hourly reminder is not in the notification list"
  state
  adb logcat -d -s Reminders
  pass "real hourly reminder: app closed, screen off, clock untouched"
  exit 0
fi

# Accelerated: a reminder every minute, same scheduling and delivery code as the hourly one.
clear_log
minute_plan 2 true
until_true 170 logged "shown DAILY" || fail "one-minute reminder with the app open"
notified 1 || fail "the shown reminder is not in the notification list"
pass "1-minute reminder arrives with the app in the foreground"

adb shell input keyevent KEYCODE_HOME
clear_log
minute_plan 2 true
until_true 170 logged "shown DAILY" || fail "one-minute reminder in the background"
pass "1-minute reminder arrives with the app in the background"

minute_plan 4 true
close_app
clear_log
until_true 170 logged "shown DAILY" || fail "one-minute reminder with the app closed"
logged "run reason=alarm" || fail "the reminder did not come from the alarm"
pass "1-minute reminder arrives with the app closed"

adb shell dumpsys battery unplug
minute_plan 4 true
close_app
adb shell input keyevent KEYCODE_SLEEP
adb shell dumpsys deviceidle force-idle | grep -i "forced in to deep idle" || fail "could not enter Doze"
clear_log
until_true 230 logged "shown DAILY" || fail "one-minute reminder in Doze"
adb shell dumpsys deviceidle unforce >/dev/null
adb shell dumpsys battery reset
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
pass "1-minute reminder arrives in Doze (screen off, unplugged, app closed)"

# Finishing the tasks cancels what was planned and removes what is visible.
minute_plan 2 true
minute_plan 2 false
[ "$(alarms)" = 0 ] || fail "alarm left after all tasks were completed"
notified 1 && fail "notification left after all tasks were completed"
pass "completing the tasks cancels the alarm and the visible reminder"

adb shell pm revoke "$APP" android.permission.POST_NOTIFICATIONS
clear_log
minute_plan 2 true
until_true 170 logged "not shown: notification permission denied" || fail "handling of a denied permission"
notified 1 && fail "notification shown without permission"
adb shell pm grant "$APP" android.permission.POST_NOTIFICATIONS
pass "without permission nothing is shown and nothing breaks"

# The real hourly reminder of the real plan. Only the clock moves: one minute to the full hour, app closed.
# Hours far from the present one, so that a reminder of the real time cannot be mistaken for them.
NOW=$((10#$(TZ=Asia/Kolkata date +%H)))
H=10
if ((NOW >= 9 && NOW <= 18)); then H=20; fi
adb shell settings put global auto_time 0
launch
until_true 60 on_screen "Menu" || fail "reopening the app"
adb shell am broadcast -n "$APP/.MinuteReminderReceiver" --ei minutes 0 --ez pending false >/dev/null
adb shell am force-stop "$APP" # a fresh start sends the real plan again
launch
until_true 60 plan_stored || fail "the real plan did not come back"
close_app
clear_log
set_india_time "$((H - 1)):59:00"
notified 2 && fail "hourly reminder came before the hour"
echo "=== state before the hourly reminder" && state
until_true 900 logged "shown HOURLY" || fail "hourly reminder with the app closed"
notified 2 || fail "the hourly reminder is not in the notification list"
logged "run reason=alarm" || fail "the hourly reminder did not come from the alarm"
adb logcat -d -s Reminders | tail -8
adb shell cmd statusbar expand-notifications && sleep 3
adb exec-out screencap -p >"$OUT/3-notification.png"
adb shell cmd statusbar collapse
pass "$H:00 hourly reminder arrives with the app closed"
clear_log
close_app
set_india_time "$H:59:00"
until_true 900 logged "shown HOURLY" || fail "next hourly reminder"
[ "$(adb logcat -d -s Reminders | grep -c "shown HOURLY")" = 1 ] || fail "hourly reminder shown twice"
pass "$((H + 1)):00 hourly reminder follows, once, with the app still closed"

adb reboot
sleep 10
adb wait-for-device
until_true 240 ready || fail "emulator did not reboot"
adb root >/dev/null && adb wait-for-device
until_true 180 alarm_set || fail "reminder alarm after reboot"
adb shell settings put global auto_time 0
close_app
clear_log
set_india_time "$((H + 1)):59:00"
until_true 900 logged "shown HOURLY" || fail "hourly reminder after a reboot"
pass "hourly reminder arrives after a reboot, without opening the app"

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
until_true 60 alarm_set || fail "reminder alarm after an app update"
close_app
clear_log
set_india_time "$((H + 2)):59:00"
until_true 900 logged "shown HOURLY" || fail "hourly reminder after an app update"
pass "hourly reminder arrives after an app update, without opening the app"

# Without a connection the app explains itself, and recovers on its own button.
adb shell input keyevent 82 || true
adb shell am force-stop "$APP"
adb reverse --remove-all
launch
until_true 60 on_screen "Try again" || fail "offline screen"
adb exec-out screencap -p >"$OUT/4-offline.png"
adb reverse tcp:5199 tcp:5199
tap_text "Try again"
until_true 90 on_screen "Menu" || fail "recovery after being offline"
adb exec-out screencap -p >"$OUT/5-back-online.png"
pass "offline screen appears and recovers"
