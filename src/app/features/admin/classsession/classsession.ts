import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs';

// Gunakan Service & Model Baru
import { QrManagementService } from '../../../core/services/qr-management.service';
import { QrToken } from '../../../core/models/qr-token.model';

@Component({
  selector: 'app-class-session',
  templateUrl: './classsession.html',
  styleUrls: [
    '../../../../styles/shared/header.css',
    '../../../../styles/shared/course-card.css',
    '../../../../styles/shared/admin-pages.css'
  ],
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClassSessionComponent implements OnInit {

  // State sekarang menampung QrToken, bukan ClassSession
  activeToken: QrToken | null = null;

  loading = true;
  actionLoading = false;

  toastState = {
    show: false,
    message: '',
    type: 'success' as 'success' | 'error'
  };

  constructor(
    private qrService: QrManagementService, // Inject Service Baru
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCurrentQr();
  }

  /**
   * LOAD CURRENT QR
   * Mengambil token aktif dari backend.
   */
  loadCurrentQr(): void {
    this.loading = true;
    this.qrService.getCurrentQrToken()
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res) => {
          this.activeToken = res.data;
        },
        error: (err) => {
          console.error('Gagal memuat QR:', err);
          // Jika 404 (belum ada token), biarkan activeToken null agar UI menampilkan state kosong
          if (err.status !== 404) {
            this.showToast('Gagal memuat data QR Code.', 'error');
          }
        }
      });
  }

  /**
   * REGENERATE QR
   */
  regenerateQR(): void {
    if (!confirm('Generate QR baru? QR Code lama tidak akan berlaku lagi.')) {
      return;
    }

    this.actionLoading = true;
    this.qrService.regenerateQrToken()
      .pipe(finalize(() => {
        this.actionLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res) => {
          this.activeToken = res.data; // Update UI dengan token baru
          this.showToast('Token baru berhasil dibuat!', 'success');
        },
        error: (err) => {
          console.error('Regenerate failed:', err);
          this.showToast('Gagal membuat token baru.', 'error');
        }
      });
  }

  /**
   * DOWNLOAD QR IMAGE
   */
  downloadQR(): void {
    if (!this.activeToken || !this.activeToken.tokenCode) {
      this.showToast('Token belum tersedia.', 'error');
      return;
    }

    this.actionLoading = true;
    this.qrService.downloadQrImage(this.activeToken.tokenCode)
      .pipe(finalize(() => {
        this.actionLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (blob: Blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `QR_OFFICE_${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);

          this.showToast('QR Image berhasil diunduh.', 'success');
        },
        error: (err) => {
          this.showToast('Gagal mengunduh gambar QR.', 'error');
        }
      });
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastState = { show: true, message, type };
    this.cdr.detectChanges();
    setTimeout(() => {
      this.toastState.show = false;
      this.cdr.detectChanges();
    }, 3000);
  }
}
