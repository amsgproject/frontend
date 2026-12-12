import { Injectable } from '@angular/core';
import QRCode from 'qrcode';

/** Isole la bibliothèque de QR code : les tests injectent un faux générateur. */
@Injectable({ providedIn: 'root' })
export class GenerateurQr {
  /** Image PNG en data URL, avec une marge claire autour et une correction d'erreur moyenne. */
  generateImage(content: string): Promise<string> {
    return QRCode.toDataURL(content, { errorCorrectionLevel: 'M', margin: 2, width: 640 });
  }
}
