package id.kontera.app;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BluetoothPermissionsPlugin.class);
        registerPlugin(KeluarAplikasiPlugin.class);
        registerPlugin(NotifikasiSiapPlugin.class);
        registerPlugin(InfoAplikasiPlugin.class);
        registerPlugin(MasukGooglePlugin.class);
        super.onCreate(savedInstanceState);

        // Tombol kembali HP tidak langsung menutup aplikasi: tampilan web yang
        // memunculkan peringatan "Keluar dari aplikasi?".
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null) getBridge().triggerWindowJSEvent("tombolKembali");
                else finish();
            }
        });
    }
}
