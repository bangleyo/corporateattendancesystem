import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import {Observable, tap} from 'rxjs';
import { environment } from '../../environments/environment';
import {EmployeeService} from './employee.service';
import {Employee} from '../models/employee.model';

export interface UserSession {
  username: string;
  role: 'ADMIN' | 'STUDENT' | 'LECTURER';
  name: string;
  nim?: string;
  major?: string; // Tambahkan major jika perlu
}

interface ApiResponse {
  status: string;
  data: Employee;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl || 'http://localhost:9191/api/v1'}/auth`;
  private readonly tokenKey = 'token';
  private readonly userKey = 'userSession';

  // Signal untuk reaktif update UI (TopBar, dll)
  readonly currentUser = signal<Employee | null>(this.getUserFromStorage());

  constructor(
    private http: HttpClient,
    private router: Router,
    private employeeService: EmployeeService
  ) {}

  getMyInfo(): Observable<ApiResponse> {
    return this.http.get<ApiResponse>(`${this.apiUrl}/getMyInfo`).pipe(
      tap((response: ApiResponse) => {
        if (response.status === 'success' && response.data) {
          // Update signal
          this.currentUser.set(response.data);
          // Simpan ke session storage
          this.saveSessionUser();
        }
      })
    );
  }

  login(credentials: { username: string; password: string }) {
    return this.http.post<any>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => {
        // Asumsi response backend: { status: 'success', data: { token: '...', role: '...', ... } }
        if (response.status === 'success' && response.data) {
          this.saveSession(response.data);
        }
      })
    );
  }

  logout(): void {
    sessionStorage.clear();
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  // --- Helper Methods ---

  private saveSession(data: any): void {
    sessionStorage.setItem(this.tokenKey, data.token);
  }

  private saveSessionUser(): void {
    // FIX: Gunakan kurung () untuk mengambil nilai dari Signal
    const userValue = this.currentUser();
    if (userValue) {
      sessionStorage.setItem(this.userKey, JSON.stringify(userValue));
    }
  }

  isAuthenticated(): boolean {
    return !!sessionStorage.getItem(this.tokenKey);
  }

  getToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  getUser(): Employee | null {
    return this.currentUser();
  }

  hasRole(requiredRole: string): boolean {
    const user = this.getUser();
    return user?.role === requiredRole;
  }

  private getUserFromStorage(): Employee | null {
    const userStr = sessionStorage.getItem(this.userKey);
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch (e) {
      return null;
    }
  }
}
