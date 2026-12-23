package id.kontera.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Memberi tahu apakah APK ini dibuat dengan google-services.json (Firebase). Tanpa file itu,
// mendaftarkan notifikasi membuat aplikasi tertutup sendiri, jadi dicek dulu dari sini.
@CapacitorPlugin(name = "NotifikasiSiap")
public class NotifikasiSiapPlugin extends Plugin {

    @PluginMethod
    public void cek(PluginCall call) {
        int id = getContext().getResources().getIdentifier("google_app_id", "string", getContext().getPackageName());
        JSObject hasil = new JSObject();
        hasil.put("siap", id != 0);
        call.resolve(hasil);
    }
}
