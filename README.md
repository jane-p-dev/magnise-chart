# Magnise Test - Financial Market Data Visualization

A modern Angular application for visualizing financial market data, including real-time price updates and interactive charts.

## Features

- **Instrument Selection**: Browse and select financial instruments by provider, kind, and symbol
- **Real-time Market Data**: Display current price and timestamp for selected instruments
- **Interactive Charts**: Visualize historical and real-time price data with lightweight-charts
- **Responsive Design**: Built with Angular Material for a clean, responsive user interface

## Project Structure

The application is organized into the following main components:

- **Subscribe Block**: Allows users to select financial instruments
- **Market Data**: Displays current price and timestamp for the selected instrument
- **Charting Data**: Visualizes price data in interactive charts

## Technologies Used

- **Angular 18.2.x**: Modern web framework for building the application
- **Angular Material**: UI component library for a consistent design
- **RxJS**: Reactive programming library for handling asynchronous data streams
- **Lightweight Charts**: Financial charting library for interactive visualizations
- **TypeScript**: Typed superset of JavaScript for improved code quality

## Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd magnise-test
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Start the development server:
   ```
   npm start
   ```
   
   This will start the application with the proxy configuration that routes API requests to the fintacharts.com platform.

4. Open your browser and navigate to `http://localhost:4200`

## Usage

1. Select a financial instrument from the Subscribe Block component
2. View the current price and timestamp in the Market Data component
3. Analyze historical and real-time price data in the Charting Data component

## Building for Production

To build the application for production:

```
npm run build
```

The build artifacts will be stored in the `dist/` directory.

## Running Tests

To execute the unit tests:

```
npm test
```

## Project Dependencies

- Angular core libraries (v18.2.x)
- Angular Material (v18.2.x)
- Lightweight Charts (v5.0.8)
- RxJS (v7.8.0)

## API Integration

This application integrates with the fintacharts.com platform API for:

- Fetching financial instruments data
- Retrieving real-time market data
- Accessing historical price information

The application uses a proxy configuration (proxy.conf.json) during development to route API requests to the fintacharts.com platform:

- `/api/*` endpoints are proxied to https://platform.fintacharts.com
- `/identity/*` endpoints are proxied to https://platform.fintacharts.com

Authentication is handled through bearer tokens provided by the AuthService.

## Environment Configuration

The application uses Angular environment files for configuration:

- `src/environments/environment.ts` - Development environment configuration
- `src/environments/environment.prod.ts` - Production environment configuration

These files contain sensitive information such as authentication credentials. When deploying the application, make sure to set up proper environment variables or secure these files appropriately.

Example environment configuration:

```typescript
export const environment = {
  production: false,
  auth: {
    DEFAULT_USERNAME: 'your-username',
    DEFAULT_PASSWORD: 'your-password'
  }
};
```

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
