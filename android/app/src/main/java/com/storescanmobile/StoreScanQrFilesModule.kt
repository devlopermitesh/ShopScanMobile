package com.storescanmobile

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.pm.PackageManager
import android.os.Build
import android.os.Environment
import android.os.PersistableBundle
import android.provider.MediaStore
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.net.SocketTimeoutException
import java.net.URL
import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import javax.net.ssl.HttpsURLConnection

class StoreScanQrFilesModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  private class Job(val promise: Promise) {
    @Volatile var cancelled = false
    @Volatile var connection: HttpsURLConnection? = null
  }

  private val imageJobs = ConcurrentHashMap<String, Job>()
  private val saveJobs = ConcurrentHashMap<String, Job>()
  private val network = Executors.newFixedThreadPool(3)
  private val storage = Executors.newSingleThreadExecutor()

  override fun getName() = "StoreScanQrFiles"

  @Suppress("DEPRECATION")
  override fun getConstants(): Map<String, Any> {
    val constants = mutableMapOf<String, Any>("canSaveFiles" to (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q))
    try {
      val info = context.packageManager.getPackageInfo(context.packageName, 0)
      info.versionName?.let { constants["versionName"] = it }
      val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) info.longVersionCode else info.versionCode.toLong()
      constants["versionCode"] = code.toString()
    } catch (_: PackageManager.NameNotFoundException) {
      return constants
    }
    return constants
  }

  @ReactMethod
  fun copyText(value: String, promise: Promise) {
    UiThreadUtil.runOnUiThread {
      try {
        val clipboard = context.getSystemService(ClipboardManager::class.java)
          ?: throw IOException("Clipboard unavailable")
        val clip = ClipData.newPlainText("StoreScan link", value)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
          clip.description.extras = PersistableBundle().apply {
            putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
          }
        }
        clipboard.setPrimaryClip(clip)
        promise.resolve(null)
      } catch (_: Exception) {
        promise.reject("COPY_FAILED", "Could not copy the link")
      }
    }
  }

  @ReactMethod
  fun fetchFile(id: String, url: String, token: String, mime: String, timeoutMs: Double, maxBytes: Double, promise: Promise) {
    val job = Job(promise)
    if (imageJobs.putIfAbsent(id, job) != null) {
      promise.reject("INVALID_REQUEST", "A file request is already active")
      return
    }
    network.execute {
      try {
        if (job.cancelled) return@execute
        val endpoint = URL(url)
        require(endpoint.protocol == "https" && endpoint.userInfo == null && endpoint.ref == null)
        require(endpoint.host.isNotEmpty())
        require(when (mime) {
          PNG, SVG -> QR_DOWNLOAD.matches(endpoint.path)
          CSV -> endpoint.path == "/api/v1/reports/export"
          else -> false
        })
        require(BEARER_TOKEN.matches(token))
        val connection = endpoint.openConnection() as? HttpsURLConnection
          ?: throw IOException("HTTPS transport unavailable")
        job.connection = connection
        if (job.cancelled) return@execute
        val timeout = timeoutMs.toInt().coerceAtLeast(1)
        val limit = maxBytes.toInt().coerceIn(1, maxBytesFor(mime))
        connection.instanceFollowRedirects = false
        connection.useCaches = false
        connection.connectTimeout = timeout
        connection.readTimeout = timeout
        connection.requestMethod = "GET"
        connection.setRequestProperty("Accept", mime)
        connection.setRequestProperty("Authorization", "Bearer " + token)

        val status = connection.responseCode
        val type = connection.contentType.orEmpty().substringBefore(';').trim().lowercase()
        val result = Arguments.createMap().apply {
          putInt("status", status)
          putString("contentType", type)
          if (mime == CSV) putString("contentDisposition", connection.getHeaderField("Content-Disposition"))
        }
        if (status in 200..299 && type == mime) {
          if (connection.getHeaderField("Content-Length")?.toLongOrNull()?.let { it > limit } == true) {
            throw IOException("File exceeds the maximum size")
          }
          val data = connection.inputStream.use { readBounded(it, limit, job) }
          if (mime == PNG && !isPng(data)) throw IOException("Image is not a PNG")
          val body = when (mime) {
            PNG -> Base64.encodeToString(data, Base64.NO_WRAP)
            CSV -> Charsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
              .decode(ByteBuffer.wrap(data)).toString()
            else -> data.toString(Charsets.UTF_8)
          }
          result.putString("body", body)
        } else if (status >= 400 && type == "application/json") {
          val errorBody = connection.errorStream?.use { stream ->
            runCatching { readBounded(stream, 8192, job).toString(Charsets.UTF_8) }.getOrNull()
          }
          result.putString("errorBody", errorBody)
        }
        if (imageJobs.remove(id, job)) promise.resolve(result)
      } catch (_: SocketTimeoutException) {
        if (imageJobs.remove(id, job)) promise.reject("TIMEOUT", "File request timed out")
      } catch (_: IOException) {
        if (imageJobs.remove(id, job)) promise.reject("NETWORK_ERROR", "Could not read the file")
      } catch (_: Exception) {
        if (imageJobs.remove(id, job)) promise.reject("INVALID_REQUEST", "Could not load the file")
      } finally {
        job.connection?.disconnect()
      }
    }
  }

  @ReactMethod
  fun cancelFetch(id: String) {
    cancel(imageJobs, id)
  }

  @ReactMethod
  fun saveFile(id: String, filename: String, mime: String, body: String, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("EXPORT_UNAVAILABLE", "Downloads require Android 10 or newer")
      return
    }
    val extension = when (mime) {
      PNG -> "png"
      SVG -> "svg"
      CSV -> "csv"
      else -> ""
    }
    val safeName = if (mime == CSV) SAFE_REPORT_NAME else SAFE_QR_NAME
    if (extension.isEmpty() || !safeName.matches(filename) || !filename.endsWith("." + extension)) {
      promise.reject("INVALID_FILE", "Invalid file format or filename")
      return
    }
    val job = Job(promise)
    if (saveJobs.putIfAbsent(id, job) != null) {
      promise.reject("INVALID_REQUEST", "A file export is already active")
      return
    }
    storage.execute {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        writeDownload(id, job, filename, mime, body)
      }
    }
  }

  @android.annotation.TargetApi(Build.VERSION_CODES.Q)
  private fun writeDownload(id: String, job: Job, filename: String, mime: String, body: String) {
    var uri: android.net.Uri? = null
    var published = false
    val resolver = context.contentResolver
    try {
      if (job.cancelled) return
      val limit = maxBytesFor(mime)
      val maxEncodedLength = if (mime == PNG) ((limit + 2) / 3) * 4 else limit
      if (body.length > maxEncodedLength) throw IOException("File exceeds the maximum size")
      val data = if (mime == PNG) Base64.decode(body, Base64.DEFAULT) else body.toByteArray(Charsets.UTF_8)
      if (data.isEmpty() || data.size > limit || (mime == PNG && !isPng(data))) {
        throw IOException("Invalid file data")
      }
      val values = ContentValues().apply {
        put(MediaStore.MediaColumns.DISPLAY_NAME, filename)
        put(MediaStore.MediaColumns.MIME_TYPE, mime)
        put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/StoreScan")
        put(MediaStore.MediaColumns.IS_PENDING, 1)
      }
      val downloads = MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
      val destination = resolver.insert(downloads, values)
        ?: throw IOException("Could not create the download")
      uri = destination
      if (job.cancelled) return
      resolver.openOutputStream(destination, "w")?.use { it.write(data) }
        ?: throw IOException("Could not open the download")
      synchronized(job) {
        if (job.cancelled) return
        val ready = ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }
        if (resolver.update(destination, ready, null, null) != 1) throw IOException("Could not finalize the download")
        published = true
        if (saveJobs.remove(id, job)) job.promise.resolve(null)
      }
    } catch (_: Exception) {
      if (saveJobs.remove(id, job)) job.promise.reject("SAVE_FAILED", "Could not save the file")
    } finally {
      if (!published) uri?.let { destination ->
        runCatching { resolver.delete(destination, null, null) }
      }
    }
  }

  @ReactMethod
  fun cancelSave(id: String) {
    cancel(saveJobs, id)
  }

  private fun cancel(jobs: ConcurrentHashMap<String, Job>, id: String) {
    val job = jobs[id] ?: return
    synchronized(job) {
      if (!jobs.remove(id, job)) return
      job.cancelled = true
      job.promise.reject("CANCELLED", "Operation cancelled")
    }
    job.connection?.disconnect()
  }

  private fun readBounded(stream: InputStream, limit: Int, job: Job): ByteArray {
    val result = ByteArrayOutputStream()
    val buffer = ByteArray(8192)
    while (!job.cancelled) {
      val size = stream.read(buffer)
      if (size < 0) return result.toByteArray()
      if (result.size() + size > limit) throw IOException("Response exceeds the maximum size")
      result.write(buffer, 0, size)
    }
    throw IOException("Operation cancelled")
  }

  private fun isPng(data: ByteArray): Boolean {
    if (data.size < 24 || !PNG_HEADER.indices.all { data[it] == PNG_HEADER[it] }) return false
    val header = ByteBuffer.wrap(data, 16, 8)
    return header.int in 1..2048 && header.int in 1..2048
  }

  override fun invalidate() {
    imageJobs.keys.toList().forEach(::cancelFetch)
    saveJobs.keys.toList().forEach(::cancelSave)
    network.shutdownNow()
    storage.shutdownNow()
    super.invalidate()
  }

  companion object {
    private const val PNG = "image/png"
    private const val SVG = "image/svg+xml"
    private const val CSV = "text/csv"
    private val QR_DOWNLOAD = Regex("/api/v1/qr-codes/[A-Za-z0-9_-]+/download")
    private val BEARER_TOKEN = Regex("[A-Za-z0-9_.-]+")
    private val SAFE_QR_NAME = Regex("storescan-[a-z0-9-]+\\.(png|svg)")
    private val SAFE_REPORT_NAME = Regex("storescan-report-\\d{4}-\\d{2}-\\d{2}-to-\\d{4}-\\d{2}-\\d{2}\\.csv")
    private fun maxBytesFor(mime: String) = if (mime == CSV) 4 * 1024 * 1024 else 512 * 1024
    private val PNG_HEADER = byteArrayOf(-119, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82)
  }
}
