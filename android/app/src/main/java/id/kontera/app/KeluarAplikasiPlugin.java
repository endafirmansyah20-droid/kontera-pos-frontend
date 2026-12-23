package id.kontera.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Menutup aplikasi setelah pengguna menekan "Oke" di peringatan keluar (lihat KonfirmasiKeluar.jsx).
@CapacitorPlugin(name = "KeluarAplikasi")
public class KeluarAplikasiPlugin extends Plugin {

    @PluginMethod
    public void keluar(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> getActivity().finish());
    }
}
