import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {Employee} from '../models/employee.model';

interface ApiResponse {
  status: string;
  data: Employee[];
}

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly apiUrl = `${environment.apiUrl || 'http://localhost:9191/api/v1'}/employees`;

  constructor(private http: HttpClient) {}
}
