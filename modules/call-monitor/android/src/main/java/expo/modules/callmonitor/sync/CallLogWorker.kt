package expo.modules.callmonitor.sync

import android.content.Context
import android.util.Log
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import expo.modules.callmonitor.data.CallLogDao

class CallLogWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {
    private val TAG = "CallLogWorker"

    override suspend fun doWork(): Result {
        Log.i(TAG, "Starting call log upload work...")
        val context = applicationContext
        val prefs = context.getSharedPreferences("CallMonitorPrefs", Context.MODE_PRIVATE)
        val deviceToken = prefs.getString("device_token", "") ?: ""
        val deviceId = prefs.getString("device_id", "dad-phone") ?: "dad-phone"

        if (deviceToken.isEmpty()) {
            Log.w(TAG, "Device token is not configured yet. Skipping sync.")
            return Result.failure()
        }

        val api = RetrofitClient.getApi(context)
        if (api == null) {
            Log.w(TAG, "API client not initialized. Check api_url configuration.")
            return Result.failure()
        }

        val dao = CallLogDao(context)

        val unuploadedCalls = dao.getUnuploadedCallLogs()
        if (unuploadedCalls.isEmpty()) {
            Log.i(TAG, "No pending call logs to sync.")
            return Result.success()
        }

        Log.i(TAG, "Syncing ${unuploadedCalls.size} pending logs.")
        var hasFailure = false

        for (call in unuploadedCalls) {
            try {
                val request = CallLogRequest(
                    device_id = deviceId,
                    call_id = call.id.toString(),
                    number = call.number,
                    name = call.name,
                    type = call.type,
                    timestamp = call.timestamp,
                    duration = call.duration
                )

                val authHeader = "Bearer $deviceToken"
                val response = api.uploadCallLog(authHeader, request)

                if (response.isSuccessful) {
                    Log.i(TAG, "Call log ID ${call.id} synced successfully.")
                    dao.markAsUploaded(call.id)
                } else {
                    Log.e(TAG, "Server rejected call log ID ${call.id} with status: ${response.code()}")
                    hasFailure = true
                }
            } catch (e: Exception) {
                Log.e(TAG, "Exception while uploading call log ID ${call.id}", e)
                hasFailure = true
            }
        }

        return if (hasFailure) {
            Log.w(TAG, "Failed to sync some logs. Scheduling retry.")
            Result.retry()
        } else {
            Log.i(TAG, "All call logs synced successfully.")
            Result.success()
        }
    }
}
