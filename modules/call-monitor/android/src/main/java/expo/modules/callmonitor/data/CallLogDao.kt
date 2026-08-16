package expo.modules.callmonitor.data

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase

class CallLogDao(context: Context) {
    private val dbHelper = CallLogDbHelper(context)

    fun getCallLogById(id: Long): CallLogEntity? {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            CallLogDbHelper.TABLE_NAME,
            null,
            "${CallLogDbHelper.COLUMN_ID} = ?",
            arrayOf(id.toString()),
            null, null, null
        )

        var entity: CallLogEntity? = null
        cursor.use { c ->
            if (c.moveToFirst()) {
                entity = cursorToEntity(c)
            }
        }
        return entity
    }

    fun getUnuploadedCallLogs(): List<CallLogEntity> {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            CallLogDbHelper.TABLE_NAME,
            null,
            "${CallLogDbHelper.COLUMN_UPLOADED} = 0",
            null,
            null, null, null
        )

        val list = ArrayList<CallLogEntity>()
        cursor.use { c ->
            while (c.moveToNext()) {
                list.add(cursorToEntity(c))
            }
        }
        return list
    }

    fun getAllCallLogs(): List<CallLogEntity> {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            CallLogDbHelper.TABLE_NAME,
            null,
            null,
            null,
            null, null,
            "${CallLogDbHelper.COLUMN_TIMESTAMP} DESC",
            "50"
        )

        val list = ArrayList<CallLogEntity>()
        cursor.use { c ->
            while (c.moveToNext()) {
                list.add(cursorToEntity(c))
            }
        }
        return list
    }

    fun insertCallLog(callLog: CallLogEntity): Long {
        val db = dbHelper.writableDatabase
        val values = ContentValues().apply {
            put(CallLogDbHelper.COLUMN_ID, callLog.id)
            put(CallLogDbHelper.COLUMN_NUMBER, callLog.number)
            put(CallLogDbHelper.COLUMN_NAME, callLog.name)
            put(CallLogDbHelper.COLUMN_TYPE, callLog.type)
            put(CallLogDbHelper.COLUMN_TIMESTAMP, callLog.timestamp)
            put(CallLogDbHelper.COLUMN_DURATION, callLog.duration)
            put(CallLogDbHelper.COLUMN_UPLOADED, if (callLog.uploaded) 1 else 0)
        }
        return db.insertWithOnConflict(
            CallLogDbHelper.TABLE_NAME,
            null,
            values,
            SQLiteDatabase.CONFLICT_IGNORE
        )
    }

    fun markAsUploaded(id: Long) {
        val db = dbHelper.writableDatabase
        val values = ContentValues().apply {
            put(CallLogDbHelper.COLUMN_UPLOADED, 1)
        }
        db.update(
            CallLogDbHelper.TABLE_NAME,
            values,
            "${CallLogDbHelper.COLUMN_ID} = ?",
            arrayOf(id.toString())
        )
    }

    private fun cursorToEntity(c: Cursor): CallLogEntity {
        val nameIndex = c.getColumnIndex(CallLogDbHelper.COLUMN_NAME)
        val name = if (nameIndex != -1) c.getString(nameIndex) ?: "unknown" else "unknown"

        return CallLogEntity(
            id = c.getLong(c.getColumnIndexOrThrow(CallLogDbHelper.COLUMN_ID)),
            number = c.getString(c.getColumnIndexOrThrow(CallLogDbHelper.COLUMN_NUMBER)),
            name = name,
            type = c.getString(c.getColumnIndexOrThrow(CallLogDbHelper.COLUMN_TYPE)),
            timestamp = c.getLong(c.getColumnIndexOrThrow(CallLogDbHelper.COLUMN_TIMESTAMP)),
            duration = c.getLong(c.getColumnIndexOrThrow(CallLogDbHelper.COLUMN_DURATION)),
            uploaded = c.getInt(c.getColumnIndexOrThrow(CallLogDbHelper.COLUMN_UPLOADED)) == 1
        )
    }
}
