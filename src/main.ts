import * as api from "./data";
import {
  Component,
  ElementRef,
  ViewChild,
  signal,
  computed,
  effect,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { Beach, options, matches } from "./beaches";

@Component({
  selector: "app-root",
  standalone: true,
  templateUrl: "./app.html",
})
class AppComponent {
  @ViewChild("mapPanel") panel!: ElementRef<HTMLDivElement>;
  local = api.local;
  user = signal<api.Profile | null>(null);
  busy = signal(false);
  error = signal("");
  favorites = signal<string[]>([]);
  onlySaved = signal(false);
  reviews = signal<api.Review[]>([]);
  beaches = signal<Beach[]>([]);
  draft = signal<Beach | null>(null);
  streets = signal(false);
  collapsed = signal(false);
  register = signal(false);
  private seq = 0;
  private unwatch = () => {};
  async reload() {
    const n = ++this.seq;
    this.error.set("");
    try {
      const data = await api.load(this.user());
      if (n !== this.seq) return;
      this.beaches.set(data.places);
      this.favorites.set(data.favorites);
      this.reviews.set(data.reviews);
      this.selected.set(
        data.places.find((b) => b.id === this.selected()?.id) ?? null,
      );
    } catch {
      if (n === this.seq)
        this.error.set(
          "Citire eșuată. Verifică rețeaua, configurația și regulile Firestore.",
        );
    }
  }
  profile(u: api.Profile | null) {
    this.user.set(u);
    this.favorites.set([]);
    this.onlySaved.set(false);
    this.draft.set(null);
    this.reload();
  }
  restore() {
    if (this.local && confirm("Ștergi modificările demo din acest browser?")) {
      api.restoreDemo();
      this.reset();
      this.reload();
    }
  }
  simulate(admin: boolean) {
    this.profile({
      uid: "demo",
      email: admin ? "Admin demo" : "Utilizator demo",
      admin,
    });
  }
  async run(fn: () => Promise<void>, done: () => void = () => {}) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      await fn();
      done();
      await this.reload();
    } catch {
      this.error.set(
        "Operațiune nereușită. Verifică datele, conexiunea și permisiunile.",
      );
    } finally {
      this.busy.set(false);
    }
  }
  login(email: string, password: string, d: HTMLDialogElement) {
    this.run(
      () => api.login(email.trim(), password, this.register()),
      () => d.close(),
    );
  }
  logout() {
    if (this.local) this.profile(null);
    else this.run(api.logout);
  }
  favorite(b: Beach) {
    this.run(() =>
      api.favorite(this.user()!, b.id, !this.favorites().includes(b.id)),
    );
  }
  comments(b: Beach) {
    return this.reviews().filter((r) => r.beachId === b.id);
  }
  rating(b: Beach) {
    const list = this.comments(b);
    return list.length
      ? "★ " +
          (list.reduce((a, r) => a + r.rating, 0) / list.length).toFixed(1) +
          " · " +
          list.length
      : "Fără recenzii";
  }
  review(b: Beach, f: HTMLFormElement) {
    const data = new FormData(f),
      text = String(data.get("text")).trim(),
      rating = Number(data.get("rating"));
    if (
      !text ||
      text.length > 500 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      this.error.set("Scrie un comentariu și alege o notă.");
      return;
    }
    this.run(
      () => api.review(this.user()!, b.id, rating, text),
      () => f.reset(),
    );
  }
  hide(id: string) {
    if (confirm("Ascunzi recenzia?")) this.run(() => api.hide(id));
  }
  deactivate(b: Beach) {
    if (confirm("Dezactivezi plaja " + b.name + "?"))
      this.run(
        () => api.deactivate(b.id),
        () => this.reset(),
      );
  }
  edit(d: HTMLDialogElement, b?: Beach) {
    this.error.set("");
    this.draft.set(
      b ?? {
        id: "",
        name: "",
        locality: "",
        description: "",
        latitude: 44,
        longitude: 28.63,
        beachType: options[0],
        tags: [],
      },
    );
    d.showModal();
  }
  save(f: HTMLFormElement, d: HTMLDialogElement) {
    const data = new FormData(f),
      val = (k: string) => String(data.get(k) ?? "").trim();
    const b = {
      id: this.draft()!.id,
      name: val("name"),
      description: val("description"),
      latitude: +val("latitude"),
      longitude: +val("longitude"),
      locality: val("locality"),
      beachType: val("type"),
      tags: data.getAll("tag").map(String).filter(Boolean),
    };
    if (
      !b.name ||
      !b.locality ||
      Math.abs(b.latitude) > 90 ||
      Math.abs(b.longitude) > 180
    ) {
      this.error.set("Verifică numele, localitatea și coordonatele.");
      return;
    }
    this.run(
      () => api.save(b),
      () => {
        d.close();
        this.reset();
      },
    );
  }
  query = signal("");
  filters = signal<string[]>([]);
  selected = signal<Beach | null>(null);
  message = signal("Se încarcă harta…");
  options = options;
  results = computed(() =>
    this.beaches().filter(
      (b) =>
        (!this.onlySaved() || this.favorites().includes(b.id)) &&
        matches(b, this.query(), this.filters()),
    ),
  );
  private view: any;
  private draw?: () => void;
  private disposed = false;
  constructor() {
    this.unwatch = api.watch((u) => this.profile(u));
    if (this.local) this.reload();
    effect(() => {
      this.streets();
      this.results();
      this.selected();
      this.draw?.();
    });
  }
  search(q: string) {
    this.query.set(q);
    this.selected.set(null);
  }
  toggle(f: string) {
    this.selected.set(null);
    const group = options.slice(0, 3).includes(f)
      ? options.slice(0, 3)
      : options.slice(3, 5).includes(f)
        ? options.slice(3, 5)
        : [];
    this.filters.update((old) =>
      old.includes(f)
        ? old.filter((x) => x !== f)
        : [...old.filter((x) => !group.includes(x)), f],
    );
  }
  reset() {
    this.onlySaved.set(false);
    this.search("");
    this.filters.set([]);
    this.view?.goTo(this.extent).catch(() => {});
  }
  select(b: Beach) {
    this.collapsed.set(false);
    this.selected.set(b);
    document.querySelector("main section")?.scrollTo(0, 0);
    this.view
      ?.goTo({ center: [b.longitude, b.latitude], zoom: 15 })
      .catch(() => {});
  }
  extent = {
    xmin: 28.36,
    ymin: 43.7,
    xmax: 28.85,
    ymax: 44.36,
    spatialReference: { wkid: 4326 },
  };
  ngAfterViewInit() {
    const fail = () =>
      this.message.set(
        "Harta nu s-a încărcat. Verifică internetul și reîncarcă pagina.",
      );
    const load = (window as any).require;
    if (!load) {
      fail();
      return;
    }
    load(
      [
        "esri/Map",
        "esri/views/MapView",
        "esri/layers/TileLayer",
        "esri/Basemap",
        "esri/layers/FeatureLayer",
        "esri/Graphic",
      ],
      (
        Map: any,
        View: any,
        Tile: any,
        Basemap: any,
        Layer: any,
        Graphic: any,
      ) => {
        if (this.disposed) return;
        const imagery = new Tile({
          url: "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer",
        });
        const street = new Tile({
          url: "https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer",
          visible: false,
        });
        const map = new Map({
          basemap: new Basemap({ baseLayers: [imagery, street] }),
        });
        const view = (this.view = new View({
          container: this.panel.nativeElement,
          map,
          extent: this.extent,
        }));
        let layer: any, previous: Beach[] | undefined;
        const symbol = (color: string, size: number) => ({
          type: "simple-marker",
          size,
          color,
          outline: { color: "white", width: 2 },
        });
        this.draw = () => {
          street.visible = this.streets();
          imagery.visible = !street.visible;
          const all = this.beaches();
          if (previous !== all) {
            previous = all;
            if (layer) {
              map.remove(layer);
              layer.destroy();
            }
            layer = new Layer({
              title: "Plaje",
              objectIdField: "OID",
              geometryType: "point",
              spatialReference: { wkid: 4326 },
              popupEnabled: false,
              fields: [
                { name: "OID", type: "oid" },
                { name: "name", type: "string" },
                { name: "locality", type: "string" },
                { name: "beachType", type: "string" },
              ],
              source: all.map(
                (b, i) =>
                  new Graphic({
                    geometry: {
                      type: "point",
                      longitude: b.longitude,
                      latitude: b.latitude,
                    },
                    attributes: {
                      OID: i + 1,
                      name: b.name,
                      locality: b.locality,
                      beachType: b.beachType,
                    },
                  }),
              ),
              renderer: { type: "simple", symbol: symbol("#008c84", 13) },
            });
            map.add(layer);
          }
          const ids = this.results().map((b) => all.indexOf(b) + 1);
          layer.definitionExpression = ids.length
            ? "OID IN (" + ids.join(",") + ")"
            : "1=0";
          layer.renderer = {
            type: "unique-value",
            field: "OID",
            defaultSymbol: symbol("#008c84", 13),
            uniqueValueInfos: [
              {
                value: all.findIndex((b) => b === this.selected()) + 1,
                symbol: symbol("#ff814e", 20),
              },
            ],
          };
        };
        this.draw();
        view.on("click", async (event: unknown) => {
          const hit = await view.hitTest(event, { include: [layer] });
          const b =
            this.beaches()[hit.results[0]?.graphic?.attributes?.OID - 1];
          if (b && this.results().includes(b)) this.select(b);
        });
        view.when(() => this.message.set(""), fail);
      },
      fail,
    );
  }
  ngOnDestroy() {
    this.unwatch();
    this.disposed = true;
    this.view?.destroy();
  }
}
bootstrapApplication(AppComponent).catch(console.error);
