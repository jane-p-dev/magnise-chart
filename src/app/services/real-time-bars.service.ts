import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject, BehaviorSubject, Subscription } from 'rxjs';
import { AuthService } from './auth.service';
import { Bar } from './bars.service';

export interface RealTimeBarUpdate {
  instrumentId: string;
  bar: Bar;
}

@Injectable({
  providedIn: 'root'
})
/**
 * Service for handling real-time bar updates via WebSocket
 *
 * This service uses the l1-subscription format for WebSocket subscriptions:
 * {
 *   "type": "l1-subscription",
 *   "id": "1",
 *   "instrumentId": "ad9e5345-4c3b-41fc-9437-1d253f62db52",
 *   "provider": "simulation",
 *   "subscribe": true,
 *   "kinds": ["ask", "bid", "last"]
 * }
 */
export class RealTimeBarsService implements OnDestroy {
  private readonly WS_URL = 'wss://platform.fintacharts.com';
  private socket: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000; // 2 seconds
  private reconnectTimeoutId: any = null;
  private pingIntervalId: any = null;
  private pingInterval = 30000; // 30 seconds

  private barUpdates = new Subject<RealTimeBarUpdate>();
  public barUpdates$ = this.barUpdates.asObservable();

  private connectionStatus = new BehaviorSubject<boolean>(false);
  public connectionStatus$ = this.connectionStatus.asObservable();

  private activeSubscriptions = new Set<string>();
  private authSubscription: Subscription | null = null;

  constructor(private authService: AuthService) {
    // Listen for authentication changes
    this.authSubscription = this.authService.token$.subscribe(token => {
      if (token) {
        this.connect();
      } else {
        this.disconnect();
      }
    });
  }

  ngOnDestroy(): void {
    this.disconnect();
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  /**
   * Connect to the WebSocket server
   */
  private connect(): void {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      console.log('WebSocket already connected or connecting');
      return;
    }

    const token = this.authService.getToken();
    if (!token) {
      console.error('Cannot connect to WebSocket: No authentication token available');
      return;
    }

    try {
      // Connect to WebSocket with authentication token
      this.socket = new WebSocket(`${this.WS_URL}/api/streaming/ws/v1/realtime?token=${token}`);

      this.socket.onopen = () => {
        console.log('WebSocket connection established');
        this.connectionStatus.next(true);
        this.reconnectAttempts = 0;

        // Resubscribe to active instruments
        this.resubscribeToActiveInstruments();

        // Start ping interval to keep connection alive
        this.startPingInterval();
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // Handle different message types
          if (data.type === 'l1-snapshot' || data.type === 'l1-update') {
            this.handleBarUpdate(data);
          } else if (data.type === 'pong') {
            // Pong response received, connection is alive
            console.debug('Pong received from server');
          } else if (data.type === 'error') {
            console.error('WebSocket error message:', data.message);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.socket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      this.socket.onclose = (event) => {
        console.log(`WebSocket connection closed: ${event.code} ${event.reason}`);
        this.connectionStatus.next(false);
        this.clearPingInterval();

        // Attempt to reconnect if not a clean close
        if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      };
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      this.connectionStatus.next(false);
    }
  }

  /**
   * Disconnect from the WebSocket server
   */
  private disconnect(): void {
    this.clearPingInterval();
    this.clearReconnectTimeout();

    if (this.socket) {
      // Close the connection
      if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) {
        this.socket.close();
      }
      this.socket = null;
    }

    this.connectionStatus.next(false);
    this.activeSubscriptions.clear();
  }

  /**
   * Schedule a reconnection attempt
   */
  private scheduleReconnect(): void {
    this.clearReconnectTimeout();

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff

    console.log(`Scheduling reconnect attempt ${this.reconnectAttempts} in ${delay}ms`);

    this.reconnectTimeoutId = setTimeout(() => {
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      this.connect();
    }, delay);
  }

  /**
   * Clear the reconnect timeout
   */
  private clearReconnectTimeout(): void {
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }
  }

  /**
   * Start the ping interval to keep the connection alive
   */
  private startPingInterval(): void {
    this.clearPingInterval();

    this.pingIntervalId = setInterval(() => {
      this.sendPing();
    }, this.pingInterval);
  }

  /**
   * Clear the ping interval
   */
  private clearPingInterval(): void {
    if (this.pingIntervalId) {
      clearInterval(this.pingIntervalId);
      this.pingIntervalId = null;
    }
  }

