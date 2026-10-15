<?php
/** Run with PHP CLI inside the demo WordPress container. Creates and removes only its own fixtures. */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$_SERVER['HTTP_HOST'] = '127.0.0.1:8088';
require getenv('WP_LOAD_PATH') ?: '/var/www/html/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/user.php';

$fixture_posts = array();
$fixture_users = array();
$failures = array();
$checks = 0;
function check_editor_workflow($condition, $message) {
    global $checks, $failures;
    $checks++;
    echo ($condition ? 'PASS ' : 'FAIL ') . $message . "\n";
    if (!$condition) $failures[] = $message;
}
function editor_request($method, $route, $params = array()) {
    $request = new WP_REST_Request($method, $route);
    if($method==='GET')$request->set_query_params($params);
    else $request->set_body_params($params);
    return rest_do_request($request);
}
function editor_success($response) { return $response->get_status() >= 200 && $response->get_status() < 300; }
function editor_fixture($response) {
    global $fixture_posts;
    $data = $response->get_data();
    if (!editor_success($response) || empty($data['id'])) throw new RuntimeException('Fixture creation failed: ' . wp_json_encode($data));
    $fixture_posts[] = (int) $data['id'];
    return (int) $data['id'];
}

try {
    foreach (array('editor', 'subscriber') as $role) {
        $uid = wp_insert_user(array('user_login' => 'sviat-test-' . $role . '-' . wp_generate_password(10, false), 'user_pass' => wp_generate_password(32), 'role' => $role));
        if (is_wp_error($uid)) throw new RuntimeException('Could not create test user.');
        $fixture_users[$role] = $uid;
    }
    wp_set_current_user($fixture_users['editor']);
    $route = '/wp/v2/portfolio-projects';
    $draft = editor_fixture(editor_request('POST', $route, array('title'=>'Workflow draft fixture', 'status'=>'draft')));
    check_editor_workflow(get_post_status($draft) === 'draft', 'Incomplete draft can be saved');
    $blocked = editor_request('POST', "$route/$draft", array('status'=>'publish'));
    check_editor_workflow(!editor_success($blocked) && get_post_status($draft) === 'draft', 'Incomplete draft cannot publish');

    $meta = array('_sviat_category'=>'TEST CATEGORY', '_sviat_year'=>'2026', '_sviat_role'=>'Developer', '_sviat_intro'=>'Integration test introduction.', '_sviat_tags'=>"WordPress\nReact", '_sviat_color'=>'mint', '_sviat_url'=>'https://example.com', '_sviat_challenge'=>'A test challenge.', '_sviat_approach'=>"First contribution.\nSecond contribution.", '_sviat_outcome'=>'A test outcome.', '_sviat_order'=>3, '_sviat_seo_title'=>'Test SEO title', '_sviat_seo_description'=>'Test SEO description.', '_sviat_social_image'=>0);
    $published = editor_fixture(editor_request('POST', $route, array('title'=>'Workflow published fixture', 'status'=>'publish', 'content'=>'<!-- wp:sviat/case-editor /-->', 'meta'=>$meta)));
    check_editor_workflow(get_post_status($published) === 'publish', 'Editor can publish complete project');
    foreach ($meta as $key=>$value) check_editor_workflow((string)get_post_meta($published, $key, true) === (string)$value, "Native REST saves $key");
    $bad = editor_request('POST', "$route/$published", array('meta'=>array('_sviat_intro'=>'')));
    check_editor_workflow(!editor_success($bad) && get_post_meta($published, '_sviat_intro', true) === $meta['_sviat_intro'], 'Invalid published edit rejected without corrupting existing field');
    $bad = editor_request('POST', "$route/$published", array('meta'=>array('_sviat_intro'=>'<b></b>')));
    check_editor_workflow(!editor_success($bad) && get_post_meta($published, '_sviat_intro', true) === $meta['_sviat_intro'], 'HTML-only required intro rejected before sanitization can corrupt published data');
    $bad = editor_request('POST', "$route/$published", array('meta'=>array('_sviat_approach'=>'<p></p>')));
    check_editor_workflow(!editor_success($bad) && get_post_meta($published, '_sviat_approach', true) === $meta['_sviat_approach'], 'HTML-only required list rejected without corrupting contributions');
    $bad = editor_request('POST', "$route/$draft", array('meta'=>array('_sviat_color'=>'invalid-scene')));
    check_editor_workflow(!editor_success($bad), 'Invalid scene preset rejected at REST boundary');
    $bad = editor_request('POST', "$route/$draft", array('meta'=>array('_sviat_url'=>'javascript:alert(1)')));
    check_editor_workflow(!editor_success($bad), 'Unsafe URL rejected at REST boundary');
    $original_slug=get_post_field('post_name',$published);
    $bad = editor_request('POST', "$route/$published", array('slug'=>'changed-published-url'));
    check_editor_workflow(!editor_success($bad) && get_post_field('post_name',$published)===$original_slug, 'Published URL is protected');
    $legacy=wp_insert_post(array('post_type'=>'sviat_project','post_title'=>'Workflow legacy import fixture','post_status'=>'publish','post_author'=>$fixture_users['editor']));
    $fixture_posts[]=$legacy;
    foreach($meta as $key=>$value)update_post_meta($legacy,$key,$value);
    check_editor_workflow(!wp_get_post_revisions($legacy), 'Legacy fixture starts without revision history');
    $saved=editor_request('POST',"$route/$legacy",array('meta'=>array('_sviat_intro'=>'First edit of imported case.')));
    $baseline=0;
    foreach(wp_get_post_revisions($legacy) as $revision)if(get_post_meta($revision->ID,'_sviat_intro',true)===$meta['_sviat_intro'])$baseline=$revision->ID;
    check_editor_workflow(editor_success($saved)&&$baseline,'First imported-case edit preserves previous metadata');
    if($baseline){
        wp_restore_post_revision($baseline);
        $edit=editor_request('GET',"$route/$legacy",array('context'=>'edit'));
        $edit_data=$edit->get_data();
        check_editor_workflow(editor_success($edit) && ($edit_data['content']['raw']??'')==='<!-- wp:sviat/case-editor /-->','Restored empty legacy revision exposes fixed editor shell');
        check_editor_workflow(get_post_field('post_content',$legacy)==='', 'Edit response does not rewrite restored historical body');
    }

    $changed = $meta;
    $changed['_sviat_intro'] = 'Revised introduction.';
    $changed['_sviat_tags'] = "Next.js\nPHP";
    $changed['_sviat_approach'] = "Revised first contribution.\nRevised second contribution.";
    $changed['_sviat_order'] = 8;
    $changed['_sviat_seo_title'] = 'Revised SEO title';
    $saved = editor_request('POST', "$route/$published", array('meta'=>$changed));
    check_editor_workflow(editor_success($saved), 'Metadata-only edit saves');
    $restore_id = 0;
    foreach (wp_get_post_revisions($published) as $revision) {
        if (!wp_is_post_autosave($revision->ID) && get_post_meta($revision->ID, '_sviat_intro', true) === $meta['_sviat_intro']) { $restore_id = $revision->ID; break; }
    }
    check_editor_workflow($restore_id > 0, 'Previous metadata version stored as native revision');
    if ($restore_id) {
        wp_restore_post_revision($restore_id);
        foreach ($meta as $key=>$value) check_editor_workflow((string)get_post_meta($published, $key, true) === (string)$value, "Revision restores $key");
    }

    $autosave_meta = $meta;
    $autosave_meta['_sviat_intro'] = 'Unsaved autosave introduction.';
    $autosave = editor_request('POST', "$route/$published/autosaves", array('title'=>'Workflow published fixture', 'content'=>'<!-- wp:sviat/case-editor /-->', 'meta'=>$autosave_meta));
    check_editor_workflow(editor_success($autosave), 'Native autosave accepts edited metadata');
    $autosave_post = wp_get_post_autosave($published, $fixture_users['editor']);
    check_editor_workflow($autosave_post && get_post_meta($autosave_post->ID, '_sviat_intro', true) === $autosave_meta['_sviat_intro'], 'Autosave stores unsaved field value');
    check_editor_workflow(get_post_meta($published, '_sviat_intro', true) === $meta['_sviat_intro'], 'Autosave does not change published field');

    wp_set_current_user(0);
    $public = editor_request('GET', '/sviat/v1/projects')->get_data();
    $slugs = is_array($public) ? array_column($public, 'slug') : array();
    check_editor_workflow(!in_array(get_post_field('post_name', $draft), $slugs, true), 'Public project feed excludes draft');
    check_editor_workflow(in_array(get_post_field('post_name', $published), $slugs, true), 'Public project feed includes published project');
    check_editor_workflow(!editor_success(editor_request('GET', "$route/$draft")), 'Anonymous visitor cannot read draft');
    wp_set_current_user($fixture_users['subscriber']);
    check_editor_workflow(!editor_success(editor_request('POST', "$route/$published", array('meta'=>array('_sviat_intro'=>'Unauthorized')))), 'Subscriber cannot modify project metadata');
    check_editor_workflow(!editor_success(editor_request('GET', "$route/$draft")), 'Subscriber cannot read another user draft');
} catch (Throwable $error) {
    $failures[] = $error->getMessage();
    echo 'ERROR ' . $error->getMessage() . "\n";
} finally {
    foreach ($fixture_posts as $id) wp_delete_post($id, true);
    foreach ($fixture_users as $id) wp_delete_user($id);
    wp_set_current_user(0);
}
echo sprintf("%d checks, %d failures. Temporary fixtures removed.\n", $checks, count($failures));
exit($failures ? 1 : 0);
