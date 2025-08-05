# Fintacharts API Services

This directory contains Angular services for interacting with the Fintacharts API. These services are built based on the Postman collection located in `docs/postman`.

## Services Overview

### AuthService

The `AuthService` handles authentication with the Fintacharts API.

#### Features:
- Login with username and password
- Token management (storing and retrieving tokens)
- Token refresh functionality
- Logout functionality

#### Usage:
```typescript
import { AuthService } from './services';

// Inject the service in your component
constructor(private authService: AuthService) {}

// Login
this.authService.login('username', 'password')
  .subscribe(response => {
    console.log('Login successful', response);
  });

// Check if user is logged in
const isLoggedIn = this.authService.isLoggedIn();

// Get the current token
const token = this.authService.getToken();

// Logout
this.authService.logout();
```

### InstrumentsService

The `InstrumentsService` provides methods for retrieving instrument data from the API.

#### Features:
- List instruments with optional filters (provider, kind, symbol)
- List providers
- List exchanges

#### Usage:
```typescript
import { InstrumentsService } from './services';

// Inject the service in your component
constructor(private instrumentsService: InstrumentsService) {}

// List instruments
this.instrumentsService.listInstruments('oanda', 'forex')
  .subscribe(instruments => {
    console.log('Instruments:', instruments);
  });

// List providers
this.instrumentsService.listProviders()
  .subscribe(providers => {
    console.log('Providers:', providers);
  });

// List exchanges
this.instrumentsService.listExchanges('oanda')
  .subscribe(exchanges => {
    console.log('Exchanges:', exchanges);
  });
```

### BarsService

The `BarsService` provides methods for retrieving chart/bar data from the API.

#### Features:
- Get bars using count-back method
- Get bars using date-range method
- Get bars using time-back method

#### Usage:
```typescript
import { BarsService, Periodicity } from './services';

// Inject the service in your component
constructor(private barsService: BarsService) {}

// Get bars using count-back method
this.barsService.getBarsCountBack(
  'instrumentId',
  'oanda',
  1,
  'minute' as Periodicity,
  10
).subscribe(bars => {
  console.log('Bars:', bars);
});

// Get bars using date-range method
this.barsService.getBarsDateRange(
  'instrumentId',
  'oanda',
  1,
  'minute' as Periodicity,
  '2023-08-07',
  '2023-08-08'
).subscribe(bars => {
  console.log('Bars:', bars);
});

// Get bars using time-back method
this.barsService.getBarsTimeBack(
  'instrumentId',
  'oanda',
  1,
  'minute' as Periodicity,
  '1.00:00:00'
).subscribe(bars => {
  console.log('Bars:', bars);
});
```

## API Base URL

The base URL for the API is `https://platform.fintacharts.com`. This is configured in each service.

## Authentication

All API endpoints except the authentication endpoint require a valid token. The `AuthService` handles token management, and the other services use it to include the token in their requests.

## Error Handling

All services include error handling using RxJS operators. Errors are caught and transformed into user-friendly error messages.

## Types

The services include TypeScript interfaces for the API responses:

- `AuthResponse`: Response from the authentication endpoint
- `Instrument`: Instrument data
- `Provider`: Provider data
- `Exchange`: Exchange data
- `Bar`: Chart/bar data
- `Periodicity`: Type for bar periodicity (second, minute, hour, day, week, month)
