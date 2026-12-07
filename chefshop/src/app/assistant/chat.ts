import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Heading } from '../shared/shared';
import { Answer, CatalogGuide } from './catalog-guide';

@Component({
  selector: 'app-kitchen-chat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, Heading],
  styles: [`
    :host { display: block; max-width: 52rem; margin-inline: auto; }
    .transcript, form { display: grid; gap: 1rem; }
    .transcript { margin-block: 1.5rem; }
    .links { display: flex; gap: .5rem; flex-wrap: wrap; }
    .question { overflow-wrap: anywhere; color: var(--muted); }
    form button { justify-self: start; }
  `],
  template: `<app-heading eyebrow="KITCHEN ASSISTANT" title="ASK THE KITCHEN."
      copy="Find a dish, check its price or discover the tools to cook it." />
    @if (!turns().length) {
      <div class="links" role="group" aria-label="Suggested questions">
        @for (prompt of prompts; track prompt) {
          <button class="secondary" (click)="ask(prompt)">{{ prompt }}</button>
        }
      </div>
    }
    <div class="transcript" role="log" aria-label="Chat conversation" aria-live="polite" aria-relevant="additions">
      @for (turn of turns(); track $index) {
        <article class="panel">
          <p class="question"><strong>You</strong> · {{ turn.question }}</p>
          <strong>ChefShop</strong><p>{{ turn.answer.text }}</p>
          <div class="links">
            @for (item of turn.answer.links; track item.path) {
              <a class="secondary" [routerLink]="item.path">{{ item.label }}</a>
            }
          </div>
        </article>
      }
    </div>
    <form class="panel" (ngSubmit)="ask(draft)">
      <label><span>YOUR QUESTION</span>
        <input #question name="question" [(ngModel)]="draft" maxlength="400" autocomplete="off"
            placeholder="How much is the Alfredo?" />
      </label>
      <div class="links">
        <button class="primary" type="submit" [disabled]="!draft.trim()">Send question</button>
        @if (turns().length) {
          <button class="text-button" type="button" (click)="clear()">Clear conversation</button>
        }
      </div>
      <small class="muted">Answers use the ChefShop catalog. Your conversation stays in this page.</small>
    </form>`,
})
export class ChatPage {
  private readonly guide = inject(CatalogGuide);
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('question');
  readonly prompts = ['Greek meals under EGP 150', 'How much is the Alfredo?', 'How does campus pickup work?'];
  readonly turns = signal<{ question: string; answer: Answer }[]>([]);
  draft = '';
  ask(value: string): void {
    const question = value.trim();
    if (!question || question.length > 400) return;
    const previous = this.turns().at(-1)?.answer.productKey;
    const answer = this.guide.answer(question, previous);
    this.turns.update(turns => [...turns.slice(-19), { question, answer }]);
    this.draft = '';
    this.input()?.nativeElement.focus();
  }
  clear(): void {
    this.turns.set([]);
    this.draft = '';
    this.input()?.nativeElement.focus();
  }
}
