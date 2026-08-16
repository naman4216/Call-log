package expo.modules.callmonitor

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.telephony.TelephonyManager
import android.util.Log
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import expo.modules.callmonitor.sync.CallLogWorker
import java.util.concurrent.TimeUnit

class CallStateReceiver : BroadcastReceiver() {
    private val TAG = "CallStateReceiver"

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == TelephonyManager.ACTION_PHONE_STATE_CHANGED) {
            val state = intent.getStringExtra(TelephonyManager.EXTRA_STATE)
            Log.i(TAG, "Broadcast received: Phone state changed to $state")

            if (state == TelephonyManager.EXTRA_STATE_IDLE) {
                Log.i(TAG, "Phone call ended (IDLE). Scheduling call log database scan...")
                scheduleDelayedSync(context)
            }
        }
    }

    private fun scheduleDelayedSync(context: Context) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        // Wait 3 seconds for the system database to finish writing the call log
        val syncWorkRequest = OneTimeWorkRequestBuilder<CallLogWorker>()
            .setConstraints(constraints)
            .setInitialDelay(3, TimeUnit.SECONDS)
            .build()

        WorkManager.getInstance(context).enqueue(syncWorkRequest)
        Log.i(TAG, "Delayed sync work scheduled via BroadcastReceiver")
    }
}
