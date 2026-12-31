#!/usr/bin/env python3
"""B1011: sing-box config of the forms proxy, built from shared/formTunnelHosts.json.

Everything not listed is blocked; only port 443; a listed name that resolves to a
private, loopback, link-local or this server's own address is blocked too.
Reads FORMS_USERNAME and FORMS_PASSWORD from the environment, prints the config.

usage: forms-tunnel-config.py HOSTS_JSON LISTEN_PORT [OWN_ADDRESS ...]
"""
import ipaddress
import json
import os
import sys


INSIDE = ["0.0.0.0/8", "100.64.0.0/10", "::ffff:0:0/96", "64:ff9b::/96"]


def listed(entries):
    """A domain covers itself and its subdomains, never a look-alike name."""
    groups = list(entries["platforms"].values()) + [entries["checks"]]
    domains = sorted({d for g in groups for d in g.get("domains", [])})
    hosts = sorted({h for g in groups for h in g.get("hosts", [])})
    return sorted(set(domains + hosts)), ["." + d for d in domains]


def build(entries, port, username, password, own_addresses):
    exact, suffixes = listed(entries)
    target = {"domain": exact, "domain_suffix": suffixes, "port": [443], "network": "tcp"}
    own = [
        f"{address}/{ipaddress.ip_address(address).max_prefixlen}" for address in own_addresses
    ]
    rules = [
        {**target, "action": "resolve"},
        {"ip_is_private": True, "action": "reject"},
        # Not "private" to sing-box, yet they lead back inside: this host, carrier
        # NAT, and IPv4 written as IPv6.
        {"ip_cidr": INSIDE, "action": "reject"},
    ]
    if own:
        rules.append({"ip_cidr": own, "action": "reject"})
    rules.append({**target, "action": "route", "outbound": "direct-out"})
    return {
        # Errors name a destination at most; request contents travel inside TLS.
        "log": {"level": "warn", "timestamp": True},
        "dns": {"servers": [{"type": "local", "tag": "local"}]},
        "inbounds": [
            {
                "type": "http",
                "tag": "forms-in",
                "listen": "127.0.0.1",
                "listen_port": port,
                "users": [{"username": username, "password": password}],
            }
        ],
        "outbounds": [{"type": "direct", "tag": "direct-out"}, {"type": "block", "tag": "block-out"}],
        "route": {
            "rules": rules,
            "final": "block-out",
            "default_domain_resolver": "local",
            "auto_detect_interface": True,
        },
    }


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as source:
        entries = json.load(source)
    json.dump(
        build(
            entries,
            int(sys.argv[2]),
            os.environ["FORMS_USERNAME"],
            os.environ["FORMS_PASSWORD"],
            sys.argv[3:],
        ),
        sys.stdout,
        indent=2,
    )
