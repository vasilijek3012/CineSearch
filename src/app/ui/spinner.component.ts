import { Component, input } from '@angular/core';

@Component({
  selector: 'cs-spinner',
  standalone: true,
  template: `
    <div class="inline-flex items-center justify-center" [class]="className()">
      <div
        class="h-6 w-6 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-100"
        aria-label="Loading"
        role="status"
      ></div>
    </div>
  `,
})
export class SpinnerComponent {
  className = input<string>('');
}

