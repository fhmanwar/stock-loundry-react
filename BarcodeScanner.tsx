import React, { useEffect, useRef } from "react";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { X, Camera } from "lucide-react";

interface BarcodeScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

const BarcodeScanner: React.FC<BarcodeScannerProps> = ({
  onScanSuccess,
  onClose,
}) => {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    // Basic initialization for react component
    scannerRef.current = new Html5QrcodeScanner(
      "qr-reader",
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.CODE_128,
        ],
      },
      /* verbose= */ false
    );

    scannerRef.current.render(
      (decodedText) => {
        onScanSuccess(decodedText);
      },
      (errorMessage) => {
        // quiet fail for scanning errors
      }
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch((error) => {
          console.error("Failed to clear html5QrcodeScanner", error);
        });
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-500/30">
              <Camera size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight dark:text-white uppercase leading-none">
                Scan Barang
              </h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                Arahkan Barcode ke Kamera
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-12 h-12 flex items-center justify-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-90"
          >
            <X size={24} className="text-slate-600 dark:text-slate-400" />
          </button>
        </div>

        <div className="p-6">
          <div
            id="qr-reader"
            className="overflow-hidden rounded-3xl border-4 border-slate-100 dark:border-slate-800"
          ></div>
          
          <div className="mt-8 flex flex-col gap-4">
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 p-6 rounded-3xl">
              <div className="flex gap-4">
                <div className="shrink-0 text-amber-500">
                  <Camera size={20} />
                </div>
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-200 leading-relaxed">
                  Pastikan kamera mendapatkan pencahayaan yang cukup. Scanner mendukung QR Code, Barcode EAN-13, dan Code 128.
                </p>
              </div>
            </div>
            
            <button
              onClick={onClose}
              className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black uppercase tracking-[0.2em] text-[10px] rounded-2xl shadow-xl hover:opacity-90 transition-all active:scale-95"
            >
              Batalkan Scanning
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BarcodeScanner;
