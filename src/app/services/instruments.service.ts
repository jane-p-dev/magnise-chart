import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from './auth.service';

export interface Instrument {
  id: string;
  symbol: string;
  name: string;
  provider: string;
  kind: string;
  exchange?: string;
  [key: string]: any; // For any additional properties
}

export interface Provider {
  id: string;
  name: string;
  [key: string]: any;
}

export interface Exchange {
  id: string;
  name: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class InstrumentsService {
  private readonly API_URL = '';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  /**
   * Get HTTP headers with authorization token
   */
  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  /**
   * List instruments with optional filters
   * @param provider - Provider filter (e.g., 'oanda')
   * @param kind - Kind filter (e.g., 'forex')
   * @param symbol - Symbol filter (e.g., 'EUR/USD')
   * @param page - Page number for pagination
   * @param size - Page size for pagination
   */
  listInstruments(
    provider?: string,
    kind?: string,
    symbol?: string,
    page?: number,
    size?: number
  ): Observable<any> {
    const url = `${this.API_URL}/api/instruments/v1/instruments`;

    let params = new HttpParams();
    if (provider) params = params.set('provider', provider);
    if (kind) params = params.set('kind', kind);
    if (symbol) params = params.set('symbol', symbol);
    if (page) params = params.set('page', page.toString());
    if (size) params = params.set('size', size.toString());

    return this.http.get<Instrument[]>(url, {
      headers: this.getHeaders(),
      params
    }).pipe(
      catchError(error => {
        console.error('Error fetching instruments:', error);
        return throwError(() => new Error('Failed to fetch instruments'));
      })
    );
  }

  /**
   * List providers
   */
  listProviders(): Observable<Provider[]> {
    const url = `${this.API_URL}/api/instruments/v1/providers`;

    return this.http.get<Provider[]>(url, {
      headers: this.getHeaders()
    }).pipe(
      catchError(error => {
        console.error('Error fetching providers:', error);
        return throwError(() => new Error('Failed to fetch providers'));
      })
    );
  }

  /**
   * List exchanges with optional provider filter
   * @param provider - Provider filter
   */
  listExchanges(provider?: string): Observable<Exchange[]> {
    const url = `${this.API_URL}/api/instruments/v1/exchanges`;

    let params = new HttpParams();
    if (provider) params = params.set('provider', provider);

    return this.http.get<Exchange[]>(url, {
      headers: this.getHeaders(),
      params
    }).pipe(
      catchError(error => {
        console.error('Error fetching exchanges:', error);
        return throwError(() => new Error('Failed to fetch exchanges'));
      })
    );
  }
}
