package expo.modules.callmonitor

import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import expo.modules.callmonitor.data.CallLogDao
import expo.modules.callmonitor.data.CallLogRepository
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat

class CallMonitorModule : Module() {
  private val TAG = "CallMonitorModule"

  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React Application Context is not available" }

  override fun definition() = ModuleDefinition {
    Name("CallMonitor")

    Function("configure") { apiUrl: String, deviceToken: String, deviceId: String ->
      val prefs = context.getSharedPreferences("CallMonitorPrefs", Context.MODE_PRIVATE)
      prefs.edit()
          .putString("api_url", apiUrl)
          .putString("device_token", deviceToken)
          .putString("device_id", deviceId)
          .apply()
      Log.i(TAG, "Configured CallMonitor: API=$apiUrl, Token=$deviceToken, DeviceID=$deviceId")
    }

    Function("startMonitoring") {
      val intent = Intent(context, CallLogService::class.java)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
      Log.i(TAG, "startMonitoring service called")
    }

    Function("stopMonitoring") {
      val intent = Intent(context, CallLogService::class.java)
      context.stopService(intent)
      Log.i(TAG, "stopMonitoring service called")
    }

    Function("isMonitoring") {
      val serviceClass = CallLogService::class.java.name
      val manager = context.getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager
      @Suppress("DEPRECATION")
      val running = manager.getRunningServices(Integer.MAX_VALUE).any { it.service.className == serviceClass }
      Log.i(TAG, "Checked monitoring state: $running")
      running
    }

    Function("forceSync") {
      val repository = CallLogRepository(context.applicationContext)
      Log.i(TAG, "forceSync manual sync triggered")
      CoroutineScope(Dispatchers.IO).launch {
        repository.processLatestCallLog()
      }
      true
    }

    Function("getCallLogs") {
      val dao = CallLogDao(context)
      val list = dao.getAllCallLogs()
      list.map { mapOf(
        "id" to it.id.toString(),
        "number" to it.number,
        "name" to it.name,
        "type" to it.type,
        "timestamp" to it.timestamp,
        "duration" to it.duration,
        "uploaded" to it.uploaded
      )}
    }

    Function("getApiUrl") {
      val prefs = context.getSharedPreferences("CallMonitorPrefs", Context.MODE_PRIVATE)
      prefs.getString("api_url", "") ?: ""
    }

    Function("getDeviceToken") {
      val prefs = context.getSharedPreferences("CallMonitorPrefs", Context.MODE_PRIVATE)
      prefs.getString("device_token", "") ?: ""
    }

    Function("getDeviceId") {
      val prefs = context.getSharedPreferences("CallMonitorPrefs", Context.MODE_PRIVATE)
      prefs.getString("device_id", "dad-phone") ?: "dad-phone"
    }

    Function("checkPermissions") {
      val readCallLog = ContextCompat.checkSelfPermission(context, android.Manifest.permission.READ_CALL_LOG) == PackageManager.PERMISSION_GRANTED
      val readPhoneState = ContextCompat.checkSelfPermission(context, android.Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED
      val postNotifications = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        ContextCompat.checkSelfPermission(context, android.Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
      } else {
        true
      }
      mapOf(
        "readCallLog" to readCallLog,
        "readPhoneState" to readPhoneState,
        "postNotifications" to postNotifications
      )
    }
  }
}
