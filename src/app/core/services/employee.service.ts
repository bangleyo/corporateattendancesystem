import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {environment} from '../../environments/environment';
import {Employee} from '../models/employee.model';

// Interface untuk membungkus respon standar (GlobalResponseHandler)
interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  // Endpoint sesuai controller: /api/v1/employees
  private readonly apiUrl = `${environment.apiUrl || 'http://localhost:9191/api/v1'}/employees`;

  constructor(private http: HttpClient) {}

  /**
   * GET ALL EMPLOYEES
   * Backend: GET /api/v1/employees
   */
  getEmployees(): Observable<ApiResponse<Employee[]>> {
    return this.http.get<ApiResponse<Employee[]>>(this.apiUrl);
  }

  /**
   * GET BY CODE
   * Backend: GET /api/v1/employees/{code}
   */
  getEmployeeByCode(code: string): Observable<ApiResponse<Employee>> {
    return this.http.get<ApiResponse<Employee>>(`${this.apiUrl}/${code}`);
  }

  /**
   * DELETE (Soft Delete)
   * Backend: DELETE /api/v1/employees/{code}
   */
  deleteEmployee(code: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(`${this.apiUrl}/${code}`);
  }

  /**
   * CREATE: Mengirim CreateEmployeeRequestDTO (termasuk username/password)
   */
  createEmployee(data: any): Observable<ApiResponse<Employee>> {
    return this.http.post<ApiResponse<Employee>>(this.apiUrl, data);
  }

  /**
   * UPDATE: Mengirim UpdateEmployeeRequestDTO (tanpa username/password/role)
   */
  updateEmployee(code: string, data: any): Observable<ApiResponse<Employee>> {
    return this.http.put<ApiResponse<Employee>>(`${this.apiUrl}/${code}`, data);
  }
}
