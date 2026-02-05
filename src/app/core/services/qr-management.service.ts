// src/app/core/services/qr-management.service.ts

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { QrToken } from '../models/qr-token.model';

// Definisikan bentuk response standar dari backend Anda
interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class QrManagementService {
  // Base URL ke Controller QRCodeController
  private apiUrl = `${environment.apiUrl || 'http://localhost:9191/api/v1'}/qr`;

  constructor(private http: HttpClient) {}

  /**
   * GET CURRENT QR
   * Mengambil data token yang sedang aktif saat ini.
   * Endpoint: GET /api/v1/qr/current
   */
  getCurrentQrToken(): Observable<ApiResponse<QrToken>> {
    return this.http.get<ApiResponse<QrToken>>(`${this.apiUrl}/current`);
  }

  /**
   * REGENERATE QR
   * Meminta backend membuat token baru (token lama jadi expired).
   * Endpoint: POST /api/v1/qr/regenerate
   */
  regenerateQrToken(): Observable<ApiResponse<QrToken>> {
    return this.http.post<ApiResponse<QrToken>>(`${this.apiUrl}/regenerate`, {});
  }

  /**
   * DOWNLOAD QR IMAGE
   * Mengunduh gambar PNG dari token.
   * Endpoint: GET /api/v1/qr/download/{kode}
   * (Ini sudah sesuai dengan QRCodeController Anda yang ada)
   */
  downloadQrImage(tokenCode: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/download/${tokenCode}`, {
      responseType: 'blob'
    });
  }
}
