<?php
$root='/var/www/html/application';
$p="$root/core/EA_Controller.php";$s=file_get_contents($p);
$needle="        \$session_language = session('language');";
if(strpos($s,$needle)===false)throw new RuntimeException('Language hook contract changed');
$overlay= <<<'PHP'
        // Presentation overlay: synchronized, allowlisted language preference.
        $beauty_languages = ['it'=>'italian','en'=>'english','ru'=>'russian','uk'=>'ukrainian'];
        session(['language'=>$beauty_languages[$_COOKIE['beauty_language'] ?? 'it'] ?? 'italian']);
PHP;
$s=str_replace($needle,$overlay."\n".$needle,$s);
// Public API writes have their own edge limit. Keep trusted internal API fan-out in a separate bucket.
$s=str_replace('rate_limit($this->input->ip_address());', "rate_limit(\$this->input->ip_address() . (str_starts_with(uri_string(), 'api/v1/') ? '-api' : ''), str_starts_with(uri_string(), 'api/v1/') ? 3000 : 100);", $s);
file_put_contents($p,$s);
foreach(glob("$root/views/layouts/*_layout.php") as $p){$s=file_get_contents($p);if(strpos($s,'</body>')===false)throw new RuntimeException('Layout contract changed');file_put_contents($p,str_replace('</body>','<link rel="stylesheet" href="/studio/crm.css"><script type="module" src="/studio/i18n.js"></script></body>',$s));}

// The pilot's gateway owns the simulated notification queue. Native mail must not leak real delivery.
foreach(['Notifications.php'=>['notify_appointment_saved','notify_appointment_deleted'],'Email_messages.php'=>['send_password','send_password_reset_link']] as $file=>$methods){
    $p="$root/libraries/$file";$s=file_get_contents($p);
    foreach($methods as $method){$pos=strpos($s,"public function $method(");if($pos===false)throw new RuntimeException('Notification hook changed');$brace=strpos($s,'{',$pos);$s=substr_replace($s,"\n        if (getenv('BEAUTY_NATIVE_EMAIL_MODE') !== 'test') { return; }\n",$brace+1,0);}
    file_put_contents($p,$s);
}
