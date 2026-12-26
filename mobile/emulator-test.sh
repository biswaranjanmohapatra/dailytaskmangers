#!/usr/bin/env bash
# End-to-end checks on a running emulator (root needed to move the clock). Used by CI.
# MODE: minutes (default, a reminder every minute), hours (real plan, clock moved, restart, update,
# offline), real-hour (two full hours, clock untouched), account (sign-in and sync) or real-account
# (the same through the website's own Supabase project, as a test user).
set -euo pipefail

APP=io.github.biswaranjanmohapatra.dailytaskmanager
OUT=emulator-results
MODE=${MODE:-minutes}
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
  echo "--- what Android did with the app"
  adb logcat -d -b events | grep -E "am_|wm_" | grep "$APP" | tail -40 | cut -c1-260 || true
  echo "--- crashes"
  adb logcat -d -b crash | tail -40 | cut -c1-260 || true
  echo "--- log"
  adb logcat -d | grep -iE "$APP|Reminders|Capacitor|ActivityTaskManager|lowmemorykiller" | grep -v "AppsFilter" | tail -50 | cut -c1-300 || true
}
fail() {
  echo "FAIL: $1" | tee -a "$OUT/summary.txt"
  [ "$MODE" != real-account ] || exit 1 # anyone can read the log; the screen may show the account
  show_screen "at the failure" || true
  state || true
  adb exec-out screencap -p >"$OUT/failure.png" || true
  exit 1
}
# show_screen <what>: a small screenshot in the log, as text (base64 of a PNG).
show_screen() {
  echo "SCREENSHOT $1: $(adb exec-out screencap | python3 -c '
import base64, struct, sys, zlib
raw = sys.stdin.buffer.read()
w, h = struct.unpack("<II", raw[:8])
px, n = raw[len(raw) - w * h * 4:], 4
rows = b"".join(b"\0" + b"".join(px[(y * w + x) * 4:(y * w + x) * 4 + 3] for x in range(0, w - n + 1, n)) for y in range(0, h - n + 1, n))
def part(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
head = struct.pack(">IIBBBBB", w // n, h // n, 8, 2, 0, 0, 0)
print(base64.b64encode(b"\x89PNG\r\n\x1a\n" + part(b"IHDR", head) + part(b"IDAT", zlib.compress(rows, 9)) + part(b"IEND", b"")).decode())')" || true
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
# find_text <text>: centre of the first element with this text that is really visible. The dump also
# lists parts of the page that are scrolled out of view; those have no size.
find_text() {
  adb shell rm -f /sdcard/ui.xml
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/ui.xml 2>/dev/null | python3 -c '
import re, sys
for node in re.findall(r"<node [^>]*>", sys.stdin.read()):
    text = " ".join(re.findall(r"(?:text|content-desc)=\"([^\"]*)\"", node))
    x1, y1, x2, y2 = map(int, re.search(r"bounds=\"\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]", node).groups())
    if sys.argv[1].lower() in text.lower() and x2 - x1 > 20 and y2 - y1 > 20:
        print((x1 + x2) // 2, (y1 + y2) // 2)
        sys.exit()
sys.exit(1)' "$1"
}
# The emulator's own apps (launcher, System UI) sometimes hang after its start, and Android's dialog
# about it covers the screen: choose "Wait". If our app hangs, that is a failure.
answer_dialogs() {
  local windows
  windows=$(adb shell dumpsys window windows | grep -o "Application Not Responding: [A-Za-z0-9_.]*" || true)
  [ -n "$windows" ] || return 0
  if grep "$APP" <<<"$windows" >/dev/null; then
    fail "the app stopped responding"
  fi
  echo "    note: $(sort -u <<<"$windows" | tr '\n' ' ')"
  tap_text "Wait" || true
  sleep 2
}
on_screen() {
  answer_dialogs
  find_text "$1" >/dev/null
}
tap_text() {
  local x y
  read -r x y < <(find_text "$1") && adb shell input tap "$x" "$y"
}
scroll_down() { adb shell input swipe 540 1700 540 700 400; sleep 1; }
# The hourly notification's own title, visible on the screen.
title_on_screen() {
  local title
  title=$(adb shell dumpsys notification --noredact | python3 -c '
import re, sys
found = re.search(r"NotificationRecord\([^\n]*pkg=" + re.escape(sys.argv[1]) + r" [^\n]*id=2 .*?android\.title=String \((.*?)\)\n", sys.stdin.read(), re.S)
print(re.findall(r"[A-Za-z0-9 ,]+", found.group(1))[0].strip())' "$APP")
  echo "    title: $title"
  on_screen "$title"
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
clear_log() { healthy; adb logcat -c; adb logcat -c -b main -b events; }
events() { adb logcat -d -b events; }
# A hang or crash of our app may show no dialog, so it is looked up in Android's records.
healthy() {
  if events | grep -E "(am_anr|am_crash).*$APP"; then fail "the app hung or crashed"; fi
}
# before_delivery <KIND> [alarms, normally 2]: what must be true before a wait. The log starts empty, so everything
# checked afterwards happened during the wait.
before_delivery() {
  plan_stored || fail "$1: no reminder data is stored"
  [ "$(alarms)" = "${2:-2}" ] || fail "$1: $(alarms) pending alarms instead of ${2:-2}"
  echo "    stored plan, ${2:-2} pending alarm(s), phone clock $(adb shell TZ=Asia/Kolkata date +%H:%M:%S)"
}
# delivered <KIND> <id> <seconds> <description>: waits, then checks the whole chain. The last two
# checks use Android's own records, not the app's log.
delivered() {
  until_true "$3" logged "shown $1" || fail "$4: not delivered"
  sleep 3
  logged "run reason=alarm" || fail "$4: it did not come from the alarm"
  logged "scheduled " || fail "$4: no next alarm was planned"
  [ "$(alarms)" = 2 ] || fail "$4: $(alarms) pending alarms afterwards"
  [ -z "$(adb logcat -d -s Reminders | grep -o "shown [A-Z]*@[0-9]*" | sort | uniq -d)" ] || fail "$4: shown twice"
  [ "$(adb shell dumpsys notification --noredact | grep -c "NotificationRecord(.*pkg=$APP .*id=$2 ")" = 1 ] || fail "$4: not exactly one notification in Android's list"
  events | grep "notification_enqueue.*$APP" >/dev/null || fail "$4: Android did not record the notification"
  adb logcat -d -s Reminders | grep -E "shown $1" | tail -1 | sed 's/^/    /'
  events | grep "notification_enqueue.*$APP" | tail -1 | cut -c1-170 | sed 's/^/    /'
  healthy
  pass "$4"
}
# The app must be started by Android for the alarm, not still be running.
started_for_alarm() {
  events | grep "am_proc_start.*$APP.*ReminderReceiver" | tail -1 | cut -c1-200 | sed 's/^/    /'
  events | grep "am_proc_start.*$APP.*ReminderReceiver" >/dev/null || fail "$1: the app was not started for the alarm"
}
# Swipes the app's card out of the recent apps, as a person would.
swipe_away() {
  local x y try
  for try in 1 2 3; do
    adb shell input keyevent KEYCODE_HOME && sleep 3
    adb shell input keyevent KEYCODE_APP_SWITCH && sleep 5
    show_screen "recent apps, try $try"
    adb shell uiautomator dump /sdcard/recents.xml 2>&1 | cut -c1-120 || true
    adb shell cat /sdcard/recents.xml 2>/dev/null | grep -oE '(text|content-desc)="[^"]+"[^>]*bounds="[^"]+"' |
      sed -E 's/" .*bounds=/" /' | head -12 || true
    # The card of the last used app fills the middle of the screen.
    read -r x y < <(find_text "DailyTaskManager") || { x=540; y=1100; }
    ((y > 700 && y < 1600)) || y=1100
    adb shell input swipe "$x" "$y" "$x" 100 $((try * 150))
    sleep 3
    show_screen "after swipe $try"
    adb shell input keyevent KEYCODE_HOME && sleep 2
    in_recents || return 0
    echo "    note: swipe $try from $x,$y did not remove the app"
  done
  # What the recent-apps screen itself calls for a swiped card: ActivityTaskManager.removeTask().
  try=$(adb shell dumpsys activity recents | grep -E "Recent #[0-9]+:.*$APP" | grep -oE "#[0-9]+ type" | grep -oE "[0-9]+" | head -1)
  echo "    note: removing task $try through Android's own call instead of a swipe"
  adb shell am stack remove "$try"
  sleep 2
  ! in_recents
}
in_recents() { adb shell dumpsys activity recents | grep -E "Recent #[0-9]+:.*$APP" >/dev/null; }
# Plans a reminder for each of the next minutes through the production scheduler (debug build only).
minute_plan() { adb shell am broadcast -n "$APP/.MinuteReminderReceiver" --ei minutes "$1" --ez pending "$2" >/dev/null; }
# Moves the clock to a time of today in India; the system then re-plans the app's alarm.
set_india_time() {
  adb shell "date @$(TZ=Asia/Kolkata date -d "$(TZ=Asia/Kolkata date +%Y-%m-%d) $1" +%s)" >/dev/null
  until_true 30 logged "scheduled " || fail "the new time did not reach the scheduler"
}
close_app() {
  adb shell input keyevent KEYCODE_HOME
  sleep 3
  until_true 60 closed || fail "app could not be closed"
}
launch() { adb shell am start -W -n "$APP/.MainActivity" | grep -E "Status|LaunchState|Error|Warning" | tr '\n' ' ' && echo; }
# The connection can drop while the emulator is still settling after its start.
rooted() {
  [ "$(timeout 20 adb shell id -u 2>/dev/null | tr -d '\r')" = 0 ] && return
  timeout 20 adb root >/dev/null 2>&1 || true
  timeout 20 adb wait-for-device || true
  return 1
}
ready() { [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; }

until_true 60 curl -sf -o /dev/null http://127.0.0.1:5199/today || fail "local website did not start"
until_true 120 rooted || fail "no root access to the emulator"
adb reverse tcp:5199 tcp:5199
# On a slow emulator "app isn't responding" dialogs of other apps would cover the screen.
# This setting does not stop all of them: answer_dialogs, and WebAppTest itself, press "Wait".
adb shell settings put global hide_error_dialogs 1

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
pass "APK installs"

if [[ "$MODE" = *account ]]; then
  adb reverse tcp:24321 tcp:24321
  node mobile/account-test.mjs || fail "account test"
  healthy
  pass "sign-in and synchronization between the app and the website"
  exit 0
fi

if [ "$MODE" = minutes ]; then
adb shell am instrument -w -r "$APP.test/androidx.test.runner.AndroidJUnitRunner" | tee "$OUT/instrumentation.txt"
grep -q "^OK (" "$OUT/instrumentation.txt" || fail "instrumented tests"
grep -q "INSTRUMENTATION_STATUS_CODE: -[34]" "$OUT/instrumentation.txt" && fail "a test was skipped"
pass "instrumented tests: plan, tasks, streak, reminders, back button, no duplicates, sign-out"
fi

# Fresh plan with open tasks, then the app is closed.
adb shell pm clear "$APP" >/dev/null
adb shell pm grant "$APP" android.permission.POST_NOTIFICATIONS
adb shell cmd package resolve-activity --brief -c android.intent.category.LAUNCHER "$APP" | grep MainActivity >/dev/null || fail "launcher icon"
pass "app has a launcher entry"
# Google Play services restarts itself soon after the emulator's start, and Android then closes the
# apps connected to its font provider, which the web view of any app can be. Only for that recorded reason is the app opened again.
first_screen() {
  on_screen "Plan your 180-day" && return
  if events | grep "am_kill.*$APP.*in dying proc com.google.android.gms" | cut -c1-260; then
    echo "    note: closed by a restart of Google Play services; opening the app again"
    clear_log
    launch
  fi
  return 1
}
clear_log
launch
until_true 120 first_screen || fail "first screen"
adb exec-out screencap -p >"$OUT/1-first-screen.png"
# As a person would: scroll to the button, tap it. It may be drawn before the page reacts to it.
make_plan() {
  plan_stored && return
  answer_dialogs
  tap_text "Start my 180-day roadmap" && sleep 3 && plan_stored && return
  # Not on the screen yet, or only its edge is, where Android's navigation bar swallows the tap.
  scroll_down
  return 1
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

# MODE=real-hour: no clock changes and no shortcuts, just wait for the next two full hours.
if [ "$MODE" = real-hour ]; then
  NOW=$((10#$(TZ=Asia/Kolkata date +%H)))
  ((NOW >= 9 && NOW <= 22)) || fail "start this between 9 AM and 11 PM India time"
  close_app
  adb shell dumpsys battery unplug
  adb shell input keyevent KEYCODE_SLEEP
  for turn in first second; do
    clear_log
    before_delivery HOURLY
    [ $turn = second ] || state
    delivered HOURLY 2 4500 "$turn real hourly reminder: app closed, screen off, clock untouched"
    [ $turn = second ] || started_for_alarm "$turn real hour"
    adb logcat -d -s Reminders
  done
  adb shell input keyevent KEYCODE_WAKEUP
  adb shell cmd statusbar expand-notifications && sleep 3
  state
  exit 0
fi

if [ "$MODE" = minutes ]; then
# At midnight in India the open website rightly replaces the test plan with the new day's, so start after it.
LEFT=$((86400 - ($(date +%s) + 19800) % 86400))
if ((LEFT < 1500)); then
  echo "    note: waiting $LEFT s for the new day in India"
  sleep $((LEFT + 60))
fi

# Accelerated: a reminder every minute, same scheduling and delivery code as the hourly one.
minute_plan 6 true
clear_log
before_delivery DAILY
delivered DAILY 1 170 "1-minute reminder, app open"

adb shell input keyevent KEYCODE_HOME
minute_plan 6 true
clear_log
before_delivery DAILY
delivered DAILY 1 170 "1-minute reminder, app in the background"

launch && sleep 4
minute_plan 8 true
in_recents || fail "the app is missing from recent apps before the swipe"
swipe_away || fail "the app could not be swiped away"
in_recents && fail "the app is still in recent apps after the swipe"
until_true 60 closed || fail "app could not be closed"
clear_log
before_delivery DAILY
delivered DAILY 1 170 "1-minute reminder, app removed from recent apps and not running"
started_for_alarm "removed from recent apps"

# Locked with a PIN, screen off.
adb shell locksettings set-pin 1234
minute_plan 8 true
close_app
adb shell input keyevent KEYCODE_SLEEP
locked() { adb shell dumpsys trust | grep "deviceLocked=1" >/dev/null; }
until_true 40 locked || fail "the phone is not locked"
clear_log
before_delivery DAILY
delivered DAILY 1 170 "1-minute reminder, phone locked with a PIN, app closed"
locked || fail "the phone was unlocked during the test"
adb shell locksettings clear --old 1234
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard

adb shell dumpsys battery unplug
minute_plan 8 true
close_app
adb shell input keyevent KEYCODE_SLEEP
adb shell dumpsys deviceidle force-idle | grep -i "forced in to deep idle" || fail "could not enter Doze"
clear_log
before_delivery DAILY
delivered DAILY 1 230 "1-minute reminder, deep sleep (Doze), app closed"
adb shell dumpsys deviceidle get deep | grep -i idle || fail "the phone left Doze during the test"
adb shell dumpsys deviceidle unforce >/dev/null
adb shell dumpsys battery reset
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard

exact_access allow
minute_plan 8 true
close_app
clear_log
before_delivery DAILY
delivered DAILY 1 100 "1-minute reminder, exact alarms allowed, app closed"
LATE=$(adb logcat -d -s Reminders | grep "shown DAILY" | head -1 | grep -oE "lateMs=[0-9]+" | cut -d= -f2)
((LATE < 10000)) || fail "an exact alarm was $LATE ms late"
# When the user withdraws the access, Android deletes the exact alarm and tells no one. The second,
# inexact alarm must stay and deliver; "delivered" then checks that both are planned again.
exact_access deny
close_app
clear_log
before_delivery DAILY 1
delivered DAILY 1 170 "1-minute reminder, exact alarms switched off again, app closed"

# Finishing the tasks cancels what was planned and removes what is visible. The test plan covers today
# and tomorrow; for a day without a plan the app keeps one alarm, its "open the app" reminder.
alarms_today() {
  local now
  # Read before the pipe: inside it, this adb would swallow part of the list.
  now=$(adb shell date +%s </dev/null | tr -d '\r')
  adb shell dumpsys alarm | tee "$OUT/alarms-today.txt" | python3 -c '
import re, sys, time
app, now, dump = sys.argv[1], int(sys.argv[2]), sys.stdin.read()
at = re.findall(r"#\d+: Alarm\{\S+ type 0 origWhen (\d+) [^}]*" + re.escape(app) + r"\}\s+tag=\*walarm\*:" + re.escape(app) + r"/\.ReminderReceiver", dump)
print(sum(int(t) < (now + 86400) * 1000 for t in at))' "$APP" "$now"
}
# expect_today <count> <when>: one reading, and that same reading is shown if it is wrong.
expect_today() {
  local count
  count=$(alarms_today) || true
  [ "$count" = "$1" ] && return
  echo "    the reading had $(wc -l <"$OUT/alarms-today.txt") lines; its alarms of the app:"
  grep -A 1 "Alarm{.*$APP" "$OUT/alarms-today.txt" | cut -c1-200 || true
  fail "'$count' alarms for today instead of $1 $2"
}
minute_plan 2 true
sleep 2
expect_today 2 "before the tasks were completed"
notified 1 || fail "no visible notification before the tasks were completed"
minute_plan 2 false
sleep 2
expect_today 0 "after all tasks were completed"
notified 1 && fail "notification left after all tasks were completed"
clear_log
sleep 130
events | grep "notification_enqueue.*$APP" >/dev/null && fail "a reminder came after all tasks were completed"
pass "completing the tasks cancels today's alarms and the visible reminder, and none came in 2 minutes"

# The alarm for an unfinished day: rings with the phone's alarm sound, app closed and screen off. Nobody
# answers it here, so after two minutes it has to be silent but still there.
adb shell input keyevent KEYCODE_HOME
adb shell am broadcast -n "$APP/.MinuteReminderReceiver" --ei minutes 1 --ez pending true --ez alarm true >/dev/null
close_app
adb shell input keyevent KEYCODE_SLEEP
clear_log
before_delivery ALARM
delivered ALARM 4 170 "alarm for an unfinished day, app closed, screen off"
# The sound itself, from Android's list of audio players.
ringing() { adb shell dumpsys audio | grep -E "AudioPlaybackConfiguration.*state:started.*USAGE_ALARM" >/dev/null; }
until_true 20 ringing || fail "no alarm sound is playing"
adb shell dumpsys audio | grep -E "AudioPlaybackConfiguration.*USAGE_ALARM" | tail -1 | cut -c1-200 | sed 's/^/    /'
until_true 170 logged "alarm unanswered" || fail "the alarm did not end by itself"
sleep 3
ringing && fail "the alarm still sounds after two minutes"
notified 4 || fail "the unanswered alarm is not visible any more"
adb shell input keyevent KEYCODE_WAKEUP
adb shell input keyevent 82
adb shell cmd statusbar expand-notifications && sleep 3
show_screen "the alarm"
adb exec-out screencap -p >"$OUT/4-alarm.png"
adb shell cmd statusbar collapse
minute_plan 2 false
sleep 2
notified 4 && fail "the alarm stayed after all tasks were completed"
pass "the alarm sounded, fell silent after two minutes, stayed visible and left with the finished tasks"

adb shell pm revoke "$APP" android.permission.POST_NOTIFICATIONS
clear_log
minute_plan 2 true
until_true 170 logged "not shown: notification permission denied" || fail "handling of a denied permission"
notified 1 && fail "notification shown without permission"
events | grep "notification_enqueue.*$APP" >/dev/null && fail "Android recorded a notification without permission"
adb shell pm grant "$APP" android.permission.POST_NOTIFICATIONS
pass "without permission nothing is shown and nothing breaks"
healthy
exit 0
fi

# reminder_at <hour> <description>: at 22:00 the alarm for an unfinished day replaces the hourly reminder.
reminder_at() {
  if [ "$1" = 22 ]; then
    before_delivery ALARM
    delivered ALARM 4 900 "10 PM alarm of the real plan $2"
    if logged "shown HOURLY"; then fail "an hourly reminder came with the alarm"; fi
  else
    before_delivery HOURLY
    delivered HOURLY 2 900 "hourly reminder $2"
  fi
}

# The real hourly reminder of the real plan. Only the clock moves: one minute to the full hour, app closed.
# Hours far from the present one, so that a reminder of the real time cannot be mistaken for them.
NOW=$((10#$(TZ=Asia/Kolkata date +%H)))
H=10
if ((NOW >= 9 && NOW <= 18)); then H=20; fi
adb shell settings put global auto_time 0
close_app
clear_log
set_india_time "$((H - 1)):59:00"
# Moving the clock by hours also makes the 6-hour watchdog due. It runs now, before the full hour, so
# that the reminder has to come from the alarm.
JOB=$(adb shell dumpsys jobscheduler | grep "JOB #.*$APP" | grep -oE "/[0-9]+:" | head -1 | tr -d '/:' || true)
[ -z "$JOB" ] || adb shell cmd jobscheduler run -f "$APP" "$JOB" || true
until_true 25 logged "run reason=watchdog" || echo "    note: the watchdog did not run before the hour"
logged "shown HOURLY" && fail "hourly reminder came before the hour"
before_delivery HOURLY
delivered HOURLY 2 900 "$H:00 hourly reminder of the real plan, app closed"
adb shell cmd statusbar expand-notifications && sleep 3
title_on_screen || fail "the hourly reminder is not visible in the notification shade"
adb exec-out screencap -p >"$OUT/3-notification.png"
show_screen "the hourly reminder"
adb shell cmd statusbar collapse
pass "the hourly reminder is visible on the phone's screen"
close_app
clear_log
set_india_time "$H:59:00"
before_delivery HOURLY
delivered HOURLY 2 900 "$((H + 1)):00 hourly reminder follows, app still closed"

adb reboot
sleep 10
adb wait-for-device
until_true 240 ready || fail "emulator did not reboot"
until_true 120 rooted || fail "no root access to the emulator"
until_true 180 alarm_set || fail "reminder alarm after reboot"
adb shell settings put global auto_time 0
close_app
clear_log
set_india_time "$((H + 1)):59:00"
reminder_at $((H + 2)) "after a restart, app not opened since"

adb install -r android/app/build/outputs/apk/debug/app-debug.apk
until_true 60 alarm_set || fail "reminder alarm after an app update"
close_app
clear_log
# 10 PM, unless the alarm of that hour may have rung already.
LAST=$((H + 3))
if ((H == 10 && NOW < 21)); then LAST=22; fi
set_india_time "$((LAST - 1)):59:00"
reminder_at $LAST "after an app update, app not opened since"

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
healthy
pass "offline screen appears and recovers"
