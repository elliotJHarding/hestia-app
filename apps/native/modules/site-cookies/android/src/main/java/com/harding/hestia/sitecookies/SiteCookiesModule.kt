package com.harding.hestia.sitecookies

import android.webkit.CookieManager
import android.webkit.WebStorage
import androidx.webkit.CookieManagerCompat
import androidx.webkit.WebViewFeature
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class CookieLine : Record {
  @Field val url: String = ""
  @Field val line: String = ""
}

/** The cookies of the app's web views, also the HttpOnly ones, which no page can read or set. */
class SiteCookiesModule : Module() {
  private val cookies get() = CookieManager.getInstance()

  override fun definition() = ModuleDefinition {
    Name("SiteCookies")

    /**
     * Each cookie as in a Set-Cookie header. Nothing from an old web view, which does not say to which hosts a cookie
     * belongs: a guess could sign the member out.
     */
    AsyncFunction("read") { url: String ->
      if (WebViewFeature.isFeatureSupported(WebViewFeature.GET_COOKIE_INFO)) {
        CookieManagerCompat.getCookieInfo(cookies, url)
      } else {
        emptyList()
      }
    }.runOnQueue(Queues.MAIN)

    /** Resolves when the web view has all of them. A cookie that it refuses does not stop the others. */
    AsyncFunction("write") { lines: List<CookieLine>, promise: Promise ->
      var left = lines.size
      if (left == 0) promise.resolve(null)
      lines.forEach { cookie ->
        cookies.setCookie(cookie.url, cookie.line) { if (--left == 0) promise.resolve(null) }
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("clear") { promise: Promise ->
      WebStorage.getInstance().deleteAllData()
      cookies.removeAllCookies {
        cookies.flush()
        promise.resolve(null)
      }
    }.runOnQueue(Queues.MAIN)
  }
}
