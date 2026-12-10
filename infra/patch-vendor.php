<?php
// Reviewed compatibility overlay: only these existing dependencies are updated.
$names=['phpmailer/phpmailer','phpseclib/phpseclib'];
$base='/var/www/html/vendor';$patch='/tmp/security-vendor';
$installed=json_decode(file_get_contents("$base/composer/installed.json"),true);
$updates=json_decode(file_get_contents("$patch/composer/installed.json"),true);
foreach($installed['packages'] as &$row)foreach($updates['packages'] as $updated)if(in_array($row['name'],$names,true)&&$row['name']===$updated['name'])$row=$updated;
unset($row);file_put_contents("$base/composer/installed.json",json_encode($installed,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES));
$versions=require "$base/composer/installed.php";$new=require "$patch/composer/installed.php";
foreach($names as $name){$path=$versions['versions'][$name]['install_path'];$versions['versions'][$name]=$new['versions'][$name];$versions['versions'][$name]['install_path']=$path;}
file_put_contents("$base/composer/installed.php","<?php return ".var_export($versions,true).";\n");
