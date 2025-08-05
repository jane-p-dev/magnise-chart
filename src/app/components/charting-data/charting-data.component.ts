import {AfterViewInit, Component, ElementRef, OnDestroy, ViewChild} from '@angular/core';
import {MatCard, MatCardContent} from "@angular/material/card";
import {MatProgressSpinner} from "@angular/material/progress-spinner";
import {NgIf} from "@angular/common";
import {
    createChart,
    IChartApi,
    CandlestickData,
    CandlestickSeries
} from 'lightweight-charts';
import { BarsService, Bar, Periodicity } from '../../services';
import { catchError, finalize, of, Subscription, tap } from 'rxjs';
import { InstrumentSelectionService } from '../../services/instrument-selection.service';
import { RealTimeBarsService } from '../../services/real-time-bars.service';

/**
 * ChartingDataComponent is responsible for displaying financial charts with both historical and real-time data.
 *
 * The component uses two different data sources:
 * 1. REST API (via BarsService) for historical price data
 * 2. WebSocket API (via RealTimeBarsService) for real-time price updates
 *
 * The workflow is:
 * - Load historical data when a new instrument is selected
 * - Subscribe to real-time updates for that instrument
 * - Update the chart as new data arrives
 * - Unsubscribe from real-time updates when switching instruments or when the component is destroyed
 */

@Component({
  selector: 'app-charting-data',
  standalone: true,
    imports: [
        MatCard,
        MatCardContent,
        MatProgressSpinner,
        NgIf
    ],
  templateUrl: './charting-data.component.html',
  styleUrl: './charting-data.component.scss'
})
export class ChartingDataComponent implements AfterViewInit, OnDestroy {
    @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef;

    private chart!: IChartApi;
    private candleSeries!: ReturnType<IChartApi['addSeries']>;
    private subscription: Subscription = new Subscription();

    loading = false;
    error: string | null = null;

    // Default values for chart data
    instrumentId = 'ad9e5345-4c3b-41fc-9437-1d253f62db52'; // Example instrument ID
    provider = 'oanda';
    interval = 1;
    periodicity: Periodicity = 'minute';
    startDate = '';
    barsCount = 20;

    constructor(
        private barsService: BarsService,
        private instrumentSelectionService: InstrumentSelectionService,
        private realTimeBarsService: RealTimeBarsService
    ) {}

    ngAfterViewInit(): void {
        this.initChart();
        this.setStartDate();

        // Subscribe to instrument selection changes
        this.subscription.add(
            this.instrumentSelectionService.selectedInstrument$.subscribe(instrument => {
                if (instrument) {
                    console.log('ChartingDataComponent received instrument:', instrument);
                    // Use the instrument's symbol or id as needed
                    this.instrumentId = instrument.id;

                    // Unsubscribe from previous instrument's real-time updates
                    this.unsubscribeFromRealTimeUpdates();

                    // Load historical data first
                    this.loadChartData();

                    // Then subscribe to real-time updates
                    this.subscribeToRealTimeUpdates();
                }
            })
        );

        // Subscribe to real-time bar updates
        this.subscription.add(
            this.realTimeBarsService.barUpdates$.subscribe(update => {
                console.log('Received real-time bar update:', update);
                if (update.instrumentId === this.instrumentId) {
                    this.updateChartWithRealTimeData(update.bar);
                }
            })
        );

        // Subscribe to WebSocket connection status
        this.subscription.add(
            this.realTimeBarsService.connectionStatus$.subscribe(connected => {
                console.log(`WebSocket connection status: ${connected ? 'Connected' : 'Disconnected'}`);
            })
        );
    }

    private setStartDate() {
        const today = new Date();
        const threeDaysAgo = new Date(today);
        threeDaysAgo.setDate(today.getDate() - 3);
        this.startDate = threeDaysAgo.toISOString().split('T')[0];
    }

    ngOnDestroy(): void {
        // Unsubscribe from real-time updates
        this.unsubscribeFromRealTimeUpdates();

        // Clean up subscriptions when component is destroyed
        this.subscription.unsubscribe();

        // Clean up chart if it exists
        if (this.chart) {
            this.chart.remove();
        }
    }

