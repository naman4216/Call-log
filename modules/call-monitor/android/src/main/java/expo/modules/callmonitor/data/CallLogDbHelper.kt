package expo.modules.callmonitor.data

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

class CallLogDbHelper(context: Context) : SQLiteOpenHelper(context, DATABASE_NAME, null, DATABASE_VERSION) {

    companion object {
        const val DATABASE_NAME = "call_log_database.db"
        const val DATABASE_VERSION = 2

        const val TABLE_NAME = "call_logs"
        const val COLUMN_ID = "id"
        const val COLUMN_NUMBER = "number"
        const val COLUMN_NAME = "name"
        const val COLUMN_TYPE = "type"
        const val COLUMN_TIMESTAMP = "timestamp"
        const val COLUMN_DURATION = "duration"
        const val COLUMN_UPLOADED = "uploaded"
    }

    override fun onCreate(db: SQLiteDatabase) {
        val createTableQuery = """
            CREATE TABLE $TABLE_NAME (
                $COLUMN_ID INTEGER PRIMARY KEY,
                $COLUMN_NUMBER TEXT,
                $COLUMN_NAME TEXT DEFAULT 'unknown',
                $COLUMN_TYPE TEXT,
                $COLUMN_TIMESTAMP INTEGER,
                $COLUMN_DURATION INTEGER,
                $COLUMN_UPLOADED INTEGER DEFAULT 0
            )
        """.trimIndent()
        db.execSQL(createTableQuery)
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            try {
                db.execSQL("ALTER TABLE $TABLE_NAME ADD COLUMN $COLUMN_NAME TEXT DEFAULT 'unknown'")
            } catch (e: Exception) {
                // In case column adding fails, recreate table safely
                db.execSQL("DROP TABLE IF EXISTS $TABLE_NAME")
                onCreate(db)
            }
        }
    }
}
