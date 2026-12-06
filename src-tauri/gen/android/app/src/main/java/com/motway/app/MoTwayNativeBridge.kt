package com.motway.app

import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.speech.tts.TextToSpeech
import android.util.Base64
import android.view.HapticFeedbackConstants
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.FileProvider
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Locale

class MoTwayNativeBridge(
    private val activity: MainActivity,
    private val webView: WebView
) {
    companion object {
        private const val FAVORITES_PREFS = "motway8_favorites_prefs"
        private const val KEY_FAVORITES_JSON = "favorites_json"
    }

    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingSpeech: String? = null

    private fun ensureTts() {
        if (tts != null) return
        activity.runOnUiThread {
            if (tts == null) {
                tts = TextToSpeech(activity.applicationContext) { status ->
                    if (status == TextToSpeech.SUCCESS) {
                        tts?.let { engine ->
                            val langRes = engine.setLanguage(Locale.getDefault())
                            if (langRes == TextToSpeech.LANG_MISSING_DATA ||
                                langRes == TextToSpeech.LANG_NOT_SUPPORTED
                            ) {
                                engine.setLanguage(Locale.US)
                            }
                            engine.setSpeechRate(0.88f)
                            engine.setPitch(0.98f)
                            ttsReady = true
                            pendingSpeech?.let { text ->
                                pendingSpeech = null
                                engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "motway8_quote")
                            }
                        }
                    }
                }
            }
        }
    }

    fun shutdown() {
        try {
            tts?.stop()
            tts?.shutdown()
            tts = null
            ttsReady = false
        } catch (_: Exception) {
        }
    }

    @JavascriptInterface
    fun shareQuoteImage(base64Png: String, caption: String): Boolean {
        return try {
            val cleanBase64 = base64Png.substringAfter("base64,", base64Png)
            val bytes = Base64.decode(cleanBase64, Base64.DEFAULT)
            val shareDir = File(activity.cacheDir, "shared_quotes")
            if (!shareDir.exists()) {
                shareDir.mkdirs()
            }
            val imageFile = File(shareDir, "motway8_quote.png")
            imageFile.writeBytes(bytes)

            val contentUri = FileProvider.getUriForFile(
                activity,
                "${activity.packageName}.fileprovider",
                imageFile
            )

            activity.runOnUiThread {
                val sendIntent = Intent(Intent.ACTION_SEND).apply {
                    type = "image/png"
                    putExtra(Intent.EXTRA_STREAM, contentUri)
                    if (caption.isNotBlank()) {
                        putExtra(Intent.EXTRA_TEXT, caption)
                    }
                    clipData = ClipData.newRawUri("moTway8 Quote", contentUri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                val chooser = Intent.createChooser(sendIntent, "Share Mindful Spark")
                activity.startActivity(chooser)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getFavoritesJson(): String {
        val prefs = activity.getSharedPreferences(FAVORITES_PREFS, Context.MODE_PRIVATE)
        return prefs.getString(KEY_FAVORITES_JSON, "[]") ?: "[]"
    }

    @JavascriptInterface
    fun saveFavoritesJson(jsonStr: String): String {
        val sanitized = JSONArray()
        val seen = HashSet<String>()
        try {
            val arr = JSONArray(jsonStr)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val quote = obj.optString("quote", "").trim()
                val author = obj.optString("author", "Timeless Wisdom").trim()
                    .ifEmpty { "Timeless Wisdom" }
                if (quote.isNotEmpty() && seen.add(quote)) {
                    sanitized.put(
                        JSONObject()
                            .put("quote", quote)
                            .put("author", author)
                    )
                }
            }
        } catch (_: Exception) {
        }
        val finalJson = sanitized.toString()
        activity.getSharedPreferences(FAVORITES_PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_FAVORITES_JSON, finalJson)
            .apply()
        return finalJson
    }

    @JavascriptInterface
    fun speakQuote(text: String): Boolean {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return false
        ensureTts()
        activity.runOnUiThread {
            val engine = tts
            if (engine != null && ttsReady) {
                engine.speak(trimmed, TextToSpeech.QUEUE_FLUSH, null, "motway8_quote")
            } else {
                pendingSpeech = trimmed
            }
        }
        return true
    }

    @JavascriptInterface
    fun stopSpeaking() {
        activity.runOnUiThread {
            pendingSpeech = null
            tts?.stop()
        }
    }

    @JavascriptInterface
    fun isSpeaking(): Boolean {
        return try {
            tts?.isSpeaking == true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun hapticTick() {
        activity.runOnUiThread {
            webView.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
        }
    }

    @JavascriptInterface
    fun setSoundscape(mode: String): String {
        val clean = mode.trim().lowercase(Locale.ROOT)
        AmbientSoundService.startOrUpdateMode(activity.applicationContext, clean)
        return getSoundStateJson()
    }

    @JavascriptInterface
    fun pauseSoundscape(): String {
        AmbientSoundService.pausePlayback(activity.applicationContext)
        return getSoundStateJson()
    }

    @JavascriptInterface
    fun resumeSoundscape(): String {
        AmbientSoundService.resumePlayback(activity.applicationContext)
        return getSoundStateJson()
    }

    @JavascriptInterface
    fun stopSoundscape(): String {
        AmbientSoundService.stopServiceCleanly(activity.applicationContext)
        return getSoundStateJson()
    }

    @JavascriptInterface
    fun getSoundStateJson(): String {
        return JSONObject()
            .put("mode", AmbientSoundService.currentMode)
            .put("paused", AmbientSoundService.isPaused)
            .toString()
    }
}
