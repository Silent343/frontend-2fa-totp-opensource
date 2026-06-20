import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AuthStore } from '../../application/auth/auth.store';

// Endpoints que nunca deben llevar el access token (todavía no existe, o son el propio refresh)
const PUBLIC_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/login/totp'];

/**
 * Nota de diseño: este interceptor reintenta UNA vez tras refrescar el token.
 * No implementa una cola para requests concurrentes (si 5 requests fallan con 401
 * al mismo tiempo, dispararía 5 refresh en paralelo). Para producción con tráfico
 * concurrente alto, se recomienda agregar un Subject que comparta el refresh en
 * curso entre todas las requests que lleguen mientras ya hay uno en progreso.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const isPublicEndpoint = PUBLIC_PATHS.some((path) => req.url.includes(path));
  const accessToken = authStore.accessToken();

  const authorizedReq =
    !isPublicEndpoint && accessToken
      ? req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
      : req;

  return next(authorizedReq).pipe(
    catchError((error: unknown) => {
      const isUnauthorized = error instanceof HttpErrorResponse && error.status === 401;

      if (!isUnauthorized || isPublicEndpoint) {
        return throwError(() => error);
      }

      return from(authStore.refreshSession()).pipe(
        switchMap(() => {
          const retriedReq = req.clone({
            setHeaders: { Authorization: `Bearer ${authStore.accessToken()}` },
          });
          return next(retriedReq);
        }),
        catchError((refreshError: unknown) => throwError(() => refreshError))
      );
    })
  );
};
