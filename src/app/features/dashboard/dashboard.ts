import {ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {CommonModule, DatePipe, registerLocaleData} from '@angular/common';
import localeId from '@angular/common/locales/id'; // Import locale Indonesia
import {finalize} from 'rxjs';
import jsQR from 'jsqr';

// Ganti import service sesuai struktur project Anda
import {AttendanceService} from '../../core/services/attendance.service';
import {DailyAttendance} from '../../core/models/daily_attendance.model';
import {HttpClient} from '@angular/common/http';

// Register locale ID untuk format tanggal
registerLocaleData(localeId, 'id-ID');

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  styleUrls: [
    '../../../styles/shared/header.css',
    '../../../styles/shared/qr-modal.css',
    '../../../styles/shared/course-card.css', // Kita reuse style card yang lama
    '../../../styles/shared/student.pages.css',
  ],
  standalone: true,
  imports: [CommonModule]
})
export class DashboardComponent implements OnInit, OnDestroy {
  // Data State
  attendanceData: DailyAttendance | null = null;
  isLoading = true;
  today = new Date();
  locationName: string = '-';

  // Logic State
  // CLOCK_IN = Belum absen masuk
  // CLOCK_OUT = Sudah masuk, belum pulang
  // COMPLETED = Sudah masuk dan pulang
  currentAction: 'CLOCK_IN' | 'CLOCK_OUT' | 'COMPLETED' = 'CLOCK_IN';

  // Scanner State
  showQrModal = false;
  scannerStatusText = 'Memulai scanner...';

  toastState = {
    show: false,
    message: '',
    type: 'success' as 'success' | 'error'
  };

  @ViewChild('qrVideo') qrVideoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('qrCanvas') qrCanvasRef!: ElementRef<HTMLCanvasElement>;

  private scannerInterval: any;

  constructor(
    private attendanceService: AttendanceService, // Pastikan Service ini ada
    private cdr: ChangeDetectorRef,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.fetchTodayAttendance();
  }

  ngOnDestroy(): void {
    this.stopScannerResources();
  }

  // --- API CALLS ---

  private fetchTodayAttendance(): void {
    this.isLoading = true;
    this.attendanceService.getTodayAttendance().subscribe({
      next: (response: any) => {
        // ... logic array/object check (seperti sebelumnya) ...
        if (Array.isArray(response.data)) {
          this.attendanceData = response.data.length > 0 ? response.data[0] : null;
        } else {
          this.attendanceData = response.data;
        }

        this.determineActionState();

        // 3. PANGGIL FUNGSI CONVERT ALAMAT DI SINI
        this.resolveLocationAddress();

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        // ... error handling
      }
    });
  }

  // Menentukan status tombol berdasarkan data yang ada
  private determineActionState(): void {
    // 1. Jika Data Kosong ATAU Belum ada jam masuk -> Tombol Absen Masuk
    if (!this.attendanceData || !this.attendanceData.clockInTime) {
      this.currentAction = 'CLOCK_IN';
    }
    // 2. Jika SUDAH ada jam masuk TAPI BELUM ada jam pulang -> Tombol Absen Pulang
    else if (this.attendanceData.clockInTime && !this.attendanceData.clockOutTime) {
      this.currentAction = 'CLOCK_OUT';
    }
    // 3. Jika dua-duanya ada -> Selesai
    else {
      this.currentAction = 'COMPLETED';
    }

    console.log('Current Action Set To:', this.currentAction); // Debugging
  }

  // --- SCANNER LOGIC ---

  openScanner(): void {
    if (this.currentAction === 'COMPLETED') return;

    this.showQrModal = true;
    setTimeout(() => this.initializeCamera(), 300);
  }

  closeScanner(): void {
    this.showQrModal = false;
    this.stopScannerResources();
    this.cdr.detectChanges();
  }

  private stopScannerResources(): void {
    if (this.scannerInterval) clearInterval(this.scannerInterval);

    const videoEl = this.qrVideoRef?.nativeElement;
    if (videoEl?.srcObject) {
      const stream = videoEl.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoEl.srcObject = null;
    }
  }

