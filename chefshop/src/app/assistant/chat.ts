import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DatabaseService } from '../core/database.service';
import { Heading } from '../shared/shared';

interface Reply {
  text: string;
  links: { label: string; path: string; query?: Record<string, string> }[];
  engine: 'local' | 'together';
  productKey: string | null;
}
interface Turn {
  question: string;
  reply?: Reply;
  error?: string;
}

@Component({
  selector: 'app-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Heading],
  styles: [
    `
      :host {
        display: block;
        max-width: 52rem;
        margin-inline: auto;
      }
      .conversation {
        display: grid;
        gap: 1rem;
        margin-block: 1.5rem;
      }
      .question {
        color: var(--muted);
        overflow-wrap: anywhere;
      }
      .answers {
        display: flex;
        flex-wrap: wrap;
        gap: 0.55rem;
      }
      .reply {
        margin: 0.5rem 0 1rem;
      }
      .composer {
        display: grid;
        gap: 0.6rem;
      }
      .composer button {
        justify-self: start;
      }
    `,
  ],
  template: `<app-heading
      eyebrow="KITCHEN ASSISTANT"
      title="ASK THE KITCHEN."
      copy="Find a meal, check a price or get help with a ChefShop workflow."
    />
    @if (!turns().length) {
      <div class="answers" aria-label="Suggested questions">
        @for (prompt of prompts; track prompt) {
          <button class="secondary" (click)="ask(prompt)">{{ prompt }}</button>
        }
      </div>
    }
    <div
      class="conversation"
      role="log"
      aria-label="Chat conversation"
      aria-live="polite"
      aria-relevant="additions text"
    >
      @for (turn of turns(); track $index) {
        <article class="panel">
          <p class="question"><strong>You</strong> · {{ turn.question }}</p>
          @if (turn.reply; as reply) {
            <strong>ChefShop</strong>
            <p class="reply">{{ reply.text }}</p>
            <div class="answers">
              @for (link of reply.links; track link.path) {
                <a class="secondary" [routerLink]="link.path" [queryParams]="link.query || null">{{
                  link.label
                }}</a>
              }
            </div>
            @if (useHosted() || reply.engine === 'together') {
              <p class="small muted">
                Answered using
                {{ reply.engine === 'together' ? 'Together AI' : 'the local assistant' }}.
              </p>
            }
          } @else if (turn.error) {
            <p role="alert">{{ turn.error }}</p>
            <button class="secondary" (click)="ask(turn.question)" [disabled]="busy()">
              Try again
            </button>
          } @else {
            <p role="status">Checking ChefShop…</p>
          }
        </article>
      }
    </div>
    <form class="panel composer" (ngSubmit)="ask(draft)">
      <label
        ><span>YOUR QUESTION</span>
        <input
          name="message"
          [(ngModel)]="draft"
          maxlength="400"
          autocomplete="off"
          placeholder="How much is the Alfredo?"
        />
      </label>
      @if (hostedAvailable()) {
        <label class="checkbox"
          ><input
            type="checkbox"
            name="hosted"
            [ngModel]="useHosted()"
            (ngModelChange)="useHosted.set($event)"
            [disabled]="busy()"
          />
          Send this question to Together AI for interpretation</label
        >
      }
      <button class="primary" type="submit" [disabled]="busy() || !draft.trim()">
        Send question
      </button>
      @if (turns().length) {
        <button class="text-button" type="button" (click)="clear()" [disabled]="busy()">
          Clear conversation
        </button>
      }
    </form>`,
})
export class ChatPage {
  private db = inject(DatabaseService);
  private productKey: string | null = null;
  readonly prompts = [
    'Greek meals under EGP 150',
    'How does campus pickup work?',
    'How do I pay a module invoice?',
  ];
  readonly turns = signal<Turn[]>([]);
  readonly busy = signal(false);
  readonly hostedAvailable = signal(false);
  readonly useHosted = signal(false);
  draft = '';
  constructor() {
    this.db
      .request<{ hostedAvailable: boolean }>('GET', 'chat/options')
      .then((options) => this.hostedAvailable.set(options.hostedAvailable))
      .catch(() => {});
  }
  async ask(value: string): Promise<void> {
    const question = value.trim();
    if (!question || question.length > 400 || this.busy()) return;
    this.busy.set(true);
    this.draft = '';
    this.turns.update((rows) => [...rows.slice(-19), { question }]);
    try {
      const reply = await this.db.request<Reply>('POST', 'chat', {
        message: question,
        engine: this.useHosted() ? 'together' : 'local',
        productKey: this.productKey,
      });
      this.productKey = reply.productKey;
      this.turns.update((rows) => [...rows.slice(0, -1), { question, reply }]);
    } catch (e) {
      this.turns.update((rows) => [
        ...rows.slice(0, -1),
        { question, error: (e as Error).message },
      ]);
    } finally {
      this.busy.set(false);
    }
  }
  clear(): void {
    this.productKey = null;
    this.draft = '';
    this.turns.set([]);
  }
}
