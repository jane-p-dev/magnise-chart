import {Component, OnDestroy, OnInit} from '@angular/core';
import {MatCard, MatCardContent, MatCardHeader, MatCardTitle} from "@angular/material/card";
import {NgForOf, NgIf} from "@angular/common";
import {MatProgressSpinner} from "@angular/material/progress-spinner";
import {InstrumentsService, Instrument} from '../../services';
import {catchError, finalize, of, Subscription, tap} from 'rxjs';
import {InstrumentSelectionService} from '../../services/instrument-selection.service';
import {RealTimeBarsService} from '../../services/real-time-bars.service';

interface MarketDataItem {
  title: string;
  value: string;
}

@Component({
  selector: 'app-market-data',
  standalone: true,
    imports: [
        MatCardTitle,
        MatCardHeader,
        MatCard,
        MatCardContent,
        NgForOf,
        NgIf,
        MatProgressSpinner
    ],
  templateUrl: './market-data.component.html',
  styleUrl: './market-data.component.scss'
})
export class MarketDataComponent implements OnInit, OnDestroy {
  marketData: MarketDataItem[] = [];
  loading = false;
  error: string | null = null;
  private subscription: Subscription = new Subscription();

  // Default filter values
  provider = 'oanda';
  kind = 'forex';
  selectedInstrument: Instrument | null = null;

  constructor(
    private instrumentsService: InstrumentsService,
    private instrumentSelectionService: InstrumentSelectionService,
    private realTimeBarsService: RealTimeBarsService
  ) {}

  ngOnInit(): void {
    // Subscribe to instrument selection changes
    this.subscription.add(
      this.instrumentSelectionService.selectedInstrument$.subscribe(instrument => {
        if (instrument) {
          console.log('MarketDataComponent received instrument:', instrument);
          this.selectedInstrument = instrument;
          this.updateMarketData(instrument);
        }
      })
    );

    // Subscribe to real-time bar updates
    this.subscription.add(
      this.realTimeBarsService.barUpdates$.subscribe(update => {
        if (this.selectedInstrument && update.instrumentId === this.selectedInstrument.id) {
          console.log('MarketDataComponent received bar update:', update);
          this.updateMarketDataWithLatestPrice(update.bar);
        }
      })
    );
  }

  ngOnDestroy(): void {
    // Clean up subscriptions when component is destroyed
    this.subscription.unsubscribe();
  }

  private updateMarketData(instrument: Instrument): void {
    // Clear previous data
    this.marketData = [];

    // Add the selected instrument to the market data with placeholder values for price and date
    this.marketData.push(
      { title: 'Instrument', value: instrument.symbol },
      { title: 'Price', value: 'Waiting for data...' },
      { title: 'Date', value: 'Waiting for data...' }
    );

    // In a real application, you would fetch more data about the instrument here
    // For example:
    // this.instrumentsService.getInstrumentDetails(instrument.id).subscribe(...)
  }

  /**
   * Update the market data with the latest price and date from real-time bar updates
   * @param bar The latest bar data
   */
  private updateMarketDataWithLatestPrice(bar: any): void {
    if (!bar) return;

    // Format the price with 5 decimal places
    const formattedPrice = bar.c.toFixed(5);

    // Format the date
    const date = new Date(bar.t);
    const formattedDate = date.toLocaleString();

    // Find and update the price and date in the marketData array
    const priceIndex = this.marketData.findIndex(item => item.title === 'Price');
    if (priceIndex !== -1) {
      this.marketData[priceIndex].value =  this.selectedInstrument?.['currency'] + " " + formattedPrice + ' ';
    }

    const dateIndex = this.marketData.findIndex(item => item.title === 'Date');
    if (dateIndex !== -1) {
      this.marketData[dateIndex].value = formattedDate;
    }
  }
}
