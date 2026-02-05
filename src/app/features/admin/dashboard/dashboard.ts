import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { SharedTableComponent } from '../../../shared/table/table';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './dashboard.html',
  styleUrls: [
    '../../../../styles/shared/header.css',
    '../../../../styles/shared/admin-pages.css',
    '../../../shared/table/table.css'
  ],
  standalone: true,
  imports: [CommonModule, SharedTableComponent, FormsModule],
  providers: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardComponent implements OnInit {
  attendanceList: any[] = [];
  loading: boolean = false;

  // --- 1. UPDATE TIPE FILTER (Tambah YEARLY) ---
  filterType: 'DAILY' | 'MONTHLY' | 'YEARLY' = 'DAILY';

  // Default: Hari ini (Gunakan Local Date agar akurat)
  selectedDate: string = '';

  // Default: Bulan & Tahun ini
  selectedMonth: number = new Date().getMonth() + 1;
  selectedYear: number = new Date().getFullYear();

  months = [
    { val: 1, label: 'Januari' }, { val: 2, label: 'Februari' }, { val: 3, label: 'Maret' },
    { val: 4, label: 'April' }, { val: 5, label: 'Mei' }, { val: 6, label: 'Juni' },
    { val: 7, label: 'Juli' }, { val: 8, label: 'Agustus' }, { val: 9, label: 'September' },
    { val: 10, label: 'Oktober' }, { val: 11, label: 'November' }, { val: 12, label: 'Desember' }
  ];

  tableColumns = [
    { key: 'employeeName', label: 'Nama Karyawan' },
    { key: 'department', label: 'Departemen' },
    { key: 'date', label: 'Tanggal' },
    { key: 'clockInDisplay', label: 'Jam Masuk' },
    { key: 'clockOutDisplay', label: 'Jam Pulang' },
    { key: 'status', label: 'Status' }
  ];

  toastState = { show: false, message: '', type: 'success' as 'success' | 'error' };

  constructor(
    private attendanceService: AttendanceService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private datePipe: DatePipe
  ) { }

  ngOnInit(): void {
    // Set tanggal default
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    this.selectedDate = `${year}-${month}-${day}`;

    // Load data pertama kali saat halaman dibuka
    this.loadAttendanceData();
  }

  loadAttendanceData(): void {
    this.loading = true;
    this.attendanceList = [];

    let dateParam: string | undefined;
    let monthParam: number | undefined;
    let yearParam: number | undefined;

    // --- 2. UPDATE LOGIKA PARAMETER ---
    if (this.filterType === 'DAILY') {
      dateParam = this.selectedDate;
    } else if (this.filterType === 'MONTHLY') {
      monthParam = this.selectedMonth;
      yearParam = this.selectedYear;
    } else if (this.filterType === 'YEARLY') {
      // Jika tahunan, hanya kirim Tahun. Bulan & Tanggal undefined.
      yearParam = this.selectedYear;
    }

    this.attendanceService.getHistory('', this.filterType, dateParam, monthParam, yearParam).subscribe({
      next: (response: any) => {
        this.attendanceList = (response.data || []).map((item: any) => ({
          ...item,
          date: this.datePipe.transform(item.date, 'dd MMM yyyy'),
          clockInDisplay: item.clockInTime ? this.datePipe.transform(item.clockInTime, 'HH:mm') : '-',
          clockOutDisplay: item.clockOutTime ? this.datePipe.transform(item.clockOutTime, 'HH:mm') : '-',
          status: this.determineStatus(item.clockInTime, item.clockOutTime)
        }));

        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading attendance:', err);
        const msg = err.error?.data?.message || err.error?.message || 'Gagal memuat data absensi.';
        this.showToast(msg, 'error');
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private determineStatus(clockIn: string | null, clockOut: string | null): string {
    if (!clockIn) return 'Belum Hadir';
    if (clockIn && !clockOut) return 'Sedang Bekerja';
    return 'Selesai';
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastState = { show: true, message, type };
    this.cdr.detectChanges();
    setTimeout(() => { this.toastState.show = false; this.cdr.detectChanges(); }, 3000);
  }

  // ... imports dan kode lain ...

  downloadReport(): void {
    if (this.loading) return;
    this.loading = true; // Set loading agar user tidak klik 2x

    // 1. Siapkan Parameter (Logic sama persis dengan loadAttendanceData)
    let dateParam: string | undefined;
    let monthParam: number | undefined;
    let yearParam: number | undefined;

    if (this.filterType === 'DAILY') {
      dateParam = this.selectedDate;
    } else if (this.filterType === 'MONTHLY') {
      monthParam = this.selectedMonth;
      yearParam = this.selectedYear;
    } else if (this.filterType === 'YEARLY') {
      yearParam = this.selectedYear;
    }

    // 2. Panggil Service Export
    // Kita kirim '' (string kosong) sebagai employeeCode agar download data SEMUA karyawan
    this.attendanceService.exportReport('', this.filterType, dateParam, monthParam, yearParam)
      .subscribe({
        next: (blob: Blob) => {
          // 3. Buat URL Object dari Blob
          const url = window.URL.createObjectURL(blob);

          // 4. Buat Element Anchor (<a>) secara virtual untuk trigger download
          const a = document.createElement('a');
          a.href = url;

          // Nama File Dinamis
          const timestamp = new Date().getTime();
          a.download = `Laporan_Absensi_${this.filterType}_${timestamp}.xlsx`;

          // Trigger Klik
          document.body.appendChild(a);
          a.click();

          // Bersihkan
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);

          this.loading = false;
          this.showToast('Laporan berhasil diunduh', 'success');
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Download failed:', err);
          this.showToast('Gagal mengunduh laporan', 'error');
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }
}
