import { Component, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { finalize } from 'rxjs';

interface Result {
  receipt: { orderId: string; chargeId: string; cents: number };
  replayed: boolean;
}

@Component({
  selector: 'checkout-app',
  standalone: true,
  template: `
    <main>
      <small>ASP.NET CORE / ANGULAR</small>
      <h1>Checkout replay</h1>
      <p>Send the same checkout twice. Compare the order and charge IDs.
         Change the amount before retrying to see a conflict.</p>
      <section>
        <label>Amount in cents <input type="number" min="1" max="1000000" #amount value="1250"></label>
        <button (click)="send(amount.valueAsNumber)" [disabled]="busy()">
          {{ busy() ? 'Sending…' : history().length ? 'Replay checkout' : 'Send checkout' }}
        </button>
        <button class="secondary" (click)="reset()" [disabled]="busy()">New order</button>
      </section>
      <p>Request key <code>{{ key }}</code></p>
      <div aria-live="polite">
        @if (error()) { <p role="alert">{{ error() }}</p> }
        @for (item of history(); track $index) {
          <article>
            <strong>{{ item.replayed ? 'Replayed' : 'Created' }} · {{ item.receipt.cents }} cents</strong>
            <p>Order <code>{{ item.receipt.orderId }}</code></p>
            <p>Charge <code>{{ item.receipt.chargeId }}</code></p>
          </article>
        }
      </div>
    </main>`,
  styles: [`
    main{max-width:720px;margin:6vh auto;padding:24px;color:#17354a;font:17px/1.5 system-ui}
    h1{font-size:2.4em;letter-spacing:-.04em;margin:12px 0}
    small,strong{color:#086659;font-weight:700}
    article,section{background:white;padding:22px;border-radius:14px;margin:14px 0}
    section{display:flex;flex-wrap:wrap;gap:12px;align-items:end}
    input,button{display:block;padding:12px;border-radius:8px;border:1px solid #abc;font:inherit}
    button{background:#075d55;color:white;cursor:pointer}.secondary{background:#17354a}
    code{overflow-wrap:anywhere} [role=alert]{color:#a22}
  `]
})
class CheckoutApp {
  private http = inject(HttpClient);
  key = crypto.randomUUID();
  history = signal<Result[]>([]);
  busy = signal(false);
  error = signal('');

  reset() {
    this.key = crypto.randomUUID();
    this.history.set([]);
    this.error.set('');
  }

  send(cents: number) {
    if (!Number.isInteger(cents) || cents < 1 || cents > 1000000) {
      this.error.set('Enter an integer from 1 to 1,000,000.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.http.post<Result>('/api/checkout', {key: this.key, cents})
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: result => this.history.update(items => [result, ...items]),
        error: err => this.error.set(err.error?.error ?? 'Check that the API is running.')
      });
  }
}

bootstrapApplication(CheckoutApp, {providers: [provideHttpClient()]}).catch(console.error);
