import { Employee } from './employee.model';

export interface EmployeeTeamResponse {
  manager: Employee | null;
  teamMembers: Employee[];
}
