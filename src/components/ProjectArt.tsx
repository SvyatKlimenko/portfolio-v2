export default function ProjectArt({kind, large=false}:{kind:string;large?:boolean}) {
 return <div className={`project-art ${kind} ${large?'large':''}`} aria-hidden="true">
  <div className="art-grid" />
  {kind==='mint'?<><div className="bank-card back"><span>FIB</span><div className="chip"/></div><div className="bank-card front"><span>First Iraqi Bank <b>↗</b></span><div className="card-line"/><strong>Everyday.<br/>Everywhere.</strong><small>Digital banking, thoughtfully built.</small></div><div className="art-dot"/></>:
  kind==='peach'?<><div className="qub-window"><span>qubstudio <b>↗</b></span><strong>Design<br/>with impact<span>.</span></strong><div className="qub-shapes"><i/><i/><i/></div><small>STRATEGY / EXPERIENCE / DIGITAL PRODUCTS</small></div></>:
  kind==='lavender'?<><div className="cms-window"><div className="window-bar"><i/><i/><i/><span>Content workspace</span></div><div className="cms-layout"><aside><i/><i/><i/><i/></aside><div><small>YOUR NEXT CHAPTER</small><strong>Content.<br/>Connected.</strong><div className="cms-blocks"><i/><i/><i/></div></div></div></div><span className="floating-label">↗ built to evolve</span></>:
  <><div className="chip-orbit one"/><div className="chip-orbit two"/><div className="processor"><span>ambiq</span><small>LESS POWER.<br/>MORE POSSIBILITY.</small></div></>}
  <span className="art-caption">PROJECT STUDY / CONCEPTUAL VISUAL</span>
 </div>
}
