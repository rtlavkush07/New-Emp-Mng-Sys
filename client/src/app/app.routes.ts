import { Routes } from '@angular/router';
import { AuthComponent } from './auth/auth.component';
import { HrComponent } from './hr/hr.component';
import { ManagerComponent } from './manager/manager.component';
import { EmployeeComponent } from './employee/employee.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'auth',
    pathMatch: 'full'
  },
  {
    path: 'auth',
    component: AuthComponent
  },
  
{ path: 'hr', component: HrComponent },
{ path: 'manager', component: ManagerComponent },
{ path: 'employee', component: EmployeeComponent }
];
