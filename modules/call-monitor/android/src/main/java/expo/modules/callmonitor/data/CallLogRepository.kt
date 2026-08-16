package expo.modules.callmonitor.data

import android.content.Context
import android.provider.CallLog
import android.util.Log
import androidx.work.Constraints
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import expo.modules.callmonitor.sync.CallLogWorker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class CallLogRepository(private val context: Context) {
    private val TAG = "CallLogRepository"
    private val dao = CallLogDao(context)

    suspend fun processLatestCallLog() = withContext(Dispatchers.IO) {
        try {
            val contentResolver = context.contentResolver
            val projection = arrayOf(
                CallLog.Calls._ID,
                CallLog.Calls.NUMBER,
                CallLog.Calls.CACHED_NAME,
                CallLog.Calls.TYPE,
                CallLog.Calls.DATE,
                CallLog.Calls.DURATION
            )

            // Query the recent call logs sorted by date descending (safe standard query)
            val cursor = contentResolver.query(
                CallLog.Calls.CONTENT_URI,
                projection,
                null,
                null,
                "${CallLog.Calls.DATE} DESC"
            )

            var newInserted = false
            var count = 0
            cursor?.use { c ->
                // Limit reading to the top 20 logs in code to prevent strict Android SQL parser issues
                while (c.moveToNext() && count < 20) {
                    count++
                    val id = c.getLong(c.getColumnIndexOrThrow(CallLog.Calls._ID))
                    val number = c.getString(c.getColumnIndexOrThrow(CallLog.Calls.NUMBER)) ?: ""
                    
                    val cachedNameIndex = c.getColumnIndex(CallLog.Calls.CACHED_NAME)
                    val rawName = if (cachedNameIndex != -1) c.getString(cachedNameIndex) else null
                    val name = if (rawName.isNullOrEmpty()) "unknown" else rawName

                    val typeInt = c.getInt(c.getColumnIndexOrThrow(CallLog.Calls.TYPE))
                    val date = c.getLong(c.getColumnIndexOrThrow(CallLog.Calls.DATE))
                    val duration = c.getLong(c.getColumnIndexOrThrow(CallLog.Calls.DURATION))

                    val typeStr = when (typeInt) {
                        CallLog.Calls.INCOMING_TYPE -> "INCOMING"
                        CallLog.Calls.OUTGOING_TYPE -> "OUTGOING"
                        CallLog.Calls.MISSED_TYPE -> "MISSED"
                        CallLog.Calls.REJECTED_TYPE -> "REJECTED"
                        CallLog.Calls.BLOCKED_TYPE -> "BLOCKED"
                        else -> "UNKNOWN"
                    }

                    val existing = dao.getCallLogById(id)
                    if (existing == null) {
                        Log.i(TAG, "New call log found: ID=$id, Name=$name, Number=$number, Type=$typeStr, Duration=$duration")
                        val entity = CallLogEntity(
                            id = id,
                            number = number,
                            name = name,
                            type = typeStr,
                            timestamp = date,
                            duration = duration,
                            uploaded = false
                        )
                        dao.insertCallLog(entity)
                        newInserted = true
                    } else {
                        Log.i(TAG, "Latest call log (ID=$id) already processed.")
                    }
                }
            }

            if (newInserted) {
                scheduleSync()
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "Permission denied to read call log", e)
        } catch (e: Exception) {
            Log.e(TAG, "Error processing call log", e)
        }
    }

    fun scheduleSync() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val syncWorkRequest = OneTimeWorkRequestBuilder<CallLogWorker>()
            .setConstraints(constraints)
            .build()

        WorkManager.getInstance(context).enqueue(syncWorkRequest)
        Log.i(TAG, "Sync work scheduled")
    }
}