    /**
     * Subscribe to real-time updates for the current instrument
     *
     * This method establishes a WebSocket subscription for the currently selected instrument.
     * It uses the RealTimeBarsService to create and manage the WebSocket connection.
     * The subscription parameters (instrumentId, provider, interval, periodicity) match
     * those used for historical data to ensure consistency.
     */
    private subscribeToRealTimeUpdates(): void {
        if (this.instrumentId) {
            console.log(`Subscribing to real-time updates for instrument: ${this.instrumentId}`);
            this.realTimeBarsService.subscribeToInstrument(
                this.instrumentId,
                this.provider,
                this.interval,
                this.periodicity
            );
        }
    }

    /**
     * Unsubscribe from real-time updates for the current instrument
     *
     * This method is called when:
     * 1. The user selects a different instrument
     * 2. The component is being destroyed
     *
     * It ensures that we don't receive updates for instruments that are no longer being displayed,
     * and that we clean up WebSocket resources properly when the component is destroyed.
     */
    private unsubscribeFromRealTimeUpdates(): void {
        if (this.instrumentId) {
            console.log(`Unsubscribing from real-time updates for instrument: ${this.instrumentId}`);
            this.realTimeBarsService.unsubscribeFromInstrument(
                this.instrumentId,
                this.provider,
                this.interval,
                this.periodicity
            );
        }
    }

    /**
     * Update the chart with real-time data
     *
     * This method is called whenever a new bar update is received from the WebSocket.
     * It converts the bar data to the format expected by the lightweight-charts library
     * and updates the chart. The chart will either:
     *
     * 1. Update an existing bar if the timestamp matches an existing bar
     * 2. Add a new bar if the timestamp is newer than any existing bar
     *
     * This allows the chart to seamlessly transition from historical data to real-time updates.
     *
     * @param bar The bar data received from the WebSocket
     */
    private updateChartWithRealTimeData(bar: Bar): void {
        try {
            // Convert the bar to the format expected by lightweight-charts
            const barData: CandlestickData = {
                // @ts-ignore
                time: Math.floor(new Date(bar.t).getTime() / 1000),
                open: bar.o,
                high: bar.h,
                low: bar.l,
                close: bar.c,
            };

            // Update the last bar or add a new one
            this.candleSeries.update(barData);

            console.log('Chart updated with real-time data:', barData);
        } catch (error) {
            console.error('Error updating chart with real-time data:', error);
        }
    }

    private initChart(): void {
        this.chart = createChart(this.chartContainer.nativeElement, {
            width: this.chartContainer.nativeElement.clientWidth, // динамічна ширина
            height: 400,
            layout: {
                background: { color: '#ffffff' },
                textColor: '#000000',
            },
            grid: {
                vertLines: { color: '#eee' },
                horzLines: { color: '#eee' },
            },
            rightPriceScale: {
                scaleMargins: {
                    top: 0.2,
                    bottom: 0.3, // залишаємо місце для обʼєму
                },
            },
            timeScale: {
                timeVisible: true,         // показати час
                secondsVisible: false,     // або true, якщо хочеш бачити hh:mm:ss
                borderColor: '#cccccc',
            },
            crosshair: {
                mode: 1, // Normal crosshair mode
            },
        });

        this.candleSeries = this.chart.addSeries(CandlestickSeries);
    }

    private loadChartData(): void {
        this.loading = true;
        this.error = null;

        this.barsService.getBarsDateRange(
            this.instrumentId,
            this.provider,
            this.interval,
            this.periodicity,
            this.startDate
        ).pipe(
            tap(bars => this.updateChart(bars)),
            catchError(err => {
                console.error('Error loading chart data:', err);
                this.error = 'Failed to load chart data. Using demo data instead.';
                return of(null);
            }),
            finalize(() => {
                this.loading = false;
            })
        ).subscribe();
    }

    private updateChart(barsData: any): void {
        let items = barsData.data;
        // Check if items is null or undefined
        if (!items) {
            this.error = 'No data available for the selected parameters';
            return;
        }

        // Check if the array is empty
        if (items.length === 0) {
            this.error = 'No data available for the selected parameters';
            return;
        }

        try {
            // Convert API data to the format expected by lightweight-charts for candle charts
            const chartData: CandlestickData[] = items.map((item: Bar) => ({
                time: Math.floor(new Date(item.t).getTime() / 1000),
                open: item.o,
                high: item.h,
                low: item.l,
                close: item.c,
            }));

            this.candleSeries.setData(chartData);
        } catch (error) {
            console.error('Error processing chart data:', error);
            this.error = 'Error processing chart data';
        }
    }
}
