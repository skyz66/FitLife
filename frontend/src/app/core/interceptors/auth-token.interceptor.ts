import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TokenStorageService } from '../services/token-storage.service';

@Injectable()
export class AuthTokenInterceptor implements HttpInterceptor {
  constructor(
    private readonly tokenStorage: TokenStorageService,
    private readonly router: Router
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.tokenStorage.getToken();
    const shouldAttachToken = token !== null && token !== '' && this.isApiRequest(request.url);

    const requestToHandle = shouldAttachToken
      ? request.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`
          }
        })
      : request;

    return next.handle(requestToHandle).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 && this.tokenStorage.getToken()) {
          this.tokenStorage.clear();
          this.router.navigate(['/login']);
        }

        return throwError(() => error);
      })
    );
  }

  private isApiRequest(url: string): boolean {
    if (url.startsWith('/api/')) {
      return true;
    }

    return /\/api\//i.test(url);
  }
}

