import {firebaseConfig} from './firebase.config';
import {Component,ElementRef,ViewChild,signal,computed,effect} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {Beach,demo,options,matches} from './beaches';

@Component({selector:'app-root',standalone:true,templateUrl:'./app.html'})
class AppComponent {
  @ViewChild('mapPanel') panel!:ElementRef<HTMLDivElement>;
  status=signal(firebaseConfig.projectId?'Se încarcă…':'Date demo');
  beaches=signal<Beach[]>(firebaseConfig.projectId?[]:demo);
  query=signal('');
  filters=signal<string[]>([]);
  selected=signal<Beach|null>(null);
  message=signal('Se încarcă harta…');
  options=options;
  results=computed(()=>this.beaches().filter(b=>matches(b,this.query(),this.filters())));
  private view:any;
  private draw?:()=>void;
  private disposed=false;
  constructor(){
    if(firebaseConfig.projectId) import('./data').then(m=>m.loadBeaches()).then(data=>{this.beaches.set(data);this.status.set('Firestore')}).catch(()=>this.status.set('Eroare la citirea Firestore'));
    effect(()=>{this.results();this.selected();this.draw?.()});
  }
  search(q:string){this.query.set(q);this.selected.set(null)}
  toggle(f:string){
    this.selected.set(null);
    const group=options.slice(0,3).includes(f)?options.slice(0,3):options.slice(3,5).includes(f)?options.slice(3,5):[];
    this.filters.update(old=>old.includes(f)?old.filter(x=>x!==f):[...old.filter(x=>!group.includes(x)),f]);
  }
  reset(){
    this.search('');this.filters.set([]);
    this.view?.goTo(this.extent).catch(()=>{});
  }
  select(b:Beach){
    this.selected.set(b);
    this.view?.goTo({center:[b.longitude,b.latitude],zoom:15}).catch(()=>{});
  }
  extent={xmin:28.36,ymin:43.70,xmax:28.85,ymax:44.36,spatialReference:{wkid:4326}};
  ngAfterViewInit(){
    const fail=()=>this.message.set('Harta nu s-a încărcat. Verifică internetul și reîncarcă pagina.');
    const load=(window as any).require;
    if(!load){fail();return}
    load(['esri/Map','esri/views/MapView','esri/layers/TileLayer','esri/Basemap','esri/layers/GraphicsLayer','esri/Graphic'],
      (Map:any,View:any,Tile:any,Basemap:any,Layer:any,Graphic:any)=>{
        if(this.disposed)return;
        const imagery=new Tile({url:'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'});
        const layer=new Layer({title:'Plaje'});
        const map=new Map({basemap:new Basemap({baseLayers:[imagery]}),layers:[layer]});
        const view=this.view=new View({container:this.panel.nativeElement,map,extent:this.extent});
        this.draw=()=>{
          layer.removeAll();
          layer.addMany(this.results().map(b=>{
            const active=b===this.selected();
            return new Graphic({geometry:{type:'point',longitude:b.longitude,latitude:b.latitude},
              attributes:{id:this.beaches().indexOf(b)},symbol:{type:'simple-marker',size:active?20:13,
              color:active?'#ff814e':'#009d93',outline:{color:'white',width:2}}});
          }));
        };
        this.draw();
        view.on('click',async(event:unknown)=>{
          const hit=await view.hitTest(event,{include:[layer]});
          const b=this.beaches()[hit.results[0]?.graphic?.attributes?.id];
          if(b && this.results().includes(b))this.select(b);
        });
        view.when(()=>this.message.set(''),fail);
      },fail);
  }
  ngOnDestroy(){this.disposed=true;this.view?.destroy()}
}
bootstrapApplication(AppComponent).catch(console.error);
