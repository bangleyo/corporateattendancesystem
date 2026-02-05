import {Injectable} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {AttendanceDetail} from '../models/attendance.model';
import {map, Observable} from 'rxjs';
import {DailyAttendance} from '../models/daily_attendance.model';

// Interface untuk respon list (History)
interface ApiResponseList {
  status: string;
  data: DailyAttendance[];
}

// Interface untuk respon single (Clock In/Out/Today)
interface ApiResponseSingle {
  status: string;
  data: DailyAttendance | null;
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  // Sesuaikan endpoint dengan controller backend (/attendance)
  // Pastikan tidak double slash (misal: /api/v1/attendance)
  private apiUrl = `${environment.apiUrl || 'http://localhost:9191/api/v1'}/attendance`;

  constructor(private http: HttpClient) {}

  /**
   * Mengambil data absensi HARI INI saja.
   * Backend mengembalikan List, tapi kita map menjadi Single Object
   * agar mudah dipakai di Dashboard.
   */
  getTodayAttendance(): Observable<ApiResponseSingle> {
    // 1. Ambil tanggal hari ini berdasarkan Waktu Lokal (Browser/Laptop User)
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0'); // Ingat: getMonth() mulai dari 0
    const day = String(now.getDate()).padStart(2, '0');

    // Gabungkan menjadi format YYYY-MM-DD
    const today = `${year}-${month}-${day}`;

    // Debugging: Pastikan tanggal yang dikirim benar di console
    console.log('Requesting Attendance for Date:', today);

    // 2. Set parameter filter
    const params = new HttpParams()
      .set('filterType', 'DAILY')
      .set('date', today);

    // 3. Request ke Backend
    return this.http.get<ApiResponseSingle>(this.apiUrl, { params }).pipe(
      map(response => {
        // Pastikan response.data dicek apakah Array atau bukan
        // (Sesuai perbaikan sebelumnya agar Dashboard tidak error)
        let firstData = null;

        if (response.data) {
          firstData = response.data ? response.data : null;
        } else {
          firstData = response.data;
        }

        return {
          status: response.status,
          data: firstData
        };
      })
    );
  }

  /**
   * Melakukan Clock In (Absen Masuk)
   */
  clockIn(qrToken: string, latitude: number, longitude: number): Observable<any> {
    const body = {
      qrToken: qrToken,
      latitude: latitude,
      longitude: longitude
    };
    return this.http.post(`${this.apiUrl}/clock-in`, body);
  }

  /**
   * Melakukan Clock Out (Absen Pulang)
   */
  clockOut(qrToken: string, latitude: number, longitude: number): Observable<any> {
    const body = {
      qrToken: qrToken,
      latitude: latitude,
      longitude: longitude
    };
    return this.http.post(`${this.apiUrl}/clock-out`, body);
  }

  /**
   * (Opsional) Mengambil History Lengkap (Bulanan/Tahunan)
   */
  getHistory(
    employeeCode?: string,       // Opsional: Jika kosong = Semua User (Mode Admin/HR)
    filterType: string = 'DAILY',// Default DAILY
    date?: string,               // Opsional: YYYY-MM-DD
    month?: number,              // Opsional: 1-12
    year?: number                // Opsional: 2026
  ): Observable<ApiResponseList> {

    let params = new HttpParams().set('filterType', filterType);

    if (employeeCode != null) params = params.set('employeeCode', employeeCode);
    if (date) params = params.set('date', date);
    if (month) params = params.set('month', month.toString());
    if (year) params = params.set('year', year.toString());

    return this.http.get<ApiResponseList>(this.apiUrl, { params });
  }

  exportReport(
    employeeCode?: string,
    filterType: string = 'DAILY',
    date?: string,
    month?: number,
    year?: number
  ): Observable<Blob> { // Return type adalah Blob (File)

    let params = new HttpParams().set('filterType', filterType);

    if (employeeCode) params = params.set('employeeCode', employeeCode);
    if (date) params = params.set('date', date);
    if (month) params = params.set('month', month.toString());
    if (year) params = params.set('year', year.toString());

    // Endpoint khusus download (misal: /api/v1/attendance/export)
    // Pastikan endpoint ini sudah dibuat di Backend
    return this.http.get(`${this.apiUrl}/export`, {
      params,
      responseType: 'blob' // Wajib ada untuk download file
    });
  }
}
