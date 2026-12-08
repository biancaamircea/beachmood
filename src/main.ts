import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

interface CoastalView {
  when(): Promise<unknown>;
  destroy(): void;
}

type Options = Record<string, unknown>;
type Constructor<T> = new (options: Options) => T;
declare const require: (
  modules: string[],
  loaded: (Map: Constructor<object>, MapView: Constructor<CoastalView>,
           TileLayer: Constructor<object>, Basemap: Constructor<object>) => void,
  failed: () => void
) => void;

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <main>
      <h1>BeachMood</h1>
      <p>Un ghid al plajelor din județul Constanța, de la Năvodari la Vama Veche.</p>
      @if (message()) { <div role="status">{{ message() }}</div> }
      <div #mapPanel class="coastal-map" aria-label="Hartă interactivă a litoralului din județul Constanța"></div>
    </main>
  `
})
class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapPanel') panel!: ElementRef<HTMLDivElement>;
  readonly message = signal('Se încarcă harta ArcGIS…');
  private view?: CoastalView;
  private disposed = false;

  ngAfterViewInit(): void {
    const failed = () => this.message.set('Harta ArcGIS nu s-a putut încărca. Verifică conexiunea și reîncarcă pagina.');
    const loader = (window as Window & { require?: typeof require }).require;
    if (!loader) { failed(); return; }
    loader(['esri/Map', 'esri/views/MapView', 'esri/layers/TileLayer', 'esri/Basemap'],
      (Map, MapView, TileLayer, Basemap) => {
        if (this.disposed) return;
        const imagery = new TileLayer({
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'
        });
        const map = new Map({ basemap: new Basemap({ baseLayers: [imagery] }) });
        this.view = new MapView({
          container: this.panel.nativeElement, map,
          extent: { xmin: 28.36, ymin: 43.70, xmax: 28.85, ymax: 44.36, spatialReference: { wkid: 4326 } }
        });
        this.view.when().then(() => this.message.set(''), failed);
      }, failed);
  }

  ngOnDestroy(): void {
    this.disposed = true;
    this.view?.destroy();
  }
}

bootstrapApplication(AppComponent).catch(console.error);
