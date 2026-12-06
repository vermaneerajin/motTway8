package com.motway.app

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  private var nativeBridge: MoTwayNativeBridge? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    ReminderScheduler.ensureNotificationChannel(this)
  }

  @SuppressLint("JavascriptInterface")
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(ReminderBridge(this), "MoTwayReminders")
    val bridge = MoTwayNativeBridge(this, webView)
    nativeBridge = bridge
    webView.addJavascriptInterface(bridge, "MoTwayNative")
  }

  override fun onDestroy() {
    nativeBridge?.shutdown()
    nativeBridge = null
    super.onDestroy()
  }
}
