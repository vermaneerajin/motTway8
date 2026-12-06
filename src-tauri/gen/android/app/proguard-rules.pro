# Preserve JavaScript bridge and BroadcastReceiver for daily mood reminders
-keepclassmembers class com.motway.app.ReminderBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.motway.app.ReminderBridge { *; }
-keep class com.motway.app.ReminderReceiver { *; }
-keep class com.motway.app.ReminderScheduler { *; }
