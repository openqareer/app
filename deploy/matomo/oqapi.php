<?php
// Вызов API Matomo от имени суперпользователя без токена: php oqapi.php calls.json
define('PIWIK_ENABLE_DISPATCH', false);
define('PIWIK_INCLUDE_PATH', '/var/www/html');
define('PIWIK_DOCUMENT_ROOT', '/var/www/html');
chdir('/var/www/html');
require_once '/var/www/html/core/bootstrap.php';
$env = new \Piwik\Application\Environment(null);
$env->init();
\Piwik\FrontController::getInstance()->init();
$calls = json_decode(file_get_contents($argv[1]), true);
foreach ($calls as $call) {
    [$method, $params] = $call;
    try {
        $r = \Piwik\Access::doAsSuperUser(function () use ($method, $params) {
            return \Piwik\API\Request::processRequest($method, $params + ['format' => 'json']);
        });
        echo $method, ' => ', is_string($r) ? (isset($argv[2]) ? $r : substr($r, 0, 600)) : json_encode($r), "\n";
    } catch (\Throwable $e) {
        echo $method, ' !! ', $e->getMessage(), "\n";
    }
}
