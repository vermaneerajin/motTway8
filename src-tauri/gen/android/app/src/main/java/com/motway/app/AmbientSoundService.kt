package com.motway.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

class AmbientSoundService : Service() {

    companion object {
        const val CHANNEL_ID = "motway8_ambient_playback"
        const val NOTIFICATION_ID = 7808

        const val ACTION_PLAY_MODE = "com.motway.app.ACTION_SOUND_PLAY_MODE"
        const val ACTION_PAUSE = "com.motway.app.ACTION_SOUND_PAUSE"
        const val ACTION_RESUME = "com.motway.app.ACTION_SOUND_RESUME"
        const val ACTION_TOGGLE_PAUSE = "com.motway.app.ACTION_SOUND_TOGGLE_PAUSE"
        const val ACTION_NEXT_MODE = "com.motway.app.ACTION_SOUND_NEXT_MODE"
        const val ACTION_STOP = "com.motway.app.ACTION_SOUND_STOP"
        const val EXTRA_MODE = "extra_sound_mode"

        private val PLAYABLE_MODES = listOf("rain", "breeze", "bowl")

        @Volatile
        var currentMode: String = "off"
            private set

        @Volatile
        var isPaused: Boolean = false
            private set

        fun startOrUpdateMode(context: Context, mode: String) {
            if (mode == "off" || mode !in PLAYABLE_MODES) {
                stopServiceCleanly(context)
                return
            }
            currentMode = mode
            isPaused = false
            val intent = Intent(context, AmbientSoundService::class.java).apply {
                action = ACTION_PLAY_MODE
                putExtra(EXTRA_MODE, mode)
            }
            ContextCompat.startForegroundService(context, intent)
        }

        fun pausePlayback(context: Context) {
            if (currentMode == "off") return
            isPaused = true
            val intent = Intent(context, AmbientSoundService::class.java).apply {
                action = ACTION_PAUSE
            }
            context.startService(intent)
        }

        fun resumePlayback(context: Context) {
            if (currentMode == "off") return
            isPaused = false
            val intent = Intent(context, AmbientSoundService::class.java).apply {
                action = ACTION_RESUME
            }
            ContextCompat.startForegroundService(context, intent)
        }

        fun stopServiceCleanly(context: Context) {
            currentMode = "off"
            isPaused = false
            try {
                context.stopService(Intent(context, AmbientSoundService::class.java))
            } catch (_: Exception) {
            }
        }

        fun modeTitle(mode: String): String = when (mode) {
            "rain" -> "🌧️ Soft Rain"
            "breeze" -> "🍃 Forest Breeze"
            "bowl" -> "🔔 Singing Bowl"
            else -> "🔇 Sound Off"
        }
    }

    @Volatile
    private var running = false
    private var synthThread: Thread? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        ensureChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PLAY_MODE -> {
                val requested = intent.getStringExtra(EXTRA_MODE) ?: "rain"
                if (requested !in PLAYABLE_MODES) {
                    shutdownSelf()
                    return START_NOT_STICKY
                }
                currentMode = requested
                isPaused = false
                promoteForeground()
                ensureAudioThread()
            }

            ACTION_PAUSE -> {
                if (currentMode == "off") {
                    shutdownSelf()
                    return START_NOT_STICKY
                }
                isPaused = true
                updateForegroundNotification()
            }

            ACTION_RESUME -> {
                if (currentMode == "off") {
                    shutdownSelf()
                    return START_NOT_STICKY
                }
                isPaused = false
                promoteForeground()
                ensureAudioThread()
            }

            ACTION_TOGGLE_PAUSE -> {
                if (currentMode == "off") {
                    shutdownSelf()
                    return START_NOT_STICKY
                }
                isPaused = !isPaused
                updateForegroundNotification()
                if (!isPaused) ensureAudioThread()
            }

