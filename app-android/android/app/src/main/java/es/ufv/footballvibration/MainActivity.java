package es.ufv.footballvibration;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // El plugin propio se registra antes de crear el puente con la web.
        registerPlugin(FootballVibrationPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
