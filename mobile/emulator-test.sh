#!/usr/bin/env bash
# End-to-end checks on a running emulator (root needed to move the clock). Used by CI.
set -euo pipefail

APP=io.github.biswaranjanmohapatra.dailytaskmanager
OUT=emulator-results
mkdir -p "$OUT"

npx vite dev --port 5199 --host 127.0.0.1 >"$OUT/site.log" 2>&1 &
SITE=$!
finish() {
  adb logcat -d >"$OUT/logcat.txt" 2>/dev/null || true
  kill "$SITE" 2>/dev/null || true
}
trap finish EXIT

pass() { echo "PASS: $1" | tee -a "$OUT/summary.txt"; }
# What the phone knows about our reminders; printed when a check fails.
state() {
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
alarm_set() { adb shell dumpsys alarm | grep "$APP/.ReminderReceiver" >/dev/null; }
launch() { adb shell am start -W -n "$APP/.MainActivity" >/dev/null; }
ready() { [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; }

until_true 60 curl -sf -o /dev/null http://127.0.0.1:5199/today || fail "local website did not start"
adb root >/dev/null && adb wait-for-device
adb reverse tcp:5199 tcp:5199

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
tap_text "Start my 180-day roadmap"
until_true 60 alarm_set || fail "reminder alarm after making a plan"
adb exec-out screencap -p >"$OUT/2-today.png"
pass "making a plan schedules a reminder"

# Real delivery with the app closed: 09:58 in India, then wait for the 10 AM hourly reminder.
adb shell settings put global auto_time 0
adb shell input keyevent KEYCODE_HOME
adb shell am kill "$APP"
DAY=$(TZ=Asia/Kolkata date +%Y-%m-%d)
adb shell "date @$(TZ=Asia/Kolkata date -d "$DAY 09:58:30" +%s)" >/dev/null
adb shell am broadcast -a android.intent.action.TIME_SET -p "$APP" >/dev/null
until_true 60 closed || fail "app could not be closed"
notified 2 && fail "hourly reminder came before 10 AM"
state
until_true 900 notified 2 || fail "hourly reminder with the app closed"
echo "delivered at $(adb shell TZ=Asia/Kolkata date)" | tee -a "$OUT/summary.txt"
adb shell cmd statusbar expand-notifications && sleep 3
adb exec-out screencap -p >"$OUT/3-notification.png"
adb shell cmd statusbar collapse
pass "hourly reminder arrives while the app is closed"

adb reboot
sleep 10
adb wait-for-device
until_true 240 ready || fail "emulator did not reboot"
until_true 180 alarm_set || fail "reminder alarm after reboot"
pass "reminders are planned again after a reboot, without opening the app"

adb root >/dev/null && adb wait-for-device
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
until_true 60 alarm_set || fail "reminder alarm after an app update"
pass "reminders survive an app update"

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
