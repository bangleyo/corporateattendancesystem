import {Injectable} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {map, Observable} from 'rxjs';
import {DailyAttendance} from '../models/daily_attendance.model';

interface ApiResponseList {
  status: string;
  data: DailyAttendance[];
}

interface ApiResponseSingle {
  status: string;
  data: DailyAttendance | null;
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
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
    const month = String(now.getMonth() + 1).padStart(2, '0');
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
   * Clock In (Absen Masuk)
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
   * Clock Out (Absen Pulang)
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
    employeeCode?: string,
    filterType: string = 'DAILY',
    date?: string,
    month?: number,
    year?: number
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
  ): Observable<Blob> {

    let params = new HttpParams().set('filterType', filterType);

    if (employeeCode) params = params.set('employeeCode', employeeCode);
    if (date) params = params.set('date', date);
    if (month) params = params.set('month', month.toString());
    if (year) params = params.set('year', year.toString());

    return this.http.get(`${this.apiUrl}/export`, {
      params,
      responseType: 'blob'
    });
  }
}
