package io.github.biswaranjanmohapatra.dailytaskmanager;

import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

/** Safety net: puts the reminder alarm back if a battery manager removed it. */
public class ReminderWorker extends Worker {

    public ReminderWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        ReminderScheduler.run(getApplicationContext(), "watchdog");
        return Result.success();
    }
}
