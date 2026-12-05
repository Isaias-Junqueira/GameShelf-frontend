export interface AuthenticatedUser {
  username: string;
}

export interface CsrfTokenResponse {
  headerName: string;
  token: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export type RegisterRequest = LoginRequest;
