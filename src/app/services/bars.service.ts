import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from './auth.service';

export interface Bar {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v?: number;
  [key: string]: any; // For any additional properties
}

export type Periodicity = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month';

@Injectable({
  providedIn: 'root'
})
export class BarsService {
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
   * Get bars using count-back method
   * @param instrumentId - ID of the instrument
   * @param provider - Provider name (e.g., 'oanda')
   * @param interval - Interval value (e.g., 1, 5, 15)
   * @param periodicity - Periodicity (e.g., 'minute', 'hour', 'day')
   * @param barsCount - Number of bars to retrieve
   */
  getBarsCountBack(
    instrumentId: string,
    provider: string,
    interval: number,
    periodicity: Periodicity,
    barsCount: number
  ): Observable<Bar[]> {
    const url = `${this.API_URL}/api/bars/v1/bars/count-back`;

    let params = new HttpParams()
      .set('instrumentId', instrumentId)
      .set('provider', provider)
      .set('interval', interval.toString())
      .set('periodicity', periodicity)
      .set('barsCount', barsCount.toString());

    return this.http.get<Bar[]>(url, {
      headers: this.getHeaders(),
      params
    }).pipe(
      catchError(error => {
        console.error('Error fetching bars (count-back):', error);
        return throwError(() => new Error('Failed to fetch bars'));
      })
    );
  }

  /**
   * Get bars using date-range method
   * @param instrumentId - ID of the instrument
   * @param provider - Provider name (e.g., 'oanda')
   * @param interval - Interval value (e.g., 1, 5, 15)
   * @param periodicity - Periodicity (e.g., 'minute', 'hour', 'day')
   * @param startDate - Start date (YYYY-MM-DD)
   * @param endDate - End date (YYYY-MM-DD), optional
   */
  getBarsDateRange(
    instrumentId: string,
    provider: string,
    interval: number,
    periodicity: Periodicity,
    startDate: string,
    endDate?: string
  ): Observable<Bar[]> {
    const url = `${this.API_URL}/api/bars/v1/bars/date-range`;

    let params = new HttpParams()
      .set('instrumentId', instrumentId)
      .set('provider', provider)
      .set('interval', interval.toString())
      .set('periodicity', periodicity)
      .set('startDate', startDate);

    if (endDate) {
      params = params.set('endDate', endDate);
    }

    return this.http.get<Bar[]>(url, {
      headers: this.getHeaders(),
      params
    }).pipe(
      catchError(error => {
        console.error('Error fetching bars (date-range):', error);
        return throwError(() => new Error('Failed to fetch bars'));
      })
    );
  }

  /**
   * Get bars using time-back method
   * @param instrumentId - ID of the instrument
   * @param provider - Provider name (e.g., 'oanda')
   * @param interval - Interval value (e.g., 1, 5, 15)
   * @param periodicity - Periodicity (e.g., 'minute', 'hour', 'day')
   * @param timeBack - Time back in format 'd.hh:mm:ss' (e.g., '1.00:00:00' for 1 day)
   */
  getBarsTimeBack(
    instrumentId: string,
    provider: string,
    interval: number,
    periodicity: Periodicity,
    timeBack: string
  ): Observable<Bar[]> {
    const url = `${this.API_URL}/api/data-consolidators/bars/v1/bars/time-back`;

    let params = new HttpParams()
      .set('instrumentId', instrumentId)
      .set('provider', provider)
      .set('interval', interval.toString())
      .set('periodicity', periodicity)
      .set('timeBack', timeBack);

    return this.http.get<Bar[]>(url, {
      headers: this.getHeaders(),
      params
    }).pipe(
      catchError(error => {
        console.error('Error fetching bars (time-back):', error);
        return throwError(() => new Error('Failed to fetch bars'));
      })
    );
  }
}
