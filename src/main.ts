import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <main>
      <h1>BeachMood</h1>
      <p>Un ghid al plajelor din județul Constanța, de la Năvodari la Vama Veche.</p>
      <a href="https://www.openstreetmap.org/#map=10/43.9750/28.6100">
        Vezi litoralul pe OpenStreetMap <span aria-hidden="true">↗</span>
      </a>
    </main>
  `
})
class AppComponent {}

bootstrapApplication(AppComponent).catch(console.error);
