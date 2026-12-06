#!/usr/bin/env bash
# Para o next start em :3001, gera o build de produção e sobe de novo em :3001 (uso local de medição).
set -e
for pid in $(netstat -ano | grep ':3001 ' | grep LISTENING | awk '{print $NF}' | sort -u); do
  taskkill //PID "$pid" //F >/dev/null 2>&1 || true
done
pnpm build >| /tmp/next-build.log 2>&1 || { tail -40 /tmp/next-build.log; exit 1; }
tail -14 /tmp/next-build.log
pnpm exec next start --port 3001 >| /tmp/next-start.log 2>&1 &
sleep 5
curl -s -o /dev/null -w "start: %{http_code}\n" -H "Cookie: $(cat docs/tasks/147.1-lighthouse/.cookie)" http://localhost:3001/projetos/demo-proj-05
