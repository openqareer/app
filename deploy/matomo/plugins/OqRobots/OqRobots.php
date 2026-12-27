<?php
// B864/B906: панель Matomo прячет виджет с незнакомым uniqueId («Виджет не найден»), а название берёт
// только из списка виджетов. Плагин вносит в список восемь виджетов отчёта Events.getCategory;
// параметры самого отчёта лежат в раскладке панели (deploy/matomo/dashboards.php).
namespace Piwik\Plugins\OqRobots;

use Piwik\Widget\WidgetConfig;

class OqRobots extends \Piwik\Plugin
{
    private const TITLES = [
        'coverage_search' => 'Поисковики: обойдено основных страниц',
        'coverage_ai' => 'ИИ-роботы: обойдено основных страниц (адрес не проверен)',
        'requests_search' => 'Поисковики: запросы по дням',
        'requests_ai' => 'ИИ-роботы: запросы по дням',
        'sections' => 'Запросы роботов по разделам',
        'responses' => 'Ответы роботам',
        'people_sources' => 'Откуда приходят люди',
        'missing_google' => 'Google: не обойдённые основные страницы',
    ];

    public function registerEvents()
    {
        return ['Widget.addWidgetConfigs' => 'addWidgetConfigs'];
    }

    public function addWidgetConfigs(&$configs)
    {
        $order = 0;
        foreach (self::TITLES as $key => $title) {
            $config = new WidgetConfig();
            $config->setCategoryId('Роботы');
            $config->setName($title);
            $config->setModule('Events');
            $config->setAction('getCategory');
            $config->setParameters(['oqWidget' => $key]);
            $config->setOrder(++$order);
            $configs[] = $config;
        }
    }
}
