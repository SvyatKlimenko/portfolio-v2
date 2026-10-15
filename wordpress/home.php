<?php
if (!defined('ABSPATH')) exit;
function sviat_home_defaults(){static $d;return $d??($d=json_decode(file_get_contents(__DIR__.'/home-defaults.json'),true));}
function sviat_is_home($id){return (int)$id>0 && (int)$id===(int)get_option('sviat_home_page_id');}
function sviat_home_schema(){
 $properties=array();
 foreach(sviat_home_defaults() as $key=>$value){
  if(is_string($value))$schema=array('type'=>'string','maxLength'=>10000);
  elseif(is_int($value))$schema=array('type'=>'integer','minimum'=>0);
  elseif($key==='featuredProjects')$schema=array('type'=>'array','maxItems'=>30,'uniqueItems'=>true,'items'=>array('type'=>'string','pattern'=>'^[a-z0-9]+(?:-[a-z0-9]+)*$'));
  else{$row=array();foreach(array_keys($value[0]) as $k)$row[$k]=array('type'=>'string','maxLength'=>10000);$schema=array('type'=>'array','maxItems'=>30,'items'=>array('type'=>'object','properties'=>$row,'required'=>array_keys($row),'additionalProperties'=>false));}
  $properties[$key]=$schema;
 }
 return array('type'=>'object','properties'=>$properties,'required'=>array_keys($properties),'additionalProperties'=>false);
}
function sviat_home_clean($data){
 if(!is_array($data))return sviat_home_defaults();
 $clean=array();foreach(sviat_home_defaults() as $key=>$default){
  $value=$data[$key]??$default;
  if(is_string($default))$clean[$key]=sanitize_textarea_field($value);
  elseif(is_int($default))$clean[$key]=absint($value);
  elseif($key==='featuredProjects')$clean[$key]=array_values(array_unique(array_map('sanitize_title',$value)));
  else{$clean[$key]=array();foreach($value as $row){$item=array();foreach(array_keys($default[0]) as $k)$item[$k]=sanitize_textarea_field($row[$k]??'');$clean[$key][]=$item;}}
 }return $clean;
}
function sviat_home_safe_link($value){
 if(!is_string($value)||preg_match('/[\x00-\x20\\\\]/',$value))return false;
 if(preg_match('/^#[a-z][a-z0-9-]*$/i',$value))return true;
 if(strpos($value,'/')===0&&strpos($value,'//')!==0)return true;
 $p=wp_parse_url($value);return $p&&!empty($p['host'])&&empty($p['user'])&&empty($p['pass'])&&(($p['scheme']??'')==='https'||(($p['scheme']??'')==='http'&&in_array($p['host'],array('127.0.0.1','localhost','[::1]'),true)));
}
function sviat_home_validate($data,$publishing=false){
 $valid=rest_validate_value_from_schema($data,sviat_home_schema(),'Homepage');if(is_wp_error($valid))return $valid;
 foreach($data as $key=>$value)if(is_string($value)&&str_ends_with($key,'Url')&&$value!==''&&!sviat_home_safe_link($value))return new WP_Error('sviat_home_link','Use an HTTPS URL, local website path or section anchor.',array('status'=>400));
 if($data['contactEmail']&&!is_email($data['contactEmail']))return new WP_Error('sviat_home_email','Enter a valid contact email.',array('status'=>400));
 foreach($data['socials'] as $row)if(!$row['label']||!sviat_home_safe_link($row['url']))return new WP_Error('sviat_home_social','Each social link needs a label and a valid URL.',array('status'=>400));
 if($data['resumeId']){
  if(get_post_mime_type($data['resumeId'])!=='application/pdf'||wp_get_attachment_url($data['resumeId'])!==$data['resumeUrl'])return new WP_Error('sviat_home_resume','Select a PDF résumé from the Media Library.',array('status'=>400));
 }elseif($data['resumeUrl']!=='/resume.pdf')return new WP_Error('sviat_home_resume','Upload a PDF or restore the original résumé.',array('status'=>400));
 if($publishing){
  $clean=sviat_home_clean($data);
  foreach(array('heroHeading','heroAccent','heroDescription','heroButton','heroButtonUrl','heroResumeLabel','navBrand','navContact','navContactUrl','contactEmail','footerName') as $key)if(!trim($clean[$key]))return new WP_Error('sviat_home_required','Complete the required homepage field: '.$key,array('status'=>400));
 }
 return true;
}
function sviat_home_data($id){return array_replace(sviat_home_defaults(),(array)get_post_meta($id,'_sviat_home',true));}
add_action('init',function(){
 register_post_meta('page','_sviat_home',array('type'=>'object','single'=>true,'default'=>sviat_home_defaults(),'show_in_rest'=>array('schema'=>sviat_home_schema()),'revisions_enabled'=>true,'sanitize_callback'=>'sviat_home_clean','auth_callback'=>function($allowed,$key,$id){return sviat_is_home(wp_is_post_revision($id)?:$id)&&current_user_can('edit_post',$id);}));
 wp_register_script('sviat-home-editor',plugins_url('assets/home-editor.js',__FILE__),array('wp-blocks','wp-element','wp-components','wp-data','wp-core-data','wp-block-editor','wp-editor'),sviat_asset_version('home-editor.js'),true);
 register_block_type('sviat/home-editor',array('api_version'=>3,'editor_script'=>'sviat-home-editor','editor_style'=>'sviat-editor','render_callback'=>function(){return '';},'supports'=>array('html'=>false,'multiple'=>false)));
});
add_action('admin_init',function(){
 if(get_option('sviat_home_page_id')||!current_user_can('manage_options'))return;
 $id=wp_insert_post(array('post_type'=>'page','post_title'=>'Home','post_name'=>'portfolio-home','post_status'=>'publish','post_content'=>'<!-- wp:sviat/home-editor /-->'),true);
 if(is_wp_error($id))return;
 update_option('sviat_home_page_id',$id,false);update_post_meta($id,'_sviat_home',sviat_home_defaults());wp_save_post_revision($id);
});
add_action('admin_menu',function(){if($id=get_option('sviat_home_page_id'))add_submenu_page('edit.php?post_type=sviat_project','Homepage','Homepage','edit_pages','post.php?post='.(int)$id.'&action=edit');});
add_filter('block_editor_settings_all',function($settings,$context){if(isset($context->post)&&sviat_is_home($context->post->ID)){$settings['template']=array(array('sviat/home-editor'));$settings['templateLock']='all';$settings['canLockBlocks']=false;$settings['codeEditingEnabled']=false;}return $settings;},20,2);
add_filter('allowed_block_types_all',function($allowed,$context){return isset($context->post)&&sviat_is_home($context->post->ID)?array('sviat/home-editor'):$allowed;},20,2);
add_action('enqueue_block_editor_assets',function(){
 global $post;if(!$post||!sviat_is_home($post->ID))return;
 wp_enqueue_media();wp_enqueue_script('sviat-editor-compat',plugins_url('assets/editor-compat.js',__FILE__),array(),sviat_asset_version('editor-compat.js'),true);
 $projects=get_posts(array('post_type'=>'sviat_project','post_status'=>'publish','numberposts'=>100));
 wp_add_inline_script('sviat-home-editor','window.sviatHome='.wp_json_encode(array('defaults'=>sviat_home_defaults(),'frontend'=>sviat_frontend_url(),'projects'=>array_map('sviat_project_data',$projects))).';','before');
});
add_filter('rest_pre_insert_page',function($prepared,$request){
 $id=(int)$request->get_param('id');$submitted=(array)$request->get_param('meta');
 if(!sviat_is_home($id))return $prepared;
 $old=get_post($id);$data=$submitted['_sviat_home']??sviat_home_data($id);
 $valid=sviat_home_validate($data,in_array($prepared->post_status??$old->post_status,array('publish','future'),true));if(is_wp_error($valid))return $valid;
 if(isset($prepared->post_content)&&trim($prepared->post_content)!=='<!-- wp:sviat/home-editor /-->')return new WP_Error('sviat_home_structure','The homepage uses its fixed editor. Edit the fields instead of removing the block.',array('status'=>400));
 wp_save_post_revision($id);return $prepared;
},20,2);
add_filter('rest_prepare_page',function($response,$post,$request){if(sviat_is_home($post->ID)&&$request->get_param('context')==='edit'&&current_user_can('edit_post',$post->ID)){$data=$response->get_data();$data['content']['raw']='<!-- wp:sviat/home-editor /-->';$response->set_data($data);}return $response;},20,3);
add_action('rest_api_init',function(){register_rest_route('sviat/v1','/home',array('methods'=>'GET','permission_callback'=>'__return_true','callback'=>function(){
 $id=(int)get_option('sviat_home_page_id');if(!$id||get_post_status($id)!=='publish')return new WP_Error('sviat_home_missing','No published homepage.',array('status'=>404));return rest_ensure_response(sviat_home_data($id));
}));});
add_filter('page_link',function($link,$id){return sviat_is_home($id)&&sviat_frontend_url()?sviat_frontend_url().'/':$link;},20,2);
add_filter('preview_post_link',function($link,$post){return sviat_is_home($post->ID)?wp_nonce_url(admin_url('admin-post.php?action=sviat_home_preview&post='.$post->ID),'sviat_home_preview_'.$post->ID):$link;},20,2);
add_action('admin_post_sviat_home_preview',function(){
 $id=absint($_GET['post']??0);check_admin_referer('sviat_home_preview_'.$id);
 if(!sviat_is_home($id)||!current_user_can('edit_post',$id))wp_die('Preview unavailable.','',array('response'=>403));
 $front=sviat_frontend_url();if(!$front)wp_die('Configure the frontend URL in Portfolio → Website connection.');
 $data=sviat_home_data($id);$p=get_post($id);$autosave=wp_get_post_autosave($id,get_current_user_id());
 if($autosave&&strtotime($autosave->post_modified_gmt)>strtotime($p->post_modified_gmt))$data=sviat_home_data($autosave->ID);
 $projects=array_map('sviat_project_data',get_posts(array('post_type'=>'sviat_project','post_status'=>'publish','numberposts'=>100)));
 $origin=wp_parse_url($front,PHP_URL_SCHEME).'://'.wp_parse_url($front,PHP_URL_HOST).(wp_parse_url($front,PHP_URL_PORT)?':'.wp_parse_url($front,PHP_URL_PORT):'');
 nocache_headers();header('X-Robots-Tag: noindex, nofollow');
 echo '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Homepage preview</title></head><body style="margin:0"><iframe id="preview" title="Homepage website preview" style="border:0;width:100%;height:100vh" src="'.esc_url($front.'/preview/home/').'"></iframe><script>const frame=document.getElementById("preview"),origin='.wp_json_encode($origin).',snapshot='.wp_json_encode(array('type'=>'sviat-home-preview-data','home'=>$data,'projects'=>$projects),JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';window.addEventListener("message",e=>{if(e.origin===origin&&e.source===frame.contentWindow&&e.data?.type==="sviat-home-preview-ready")frame.contentWindow.postMessage(snapshot,origin)});</script></body></html>';exit;
});
