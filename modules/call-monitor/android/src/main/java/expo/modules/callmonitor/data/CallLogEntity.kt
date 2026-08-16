package expo.modules.callmonitor.data

data class CallLogEntity(
    val id: Long,
    val number: String,
    val name: String,
    val type: String,
    val timestamp: Long,
    val duration: Long,
    val uploaded: Boolean
)
