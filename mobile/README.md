# DailyTaskManager for Android

A Capacitor app around the live website, with native reminders. Website changes appear in the app
without a new APK; only changes under `android/` or `mobile/` need one.

| Part                                    | Where                                           |
| --------------------------------------- | ----------------------------------------------- |
| Android project                         | `android/`                                      |
| Capacitor config (site address, app ID) | `mobile/capacitor.config.json`                  |
| When and what to remind                 | `ReminderPlanner.java`                          |
| Alarms, notifications, history          | `ReminderScheduler.java`                        |
| Functions the website can call          | `DailyTaskPlugin.java` and `src/lib/android.ts` |
| Streak rules                            | `src/lib/streak.ts`                             |

## Build

Needs Node 24, JDK 21 and the Android SDK (`ANDROID_HOME`).

```bash
cd mobile && npm ci && npx cap sync android
```

```bash
cd android && ./gradlew testDebugUnitTest lintDebug assembleDebug
```

The debug APK is `android/app/build/outputs/apk/debug/app-debug.apk`.

## Signed release

1. Create a key once and keep it safe. Updates install only when signed with the same key.

   ```bash
   keytool -genkeypair -v -keystore dailytaskmanager.jks -alias dailytaskmanager -keyalg RSA -keysize 4096 -validity 10000
   ```

2. Create `android/keystore.properties` (ignored by Git, like the keystore):

   ```properties
   storeFile=/full/path/to/dailytaskmanager.jks
   storePassword=...
   keyAlias=dailytaskmanager
   keyPassword=...
   ```

3. Raise `versionCode` and `versionName` in `android/app/build.gradle`, then run
   `./gradlew assembleRelease`. The APK is `android/app/build/outputs/apk/release/app-release.apk`.

## How reminders work

- The website sends the app the settings and the unfinished tasks of the next 14 days.
- The app keeps an Android alarm for the next useful reminder, checks the tasks again when it
  rings, and plans the following one. It also re-plans after a reboot, an app update and a clock or
  time zone change, and every six hours in case the phone dropped the alarm.
- With "Alarms & reminders" access (Settings page of the app, "Allow on-time reminders") alarms are
  exact. Without it Android may be about 10 minutes late, and up to 45 when the phone lies unused.
  Strict battery managers can delay either kind. An hourly reminder over 45 minutes late is skipped.
- The hourly reminder names one task to do now and asks what to do. The website orders the tasks
  (`suggestTasks` in `src/lib/daily-status.ts`): own high-priority tasks, DSA while it is unfinished,
  overdue ones, the rest. From hour to hour the topics of the day take turns (DSA, React, Java, …),
  together with the next unfinished React and JavaScript lesson, each with its own jokes from `src/data/motivation-messages.ts`. DSA jokes name the problem, with its
  number where the tracks of the website contain it. "Start" opens the page with the task, "Another task" shows the next one and
  "Later" asks again after 30 minutes, unless the next hourly reminder comes first.
- At 10 PM (adjustable) an alarm rings if any task of the day is unfinished, in place of the hourly
  reminder of that minute. It uses the phone's alarm sound and volume for up to two minutes and then
  stays as a silent notification.
- To watch decisions on a connected phone: `adb logcat -s Reminders`.
- Tasks finished on another device are known to the phone after the app is next opened. Changing
  that needs server push (Firebase Cloud Messaging), which is not set up.

## Google sign-in

Google does not allow sign-in inside an app's web view, so it opens in the browser and returns
through `public/android-auth.html`. In Supabase, Authentication > URL Configuration > Redirect URLs
must allow `https://dailytaskmangers.vercel.app/android-auth.html**`. Email sign-in needs nothing.

## Tests

`.github/workflows/android.yml` builds the APK and runs `mobile/emulator-test.sh` on an emulator:

- `minutes`: plan, tasks, streak, then one-minute reminders with the app open, in the background,
  removed from recent apps, locked, in Doze, with and without exact alarms and permission.
- `hours`: the hourly reminders of a real plan with the clock moved; restart, update, offline use.
- `account`: sign-in and synchronization with the website, against a throwaway local Supabase.
- `real-account`: the same through the website's own Supabase project, as one ordinary test user. Only
  runs on a pull request labelled `real-account`, with the repository secrets `TEST_EMAIL` and
  `TEST_PASSWORD`. It refuses accounts older than the test, because they may hold real data.
- `real-hour` (label the pull request `real-hour`): two full hours with the clock untouched.
