import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

type QueryValue = string | number | boolean | null | undefined;
type QueryRecord = Record<string, QueryValue>;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl: string;

  constructor(private http: HttpClient) {
    this.baseUrl = this.resolveBaseUrl();
  }

  get<T>(path: string, options?: { params?: QueryRecord; headers?: HttpHeaders }): Observable<T> {
    return this.http.get<T>(this.url(path), {
      params: this.toHttpParams(options?.params),
      headers: options?.headers
    });
  }

  post<T>(path: string, body: unknown, options?: { params?: QueryRecord; headers?: HttpHeaders }): Observable<T> {
    return this.http.post<T>(this.url(path), body, {
      params: this.toHttpParams(options?.params),
      headers: options?.headers
    });
  }

  put<T>(path: string, body: unknown, options?: { params?: QueryRecord; headers?: HttpHeaders }): Observable<T> {
    return this.http.put<T>(this.url(path), body, {
      params: this.toHttpParams(options?.params),
      headers: options?.headers
    });
  }

  patch<T>(path: string, body: unknown, options?: { params?: QueryRecord; headers?: HttpHeaders }): Observable<T> {
    return this.http.patch<T>(this.url(path), body, {
      params: this.toHttpParams(options?.params),
      headers: options?.headers
    });
  }

  delete<T>(path: string, options?: { params?: QueryRecord; headers?: HttpHeaders }): Observable<T> {
    return this.http.delete<T>(this.url(path), {
      params: this.toHttpParams(options?.params),
      headers: options?.headers
    });
  }

  private url(path: string): string {
    if (/^https?:\/\//i.test(path)) {
      return path;
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}`;
  }

  private toHttpParams(params?: QueryRecord): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params)) {
      if (value === null || value === undefined || value === '') {
        continue;
      }
      httpParams = httpParams.set(key, String(value));
    }

    return httpParams;
  }

  private resolveBaseUrl(): string {
    const globalValue = (window as Window & { __FITLIFE_API_BASE_URL__?: string }).__FITLIFE_API_BASE_URL__;
    const localStorageValue = localStorage.getItem('fitlife_api_base_url') || undefined;
    const configured = globalValue || localStorageValue || 'http://localhost:8000';
    return configured.replace(/\/+$/, '');
  }
}

