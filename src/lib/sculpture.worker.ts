import {createSculpture,type SceneController,type SceneSize,type SceneState} from './sculpture-engine';

type Message={type:'init';canvas:OffscreenCanvas;kind:string;compact:boolean;size:SceneSize;state:SceneState}|{type:'resize';size:SceneSize}|{type:'update';state:SceneState};
let scene:SceneController|undefined;
self.onmessage=(event:MessageEvent<Message>)=>{
 const message=event.data;
 if(message.type==='init'){
  scene?.dispose();
  scene=createSculpture(message.canvas,message.kind,message.compact,()=>self.postMessage({type:'ready'}),()=>self.postMessage({type:'failed'}));
  scene.resize(message.size);scene.update(message.state);
 }else if(message.type==='resize')scene?.resize(message.size);
 else scene?.update(message.state);
};
