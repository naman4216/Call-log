package expo.modules.callmonitor.sync

import android.content.Context
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object RetrofitClient {
    fun getApi(context: Context): CallLogApi? {
        val prefs = context.getSharedPreferences("CallMonitorPrefs", Context.MODE_PRIVATE)
        val apiUrl = prefs.getString("api_url", null) ?: return null
        if (apiUrl.isEmpty()) return null
        
        // Ensure URL ends with / for Retrofit
        val baseUrl = if (apiUrl.endsWith("/")) apiUrl else "$apiUrl/"

        val logging = HttpLoggingInterceptor().apply {
            level = HttpLoggingInterceptor.Level.BODY
        }

        val client = OkHttpClient.Builder()
            .addInterceptor(logging)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()

        return Retrofit.Builder()
            .baseUrl(baseUrl)
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(CallLogApi::class.java)
    }
}
