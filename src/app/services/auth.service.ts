import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError, of, firstValueFrom } from 'rxjs';
import { tap, catchError, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly API_URL = '';
  private readonly CLIENT_ID = 'app-cli';
  private readonly REALM = 'fintatech';

  // Credentials from environment configuration
  private readonly DEFAULT_USERNAME = environment.auth.DEFAULT_USERNAME;
  private readonly DEFAULT_PASSWORD = environment.auth.DEFAULT_PASSWORD;

  // Flag to prevent multiple simultaneous authentication attempts
  public authenticating = false;

  private tokenSubject = new BehaviorSubject<string | null>(null);
  public token$ = this.tokenSubject.asObservable();

  private refreshTokenSubject = new BehaviorSubject<string | null>(null);

  constructor(private http: HttpClient) {
    // Load tokens from localStorage if available
    const storedToken = localStorage.getItem('access_token');
    const storedRefreshToken = localStorage.getItem('refresh_token');

    if (storedToken) {
      this.tokenSubject.next(storedToken);
    }

    if (storedRefreshToken) {
      this.refreshTokenSubject.next(storedRefreshToken);
    }
  }

  /**
   * Login with username and password to get access token
   */
  login(username: string, password: string): Observable<AuthResponse> {
    const url = `${this.API_URL}/identity/realms/${this.REALM}/protocol/openid-connect/token`;

    const body = new HttpParams()
      .set('grant_type', 'password')
      .set('client_id', this.CLIENT_ID)
      .set('username', username)
      .set('password', password);

    const headers = new HttpHeaders()
      .set('Content-Type', 'application/x-www-form-urlencoded');

    return this.http.post<AuthResponse>(url, body.toString(), { headers })
      .pipe(
        tap(response => {
          this.tokenSubject.next(response.access_token);
          this.refreshTokenSubject.next(response.refresh_token);

          // Store tokens in localStorage
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('refresh_token', response.refresh_token);
        }),
        catchError(error => {
          console.error('Authentication error:', error);
          return throwError(() => new Error('Authentication failed. Please check your credentials.'));
        })
      );
  }

  /**
   * Refresh the access token using the refresh token
   */
  refreshToken(): Observable<AuthResponse> {
    const refreshToken = this.refreshTokenSubject.value;

    if (!refreshToken) {
      return throwError(() => new Error('No refresh token available'));
    }

    const url = `${this.API_URL}/identity/realms/${this.REALM}/protocol/openid-connect/token`;

    const body = new HttpParams()
      .set('grant_type', 'refresh_token')
      .set('client_id', this.CLIENT_ID)
      .set('refresh_token', refreshToken);

    const headers = new HttpHeaders()
      .set('Content-Type', 'application/x-www-form-urlencoded');

    return this.http.post<AuthResponse>(url, body.toString(), { headers })
      .pipe(
        tap(response => {
          this.tokenSubject.next(response.access_token);
          this.refreshTokenSubject.next(response.refresh_token);

          // Update tokens in localStorage
          localStorage.setItem('access_token', response.access_token);
          localStorage.setItem('refresh_token', response.refresh_token);
        }),
        catchError(error => {
          console.error('Token refresh error:', error);
          return throwError(() => new Error('Failed to refresh token. Please login again.'));
        })
      );
  }

  /**
   * Logout - clear tokens
   */
  logout(): void {
    this.tokenSubject.next(null);
    this.refreshTokenSubject.next(null);
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }

  /**
   * Silently authenticate using default credentials
   * This is used for automatic authentication when a token is needed
   */
  silentAuthenticate(): Observable<AuthResponse> {
    // If we're already authenticating, return an observable that will complete when authentication is done
    if (this.authenticating) {
      return this.token$.pipe(
        switchMap(token => {
          if (token) {
            return of({
              access_token: token,
              refresh_token: this.refreshTokenSubject.value || '',
              expires_in: 0,
              token_type: 'bearer'
            });
          }
          return throwError(() => new Error('Authentication in progress'));
        })
      );
    }

    // If we already have a token, return it
    if (this.tokenSubject.value) {
      return of({
        access_token: this.tokenSubject.value,
        refresh_token: this.refreshTokenSubject.value || '',
        expires_in: 0,
        token_type: 'bearer'
      });
    }

    // Set flag to prevent multiple simultaneous authentication attempts
    this.authenticating = true;

    // Use the login method with default credentials
    return this.login(this.DEFAULT_USERNAME, this.DEFAULT_PASSWORD)
      .pipe(
        tap(() => {
          console.log('Silent authentication successful');
          this.authenticating = false;
        }),
        catchError(error => {
          console.error('Silent authentication failed:', error);
          this.authenticating = false;
          return throwError(() => new Error('Silent authentication failed'));
        })
      );
  }

  /**
   * Decode a JWT token to get its payload
   * @param token JWT token to decode
   * @returns Decoded token payload or null if invalid
   */
  private decodeToken(token: string): any {
    try {
      // JWT tokens are made up of three parts: header.payload.signature
      // We only need the payload part which is the second part
      const payload = token.split('.')[1];
      // The payload is base64 encoded, so we need to decode it
      const decodedPayload = atob(payload);
      // Parse the decoded payload as JSON
      return JSON.parse(decodedPayload);
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  }

  /**
   * Check if a token is expired
   * @param token JWT token to check
   * @returns true if token is expired or invalid, false otherwise
   */
  private isTokenExpired(token: string): boolean {
    if (!token) {
      return true;
    }

    const decodedToken = this.decodeToken(token);
    if (!decodedToken) {
      return true;
    }

    // JWT exp claim is in seconds since epoch
    const expirationTime = decodedToken.exp * 1000; // Convert to milliseconds
    const currentTime = Date.now();

    // Add a buffer of 30 seconds to account for clock skew
    return expirationTime < (currentTime + 30000);
  }

  /**
   * Get the current access token
   * If no token exists or token is invalid, get a new token
   * @returns Valid access token or null if unable to get a valid token
   */
  getToken(): string | null {
    const token = this.tokenSubject.value;

    // If we don't have a token and we're not already authenticating, trigger silent authentication
    if (!token && !this.authenticating) {
      console.log('No token found, triggering silent authentication');
      // Start the authentication process in the background
      this.silentAuthenticate().subscribe({
        error: (err) => console.error('Background authentication failed:', err)
      });
      // Return null for now, the token will be available for subsequent calls
      return null;
    }

    // If we have a token, check if it's valid
    if (token && this.isTokenExpired(token)) {
      console.log('Token is expired, attempting to refresh');

      // If we're not already authenticating, try to refresh the token
      if (!this.authenticating) {
        this.authenticating = true;

        // Check if we have a refresh token
        if (this.refreshTokenSubject.value) {
          console.log('Using refresh token to get new access token');
          // Try to refresh the token
          this.refreshToken().subscribe({
            next: () => {
              console.log('Token refreshed successfully');
              this.authenticating = false;
            },
            error: (err) => {
              console.error('Token refresh failed, falling back to silent authentication:', err);
              // If refresh fails, try silent authentication
              this.silentAuthenticate().subscribe({
                next: () => {
                  console.log('Silent authentication successful after refresh failure');
                  this.authenticating = false;
                },
                error: (err) => {
                  console.error('Silent authentication failed after refresh failure:', err);
                  this.authenticating = false;
                }
              });
            }
          });
        } else {
          console.log('No refresh token available, using silent authentication');
          // If no refresh token, use silent authentication
          this.silentAuthenticate().subscribe({
            next: () => {
              console.log('Silent authentication successful');
              this.authenticating = false;
            },
            error: (err) => {
              console.error('Silent authentication failed:', err);
              this.authenticating = false;
            }
          });
        }
      }

      // Return null for now, the token will be available for subsequent calls
      return null;
    }

    return token;
  }

  /**
   * Check if user is logged in
   */
  isLoggedIn(): boolean {
    return !!this.tokenSubject.value;
  }
}
