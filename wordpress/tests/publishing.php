<?php
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('SVIAT_PUBLISH_DIR',sys_get_temp_dir().'/sviat-publish-test-'.bin2hex(random_bytes(6)));
mkdir(SVIAT_PUBLISH_DIR,0770);
$_SERVER['HTTP_HOST']='127.0.0.1:8088';require '/var/www/html/wp-load.php';
$failed=0;$id=0;$original_error=get_option('sviat_publish_error');
function pub_check($ok,$label){global $failed;if(!$ok)$failed++;echo ($ok?'PASS ':'FAIL ').$label."\n";}
try{
 wp_set_current_user(0);
 pub_check(rest_do_request(new WP_REST_Request('GET','/sviat/v1/publication'))->get_status()===401,'Anonymous cannot read status');
 pub_check(rest_do_request(new WP_REST_Request('POST','/sviat/v1/publication'))->get_status()===401,'Anonymous cannot retry');
 $admins=get_users(array('role'=>'administrator','number'=>1));wp_set_current_user($admins[0]->ID);
 $id=wp_insert_post(array('post_type'=>'sviat_project','post_title'=>'Publication fixture','post_status'=>'draft'));
 sviat_flush_publication();pub_check(!file_exists(SVIAT_PUBLISH_DIR.'/pending.json'),'Draft does not queue');
 wp_update_post(array('ID'=>$id,'post_status'=>'publish'));
 pub_check(!file_exists(SVIAT_PUBLISH_DIR.'/pending.json'),'Queue waits until end of save request');
 sviat_flush_publication();pub_check(file_exists(SVIAT_PUBLISH_DIR.'/pending.json'),'Publish queues');
 $first=json_decode(file_get_contents(SVIAT_PUBLISH_DIR.'/pending.json'),true);
 wp_update_post(array('ID'=>$id,'post_title'=>'Updated fixture'));sviat_flush_publication();
 $next=json_decode(file_get_contents(SVIAT_PUBLISH_DIR.'/pending.json'),true);
 pub_check($first['id']===$next['id'],'Update coalesces into existing queued request');
 unlink(SVIAT_PUBLISH_DIR.'/pending.json');
 wp_update_post(array('ID'=>$id,'post_status'=>'draft'));sviat_flush_publication();
 pub_check(file_exists(SVIAT_PUBLISH_DIR.'/pending.json'),'Unpublish queues removal');
 pub_check(rest_do_request(new WP_REST_Request('POST','/sviat/v1/publication'))->get_status()===200,'Authorized retry accepted');
 pub_check(sviat_publication_status()['stage']==='queued','Queued status reported');
}finally{
 if($id)wp_delete_post($id,true);
 remove_action('shutdown','sviat_flush_publication');
 foreach(glob(SVIAT_PUBLISH_DIR.'/*') as $file)unlink($file);rmdir(SVIAT_PUBLISH_DIR);
 if($original_error===false)delete_option('sviat_publish_error');else update_option('sviat_publish_error',$original_error);
}
exit($failed?1:0);
