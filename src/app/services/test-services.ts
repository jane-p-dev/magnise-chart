/**
 * This file demonstrates how to use the Fintacharts API services.
 * It's not meant to be executed directly, but serves as a reference for developers.
 */

import { AuthService, InstrumentsService, BarsService, Periodicity } from './index';
import { catchError, finalize, switchMap, tap } from 'rxjs/operators';
import { of } from 'rxjs';

/**
 * Example function demonstrating the usage of all services
 */
export function testServices(
  authService: AuthService,
  instrumentsService: InstrumentsService,
  barsService: BarsService
): void {
  // Step 1: Login to get authentication token
  const username = 'r_test@fintatech.com';
  const password = 'kisfiz-vUnvy9-sopnyv';

  console.log('Logging in...');

  authService.login(username, password)
    .pipe(
      tap(response => {
        console.log('Login successful!');
        console.log('Token:', response.access_token.substring(0, 20) + '...');
      }),

      // Step 2: Get list of instruments
      switchMap(() => {
        console.log('Fetching instruments...');
        return instrumentsService.listInstruments('oanda', 'forex');
      }),
      tap(instruments => {
        console.log(`Found ${instruments.length} instruments`);
        if (instruments.length > 0) {
          console.log('First instrument:', instruments[0]);
        }
      }),

      // Step 3: Get list of providers
      switchMap(() => {
        console.log('Fetching providers...');
        return instrumentsService.listProviders();
      }),
      tap(providers => {
        console.log(`Found ${providers.length} providers`);
        if (providers.length > 0) {
          console.log('First provider:', providers[0]);
        }
      }),

      // Step 4: Get list of exchanges
      switchMap(() => {
        console.log('Fetching exchanges...');
        return instrumentsService.listExchanges();
      }),
      tap(exchanges => {
        console.log(`Found ${exchanges.length} exchanges`);
        if (exchanges.length > 0) {
          console.log('First exchange:', exchanges[0]);
        }
      }),

      // Step 5: Get chart data using count-back method
      switchMap(() => {
        console.log('Fetching chart data (count-back)...');
        return barsService.getBarsCountBack(
          'ad9e5345-4c3b-41fc-9437-1d253f62db52', // Example instrument ID
          'oanda',
          1,
          'minute' as Periodicity,
          10
        );
      }),
      tap(bars => {
        console.log(`Found ${bars.length} bars (count-back)`);
        if (bars.length > 0) {
          console.log('First bar:', bars[0]);
        }
      }),

      // Step 6: Get chart data using date-range method
      switchMap(() => {
        console.log('Fetching chart data (date-range)...');
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        const startDate = yesterday.toISOString().split('T')[0]; // Format: YYYY-MM-DD

        return barsService.getBarsDateRange(
          'ad9e5345-4c3b-41fc-9437-1d253f62db52', // Example instrument ID
          'oanda',
          1,
          'minute' as Periodicity,
          startDate
        );
      }),
      tap(bars => {
        console.log(`Found ${bars.length} bars (date-range)`);
        if (bars.length > 0) {
          console.log('First bar:', bars[0]);
        }
      }),

      // Step 7: Get chart data using time-back method
      switchMap(() => {
        console.log('Fetching chart data (time-back)...');
        return barsService.getBarsTimeBack(
          'ad9e5345-4c3b-41fc-9437-1d253f62db52', // Example instrument ID
          'oanda',
          1,
          'minute' as Periodicity,
          '1.00:00:00' // 1 day
        );
      }),
      tap(bars => {
        console.log(`Found ${bars.length} bars (time-back)`);
        if (bars.length > 0) {
          console.log('First bar:', bars[0]);
        }
      }),

      // Handle errors
      catchError(error => {
        console.error('Error during service testing:', error);
        return of(null);
      }),

      // Cleanup
      finalize(() => {
        console.log('Test completed');
        // Logout when done
        authService.logout();
        console.log('Logged out');
      })
    )
    .subscribe();
}

/**
 * Example of how to use the services in a component
 */
/*
import { Component, OnInit } from '@angular/core';
import { AuthService, InstrumentsService, BarsService } from '../services';

@Component({
  selector: 'app-example',
  template: '<div>Example Component</div>'
})
export class ExampleComponent implements OnInit {
  constructor(
    private authService: AuthService,
    private instrumentsService: InstrumentsService,
    private barsService: BarsService
  ) {}

  ngOnInit(): void {
    // Call the test function
    testServices(this.authService, this.instrumentsService, this.barsService);
  }
}
*/
