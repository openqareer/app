<?php
// B864/B906: панели Matomo владельца. «Главная» — добавляет виджет целей (свои виджеты не трогает),
// «Роботы» — графики обхода и запросов роботов по дням (данные сайта «Весь трафик»).
// Запуск в контейнере Matomo: php /tmp/dashboards.php <login> [--apply]. Без --apply только показывает план.
// Повторный запуск безопасен: панель ищется по имени, виджет — по uniqueId.
// Виджеты «Роботов» должны быть зарегистрированы плагином OqRobots: иначе панель их прячет.
define('PIWIK_ENABLE_DISPATCH', false);
define('PIWIK_INCLUDE_PATH', '/var/www/html');
define('PIWIK_DOCUMENT_ROOT', '/var/www/html');
chdir('/var/www/html');
require_once '/var/www/html/core/bootstrap.php';
(new \Piwik\Application\Environment(null))->init();

const MAIN_DASHBOARD = 'Главная';
const ROBOT_DASHBOARD = 'Роботы (сайт «Весь трафик»)';
const DAYS = 30;
// Параметры виджета уходят в адрес запроса; Apache обрывает строку длиннее 8190 байт (414).
const MAX_QUERY_BYTES = 7000;

const SEARCH_ROBOTS = ['Google', 'Яндекс', 'Bing', 'Apple'];
const AI_ROBOTS = [
    'ChatGPT (обучение)', 'ChatGPT (поиск)', 'ChatGPT (по запросу человека)',
    'Claude (сбор)', 'Claude (поиск)', 'Claude (по запросу человека)',
    'Perplexity (поиск)', 'Perplexity (по запросу человека)', 'Google (ИИ)', 'Яндекс (ИИ)',
];
// Обход: у Google, Яндекса, Bing и Apple адрес проверяется, у ИИ-роботов — только имя в заголовке.
const UNVERIFIED = ', адрес не проверен';
const ROBOT_ROWS = '^(Google|Яндекс|Bing|Apple|ChatGPT|Claude|Perplexity|Прочие роботы)';

function widget(string $uniqueId, array $parameters): array
{
    return ['uniqueId' => $uniqueId, 'parameters' => $parameters + ['widget' => 1], 'isHidden' => false];
}

/** Виджет отчёта Events.getCategory с uniqueId, который Matomo знает от плагина OqRobots. */
function eventsWidget(string $key, array $parameters): array
{
    $id = \Piwik\Widget\WidgetsList::getWidgetUniqueId('Events', 'getCategory', ['oqWidget' => $key]);
    $parameters = ['module' => 'Events', 'action' => 'getCategory', 'forceView' => '1', 'oqWidget' => $key] + $parameters;
    $bytes = strlen(http_build_query($parameters));
    if ($bytes > MAX_QUERY_BYTES) {
        fwrite(STDERR, "виджет {$key}: параметры {$bytes} байт, предел " . MAX_QUERY_BYTES . "\n");
        exit(1);
    }
    return widget($id, $parameters);
}

function graph(string $key, array $rows): array
{
    return eventsWidget($key, [
        'viewDataTable' => 'graphEvolution',
        'flat' => '1', 'secondaryDimension' => 'eventAction', 'columns' => ['sum_event_value'],
        'rows_to_display' => $rows, 'evolution_day_last_n' => (string) DAYS,
    ]);
}

function table(string $key, string $secondary, string $pattern): array
{
    return eventsWidget($key, [
        'viewDataTable' => 'table',
        'flat' => '1', 'secondaryDimension' => $secondary, 'filter_pattern' => $pattern,
        'filter_sort_column' => 'sum_event_value', 'filter_sort_order' => 'desc', 'filter_limit' => '50',
    ]);
}

function coverageRows(array $robots, string $suffix): array
{
    $rows = array_map(fn ($r) => "Обход: {$r}{$suffix} - Обойдено основных страниц", $robots);
    // «M» рядом с «N»: сколько основных страниц всего.
    $rows[] = "Обход: {$robots[0]}{$suffix} - Всего основных страниц";
    return $rows;
}

/** Запросы по роботам по дням: по линии на робота. */
function requestsGraph(string $key, array $robots): array
{
    return eventsWidget($key, [
        'viewDataTable' => 'graphEvolution',
        'columns' => ['sum_event_value'], 'rows_to_display' => $robots, 'evolution_day_last_n' => (string) DAYS,
    ]);
}

function robotWidgets(): array
{
    return [
        graph('coverage_search', coverageRows(['Google', 'Яндекс', 'Bing'], '')),
        graph('coverage_ai', coverageRows(AI_ROBOTS, UNVERIFIED)),
        requestsGraph('requests_search', SEARCH_ROBOTS),
        requestsGraph('requests_ai', AI_ROBOTS),
        table('sections', 'eventAction', ROBOT_ROWS),
        table('responses', 'eventName', ROBOT_ROWS),
        table('people_sources', 'eventAction', '^(Переходы |Браузеры .*заходы по источникам)'),
        table('missing_google', 'eventAction', '^Не обойдено: Google'),
    ];
}

function layout(array $widgets): string
{
    return json_encode(['config' => ['layout' => '100'], 'columns' => [$widgets]], JSON_UNESCAPED_UNICODE);
}

/** Добавить виджет целей в начало первой колонки, если его ещё нет. */
function withGoals(string $json): ?string
{
    $value = json_decode($json, true);
    foreach ($value['columns'] as $column) {
        foreach ($column as $item) {
            if ($item['uniqueId'] === 'widgetGoalsOverview') {
                return null;
            }
        }
    }
    array_unshift($value['columns'][0], widget('widgetGoalsOverview', [
        'module' => 'CoreHome', 'action' => 'renderWidgetContainer', 'containerId' => 'GoalsOverview',
    ]));
    return json_encode($value, JSON_UNESCAPED_UNICODE);
}

$plugins = \Piwik\Plugin\Manager::getInstance();
$plugins->loadActivatedPlugins();
if (!$plugins->isPluginActivated('OqRobots')) {
    fwrite(STDERR, "плагин OqRobots не включён: console plugin:activate OqRobots\n");
    exit(1);
}

$login = $argv[1] ?? '';
$apply = in_array('--apply', $argv, true);
$model = new \Piwik\Plugins\Dashboard\Model();
$existing = [];
foreach ($model->getAllDashboardsForUser($login) as $row) {
    $existing[$row['name']] = $row;
}
if (!isset($existing[MAIN_DASHBOARD])) {
    fwrite(STDERR, "панель «" . MAIN_DASHBOARD . "» у пользователя не найдена\n");
    exit(1);
}

$main = $existing[MAIN_DASHBOARD];
$mainLayout = withGoals($main['layout']);
echo MAIN_DASHBOARD, ': ', $mainLayout === null ? "виджет целей уже есть\n" : "добавить виджет целей\n";
$robots = layout(robotWidgets());
$found = $existing[ROBOT_DASHBOARD] ?? null;
echo ROBOT_DASHBOARD, ': ', $found ? 'обновить' : 'создать', ', виджетов ', count(robotWidgets()), "\n";

if (!$apply) {
    exit(0);
}
if ($mainLayout !== null) {
    $model->updateLayoutForUser($login, $main['iddashboard'], $mainLayout);
}
if ($found) {
    $model->updateLayoutForUser($login, $found['iddashboard'], $robots);
} else {
    echo 'создана панель ', $model->createNewDashboardForUser($login, ROBOT_DASHBOARD, $robots), "\n";
}
