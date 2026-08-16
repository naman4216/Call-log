package expo.modules.callmonitor

import android.content.Context
import android.database.ContentObserver
import android.os.Handler
import android.util.Log
import expo.modules.callmonitor.data.CallLogRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class CallLogObserver(
    private val context: Context,
    handler: Handler
) : ContentObserver(handler) {
    private val TAG = "CallLogObserver"
    private val repository = CallLogRepository(context.applicationContext)
    private val scope = CoroutineScope(Dispatchers.IO)

    override fun onChange(selfChange: Boolean) {
        super.onChange(selfChange)
        Log.i(TAG, "Call log database updated, checking for new calls...")

        scope.launch {
            repository.processLatestCallLog()
        }
    }
}
