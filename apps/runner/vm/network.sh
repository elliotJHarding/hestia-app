#!/bin/bash
# The browser's own network: the internet only, never the home network, the tailnet or this computer.
# The firewall rules go when the computer restarts, so the service runs this each time that it starts.
set -euo pipefail
NET=runner-browser SUBNET=172.30.0.0/24
docker network inspect $NET >/dev/null 2>&1 || docker network create --subnet $SUBNET $NET >/dev/null
sudo -n iptables -N RUNNER-EGRESS 2>/dev/null || sudo -n iptables -F RUNNER-EGRESS
sudo -n iptables -A RUNNER-EGRESS -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
for private in 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 100.64.0.0/10 169.254.0.0/16 224.0.0.0/4; do
  sudo -n iptables -A RUNNER-EGRESS -d $private -j REJECT
done
sudo -n iptables -A RUNNER-EGRESS -m addrtype --dst-type LOCAL -j REJECT
for chain in DOCKER-USER INPUT; do
  sudo -n iptables -C $chain -s $SUBNET -j RUNNER-EGRESS 2>/dev/null || sudo -n iptables -I $chain 1 -s $SUBNET -j RUNNER-EGRESS
done
