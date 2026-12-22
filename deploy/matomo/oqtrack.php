<?php
// B906: разовая загрузка прошлых дней роботов в Matomo без токена. Запускается в контейнере Matomo на ru-1:
//   php /tmp/oqtrack.php /tmp/backfill.json [--check] [--only-day=ГГГГ-ММ-ДД] [--force]
// Файл делает `botsToMatomo.mjs --emit-backfill=…`: [{"day":"2026-11-05","requests":[{параметры трекера}, …]}].
// Проверка токеном обходится тем, что требование аутентификации трекера отключается ТОЛЬКО в памяти процесса
// (config.ini.php не меняется), как это делает oqapi.php для API. День, в котором у сайта уже есть действия,
// пропускается (защита от двойной загрузки); --force отключает защиту. --check только показывает план.
use Piwik\Common;
use Piwik\Config;
use Piwik\Db;
use Piwik\Tracker;
use Piwik\Tracker\Handler;
use Piwik\Tracker\RequestSet;

define('PIWIK_ENABLE_DISPATCH', false);
define('PIWIK_INCLUDE_PATH', '/var/www/html');
define('PIWIK_DOCUMENT_ROOT', '/var/www/html');
chdir('/var/www/html');
require_once '/var/www/html/core/bootstrap.php';

$check = in_array('--check', $argv, true);
$force = in_array('--force', $argv, true);
$only = null;
foreach ($argv as $a) {
    if (strpos($a, '--only-day=') === 0) {
        $only = substr($a, 11);
    }
}
$days = json_decode(file_get_contents($argv[1]), true);
if (!is_array($days)) {
    fwrite(STDERR, "oqtrack: файл не разобран\n");
    exit(1);
}

$environment = new \Piwik\Application\Environment('tracker');
$environment->init();
Tracker::loadTrackerEnvironment();

$config = Config::getInstance();
$trackerSection = $config->Tracker;
$trackerSection['tracking_requests_require_authentication'] = 0;
$config->Tracker = $trackerSection; // только память процесса, на диск не пишется

foreach ($days as $entry) {
    $day = $entry['day'];
    $requests = $entry['requests'];
    if ($only !== null && $only !== $day) {
        continue;
    }
    if (!$requests) {
        continue;
    }
    $idSite = (int) $requests[0]['idsite'];
    // Окно защиты — сам день по Москве (часовой пояс сайта). Шире нельзя: события соседнего дня лежат в 23:00,
    // и при окне ±сутки загрузка подряд пропускала бы каждый следующий день.
    $start = strtotime($day . ' 00:00:00 +0300');
    if ($start === false) {
        fwrite(STDERR, "oqtrack: непонятный день $day\n");
        exit(1);
    }
    $from = gmdate('Y-m-d H:i:s', $start);
    $to = gmdate('Y-m-d H:i:s', $start + 86399);
    $existing = (int) Db::fetchOne(
        'SELECT COUNT(*) FROM ' . Common::prefixTable('log_link_visit_action') . ' WHERE idsite = ? AND server_time >= ? AND server_time <= ?',
        [$idSite, $from, $to]
    );
    if ($existing > 0 && !$force) {
        echo "$day: пропуск, у сайта $idSite в окне дня уже $existing действий (--force отключает защиту)\n";
        continue;
    }
    if ($check) {
        echo "$day: к загрузке " . count($requests) . " событий в сайт $idSite\n";
        continue;
    }
    $tracker = new Tracker();
    $requestSet = new RequestSet();
    $requestSet->setRequests($requests);
    ob_start();
    $response = $tracker->main(Handler\Factory::make(), $requestSet);
    $out = ob_get_clean();
    echo "$day: загружено " . count($requests) . " событий; ответ: " . substr((string) ($response ?? $out), 0, 200) . "\n";
}
