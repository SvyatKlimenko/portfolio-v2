<?php
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
$_SERVER['HTTP_HOST']='127.0.0.1:8088';require '/var/www/html/wp-load.php';require_once ABSPATH.'wp-admin/includes/user.php';
$original=get_option('sviat_home_page_id');$ids=array();$attachments=array();$users=array();$checks=0;$failed=0;
function home_check($ok,$label){global $checks,$failed;$checks++;if(!$ok)$failed++;echo ($ok?'PASS ':'FAIL ').$label."\n";}
function home_request($method,$route,$data=array()){$r=new WP_REST_Request($method,$route);if($method==='GET')$r->set_query_params($data);else $r->set_body_params($data);return rest_do_request($r);}
try{
 foreach(array('editor','subscriber') as $role){$users[$role]=wp_insert_user(array('user_login'=>'home-qa-'.$role.'-'.wp_generate_password(8,false),'user_pass'=>wp_generate_password(30),'role'=>$role));}
 wp_set_current_user($users['editor']);
 $id=wp_insert_post(array('post_type'=>'page','post_title'=>'Isolated homepage test','post_status'=>'publish','post_content'=>'<!-- wp:sviat/home-editor /-->'));$ids[]=$id;update_option('sviat_home_page_id',$id);
 $defaults=sviat_home_defaults();update_post_meta($id,'_sviat_home',$defaults);wp_save_post_revision($id);
 $route='/wp/v2/pages/'.$id;
 $changed=$defaults;$changed['heroHeading']='Changed headline';$changed['contactEmail']='editor@example.com';$changed['featuredProjects']=array_reverse($defaults['featuredProjects']);$changed['capabilities'][0]['title']='Changed capability';$changed['experience'][0]['name']='Changed employer';
 $response=home_request('POST',$route,array('meta'=>array('_sviat_home'=>$changed)));
 home_check($response->get_status()===200,'Editor saves complete homepage through native REST');
 home_check(get_post_meta($id,'_sviat_home',true)===$changed,'All content, selection and row fields persist');
 $revision=0;foreach(wp_get_post_revisions($id) as $rev)if(get_post_meta($rev->ID,'_sviat_home',true)===$defaults){$revision=$rev->ID;break;}
 home_check((bool)$revision,'Original homepage object retained in revisions');if($revision)wp_restore_post_revision($revision);
 home_check(get_post_meta($id,'_sviat_home',true)===$defaults,'Revision restores entire homepage');
 foreach(array(array('heroButtonUrl','javascript:alert(1)'),array('navContactUrl','//untrusted.example'),array('contactEmail','not email'),array('heroHeading','<b></b>'),array('resumeId',999999)) as [$key,$value]){
  $bad=$defaults;$bad[$key]=$value;$response=home_request('POST',$route,array('meta'=>array('_sviat_home'=>$bad)));
  home_check($response->get_status()>=400,'Reject invalid '.$key);home_check(get_post_meta($id,'_sviat_home',true)===$defaults,'Rejected edit preserves homepage');
 }
 $upload=wp_upload_bits('home-workflow-test.pdf',null,file_get_contents('/demo/home-test-resume.pdf'));
 if($upload['error'])throw new RuntimeException('PDF fixture upload failed.');
 $attachment=wp_insert_attachment(array('post_title'=>'Homepage PDF fixture','post_mime_type'=>'application/pdf','post_status'=>'inherit'),$upload['file']);$attachments[]=$attachment;
 $pdf=$defaults;$pdf['resumeId']=$attachment;$pdf['resumeUrl']=wp_get_attachment_url($attachment);
 $response=home_request('POST',$route,array('meta'=>array('_sviat_home'=>$pdf)));
 home_check($response->get_status()===200,'PDF attachment can be selected through native save');
 home_check(sviat_home_data($id)['resumeUrl']===$upload['url'],'PDF URL is delivered to every frontend resume link');
 $bad=$pdf;$bad['resumeUrl']='https://example.com/other.pdf';home_check(is_wp_error(sviat_home_validate($bad)),'Mismatched PDF attachment and URL rejected');
 home_request('POST',$route,array('meta'=>array('_sviat_home'=>$defaults)));
 $draft=$defaults;$draft['heroHeading']='Private recovery copy';
 $auto=home_request('POST',$route.'/autosaves',array('title'=>'Isolated homepage test','content'=>'<!-- wp:sviat/home-editor /-->','meta'=>array('_sviat_home'=>$draft)));
 home_check($auto->get_status()<300,'Native autosave accepts homepage fields');$a=wp_get_post_autosave($id,$users['editor']);home_check($a&&get_post_meta($a->ID,'_sviat_home',true)===$draft,'Autosave stores private field object');
 home_check(get_post_meta($id,'_sviat_home',true)===$defaults,'Autosave never overwrites published content');
 wp_set_current_user(0);$public=home_request('GET','/sviat/v1/home');home_check($public->get_status()===200&&$public->get_data()===$defaults,'Public API returns only published homepage');
 home_check(home_request('GET',$route.'/autosaves',array('context'=>'edit'))->get_status()>=400,'Anonymous cannot read autosaves');
 wp_set_current_user($users['subscriber']);home_check(home_request('POST',$route,array('meta'=>array('_sviat_home'=>$changed)))->get_status()>=400,'Subscriber cannot edit homepage');
 wp_set_current_user($users['editor']);wp_update_post(array('ID'=>$id,'post_status'=>'draft'));wp_set_current_user(0);home_check(home_request('GET','/sviat/v1/home')->get_status()===404,'Unpublished homepage is not exposed');
 $valid=$defaults;$valid['socials'][0]['url']='data:text/html,bad';home_check(is_wp_error(sviat_home_validate($valid)),'Unsafe social URL rejected');
 home_check(!sviat_home_safe_link('/\\evil.example'),'Backslash URL rejected');home_check(sviat_home_safe_link('#work')&&sviat_home_safe_link('/resume.pdf'),'Local anchors and file links supported');
}catch(Throwable $e){$failed++;echo 'ERROR '.$e->getMessage()."\n";}finally{update_option('sviat_home_page_id',$original);foreach($attachments as $id)wp_delete_attachment($id,true);foreach($ids as $id)wp_delete_post($id,true);foreach($users as $id)if(!is_wp_error($id))wp_delete_user($id);}
echo "$checks checks, $failed failed\n";exit($failed?1:0);
