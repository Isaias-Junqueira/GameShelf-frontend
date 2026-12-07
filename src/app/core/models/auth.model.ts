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

export interface RegisterRequest extends LoginRequest {
  email: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface LegacyEmailRequest extends LoginRequest {
  email: string;
}
