package com.motway.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import kotlin.random.Random

class DailySparkWidgetProvider : AppWidgetProvider() {

    companion object {
        const val ACTION_REFRESH_WIDGET = "com.motway.app.ACTION_REFRESH_WIDGET"

        private val SPARK_QUOTES = arrayOf(
            "You have power over your mind - not outside events. Realize this, and you will find strength." to "Marcus Aurelius",
            "Smile, breathe and go slowly." to "Thich Nhat Hanh",
            "Nature does not hurry, yet everything is accomplished." to "Lao Tzu",
            "Almost everything will work again if you unplug it for a few minutes, including you." to "Anne Lamott",
            "Worry does not empty tomorrow of its sorrow, it empties today of its strength." to "Corrie ten Boom",
            "You don't have to control your thoughts. You just have to stop letting them control you." to "Dan Millman",
            "Trust the rhythm of your life. What is meant for you will not pass you by." to "Rumi",
            "The wound is the place where the Light enters you." to "Rumi",
            "Even the darkest night will end and the sun will rise." to "Victor Hugo",
            "No winter lasts forever; no spring skips its turn." to "Hal Borland",
            "Rest is not a reward for finished work; rest is an essential requirement for life." to "Kari Dahlgren",
            "Take rest; a field that has rested gives a bountiful crop." to "Ovid",
            "A journey of a thousand miles begins with a single step." to "Lao Tzu",
            "You don't have to be great to start, but you have to start to be great." to "Zig Ziglar",
            "Action precedes motivation. Do the first two minutes, and the rest follows." to "James Clear",
            "Gratitude turns what we have into enough, and more." to "Melody Beattie",
            "When you arise in the morning, think of what a precious privilege it is to be alive." to "Marcus Aurelius",
            "Joy is the simplest form of gratitude." to "Karl Barth",
            "Keep your face always toward the sunshine—and shadows will fall behind you." to "Walt Whitman",
            "Between stimulus and response there is a space. In that space is our power to choose our response." to "Viktor Frankl",
            "When you react, you are controlled. When you respond, you are in control." to "Thich Nhat Hanh",
            "You yourself, as much as anybody in the entire universe, deserve your love and affection." to "Buddha",
            "Hope is being able to see that there is light despite all of the darkness." to "Desmond Tutu",
            "Within you there is a stillness and a sanctuary to which you can retreat at any time." to "Hermann Hesse"
        )

        fun updateSingleWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val (quote, author) = SPARK_QUOTES[Random.nextInt(SPARK_QUOTES.size)]
            val views = RemoteViews(context.packageName, R.layout.widget_daily_spark)

            views.setTextViewText(R.id.widget_quote_text, "“$quote”")
            views.setTextViewText(R.id.widget_quote_author, "— $author")

            // Tapping the card opens moTway8 on Screen 1 (Mood Bubbles)
            val openAppIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val openPendingIntent = PendingIntent.getActivity(
                context,
                appWidgetId,
                openAppIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_card_container, openPendingIntent)

            // Tapping "New Spark" refreshes the widget quote in place
            val refreshIntent = Intent(context, DailySparkWidgetProvider::class.java).apply {
                action = ACTION_REFRESH_WIDGET
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            val refreshPendingIntent = PendingIntent.getBroadcast(
                context,
                appWidgetId + 20000,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_btn_refresh, refreshPendingIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH_WIDGET) {
            val manager = AppWidgetManager.getInstance(context)
            val specificId = intent.getIntExtra(
                AppWidgetManager.EXTRA_APPWIDGET_ID,
                AppWidgetManager.INVALID_APPWIDGET_ID
            )
            if (specificId != AppWidgetManager.INVALID_APPWIDGET_ID) {
                updateSingleWidget(context, manager, specificId)
            } else {
                val ids = manager.getAppWidgetIds(
                    ComponentName(context, DailySparkWidgetProvider::class.java)
                )
                for (id in ids) {
                    updateSingleWidget(context, manager, id)
                }
            }
        }
    }
}
