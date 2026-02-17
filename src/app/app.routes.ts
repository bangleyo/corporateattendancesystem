import {Routes} from '@angular/router';
import {authGuard} from './core/services/auth.guard';
import {roleGuard} from './core/services/role.guard';
import {DashboardLayoutComponent} from './shared/layouts/dashboard-layout/dashboard-layout';
import {LoginComponent} from './features/login/login';
import {DashboardComponent} from './features/dashboard/dashboard';
import {ProfileComponent} from './features/profile/profile';
import {HRDashboardComponent} from './features/hr/dashboard/dashboard';
import {QRCodeComponent} from './features/hr/qrcode/qrcode';
import {HREmployeeComponent} from './features/hr/employee/employee';
import {EmployeeFormComponent} from './features/hr/employee/form/form';

export const routes: Routes = [
  // --- PUBLIC ROUTES ---
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },

  // --- PROTECTED ROUTES (Butuh Login) ---
  {
    path: '',
    component: DashboardLayoutComponent,
    canActivate: [authGuard],
    children: [

      { path: 'dashboard', component: DashboardComponent },
      { path: 'profile', component: ProfileComponent },

      {
        path: 'hr',
        canActivate: [roleGuard('HR')],
        children: [
          { path: 'dashboard', component: HRDashboardComponent },

          { path: 'qr-code', component: QRCodeComponent },

          { path: 'employee', component: HREmployeeComponent },
          { path: 'employee/form', component: EmployeeFormComponent },

          { path: 'profile', component: ProfileComponent },
        ]
      },

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  }
];
