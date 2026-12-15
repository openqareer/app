"""Защита настоящих узлов на уровне запуска (B860).

Срабатывает до первой задачи и не зависит от того, какие задачи пропущены (--start-at-task, теги,
--skip-tags): прерывает запуск целиком. Правила:
  * узел из группы nodes и не из ci_nodes считается настоящим;
  * для настоящих узлов нужны --limit на часть списка и либо --check, либо -e confirmed_apply=yes;
  * --start-at-task на настоящих узлах запрещён;
  * группа ci_nodes допускается только с подключением local или контейнером (community.docker.docker):
    копия описания с настоящими адресами и подключением по ssh отклоняется.
Включается в ansible.cfg (callbacks_enabled), поэтому действует при запуске из deploy/ansible.
Слой в плейбуках (guard.yml и роль guard) остаётся второй линией.
"""
from __future__ import annotations

import sys

from ansible import context
from ansible.inventory.manager import InventoryManager
from ansible.parsing.dataloader import DataLoader
from ansible.plugins.callback import CallbackBase
from ansible.utils.vars import load_extra_vars
from ansible.vars.manager import VariableManager

DOCUMENTATION = """
    name: openqareer_guard
    type: aggregate
    short_description: Прерывает запуск, опасный для настоящих узлов
    description: Проверка параметров запуска до первой задачи.
"""

CI_CONNECTIONS = {"local", "ansible.builtin.local", "community.docker.docker", "docker"}


def violations(inventory, limit, check, start_at_task, extra_vars, loader=None, skip_tags=()):
    """Возвращает список текстов нарушений; пустой список — запуск разрешён."""
    problems = []
    loader = loader or DataLoader()
    nodes = inventory.groups.get("nodes")
    if nodes is None:
        return problems
    all_nodes = {h.name for h in nodes.get_hosts()}
    ci_group = inventory.groups.get("ci_nodes")
    ci_hosts = {h.name for h in ci_group.get_hosts()} if ci_group else set()

    variables = VariableManager(loader=loader, inventory=inventory)
    # -e тоже учитывается: подмена ansible_connection/ansible_host через -e не обходит проверку
    variables._extra_vars = load_extra_vars(loader=loader)
    for name in sorted(ci_hosts):
        host_vars = variables.get_vars(host=inventory.get_host(name), include_hostvars=False)
        connection = str(host_vars.get("ansible_connection", "ssh"))
        if connection not in CI_CONNECTIONS:
            problems.append(
                f"узел {name} в группе ci_nodes, но подключение «{connection}»: "
                "ci_nodes допускается только с local или контейнером CI"
            )

    real = all_nodes - ci_hosts
    if not real:
        return problems
    if limit and limit.startswith("@"):
        problems.append("--limit @файл на настоящих узлах запрещён: укажите имя узла")
        return problems
    selected = {h.name for h in inventory.get_hosts(limit)} if limit else all_nodes
    selected_real = selected & real
    if not selected_real:
        return problems
    if not limit or len(selected & all_nodes) >= len(all_nodes):
        problems.append("настоящие узлы требуют --limit на часть списка")
    if "always" in {str(t) for t in skip_tags}:
        problems.append("--skip-tags always на настоящих узлах запрещён: он отключает проверки в плейбуках")
    if start_at_task:
        problems.append("--start-at-task на настоящих узлах запрещён")
    confirmed = extra_vars.get("confirmed_apply") == "yes"
    if not check and not confirmed:
        problems.append("применение к настоящим узлам: сначала --check --diff, затем -e confirmed_apply=yes")
    return problems


class CallbackModule(CallbackBase):
    CALLBACK_VERSION = 2.0
    CALLBACK_TYPE = "aggregate"
    CALLBACK_NAME = "openqareer_guard"
    CALLBACK_NEEDS_ENABLED = True

    def v2_playbook_on_start(self, playbook):
        args = context.CLIARGS
        sources = list(args.get("inventory") or [])
        loader = DataLoader()
        inventory = InventoryManager(loader=loader, sources=sources)
        extra = {}
        for item in args.get("extra_vars") or []:
            for pair in str(item).split():
                if "=" in pair:
                    key, _, value = pair.partition("=")
                    extra[key] = value
        problems = violations(
            inventory,
            args.get("subset") or "",
            bool(args.get("check")),
            args.get("start_at_task"),
            extra,
            loader,
            args.get("skip_tags") or (),
        )
        if problems:
            sys.stderr.write("openqareer_guard: запуск остановлен до первой задачи:\n")
            for text in problems:
                sys.stderr.write(f"  - {text}\n")
            sys.stderr.flush()
            sys.exit(2)
