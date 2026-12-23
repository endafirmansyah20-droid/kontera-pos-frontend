package id.kontera.app;

import android.content.pm.PackageManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Memberi tahu versi APK yang terpasang, supaya pita "Perbarui" hanya muncul di versi lama.
@CapacitorPlugin(name = "InfoAplikasi")
public class InfoAplikasiPlugin extends Plugin {

    @PluginMethod
    public void versi(PluginCall call) {
        try {
            JSObject hasil = new JSObject();
            hasil.put("versi", getContext().getPackageManager()
                .getPackageInfo(getContext().getPackageName(), 0).versionName);
            call.resolve(hasil);
        } catch (PackageManager.NameNotFoundException e) {
            call.reject("Versi aplikasi tidak terbaca");
        }
    }
}
