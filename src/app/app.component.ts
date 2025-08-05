import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {SubscribeBlockComponent} from "./components/subscribe-block/subscribe-block.component";
import {MarketDataComponent} from "./components/market-data/market-data.component";
import {ChartingDataComponent} from "./components/charting-data/charting-data.component";

@Component({
  selector: 'app-root',
  standalone: true,
    imports: [RouterOutlet, SubscribeBlockComponent, MarketDataComponent, ChartingDataComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'magnise-test';
}
