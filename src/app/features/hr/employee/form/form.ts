import {ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, ViewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule, NgForm} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {EmployeeService} from '../../../../core/services/employee.service';

type Mode = 'create' | 'edit';

@Component({
  selector: 'app-admin-student-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './form.html',
  styleUrls: [
    '../../../../../styles/shared/header.css',
    '../../../../../styles/shared/hr-pages.css'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeFormComponent implements OnInit {
  @ViewChild('employeeForm') employeeForm!: NgForm;

  // Struktur Data Form
  formData: any = {
    employeeCode: '',
    fullName: '',
    department: null,
    position: '',
    username: '',
    password: '',
    role: 'STAFF'
  };

  mode: Mode = 'create';
  isLoading = false;

  departments: string[] = ['IT', 'HR', 'Finance', 'Marketing', 'Operations'];
  roles: string[] = ['STAFF', 'HR'];

  toastState = {
    show: false,
    message: '',
    type: 'success' as 'success' | 'error'
  };

  constructor(
    private cdr: ChangeDetectorRef,
    private employeeService: EmployeeService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['code']) {
        this.mode = 'edit';
        this.loadEmployeeData(params['code']);
      }
    });
  }

  /**
   * Mengambil data detail karyawan untuk di-edit
   * Karena di tabel mungkin datanya tidak lengkap, sebaiknya fetch ulang by Code
   */
  private loadEmployeeData(code: string): void {
    this.isLoading = true;
    this.employeeService.getEmployeeByCode(code).subscribe({
      next: (res) => {
        const emp = res.data;
        this.formData = {
          employeeCode: emp.employeeCode,
          fullName: emp.fullName,
          department: emp.department,
          position: emp.position,
        };
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Gagal load employee:', err);
        this.showToast('Gagal memuat data karyawan.', 'error');
        this.back();
      }
    });
  }

  onSubmit(form: NgForm): void {
    if (form.invalid) return;
    this.mode === 'create' ? this.createEmployee() : this.updateEmployee();
  }

  resetForm(): void {
    this.employeeForm.resetForm();
    this.formData = {
      employeeCode: '', fullName: '', department: null, position: '',
      username: '', password: '', role: 'STAFF'
    };
    this.mode = 'create';
    this.cdr.detectChanges();
  }

  back(): void {
    this.router.navigate(['/hr/employee']);
  }

  private createEmployee(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.employeeService.createEmployee(this.formData)
      .subscribe({
        next: () => {
          this.showToast('Karyawan berhasil ditambahkan!', 'success');
          setTimeout(() => this.back(), 1500);
        },
        error: (err) => {
          console.error('Gagal create:', err);
          const msg = err.error?.message || 'Gagal menambah karyawan. Cek Username/NIK unik.';
          this.showToast(msg, 'error');
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  private updateEmployee(): void {
    this.isLoading = true;
    this.cdr.detectChanges();

    const updatePayload = {
      fullName: this.formData.fullName,
      department: this.formData.department,
      position: this.formData.position
    };

    this.employeeService.updateEmployee(this.formData.employeeCode, updatePayload)
      .subscribe({
        next: () => {
          this.showToast('Data karyawan berhasil diperbarui!', 'success');
          setTimeout(() => this.back(), 1500);
        },
        error: (err) => {
          console.error('Gagal update:', err);
          this.showToast('Gagal memperbarui data karyawan.', 'error');
          this.isLoading = false;
          this.cdr.detectChanges();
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
