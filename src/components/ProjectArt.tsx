import Sculpture from './Sculpture';
export default function ProjectArt({kind,large=false}:{kind:string;large?:boolean}){return <div className={`project-art ${kind} ${large?'large':''}`}><Sculpture kind={kind}/><span className="art-caption">INTERACTIVE PROJECT STUDY · NOT A PRODUCT SCREENSHOT</span></div>}
