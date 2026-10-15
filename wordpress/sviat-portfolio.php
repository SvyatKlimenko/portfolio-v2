<?php
/**
 * Plugin Name: Sviat Portfolio Content
 * Description: Portfolio projects and a read-only REST endpoint for the Next.js site.
 * Version: 1.0.0
 */
if (!defined('ABSPATH')) { exit; }

function sviat_project_fields() {
    return array('category'=>'Category', 'year'=>'Year', 'role'=>'Your role', 'intro'=>'Introduction', 'tags'=>'Tags (one per line)', 'color'=>'Visual theme: mint, peach, lavender or blue', 'url'=>'Project URL (HTTPS)', 'challenge'=>'Challenge', 'approach'=>'Contributions (one per line)', 'outcome'=>'Outcome');
}
add_action('init', function () {
    register_post_type('sviat_project', array(
        'labels'=>array('name'=>'Portfolio projects', 'singular_name'=>'Portfolio project'),
        'public'=>false, 'show_ui'=>true, 'show_in_rest'=>true, 'rest_base'=>'portfolio-projects',
        'supports'=>array('title','slug','custom-fields'), 'menu_icon'=>'dashicons-portfolio',
    ));
    foreach (sviat_project_fields() as $key=>$label) {
        register_post_meta('sviat_project', '_sviat_'.$key, array(
            'type'=>'string', 'single'=>true, 'show_in_rest'=>true,
            'sanitize_callback'=> $key === 'url' ? 'esc_url_raw' : 'sanitize_textarea_field',
            'auth_callback'=>function($allowed, $meta_key, $post_id) { return current_user_can('edit_post', $post_id); },
        ));
    }
});
add_action('add_meta_boxes_sviat_project', function () {
    add_meta_box('sviat-details','Case study details',function($post) {
        wp_nonce_field('sviat_save_project','sviat_nonce');
        echo '<p>The title and slug identify the case study. Fill all fields except the optional project URL. Publish to expose it to the portfolio build.</p>';
        foreach(sviat_project_fields() as $key=>$label) {
            echo '<p><label for="sviat-'.esc_attr($key).'"><strong>'.esc_html($label).'</strong></label><br />';
            echo '<textarea style="width:100%" rows="3" id="sviat-'.esc_attr($key).'" name="sviat['.esc_attr($key).']">'.esc_textarea(get_post_meta($post->ID,'_sviat_'.$key,true)).'</textarea></p>';
        }
    },'sviat_project','normal','high');
});
add_action('save_post_sviat_project', function($post_id) {
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
    if (!isset($_POST['sviat_nonce']) || !is_string($_POST['sviat_nonce']) || !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['sviat_nonce'])),'sviat_save_project') || !current_user_can('edit_post',$post_id)) return;
    $fields=isset($_POST['sviat']) && is_array($_POST['sviat']) ? wp_unslash($_POST['sviat']) : array();
    foreach(sviat_project_fields() as $key=>$label) {
        $value=isset($fields[$key]) && is_string($fields[$key]) ? $fields[$key] : '';
        $value=$key === 'url' ? esc_url_raw($value,array('https')) : sanitize_textarea_field($value);
        if($key==='color' && !in_array($value,array('mint','peach','lavender','blue'),true)) $value='mint';
        update_post_meta($post_id,'_sviat_'.$key,$value);
    }
});
add_action('rest_api_init',function() {
    register_rest_route('sviat/v1','/projects',array(
        'methods'=>'GET','permission_callback'=>'__return_true',
        'callback'=>function() {
            $posts=get_posts(array('post_type'=>'sviat_project','post_status'=>'publish','numberposts'=>100,'orderby'=>'menu_order date','order'=>'ASC'));
            return rest_ensure_response(array_map(function($post) {
                $item=array('slug'=>$post->post_name,'name'=>get_the_title($post));
                foreach(sviat_project_fields() as $key=>$label) {
                    $value=get_post_meta($post->ID,'_sviat_'.$key,true);
                    $item[$key]=in_array($key,array('tags','approach'),true) ? array_values(array_filter(array_map('trim',preg_split('/\r?\n/',$value)))) : $value;
                }
                return $item;
            },$posts));
        }
    ));
});
