import {ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {Router} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {finalize} from 'rxjs';

import {SharedTableComponent} from '../../../shared/table/table';
import {Student} from '../../../core/models/student.model';
import {StudentService} from '../../../core/services/student.service';
import {Employee} from '../../../core/models/employee.model';
import {EmployeeService} from '../../../core/services/employee.service';

@Component({
  selector: 'app-admin-student',
  templateUrl: './student.html',
  styleUrls: [
    '../../../../styles/shared/header.css',
    '../../../shared/table/table.css',
    '../../../../styles/shared/admin-pages.css'
  ],
  standalone: true,
  imports: [CommonModule, FormsModule, SharedTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminStudentComponent implements OnInit {
  employees: Employee[] = [];
  loading = true;

  // Sesuaikan kolom dengan data Employee dari Backend
  tableColumns = [
    { key: 'fullName', label: 'Nama Karyawan' },
    { key: 'employeeCode', label: 'NIK / Kode' },
    { key: 'department', label: 'Departemen' },
    { key: 'position', label: 'Jabatan' }
  ];

  showDeleteModal = false;
  selectedEmployee: Employee | null = null;
  deleteLoading = false;

  toastState = {
    show: false,
    message: '',
    type: 'success' as 'success' | 'error'
  };

  constructor(
    private employeeService: EmployeeService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading = true;
    this.employeeService.getEmployees()
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (res) => {
          this.employees = res.data || [];
        },
        error: (err) => {
          console.error('Gagal memuat data karyawan:', err);
          this.showToast('Gagal memuat data karyawan.', 'error');
        }
      });
  }

  createEmployee(): void {
    // Arahkan ke form create employee
    this.router.navigate(['/admin/student/form']);
  }

  editEmployee(item: Employee): void {
    // Arahkan ke form edit, kirim parameter NIK (employeeCode)
    this.router.navigate(['/admin/student/form'], {
      queryParams: {
        code: item.employeeCode // Backend menggunakan 'code' untuk identifikasi
      }
    });
  }

  // Hapus "studentCourse" karena karyawan biasanya tidak punya KRS/Matkul
  // Jika butuh detail lain, bisa ditambahkan function viewDetail(item)

  deleteEmployee(item: Employee): void {
    this.selectedEmployee = item;
    this.showDeleteModal = true;
  }

  confirmDelete(): void {
    if (!this.selectedEmployee) return;

    this.deleteLoading = true;
    this.cdr.detectChanges();

    // Backend menggunakan 'employeeCode' untuk delete, bukan ID angka
    this.employeeService.deleteEmployee(this.selectedEmployee.employeeCode)
      .pipe(
        finalize(() => {
          this.deleteLoading = false;
          this.closeDeleteModal();
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.showToast('Data karyawan berhasil dinonaktifkan!', 'success');
          this.loadEmployees(); // Reload data
        },
        error: (err) => {
          console.error('Gagal menghapus karyawan:', err);
          this.showToast('Gagal menghapus data karyawan.', 'error');
        }
      });
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.selectedEmployee = null;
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
