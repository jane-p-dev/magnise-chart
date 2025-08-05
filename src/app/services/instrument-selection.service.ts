import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Instrument } from './instruments.service';

@Injectable({
  providedIn: 'root'
})
export class InstrumentSelectionService {
  // BehaviorSubject to store the currently selected instrument
  private selectedInstrumentSubject = new BehaviorSubject<Instrument | null>(null);

  // Observable that components can subscribe to
  selectedInstrument$ = this.selectedInstrumentSubject.asObservable();

  constructor() { }

  // Method to update the selected instrument
  selectInstrument(selectedInstrument: Instrument): void {
    this.selectedInstrumentSubject.next(selectedInstrument);
  }
}
