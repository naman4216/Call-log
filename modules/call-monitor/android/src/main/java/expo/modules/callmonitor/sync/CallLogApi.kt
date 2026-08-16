package expo.modules.callmonitor.sync

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.Header
import retrofit2.http.POST

data class CallLogRequest(
    val device_id: String,
    val call_id: String,
    val number: String,
    val name: String,
    val type: String,
    val timestamp: Long,
    val duration: Long
)

interface CallLogApi {
    @POST("api/call-logs")
    suspend fun uploadCallLog(
        @Header("Authorization") authHeader: String,
        @Body request: CallLogRequest
    ): Response<Unit>
}
