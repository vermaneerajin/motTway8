package com.motway.app

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

data class ReminderItem(
    val id: String,
    val label: String,
    val emoji: String,
    val time: String, // "HH:MM"
    val enabled: Boolean,
    val isPreset: Boolean,
    val message: String
)

object ReminderScheduler {
    const val CHANNEL_ID = "motway8_mood_reminders"
    private const val PREFS_NAME = "motway8_reminder_prefs"
    private const val KEY_REMINDERS_JSON = "reminders_json"
    private const val KEY_KNOWN_IDS = "known_alarm_ids"

    const val ACTION_FIRE_REMINDER = "com.motway.app.ACTION_FIRE_REMINDER"
    const val EXTRA_REMINDER_ID = "extra_reminder_id"
    const val EXTRA_REMINDER_LABEL = "extra_reminder_label"
    const val EXTRA_REMINDER_EMOJI = "extra_reminder_emoji"
    const val EXTRA_REMINDER_TIME = "extra_reminder_time"
    const val EXTRA_REMINDER_MESSAGE = "extra_reminder_message"

    fun ensureNotificationChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val existing = manager.getNotificationChannel(CHANNEL_ID)
            if (existing == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Daily Mood Reminders",
                    NotificationManager.IMPORTANCE_DEFAULT
                ).apply {
                    description = "Gentle daily reminders to check in with your mood on moTway8"
                    enableLights(true)
                    lightColor = Color.parseColor("#369369")
                    enableVibration(true)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    fun hasNotificationPermission(context: Context): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
        } else {
            NotificationManagerCompat.from(context).areNotificationsEnabled()
        }
    }

    fun defaultRemindersJson(): String {
        val arr = JSONArray()
        arr.put(
            JSONObject()
                .put("id", "morning")
                .put("label", "Morning")
                .put("emoji", "🌅")
                .put("time", "08:30")
                .put("enabled", false)
                .put("is_preset", true)
                .put("message", "Good morning! How does your heart feel as your day begins?")
        )
        arr.put(
            JSONObject()
                .put("id", "afternoon")
                .put("label", "Afternoon")
                .put("emoji", "☀️")
                .put("time", "13:30")
                .put("enabled", false)
                .put("is_preset", true)
                .put("message", "Midday pause — take a gentle breath and check in with your mood.")
        )
        arr.put(
            JSONObject()
                .put("id", "evening")
                .put("label", "Evening")
                .put("emoji", "🌇")
                .put("time", "18:30")
                .put("enabled", false)
                .put("is_preset", true)
                .put("message", "Evening unwind — select your mood for a grounding reflection.")
        )
        arr.put(
            JSONObject()
                .put("id", "night")
                .put("label", "Before Night")
                .put("emoji", "🌙")
                .put("time", "21:30")
                .put("enabled", false)
                .put("is_preset", true)
                .put("message", "Before you rest tonight, check in with your mood for peaceful thoughts.")
        )
        return arr.toString()
    }

    fun loadRemindersJson(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_REMINDERS_JSON, null)
        return if (raw.isNullOrBlank()) defaultRemindersJson() else raw
    }

    fun parseReminders(jsonStr: String): List<ReminderItem> {
        val list = mutableListOf<ReminderItem>()
        try {
            val arr = JSONArray(jsonStr)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val id = obj.optString("id", "").trim()
                val label = obj.optString("label", "").trim()
                val time = obj.optString("time", "").trim()
                if (id.isEmpty() || label.isEmpty() || !isValidTime(time)) continue
                val emoji = obj.optString("emoji", "🔔").ifBlank { "🔔" }
                val enabled = obj.optBoolean("enabled", false)
                val isPreset = obj.optBoolean("is_preset", false)
                val message = obj.optString(
                    "message",
                    "Take a calm breath — tap to select your mood and receive motivation."
                ).ifBlank {
                    "Take a calm breath — tap to select your mood and receive motivation."
                }
                list.add(ReminderItem(id, label, emoji, time, enabled, isPreset, message))
            }
        } catch (_: Exception) {
        }
        return list
    }

    private fun isValidTime(time: String): Boolean {
        val parts = time.split(":")
        if (parts.size != 2) return false
        val h = parts[0].toIntOrNull() ?: return false
        val m = parts[1].toIntOrNull() ?: return false
        return h in 0..23 && m in 0..59
    }

    fun saveAndScheduleReminders(context: Context, jsonStr: String): String {
        ensureNotificationChannel(context)
        val items = parseReminders(jsonStr)
        val normalizedArray = JSONArray()
        for (item in items) {
            normalizedArray.put(
                JSONObject()
                    .put("id", item.id)
                    .put("label", item.label)
                    .put("emoji", item.emoji)
                    .put("time", item.time)
                    .put("enabled", item.enabled)
                    .put("is_preset", item.isPreset)
                    .put("message", item.message)
            )
        }
        val finalJson = if (normalizedArray.length() > 0) {
            normalizedArray.toString()
        } else {
            defaultRemindersJson()
        }

        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val previousIds = prefs.getStringSet(KEY_KNOWN_IDS, emptySet()) ?: emptySet()

        // Cancel all previously scheduled alarms first
        for (oldId in previousIds) {
            cancelAlarmForId(context, oldId)
        }

        val finalItems = parseReminders(finalJson)
        val activeIds = mutableSetOf<String>()
        for (item in finalItems) {
            if (item.enabled) {
                scheduleNextAlarm(context, item)
                activeIds.add(item.id)
            } else {
                cancelAlarmForId(context, item.id)
            }
        }

        prefs.edit()
            .putString(KEY_REMINDERS_JSON, finalJson)
            .putStringSet(KEY_KNOWN_IDS, activeIds)
            .apply()

        return finalJson
    }

    fun rescheduleAllSavedReminders(context: Context) {
        ensureNotificationChannel(context)
        val savedJson = loadRemindersJson(context)
        val items = parseReminders(savedJson)
        for (item in items) {
            if (item.enabled) {
                scheduleNextAlarm(context, item)
            }
        }
    }

    fun scheduleNextAlarm(context: Context, item: ReminderItem) {
        val parts = item.time.split(":")
        if (parts.size != 2) return
        val hour = parts[0].toIntOrNull() ?: return
        val minute = parts[1].toIntOrNull() ?: return

        val now = Calendar.getInstance()
        val target = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (!after(now)) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }

        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = ACTION_FIRE_REMINDER
            putExtra(EXTRA_REMINDER_ID, item.id)
            putExtra(EXTRA_REMINDER_LABEL, item.label)
            putExtra(EXTRA_REMINDER_EMOJI, item.emoji)
            putExtra(EXTRA_REMINDER_TIME, item.time)
            putExtra(EXTRA_REMINDER_MESSAGE, item.message)
        }

        val requestCode = stableRequestCode(item.id)
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val triggerAtMillis = target.timeInMillis

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (alarmManager.canScheduleExactAlarms()) {
                alarmManager.setExactAndAllowWhileIdle(
                    AlarmManager.RTC_WAKEUP,
                    triggerAtMillis,
                    pendingIntent
                )
            } else {
                // Works without special exact-alarm settings while still waking in Doze mode
                alarmManager.setAndAllowWhileIdle(
                    AlarmManager.RTC_WAKEUP,
                    triggerAtMillis,
                    pendingIntent
                )
            }
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        } else {
            alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
        }
    }

    private fun cancelAlarmForId(context: Context, id: String) {
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            action = ACTION_FIRE_REMINDER
        }
        val pendingIntent = PendingIntent.getBroadcast(
            context,
            stableRequestCode(id),
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pendingIntent != null) {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            alarmManager.cancel(pendingIntent)
            pendingIntent.cancel()
        }
    }

    fun showMoodCheckInNotification(
        context: Context,
        notificationId: Int,
        label: String,
        emoji: String,
        message: String
    ): Boolean {
        ensureNotificationChannel(context)
        if (!hasNotificationPermission(context)) {
            return false
        }

        val tapIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val contentPendingIntent = PendingIntent.getActivity(
            context,
            notificationId,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = "$emoji moTway8 • $label Check-in"
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher_round)
            .setColor(Color.parseColor("#369369"))
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(contentPendingIntent)
            .build()

        return try {
            NotificationManagerCompat.from(context).notify(notificationId, notification)
            true
        } catch (_: SecurityException) {
            false
        }
    }

    fun stableRequestCode(id: String): Int {
        return (id.hashCode() and 0x7FFFFFFF) % 1_000_000 + 4200
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        when (action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            "android.intent.action.QUICKBOOT_POWERON" -> {
                ReminderScheduler.rescheduleAllSavedReminders(context)
            }

            ReminderScheduler.ACTION_FIRE_REMINDER -> {
                val id = intent.getStringExtra(ReminderScheduler.EXTRA_REMINDER_ID) ?: return
                val label = intent.getStringExtra(ReminderScheduler.EXTRA_REMINDER_LABEL) ?: "Mood"
                val emoji = intent.getStringExtra(ReminderScheduler.EXTRA_REMINDER_EMOJI) ?: "🌿"
                val message = intent.getStringExtra(ReminderScheduler.EXTRA_REMINDER_MESSAGE)
                    ?: "How does your heart feel right now? Tap to select your mood."

                ReminderScheduler.showMoodCheckInNotification(
                    context = context,
                    notificationId = ReminderScheduler.stableRequestCode(id),
                    label = label,
                    emoji = emoji,
                    message = message
                )

                // Re-schedule tomorrow's occurrence if still enabled
                val savedItems = ReminderScheduler.parseReminders(
                    ReminderScheduler.loadRemindersJson(context)
                )
                val matching = savedItems.find { it.id == id && it.enabled }
                if (matching != null) {
                    ReminderScheduler.scheduleNextAlarm(context, matching)
                }
            }
        }
    }
}

class ReminderBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun getRemindersJson(): String {
        return ReminderScheduler.loadRemindersJson(activity)
    }

    @JavascriptInterface
    fun saveRemindersJson(jsonStr: String): String {
        val saved = ReminderScheduler.saveAndScheduleReminders(activity, jsonStr)
        val hasEnabled = ReminderScheduler.parseReminders(saved).any { it.enabled }
        if (hasEnabled) {
            ensurePermissionIfNeeded()
        }
        return saved
    }

    @JavascriptInterface
    fun hasPermission(): Boolean {
        return ReminderScheduler.hasNotificationPermission(activity)
    }

    @JavascriptInterface
    fun requestPermission() {
        ensurePermissionIfNeeded()
    }

    @JavascriptInterface
    fun sendTestNotification(): Boolean {
        if (!ReminderScheduler.hasNotificationPermission(activity)) {
            ensurePermissionIfNeeded()
            return false
        }
        return ReminderScheduler.showMoodCheckInNotification(
            context = activity,
            notificationId = 9999,
            label = "Mindful",
            emoji = "🌿",
            message = "Reminders are active! Tap anytime to select your mood and receive an uplifting spark."
        )
    }

    private fun ensurePermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !ReminderScheduler.hasNotificationPermission(activity)
        ) {
            activity.runOnUiThread {
                activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS)) { _ -> }
            }
        }
    }
}
