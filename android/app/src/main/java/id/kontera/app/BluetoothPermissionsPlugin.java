package id.kontera.app;

import android.Manifest;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

// Plugin dibuat sendiri karena @kduma-autoid/capacitor-bluetooth-printer tidak declare
// permissions di @CapacitorPlugin annotation, jadi runtime permission BLUETOOTH_SCAN /
// BLUETOOTH_CONNECT (wajib Android 12+) tidak pernah diminta ke user.
// Plugin ini expose checkPermissions() dan requestPermissions() ke JS supaya bisa
// dipanggil sebelum scan/connect.
@CapacitorPlugin(
    name = "BluetoothPermissions",
    permissions = {
        @Permission(
            alias = "bluetooth",
            strings = {
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_CONNECT
            }
        )
    }
)
public class BluetoothPermissionsPlugin extends Plugin {

    @Override
    @PluginMethod
    public void checkPermissions(PluginCall call) {
        // Android < 12: BLUETOOTH & BLUETOOTH_ADMIN adalah normal permissions
        // (auto-granted lewat manifest), jadi selalu granted.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            JSObject result = new JSObject();
            result.put("bluetooth", "granted");
            call.resolve(result);
            return;
        }
        JSObject result = new JSObject();
        result.put("bluetooth", getPermissionState("bluetooth").toString().toLowerCase());
        call.resolve(result);
    }

    @Override
    @PluginMethod
    public void requestPermissions(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            JSObject result = new JSObject();
            result.put("bluetooth", "granted");
            call.resolve(result);
            return;
        }
        if (getPermissionState("bluetooth") == PermissionState.GRANTED) {
            JSObject result = new JSObject();
            result.put("bluetooth", "granted");
            call.resolve(result);
            return;
        }
        requestPermissionForAlias("bluetooth", call, "permsCallback");
    }

    @PermissionCallback
    private void permsCallback(PluginCall call) {
        JSObject result = new JSObject();
        result.put("bluetooth", getPermissionState("bluetooth").toString().toLowerCase());
        call.resolve(result);
    }
}
