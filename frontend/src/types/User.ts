export interface User {
  id: number;
  username: string;
  email?: string;
  phone?: string;
  address?: string;
  first_name?: string;
  last_name?: string;
  is_superuser: boolean;
}
