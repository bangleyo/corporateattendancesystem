import {Component, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router} from '@angular/router';

import {AuthService} from '../../core/services/auth.service';
import {switchMap} from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  errorMessage: string = '';
  successMessage: string = '';
  isLoading: boolean = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(6)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      remember: [false]
    });
  }

  ngOnInit(): void {
    const savedUsername = localStorage.getItem('savedUsername');
    if (savedUsername) {
      this.loginForm.patchValue({ username: savedUsername, remember: true });
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.errorMessage = 'Mohon isi username dan kata sandi dengan benar.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    const { username, password, remember } = this.loginForm.value;

    this.authService.login({ username, password }).pipe(
      switchMap(() => this.authService.getMyInfo())
    ).subscribe({
      next: (response) => {
        this.handleSuccess(username, remember);
      },
      error: (err) => {
        this.isLoading = false;
        console.error(err);
        this.errorMessage = err.error?.message || 'Gagal login atau memuat data user.';
      }
    });
  }

  private handleSuccess(username: string, remember: boolean): void {
    this.successMessage = 'Login Berhasil! Mengalihkan...';

    if (remember) {
      localStorage.setItem('savedUsername', username);
    } else {
      localStorage.removeItem('savedUsername');
    }

    // Redirect
    setTimeout(() => {
      this.navigateByRole();
    }, 1500);
  }

  private navigateByRole(): void {
    const user = this.authService.getUser();

    if (!user || !user.role) {
      this.router.navigate(['/dashboard']);
      return;
    }

    const role = user.role.toUpperCase();

    switch (role) {
      case 'HR':
        this.router.navigate(['/hr/dashboard']);
        break;
      case 'STAFF':
        this.router.navigate(['/dashboard']);
        break;
      default:
        this.router.navigate(['/dashboard']);
        break;
    }
    this.isLoading = false;
  }
}
