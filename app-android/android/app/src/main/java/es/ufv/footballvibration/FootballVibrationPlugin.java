package es.ufv.footballvibration;

import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.WindowManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Plugin nativo de Football Vibration. Da a la web lo que el navegador no puede:
 *  - vibrar(ms, amplitud): patrón de vibración con INTENSIDAD real (1–255) si el motor del móvil lo permite.
 *  - hablar(texto, volumen) / callar(): voz nativa de Android (TextToSpeech) en español.
 *  - pantallaEncendida(activa): mantiene la pantalla encendida durante el partido.
 *  - info(): qué admite este móvil.
 * Lo usa prototipo/js/nativo.js.
 */
@CapacitorPlugin(name = "FootballVibration")
public class FootballVibrationPlugin extends Plugin {

    private TextToSpeech voz;
    private volatile boolean vozLista = false;
    /** Llamadas de «hablar» pendientes: se resuelven cuando termina (o se corta) cada frase. */
    private final Map<String, PluginCall> pendientes = new ConcurrentHashMap<>();

    @Override
    public void load() {
        voz = new TextToSpeech(getContext(), estado -> {
            if (estado != TextToSpeech.SUCCESS) return;
            int idioma = voz.setLanguage(new Locale("es", "ES"));
            if (idioma == TextToSpeech.LANG_MISSING_DATA || idioma == TextToSpeech.LANG_NOT_SUPPORTED) {
                voz.setLanguage(new Locale("es"));
            }
            voz.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { terminar(id); }
                @Override public void onError(String id) { terminar(id); }
                @Override public void onStop(String id, boolean interrumpida) { terminar(id); }
            });
            vozLista = true;
        });
    }

    private void terminar(String id) {
        PluginCall call = pendientes.remove(id);
        if (call != null) call.resolve();
    }

    private Vibrator vibrador() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            VibratorManager gestor = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            return gestor != null ? gestor.getDefaultVibrator() : null;
        }
        return (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
    }

    private boolean controlIntensidad() {
        Vibrator v = vibrador();
        return v != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && v.hasAmplitudeControl();
    }

    /** ms: [vibra, pausa, vibra, …] como navigator.vibrate(). amplitud: 1–255. */
    @PluginMethod
    public void vibrar(PluginCall call) {
        JSArray ms = call.getArray("ms");
        int amplitud = Math.max(1, Math.min(255, call.getInt("amplitud", 255)));
        Vibrator v = vibrador();
        if (ms == null || ms.length() == 0) { call.reject("Patrón vacío"); return; }
        if (v == null || !v.hasVibrator()) { call.reject("Este móvil no tiene vibración"); return; }
        try {
            // Android empieza por una pausa: se añade un 0 delante.
            long[] tiempos = new long[ms.length() + 1];
            int[] amplitudes = new int[ms.length() + 1];
            tiempos[0] = 0;
            amplitudes[0] = 0;
            for (int i = 0; i < ms.length(); i++) {
                tiempos[i + 1] = Math.max(0, ms.getLong(i));
                amplitudes[i + 1] = (i % 2 == 0) ? amplitud : 0;   // posiciones pares del patrón web = vibración
            }
            v.cancel();
            boolean intensidad = controlIntensidad();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                VibrationEffect efecto = intensidad
                        ? VibrationEffect.createWaveform(tiempos, amplitudes, -1)
                        : VibrationEffect.createWaveform(tiempos, -1);
                v.vibrate(efecto);
            } else {
                v.vibrate(tiempos, -1);
            }
            JSObject r = new JSObject();
            r.put("intensidad", intensidad);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("No se ha podido vibrar", e);
        }
    }

    @PluginMethod
    public void hablar(PluginCall call) {
        String texto = call.getString("texto", "");
        if (!vozLista || voz == null) { call.reject("La voz todavía no está lista"); return; }
        float volumen = call.getFloat("volumen", 1f);
        Bundle parametros = new Bundle();
        parametros.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, Math.max(0f, Math.min(1f, volumen)));
        String id = UUID.randomUUID().toString();
        pendientes.put(id, call);
        // QUEUE_ADD: igual que speechSynthesis.speak(), las frases se ponen a la cola.
        int r = voz.speak(texto, TextToSpeech.QUEUE_ADD, parametros, id);
        if (r != TextToSpeech.SUCCESS) {
            pendientes.remove(id);
            call.reject("No se ha podido hablar");
        }
    }

    @PluginMethod
    public void callar(PluginCall call) {
        if (voz != null) voz.stop();
        for (String id : pendientes.keySet()) terminar(id);
        call.resolve();
    }

    @PluginMethod
    public void pantallaEncendida(PluginCall call) {
        boolean activa = call.getBoolean("activa", false);
        getActivity().runOnUiThread(() -> {
            if (activa) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }

    @PluginMethod
    public void info(PluginCall call) {
        Vibrator v = vibrador();
        JSObject r = new JSObject();
        r.put("vibracion", v != null && v.hasVibrator());
        r.put("intensidad", controlIntensidad());
        r.put("voz", vozLista);
        call.resolve(r);
    }

    @Override
    protected void handleOnDestroy() {
        if (voz != null) {
            voz.stop();
            voz.shutdown();
        }
        super.handleOnDestroy();
    }
}