  private async initializeCamera(): Promise<void> {
    const videoEl = this.qrVideoRef?.nativeElement;
    if (!videoEl) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });

      videoEl.srcObject = stream;
      await videoEl.play();

      this.scannerStatusText = '✅ Kamera Siap';
      this.scannerInterval = setInterval(() => this.scanFrame(), 300);

    } catch (err: any) {
      this.scannerStatusText = `❌ Kamera Error: ${err.name}`;
      console.error(err);
    }
  }

  private scanFrame(): void {
    const video = this.qrVideoRef?.nativeElement;
    const canvas = this.qrCanvasRef?.nativeElement;

    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) return;

    const width = video.videoWidth;
    const height = video.videoHeight;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);

    const code = jsQR(imageData.data, width, height, { inversionAttempts: 'dontInvert' });

    if (code?.data) {
      this.handleQrDetected(code.data);
    }
  }

  // --- ATTENDANCE SUBMISSION ---

  private async handleQrDetected(qrToken: string): Promise<void> {
    clearInterval(this.scannerInterval);
    this.scannerStatusText = '⏳ Memproses data...';

    try {
      const { lat, lng } = await this.getCurrentLocation();

      // Tentukan Service Call berdasarkan Action saat ini
      let requestObs;
      if (this.currentAction === 'CLOCK_IN') {
        requestObs = this.attendanceService.clockIn(qrToken, lat, lng);
      } else {
        requestObs = this.attendanceService.clockOut(qrToken, lat, lng);
      }

      requestObs
        .pipe(finalize(() => this.closeScanner()))
        .subscribe({
          next: () => {
            const message = this.currentAction === 'CLOCK_IN' ? 'Berhasil Absen Masuk!' : 'Berhasil Absen Pulang!';
            this.showToast(message, 'success');
            this.fetchTodayAttendance(); // Refresh data untuk update tombol
          },
          error: (err) => {
            console.error('Attendance Error:', err);
            const msg = err.error?.data?.message || err.error?.message || 'Gagal memproses absensi.';
            this.showToast(msg, 'error');
          }
        });

    } catch (err) {
      this.showToast('Gagal mendeteksi lokasi GPS.', 'error');
      this.closeScanner();
    }
  }

  private getCurrentLocation(): Promise<{ lat: number, lng: number, accuracy: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject(new Error('GPS tidak didukung oleh browser ini.'));
      }

      const options = {
        enableHighAccuracy: true,
        timeout: 10000, // Maksimal menunggu 10 detik
        maximumAge: 0   // Jangan gunakan cache lokasi lama
      };

      // Kita butuh ID untuk menghentikan pencarian nanti
      let watchId: number;
      let hasResolved = false;

      // Fungsi untuk membersihkan watcher
      const cleanup = () => {
        if (watchId) navigator.geolocation.clearWatch(watchId);
      };

      // Mulai memantau posisi secara terus menerus
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          console.log(`Mencoba GPS... Akurasi: ${pos.coords.accuracy} meter`);

          // Kriteria: Jika akurasi di bawah 50 meter, kita anggap valid & cukup presisi
          if (pos.coords.accuracy < 50) {
            if (!hasResolved) {
              hasResolved = true;
              cleanup();
              resolve({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: pos.coords.accuracy
              });
            }
          }
        },
        (err) => {
          // Jangan reject dulu kalau error minor, tunggu timeout.
          // Kecuali permission denied.
          if (err.code === 1) { // PERMISSION_DENIED
            cleanup();
            reject(new Error('Izin lokasi ditolak.'));
          }
        },
        options
      );

      // Fallback: Jika setelah 5 detik tidak dapat akurasi tinggi,
      // paksa ambil lokasi terakhir yang didapat (walau kurang akurat) atau gunakan getCurrentPosition biasa
      setTimeout(() => {
        if (!hasResolved) {
          cleanup();
          // Coba ambil sekali lagi paksa (best effort)
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              console.warn('Waktu habis. Menggunakan lokasi best-effort:', pos.coords.accuracy, 'm');
              resolve({
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: pos.coords.accuracy
              });
            },
            (err) => reject(new Error('Gagal mendapatkan lokasi: Waktu habis.')),
            { enableHighAccuracy: true, timeout: 2000, maximumAge: 0 }
          );
        }
      }, 5000); // Tunggu maksimal 5 detik untuk mencari satelit
    });
  }

  private resolveLocationAddress(): void {
    if (!this.attendanceData) {
      this.locationName = '-';
      return;
    }

    // Prioritas: Tampilkan lokasi Pulang jika sudah pulang, jika belum tampilkan Masuk
    let lat: number | undefined;
    let lon: number | undefined;

    if (this.attendanceData.clockOutTime && this.attendanceData.clockOutLatitude) {
      lat = this.attendanceData.clockOutLatitude;
      lon = this.attendanceData.clockOutLongitude;
    } else if (this.attendanceData.clockInTime && this.attendanceData.clockInLatitude) {
      lat = this.attendanceData.clockInLatitude;
      lon = this.attendanceData.clockInLongitude;
    }

    if (lat && lon) {
      this.locationName = 'Memuat alamat...';

      // Menggunakan OpenStreetMap Nominatim API (Gratis)
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;

      this.http.get<any>(url).subscribe({
        next: (res) => {
          // Ambil nama jalan atau display_name
          // Tips: res.address.road biasanya nama jalan, res.display_name alamat lengkap
          const address = res.address;
          const shortAddress = [address.road, address.suburb, address.city]
            .filter(Boolean) // Hapus yang undefined
            .join(', ');

          this.locationName = shortAddress || res.display_name || 'Lokasi Tersimpan';
          this.cdr.detectChanges();
        },
        error: () => {
          this.locationName = `${lat}, ${lon}`; // Fallback ke koordinat jika API gagal
          this.cdr.detectChanges();
        }
      });
    } else {
      this.locationName = '-';
    }
  }

  // --- UI HELPERS ---

  getStatusLabel(): string {
    if (!this.attendanceData?.clockInTime) return 'Belum Absen';
    if (!this.attendanceData?.clockOutTime) return 'Sedang Bekerja';
    return 'Selesai';
  }

  getStatusClass(): string {
    if (!this.attendanceData?.clockInTime) return 'badge-pending'; // Perlu CSS badge-pending
    if (!this.attendanceData?.clockOutTime) return 'badge-working'; // Perlu CSS badge-working
    return 'badge-success'; // Perlu CSS badge-success
  }

  getButtonLabel(): string {
    switch (this.currentAction) {
      case 'CLOCK_IN': return 'Absen Masuk';
      case 'CLOCK_OUT': return 'Absen Pulang';
      case 'COMPLETED': return 'Sudah Selesai';
      default: return 'Loading...';
    }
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
