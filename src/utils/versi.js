import { Capacitor } from '@capacitor/core';

// Nomor versi aplikasi. Naikkan setiap rilis, dan samakan dengan versionName di
// android/app/build.gradle serta TERBARU di backend src/utils/versi.js.
export const VERSI = '1.10';

const jenis = Capacitor.isNativePlatform() ? 'apk' : 'web';
export const HEADER_VERSI = `${jenis}/${VERSI}`;
export const NAMA_VERSI = `KonterA versi ${VERSI}`;
