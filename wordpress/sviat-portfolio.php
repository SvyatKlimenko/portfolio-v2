<?php
/**
 * Plugin Name: Sviat Portfolio Content
 * Description: Structured case editing, revisions and a private headless preview workflow.
 * Version: 2.1.0
 */
if (!defined('ABSPATH')) exit;

function sviat_project_fields() {
    return array('category'=>'Category','year'=>'Period','role'=>'Your role','intro'=>'Introduction','tags'=>'Technologies','color'=>'3D scene','url'=>'Project website','challenge'=>'Challenge','approach'=>'Contributions','outcome'=>'Outcome','seo_title'=>'SEO title','seo_description'=>'SEO description','social_image'=>'Social image','order'=>'Display order');
}
function sviat_scenes() { return array('mint'=>'Banking','peach'=>'Creative studio','lavender'=>'Content systems','blue'=>'Technology'); }
function sviat_frontend_url() { return untrailingslashit(get_option('sviat_frontend_url','')); }
function sviat_asset_version($file) { return (string) filemtime(__DIR__.'/assets/'.$file); }
function sviat_project_data($post) {
    $post=get_post($post); $item=array('slug'=>$post->post_name,'name'=>$post->post_title);
    foreach(sviat_project_fields() as $key=>$label) {
        $value=get_post_meta($post->ID,'_sviat_'.$key,true);
        if(in_array($key,array('tags','approach'),true)) $value=array_values(array_filter(array_map('trim',preg_split('/\r?\n/',(string)$value))));
        if($key==='order') $value=(int)$value;
        if($key==='social_image') { $item['socialImage']=$value?(wp_get_attachment_image_url((int)$value,'large')?:''):''; continue; }
        $output=array('seo_title'=>'seoTitle','seo_description'=>'seoDescription');
        $item[$output[$key]??$key]=$value;
    }
    return $item;
}
function sviat_project_errors($title,$slug,$meta) {
    $errors=array();
    if(!trim(wp_strip_all_tags((string)$title))) $errors['title']='Add a project name.';
    if(!$slug || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/',$slug)) $errors['slug']='Use a URL slug with lowercase letters, numbers and hyphens.';
    foreach(array('category','year','role','intro','challenge','outcome') as $key) if(!trim((string)($meta['_sviat_'.$key]??''))) $errors[$key]='Complete '.strtolower(sviat_project_fields()[$key]).'.';
    foreach(array('tags','approach') as $key) if(!trim((string)($meta['_sviat_'.$key]??''))) $errors[$key]=$key==='tags'?'Add at least one technology.':'Add at least one contribution.';
    if(!isset(sviat_scenes()[$meta['_sviat_color']??''])) $errors['color']='Choose a 3D scene.';
    $url=$meta['_sviat_url']??'';
    if($url && (!wp_http_validate_url($url) || wp_parse_url($url,PHP_URL_SCHEME)!=='https')) $errors['url']='Project website must be a valid HTTPS URL.';
    $image=(int)($meta['_sviat_social_image']??0);
    if($image && !wp_attachment_is_image($image)) $errors['social_image']='Choose an image from the Media Library.';
    return $errors;
}
function sviat_current_meta($id) { $meta=array(); foreach(sviat_project_fields() as $key=>$label) $meta['_sviat_'.$key]=get_post_meta($id,'_sviat_'.$key,true); return $meta; }

add_action('init',function(){
    register_post_type('sviat_project',array(
        'labels'=>array('name'=>'Case studies','singular_name'=>'Case study','menu_name'=>'Portfolio','add_new_item'=>'Add case study','edit_item'=>'Edit case study','all_items'=>'All case studies'),
        'public'=>false,'show_ui'=>true,'show_in_rest'=>true,'rest_base'=>'portfolio-projects',
        'supports'=>array('title','editor','custom-fields','revisions'), 'menu_icon'=>'dashicons-portfolio',
        'template'=>array(array('sviat/case-editor')), 'template_lock'=>'all',
    ));
    foreach(sviat_project_fields() as $key=>$label){
        $numeric=in_array($key,array('order','social_image'),true);
        register_post_meta('sviat_project','_sviat_'.$key,array(
            'type'=>$numeric?'integer':'string','single'=>true,'default'=>$numeric?0:($key==='color'?'mint':''),
            'label'=>$label,'show_in_rest'=>true,'revisions_enabled'=>true,
            'sanitize_callback'=>$numeric?'absint':(in_array($key,array('intro','challenge','outcome','approach','tags','seo_description'),true)?'sanitize_textarea_field':'sanitize_text_field'),
            'auth_callback'=>function($allowed,$meta_key,$post_id){return current_user_can('edit_post',$post_id);},
        ));
    }
    wp_register_script('sviat-editor',plugins_url('assets/editor.js',__FILE__),array('wp-blocks','wp-element','wp-components','wp-data','wp-core-data','wp-block-editor','wp-editor'),sviat_asset_version('editor.js'),true);
    wp_register_style('sviat-editor',plugins_url('assets/editor.css',__FILE__),array('wp-components'),sviat_asset_version('editor.css'));
    register_block_type('sviat/case-editor',array('api_version'=>3,'editor_script'=>'sviat-editor','editor_style'=>'sviat-editor','render_callback'=>function(){return '';},'supports'=>array('html'=>false,'multiple'=>false)));
});
add_filter('allowed_block_types_all',function($allowed,$context){return isset($context->post)&&$context->post->post_type==='sviat_project'?array('sviat/case-editor'):$allowed;},10,2);
// Restoring a pre-editor revision can restore an empty body. Keep the editor usable
// without rewriting that historical content until the author explicitly saves.
add_filter('rest_prepare_sviat_project',function($response,$post,$request){
    if($request->get_param('context')!=='edit' || !current_user_can('edit_post',$post->ID))return $response;
    $data=$response->get_data();
    if(isset($data['content']['raw']) && $data['content']['raw']===''){
        $data['content']['raw']='<!-- wp:sviat/case-editor /-->';
        $response->set_data($data);
    }
    return $response;
},10,3);
add_action('enqueue_block_editor_assets',function(){
    if(get_current_screen()->post_type!=='sviat_project') return;
    wp_enqueue_media();
    wp_enqueue_script('sviat-editor-compat',plugins_url('assets/editor-compat.js',__FILE__),array(),sviat_asset_version('editor-compat.js'),true);
    wp_add_inline_script('sviat-editor','window.sviatEditor='.wp_json_encode(array('frontend'=>sviat_frontend_url(),'cmsOrigin'=>home_url(),'scenes'=>sviat_scenes())).';','before');
});
// Gutenberg saves through this controller; invalid publication never overwrites the saved record.
add_filter('rest_pre_insert_sviat_project',function($prepared,$request){
    $id=(int)$request->get_param('id'); $old=$id?get_post($id):null;
    $meta=array_merge(sviat_current_meta($id),(array)$request->get_param('meta'));
    $title=$prepared->post_title??($old?$old->post_title:'');
    $slug=$prepared->post_name??($old?$old->post_name:sanitize_title($title));
    if(!$slug) $slug=sanitize_title($title);
    $status=$prepared->post_status??($old?$old->post_status:'draft');
    // Drafts may be incomplete, but explicit structured values must still be valid.
    $submitted=(array)$request->get_param('meta');
    $invalid=array();
    if(array_key_exists('_sviat_color',$submitted) && !isset(sviat_scenes()[$submitted['_sviat_color']])) $invalid['color']='Choose a valid 3D scene.';
    if(!empty($submitted['_sviat_url']) && (!wp_http_validate_url($submitted['_sviat_url']) || wp_parse_url($submitted['_sviat_url'],PHP_URL_SCHEME)!=='https')) $invalid['url']='Project website must be a valid HTTPS URL.';
    if(!empty($submitted['_sviat_social_image']) && !wp_attachment_is_image((int)$submitted['_sviat_social_image'])) $invalid['social_image']='Choose an image from the Media Library.';
    if($invalid) return new WP_Error('sviat_invalid_fields',implode(' ',array_values($invalid)),array('status'=>400,'fields'=>$invalid));
    // Validate the exact representation register_post_meta will persist. Raw HTML-only
    // input is nonempty but sanitizes to an empty required field.
    foreach(sviat_project_fields() as $key=>$label){
        $meta_key='_sviat_'.$key;
        if(array_key_exists($meta_key,$meta))$meta[$meta_key]=sanitize_meta($meta_key,$meta[$meta_key],'post','sviat_project');
    }
    if($old && in_array($old->post_status,array('publish','future'),true) && $slug!==$old->post_name) return new WP_Error('sviat_slug_locked','The published URL is protected. Arrange a redirect before changing it.',array('status'=>400));
    if(in_array($status,array('publish','future'),true)){
        $errors=sviat_project_errors($title,$slug,$meta);
        if($errors) return new WP_Error('sviat_incomplete','Not ready to publish: '.implode(' ',array_values($errors)),array('status'=>400,'fields'=>$errors));
    }
    // Imported cases may have no history. Preserve their current metadata before the first edit.
    // Core deduplicates unchanged snapshots and ignores autosaves when comparing history.
    if($old && $old->post_status!=='auto-draft') wp_save_post_revision($id);
    return $prepared;
},10,2);
// Core creates revisions on updates; retain the initial REST-created version as well.
add_action('rest_after_insert_sviat_project',function($post,$request,$creating){if($creating)wp_save_post_revision($post->ID);},10,3);
// Prevent bypass via classic forms / Quick Edit; incomplete drafts remain permitted.
add_filter('wp_insert_post_data',function($data,$postarr){
    if(($data['post_type']??'')!=='sviat_project' || (defined('REST_REQUEST')&&REST_REQUEST) || (defined('DOING_AUTOSAVE')&&DOING_AUTOSAVE)) return $data;
    if(!is_admin() || !isset($_POST['action']) || !in_array($_POST['action'],array('editpost','inline-save'),true)) return $data;
    $id=(int)($postarr['ID']??0);$old=$id?get_post($id):null;
    if($old && $old->post_status==='publish') $data['post_name']=$old->post_name;
    if(in_array($data['post_status'],array('publish','future'),true) && sviat_project_errors($data['post_title'],$data['post_name'],sviat_current_meta($id))) $data['post_status']=$old?$old->post_status:'draft';
    return $data;
},10,2);
add_filter('post_row_actions',function($actions,$post){if($post->post_type==='sviat_project')unset($actions['inline hide-if-no-js']);return $actions;},10,2);
add_action('rest_api_init',function(){
    register_rest_route('sviat/v1','/projects',array('methods'=>'GET','permission_callback'=>'__return_true','callback'=>function(){
        $posts=get_posts(array('post_type'=>'sviat_project','post_status'=>'publish','numberposts'=>100,'orderby'=>'menu_order date','order'=>'ASC'));
        usort($posts,function($a,$b){return ((int)get_post_meta($a->ID,'_sviat_order',true)<=>(int)get_post_meta($b->ID,'_sviat_order',true))?:($a->ID<=>$b->ID);});
        return rest_ensure_response(array_map('sviat_project_data',$posts));
    }));
});
// Upgrade legacy empty bodies to the fixed editor shell. Existing prose is never replaced.
add_action('admin_init',function(){
    if(get_option('sviat_editor_schema')==='3' || !current_user_can('manage_options'))return;
    $complete=true;
    foreach(get_posts(array('post_type'=>'sviat_project','post_status'=>'any','numberposts'=>-1)) as $p){
        if(!metadata_exists('post',$p->ID,'_sviat_order')) add_post_meta($p->ID,'_sviat_order',(int)$p->menu_order,true);
        if(trim($p->post_content)===''){
            // Retain a native restore point, including all registered case metadata.
            wp_save_post_revision($p->ID);
            $result=wp_update_post(array('ID'=>$p->ID,'post_content'=>'<!-- wp:sviat/case-editor /-->'),true);
            if(is_wp_error($result))$complete=false;
        }
    }
    if($complete)update_option('sviat_editor_schema','3',false);
});
add_filter('manage_sviat_project_posts_columns',function($columns){return array('cb'=>$columns['cb'],'title'=>'Case study','sviat_scene'=>'3D scene','sviat_ready'=>'Content checks','sviat_order'=>'Order','date'=>'Saved in CMS');});
add_action('manage_sviat_project_posts_custom_column',function($column,$id){
    if($column==='sviat_scene')echo esc_html(sviat_scenes()[get_post_meta($id,'_sviat_color',true)]??'Not selected');
    if($column==='sviat_order')echo (int)get_post_meta($id,'_sviat_order',true);
    if($column==='sviat_ready'){$p=get_post($id);$n=count(sviat_project_errors($p->post_title,$p->post_name,sviat_current_meta($id)));echo esc_html($n?$n.' items to complete':'Ready for site build');}
},10,2);
add_action('admin_menu',function(){
    add_submenu_page('edit.php?post_type=sviat_project','Portfolio studio','Studio overview','edit_posts','sviat-studio','sviat_studio_page');
    add_submenu_page('edit.php?post_type=sviat_project','Website connection','Website connection','manage_options','sviat-connection','sviat_connection_page');
});
add_action('admin_enqueue_scripts',function(){ $screen=get_current_screen();if($screen && !$screen->is_block_editor() && ($screen->post_type==='sviat_project'||strpos($screen->id,'sviat-')!==false)) wp_enqueue_style('sviat-studio',plugins_url('assets/editor.css',__FILE__),array(),sviat_asset_version('editor.css')); });
function sviat_studio_page(){
    $posts=get_posts(array('post_type'=>'sviat_project','post_status'=>array('publish','draft','pending','future','private'),'numberposts'=>100,'orderby'=>'menu_order date','order'=>'ASC'));
    usort($posts,function($a,$b){return ((int)get_post_meta($a->ID,'_sviat_order',true)<=>(int)get_post_meta($b->ID,'_sviat_order',true))?:($a->ID<=>$b->ID);});
    echo '<div class="wrap sviat-studio"><div class="sv-hero"><span class="sv-eyebrow">SVIAT / CONTENT STUDIO</span><h1>A home for your work.</h1><p>Write the story. Preview the experience. Prepare it for the website.</p><a class="button button-primary" href="'.esc_url(admin_url('post-new.php?post_type=sviat_project')).'">Create a case study</a></div><div class="sv-workflow"><div><b>01 · Edit</b><p>Structured content, draft saves and version history.</p></div><div><b>02 · Preview</b><p>Check current edits in the real website layout before saving.</p></div><div><b>03 · Prepare for release</b><p>Publishing makes content available to the API. The hosted website needs a separate build and deployment.</p></div></div><h2>Your case studies</h2><div class="sv-project-grid">';
    foreach($posts as $p){$meta=sviat_current_meta($p->ID);$scene=$meta['_sviat_color']?:'mint';$errors=sviat_project_errors($p->post_title,$p->post_name,$meta);echo '<a class="sv-project" href="'.esc_url(get_edit_post_link($p->ID)).'"><span class="sv-project-art sv-scene-'.esc_attr($scene).'"><span>✳</span>'.esc_html(sviat_scenes()[$scene]??'Scene').'</span><span class="sv-project-copy"><small>'.esc_html(get_post_status_object($p->post_status)->label).' · '.esc_html($errors?count($errors).' checks remaining':'Ready for site build').'</small><h3>'.esc_html($p->post_title?:'Untitled case study').'</h3><p>'.esc_html(wp_trim_words($meta['_sviat_intro'],20)).'</p><b>Edit case study →</b></span></a>';}
    echo '</div><div class="sv-note"><h2>What is editable here?</h2><p>Case content, technology lists, 3D scene presets, ordering and search/social metadata. Homepage copy, navigation, contacts and résumé are editable in Pages → Home or Portfolio → Homepage. The 3D scenes are designed presets, not a free-form scene builder.</p><p><strong>Website deployment status: see Website publication in the editor.</strong> A WordPress save is not confirmation that the hosted site has changed.</p></div></div>';
}
function sviat_connection_page(){
    if(!current_user_can('manage_options'))return;
    if(isset($_POST['sviat_connection_nonce'])&&check_admin_referer('sviat_connection','sviat_connection_nonce')){
        $url=esc_url_raw(trim(wp_unslash($_POST['frontend']??'')),array('http','https'));$parts=wp_parse_url($url);
        $valid=(!$url)||($parts&&isset($parts['host'])&&!isset($parts['user'])&&!isset($parts['pass'])&&!isset($parts['query'])&&!isset($parts['fragment'])&&(($parts['scheme']??'')==='https'||in_array($parts['host'],array('localhost','127.0.0.1'),true)));
        if($valid){update_option('sviat_frontend_url',untrailingslashit($url));echo '<div class="notice notice-success"><p>Website connection saved.</p></div>';}else echo '<div class="notice notice-error"><p>Use an HTTPS website URL, or HTTP localhost for local development.</p></div>';
    }
    echo '<div class="wrap sviat-studio"><h1>Website connection</h1><p>This controls where editors open previews. It does not deploy the website.</p><form method="post">';wp_nonce_field('sviat_connection','sviat_connection_nonce');echo '<label for="sv-frontend"><strong>Frontend website URL</strong></label><p><input class="regular-text" type="url" name="frontend" id="sv-frontend" value="'.esc_attr(sviat_frontend_url()).'" placeholder="https://portfolio.example.com"></p><p>The frontend must allow this CMS origin in its preview configuration. Draft content is sent only to this exact destination.</p>';submit_button('Save connection');echo '</form><div class="sv-note"><h2>Current publishing model</h2><p>WordPress → published content API → website build → deployment. The Website publication editor panel reports deployment stages when the server publisher is configured.</p><p>No application passwords or API secrets are sent to the preview browser.</p></div></div>';
}
// Native Preview opens a private wrapper; the embedded frontend receives the current user's saved autosave.
add_filter('preview_post_link',function($link,$post){if($post->post_type!=='sviat_project')return $link;return wp_nonce_url(admin_url('admin-post.php?action=sviat_preview&post='.$post->ID),'sviat_preview_'.$post->ID);},10,2);
add_action('admin_post_sviat_preview',function(){
    $id=absint($_GET['post']??0);check_admin_referer('sviat_preview_'.$id);$p=get_post($id);
    if(!$p||$p->post_type!=='sviat_project'||!current_user_can('edit_post',$id))wp_die('Preview unavailable.','Preview unavailable',array('response'=>403));
    $front=sviat_frontend_url();if(!$front)wp_die('Configure the frontend URL in Portfolio → Website connection.');
    $data=sviat_project_data($p);$autosave=wp_get_post_autosave($id,get_current_user_id());
    if($autosave && strtotime($autosave->post_modified_gmt)>strtotime($p->post_modified_gmt)){$draft=sviat_project_data($autosave);$draft['slug']=$p->post_name;$data=$draft;}
    nocache_headers();header('X-Robots-Tag: noindex, nofollow');
    $origin=wp_parse_url($front,PHP_URL_SCHEME).'://'.wp_parse_url($front,PHP_URL_HOST).(wp_parse_url($front,PHP_URL_PORT)?':'.wp_parse_url($front,PHP_URL_PORT):'');
    echo '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Private case preview</title></head><body style="margin:0"><iframe id="preview" title="Private case preview" style="border:0;width:100%;height:100vh" src="'.esc_url($front.'/preview/').'"></iframe><script>const frame=document.getElementById("preview"),origin='.wp_json_encode($origin).',project='.wp_json_encode($data,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).';window.addEventListener("message",event=>{if(event.origin===origin&&event.source===frame.contentWindow&&event.data?.type==="sviat-preview-ready")frame.contentWindow.postMessage({type:"sviat-preview-data",project},origin)});</script></body></html>';exit;
});

// The headless site never needs the public user list; it exposes the administrator login name.
add_filter('rest_endpoints',function($endpoints){
    if(!is_user_logged_in()) foreach(array_keys($endpoints) as $route) if(strpos($route,'/wp/v2/users')===0) unset($endpoints[$route]);
    return $endpoints;
});
add_filter('redirect_canonical',function($url){return isset($_GET['author'])?false:$url;});
add_action('template_redirect',function(){if(isset($_GET['author'])||is_author()){status_header(404);nocache_headers();exit;}});

// Outgoing mail through SMTP when configured via container environment (secrets never live in the database).
add_action('phpmailer_init',function($mail){
    $host=getenv('SVIAT_SMTP_HOST');if(!$host)return;
    $mail->isSMTP();$mail->Host=$host;$mail->Port=(int)(getenv('SVIAT_SMTP_PORT')?:587);
    $mail->SMTPSecure=getenv('SVIAT_SMTP_SECURE')?:'tls';$mail->SMTPAuth=true;
    $mail->Username=(string)getenv('SVIAT_SMTP_USER');$mail->Password=(string)getenv('SVIAT_SMTP_PASSWORD');
});
add_filter('wp_mail_from',function($from){$u=getenv('SVIAT_SMTP_USER');return $u&&is_email($u)?$u:$from;});
add_filter('wp_mail_from_name',function(){return 'Portfolio CMS';});

require_once __DIR__.'/home.php';
require_once __DIR__.'/publishing.php';
