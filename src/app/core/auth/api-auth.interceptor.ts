import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

export const apiAuthInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(environment.apiUrl)) {
    return next(request);
  }

  const auth = inject(AuthService);
  let securedRequest = request.clone({ withCredentials: true });

  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
    const csrf = auth.getCsrfHeader();
    if (csrf !== null) {
      securedRequest = securedRequest.clone({
        setHeaders: { [csrf.name]: csrf.value },
      });
    }
  }

  return next(securedRequest);
};
