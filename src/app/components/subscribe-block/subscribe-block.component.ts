import {Component, OnInit} from '@angular/core';
import {FormControl, FormsModule, ReactiveFormsModule} from '@angular/forms';
import {catchError, finalize, Observable, of, tap} from 'rxjs';
import {map, startWith} from 'rxjs/operators';
import {AsyncPipe} from '@angular/common';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {MatInputModule} from '@angular/material/input';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatButton} from "@angular/material/button";
import {Instrument, InstrumentsService} from "../../services";
import {InstrumentSelectionService} from "../../services/instrument-selection.service";

interface MarketDataItem {
    title: string;
    value: string;
}

@Component({
    selector: 'app-subscribe-block',
    standalone: true,
    imports: [
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatAutocompleteModule,
        ReactiveFormsModule,
        AsyncPipe,
        MatButton,
    ],
    templateUrl: './subscribe-block.component.html',
    styleUrl: './subscribe-block.component.scss'
})
export class SubscribeBlockComponent implements OnInit {
    // Form control for the autocomplete input
    controlOptions = new FormControl('');
    // Observable that will contain the filtered options based on user input
    filteredOptions: Observable<string[]> | undefined;

    instruments: Instrument[] = [];

    loading = false;
    error: string | null = null;

    // Default filter values
    provider = 'oanda';
    kind = 'forex';

    constructor(
        private instrumentsService: InstrumentsService,
        private instrumentSelectionService: InstrumentSelectionService
    ) {
    }

    /**
     * Initialize component and set up filtering functionality
     */
    ngOnInit(): void {
        this.filteredOptions = this.controlOptions.valueChanges.pipe(
            startWith(''),
            map(value => this._filter(value || '')),
        );

        // Load instrument data from the API
        this.loadInstrumentData();
    }

    /**
     * Filter options based on user input
     * @param value The current value of the input field
     * @returns Filtered array of instrument symbols that include the input value
     */
    private _filter(value: string): string[] {
        const filterValue = value.toLowerCase();
        const filteredInstruments = this.instruments.filter(
            instrument => instrument.symbol.toLowerCase().includes(filterValue)
        );

        return filteredInstruments.map(instrument => instrument.symbol);
    }


    loadInstrumentData(): void {
        this.loading = true;
        this.error = null;

        this.instrumentsService.listInstruments(this.provider, this.kind)
            .pipe(
                tap(response => {
                    // Check if response has a data property containing the instruments array
                    if (response?.data && Array.isArray(response.data)) {
                        // Store the actual instruments array
                        this.instruments = response.data;
                    } else if (Array.isArray(response)) {
                        // If response is already an array, use it directly
                        this.instruments = response;
                    } else {
                        console.error('Unexpected response format:', response);
                        this.error = 'Received invalid data format from the server';
                        this.instruments = [];
                    }
                }),
                catchError(err => {
                    console.error('Error loading instrument data:', err);
                    this.error = 'Failed to load instrument data. Using demo data instead.';
                    this.instruments = [];
                    return of(null);
                }),
                finalize(() => {
                    this.loading = false;
                })
            ).subscribe(() => {
            this.filteredOptions = this.controlOptions.valueChanges.pipe(
                startWith(''),
                map(value => this._filter(value || '')),
            );
        });
    }

    /**
     * Handle subscribe button click
     * Passes the selected instrument to other components via the service
     */
    onSubscribe(): void {
        const selectedSymbol = this.controlOptions.value;

        if (!selectedSymbol) {
            console.warn('No instrument selected');
            return;
        }

        // Find the selected instrument in the instruments array
        const selectedInstrument = this.instruments.find(
            instrument => instrument.symbol === selectedSymbol
        );

        if (!selectedInstrument) {
            console.warn('Selected instrument not found in instruments array');
            return;
        }

        // Pass the selected instrument object to the service
        this.instrumentSelectionService.selectInstrument(selectedInstrument);
        console.log('Subscribed to instrument:', selectedInstrument);
    }
}


