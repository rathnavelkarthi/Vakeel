package in.vakeelapp.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebView;
import androidx.annotation.NonNull;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final int REQ_RECORD_AUDIO_WEBVIEW = 4002;
    private static final int REQ_RECORD_AUDIO_SPEECH = 4003;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService nativeHttpPool = Executors.newCachedThreadPool();
    private final ConcurrentHashMap<String, Boolean> cancelledApiCalls = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, HttpURLConnection> activeApiConnections = new ConcurrentHashMap<>();
    private PermissionRequest pendingPermissionRequest;
    private SpeechRecognizer speechRecognizer;
    private String pendingSpeechLangTag;
    private int activeSpeechSessionId = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void load() {
        WebView preBridgeWebView = findViewById(com.getcapacitor.android.R.id.webview);
        if (preBridgeWebView != null) {
            preBridgeWebView.addJavascriptInterface(new VakeelNativeSpeech(), "__vakeelNativeSpeech");
            preBridgeWebView.addJavascriptInterface(new VakeelNativeApi(), "__vakeelNativeApi");
        }

        super.load();

        Bridge currentBridge = getBridge();
        WebView webView = currentBridge != null ? currentBridge.getWebView() : null;
        if (webView != null) {
            webView.setWebChromeClient(new VakeelWebChromeClient(currentBridge));
        }
    }

    @Override
    public void onDestroy() {
        destroySpeechRecognizer();
        for (HttpURLConnection conn : activeApiConnections.values()) {
            try {
                conn.disconnect();
            } catch (Exception ignored) {
            }
        }
        activeApiConnections.clear();
        cancelledApiCalls.clear();
        nativeHttpPool.shutdownNow();
        if (pendingPermissionRequest != null) {
            try {
                pendingPermissionRequest.deny();
            } catch (Exception ignored) {
            }
            pendingPermissionRequest = null;
        }
        super.onDestroy();
    }

    private boolean hasAudioPermission() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        boolean audioGranted = hasAudioPermission();

        if (requestCode == REQ_RECORD_AUDIO_WEBVIEW) {
            PermissionRequest req = pendingPermissionRequest;
            pendingPermissionRequest = null;
            if (req != null) {
                mainHandler.post(() -> {
                    try {
                        if (audioGranted) {
                            req.grant(req.getResources());
                        } else {
                            req.deny();
                        }
                    } catch (Exception ignored) {
                    }
                });
            }
            return;
        }

        if (requestCode == REQ_RECORD_AUDIO_SPEECH) {
            String langTag = pendingSpeechLangTag;
            pendingSpeechLangTag = null;
            if (audioGranted && langTag != null) {
                startSpeechRecognizerOnMain(langTag);
            } else if (!audioGranted) {
                dispatchNativeSpeechEvent("error", "Microphone permission denied");
            }
            return;
        }

        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    private class VakeelWebChromeClient extends BridgeWebChromeClient {

        VakeelWebChromeClient(Bridge bridge) {
            super(bridge);
        }

        @Override
        public void onPermissionRequest(final PermissionRequest request) {
            if (request == null) {
                return;
            }
            String[] resources = request.getResources();
            boolean requestsAudio = false;
            if (resources != null) {
                for (String res : resources) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                        requestsAudio = true;
                        break;
                    }
                }
            }

            if (requestsAudio) {
                if (hasAudioPermission()) {
                    mainHandler.post(() -> {
                        try {
                            request.grant(request.getResources());
                        } catch (Exception ignored) {
                        }
                    });
                } else {
                    if (pendingPermissionRequest != null) {
                        try {
                            pendingPermissionRequest.deny();
                        } catch (Exception ignored) {
                        }
                    }
                    pendingPermissionRequest = request;
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[] { Manifest.permission.RECORD_AUDIO, Manifest.permission.MODIFY_AUDIO_SETTINGS },
                        REQ_RECORD_AUDIO_WEBVIEW
                    );
                }
                return;
            }

            super.onPermissionRequest(request);
        }
    }

    private class VakeelNativeSpeech {

        @JavascriptInterface
        public void start(final String langTag) {
            mainHandler.post(() -> {
                if (isFinishing() || isDestroyed()) {
                    return;
                }
                if (!hasAudioPermission()) {
                    pendingSpeechLangTag = langTag != null ? langTag : "en-IN";
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[] { Manifest.permission.RECORD_AUDIO, Manifest.permission.MODIFY_AUDIO_SETTINGS },
                        REQ_RECORD_AUDIO_SPEECH
                    );
                    return;
                }
                startSpeechRecognizerOnMain(langTag);
            });
        }

        @JavascriptInterface
        public void stop() {
            mainHandler.post(() -> {
                if (speechRecognizer != null) {
                    try {
                        speechRecognizer.stopListening();
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void cancel() {
            mainHandler.post(() -> {
                activeSpeechSessionId++;
                pendingSpeechLangTag = null;
                if (speechRecognizer != null) {
                    try {
                        speechRecognizer.cancel();
                    } catch (Exception ignored) {
                    }
                }
            });
        }
    }

    private void startSpeechRecognizerOnMain(final String langTag) {
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            dispatchNativeSpeechEvent("error", "Speech recognition unavailable");
            return;
        }

        final int sessionId = ++activeSpeechSessionId;
        destroySpeechRecognizer();

        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this);
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle params) {}

            @Override
            public void onBeginningOfSpeech() {}

            @Override
            public void onRmsChanged(float rmsdB) {}

            @Override
            public void onBufferReceived(byte[] buffer) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onError(int error) {
                if (sessionId != activeSpeechSessionId) {
                    return;
                }
                dispatchNativeSpeechEvent("error", describeSpeechError(error));
            }

            @Override
            public void onResults(Bundle results) {
                if (sessionId != activeSpeechSessionId) {
                    return;
                }
                String text = extractFirstResult(results);
                if (!text.isEmpty()) {
                    dispatchNativeSpeechEvent("final", text);
                } else {
                    dispatchNativeSpeechEvent("end", "");
                }
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                if (sessionId != activeSpeechSessionId) {
                    return;
                }
                String text = extractFirstResult(partialResults);
                if (!text.isEmpty()) {
                    dispatchNativeSpeechEvent("partial", text);
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {}
        });

        String effectiveLang = (langTag != null && !langTag.trim().isEmpty()) ? langTag.trim() : "en-IN";
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, effectiveLang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, effectiveLang);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());

        try {
            speechRecognizer.startListening(intent);
        } catch (Exception ex) {
            dispatchNativeSpeechEvent("error", ex.getMessage() != null ? ex.getMessage() : "Unable to start speech recognizer");
        }
    }

    private void destroySpeechRecognizer() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
            } catch (Exception ignored) {
            }
            try {
                speechRecognizer.destroy();
            } catch (Exception ignored) {
            }
            speechRecognizer = null;
        }
    }

    private static String extractFirstResult(Bundle bundle) {
        if (bundle == null) {
            return "";
        }
        ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (matches == null || matches.isEmpty() || matches.get(0) == null) {
            return "";
        }
        return matches.get(0).trim();
    }

    private static String describeSpeechError(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "Audio recording error";
            case SpeechRecognizer.ERROR_CLIENT:
                return "Client error";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Microphone permission required";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Network error";
            case SpeechRecognizer.ERROR_NO_MATCH:
                return "No speech match";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "Recognizer busy";
            case SpeechRecognizer.ERROR_SERVER:
                return "Speech server error";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "No speech input";
            default:
                return "Speech recognition error (" + error + ")";
        }
    }

    private void dispatchNativeSpeechEvent(final String type, final String text) {
        mainHandler.post(() -> {
            if (bridge == null || bridge.getWebView() == null || isFinishing() || isDestroyed()) {
                return;
            }
            try {
                JSONObject detail = new JSONObject();
                detail.put("type", type);
                detail.put("text", text != null ? text : "");
                String js = "window.dispatchEvent(new CustomEvent('vakeel:native-stt', { detail: " + detail.toString() + " }));";
                bridge.getWebView().evaluateJavascript(js, null);
            } catch (Exception ignored) {
            }
        });
    }

    private void dispatchNativeApiEvent(final String callId, final String type, final String payload) {
        mainHandler.post(() -> {
            if (bridge == null || bridge.getWebView() == null || isFinishing() || isDestroyed()) {
                return;
            }
            try {
                JSONObject detail = new JSONObject();
                detail.put("id", callId);
                detail.put("type", type);
                detail.put("payload", payload != null ? payload : "");
                String js = "window.dispatchEvent(new CustomEvent('vakeel:native-api', { detail: " + detail.toString() + " }));";
                bridge.getWebView().evaluateJavascript(js, null);
            } catch (Exception ignored) {
            }
        });
    }

    private static byte[] readAllBytes(InputStream in) throws Exception {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        int n;
        while ((n = in.read(chunk)) != -1) {
            buffer.write(chunk, 0, n);
        }
        return buffer.toByteArray();
    }

    private static String extractDeltaText(JSONObject json) {
        JSONArray choices = json.optJSONArray("choices");
        if (choices == null || choices.length() == 0) {
            return "";
        }
        JSONObject first = choices.optJSONObject(0);
        if (first == null) {
            return "";
        }
        JSONObject delta = first.optJSONObject("delta");
        if (delta != null) {
            String c = delta.optString("content", "");
            if (!c.isEmpty()) {
                return c;
            }
        }
        JSONObject msg = first.optJSONObject("message");
        if (msg != null) {
            String c = msg.optString("content", "");
            if (!c.isEmpty()) {
                return c;
            }
            return msg.optString("reasoning_content", "");
        }
        return "";
    }

    private class VakeelNativeApi {

        @JavascriptInterface
        public boolean isConfigured() {
            return BuildConfig.STARTUP_API_KEY != null && !BuildConfig.STARTUP_API_KEY.isEmpty();
        }

        @JavascriptInterface
        public boolean hasCartesia() {
            return BuildConfig.CARTESIA_API_KEY != null && !BuildConfig.CARTESIA_API_KEY.isEmpty();
        }

        @JavascriptInterface
        public void cancelRequest(final String callId) {
            if (callId == null) {
                return;
            }
            cancelledApiCalls.put(callId, Boolean.TRUE);
            HttpURLConnection conn = activeApiConnections.remove(callId);
            if (conn != null) {
                nativeHttpPool.execute(() -> {
                    try {
                        conn.disconnect();
                    } catch (Exception ignored) {
                    }
                });
            }
        }

        @JavascriptInterface
        public void requestChat(final String callId, final String payloadJson) {
            if (callId == null || !isConfigured()) {
                dispatchNativeApiEvent(callId != null ? callId : "", "error", "Native chat API key not configured");
                return;
            }
            cancelledApiCalls.remove(callId);
            nativeHttpPool.execute(() -> {
                HttpURLConnection conn = null;
                try {
                    String base = BuildConfig.STARTUP_API_BASE != null && !BuildConfig.STARTUP_API_BASE.isEmpty()
                        ? BuildConfig.STARTUP_API_BASE.replaceAll("/+$", "")
                        : "https://startupapi.io/v1";
                    URL url = new URL(base + "/chat/completions");
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("POST");
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(25000);
                    conn.setDoOutput(true);
                    conn.setRequestProperty("Authorization", "Bearer " + BuildConfig.STARTUP_API_KEY);
                    conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
                    conn.setRequestProperty("Accept", "text/event-stream, application/json");
                    conn.setRequestProperty("User-Agent", "VakeelApp/1.0");
                    activeApiConnections.put(callId, conn);

                    byte[] bodyBytes = payloadJson.getBytes(StandardCharsets.UTF_8);
                    try (OutputStream os = conn.getOutputStream()) {
                        os.write(bodyBytes);
                    }

                    if (Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                        return;
                    }

                    int status = conn.getResponseCode();
                    String contentType = conn.getContentType() != null ? conn.getContentType().toLowerCase() : "";
                    if (status >= 400) {
                        InputStream errStream = conn.getErrorStream();
                        String errBody = errStream != null
                            ? new String(readAllBytes(errStream), StandardCharsets.UTF_8)
                            : "";
                        dispatchNativeApiEvent(callId, "error", "HTTP " + status + (errBody.isEmpty() ? "" : ": " + errBody));
                        return;
                    }

                    if (contentType.contains("text/event-stream")) {
                        StringBuilder accumulated = new StringBuilder();
                        try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                            String rawLine;
                            while ((rawLine = reader.readLine()) != null) {
                                if (Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                                    return;
                                }
                                String line = rawLine.trim();
                                if (!line.startsWith("data:")) {
                                    continue;
                                }
                                String payload = line.substring(5).trim();
                                if ("[DONE]".equals(payload)) {
                                    break;
                                }
                                try {
                                    JSONObject evt = new JSONObject(payload);
                                    String delta = extractDeltaText(evt);
                                    if (!delta.isEmpty()) {
                                        accumulated.append(delta);
                                        dispatchNativeApiEvent(callId, "chunk", delta);
                                    }
                                } catch (Exception ignored) {
                                }
                            }
                        }
                        if (Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                            return;
                        }
                        String full = accumulated.toString().trim();
                        if (full.isEmpty()) {
                            dispatchNativeApiEvent(callId, "error", "Empty stream completion");
                        } else {
                            dispatchNativeApiEvent(callId, "done", full);
                        }
                    } else {
                        String rawJson = new String(readAllBytes(conn.getInputStream()), StandardCharsets.UTF_8);
                        if (Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                            return;
                        }
                        JSONObject parsed = new JSONObject(rawJson);
                        String text = extractDeltaText(parsed).trim();
                        if (text.isEmpty()) {
                            dispatchNativeApiEvent(callId, "error", "Empty completion");
                        } else {
                            dispatchNativeApiEvent(callId, "chunk", text);
                            dispatchNativeApiEvent(callId, "done", text);
                        }
                    }
                } catch (Exception ex) {
                    if (!Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                        dispatchNativeApiEvent(callId, "error", ex.getMessage() != null ? ex.getMessage() : "Native chat error");
                    }
                } finally {
                    activeApiConnections.remove(callId);
                    cancelledApiCalls.remove(callId);
                    if (conn != null) {
                        try {
                            conn.disconnect();
                        } catch (Exception ignored) {
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void requestTts(final String callId, final String payloadJson) {
            if (callId == null || !hasCartesia()) {
                dispatchNativeApiEvent(callId != null ? callId : "", "error", "Cartesia API key not configured");
                return;
            }
            cancelledApiCalls.remove(callId);
            nativeHttpPool.execute(() -> {
                HttpURLConnection conn = null;
                try {
                    String base = BuildConfig.CARTESIA_API_BASE != null && !BuildConfig.CARTESIA_API_BASE.isEmpty()
                        ? BuildConfig.CARTESIA_API_BASE.replaceAll("/+$", "")
                        : "https://api.cartesia.ai";
                    URL url = new URL(base + "/tts/bytes");
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("POST");
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(15000);
                    conn.setDoOutput(true);
                    conn.setRequestProperty("Authorization", "Bearer " + BuildConfig.CARTESIA_API_KEY);
                    conn.setRequestProperty("Cartesia-Version", "2025-04-16");
                    conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
                    conn.setRequestProperty("User-Agent", "VakeelApp/1.0");
                    activeApiConnections.put(callId, conn);

                    try (OutputStream os = conn.getOutputStream()) {
                        os.write(payloadJson.getBytes(StandardCharsets.UTF_8));
                    }

                    int status = conn.getResponseCode();
                    if (status >= 400) {
                        InputStream err = conn.getErrorStream();
                        String errBody = err != null ? new String(readAllBytes(err), StandardCharsets.UTF_8) : "";
                        dispatchNativeApiEvent(callId, "error", "Cartesia TTS HTTP " + status + (errBody.isEmpty() ? "" : ": " + errBody));
                        return;
                    }

                    byte[] audio = readAllBytes(conn.getInputStream());
                    if (Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                        return;
                    }
                    dispatchNativeApiEvent(callId, "tts", Base64.encodeToString(audio, Base64.NO_WRAP));
                } catch (Exception ex) {
                    if (!Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                        dispatchNativeApiEvent(callId, "error", ex.getMessage() != null ? ex.getMessage() : "Native TTS error");
                    }
                } finally {
                    activeApiConnections.remove(callId);
                    cancelledApiCalls.remove(callId);
                    if (conn != null) {
                        try {
                            conn.disconnect();
                        } catch (Exception ignored) {
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void requestStt(final String callId, final String base64Audio, final String mimeType, final String langCode) {
            if (callId == null || !hasCartesia()) {
                dispatchNativeApiEvent(callId != null ? callId : "", "error", "Cartesia API key not configured");
                return;
            }
            cancelledApiCalls.remove(callId);
            nativeHttpPool.execute(() -> {
                HttpURLConnection conn = null;
                try {
                    String base = BuildConfig.CARTESIA_API_BASE != null && !BuildConfig.CARTESIA_API_BASE.isEmpty()
                        ? BuildConfig.CARTESIA_API_BASE.replaceAll("/+$", "")
                        : "https://api.cartesia.ai";
                    URL url = new URL(base + "/stt");
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setRequestMethod("POST");
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(15000);
                    conn.setDoOutput(true);
                    String boundary = "----VakeelStt" + System.currentTimeMillis();
                    conn.setRequestProperty("Authorization", "Bearer " + BuildConfig.CARTESIA_API_KEY);
                    conn.setRequestProperty("Cartesia-Version", "2025-04-16");
                    conn.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + boundary);
                    conn.setRequestProperty("User-Agent", "VakeelApp/1.0");
                    activeApiConnections.put(callId, conn);

                    byte[] audioBytes = Base64.decode(base64Audio, Base64.DEFAULT);
                    String safeMime = (mimeType != null && !mimeType.isEmpty()) ? mimeType : "audio/webm";
                    String filename = safeMime.contains("mp4") ? "audio.mp4"
                        : safeMime.contains("ogg") ? "audio.ogg"
                        : safeMime.contains("wav") ? "audio.wav"
                        : "audio.webm";
                    String safeLang = (langCode != null && !langCode.isEmpty()) ? langCode : "en";

                    try (OutputStream os = conn.getOutputStream()) {
                        String filePart = "--" + boundary + "\r\n"
                            + "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n"
                            + "Content-Type: " + safeMime + "\r\n\r\n";
                        os.write(filePart.getBytes(StandardCharsets.UTF_8));
                        os.write(audioBytes);
                        os.write("\r\n".getBytes(StandardCharsets.UTF_8));

                        String modelPart = "--" + boundary + "\r\n"
                            + "Content-Disposition: form-data; name=\"model\"\r\n\r\nink-whisper\r\n";
                        os.write(modelPart.getBytes(StandardCharsets.UTF_8));

                        String langPart = "--" + boundary + "\r\n"
                            + "Content-Disposition: form-data; name=\"language\"\r\n\r\n" + safeLang + "\r\n"
                            + "--" + boundary + "--\r\n";
                        os.write(langPart.getBytes(StandardCharsets.UTF_8));
                    }

                    int status = conn.getResponseCode();
                    if (status >= 400) {
                        InputStream err = conn.getErrorStream();
                        String errBody = err != null ? new String(readAllBytes(err), StandardCharsets.UTF_8) : "";
                        dispatchNativeApiEvent(callId, "error", "Cartesia STT HTTP " + status + (errBody.isEmpty() ? "" : ": " + errBody));
                        return;
                    }

                    String body = new String(readAllBytes(conn.getInputStream()), StandardCharsets.UTF_8);
                    JSONObject parsed = new JSONObject(body);
                    dispatchNativeApiEvent(callId, "stt", parsed.optString("text", "").trim());
                } catch (Exception ex) {
                    if (!Boolean.TRUE.equals(cancelledApiCalls.get(callId))) {
                        dispatchNativeApiEvent(callId, "error", ex.getMessage() != null ? ex.getMessage() : "Native STT error");
                    }
                } finally {
                    activeApiConnections.remove(callId);
                    cancelledApiCalls.remove(callId);
                    if (conn != null) {
                        try {
                            conn.disconnect();
                        } catch (Exception ignored) {
                        }
                    }
                }
            });
        }
    }
}