  /**
   * Send a ping message to the server
   */
  private sendPing(): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'ping' }));
    }
  }

  /**
   * Handle a bar update message from the server
   *
   * This method processes l1-snapshot messages and converts them to the Bar format
   * expected by the charting component.
   *
   * The l1-snapshot format contains:
   * - instrumentId: The instrument ID
   * - quote: Object with ask, bid, and last prices
   * - change: Price change
   * - changePct: Percentage change
   *
   * We map this to a Bar object with:
   * - t: Timestamp from the last quote
   * - o, c: Price from the last quote
   * - h: Maximum of ask, bid, and last prices
   * - l: Minimum of ask, bid, and last prices
   * - v: Volume from the last quote
   */
  private handleBarUpdate(data: any): void {
    if ((data.type === 'l1-snapshot' || data.type === 'l1-update') && data.instrumentId && (data.quote || data.bid)) {
      // Extract the quotes
        let ask, bid, last;

        if (data.quote) {
            ({ ask, bid, last } = data.quote);
        } else {
            ({ ask, bid, last } = data);
        }


        if (!last || !last.timestamp || !last.price) {
        console.error('Invalid l1-snapshot format, missing last quote data');
        return;
      }

      // Get all available prices to determine high and low
      const prices = [
        ask?.price,
        bid?.price,
        last.price
      ].filter(price => price !== undefined && price !== null) as number[];

      // Create a Bar object from the l1-snapshot data
      const bar: Bar = {
        t: last.timestamp,
        o: last.price,  // Use last price as open
        h: Math.max(...prices),  // Highest price
        l: Math.min(...prices),  // Lowest price
        c: last.price,  // Use last price as close
        v: last.volume || 0  // Volume (default to 0 if not provided)
      };

      const update: RealTimeBarUpdate = {
        instrumentId: data.instrumentId,
        bar
      };

      console.log('Converted l1-snapshot to bar update:', update);
      this.barUpdates.next(update);
    }
  }

  /**
   * Resubscribe to all active instruments after reconnection
   * Uses the l1-subscription format for all subscriptions
   */
  private resubscribeToActiveInstruments(): void {
    this.activeSubscriptions.forEach(subscription => {
      const [instrumentId, provider, interval, periodicity] = subscription.split('|');
      // We still pass interval and periodicity for backward compatibility,
      // but they won't be used in the new subscription format
      this.sendSubscriptionMessage(instrumentId, provider, parseInt(interval), periodicity as any, true);
    });
  }

  /**
   * Send a subscription message to the server using the l1-subscription format
   */
  private sendSubscriptionMessage(
    instrumentId: string,
    provider: string,
    interval: number,
    periodicity: string,
    subscribe: boolean
  ): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      console.error('Cannot send subscription: WebSocket is not connected');
      return;
    }

    const message = {
      type: "l1-subscription",
      id: "1",
      instrumentId,
      provider,
      subscribe,
      kinds: [
        "ask",
        "bid",
        "last"
      ]
    };

    this.socket.send(JSON.stringify(message));
  }

  /**
   * Subscribe to real-time bar updates for a specific instrument
   *
   * This method sends an l1-subscription message with subscribe=true and
   * kinds=["ask", "bid", "last"] for the specified instrument.
   *
   * @param instrumentId - ID of the instrument to subscribe to
   * @param provider - Provider name (e.g., 'simulation')
   * @param interval - Interval value (kept for backward compatibility)
   * @param periodicity - Periodicity (kept for backward compatibility)
   */
  subscribeToInstrument(
    instrumentId: string,
    provider: string,
    interval: number,
    periodicity: string
  ): void {
    const subscriptionKey = `${instrumentId}|${provider}|${interval}|${periodicity}`;

    // Add to active subscriptions
    this.activeSubscriptions.add(subscriptionKey);

    // If connected, send subscription message
    if (this.connectionStatus.value) {
      this.sendSubscriptionMessage(instrumentId, provider, interval, periodicity, true);
    } else {
      // Not connected, try to connect
      this.connect();
    }
  }

  /**
   * Unsubscribe from real-time bar updates for a specific instrument
   *
   * This method sends an l1-subscription message with subscribe=false and
   * kinds=["ask", "bid", "last"] for the specified instrument.
   *
   * @param instrumentId - ID of the instrument to unsubscribe from
   * @param provider - Provider name (e.g., 'simulation')
   * @param interval - Interval value (kept for backward compatibility)
   * @param periodicity - Periodicity (kept for backward compatibility)
   */
  unsubscribeFromInstrument(
    instrumentId: string,
    provider: string,
    interval: number,
    periodicity: string
  ): void {
    const subscriptionKey = `${instrumentId}|${provider}|${interval}|${periodicity}`;

    // Remove from active subscriptions
    this.activeSubscriptions.delete(subscriptionKey);

    // If connected, send unsubscription message
    if (this.connectionStatus.value) {
      this.sendSubscriptionMessage(instrumentId, provider, interval, periodicity, false);
    }
  }

  /**
   * Check if the WebSocket is currently connected
   */
  isConnected(): boolean {
    return this.connectionStatus.value;
  }
}
