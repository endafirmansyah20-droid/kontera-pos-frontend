package id.kontera.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Login Google dibuka di browser HP, lalu browser kembali ke aplikasi lewat id.kontera.app://masuk?kode=...
@CapacitorPlugin(name = "MasukGoogle")
public class MasukGooglePlugin extends Plugin {
    private static final String HALAMAN = "https://kontera.id/masuk-google?t=";

    @Override
    public void load() {
        Intent awal = getActivity().getIntent();
        // Dibuka lagi dari daftar aplikasi terakhir: kode lama tidak diproses ulang.
        if (awal != null && (awal.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) terima(awal);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        terima(intent);
    }

    private void terima(Intent intent) {
        Uri alamat = intent.getData();
        if (alamat == null || !"id.kontera.app".equals(alamat.getScheme()) || !"masuk".equals(alamat.getHost())) return;
        String kode = alamat.getQueryParameter("kode");
        if (kode == null) return;
        JSObject data = new JSObject();
        data.put("kode", kode);
        // Disimpan sampai halaman login siap mendengarkan.
        notifyListeners("kembali", data, true);
    }

    @PluginMethod
    public void buka(PluginCall call) {
        String tantangan = call.getString("tantangan", "");
        if (tantangan == null || !tantangan.matches("[0-9a-f]{64}")) {
            call.reject("Permintaan login tidak sah");
            return;
        }
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(HALAMAN + tantangan)));
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Browser tidak ditemukan di HP ini");
        }
    }
}