            ACTION_NEXT_MODE -> {
                val idx = PLAYABLE_MODES.indexOf(currentMode)
                currentMode = PLAYABLE_MODES[(idx + 1) % PLAYABLE_MODES.size]
                isPaused = false
                updateForegroundNotification()
                ensureAudioThread()
            }

            ACTION_STOP -> {
                shutdownSelf()
                return START_NOT_STICKY
            }

            else -> {
                if (currentMode in PLAYABLE_MODES) {
                    promoteForeground()
                    ensureAudioThread()
                } else {
                    shutdownSelf()
                    return START_NOT_STICKY
                }
            }
        }
        return START_STICKY
    }

    override fun onDestroy() {
        running = false
        currentMode = "off"
        isPaused = false
        try {
            synthThread?.interrupt()
            synthThread = null
        } catch (_: Exception) {
        }
        super.onDestroy()
    }

    private fun shutdownSelf() {
        running = false
        currentMode = "off"
        isPaused = false
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Ambient Nature Soundscapes",
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    description = "Playback controls for moTway8 calming background soundscapes"
                    setShowBadge(false)
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    private fun buildNotification(): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val openPending = PendingIntent.getActivity(
            this,
            7801,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val nextIntent = Intent(this, AmbientSoundService::class.java).apply {
            action = ACTION_NEXT_MODE
        }
        val nextPending = PendingIntent.getService(
            this,
            7802,
            nextIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val toggleIntent = Intent(this, AmbientSoundService::class.java).apply {
            action = ACTION_TOGGLE_PAUSE
        }
        val togglePending = PendingIntent.getService(
            this,
            7803,
            toggleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, AmbientSoundService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this,
            7804,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stateLabel = if (isPaused) "Paused" else "Playing in background"
        val toggleLabel = if (isPaused) "Resume" else "Pause"

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher_round)
            .setColor(Color.parseColor("#369369"))
            .setContentTitle("${modeTitle(currentMode)} • $stateLabel")
            .setContentText("moTway8 Mindful Soundscape")
            .setOngoing(!isPaused)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(openPending)
            .addAction(0, toggleLabel, togglePending)
            .addAction(0, "Next Sound", nextPending)
            .addAction(0, "Stop", stopPending)
            .build()
    }

    private fun promoteForeground() {
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun updateForegroundNotification() {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification())
    }

    private fun ensureAudioThread() {
        if (running && synthThread?.isAlive == true) return
        running = true
        synthThread = Thread({ runAudioSynthesisLoop() }, "MoTwayAudioSynth").apply {
            priority = Thread.NORM_PRIORITY
            start()
        }
    }

    private fun runAudioSynthesisLoop() {
        val sampleRate = 24000
        val chunkSamples = 1024
        val minBufBytes = AudioTrack.getMinBufferSize(
            sampleRate,
            AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT
        ).coerceAtLeast(chunkSamples * 4)

        val audioTrack = try {
            AudioTrack.Builder()
                .setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setAudioFormat(
                    AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(sampleRate)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build()
                )
                .setBufferSizeInBytes(minBufBytes)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build()
        } catch (_: Exception) {
            return
        }

        val buffer = ShortArray(chunkSamples)

        // Pink noise state (Soft Rain)
        var b0 = 0.0
        var b1 = 0.0
        var b2 = 0.0
        var b3 = 0.0
        var b4 = 0.0
        var b5 = 0.0
        var b6 = 0.0
        var rainLow = 0.0
        var rainHighPrevIn = 0.0
        var rainHighPrevOut = 0.0

        // Brown noise + resonant bandpass state (Forest Breeze)
        var brownLast = 0.0
        var bpBand = 0.0
        var bpLow = 0.0
        var lfoPhase = 0.0

        // Singing Bowl partial phases & strike envelope
        var p1 = 0.0
        var p2 = 0.0
        var p3 = 0.0
        var p4 = 0.0
        var bowlSamplePos = 0L
        val bowlPeriodSamples = (sampleRate * 6.8).toLong()

        var masterGain = 0.0
        var lastModeSeen = currentMode

        try {
            audioTrack.play()
            while (running && currentMode != "off") {
                if (isPaused && masterGain <= 0.0005) {
                    Thread.sleep(60)
                    continue
                }

                val activeMode = currentMode
                if (activeMode != lastModeSeen) {
                    lastModeSeen = activeMode
                    bowlSamplePos = 0L
                }

                val targetGain = if (isPaused) 0.0 else 0.28
                val step = 1.0 / (sampleRate * 0.35)

                for (i in 0 until chunkSamples) {
                    if (masterGain < targetGain) {
                        masterGain = (masterGain + step).coerceAtMost(targetGain)
                    } else if (masterGain > targetGain) {
                        masterGain = (masterGain - step).coerceAtLeast(targetGain)
                    }

                    val sample: Double = when (activeMode) {
                        "rain" -> {
                            val white = Random.nextDouble(-1.0, 1.0)
                            b0 = 0.99886 * b0 + white * 0.0555179
                            b1 = 0.99332 * b1 + white * 0.0750759
                            b2 = 0.96900 * b2 + white * 0.1538520
                            b3 = 0.86650 * b3 + white * 0.3104856
                            b4 = 0.55000 * b4 + white * 0.5329522
                            b5 = -0.7616 * b5 - white * 0.0168980
                            val pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
                            b6 = white * 0.115926

                            // Gentle highpass (~160 Hz) + lowpass (~1150 Hz)
                            val hp = 0.96 * (rainHighPrevOut + pink - rainHighPrevIn)
                            rainHighPrevIn = pink
                            rainHighPrevOut = hp
                            rainLow += 0.24 * (hp - rainLow)
                            rainLow
                        }

                        "breeze" -> {
                            val white = Random.nextDouble(-1.0, 1.0)
                            brownLast = (brownLast + 0.025 * white) / 1.025
                            val brown = brownLast * 2.8

                            lfoPhase += (2.0 * PI * 0.11) / sampleRate
                            if (lfoPhase > 2.0 * PI) lfoPhase -= 2.0 * PI
                            val centerFreq = 390.0 + 175.0 * sin(lfoPhase)
                            val f = 2.0 * sin(PI * centerFreq / sampleRate)
                            val q = 0.65

                            bpLow += f * bpBand
                            val high = brown - bpLow - q * bpBand
                            bpBand += f * high
                            bpBand * 0.85
                        }

                        "bowl" -> {
                            val tSec = bowlSamplePos.toDouble() / sampleRate
                            val attack = (tSec / 0.08).coerceAtMost(1.0)
                            val env = attack * exp(-tSec * 0.62)

                            p1 += (2.0 * PI * 216.0) / sampleRate
                            p2 += (2.0 * PI * 432.0) / sampleRate
                            p3 += (2.0 * PI * 433.1) / sampleRate
                            p4 += (2.0 * PI * 648.0) / sampleRate
                            if (p1 > 2.0 * PI) p1 -= 2.0 * PI
                            if (p2 > 2.0 * PI) p2 -= 2.0 * PI
                            if (p3 > 2.0 * PI) p3 -= 2.0 * PI
                            if (p4 > 2.0 * PI) p4 -= 2.0 * PI

                            bowlSamplePos = (bowlSamplePos + 1) % bowlPeriodSamples

                            val tone = 0.45 * sin(p1) + 0.28 * sin(p2) + 0.17 * sin(p3) + 0.10 * sin(p4)
                            tone * env * 0.95
                        }

                        else -> 0.0
                    }

                    val scaled = (sample * masterGain * 32767.0)
                        .coerceIn(-32767.0, 32767.0)
                        .toInt()
                        .toShort()
                    buffer[i] = scaled
                }

                audioTrack.write(buffer, 0, chunkSamples)
            }
        } catch (_: InterruptedException) {
        } catch (_: Exception) {
        } finally {
            try {
                audioTrack.stop()
                audioTrack.release()
            } catch (_: Exception) {
            }
        }
    }
}
