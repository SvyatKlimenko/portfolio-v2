<?php
if (!defined('ABSPATH')) exit;
function sviat_publish_dir() { return defined('SVIAT_PUBLISH_DIR') ? SVIAT_PUBLISH_DIR : ''; }
function sviat_publish_queue() {
    $dir=sviat_publish_dir();
    if ($dir && is_file($dir.'/pending.json') && !is_link($dir.'/pending.json')) return array('stage'=>'queued'); // already queued: coalesce, do not rewrite
    if (!$dir || !is_dir($dir) || !is_writable($dir)) return new WP_Error('publisher_unavailable','Publisher is not configured or its queue is unavailable.',array('status'=>503));
    $job=array('id'=>wp_generate_uuid4(),'requestedAt'=>gmdate('c'));
    $temp=tempnam($dir,'request-');
    if (!$temp) return new WP_Error('queue_write','Cannot create publication request.',array('status'=>503));
    $ok=file_put_contents($temp,wp_json_encode($job))!==false;
    chmod($temp,0660);
    if (!$ok || !rename($temp,$dir.'/pending.json')) { @unlink($temp); return new WP_Error('queue_write','Cannot queue publication.',array('status'=>503)); }
    delete_option('sviat_publish_error');
    return $job;
}
function sviat_request_publication($id) {
    if (wp_is_post_revision($id) || wp_is_post_autosave($id)) return;
    if (get_post_type($id)!=='sviat_project' && !sviat_is_home($id)) return;
    // Run once after REST has saved registered metadata, not inside save_post.
    if (!empty($GLOBALS['sviat_publish_requested'])) return;
    $GLOBALS['sviat_publish_requested']=true;
    add_action('shutdown','sviat_flush_publication');
}
function sviat_flush_publication(){
        if(empty($GLOBALS['sviat_publish_requested'])) return;
        $GLOBALS['sviat_publish_requested']=false;
        if (!sviat_publish_dir()) return;
        $result=sviat_publish_queue();
        if(is_wp_error($result)) update_option('sviat_publish_error',$result->get_error_message(),false);
}
add_action('transition_post_status',function($new,$old,$post){
    if ($new==='publish'||$old==='publish') sviat_request_publication($post->ID);
},10,3);
// Switching the home page changes the public site even though no published post changes status.
add_action('updated_option',function($option,$old,$new){if($option==='sviat_home_page_id'&&$old!==$new)sviat_request_publication((int)$new);},10,3);
add_action('before_delete_post',function($id){if(get_post_status($id)==='publish')sviat_request_publication($id);});
function sviat_publication_status() {
    $dir=sviat_publish_dir();
    if (!$dir) return array('stage'=>'disconnected','message'=>'Publisher is not configured on this server.');
    if (($status0=is_readable($dir.'/status.json')?json_decode(file_get_contents($dir.'/status.json'),true):null) && ($status0['stage']??'')==='success' && get_option('sviat_publish_error')) delete_option('sviat_publish_error');
    if ($error=get_option('sviat_publish_error')) return array('stage'=>'error','message'=>$error);
    $status=is_readable($dir.'/status.json')?json_decode(file_get_contents($dir.'/status.json'),true):array();
    if (!is_array($status)) $status=array();
    $status['queued']=file_exists($dir.'/pending.json');
    if (!$status || !isset($status['stage'])) $status['stage']=$status['queued']?'queued':'idle';
    if ($status['queued'] && in_array($status['stage'],array('success','error','idle'),true)) $status['stage']='queued';
    return $status;
}
add_action('rest_api_init',function(){
    register_rest_route('sviat/v1','/publication',array(
        array('methods'=>'GET','permission_callback'=>function(){return current_user_can('publish_pages');},'callback'=>function(){return rest_ensure_response(sviat_publication_status());}),
        array('methods'=>'POST','permission_callback'=>function(){return current_user_can('publish_pages');},'callback'=>function(){ $job=sviat_publish_queue();return is_wp_error($job)?$job:rest_ensure_response(array('stage'=>'queued')); }),
    ));
});
add_action('enqueue_block_editor_assets',function(){
    $screen=get_current_screen();
    if (!$screen || !in_array($screen->post_type,array('page','sviat_project'),true) || !current_user_can('publish_pages')) return;
    wp_enqueue_script('sviat-publishing',plugins_url('assets/publishing.js',__FILE__),array('wp-plugins','wp-editor','wp-element','wp-components','wp-api-fetch'),filemtime(__DIR__.'/assets/publishing.js'),true);
    wp_localize_script('sviat-publishing','sviatPublishing',array('frontend'=>esc_url_raw(sviat_frontend_url())));
});
