# Preserve JavaScript bridges, BroadcastReceiver, and Home Screen Widget
-keepclassmembers class com.motway.app.ReminderBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class com.motway.app.MoTwayNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.motway.app.ReminderBridge { *; }
-keep class com.motway.app.MoTwayNativeBridge { *; }
-keep class com.motway.app.ReminderReceiver { *; }
-keep class com.motway.app.ReminderScheduler { *; }
-keep class com.motway.app.DailySparkWidgetProvider { *; }
-keep class com.motway.app.AmbientSoundService { *; }
