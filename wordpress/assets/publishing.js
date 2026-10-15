(function(wp){
  const {createElement:h,useState,useEffect}=wp.element;
  const stages={disconnected:'Not connected',idle:'No publication yet',queued:'Queued',dependencies:'Installing dependencies',build:'Building website',check:'Checking export',publish:'Publishing',success:'Website updated',error:'Publication failed'};
  function Panel(){
    const [status,setStatus]=useState({stage:'idle'}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
    useEffect(()=>{
      let alive=true,timer;
      async function read(){
        try { const data=await wp.apiFetch({path:'/sviat/v1/publication'});if(alive){setStatus(data);setError('');} }
        catch(e){if(alive)setError(e.message||'Cannot read publication status.');}
        if(alive)timer=setTimeout(read,3000);
      }
      read();return()=>{alive=false;clearTimeout(timer);};
    },[]);
    async function retry(){setBusy(true);try{setStatus(await wp.apiFetch({path:'/sviat/v1/publication',method:'POST'}));setError('');}catch(e){setError(e.message);}finally{setBusy(false);}}
    const active=['dependencies','build','check','publish'].includes(status.stage);
    return h(wp.editor.PluginDocumentSettingPanel,{name:'sviat-publication',title:'Website publication'},
      h('p',{'aria-live':'polite',role:'status'},stages[status.stage]||'Unknown status'),
      active?h(wp.components.Spinner):null,
      active&&status.queued?h('p',null,'Newer changes are queued for the next build.'):null,
      h('ol',null,...['queued','dependencies','build','check','publish','success'].map(s=>h('li',{key:s,style:{fontWeight:status.stage===s?700:400}},stages[s]))),
      status.updatedAt?h('p',null,'Last status: '+new Date(status.updatedAt).toLocaleString()):null,
      status.message?h('p',null,status.message):null,
      error?h(wp.components.Notice,{status:'error',isDismissible:false},error):null,
      h('p',null,'Saving WordPress content and publishing the website are separate steps.'),
      h(wp.components.Button,{variant:'secondary',disabled:busy||active||status.stage==='queued'||status.stage==='disconnected',onClick:retry},busy?'Queuing…':status.stage==='error'?'Retry publication':'Publish website'),
      status.stage==='success'&&window.sviatPublishing?.frontend?h('p',null,h('a',{href:window.sviatPublishing.frontend,target:'_blank',rel:'noopener noreferrer'},'Open website ↗')):null
    );
  }
  wp.plugins.registerPlugin('sviat-publication',{render:Panel});
})(window.wp);
